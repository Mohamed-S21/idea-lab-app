# DAUST IDEA LAB platform

Web platform for **DAUST IDEA LAB**, the innovation club of DAUST
(final project of CS 2433 Web Development, Fall 2026).

Live site: https://client-bay-theta-44.vercel.app

It has three parts:

- a **public site**: home, events, news, about (club roles), team, gallery;
- a **member space**: event registrations with a waiting list, profile, optional applications for club roles, news, account settings;
- an **admin area (CMS)**: events, club roles and applications, members (search, deactivate, admin role, CSV), announcements, group emails with a daily limit, gallery, site texts and pictures.

The interface is available in English and French.

## Stack

| Part | Technologies |
|---|---|
| `client/` | React, Vite, React Router 7, plain JavaScript and CSS |
| `server/` | Node.js (ES modules), Express 5, Prisma 7, express-session, bcryptjs, multer, express-rate-limit |
| Database | Supabase Postgres (session pooler, TLS with certificate check) |
| Files | Supabase Storage (`public-images`, `private-docs`), only used by the server |
| Emails | Resend (or printed in the terminal with `EMAIL_MODE=console`) |
| Hosting | Frontend on Vercel (forwards `/api` to Render), backend on Render |

## Run it on your computer

Requirements: Node.js 22.12 or newer.

```bash
# 1. Server
cd server
npm install
cp .env.example .env        # then fill in the values
npm run db:test             # checks the database connection
npm run db:migrate          # creates the tables
npm run db:seed             # first admin, activities and club roles
npm run db:seed:demo        # optional: 10 fictional demo members (npm run db:demo:clear removes them)
npm run storage:setup       # creates the two Supabase Storage buckets
npm run dev                 # API on http://localhost:4000

# 2. Client (another terminal)
cd client
npm install
npm run dev                 # site on http://localhost:5173
```

In development, Vite forwards `/api` to the Express server, so the browser sees a single site.

## Deployment

- **Render** (root directory `server`): build `npm ci && npm run build` (runs `prisma migrate deploy`), start `npm start`, environment variables from `server/.env.example`.
- **Vercel** (root directory `client`): `client/vercel.json` forwards `/api/:path*` to Render and serves `index.html` for every other path.

## Security choices

- Login with a session stored in the database (express-session + a small Prisma store); the session id is regenerated at login.
- Session cookie: `httpOnly`, `sameSite: lax`, `secure` in production, 2 hours of inactivity.
- Passwords hashed with bcrypt (cost 12); a wrong email and a wrong password take the same time.
- Every rule is checked by the server: `requireAuth` (401) and `requireRole("ADMIN")` (403); registration never accepts a role; the last active admin cannot be removed.
- Every input is validated on the server; all errors use one shape: `{ "error": { "code", "message", "details?" } }`.
- Rate limits on login, registration, forgot password and change password (sized for a shared campus IP).
- Forgot password: same answer for every email, random token stored as a SHA-256 hash, valid 30 minutes, used once, ends all sessions.
- Uploads: 5 MB, real file type read from the first bytes, random file names; the Supabase secret key never reaches the browser.
- Group emails: preview and confirmation, daily limit with a reserve for password resets, signed unsubscribe links.
- CSV exports are protected against formula injection; the API answers with `Cache-Control: no-store`.

## Not done yet

Event checklists, teams, document uploads, QR check-in, forms and the live quiz are planned for the next phases.
