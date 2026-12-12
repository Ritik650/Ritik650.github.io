// Preset questions for the SQL playground. Each one runs on the tables in public/data, which are
// copies of the projects' published outputs, so the answers match the write-ups.

export type Preset = { id: string; label: string; sql: string };

export const presets: Preset[] = [
  {
    id: "slow-states",
    label: "Which states have the slowest courts?",
    sql: `-- Median days to close a case, counting cases still open (Kaplan-Meier).
-- The closed-only median shows how much the usual figure understates delay.
SELECT state, median_days, closed_only_median_days, open_after_5y
FROM court_states
WHERE cases >= 100000
ORDER BY median_days DESC
LIMIT 10;`,
  },
  {
    id: "district-gap",
    label: "How much does the district matter?",
    sql: `-- Fast (10th percentile) against slow (90th percentile) districts,
-- leaving out districts with too few cases or unrecorded closures.
SELECT count(median_days) AS districts,
       quantile_cont(median_days, 0.1) AS fast_p10_days,
       quantile_cont(median_days, 0.9) AS slow_p90_days,
       round(slow_p90_days / fast_p10_days, 1) AS times_slower
FROM court_districts
WHERE NOT flagged;`,
  },
  {
    id: "case-types",
    label: "Which kinds of case take longest?",
    sql: `SELECT case_type, median_days, closed_only_median_days, cases
FROM court_case_types
ORDER BY median_days DESC;`,
  },
  {
    id: "stages",
    label: "Where do unclosed cases stall?",
    sql: `-- Last listed stage of the cases that never closed.
SELECT stage, round(100 * share, 1) AS pct_of_stuck, stuck_cases
FROM court_stages
ORDER BY stage_order;`,
  },
  {
    id: "backlog",
    label: "How many years to clear each state's backlog?",
    sql: `-- 2026 pending cases divided by 2016-18 yearly disposals.
SELECT state, years_of_disposals, pending_2026
FROM court_backlog
WHERE years_of_disposals IS NOT NULL
ORDER BY years_of_disposals DESC
LIMIT 12;`,
  },
  {
    id: "warming",
    label: "Which weather stations are warming fastest?",
    sql: `-- °C per decade from long-record NOAA stations, 1982 onwards.
SELECT station, warming_c_per_decade, day_c_per_decade, night_c_per_decade, state
FROM heat_stations
ORDER BY warming_c_per_decade DESC
LIMIT 10;`,
  },
  {
    id: "repeats",
    label: "When did repeated maximums jump?",
    sql: `-- Share of days whose maximum equals the day before, all stations.
-- Watch 2010 to 2011. After 2015 most stations stop reporting.
SELECT year, repeat_pct, stations
FROM heat_repeats_by_year
WHERE year <= 2015 AND stations >= 20
ORDER BY year;`,
  },
  {
    id: "shipping",
    label: "Is late delivery about the promise?",
    sql: `SELECT shipping_mode, round(100 * late_rate, 1) AS late_pct,
       promised_days, avg_actual_days, items
FROM supply_shipping_modes
ORDER BY late_pct DESC;`,
  },
];
