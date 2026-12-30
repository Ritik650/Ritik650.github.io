// The short facts on the landing page. Each one matches the résumé in public/.

export type Fact = { title: string; when?: string; text?: string };
export type Block = { heading: string; facts: Fact[] };

export const about: Block[] = [
  {
    heading: "Experience",
    facts: [
      {
        title: "AI intern, Infosys Springboard",
        when: "May to July 2024",
        text: "Cleaned 65,450 medical images and trained a model that writes captions for them.",
      },
      {
        title: "Python mentor, IIT Madras BS programme",
        when: "January to April 2026",
        text: "Helped learners with assignments and debugging, in writing and in live sessions.",
      },
    ],
  },
  {
    heading: "Education",
    facts: [
      { title: "BS in Data Science and Applications, IIT Madras", when: "2023 to present" },
      { title: "Bachelor of Computer Applications, MDU Rohtak", when: "2023 to 2026" },
    ],
  },
  {
    heading: "Hackathons",
    facts: [
      {
        title: "4 national wins and 10+ finals with Team InnovAIT",
        text: "I lead the modelling and the data pipelines.",
      },
    ],
  },
];

// The tools a job description is most likely to ask for. The full list is on /skills/.
export const mainTools = ["SQL", "Python", "Power BI", "Excel", "dbt", "DuckDB", "ClickHouse", "Dagster", "Streamlit", "scikit-learn", "PyTorch", "Docker"];
