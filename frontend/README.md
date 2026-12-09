# ArenaBook frontend

Next.js (App Router), React, TypeScript, Tailwind CSS and shadcn/ui (Base UI).
The UI follows the Stitch designs in [`design/`](design/DESIGN.md); the API
shapes follow `docs/specs/release1-api-contract.md`.

## Getting started

```bash
npm install
cp .env.example .env.local   # then pick a mode below
npm run dev                  # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen && tsc --noEmit` |
| `npm run build` | Production build (CI runs lint, typecheck and build) |

## Two modes: mock backend or real API

Every API call goes through `src/lib/api/services/*`. Each service function
either calls the real API (`src/lib/api/client.ts`) or the in-browser mock
backend (`src/lib/api/mocks/`), depending on one variable:

| `.env.local` | Mode |
| --- | --- |
| `NEXT_PUBLIC_USE_MOCKS=true` | **Mock mode.** No backend needed. |
| `NEXT_PUBLIC_USE_MOCKS=false` (or unset) | **Real API** at `NEXT_PUBLIC_API_URL` (default `http://localhost:8000/api/v1`). |

Both values are read at build time, so restart `npm run dev` after changing them.

### Mock mode

- Runs entirely in the browser. Data lives in `localStorage` (key
  `arenabook.mock-db`), so changes survive reloads but are per browser.
- Follows the contract: same paths' behaviour, JSON shapes, status codes and
  error codes (`EMAIL_TAKEN`, `INVALID_CREDENTIALS`, `EMAIL_NOT_VERIFIED`,
  `WEAK_PASSWORD`, `NOT_AUTHENTICATED`, `FORBIDDEN`, `SLOT_TAKEN`, ...). Errors
  are real `ApiError`s, so the UI handles them exactly as it will with the backend.
- Every call waits 300-600 ms so loading states are visible.
- The session cookie is simulated, so signing in and out works across pages.
- Verification "emails" are printed to the browser console, like the backend's
  dev console. The check-email screen and the login page also offer
  **Verify now (demo)**.
- **Reset demo data**: the "Demo data · Reset" badge in the bottom-left corner
  restores the seed and signs you out. In code: `resetDemoData()` from
  `src/lib/api/services/demo.ts`.

Demo accounts:

| Role | Email | Password |
| --- | --- | --- |
| ADMIN | `admin@arenabook.pk` | `Admin@123` |
| USER (verified) | `player@arenabook.pk` | `Player@123` |

Seeded data: two published facilities in Islamabad, SmashZone Sports Complex
(F-10: badminton, table tennis, padel) and The Nets Arena (I-8: indoor cricket,
badminton), with hours, court pricing and two bookings for the player.

### Real API

Start the FastAPI backend on port 8000, set `NEXT_PUBLIC_USE_MOCKS=false`, and
restart the dev server. The backend must allow CORS from
`http://localhost:3000` exactly, with credentials, because every request sends
the session cookie (`credentials: "include"`). `/status` checks that the API is
reachable.

## Where things live

| Path | Contents |
| --- | --- |
| `src/lib/api/client.ts`, `errors.ts`, `types.ts` | Fetch wrapper and ADR-003 error handling |
| `src/lib/api/models.ts` | Contract types (snake_case) |
| `src/lib/api/services/` | One file per area; the only thing pages call |
| `src/lib/api/mocks/` | Mock backend: `db.ts` (storage), `seed.ts`, `rules.ts` (business rules), one handler file per area |
| `src/components/auth/` | `AuthProvider` / `useAuth()`, auth forms, route guard |
| `src/components/states/` | `LoadingState`, `EmptyState`, `ErrorState` |
