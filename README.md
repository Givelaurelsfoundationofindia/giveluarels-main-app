# Give Laurels Foundation — GTST+ Scholarship Platform

Full-stack rebuild: React frontend + Node.js/Express backend + Supabase (Postgres + Storage).

```
frontend/     React app (public site + student dashboard + admin dashboard),
              plus a Capacitor-wrapped native Android build of that same site
backend/      Express API wired to Supabase - shared by every client below
mobile-app/   Standalone React Native / Expo app (student registration + exam flow)
supabase/     SQL migrations (applied with the Supabase CLI)
```

### Two separate mobile Android apps - both intentional, both live

It's easy to mistake one of these for leftover/dead code, so to be explicit:

1. **`frontend/` + `frontend/android/` + `frontend/capacitor.config.ts` +
   `frontend/src/mobile/`** - Capacitor wraps the *website itself* in a native
   Android shell. `frontend/src/App.js` branches every major route (login,
   signup, payment, student dashboard, BDM portal) between the desktop
   components and a parallel set of `Mobile*.jsx` components via
   `Capacitor.isNativePlatform()`. `frontend/resources/` holds this build's
   icon/splash source art.
2. **`mobile-app/`** - a from-scratch React Native / Expo SDK 54 app with its
   own native UI, entirely separate code from `frontend/`. Talks to the same
   backend API as everything else.

Both call the same `backend/` API and the same Supabase database - registration,
document, and payment data stay in sync across all clients regardless of which
one a student used. Neither is a duplicate of the other in the sense of being
safe to delete; they're two different native-Android strategies shipped side
by side. If one is ever formally deprecated, update this section rather than
leaving both undocumented.

## Run locally

```bash
# 1. Backend (port 8080)
cd backend
npm install
npm start

# 2. Frontend (port 3000)
cd frontend
npm install
npm start
```

- Site: http://localhost:3000
- Admin: http://localhost:3000/admin/login — seeded login `admin@givelaurelsfoundation.com` / `Admin@123` (change via ADMIN_* in backend/.env before first boot, or update in DB)
- API health: http://localhost:8080/api/health

## Provider keys (backend/.env)

| Key | Status | Behaviour until provided |
|---|---|---|
| `EASEBUZZ_KEY` / `EASEBUZZ_SALT` | pending from client | Local **mock checkout page** simulates success/failure so the whole flow works end-to-end |
| `MSG91_AUTH_KEY` / `MSG91_TEMPLATE_ID` | pending from client | OTPs print to the backend console; `000000` always accepted |

Drop the keys in `backend/.env` and restart — no code change needed.
Set `EASEBUZZ_ENV=prod` for the live gateway (default `test`).

## Payment flow

1. Frontend `POST /api/payment/create-order` → backend re-derives the fee
   (₹99 government / ₹299 private) and returns a checkout form payload with a
   server-computed hash. `udf1` carries the registrationId.
2. Browser form-POSTs to Easebuzz (or the mock checkout).
3. Easebuzz returns to `POST /api/payment/easebuzz-return` (surl/furl) →
   backend verifies the response hash, settles the payment, generates the
   hall ticket number, then 302-redirects to `/payment-response` on the frontend.
4. Frontend reconciles via `POST /api/payment/update-status` (server-trusted).

## Database

Migrations live in `supabase/migrations/`. Apply with:

```bash
supabase db push --db-url "<POSTGRES_URL_NON_POOLING>" --yes
```

Tables: `registrations`, `payments`, `otp_requests`, `admins`,
`contact_messages`, `study_materials`, `payment_failure_logs`, `settings`.
IDs come from Postgres sequences: registrations `GTST26xxxxxx`, hall tickets `GLF26xxxxxx`.
Storage buckets: `student-photos`, `student-documents`, `study-materials`.

## Production deployment notes

- Serve `frontend/build` as static files; reverse-proxy `/api/*` to the backend (port 8080).
- Set `BACKEND_URL` and `FRONTEND_URL` in `backend/.env` to `https://givelaurelsfoundation.com`.
- **Rotate the Supabase service-role key and DB password before go-live** —
  they were committed to the original repo history.
