// Site-wide settings. Empty strings are placeholders: the page hides or disables what they feed.

export const site = {
  name: "Ritik Yadav",
  role: "Data analyst and engineer",
  title: "Ritik Yadav · data pipelines, analysis and the queries behind them",
  description:
    "Portfolio of Ritik Yadav: 80.9M court cases in DuckDB and dbt, 1.07B NOAA weather rows in ClickHouse, a 180k-order retail star schema, and a live SQL playground on the real outputs.",
  url: "https://ritik650.github.io",
  github: "https://github.com/Ritik650",
  // Add these when ready. Each one appears on the page only once it is filled in.
  linkedin: "",
  // A PDF dropped into public/ (for example "/resume.pdf"). Empty shows "Résumé coming soon".
  resumeUrl: "",
  // A form backend that accepts a JSON POST, such as a Formspree or Getform endpoint.
  // Empty keeps the form visible but tells the visitor it is not connected yet.
  contactEndpoint: "",
};

export const stages = [
  { id: "ingest", n: "01", label: "Ingest", note: "about" },
  { id: "transform", n: "02", label: "Transform", note: "skills" },
  { id: "model", n: "03", label: "Model", note: "projects" },
  { id: "serve", n: "04", label: "Serve", note: "playground & contact" },
] as const;
