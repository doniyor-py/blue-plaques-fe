# Blue Plaques Explorer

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
- **Feedback while you wait**: skeleton placeholders while pages load, and short toast messages after actions such as saving a favourite
- **Accessible**: keyboard-friendly, with a skip link, labelled forms, screen-reader announcements and accessible dialogs (focus is kept inside and returned when they close)
- **Design**: a calm green and white look with Source Serif 4 headings and Source Sans 3 text, laid out for phones (390 px) up to wide screens (1440 px)

## Tech stack

Angular 22 (standalone components, reactive forms, lazy-loaded routes) · @angular/cdk (dialogs) · TypeScript · Bootstrap 5.3 · Leaflet with leaflet.markercluster · RxJS · Jasmine/Karma · ESLint · Compodoc

Fonts are self-hosted through [Fontsource](https://fontsource.org) (`@fontsource/source-serif-4`, `@fontsource/source-sans-3`), so no request is made to Google Fonts.

## Getting started

You need **Node.js 22.22.3+ or 24.15+** (the versions Angular 22 supports) and the **[API](https://github.com/doniyor-py/blue-plaques-api)** running at `http://127.0.0.1:5001`.

```bash
git clone https://github.com/doniyor-py/blue-plaques-fe.git
cd blue-plaques-fe
npm install
npm start
```

Then open **http://localhost:4200**.

Settings such as the API address and the Google client ID are in `src/app/api.ts`.

## Scripts

| Command | What it does |
|---|---|
| `npm start` | Runs the app locally with live reload |
| `npm run build` | Builds the app for production into `dist/blue-plaques-fe/browser` |
| `npm test` | Runs the 197 unit tests (add `-- --watch=false` to run them once) |
| `npm run lint` | Checks the code and templates |
| `npm run docs` | Generates the code documentation (Compodoc) into `documentation/` |
| `npm run docs:serve` | Generates the documentation and serves it at http://localhost:8080 |
| `npm run docs:check` | Checks that documentation coverage is 100% |

### Testing the production build locally

With the API running:

```bash
npm run build
npx serve -s dist/blue-plaques-fe/browser -l 4200
```

Then open **http://localhost:4200**. The `-s` flag sends every route to `index.html`, so links such as `/plaques/<id>` work on a page reload. Port 4200 matters: the API only accepts browser requests from the addresses in its `FRONTEND_ORIGINS` setting.

## Test accounts

Created by the API's `create_users.py`:

| Username | Password | Role |
|---|---|---|
| `admin1` | `AdminPass123` | admin |
| `user0` … `user9` | `UserPass123` | user |

## Credits

Built by **Doniyor Mekhmonov** · [github.com/doniyor-py](https://github.com/doniyor-py)

Plaque data from [Open Plaques](https://openplaques.org) (public domain). Maps © [Stadia Maps](https://stadiamaps.com) and © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Fonts: Source Serif 4 and Source Sans 3 (SIL Open Font License).
