// Each tool names the projects where it was actually used, taken from the repositories'
// requirements files and READMEs. No self-rated levels.

type Use = { label: string; href: string };
export type SkillRow = { name: string; use: string; usedIn: Use[] };
export type SkillGroup = { id: string; title: string; rows: SkillRow[] };

const page = (slug: string, label: string): Use => ({ label, href: `/work/${slug}/` });
const repo = (name: string, label: string): Use => ({ label, href: `https://github.com/Ritik650/${name}` });

const court = page("where-justice-gets-stuck", "Court cases");
const heat = page("india-heat-record", "Heat record");
const supply = page("supply-chain-decision-dashboard", "Supply chain");
const agent = repo("Data-Analyst-Agent", "Data analyst agent");
const voice = repo("grounded-voice", "Voice assistant");
const rag = repo("RAG-Microservice", "Document Q&A");
const lens = repo("Lens-Assist", "LensAssist");
const captions = repo("Image-Captioning-using-Deep-Learning", "Image captioning");
const mock = repo("rrb-mock-platform", "Mock test app");

export const skillGroups: SkillGroup[] = [
  {
    id: "languages",
    title: "Languages",
    rows: [
      { name: "SQL", use: "Queries, models and tests in DuckDB, ClickHouse and dbt", usedIn: [court, heat, supply] },
      { name: "Python", use: "Pipelines, statistics and APIs", usedIn: [court, heat, supply, agent] },
      { name: "TypeScript", use: "Web and mobile apps", usedIn: [lens, mock] },
    ],
  },
  {
    id: "reporting",
    title: "Dashboards and reports",
    rows: [
      { name: "Power BI", use: "A five-page report with DAX measures", usedIn: [supply] },
      { name: "Excel", use: "A scorecard with live formulas", usedIn: [court] },
      { name: "Streamlit", use: "Interactive dashboards", usedIn: [court, captions] },
      { name: "Altair", use: "Charts written as code", usedIn: [court, heat] },
    ],
  },
  {
    id: "databases",
    title: "Databases",
    rows: [
      { name: "DuckDB", use: "Analysis on a single machine", usedIn: [court, supply] },
      { name: "ClickHouse", use: "Fast queries over a billion rows", usedIn: [heat] },
      { name: "Parquet and Arrow", use: "Column files for large data", usedIn: [court, heat] },
      { name: "Qdrant", use: "Searching documents by meaning", usedIn: [voice, rag] },
    ],
  },
  {
    id: "pipelines",
    title: "Pipelines and deployment",
    rows: [
      { name: "dbt", use: "SQL models, tests and lineage", usedIn: [court] },
      { name: "Dagster", use: "Running the steps in order", usedIn: [court] },
      { name: "GitHub Actions", use: "Automatic tests on every change", usedIn: [court, heat, supply] },
      { name: "MLflow", use: "Logging model runs", usedIn: [court] },
      { name: "Celery and Redis", use: "Background jobs", usedIn: [agent] },
      { name: "Docker", use: "Packaging services", usedIn: [voice, rag] },
    ],
  },
  {
    id: "modelling",
    title: "Statistics and machine learning",
    rows: [
      { name: "Survival analysis", use: "Kaplan-Meier and Cox models", usedIn: [court] },
      { name: "Significance tests", use: "scipy, statsmodels and bootstrap", usedIn: [supply, court] },
      { name: "LightGBM, scikit-learn", use: "Prediction with baselines and calibration", usedIn: [court] },
      { name: "PyTorch, Transformers", use: "Models that read images and write text", usedIn: [captions] },
      { name: "LLM evaluation", use: "Checking AI answers against real results", usedIn: [supply, agent] },
    ],
  },
];
