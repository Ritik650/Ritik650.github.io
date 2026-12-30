# Ritik Yadav · portfolio

A short landing page in plain words, with the detail on its own pages.

| Page | What it holds |
| --- | --- |
| `/` | who I am, three projects as question and answer, experience, education, tools, contact |
| `/work/` | every project, and hackathon entries |
| `/work/<slug>/` | one page per main project: the answer first, then the findings, the limits and how it was built |
| `/skills/` | each tool, with links to the projects that used it |
| `/playground/` | a SQL playground over the projects' published results |

Every number on the site comes from files the project repositories already commit. The charts and the playground read
copies fetched at pinned commits by `scripts/build_data.py`.

## How it behaves

- **Court-case dots.** In the first project on the landing page, 100 dots lie scattered, then sort themselves by what
  happened to the case. Plain HTML and CSS, drawn from the project's survival curve.
- **Two-bar findings.** A project's main result is shown as two bars that grow when they come into view.
- **Court story.** On `/work/where-justice-gets-stuck/`, a pinned chart changes through seven steps as you scroll. It is
  drawn at build time, with no chart library in the browser.
- **SQL playground.** DuckDB-WASM runs over Parquet samples of the real outputs, with preset questions and an automatic
  chart. The engine loads only when a query is run.
- **Site-wide.** Dark and light themes, page transitions, a Ctrl/⌘ K menu, and no movement for visitors who ask for
  reduced motion.

## Run it

Needs Node 22.12 or newer.

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # static site in dist/
npm run preview   # serve dist/ locally
```

Astro is held at 6.x because Astro 7 needs Node 22.23 or newer. Vite is pinned to 7.3.8 in
`devDependencies` and `overrides` so that `@tailwindcss/vite` and Astro share one copy.

## Data

`npm run data` runs `scripts/build_data.py`. It needs Python with `duckdb` and network access
to raw.githubusercontent.com. It rewrites three outputs:

| Output | Used by |
| --- | --- |
| `public/data/*.parquet` | the SQL playground (8 tables) |
| `src/data/tables.json` | the playground's table list and column notes |
| `src/data/story.json` | the court-case dots, the court story and the project pages' charts |

To pick up newer project outputs, change the commit SHAs in `REPOS` at the top of the script
and run it again.

DuckDB-WASM loads its worker and engine from jsDelivr the first time a query is run.

## Editing the content

| Where | What |
| --- | --- |
| `src/data/site.ts` | name, role, email, links and the menu |
| `src/data/about.ts` | experience, education, hackathon record and main tools on the landing page |
| `src/data/projects.ts` | the projects: plain question and answer first, technical detail after |
| `src/data/skills.ts` | the skills page |
| `src/data/hackathons.json` | hackathon entries; fill in `result` to show an outcome. Dates are the repositories' creation dates, so correct them if needed |
| `public/Ritik_Yadav_CV.pdf` | the résumé; replace the file to update it |

## Layout

```
src/
  pages/            index, work/, work/[slug], skills, playground, 404
  components/       landing page sections, Compare (the bars), CourtStory; charts/ holds the build-time line chart
  components/react/ CommandPalette (hydrated on Ctrl/⌘ K) and Playground
  scripts/          page behaviour, DuckDB and chart helpers
  data/             all content
  directives/       client:intent, the menu's hydration trigger
scripts/build_data.py
```

## Deploying

The build is a plain static folder, `dist/`, so any static host can serve it. The site's links start at the
domain root (`/work/...`, `/data/...`), so serve it at the root of a domain or subdomain, not under a sub-path.

It is live at https://ritik650.github.io (GitHub Pages, below). To serve it somewhere else, set the address it
will live at, for canonical and Open Graph links, in either of these places:
- the `SITE_URL` environment variable on the host, such as `https://ritikyadav.vercel.app`;
- the fallback in `astro.config.mjs`.

### Vercel, Netlify or Cloudflare Pages (free subdomain, no file changes)

1. Sign in to the host with GitHub and import this repository.
2. Accept the detected Astro settings:
   - build command `npm run build`
   - output directory `dist`
   - Node 22, from `.nvmrc` and `engines`
3. Add the environment variable `SITE_URL` with the address you will use, then deploy.

| Host | Free address |
| --- | --- |
| Vercel | `<project>.vercel.app` |
| Netlify | `<site>.netlify.app` |
| Cloudflare Pages | `<project>.pages.dev` |

Each push to `main` redeploys, and pull requests get preview links.

### GitHub Pages (how this repository is published)

This repository is named `Ritik650.github.io`, so GitHub Pages serves it at the root of
**https://ritik650.github.io**. The project sites at `ritik650.github.io/<repo>/` keep working beside it. It is set up
like this:

- Settings > Pages > Source is **GitHub Actions**.
- The repository variable `DEPLOY_TO_PAGES` is `true`.
- `deploy-pages.yml` therefore builds and publishes on every push to `main`. It can also be run by hand from the
  Actions tab.

To pause deploys, set `DEPLOY_TO_PAGES` to anything else. A custom domain added in Settings > Pages is picked up as
`SITE_URL` on the next deploy.

### Your own domain (.dev, .me, .in, .com ...)

1. Buy the domain from a registrar such as Cloudflare, Namecheap or Porkbun. `.dev` and `.app` require HTTPS, which
   all the hosts above provide for free.
2. Add the domain in the host's dashboard:
   - Vercel: Project > Settings > Domains
   - Netlify: Domain management
   - Cloudflare Pages: Custom domains
   - GitHub Pages: Settings > Pages > Custom domain
3. Create the DNS records the host shows you at the registrar.

   | Host | `www` or a subdomain | Apex (`ritikyadav.dev`) |
   | --- | --- | --- |
   | GitHub Pages | CNAME to `ritik650.github.io` | four A records: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153` |
   | Vercel | CNAME to the target Vercel shows | the A record Vercel shows |

4. Wait for the host to issue the HTTPS certificate, then set `SITE_URL` to the new address and redeploy.
