# Authentication System

A small, full-stack admin authentication system. Register and log in store the JWT in an **HttpOnly cookie** (not `localStorage`), every admin route on the frontend is protected by a single `RequireAdmin` guard, and every protected backend route is gated by one `authMiddleware`.

## Tech stack

- **Frontend:** React 19 + Vite, React Router v7 (data router), JavaScript (no TypeScript)
- **Backend:** Node.js + Express, MySQL (`mysql2/promise`), JWT (`jsonwebtoken`), `bcrypt`, `cookie-parser`
- **Auth:** JWT signed server-side, delivered as an HttpOnly cookie named `admin_token`

## Features

- Register / login / logout / `me` endpoints
- Password hashing with bcrypt
- JWT in HttpOnly cookie, 1-day expiry
- Logout clears the cookie server-side
- One reusable `RequireAdmin` guard for all admin pages
- Array-driven admin route config — add a page by appending one entry
- Strict CORS: single origin + `credentials: true`
- End-to-end curl test script covering 16 cases

## Folder structure

```
auth/
├── backend/
│   ├── server.js                       Express app entry
│   ├── .env                            DB creds, JWT_SECRET, PORT
│   ├── config/
│   │   └── db.js                       mysql2 pool
│   ├── src/
│   │   ├── controller/
│   │   │   └── authController.js       register, login, me, logout
│   │   ├── middleware/
│   │   │   └── authMiddleware.js       verifies admin_token cookie
│   │   └── routers/
│   │       ├── auth.js                 /api/auth/* (public + protected)
│   │       ├── admin/index.js          /admin/* (all protected)
│   │       ├── main.js                 public site routes
│   │       └── switch.js               mounts the above
│   └── tests/
│       └── auth.sh                     end-to-end curl test
└── app/
    ├── index.html
    ├── vite.config.js
    ├── .env                            VITE_API_URL
    └── src/
        ├── main.jsx                    createBrowserRouter setup
        ├── App.jsx                     public landing page
        ├── middleware/
        │   └── RequireAdmin.jsx        admin route guard
        └── pages/
            ├── Login.jsx
            ├── Register.jsx
            ├── Admin.jsx
            ├── Products.jsx
            └── Users.jsx
```

## Backend setup

```bash
cd backend
npm install
```

Create the database and table:

```sql
CREATE DATABASE IF NOT EXISTS news_db;
USE news_db;
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'admin',
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

Start it:

```bash
npm run dev
```

Server listens on the port set in `.env` (default `3010`).

## Frontend setup

```bash
cd app
npm install
npm run dev
```

Vite serves the SPA at `http://localhost:5173`. The CORS origin on the backend is locked to that URL — if Vite falls back to a different port, kill the process holding 5173.

## Environment variables

`backend/.env`:

```env
PORT=3010
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_db_password
DB_NAME=news_db
JWT_SECRET=change_me_to_a_long_random_string
NODE_ENV=development
```

`app/.env`:

```env
VITE_API_URL=http://localhost:3010/api
```

## API endpoints

| Method | Path                  | Auth | Body                          | Result                                   |
|--------|-----------------------|------|-------------------------------|------------------------------------------|
| POST   | `/api/auth/register`  | none | `{ name, email, password }`   | `201 { user }`, sets `admin_token` cookie |
| POST   | `/api/auth/login`     | none | `{ email, password }`         | `200 { user }`, sets `admin_token` cookie |
| POST   | `/api/auth/logout`    | none | —                             | `200 { message }`, clears the cookie     |
| GET    | `/api/auth/me`        | cookie | —                           | `200 { user }`                           |
| GET    | `/admin`              | cookie | —                           | `200 { message, user }`                  |

Errors return `{ message }` with the matching HTTP status (`400`, `401`, `409`, `500`).

The `admin_token` cookie is set with:

```js
{ httpOnly: true, sameSite: "lax", secure: NODE_ENV === "production", maxAge: 24 * 60 * 60 * 1000 }
```

## Auth flow

1. The user submits the register or login form. The frontend POSTs with `credentials: "include"` so the browser will store any `Set-Cookie` reply.
2. The backend validates input, `bcrypt.compare`s the password (or `bcrypt.hash`es a new one), and signs a JWT containing `{ id, email, role }` with `JWT_SECRET` and a 1-day expiry.
3. The JWT is sent back in an HttpOnly cookie named `admin_token`. JavaScript on the page **cannot read it** — only the browser and the server can.
4. Every subsequent fetch from the frontend includes `credentials: "include"`. The browser attaches the cookie automatically.
5. The backend `authMiddleware` reads `req.cookies.admin_token`, verifies it, and puts the decoded user on `req.user`. It is applied once via `router.use(authMiddleware)`, then every route below that line is protected.
6. On the frontend, `RequireAdmin` calls `GET /api/auth/me` on mount. While waiting it shows a loading screen. On `200` it renders `<Outlet context={{ admin }} />` and child pages read the user via `useOutletContext()`. On `401` it renders `<Navigate to="/login" replace />`.
7. Logout posts to `/api/auth/logout`, the server clears the cookie, the frontend redirects to `/login`.

There is **no `localStorage`** anywhere in the frontend. Search the source tree to confirm.

## Test checklist

The script at `backend/tests/auth.sh` runs all of these against a live backend:

1. **Register**
   - `POST /api/auth/register` returns `201`
   - Response sets the `admin_token` cookie
   - Response body has no `password` field
2. **Login**
   - Wrong password → `401`
   - No cookie set on a failed login
   - Correct password → `200`
   - Cookie set on a successful login
3. **`/api/auth/me`**
   - No cookie → `401`
   - Valid cookie → `200` and returns the logged-in user
4. **Admin route**
   - `GET /admin` without cookie → `401`
   - `GET /admin` with valid cookie → `200` and returns `{ message, user }`
5. **Logout**
   - `POST /api/auth/logout` → `200`
   - Cookie is cleared
   - A follow-up `GET /api/auth/me` returns `401`

## Run commands

```bash
# Terminal 1 — backend
cd backend
npm run dev

# Terminal 2 — frontend
cd app
npm run dev

# Terminal 3 — automated tests (Git Bash on Windows)
cd backend
bash tests/auth.sh
```

Expected test output:

```
RESULT: 16 passed, 0 failed
```
