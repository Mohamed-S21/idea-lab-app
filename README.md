# DAUST IDEA LAB platform

Web platform for **DAUST IDEA LAB**, the innovation club of DAUST
(final project of CS 2433 Web Development, Fall 2026).

It has three parts:

- a **public site** (home, about, team, gallery, announcements, events),
- a **member dashboard** (registrations, teams, documents, quizzes),
- a **management system (CMS)** for the admin.

The interface is available in English and French.

> Work in progress: this README is completed at the end of the project.

## Stack

| Part | Technologies |
|---|---|
| `client/` | React, Vite, React Router 7, plain JavaScript and CSS |
| `server/` | Node.js (ES modules), Express 5, Prisma 7, express-session, bcryptjs |
| Database | Supabase Postgres (through the session pooler, TLS with certificate check) |
| Hosting | Frontend on Vercel, backend on Render |

## Run it on your computer

Requirements: Node.js 22.12 or newer.

```bash
# 1. Server
cd server
npm install
cp .env.example .env        # then fill in the values
# put the Supabase CA certificate in server/certs/supabase-ca.crt
npm run db:test             # checks the database connection
npm run db:migrate          # creates the tables
npm run db:seed             # creates the first admin
npm run dev                 # API on http://localhost:4000

# 2. Client (another terminal)
cd client
npm install
npm run dev                 # site on http://localhost:5173
```

In development, Vite forwards `/api` to the Express server, so the browser sees a single site.

## Security choices

- Login with a session stored in the database (express-session + a small Prisma store).
- Session cookie: `httpOnly`, `sameSite: lax`, `secure` in production, 2 hours of inactivity.
- Passwords hashed with bcrypt. The session id is regenerated at login.
- Every rule is checked by the server: `requireAuth` (401) and `requireRole("ADMIN")` (403).
- Rate limiting on login and registration.
- All errors use one shape: `{ "error": { "code", "message", "details?" } }`.
