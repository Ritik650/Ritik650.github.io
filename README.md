# Ritik Yadav · portfolio

A one-page portfolio laid out as a data pipeline: **Ingest** (about), **Transform** (skills),
**Model** (projects) and **Serve** (SQL playground and contact), with one detail page per
flagship project under `/work/<slug>/`.

Every number on the site comes from files the project repositories already commit, fetched at
pinned commits by `scripts/build_data.py`.

## What is on the page

- **Hero.** Scattered points gather into the name as you scroll, and the pointer pushes them
  aside. WebGL (OGL) on desktop, a lighter 2D canvas on phones and narrow screens, and a still
  frame for reduced motion or Save-Data.
- **Skills as schema tables.** Each row links to where the skill was used. There are no
  percentage bars.
- **Pipeline-run cards.** The three flagship projects. Their stages light up one by one as each
  card scrolls past, and the counters run to 80.9M, 1.07B and 180k.
- **Court case study.** A scrollytelling chart pinned beside the steps, through seven scenes:
  share of cases closed, the closed-only median, the Kaplan-Meier median, five-year survival,
  district spread, stage of pending cases and model ROC-AUC. It is drawn at build time, with
  no chart library in the browser.
- **Hackathons as a commit graph.** Read from `src/data/hackathons.json`.
- **Live SQL playground.** DuckDB-WASM runs over Parquet samples of the real outputs, with
  preset questions and an automatic chart. It loads only when scrolled into view.
- **Site-wide.** Ctrl/⌘ K command palette, dark and light themes, page transitions and a
  contact form.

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
| `src/data/story.json` | the case study and the project pages |

To pick up newer project outputs, change the commit SHAs in `REPOS` at the top of the script
and run it again.

DuckDB-WASM loads its worker and engine from jsDelivr the first time the playground opens.

## Placeholders to fill

Empty values hide or disable the part of the page they feed. Nothing is made up.

| Where | What |
| --- | --- |
| `src/data/site.ts` → `linkedin` | profile URL; the link appears once it is set |
| `src/data/site.ts` → `resumeUrl` | a PDF in `public/`, e.g. `/resume.pdf`; until then the button says "Résumé coming soon" |
| `src/data/site.ts` → `contactEndpoint` | a form backend that accepts a JSON POST, such as Formspree; until then the form says it is not connected |
| `src/data/hackathons.json` → `result` | each event's outcome; dates are the repositories' creation dates, so correct them if needed |

## Layout

```
src/
  pages/            index, work/[slug], 404
  components/       one file per section; charts/ holds the build-time SVG charts
  components/react/ CommandPalette (hydrated on Ctrl/⌘ K or hover) and Playground (on view)
  scripts/          motion (Lenis + GSAP ScrollTrigger), hero, DuckDB and chart helpers
  data/             site settings, projects, skills, hackathons, playground presets
  directives/       client:intent, the palette's hydration trigger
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
