# Job Hunt Dashboard

A dashboard for tracking a job search — every application, response, and
follow-up in one place. Built by Rakesh Reddy Nimmala as a portfolio project
while searching for a React / Angular / Front End Engineer role.

## What it does

- **Stats at a glance** — total applications, applications this week,
  responses / interviews so far, and the response rate.
- **Applications table** — company, role, location, pay, date applied,
  status, and job ID with a link to the posting. Searchable and filterable.
- **Status filter chips** — All, Applied, Interview, Offer, Rejected,
  Blocked, Closed, Skipped, with counts.
- **Add an application** — a form that adds a row to the table.
- **Update status inline** — change any application's status from the table
  (e.g. Applied → Interview), or delete a row.
- **Persistence** — everything is stored in the browser with localStorage.
  The first visit is seeded with real applications; a "Reset to seed data"
  button restores them.

## Seed data

The dashboard ships with Rakesh's real applications from Dec 1–2, 2026:
32 submitted on employer portals, 3 blocked (needing an action from him),
and 3 that were never submitted (2 closed postings, 1 skipped on skill
mismatch). Company, role, location, pay, date, and job ID are copied exactly
from his application tracker. No applications, salaries, or statuses were
invented.

## Stack

- React 18 + TypeScript
- Vite
- Tailwind CSS v4
- No backend — data lives in localStorage

## Run it locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Build

```bash
npm run build
```

This type-checks the project and produces a production build in `dist/`.
Preview it with:

```bash
npm run preview
```

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository (e.g. `job-hunt-dashboard`).
2. In the repo, go to **Settings → Pages → Build and deployment** and choose
   **GitHub Actions**.
3. Add the official Vite deploy workflow, or build locally and publish the
   `dist/` folder:

   ```bash
   npm run build
   npx gh-pages -d dist
   ```

   (This needs the `gh-pages` package: `npm install -D gh-pages`.)
4. Your dashboard will be live at
   `https://<your-username>.github.io/job-hunt-dashboard/`.

> If you deploy under a sub-path, set `base: '/job-hunt-dashboard/'` in
> `vite.config.ts` before building.

## Project structure

```
src/
  App.tsx                  Dashboard page: stats, form, filters, table
  types.ts                 Application type + status list
  data/
    seedApplications.ts    Real seed applications (Dec 1–2, 2026)
  hooks/
    useApplications.ts     State + localStorage persistence
  components/
    StatCard.tsx           A single stat card
    StatusFilter.tsx       Status filter chips with counts
    StatusBadge.tsx        Coloured status pill
    ApplicationTable.tsx   Searchable, filterable table
    AddApplicationForm.tsx Form to add an application
```

## License

MIT — free to use and adapt.
