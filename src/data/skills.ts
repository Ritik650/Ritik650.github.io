// Skills as tables. Each row names where the tool was actually used (a foreign key to a project),
// taken from the repositories' requirements files and READMEs. No self-rated levels.

export type SkillRow = { name: string; kind: string; used_in: { label: string; href: string }[] };
export type SkillTable = { table: string; about: string; rows: SkillRow[] };

const run = (slug: string, label: string) => ({ label, href: `/work/${slug}/` });
const repo = (name: string, label: string) => ({ label, href: `https://github.com/Ritik650/${name}` });

const court = run("where-justice-gets-stuck", "courts");
const heat = run("india-heat-record", "heat");
const supply = run("supply-chain-decision-dashboard", "supply");

export const skillTables: SkillTable[] = [
  {
    table: "languages",
    about: "what the pipelines are written in",
    rows: [
      { name: "SQL", kind: "DuckDB, ClickHouse, dbt", used_in: [court, heat, supply] },
      { name: "Python", kind: "pipelines, stats, APIs", used_in: [court, heat, supply, repo("Data-Analyst-Agent", "agent")] },
      { name: "TypeScript", kind: "web and mobile", used_in: [repo("Lens-Assist", "lens-assist"), repo("rrb-mock-platform", "rrb-mock")] },
    ],
  },
  {
    table: "warehouses",
    about: "where the data sits and gets queried",
    rows: [
      { name: "DuckDB", kind: "embedded OLAP", used_in: [court, supply] },
      { name: "ClickHouse", kind: "OLAP server", used_in: [heat] },
      { name: "Parquet / Arrow", kind: "columnar files", used_in: [court, heat] },
      { name: "Qdrant", kind: "vector store", used_in: [repo("grounded-voice", "voice"), repo("RAG-Microservice", "rag")] },
    ],
  },
  {
    table: "orchestration",
    about: "what runs, tests and schedules it",
    rows: [
      { name: "dbt", kind: "SQL models, tests, lineage", used_in: [court] },
      { name: "Dagster", kind: "asset graph", used_in: [court] },
      { name: "GitHub Actions", kind: "CI, service containers", used_in: [court, heat, supply] },
      { name: "MLflow", kind: "logged model runs", used_in: [court] },
      { name: "Celery + Redis", kind: "task queue", used_in: [repo("Data-Analyst-Agent", "agent")] },
      { name: "Docker", kind: "containers", used_in: [repo("grounded-voice", "voice"), repo("RAG-Microservice", "rag")] },
    ],
  },
  {
    table: "bi",
    about: "how the answers reach people",
    rows: [
      { name: "Power BI", kind: "PBIP report, DAX measures", used_in: [supply] },
      { name: "Streamlit", kind: "dashboards", used_in: [court, repo("Image-Captioning-using-Deep-Learning", "captioning")] },
      { name: "Altair / Vega-Lite", kind: "charts as code", used_in: [court, heat] },
      { name: "Static sites", kind: "GitHub Pages", used_in: [heat, supply] },
      { name: "Excel", kind: "scorecard with live formulas", used_in: [court] },
    ],
  },
  {
    table: "modelling",
    about: "how the questions get tested",
    rows: [
      { name: "Survival analysis", kind: "Kaplan-Meier, Cox", used_in: [court] },
      { name: "Significance tests", kind: "scipy, statsmodels, bootstrap", used_in: [supply, court] },
      { name: "LightGBM / scikit-learn", kind: "baselines, calibration", used_in: [court] },
      { name: "PyTorch / Transformers", kind: "vision-language", used_in: [repo("Image-Captioning-using-Deep-Learning", "captioning")] },
      { name: "LLM evaluation", kind: "execution accuracy, critics", used_in: [supply, repo("Data-Analyst-Agent", "agent")] },
    ],
  },
];
