# BriefReady API Documentation

## Overview

The BriefReady backend API provides endpoints for creating, retrieving, updating, and deleting project requirement analyses. It is built with Node.js, Express 5, and MongoDB (Mongoose). The API is designed to support the BriefReady frontend workflow: submit a client request, generate a structured analysis, manage clarification questions, and edit a project brief.

No authentication is required in this phase.

## MongoDB Atlas Setup

The backend uses MongoDB Atlas as its only database. You must configure a `MONGODB_URI` in `server/.env` before the server can start.

### Prerequisites

1. Create a MongoDB Atlas cluster (free tier is sufficient).
2. Create a database user with read/write permissions on the `briefready` database.
3. Add your current IP address to the Atlas **Network Access** allowlist.
4. Obtain the connection string from Atlas (click "Connect" → "Drivers" → "Node.js").

### Connection String Format

Use the standard `mongodb+srv://` SRV format provided by Atlas:

```
mongodb+srv://<username>:<password>@<cluster-hostname>/<database>?retryWrites=true&w=majority
```

- Replace `<username>` and `<password>` with your Atlas database user credentials.
- Replace `<cluster-hostname>` with your Atlas cluster hostname (e.g., `briefready.abc1234.mongodb.net`).
- Replace `<database>` with `briefready`.
- **Never hardcode credentials.** Always use environment variables.
- **Never use `0.0.0.0/0`** as a permanent Network Access solution.

### Environment Variables

Create `server/.env` from `server/.env.example` and fill in `MONGODB_URI`:

| Variable | Description | Required | Example |
|---|---|---|---|
| `PORT` | HTTP server port | No | `5001` |
| `NODE_ENV` | Environment mode | No | `development` |
| `CORS_ORIGIN` | Comma-separated allowed browser origins. Required in production; development falls back to localhost origins. | **Yes in production** | `https://briefready.vercel.app` |
| `MONGODB_URI` | MongoDB Atlas connection string | **Yes** | `mongodb+srv://user:pass@cluster.mongodb.net/briefready?retryWrites=true&w=majority` |

Startup validation fails fast with a clear message when a required variable is
missing or malformed. Secret values are never logged.

**Never commit `.env`.** It is excluded by `.gitignore`. `.env.example` contains placeholders only.

## Backend Startup

```bash
# Install dependencies (one-time)
cd server
npm install

# Start in development mode (auto-restart on changes)
npm run dev

# Start in production mode
npm start
```

- Default port: `5001`
- Override port: `PORT=5050 npm start`
- The server connects to MongoDB **before** accepting HTTP requests.
- On startup, the console logs the masked connection URI (credentials hidden).

## API Endpoints

Base URL: `http://localhost:5001` (or `http://localhost:<PORT>` if overridden)

### A. Health Check

**GET** `/api/health`

Verifies the backend is running and MongoDB is connected.

**Headers:** None required.

**Response (200 OK):**
```json
{
  "status": "ok",
  "service": "briefready-server",
  "database": "connected"
}
```

**Response (503 Service Unavailable) — database not connected:**
```json
{
  "status": "degraded",
  "service": "briefready-server",
  "database": "disconnected"
}
```

---

### B. Create Analysis

**POST** `/api/analysis`

Accepts a client project request, runs deterministic analysis, and stores the result in MongoDB.

**Headers:**
- `Content-Type: application/json`

**Request body:**
```json
{
  "projectRequest": "I need a modern website for my business as soon as possible. It should look professional and have a contact form."
}
```

| Field | Type | Required | Constraints | Description |
|---|---|---|---|---|
| `projectRequest` | string | Yes | 20–5000 characters | The original client request text. |

**Response (201 Created):**
```json
{
  "success": true,
  "message": "Analysis created successfully",
  "data": {
    "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
    "id": "analysis-1712345678901",
    "request": "I need a modern website for my business as soon as possible. It should look professional and have a contact form.",
    "summary": "I need a modern website for my business as soon as possible. It should look professional and have a contact form.",
    "functionalRequirements": [
      {
        "id": "fr-1",
        "requirement": "It should look professional and have a contact form.",
        "evidence": "It should look professional and have a contact form.",
        "status": "confirmed"
      }
    ],
    "nonFunctionalRequirements": [...],
    "userStories": [...],
    "acceptanceCriteria": [...],
    "moscow": { "must": [...], "should": [...], "could": [...], "wont": [...] },
    "risksAndClarifications": [...],
    "briefSections": [...],
    "questions": [],
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z",
    "_demo": true
  }
}
```

**Response (400 Bad Request):**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      { "path": "projectRequest", "message": "Project request must be at least 20 characters" }
    ]
  }
}
```

---

### C. Get All Analyses

**GET** `/api/analyses`

Retrieves saved analyses, newest first, with optional pagination.

**Headers:** None required.

**Query parameters:**
| Field | Type | Default | Description |
|---|---|---|---|
| `page` | integer | 1 | Page number (1-based) |
| `limit` | integer | 20 | Items per page (max 100) |
| `search` | string | — | Case-insensitive literal match over `request`, `summary`, and `briefEditor.title`, applied before pagination (max 200 chars). |

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "items": [
      {
        "_id": "64f8a1b2c3d4e5f6a7b8c9d0",
        "id": "analysis-1712345678901",
        "request": "...",
        "summary": "...",
        "createdAt": "2024-01-01T00:00:00.000Z",
        "_demo": true
      }
    ],
    "total": 1,
    "page": 1,
    "limit": 20,
    "totalPages": 1
  }
}
```

Handles an empty database correctly (returns `items: []` and `total: 0`).

---

### D. Get Analysis by ID

**GET** `/api/analyses/:id`

Retrieves a single complete analysis by MongoDB ObjectId.

**Headers:** None required.

**URL parameters:**
| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string | Yes | MongoDB ObjectId (24 hex chars) |

**Response (200 OK):** Same shape as Create Analysis response data, wrapped in `{ success: true, data: ... }`.

**Response (400 Bad Request):** Invalid ObjectId format.
**Response (404 Not Found):** Analysis does not exist.

---

### E. Update Analysis

**PATCH** `/api/analyses/:id`

Saves user edits to the generated client questions and project brief. Only `questions` and `briefEditor` fields are editable. Immutable/system-managed fields (request, summary, createdAt, etc.) cannot be overwritten.

**Headers:**
- `Content-Type: application/json`

**URL parameters:**
| Field | Type | Required |
|---|---|---|---|
| `id` | string | Yes |

**Request body (partial, only editable fields):**
```json
{
  "questions": [
    {
      "id": "q-custom-1",
      "question": "What is the preferred color scheme?",
      "priority": "High",
      "relatedRequirement": "Visual design",
      "sourceItemId": "q-custom-1",
      "sourceType": "manual",
      "evidence": "",
      "why": "Client needs to confirm branding preferences."
    }
  ],
  "briefEditor": {
    "title": "Project Brief — Updated",
    "overview": "Updated project overview.",
    "constraints": "To be confirmed."
  }
}
```

| Field | Type | Required | Description |
|---|---|---|---|
| `questions` | array | No | Array of clarification question objects |
| `briefEditor` | object | No | Editable project brief draft |

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Analysis updated successfully",
  "data": { ...updated analysis object... }
}
```

**Response (400 Bad Request):** Invalid ID or invalid payload (unknown fields rejected by strict schema).
**Response (404 Not Found):** Analysis does not exist.

---

### F. Delete Analysis

**DELETE** `/api/analyses/:id`

Deletes a saved analysis from MongoDB.

**Headers:** None required.

**URL parameters:**
| Field | Type | Required |
|---|---|---|---|
| `id` | string | Yes |

**Response (200 OK):**
```json
{
  "success": true,
  "message": "Analysis deleted successfully"
}
```

**Response (400 Bad Request):** Invalid ObjectId format.
**Response (404 Not Found):** Analysis does not exist.

---

## Error Response Format

All errors follow a consistent structure:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR\|NOT_FOUND\|INTERNAL_SERVER_ERROR",
    "message": "Human-readable description",
    "details": [ ... optional validation details ... ]
  }
}
```

Status codes used:
- `200` — Success (GET, PATCH, DELETE)
- `201` — Created (POST)
- `400` — Validation error / bad request
- `404` — Resource not found
- `503` — Service degraded (database disconnected, health endpoint)
- `500` — Internal server error

Stack traces are never exposed in production (`NODE_ENV=production`).

---

## Data Model

The `analysis` MongoDB collection stores one document per analysis:

| Field | Type | Description |
|---|---|---|
| `id` | string | Custom analysis identifier (e.g., `analysis-1712345678901`) |
| `request` | string | Original client request text (preserved verbatim) |
| `summary` | string | Auto-generated summary |
| `functionalRequirements` | array | Confirmed functional requirements with evidence |
| `nonFunctionalRequirements` | array | Unclear non-functional requirements with evidence |
| `userStories` | array | User story statements |
| `acceptanceCriteria` | array | Acceptance criteria linked to requirements |
| `moscow` | object | MoSCoW priority buckets |
| `risksAndClarifications` | array | Risks and clarification items |
| `briefSections` | array | Generated brief sections |
| `questions` | array | Editable client clarification questions |
| `briefEditor` | object | Editable project brief draft |
| `createdAt` | date | Creation timestamp |
| `updatedAt` | date | Last update timestamp |
| `_demo` | boolean | Marks demo/deterministic analysis output |

Indexes: `createdAt` (descending), `request` (text).

---

## Postman Collection

A Postman Collection v2.1 file is provided for manual testing:

**File:** `server/postman/BriefReady.postman_collection.json`

**How to import:**
1. Open Postman.
2. Click **Import** → **Upload Files**.
3. Select `server/postman/BriefReady.postman_collection.json`.
4. The collection will appear with collection variables `baseUrl` (default `http://localhost:5001`) and `analysisId` (empty).
5. If your server runs on a different port, update the `baseUrl` variable.

**Collection variables:**
- `baseUrl` — the API base URL (default `http://localhost:5001`)
- `analysisId` — automatically populated after Create Analysis; used by subsequent requests

**Recommended testing order:**
1. **Health Check** — confirm server and database are up.
2. **Create Analysis** — submits a request; saves `_id` into `analysisId` automatically.
3. **Get All Analyses** — confirms the analysis appears in the list.
4. **Get Analysis by ID** — retrieves the full analysis using `analysisId`.
5. **Update Analysis** — modifies questions/briefEditor using `analysisId`.
6. **Delete Analysis** — removes the analysis using `analysisId`.
7. **Negative tests** — verify error handling for invalid inputs.

---

## Manual Verification Steps

1. Create `server/.env` from `server/.env.example`, adding your Atlas `MONGODB_URI`.
2. Start MongoDB Atlas (ensure your IP is in the Network Access allowlist).
3. Install dependencies: `cd server && npm install`
4. Start the server: `npm run dev` (or `npm start`)
5. Open the health endpoint: `GET http://localhost:5001/api/health`
6. Import the Postman collection and run the requests in order.

---

## Troubleshooting

### MongoDB Connection Errors

| Error | Likely Cause | Fix |
|---|---|---|
| `MONGODB_URI environment variable is not defined` | `server/.env` missing or `MONGODB_URI` not set | Create `server/.env` with `MONGODB_URI=<your-atlas-uri>` |
| `Unable to reach MongoDB` | Network/IP allowlist, DNS, or cluster paused | Add your IP to Atlas Network Access; check cluster status |
| `MongoDB authentication failed` | Wrong username/password | Verify credentials in `MONGODB_URI` |
| `Invalid MONGODB_URI format` | Wrong URI scheme or syntax | Use `mongodb+srv://` format from Atlas |
| `MongoParseError` | Special characters in password not URL-encoded | URL-encode `@`, `:`, `/` in password |

### Never Use `0.0.0.0/0`

Do not add `0.0.0.0/0` to Atlas Network Access as a permanent solution. Add only your current development IP address.

### Server Port Already in Use

If port 5001 is occupied, override with `PORT=<free-port> npm start`.

---

## Notes

- The analysis logic is deterministic/demo (keyword-based extraction). It is clearly marked with `_demo: true`. No AI provider (Gemini or otherwise) is integrated in this phase.
- File uploads are not supported in this phase.
- Frontend files were not modified during this backend implementation.
