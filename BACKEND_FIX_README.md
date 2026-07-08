# CampusShield — Backend Connection Fix Guide

## What Was Fixed

| Problem | Fix Applied |
|---|---|
| `VITE_BACKEND_URL=https://your-backend.onrender.com` | Changed to `http://localhost:5000` / `http://localhost:8000` |
| No centralized axios config | Created `src/lib/api.js` with interceptors + auth headers |
| No Express/Node backend | Created full Express server in `express-backend/` |
| No health endpoint | `GET /api/health` returns `{ "status": "ok" }` |
| CORS blocking localhost | Both `:3000` and `:5173` now explicitly allowed |
| No demo users | Admin and User seeded automatically on startup |
| No connection status UI | `BackendStatusBadge` component + `useBackendStatus` hook |

---

## Project Structure

```
HAL_LORD_CODERS-master/
├── .env                          ← Frontend env (fixed)
├── .env.example                  ← Frontend env template
├── src/
│   ├── lib/
│   │   ├── api.js                ← NEW: centralized axios instance
│   │   ├── useBackendStatus.js   ← NEW: health-check hook
│   │   └── backendApi.js         ← Fixed URL (was hardcoded to onrender.com)
│   └── components/ui/
│       └── BackendStatusBadge.jsx ← NEW: shows Connected/Disconnected
├── express-backend/              ← NEW: Node.js/Express server
│   ├── .env                      ← Backend env
│   ├── package.json
│   └── src/
│       ├── server.js             ← Entry point
│       ├── routes/auth.js        ← POST /api/auth/register & login
│       ├── middleware/auth.js    ← JWT protect middleware
│       ├── models/User.js        ← Mongoose User model
│       └── config/seed.js        ← Demo user seeder
└── backend/api_server/           ← Existing FastAPI backend (unchanged logic)
    └── .env.example              ← Updated CORS origins
```

---

## Quick Start

### 1. Frontend

```bash
# In project root
cp .env.example .env        # already done — values are set

npm install
npm run dev                 # runs on http://localhost:5173
```

### 2. Express Backend (Node.js + MongoDB)

```bash
cd express-backend

# Install dependencies
npm install

# Make sure MongoDB is running locally, then:
npm run dev                 # runs on http://localhost:5000
```

The server **auto-seeds** demo users on first start.

### 3. FastAPI Backend (Python — optional)

```bash
cd backend/api_server
cp .env.example .env        # fill in Supabase + DB credentials

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

---

## API Endpoints (Express)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/health` | None | Health check |
| POST | `/api/auth/register` | None | Register new user |
| POST | `/api/auth/login` | None | Login, receive JWT |
| GET | `/api/auth/me` | Bearer JWT | Get current user |

### Register
```json
POST /api/auth/register
{ "name": "Alice", "email": "alice@example.com", "password": "Alice@123" }
```

### Login
```json
POST /api/auth/login
{ "email": "alice@example.com", "password": "Alice@123" }
```
Returns: `{ "token": "eyJ...", "user": { "id": "...", "name": "...", ... } }`

---

## Demo Users

| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | Admin@123 |
| User | user@example.com | User@123 |

---

## Using the Axios API in Frontend Components

```jsx
import api, { authApi, saveSession } from "../lib/api";

// Login
const { data } = await authApi.login("user@example.com", "User@123");
saveSession(data.token, data.user);   // persists to localStorage

// Authenticated request (token injected automatically)
const { data: profile } = await api.get("/api/auth/me");
```

## Showing Backend Status

```jsx
import BackendStatusBadge from "./components/ui/BackendStatusBadge";

// In your Navbar or layout:
<BackendStatusBadge />
// Displays: 🟢 Backend Connected  or  🔴 Backend Disconnected
```

---

## Environment Variables Reference

### Frontend (`.env`)
| Variable | Default | Description |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000` | Express backend URL |
| `VITE_BACKEND_URL` | `http://localhost:8000` | FastAPI backend URL |
| `VITE_SUPABASE_URL` | — | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | — | Supabase anon key |

### Express Backend (`express-backend/.env`)
| Variable | Default | Description |
|---|---|---|
| `PORT` | `5000` | Server port |
| `MONGODB_URI` | `mongodb://localhost:27017/campusshield` | MongoDB connection |
| `JWT_SECRET` | — | **Change this in production!** |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:5173` | Allowed origins |

---

## Troubleshooting

**"Cannot reach the backend"**
→ Make sure `npm run dev` is running inside `express-backend/`
→ Check PORT=5000 is not taken by another process

**"CORS error in browser console"**
→ Confirm `CORS_ORIGINS` in `express-backend/.env` includes your frontend URL

**"MongoDB connection failed"**
→ Start MongoDB: `mongod` (local) or use a MongoDB Atlas URI
→ The server still starts; only DB-dependent routes will fail

**Login returns 401**
→ Run `npm run seed` in `express-backend/` to re-create demo users
