# Blue Plaques Explorer

[![CI](https://github.com/doniyor-py/blue-plaques-fe/actions/workflows/ci.yml/badge.svg)](https://github.com/doniyor-py/blue-plaques-fe/actions/workflows/ci.yml)

**[Live site](https://plaques.doniyor.dev)** · **[API repository](https://github.com/doniyor-py/blue-plaques-api)**

A web app for discovering London's commemorative plaques: find the ones near you, walk to them and keep track of the ones you've visited.

Built with **Angular 22** and **Bootstrap 5.3**, on top of the [Blue Plaques Explorer API](https://github.com/doniyor-py/blue-plaques-api) (Flask + MongoDB) with 3,375 real plaques.

![Home page](docs/screenshots/home.png)

| Plaque page | Map |
|---|---|
| ![Plaque page](docs/screenshots/plaque.png) | ![Map](docs/screenshots/map.png) |

## Features

- **Browse and search**: search by name or inscription text, and filter by borough, category, colour and year erected. Filters live in the URL, so links can be shared and bookmarked
- **Plaque cards**: each card shows a photo thumbnail (or a plaque roundel when there is no photo), the average rating and the number of reviews
- **Map**: plaques in the area on an interactive map, with walking directions and arrival time. Plaques that are close together are grouped into numbered clusters that open as you zoom in. Your location is only asked for when you press "Show plaques near me"
- **Walking time**: each plaque page shows how long the walk there takes and when you would arrive. If you haven't shared your location yet, press "See walking time"
- **Visits and reviews**: press "I've visited" at a plaque, then optionally rate it, add a note or upload a photo
- **Profile**: your visits and reviews, borough progress, favourites and personal stats
- **Insights** (members only): charts of plaques by borough, decade and profession, plus the best-rated boroughs and plaques
- **Accounts**: sign up with an emailed code, log in with email, username or Google, and reset a forgotten password
- **Admin tools**: add, edit and delete plaques, list and delete user accounts, and handle problem reports
- **Feedback while you wait**: skeleton placeholders while pages load, short toast messages after actions such as saving a favourite, and a polite notice when the API server is waking up
- **Accessible**: keyboard-friendly, with a skip link, labelled forms, screen-reader announcements and accessible dialogs (focus is kept inside and returned when they close)
- **Design**: a calm green and white look with Source Serif 4 headings and Source Sans 3 text, laid out for phones (390 px) up to wide screens (1440 px)

## Tech stack

Angular 22 (standalone components, reactive forms, lazy-loaded routes) · @angular/cdk (dialogs) · TypeScript · Bootstrap 5.3 · Leaflet with leaflet.markercluster · RxJS · Jasmine/Karma · ESLint · Compodoc

Fonts are self-hosted through [Fontsource](https://fontsource.org) (`@fontsource/source-serif-4`, `@fontsource/source-sans-3`), so no request is made to Google Fonts.

## Getting started

You need **Node.js 22.22.3+ or 24.15+** (the versions Angular 22 supports; `.nvmrc` selects Node 22 for `nvm use`) and the **[API](https://github.com/doniyor-py/blue-plaques-api)** running at `http://127.0.0.1:5001`.

```bash
git clone https://github.com/doniyor-py/blue-plaques-fe.git
cd blue-plaques-fe
npm install
npm start
```

Then open **http://localhost:4200**.

## Configuration

Settings that differ between local development and production live in two environment files:

| File | Used by | API address |
|---|---|---|
| `src/environments/environment.ts` | `npm start`, `npm test` and development builds | `http://127.0.0.1:5001/api/v1.0` (the local API) |
| `src/environments/environment.prod.ts` | `npm run build` (production) | `https://blue-plaques-api.onrender.com/api/v1.0` (the deployed API) |

Each file sets three values:

- `apiUrl`: the base address of the API. The login token is only ever sent to requests that start with this address.
- `turnstileSiteKey`: the Cloudflare Turnstile site key for the sign-up human check. Development uses Cloudflare's test key, which always passes; production uses a key registered for the live domain.
- `googleClientId`: the OAuth client ID for "Continue with Google". The live domain must be listed under the client's authorised JavaScript origins.

The rest of the app reads these through `src/app/api.ts` (`API_URL`, `TURNSTILE_SITE_KEY`, `GOOGLE_CLIENT_ID`), so components and services never import an environment file directly. All three values are public by design; no secret belongs in either file.

The deployed API runs on a free host that sleeps when idle, so the first request after a quiet spell can take up to a minute. If an API request has not answered within 5 seconds, the app shows a small notice ("Waking up the server, this can take up to a minute") and hides it as soon as the request finishes.

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Runs the app locally with live reload |
| `npm run build` | Builds the app for production into `dist/blue-plaques-fe/browser`, using `environment.prod.ts` |
| `npm test` | Runs the 208 unit tests (add `-- --watch=false` to run them once) |
| `npm run lint` | Checks the code and templates |
| `npm run docs` | Generates the code documentation (Compodoc) into `documentation/` |
| `npm run docs:serve` | Generates the documentation and serves it at http://localhost:8080 |
| `npm run docs:check` | Checks that documentation coverage is 100% |

## Production builds

`npm run build` uses the `production` configuration in `angular.json`. It:

- swaps `src/environments/environment.ts` for `environment.prod.ts` (through `fileReplacements`), so the build talks to the deployed API
- minifies the code and adds a content hash to every JS and CSS file name (`main-<hash>.js`), so browsers can cache them safely
- checks the bundle budgets (a warning above 500 kB for the initial bundle, an error above 1 MB)

The output in `dist/blue-plaques-fe/browser` is a static site: `index.html` plus hashed JS, CSS and media files. The contents of `public/` (icons, the share preview image, `robots.txt` and the Netlify `_redirects` file) are copied in as they are.

### Testing the production build locally

```bash
npm run build
npx serve -s dist/blue-plaques-fe/browser -l 4200
```

Then open **http://localhost:4200**. The `-s` flag sends every route to `index.html`, so links such as `/plaques/<id>` work on a page reload. Because this build calls the deployed API, it only works if the API's `FRONTEND_ORIGINS` setting includes `http://localhost:4200`.

## Deploying to Netlify

The repository is ready for Netlify; everything it needs is in the code:

| File | Purpose |
|---|---|
| `netlify.toml` | Build command `npm run build`, publish folder `dist/blue-plaques-fe/browser`, Node 22, and response headers |
| `public/_redirects` | `/*  /index.html  200`, so every route is served by the single-page app and reloading a deep link never gives a 404 |
| `.nvmrc` and `engines` in `package.json` | Pin the Node version to one that Angular 22 supports |

Response headers set in `netlify.toml`:

- On every response: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and `X-Frame-Options: DENY`.
- On JS and CSS files only: `Cache-Control: public, max-age=31536000, immutable`. Every one of these files has a content hash in its name, so a new release always gets new file names. `index.html` is never cached this way, so visitors pick up a new release on their next visit.

To deploy:

1. In Netlify, choose **Add new site → Import an existing project** and pick this repository. Netlify reads the build settings from `netlify.toml`.
2. Deploy, then note the site's address (for example `https://<site-name>.netlify.app`, or a custom domain).
3. Allow that address in each outside service:
   - **API**: add it to the API's `FRONTEND_ORIGINS` setting.
   - **Cloudflare Turnstile**: add the hostname to the widget whose site key is in `environment.prod.ts`.
   - **Google Cloud Console**: add it to the OAuth client's authorised JavaScript origins.
   - **Stadia Maps**: add the domain in the Stadia dashboard, so map tiles and walking routes load without an API key.

Every push to the deployed branch then triggers a new build.

## Test accounts

For local development only. The API's `create_users.py` creates these accounts in your local database; they do not exist on the live site.

| Username | Password | Role |
|---|---|---|
| `admin1` | `AdminPass123` | admin |
| `user0` … `user9` | `UserPass123` | user |

## Credits

Built by **Doniyor Mekhmonov** · [github.com/doniyor-py](https://github.com/doniyor-py)

Plaque data from [Open Plaques](https://openplaques.org) (public domain). Maps © [Stadia Maps](https://stadiamaps.com) and © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Fonts: Source Serif 4 and Source Sans 3 (SIL Open Font License).
