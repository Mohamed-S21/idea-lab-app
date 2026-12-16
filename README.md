# DAUST IDEA LAB platform

Web platform for **DAUST IDEA LAB**, the innovation club of DAUST
(final project of CS 2433 Web Development, Fall 2026).

Live site: https://client-bay-theta-44.vercel.app

The whole interface is available in **English and French** (the language follows the browser; the FR/EN button saves the choice).

The header only shows the pages of the site, the FR/EN button and one account button: **Log in** for visitors, **Dashboard** for members. Everything personal is in the dashboard, which has a panel on the left with "My space" and, for admins, every administration section (on a phone the panel opens with a "Sections" button).

![Home page](docs/screenshots/home.png)

## Features

**Visitors**
- Home, about (club roles from the database), team (members who chose to appear), gallery, news.
- Events with filters; an event without a date shows "Date to be announced".
- "Add to my calendar" (.ics file) for dated events.

**Members**
- Account: register, log in, forgot / reset password, change password, profile, club emails on or off.
- Member code (IDL-0001) and a member space with the next event, registrations, news, forms and live quizzes.
- Event registration with a capacity and a waiting list (no club acceptance needed).
- On the event page: entrance QR code, checklist ("what to prepare"), teams (create, join with a 6-character code, leave), document upload before a deadline (PDF, DOCX, PPTX).
- Optional applications for club roles opened by the admin.
- Forms (one answer, editable while the form is open).
- Live quiz on the phone, refreshed every 2 seconds.
- Idea board: share project ideas and vote.

**Admins (CMS)**
- An overview dashboard: key numbers, quick actions, upcoming events (registered, waiting list, checklist, teams), a "to prepare" list computed from the data (missing date or place, no checklist, event in 7 days, upload deadline, quiz still live, drafts, open forms, emails running low, applications to review) and the recent activity (registrations, new members, announcements, emails, ideas).
- Events with all fields, pictures, teams, upload deadline, checklist; registrations and documents.
- Event day: check-in by scanning the member's QR code, or by email / member code.
- Club roles and applications; members (search, deactivate, admin role, CSV; the last admin is protected).
- Announcements (public or members only), group emails with preview, confirmation, daily limit and log.
- Site texts and pictures in EN/FR, gallery.
- Forms with an answers table and CSV export; live quizzes with a projector screen; attendance statistics.

| Member space | Live quiz on a phone |
|---|---|
| ![Member space](docs/screenshots/dashboard.png) | ![Live quiz](docs/screenshots/quiz-phone.png) |

| Events | Idea board |
|---|---|
| ![Events](docs/screenshots/events.png) | ![Idea board](docs/screenshots/ideas.png) |

| Admin overview | Quiz projector screen |
|---|---|
| ![Admin overview](docs/screenshots/admin.png) | ![Quiz live screen](docs/screenshots/quiz-live.png) |

*Screenshots taken with fictional demo accounts ("Demo"); the numbers on the admin page include them.*

## Stack

| Part | Technologies |
|---|---|
| `client/` | React, Vite, React Router 7, plain JavaScript and CSS |
| `server/` | Node.js (ES modules), Express 5, Prisma 7, express-session, bcryptjs, multer, express-rate-limit, qrcode, resend |
| Database | Supabase Postgres (session pooler, TLS with certificate check) |
| Files | Supabase Storage (`public-images`, `private-docs`), only used by the server |
| Emails | Resend (or printed in the terminal with `EMAIL_MODE=console`) |
| Hosting | Frontend on Vercel (forwards `/api` to Render), backend on Render |

Live updates use **polling** (a request every 2 seconds), not WebSockets: simple, and enough for a club quiz.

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
- **Vercel** (root directory `client`): `client/vercel.json` forwards `/api/:path*` to Render, serves `index.html` for every other path and adds the security headers.

## Demo content

- `npm run db:seed:demo` creates 10 fictional members (last name "Demo", `isDemo`), and `npm run db:demo:clear` removes them. Demo accounts never receive emails.
- The live site also has a demo announcement, an open form ("What should we do next?") and a quiz left as a draft, ready to be run live from **Live quizzes → Live screen**.

## Security choices

- **Sessions**: stored in the database (express-session + a small Prisma store); new session id at login; cookie `httpOnly`, `sameSite: lax`, `secure` in production; logged out after 2 hours without activity.
- **Passwords**: bcrypt (cost 12); a wrong email and a wrong password take the same time; forgot password gives the same answer for every email, uses a random token stored as a SHA-256 hash, valid 30 minutes, used once, and ends all sessions.
- **Rights**: every rule is checked by the server (`requireAuth` 401, `requireRole("ADMIN")` 403); registration never accepts a role; members only read and change their own data; private documents answer 404 to people who may not see them.
- **Input**: everything validated on the server; one error shape `{ "error": { "code", "message", "details?" } }` translated by React.
- **Race conditions**: last seat, last team place, double QR scan, double quiz answer and "remove the last admin" are protected by row locks or unique constraints in the database.
- **Rate limits** on login, registration, forgot password and change password (sized for the shared campus IP), plus daily caps on reset emails and ideas.
- **Files**: real type read from the first bytes, 5 MB pictures / 10 MB documents, random names; private documents only through 60-second signed links; the Supabase secret key never reaches the browser.
- **Quiz**: timing and points computed with the server's clock; the right answer is never sent before the question closes.
- **HTTP headers**: `Content-Security-Policy` (only our own scripts), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`; `Cache-Control: no-store` on the API.
- **CSV exports** are protected against formula injection.

## Tests

Each phase was tested against the real API (locally through the Vite proxy and online through Vercel → Render) with scripted checks, including concurrent requests, and in the browser at desktop and phone sizes. Test accounts use `@example.test` addresses and are deleted after each run.

## Known limits

- Without a verified email domain, Resend only delivers to the address of the Resend account (`onboarding@resend.dev` as sender). To email every member, verify a domain in Resend and set `EMAIL_FROM` to an address of that domain.
- The development computer and the live site share one Supabase project.
- `npm audit` reports 3 issues in a dependency of the Prisma command-line tool; the only fix is a major downgrade of Prisma, so it is not applied.
