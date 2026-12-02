# Job Hunt Dashboard

A dashboard for tracking a job search — every application, the resume sent
with it, every response, and every follow-up in one place. Built by Rakesh
Reddy Nimmala as a portfolio project while searching for a React / Angular /
Front End Engineer role.

Each user signs in with their own account, and their applications are stored
privately in the cloud — nobody else can see them, and they sync across
devices.

## What it does

- **Accounts** — sign up / sign in with email + password, or with Google.
  The dashboard only appears once you are signed in.
- **Your profile & resume** — the first time you sign in, you set up your
  own profile (name, contact details, target roles, work-authorization
  answers) and upload your own resume PDF. Both live privately under your
  account (`users/{your-uid}/profile/…`); you can edit them, replace the
  resume, or download the stored resume back at any time.
- **Stats at a glance** — total applications, applications this week,
  responses / interviews so far, and the response rate.
- **Applications table** — company, role, location, pay, date applied,
  status, job ID with a link to the posting, and **which resume was used**
  for that application. Searchable and filterable.
- **Status filter chips** — All, Applied, Interview, Offer, Rejected,
  Blocked, Closed, Skipped, with counts.
- **Add an application** — a form that adds a row to the table, including
  the resume used (defaults to `Rakesh_Reddy_Nimmala_Resume.pdf`).
- **Update status inline** — change any application's status from the table
  (e.g. Applied → Interview), or delete a row.
- **Private cloud storage** — data lives in Firestore under your own user
  account (`users/{your-uid}/applications`), protected by security rules
  so only you can read or write it.
- **To Apply Queue** — save jobs you want to apply to, then copy them out
  as a plain-text list and paste them to Muse, which applies on your
  behalf. See the next section.
- **Applied by Muse** — a read-only panel in the signed-in dashboard
  listing the applications Muse submitted in its daily run, each with a
  link to the exact tailored resume PDF that was sent. See
  [Muse sync](#claude-sync).

## For friends / new users

Everyone who signs up gets their **own private account** — your
applications, queue, profile and resume are stored under your account
only, and nobody else can see them.

- **Set up your own profile and resume.** The first time you sign in, the
  dashboard asks you to fill in your profile and upload your own resume
  PDF (max 700 KB — it is stored in the database, which has a 1 MB
  document limit). Nothing is shared with or copied from anyone else's
  account, so you will never be applying with somebody else's resume.
- **Rakesh's Muse sections are his alone.** The stats strip, the
  **Latest Jobs** panel and the **Applied by Muse** panel are powered by
  Rakesh's own Muse and show his personal application data, so they only
  appear when Rakesh himself is signed in. Other accounts simply don't
  see them.
- **Want the same automation?** The dashboard itself is the same for
  everyone — if you use Muse too, your own Muse can set up the same
  daily sync (publishing its run results as the same JSON feeds) for your
  account.

## To Apply Queue

The queue is for jobs you have found but not yet applied to. Each signed-in
user has their own queue, stored in Firestore at `users/{your-uid}/queue`
under the same security rules as applications, and it starts empty.

1. **Add a job** — paste the posting link (required, must start with
   `http`), plus the company and role, and optionally location, pay and
   notes. New items start with the status **Queued**.
2. **Copy queue for Muse** — the button copies every item still in
   **Queued** status to the clipboard as a plain-text list, one job per
   line:

   ```
   Acme Corp — Frontend Engineer — https://example.com/jobs/123 (Austin, TX (Remote) · $80/hr)
   ```

   Location and pay are included in brackets when present.
3. **Paste it into your Muse** — Muse applies to each queued job
   in the daily run, tailoring the resume to each posting.
4. **Mark the outcome here** — set each item to **Applied** once Muse
   has submitted it, or **Skipped** if you changed your mind. Items can
   also be marked **Blocked** (e.g. the portal needs something only you
   can do) or deleted.

## Muse sync

The **Applied by Muse** panel (in the signed-in dashboard, below your
personal tracker) is read-only. Its data is not stored in Firestore — on
mount, the app fetches `muse-applications.json` from the site root. The
file itself is public and contains Rakesh's personal application data,
so the panel (like the Muse stats strip and the Latest Jobs panel) is
only rendered on Rakesh's own account — see
[For friends / new users](#for-friends--new-users):

```json
{
  "updatedAt": "2026-12-02",
  "applications": [
    {
      "company": "ML Technologies",
      "role": "UI Developer",
      "location": "Malvern, PA (Remote)",
      "pay": "$81/hr",
      "dateApplied": "2026-12-01",
      "status": "Applied",
      "jobId": "J56190",
      "link": "https://…",
      "resumeLabel": "Tailored — ML Technologies UI Developer",
      "resumeUrl": "resumes/MLTechnologies_UI-Developer.pdf"
    }
  ]
}
```

After each daily application run, Muse republishes
`muse-applications.json` and the tailored resume PDFs under `resumes/`
to the `gh-pages` branch, so the panel stays in step with the daily
report in chat. Each row shows the resume label and — when `resumeUrl`
is present — a **View PDF** link to the exact tailored resume that was
submitted. `resumeUrl` may be `null`, and `link`, `jobId` and `pay` may
be missing on some rows. If the JSON file is missing or unreadable, the
panel simply doesn't render and the rest of the dashboard is unaffected.

## Why the "Resume used" column?

Every tailored resume is uploaded under the same file name
(`Rakesh_Reddy_Nimmala_Resume.pdf`), but each application actually used a
different tailored variant, kept in its own folder in the application
tracker (e.g. `files/MLTechnologies_UI-Developer/`). The label in the table
records which variant went with which application — e.g.
"Tailored — ML Technologies UI Developer".

## Stack

- React + TypeScript
- Vite
- Tailwind CSS v4
- Firebase Authentication (email/password + Google)
- Cloud Firestore (per-user data)

## Run it locally

```bash
npm install
cp .env.example .env   # then fill in your Firebase config — see below
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Firebase setup

The app needs a Firebase project. This is a one-time setup (about
10 minutes), all on the free Spark plan.

### 1. Create the project

1. Go to the [Firebase console](https://console.firebase.google.com) and
   sign in with a Google account.
2. Click **Add project**, give it a name (e.g. `job-hunt-dashboard`),
   and create it. (Google Analytics is optional — you can skip it.)

### 2. Turn on sign-in methods

1. In the project, go to **Build → Authentication → Get started**.
2. Open the **Sign-in method** tab.
3. Enable **Email/Password**.
4. Enable **Google** (pick a support email when asked).

### 3. Authorize your domains

Still in **Authentication**, open **Settings → Authorized domains** and
make sure these are listed (Google sign-in only works from listed
domains):

- `localhost` (already there by default)
- `nimmalarakeshreddy.github.io` — add this so the live GitHub Pages
  site can sign users in. In general: add the domain of every site you
  deploy to, without `https://` and without any path.

### 4. Create the Firestore database

1. Go to **Build → Firestore Database → Create database**.
2. Choose **Start in production mode** and pick a region, then create it.
3. Open the **Rules** tab, replace the contents with the rules below,
   and click **Publish**:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // A user can read and write only their own profile document…
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;

      // …and everything underneath it (e.g. their applications).
      match /{document=**} {
        allow read, write: if request.auth != null && request.auth.uid == userId;
      }
    }
  }
}
```

### 5. Register a web app and copy the config

1. On the project overview page, click the **Web** icon (`</>`) to add an
   app. Nickname it e.g. `job-hunt-dashboard-web` and register it.
   (Firebase Hosting is optional — skip it; this project deploys to
   GitHub Pages.)
2. Firebase shows a `firebaseConfig` object. Copy the six values into a
   file named `.env` in this project's root (start from the template):

```bash
cp .env.example .env
```

```dotenv
VITE_FIREBASE_API_KEY=AIza...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:abc123...
```

3. Restart `npm run dev` (or rebuild). `.env` is git-ignored — never
   commit it.

> The web config values are not secret keys: they are baked into the
> built site and identify the project. Your data stays safe because of
> the Firestore security rules above and the authorized-domains list.

### 6. First sign-in and existing data

- Brand-new users start with an **empty** dashboard, set up their own
  profile and resume (see [For friends / new users](#for-friends--new-users)),
  and add their own applications.
- If you used the older, pre-login version of this app in the same
  browser, your applications were saved in localStorage. The first time
  you sign in, the app imports that local data into your account once
  (including which resume each application used) and then deletes the
  local copy. Nothing is imported twice.

## Build

```bash
npm run build
```

This type-checks the project and produces a production build in `dist/`.
Preview it with:

```bash
npm run preview
```

If the build was made without a `.env` file, the app still builds and
runs — the login screen simply shows a "Firebase is not configured"
message instead of a sign-in form.

## Deploy to GitHub Pages

The repo ships a GitHub Actions workflow (`.github/workflows/deploy.yml`)
that builds and deploys the site on every push to `main`.

1. In the GitHub repo, go to **Settings → Pages → Build and
   deployment** and choose **GitHub Actions**.
2. Add the six Firebase values as repository **variables** (not secrets):
   **Settings → Secrets and variables → Actions → Variables tab → New
   repository variable**, named exactly `VITE_FIREBASE_API_KEY`,
   `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`,
   `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`,
   and `VITE_FIREBASE_APP_ID`. The workflow passes them to the build.
3. Make sure `nimmalarakeshreddy.github.io` is in the Firebase
   Authentication authorized domains (step 3 above), or Google sign-in
   will be refused on the live site.
4. Push to `main`. Your dashboard will be live at
   `https://nimmalarakeshreddy.github.io/job-hunt-dashboard/`.

> The app is built with `base: '/job-hunt-dashboard/'` in
> `vite.config.ts`, matching the Pages sub-path.

## Historical seed data

`src/data/seedApplications.ts` still contains Rakesh's real applications
from Dec 1–2, 2026 (32 submitted, 3 blocked, 3 never submitted), each with
the resume label taken from his application tracker. It is no longer
shown to new users — its only remaining job is to label the resume on
rows imported from the old localStorage data during the one-time
migration described above.

## Project structure

```
src/
  App.tsx                    Auth gate + dashboard page (stats, form, filters, table)
  types.ts                   Application + queue types, status lists,
                             default resume label, Muse sync file types,
                             per-user profile + stored resume types
  lib/
    firebase.ts              Firebase init from VITE_FIREBASE_* env vars
    owner.ts                 Owner account emails — the Muse sections
                             render only for these accounts
  context/
    auth.ts                  Auth context, useAuth hook, friendly error messages
    AuthContext.tsx          AuthProvider (tracks the signed-in user)
  data/
    seedApplications.ts      Historical applications (Dec 1–2, 2026) + resume labels
  hooks/
    useApplications.ts       Firestore subscription per user + one-time
                             localStorage migration
    useQueue.ts              Firestore subscription per user for the
                             To Apply Queue (users/{uid}/queue)
    useProfile.ts            Firestore subscription + save for the user's
                             profile and resume (users/{uid}/profile/…)
    useClaudeApplications.ts Fetches the public muse-applications.json
                             sync file from the site root
  components/
    LoginScreen.tsx          Sign-in / sign-up / Google + not-configured note
    ProfileSetup.tsx         "Set up your profile" form for new users,
                             "My Profile" summary card with edit + resume
                             download for existing users
    StatCard.tsx             A single stat card
    StatusFilter.tsx         Status filter chips with counts
    StatusBadge.tsx          Coloured status pill
    ApplicationTable.tsx     Searchable, filterable table (incl. Resume used)
    AddApplicationForm.tsx   Form to add an application (incl. resume used)
    QueueSection.tsx         To Apply Queue: helper text, copy-for-Muse
                             button, add form and list
    AddQueueItemForm.tsx     Form to add a job to the queue
    QueueList.tsx            Queue table with status + mark applied/skip/delete
    ClaudeApplicationsSection.tsx
                             "Applied by Muse" read-only panel (synced
                             applications + View PDF resume links)
```

## License

MIT — free to use and adapt.
