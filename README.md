# BriefReady — Project Requirement Analyzer

BriefReady turns an unstructured client project request into a structured,
editable project brief with explicit requirements, evidence traceability,
clarification questions, and a deliverables checklist.

> **Important:** analysis generation currently uses **deterministic demo logic**
> on the backend, marked with `_demo: true`. It is **not** connected to a live
> AI model. The output is intentionally repeatable so the full workflow can be
> demonstrated and tested without an API key.

---

## 1. Project overview

The app has two independently runnable packages:

- `client/` — React 19 single-page application (Vite + Tailwind CSS).
- `server/` — Express 5 REST API using Mongoose and MongoDB.

Analyses are stored in MongoDB. The browser only stores the light/dark theme
preference in `localStorage`; analysis records live in the database.

## 2. Problem statement

Client requests are often vague ("modern", "simple", "ASAP"). Freelancers and
independent developers need to turn those requests into a clear, evidence-based
scope before starting work. BriefReady extracts what is explicitly stated,
flags what is unclear or missing, and produces clarification questions and an
editable brief.

## 3. Key features

- Submit a project request (20–5000 characters) and generate a structured analysis.
- Functional/non-functional requirements, user stories, acceptance criteria,
  MoSCoW priorities, risks, and clarification questions.
- Evidence linked back to the original request text.
- Editable clarification questions persisted to MongoDB.
- Editable project brief (title, overview, scope, deliverables, constraints,
  missing information, questions) persisted to MongoDB.
- Analysis history with **server-side search** and pagination.
- Delete an individual analysis (confirmed by the backend before removal).
- Light and dark themes with no first-paint flash and persistence across refresh.
- Loading, empty, error, and retry states on data-driven pages.
- Production hardening: Helmet headers, CORS allowlist, rate limiting, request
  size limits, environment validation, and graceful shutdown.

**Not implemented:** authentication, user accounts, payments, document parsing,
or live AI generation.

## 4. Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, React Router 7, Vite 6, Tailwind CSS 3, Axios, lucide-react |
| Backend | Node.js (ESM), Express 5, Mongoose 8, Zod, Helmet, express-rate-limit, cors, dotenv |
| Database | MongoDB Atlas |
| Deployment | Vercel (frontend), Render (backend) |

## 5. Architecture overview

```
Browser (React SPA)
  │  fetch/axios  ──►  /api (dev proxy)  or  VITE_API_URL (production)
  ▼
Express API (server/src/server.js)
  │  Helmet → CORS allowlist → JSON body limit → rate limit → routes
  ▼
Controllers → Services → Mongoose model → MongoDB Atlas
```

- The API is stateless and unauthenticated by design.
- The frontend generates no analysis logic; it renders backend data.
- The dev server proxies `/api` to `http://localhost:5001`; production uses
  `VITE_API_URL` (see §8).

## 6. Project folder structure

```
.
├── render.yaml                 # Render Blueprint (rootDir: server)
├── client/
│   ├── index.html              # Theme initializer runs before React
│   ├── vercel.json             # SPA fallback for deep links
│   ├── src/
│   │   ├── App.jsx             # Routes
│   │   ├── pages/              # Dashboard, NewAnalysis, AnalysisResult,
│   │   │                       # History, ClientQuestions, ProjectBriefEditor, Settings
│   │   ├── components/         # Layout and UI primitives
│   │   ├── context/            # ThemeContext (theme persistence)
│   │   ├── services/api.js     # API client
│   │   └── utils/              # Constants and legacy demo helpers
│   └── .env.example
└── server/
    ├── docs/API_DOCUMENTATION.md
    ├── postman/                # Manual API collection
    ├── src/
    │   ├── server.js           # App setup, startup, graceful shutdown
    │   ├── config/             # db.js, env.js (validation)
    │   ├── middleware/         # error handling, Zod validation, rate limits
    │   ├── routes/controllers/services/validators/
    │   └── models/Analysis.js
    └── .env.example
```

`client/src/pages/NewBrief.jsx`, `RequestAnalysis.jsx`, and
`client/src/context/HistoryContext.jsx` are legacy files kept on disk but not
mounted in the canonical router.

## 7. Local setup

### Prerequisites

- Node.js 18+ (tested on Node 24)
- npm
- A MongoDB connection string (local MongoDB or Atlas)

### Install

```bash
cd server && npm install
cd ../client && npm install
```

## 8. Environment variables

Copy the examples and fill in real values. `.env` files are git-ignored.

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

### Backend (`server/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | **Yes** | `mongodb://` or `mongodb+srv://` connection string. |
| `PORT` | No | HTTP port. Default `5001`; Render assigns it automatically. |
| `NODE_ENV` | No | `development` or `production`. Enables error masking when `production`. |
| `CORS_ORIGIN` | **Yes in production** | Comma-separated browser origins, e.g. `https://briefready.vercel.app`. Development falls back to localhost origins. |

Startup fails with a clear message when configuration is missing or malformed.
Secret values are never logged; the database log line masks credentials.

### Frontend (`client/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | No | API base. Default `/api` (dev proxy). In production use the backend URL **including** `/api`, e.g. `https://briefready-api.onrender.com/api`. |

Only `VITE_*` values are exposed to the browser. Do **not** put secrets in
client environment variables — anything prefixed `VITE_` is public.

> Local note: an unused `NINE_ROUTER_API_KEY` may exist in a developer's
> `server/.env`; no code reads it. Remove it if not needed.

## 9. Frontend startup

```bash
cd client
npm run dev        # http://localhost:5175 (proxies /api to :5001)
npm run build      # production build in client/dist
npm run preview    # serve the build on :5175 with the same /api proxy
```

## 10. Backend startup

```bash
cd server
npm run dev        # nodemon
npm start          # production-style start
```

The server validates configuration, connects to MongoDB, then starts accepting
requests. If MongoDB is unreachable, startup exits with a non-zero code instead
of serving a half-working API. `SIGINT`/`SIGTERM` close the HTTP server and the
MongoDB connection.

## 11. API endpoints

Base URL: `http://localhost:5001` in development.

All responses use the envelope:

```json
{ "success": true, "data": { } }
```

```json
{ "success": false, "error": { "code": "…", "message": "…" } }
```

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | Liveness/readiness. `200` when MongoDB is connected, `503` otherwise. |
| POST | `/api/analysis` | Create an analysis from `{ "projectRequest": "…" }`. |
| GET | `/api/analyses` | List analyses, newest first. Query: `page`, `limit` (max 100), `search`. |
| GET | `/api/analyses/:id` | Fetch one analysis by 24-char MongoDB ObjectId. |
| PATCH | `/api/analyses/:id` | Update `questions` and/or `briefEditor` only. |
| DELETE | `/api/analyses/:id` | Delete one analysis. |

Notes:

- `search` is case-insensitive and matches `request`, `summary`, and
  `briefEditor.title`; it is applied in MongoDB before pagination.
- Invalid IDs return `400 VALIDATION_ERROR`; valid-but-missing IDs return `404 NOT_FOUND`.
- Rate limits: 300 requests / 15 min per IP on `/api`, 60 creates / 15 min.
- Request bodies are capped at 100 kB and must be valid JSON.
- Full reference: `server/docs/API_DOCUMENTATION.md` and the Postman collection.

## 12. MongoDB configuration

1. Create an Atlas cluster and a database user with read/write access.
2. Allow the backend host to connect (see §13 for the Render IP trade-off).
3. Copy the SRV connection string into `server/.env` as `MONGODB_URI`.
4. Start the backend; Mongoose creates the collection on first write.

Indexes:

- `{ createdAt: -1 }` supports newest-first sorting and pagination.
- A `request` text index exists, but Phase 8 search uses unanchored,
  case-insensitive regular expressions for substring matching. MongoDB text
  indexes cannot serve those queries, so search currently scans matching
  documents. This is fine at small scale; a text or Atlas Search index would
  change matching semantics (word/token matching instead of substrings).
- No additional indexes were added, because they would not be used by the
  current regex search and would add write overhead.

## 13. Deployment

No deployment is performed automatically. Follow these manual steps.

### A. MongoDB Atlas

1. Create a free (M0) cluster.
2. **Database Access** → add a user with a strong password.
3. **Network Access** → add the backend's egress IPs. Render's free tier uses
   dynamic outbound IPs, so `0.0.0.0/0` is commonly required; restrict this if
   you have static egress or a paid plan. Never reuse the database user
   password elsewhere.
4. **Connect → Drivers → Node.js** and copy the `mongodb+srv://…` URI.
5. Replace the database name with `briefready` (or your chosen name) and
   URL-encode special characters in the password.

### B. Render backend

1. Push the repository to GitHub/GitLab.
2. In Render: **New → Blueprint** (uses the root `render.yaml`) or **New → Web Service**.
   - Root directory: `server`
   - Runtime: Node
   - Build command: `npm ci`
   - Start command: `npm start`
   - Health check path: `/api/health`
3. Set environment variables:
   - `NODE_ENV=production`
   - `MONGODB_URI=<your Atlas URI>`
   - `CORS_ORIGIN=https://<your-vercel-domain>` (comma-separate multiple origins;
     no trailing slash). You can deploy first with a placeholder and update it
     after Vercel gives you the domain.
4. Deploy and confirm `https://<service>.onrender.com/api/health` returns
   `{"status":"ok","database":"connected"}`.
5. Render supplies `PORT`; do not hardcode it. The app binds to all interfaces.
6. Free instances sleep after inactivity; the first request after sleep can take
   ~30 seconds. The frontend shows its normal loading state during this time.

### C. Vercel frontend

1. Import the repository in Vercel.
2. Project settings:
   - Root directory: `client`
   - Framework preset: Vite
   - Build command: `npm run build`
   - Output directory: `dist`
3. Environment variable (Production and Preview):
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
4. Deploy. `client/vercel.json` rewrites unknown paths to `index.html`, so
   refreshing `/history`, `/analysis/:id`, etc. works.
5. Copy the production domain into Render's `CORS_ORIGIN` and redeploy Render.
   Preview deployments have dynamic URLs; add them explicitly if you need to
   test previews against the production API.

### D. Production API connectivity

- `VITE_API_URL` must include the `/api` prefix and use HTTPS.
- `CORS_ORIGIN` must exactly match the browser origin (scheme + host, no path or
  trailing slash). Multiple origins are comma-separated.
- Requests reuse no cookies or auth headers; the API is stateless.
- The theme initializer is inlined in `index.html`, so it also runs in the
  Vercel build.

### E. Final smoke test

1. Open the Vercel URL; refresh a nested route such as `/history`.
2. Toggle Light/Dark, refresh, and confirm the theme persists.
3. Create an analysis and verify it appears in History.
4. Search for a term and paginate the results.
5. Open an analysis, edit a question, and save.
6. Open the brief editor and save a brief.
7. Confirm `GET /api/health` is `200` and an unauthorized origin receives no
   `Access-Control-Allow-Origin` header.
8. Delete only a record you created during testing.

## 14. Current limitations

- **No live AI:** results are deterministic demo output (`_demo: true`), not an
  LLM. The UI discloses this.
- **No authentication or multi-user isolation:** anyone with the URL can create,
  edit, and delete analyses. Do not store sensitive client data in a public
  deployment.
- **No automated test suite:** verification is manual (Postman collection,
  build, syntax checks, API smoke tests). There are no unit/integration tests.
- **Search scalability:** unanchored regex search scans documents and is not
  index-backed; very large collections and unfiltered sorts can become slow.
- **Rate limiting is per process:** multiple Render instances do not share
  counters; use a shared store for horizontal scaling.
- **File upload is UI-only:** attachments are validated client-side but not
  parsed or stored; only the pasted text is analysed.
- **Dashboard statistics** are calculated from the first 100 records.
- **History search/page state is not in the URL**, so browser back/forward does
  not restore it.
- **No CSRF protection:** acceptable for this stateless, cookie-less API, but
  revisit if cookie auth is introduced.
- **Dependency advisories:** `npm audit` reports 3 server-side advisories whose
  fixes require major upgrades (Mongoose 8 → 9 for the MongoDB driver, Zod 3 →
  4). They were not force-upgraded in this phase because that is a breaking
  change needing a dedicated migration and regression pass. The client reports
  0 vulnerabilities.
- Legacy demo pages and `HistoryContext` remain on disk but are not routed.

## 15. Credits and third-party licenses

This project is released under the **MIT License**.

Built with open-source software, including React, React Router, Vite, Tailwind
CSS, Express, Mongoose, MongoDB Node.js driver, Zod, Axios, lucide-react,
Helmet, express-rate-limit, cors, and dotenv. Each dependency is distributed
under its own license (mostly MIT/ISC/BSD); see the respective package's
`LICENSE` file in `node_modules` for the exact terms. The demo analysis logic
was written for this project.
