// Every figure below comes from the project's own README or findings files.
// `question`, `answer`, `summary` and `findings` are for any reader; `steps`, `stack` and `more` are for technical ones.

export type Bar = { label: string; note?: string; value: number; text: string; tone?: "found" | "problem" };
// A finding as a few bars. `of` is the full length of a bar: 100 for shares, the largest value otherwise.
export type Bars = { caption: string; of: number; share: boolean; rows: Bar[] };
export type Finding = { q: string; a: string };
export type Link = { label: string; href: string };

export type Project = {
  slug: string;
  repo: string;
  title: string;
  question: string;
  answer: string;
  compare: Bars;
  tools: string[];
  summary: string[];
  findings: Finding[];
  limits: string;
  steps: { title: string; detail: string }[];
  stack: string[];
  links: Link[];
  more: Link[];
};

const gh = (repo: string, path = "") => `https://github.com/Ritik650/${repo}${path ? `/blob/main/${path}` : ""}`;

export const projects: Project[] = [
  {
    slug: "where-justice-gets-stuck",
    repo: "where-justice-gets-stuck",
    title: "Where justice gets stuck",
    question: "How long does a court case in India really take?",
    answer:
      "I studied 80.9 million cases. Fewer than half finish within a year, and about one in five is still open after five years. The usual way of measuring delay misses this, because it counts only the cases that finished.",
    compare: {
      caption: "Typical time to close a case",
      of: 450,
      share: false,
      rows: [
        { label: "Counting finished cases only", value: 181, text: "181 days" },
        { label: "Counting every case", value: 450, text: "450 days", tone: "found" },
      ],
    },
    tools: ["SQL", "Python", "DuckDB", "dbt", "Dagster", "Excel"],
    summary: [
      "India's lower courts had 49.9 million cases pending in July 2026. The usual way to measure delay looks only at cases that finished, and leaves out everyone still waiting.",
      "I counted every case filed from 2010 to 2018, finished or not. Half of them take more than 450 days, and about one in five is still open after five years.",
    ],
    findings: [], // told step by step in CourtStory.astro
    limits: "The case records end in 2018, so this describes that period, not the courts today.",
    steps: [
      { title: "Load", detail: "Streamed Development Data Lab's 5.1 GB case archive into typed Parquet, one file per filing year." },
      { title: "Clean and test", detail: "dbt models on DuckDB, run by Dagster, with 48 data-quality rules as dbt tests." },
      { title: "Analyse", detail: "Kaplan-Meier and Cox survival analysis. A LightGBM delay model scores a test ROC-AUC of 0.793, against 0.679 for the court's prior-year rate." },
      { title: "Share", detail: "A Streamlit dashboard, a two-page brief and an Excel scorecard." },
    ],
    stack: ["DuckDB", "dbt", "Dagster", "Parquet", "lifelines", "LightGBM", "MLflow", "Streamlit"],
    links: [
      { label: "Open the dashboard", href: "https://where-justice-gets-stuck.streamlit.app/" },
      { label: "Two-page brief (PDF)", href: gh("where-justice-gets-stuck", "outputs/where_justice_gets_stuck_brief.pdf") },
      { label: "Code on GitHub", href: gh("where-justice-gets-stuck") },
    ],
    more: [
      { label: "dbt lineage docs", href: "https://ritik650.github.io/where-justice-gets-stuck/dbt-docs/" },
      { label: "Static copy of the dashboard", href: "https://ritik650.github.io/where-justice-gets-stuck/" },
    ],
  },
  {
    slug: "india-heat-record",
    repo: "india-heat-record",
    title: "India's heat record",
    question: "Is India getting hotter, and can the weather records be trusted?",
    answer:
      "I checked 1.07 billion daily weather records. Heatwave days rose by about a third to a half since the 1980s. But at 23 stations the daily high suddenly began repeating the day before's, a fault I have not found documented anywhere.",
    compare: {
      caption: "Days with exactly the same high as the day before, at the 23 affected stations",
      of: 100,
      share: true,
      rows: [
        { label: "November 2010", value: 14, text: "14%" },
        { label: "December 2010", value: 31, text: "31%", tone: "found" },
      ],
    },
    tools: ["SQL", "Python", "ClickHouse", "DuckDB", "GitHub Actions"],
    summary: [
      "Every summer brings new claims about India's heat. I loaded 1.07 billion daily records from NOAA, the US weather agency, and tested those claims on India's stations one at a time.",
      "Heatwave days did go up, by about a third to a half between the 1980s and the 2010s. But the record has a hidden fault: at 23 stations, the daily high began repeating the previous day's value on nearly one day in three.",
    ],
    findings: [
      {
        q: "Are heatwaves more common?",
        a: "Probably. Heatwave days rose by about a third to a half between 1982-89 and the 2010s. India's own weather department counts a 45% rise.",
      },
      {
        q: "What is wrong with the record?",
        a: "At 23 stations, days whose high exactly matches the day before jump from 14% in November 2010 to 31% a month later, and stay there for five years. 22 of the 23 are in the area of the weather department's Chennai centre.",
      },
      {
        q: "Which places are warming fastest?",
        a: "Jaipur, by about half a degree every ten years, then Veraval, Machilipatnam and Thiruvananthapuram. 28 of the 31 long-record stations got warmer.",
      },
      {
        q: "Are nights warming faster than days?",
        a: "No. Days warmed by 0.28°C every ten years and nights by 0.21°C.",
      },
      {
        q: "How does India compare with other countries?",
        a: "It warmed more slowly than most: 33rd of 38 countries, at 0.24°C every ten years. The middle country warmed by 0.40°C.",
      },
    ],
    limits: "These results describe the stations studied, not all of India. The cause of the fault is inferred, not confirmed.",
    steps: [
      { title: "Load", detail: "2.68 billion NOAA GHCN-Daily measurements reshaped into 1.07 billion station-days, with new days loaded daily." },
      { title: "Store and check", detail: "ClickHouse MergeTree tables with materialised-view rollups, and checks after every load." },
      { title: "Analyse", detail: "The India Meteorological Department's heatwave rule, trend fits with 95% intervals, and five tests on the fault." },
      { title: "Share", detail: "A live site, a two-page brief and a write-up of the data incident." },
    ],
    stack: ["ClickHouse", "DuckDB", "Python", "Altair", "GitHub Actions", "Playwright"],
    links: [
      { label: "Open the live site", href: "https://ritik650.github.io/india-heat-record/" },
      { label: "Two-page brief (PDF)", href: gh("india-heat-record", "outputs/india_heat_record_brief.pdf") },
      { label: "Code on GitHub", href: gh("india-heat-record") },
    ],
    more: [{ label: "Data-incident write-up", href: gh("india-heat-record", "docs/data_incident.md") }],
  },
  {
    slug: "supply-chain-decision-dashboard",
    repo: "supply-chain-decision-dashboard",
    title: "Supply chain decision dashboard",
    question: "Why do a retailer's deliveries run late?",
    answer:
      "I went through 180,519 order items. The cause was the promise, not the place: First Class promises one day and always takes two. Realistic dates on two shipping options would cut late deliveries from 57% to 34%.",
    compare: {
      caption: "Share of deliveries that arrive late",
      of: 100,
      share: true,
      rows: [
        { label: "With the original promises", value: 57.3, text: "57%" },
        { label: "With realistic promises", value: 34.1, text: "34%", tone: "found" },
      ],
    },
    tools: ["SQL", "Power BI", "DuckDB", "Python"],
    summary: [
      "This retailer delivered more than half of its items late. Region turned out to make almost no difference. What mattered was the delivery time each shipping option promises.",
      "First Class promises one day but always takes two, so every First Class item is late. If First Class promised two days and Second Class four, late deliveries would fall from 57% to 34% without changing how anything is shipped.",
    ],
    findings: [
      {
        q: "What makes deliveries late?",
        a: "The promise. First Class is late on 100% of items and Second Class on 80%, and Second Class ships no faster than Standard.",
      },
      {
        q: "Do bigger discounts sell more?",
        a: "No. Order lines with more than 10% off were no larger than the rest. Capping discounts at 10% is worth an estimated $240,000 to $371,000 in profit a year.",
      },
      {
        q: "Can you tell which customers will come back?",
        a: "Not with the usual customer scoring. Every group came back at about the same rate, 54% to 57% over six months, so the memo advises against targeting offers by score.",
      },
      {
        q: "Which products make the money?",
        a: "The top 20% of products bring in 96% of the profit. Only two small products lose money.",
      },
      {
        q: "Can people ask the data questions in plain English?",
        a: "Yes. An AI assistant turns a question into a database query, and got 9 of 10 fresh questions right. It always shows the query it ran.",
      },
    ],
    limits: "These are patterns, not proof of cause. The data is a public retail dataset covering January 2015 to September 2017.",
    steps: [
      { title: "Clean", detail: "Converted the latin-1 source file and dropped six duplicate column pairs." },
      { title: "Organise", detail: "A DuckDB star schema: one table of order items, five dimensions and 15 data-quality rules." },
      { title: "Analyse", detail: "Significance tests, discount elasticity, a check of RFM customer scores and a discount-cap scenario." },
      { title: "Share", detail: "Web and Power BI dashboards, a one-page decision memo and a text-to-SQL assistant." },
    ],
    stack: ["DuckDB", "SQL", "scipy", "statsmodels", "Power BI", "LLM evaluation"],
    links: [
      { label: "Open the dashboard", href: "https://ritik650.github.io/supply-chain-decision-dashboard/" },
      { label: "Decision memo (PDF)", href: gh("supply-chain-decision-dashboard", "memo/decision_memo.pdf") },
      { label: "Code on GitHub", href: gh("supply-chain-decision-dashboard") },
    ],
    more: [
      { label: "Business questions in SQL", href: "https://github.com/Ritik650/supply-chain-decision-dashboard/tree/main/sql/questions" },
      { label: "KPI dictionary", href: gh("supply-chain-decision-dashboard", "docs/kpi_definitions.md") },
    ],
  },
];

export type SmallProject = { repo: string; title: string; about: string; tools: string[]; live?: string };

export const moreProjects: SmallProject[] = [
  {
    repo: "Data-Analyst-Agent",
    title: "Data analyst agent",
    about: "Upload a spreadsheet, ask a question and get a written report. A checker compares every number in the report with the code that produced it.",
    tools: ["Python", "FastAPI", "Celery", "Redis", "LLM agents"],
    live: "https://data-analyst-agent-khaki-three.vercel.app",
  },
  {
    repo: "RAG-Microservice",
    title: "Document question answering",
    about: "Upload PDFs, Word files or CSVs and ask about them. Each answer points to the passages it came from.",
    tools: ["Python", "FastAPI", "Qdrant", "RAG"],
    live: "https://rag-microservice-29fz.onrender.com",
  },
  {
    repo: "grounded-voice",
    title: "Voice assistant",
    about: "Technicians ask about a machine fault out loud, in English, Hindi or Tamil, and hear the answer from the service manual.",
    tools: ["Python", "faster-whisper", "Qdrant", "Piper TTS"],
  },
  {
    repo: "Lens-Assist",
    title: "LensAssist",
    about: "Take a photo of a receipt or invoice and get a checked, categorised expense entry, ready to export to QuickBooks.",
    tools: ["React Native", "FastAPI", "Claude Vision"],
  },
  {
    repo: "Image-Captioning-using-Deep-Learning",
    title: "Medical image captioning",
    about: "Writes captions for radiology images such as X-rays and CT scans. Still being improved.",
    tools: ["PyTorch", "Transformers", "Streamlit"],
    live: "https://roco-captioner.streamlit.app/",
  },
  {
    repo: "creative-agency-platform",
    title: "Creative agency platform",
    about: "Project management for marketing agencies: projects, budgets, timesheets and client briefs, with an AI assistant that drafts the brief.",
    tools: ["Next.js", "FastAPI", "PostgreSQL", "Docker"],
    live: "https://creative-agency-platform-ebon.vercel.app",
  },
];

export const repoUrl = (repo: string) => `https://github.com/Ritik650/${repo}`;
