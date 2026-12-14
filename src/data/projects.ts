// Every figure below is copied from the project's own README or findings files.

export type Stage = { id: "ingest" | "transform" | "model" | "serve"; title: string; detail: string };
export type Finding = { q: string; a: string };
export type Link = { label: string; href: string };

export type Run = {
  slug: string;
  run: number;
  repo: string;
  title: string;
  question: string;
  counter: { value: number; display: string; label: string };
  headline: string;
  stages: Stage[];
  findings: Finding[];
  caveat: string;
  stack: string[];
  live?: string;
  links: Link[];
};

const gh = (repo: string, path = "") => `https://github.com/Ritik650/${repo}${path ? `/blob/main/${path}` : ""}`;

export const runs: Run[] = [
  {
    slug: "where-justice-gets-stuck",
    run: 1,
    repo: "where-justice-gets-stuck",
    title: "Where justice gets stuck",
    question: "Where and why are India's district courts slow?",
    counter: { value: 80_935_944, display: "80.9M", label: "court cases, 2010-2018" },
    headline:
      "The usual delay figure is misleading. Closed cases alone give a median of 181 days; counting the cases still open gives 450, because the slowest cases are the ones that have not finished.",
    stages: [
      { id: "ingest", title: "DDL case archive", detail: "5.1 GB stream to typed Parquet, one file per filing year" },
      { id: "transform", title: "dbt-duckdb + Dagster", detail: "staging, marts, 48 data-quality rules as dbt tests" },
      { id: "model", title: "Survival analysis + LightGBM", detail: "Kaplan-Meier, Cox, a delay-risk model with baselines" },
      { id: "serve", title: "Streamlit + brief", detail: "live dashboard, static copy, two-page brief, Excel scorecard" },
    ],
    findings: [
      {
        q: "How long does justice take?",
        a: "Half of all cases take more than 450 days once open cases are counted. Closed cases alone say 181 days, 2.5 times too short. 19% are still open after five years.",
      },
      {
        q: "Where do cases get stuck?",
        a: "38% of the cases that never closed (80.2 lakh) were last listed at admission, summons, notice or appearance: the steps that get parties to court.",
      },
      {
        q: "Does the district decide the speed?",
        a: "A slow district (90th percentile) takes 6.5 times as long as a fast one: 1,200 days against 184. Only 55 of 558 districts disposed of as many cases as were filed in 2016-18.",
      },
      {
        q: "When would the backlog clear?",
        a: "On 2016-18 flows it would not: filings outran disposals in 28 of 31 states. The 2026 backlog equals 4.6 years of disposals nationally, 13.0 in Bihar.",
      },
      {
        q: "Can delay be predicted at filing?",
        a: "A LightGBM model reaches a test ROC-AUC of 0.793 against 0.679 for the court's own prior-year disposal rate, and 0.789 on courts it never saw.",
      },
    ],
    caveat: "Case data ends in 2018, so these findings describe that period, not courts today.",
    stack: ["DuckDB", "dbt", "Dagster", "Parquet", "lifelines", "LightGBM", "MLflow", "Streamlit"],
    live: "https://where-justice-gets-stuck.streamlit.app/",
    links: [
      { label: "Live dashboard", href: "https://where-justice-gets-stuck.streamlit.app/" },
      { label: "Always-on copy", href: "https://ritik650.github.io/where-justice-gets-stuck/" },
      { label: "dbt lineage docs", href: "https://ritik650.github.io/where-justice-gets-stuck/dbt-docs/" },
      { label: "Two-page brief (PDF)", href: gh("where-justice-gets-stuck", "outputs/where_justice_gets_stuck_brief.pdf") },
      { label: "Repository", href: gh("where-justice-gets-stuck") },
    ],
  },
  {
    slug: "india-heat-record",
    run: 2,
    repo: "india-heat-record",
    title: "India's heat record",
    question: "What can NOAA's station record show about India's heat, and what can it not?",
    counter: { value: 1_074_089_837, display: "1.07B", label: "NOAA station-days" },
    headline:
      "Heatwave days did rise, by about a third to a half. But the record carries an undocumented artefact: at 23 stations, repeated daily maximums jump from 14% to 31% of days in a single month, and the stations follow regional lines that weather does not.",
    stages: [
      { id: "ingest", title: "NOAA GHCN-Daily", detail: "2.68B measurements pivoted to 1.07B station-days; daily new-day loads" },
      { id: "transform", title: "ClickHouse", detail: "MergeTree tables, materialised-view rollups, checks after every load" },
      { id: "model", title: "IMD's heatwave rule + trends", detail: "trend fits with 95% intervals, five tests on the artefact" },
      { id: "serve", title: "Static site + brief", detail: "live site, two-page brief, a data-incident write-up" },
    ],
    findings: [
      {
        q: "Are heatwave days more frequent?",
        a: "Probably, by about a third to a half from 1982-89 to the 2010s. With every repeat removed +31%, which over-corrects; at the 10 stations repeats never touched +55%. IMD's own count: +45%.",
      },
      {
        q: "Are nights warming faster than days?",
        a: "No. Days +0.28°C a decade, nights +0.21°C, and nights led at only 11 of 31 stations.",
      },
      {
        q: "Which stations are warming fastest?",
        a: "Jaipur at +0.49°C a decade, then Veraval, Machilipatnam and Thiruvananthapuram. 28 of 31 stations warmed.",
      },
      {
        q: "What is wrong with the record?",
        a: "At 23 stations a maximum identical to the day before jumps from 14% of days in November 2010 to 31% a month later, holds for five years, then falls away. 22 of the 23 sit in the area of IMD's Chennai centre. Minimums never move.",
      },
      {
        q: "How does India compare?",
        a: "Rank 33 of 38 countries at +0.24°C a decade, against a median country's +0.40°C, under one rule for all.",
      },
    ],
    caveat: "These results describe the stations named, not all of India; the cause of the artefact is inferred.",
    stack: ["ClickHouse", "DuckDB", "Python", "Altair", "GitHub Actions", "Playwright"],
    live: "https://ritik650.github.io/india-heat-record/",
    links: [
      { label: "Live site", href: "https://ritik650.github.io/india-heat-record/" },
      { label: "Two-page brief (PDF)", href: gh("india-heat-record", "outputs/india_heat_record_brief.pdf") },
      { label: "Data-incident write-up", href: gh("india-heat-record", "docs/data_incident.md") },
      { label: "Repository", href: gh("india-heat-record") },
    ],
  },
  {
    slug: "supply-chain-decision-dashboard",
    run: 3,
    repo: "supply-chain-decision-dashboard",
    title: "Supply chain decision dashboard",
    question: "Where is this retailer losing money and missing deliveries, and what should operations do?",
    counter: { value: 180_519, display: "180k", label: "order items" },
    headline:
      "Late deliveries come from the shipping mode's promise, not geography: First Class is late on 100% of items. Re-promising two modes takes the late rate from 57.3% to 34.1% with no operational change.",
    stages: [
      { id: "ingest", title: "DataCo order items", detail: "latin-1 file transcoded, six duplicate column pairs dropped" },
      { id: "transform", title: "DuckDB star schema", detail: "fact_order_items + five dimensions, 15 data-quality rules" },
      { id: "model", title: "Significance tests + what-ifs", detail: "elasticity, RFM validation, a discount-cap scenario" },
      { id: "serve", title: "Dashboards + memo", detail: "web and Power BI dashboards, decision memo, text-to-SQL" },
    ],
    findings: [
      {
        q: "What drives late deliveries?",
        a: "The shipping mode's promise. First Class is late on 100% of items, Second Class on 79.8%. Re-promising First Class at 2 days and Second Class at 4 takes the late rate from 57.3% to 34.1%.",
      },
      {
        q: "Do deeper discounts buy volume?",
        a: "No: 2.18 units per line above 10% and at or below it. A 10% cap is worth $240k to $371k of profit a year.",
      },
      {
        q: "Does RFM predict who orders again?",
        a: "No. Segments reordered at 54-57% over six months (AUC 0.49-0.50), so the memo argues against RFM-targeted win-back.",
      },
      {
        q: "Which products make the profit?",
        a: "The top 20% of products earn 96.1% of profit and 96.1% of revenue; only 2 small products lose money. Product mix is not the lever.",
      },
      {
        q: "How often is the text-to-SQL assistant right?",
        a: "9 of 10 on fresh, held-back questions, by strict execution accuracy, with the SQL always shown.",
      },
    ],
    caveat: "Findings are associations, not causes. The window is January 2015 to September 2017.",
    stack: ["DuckDB", "SQL", "scipy", "statsmodels", "Power BI", "LLM eval"],
    live: "https://ritik650.github.io/supply-chain-decision-dashboard/",
    links: [
      { label: "Live dashboard", href: "https://ritik650.github.io/supply-chain-decision-dashboard/" },
      { label: "Decision memo (PDF)", href: gh("supply-chain-decision-dashboard", "memo/decision_memo.pdf") },
      { label: "Business questions in SQL", href: "https://github.com/Ritik650/supply-chain-decision-dashboard/tree/main/sql/questions" },
      { label: "KPI dictionary", href: gh("supply-chain-decision-dashboard", "docs/kpi_definitions.md") },
      { label: "Repository", href: gh("supply-chain-decision-dashboard") },
    ],
  },
];

export type MoreRun = { repo: string; title: string; about: string; tags: string[]; live?: string };

// Descriptions are the repositories' own GitHub descriptions, lightly shortened.
export const moreRuns: MoreRun[] = [
  {
    repo: "Data-Analyst-Agent",
    title: "Data analyst agent",
    about: "Dataset and question in, analytical report out. A critic agent checks every number in the report against the output of sandboxed code.",
    tags: ["FastAPI", "Celery", "Redis", "LLM agents"],
    live: "https://data-analyst-agent-khaki-three.vercel.app",
  },
  {
    repo: "grounded-voice",
    title: "Grounded voice",
    about: "Talk to it and it answers out loud from a document knowledge base: streaming ASR, hybrid retrieval, a grounded answer and streaming TTS over one WebSocket, with barge-in.",
    tags: ["faster-whisper", "Qdrant", "WebSocket", "Piper TTS"],
  },
  {
    repo: "RAG-Microservice",
    title: "RAG microservice",
    about: "A corpus-agnostic document Q&A service: upload PDFs, Word, HTML or CSV in its chat UI, then get answers with inline citations and token streaming.",
    tags: ["FastAPI", "Qdrant", "embeddings", "eval"],
    live: "https://rag-microservice-29fz.onrender.com",
  },
  {
    repo: "Lens-Assist",
    title: "LensAssist",
    about: "Snap a receipt or invoice and get a categorised, arithmetic-checked ledger entry, ready to export to QuickBooks.",
    tags: ["React Native", "FastAPI", "Claude Vision"],
  },
  {
    repo: "Image-Captioning-using-Deep-Learning",
    title: "Radiology image captioning",
    about: "Captions radiology images from the ROCO dataset, evaluated with BLEU, METEOR, ROUGE-L and CIDEr. Work in progress, with a live demo.",
    tags: ["PyTorch", "Transformers", "Streamlit"],
    live: "https://roco-captioner.streamlit.app/",
  },
  {
    repo: "creative-agency-platform",
    title: "Creative agency platform",
    about: "Project management for creative agencies: projects, budgets with dual approval, timesheets, versioned briefs and an AI brief assistant.",
    tags: ["Next.js", "FastAPI", "Docker"],
    live: "https://creative-agency-platform-ebon.vercel.app",
  },
];

export const repoUrl = (repo: string) => `https://github.com/Ritik650/${repo}`;
