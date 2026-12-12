"""Build the site's data files from the three project repos' published outputs.

Everything here is copied or aggregated from files the project repos already commit,
fetched at the commits pinned below, so every number on the site traces back to a repo.

Writes:
  public/data/*.parquet      tables for the in-browser SQL playground (DuckDB-WASM)
  src/data/tables.json       the playground's table list, row counts and column notes
  src/data/story.json        the numbers and series the court case study and project pages draw

Run:  python scripts/build_data.py      (needs duckdb; network access to raw.githubusercontent.com)
"""

from __future__ import annotations

import json
import tempfile
import urllib.request
from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "public" / "data"
STORY = ROOT / "src" / "data" / "story.json"

REPOS = {
    "court": ("where-justice-gets-stuck", "4b6399bc7fa06c32694c9b14834cb69afcb3ed02"),
    "heat": ("india-heat-record", "12c5e89804475ba206032a3976aa3ce205865a95"),
    "supply": ("supply-chain-decision-dashboard", "600b13b91b12e80e1eba2b4fee49ee1e47cf9541"),
}

FILES = {
    "court": [
        "data/mart/headline.parquet",
        "data/mart/q1_stage.parquet",
        "data/mart/q2_km_curves.parquet",
        "data/mart/q2_km_summary.parquet",
        "data/mart/q5_districts.parquet",
        "data/mart/q7_backlog.parquet",
        "data/mart/ml_metrics.parquet",
    ],
    "heat": [
        "data/mart/station_rates.csv",
        "data/mart/repeats_by_year.csv",
        "data/mart/findings.json",
    ],
    "supply": ["outputs/findings/q1.json", "outputs/findings/q4.json"],
}

# One line per table, shown in the playground's table list.
TABLES = {
    "court_states": "Time to close a case, by state. Cases filed 2010-2018 in district courts.",
    "court_case_types": "Time to close a case, by kind of case.",
    "court_districts": "One row per district: volume, clearance and time to close.",
    "court_stages": "Where the 2.13 crore cases that never closed were last listed.",
    "court_backlog": "2026 pending cases (NJDG) against 2016-18 disposal rates, by state.",
    "heat_stations": "Warming rate at the 31 long-record weather stations, 1982 onwards.",
    "heat_repeats_by_year": "Share of days whose maximum repeats the day before, all stations.",
    "supply_shipping_modes": "DataCo order items by shipping mode: promise, delivery and late rate.",
}

COLUMN_NOTES = {
    "median_days": "Median days to close, counting cases still open (Kaplan-Meier)",
    "closed_only_median_days": "Median days to close among closed cases only (understates delay)",
    "open_after_5y": "Share of cases still open five years after filing",
    "open_after_3y": "Share of cases still open three years after filing",
    "clearance_rate": "Cases closed / cases filed, 2016-18",
    "flagged": "Too few cases, or closures not recorded: left out of district comparisons",
    "years_of_disposals": "2026 backlog divided by yearly disposals: years to clear if filings stopped",
    "warming_c_per_decade": "Trend in monthly mean temperature, °C per decade",
    "day_c_per_decade": "Trend in daily maximum, °C per decade",
    "night_c_per_decade": "Trend in daily minimum, °C per decade",
    "repeat_group": "clean / jumped (repeats from Dec 2010) / early (from about 1990) / other",
    "repeat_pct": "Percent of days whose maximum equals the previous day's",
    "late_rate": "Share of valid items delivered after the scheduled date",
}


def fetch(tmp: Path) -> dict[str, Path]:
    out: dict[str, Path] = {}
    for key, (repo, sha) in REPOS.items():
        for rel in FILES[key]:
            url = f"https://raw.githubusercontent.com/Ritik650/{repo}/{sha}/{rel}"
            dest = tmp / key / Path(rel).name
            dest.parent.mkdir(parents=True, exist_ok=True)
            with urllib.request.urlopen(url, timeout=60) as r:
                dest.write_bytes(r.read())
            out[f"{key}/{Path(rel).name}"] = dest
    return out


def main() -> None:
    PUBLIC.mkdir(parents=True, exist_ok=True)
    STORY.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as t:
        f = {k: v.as_posix() for k, v in fetch(Path(t)).items()}
        con = duckdb.connect()

        q1 = json.loads(Path(f["supply/q1.json"]).read_text(encoding="utf-8"))
        q4 = json.loads(Path(f["supply/q4.json"]).read_text(encoding="utf-8"))
        heat = json.loads(Path(f["heat/findings.json"]).read_text(encoding="utf-8"))
        modes = [
            (m, q1["items_by_mode"][m], q1["promised_days_by_mode"][m],
             round(q1["avg_actual_days_by_mode"][m], 2), round(q1["late_rate_by_mode"][m], 4))
            for m in ["Same Day", "First Class", "Second Class", "Standard Class"]
        ]
        con.execute("create table supply_shipping_modes (shipping_mode varchar, items integer, "
                    "promised_days integer, avg_actual_days double, late_rate double)")
        con.executemany("insert into supply_shipping_modes values (?, ?, ?, ?, ?)", modes)

        con.execute(f"""
            create table court_states as
            select grp as state, n as cases, closed, km_median_days::int as median_days,
                   naive_median_days::int as closed_only_median_days,
                   round(open_after_5y, 3) as open_after_5y
            from read_parquet('{f["court/q2_km_summary.parquet"]}')
            where dimension = 'State' order by state""")
        con.execute(f"""
            create table court_case_types as
            select grp as case_type, n as cases, closed, km_median_days::int as median_days,
                   naive_median_days::int as closed_only_median_days,
                   round(open_after_5y, 3) as open_after_5y
            from read_parquet('{f["court/q2_km_summary.parquet"]}')
            where dimension = 'Case category' order by case_type""")
        con.execute(f"""
            create table court_districts as
            select district, state, total_cases as cases, open_at_cutoff as open_end_2018,
                   round(clearance_rate, 3) as clearance_rate,
                   km_median_days::int as median_days, round(open_after_3y, 3) as open_after_3y,
                   (low_volume or suspect_closure_records) as flagged
            from read_parquet('{f["court/q5_districts.parquet"]}') order by state, district""")
        con.execute(f"""
            create table court_stages as
            select regexp_replace(stage, '^[0-9]+ ', '') as stage,
                   regexp_extract(stage, '^([0-9]+)', 1)::int as stage_order,
                   stuck_cases, round(share, 4) as share, median_age_days::int as median_age_days
            from read_parquet('{f["court/q1_stage.parquet"]}') order by stage_order""")
        con.execute(f"""
            create table court_backlog as
            select njdg_state as state, pending_total as pending_2026,
                   round(filed_per_year) as filed_per_year, round(closed_per_year) as closed_per_year,
                   round(clearance_rate, 3) as clearance_rate,
                   round(years_of_disposals_njdg_stock, 1) as years_of_disposals
            from read_parquet('{f["court/q7_backlog.parquet"]}')
            where in_ddl order by state""")
        con.execute(f"""
            create table heat_stations as
            select name as station, state, station_class as setting, lat, lon,
                   first_year, last_year,
                   round(mean_rate, 2) as warming_c_per_decade,
                   round(tmax_rate, 2) as day_c_per_decade,
                   round(tmin_rate, 2) as night_c_per_decade, repeat_group
            from read_csv_auto('{f["heat/station_rates.csv"]}') order by station""")
        con.execute(f"""
            create table heat_repeats_by_year as
            select year, stations, round(repeat_pct, 2) as repeat_pct
            from read_csv_auto('{f["heat/repeats_by_year.csv"]}') order by year""")

        manifest = []
        for name, blurb in TABLES.items():
            path = PUBLIC / f"{name}.parquet"
            con.execute(f"copy {name} to '{path.as_posix()}' (format parquet, compression zstd)")
            cols = con.execute(f"describe {name}").fetchall()
            rows = con.execute(f"select count(*) from {name}").fetchall()[0][0]
            manifest.append({
                "name": name, "about": blurb, "rows": rows,
                "columns": [{"name": c[0], "type": c[1], "note": COLUMN_NOTES.get(c[0], "")} for c in cols],
            })
        (ROOT / "src" / "data" / "tables.json").write_text(json.dumps(manifest, indent=1), encoding="utf-8")

        # ---- the court case study and project pages ----
        head = con.execute(f"select * from read_parquet('{f['court/headline.parquet']}')").fetchall()[0]
        km = con.execute(f"""
            select days, round(share_open, 4) from read_parquet('{f["court/q2_km_curves.parquet"]}')
            where dimension = 'All cases' order by days""").fetchall()
        summary = con.execute(f"""
            select km_median_days, naive_median_days, open_after_5y
            from read_parquet('{f["court/q2_km_summary.parquet"]}') where dimension = 'All cases'""").fetchall()[0]
        districts = con.execute("select median_days from court_districts where not flagged and median_days is not null order by median_days").fetchall()
        p10, p90 = con.execute("""select quantile_cont(median_days, 0.1), quantile_cont(median_days, 0.9)
                                  from court_districts where not flagged""").fetchall()[0]
        cleared = con.execute("select count(*) filter (clearance_rate >= 1), count(*) from court_districts where not flagged").fetchall()[0]
        stages = con.execute("select stage, stuck_cases, share from court_stages order by stage_order").fetchall()
        models = con.execute(f"""
            select key, model, round(roc_auc_seen, 3) from read_parquet('{f["court/ml_metrics.parquet"]}')
            where key in ('b0', 'b1', 'b2', 'm1', 'm3', 'm2_cal')""").fetchall()
        order = ["b0", "b1", "b2", "m1", "m3", "m2_cal"]
        models.sort(key=lambda r: order.index(r[0]))
        repeats = con.execute("select year, repeat_pct, stations from heat_repeats_by_year").fetchall()

        story = {
            "court": {
                "total_rows": head[0],
                "usable_rows": head[1],
                "closed_by_cutoff": head[3],
                "open_at_cutoff": head[4],
                "never_decided": head[5],
                "km_median_days": int(summary[0]),
                "closed_only_median_days": int(summary[1]),
                "open_after_5y": round(summary[2], 4),
                "km": [[d, s] for d, s in km if s is not None],
                "district_median_days": [r[0] for r in districts],
                "district_p10": round(p10, 1),
                "district_p90": round(p90, 1),
                "districts_cleared": cleared[0],
                "districts_compared": cleared[1],
                "stages": [{"stage": s, "cases": n, "share": sh} for s, n, sh in stages],
                "models": [{"key": k, "model": m, "roc_auc": a} for k, m, a in models],
            },
            "heat": {
                "rows": heat["scale"]["rows"],
                "repeats_by_year": [[y, p, s] for y, p, s in repeats],
                "jump": heat["repeats"]["onset"],
            },
            "supply": {
                "items": 180519,
                "valid_items": q1["valid_items"],
                "late_rate": round(q1["overall_late_rate"], 4),
                "late_rate_repromised": round(q1["late_rate_first2_second4"], 4),
                "modes": [{"mode": m, "items": i, "promised": p, "actual": a, "late_rate": lr} for m, i, p, a, lr in modes],
                "top20_profit_share": round(q4["top20_profit_share"], 4),
            },
        }
        STORY.write_text(json.dumps(story, indent=1), encoding="utf-8")
        for m in manifest:
            print(f"{m['name']:24} {m['rows']:>4} rows")
        print("story.json written")


if __name__ == "__main__":
    main()
