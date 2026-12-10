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
- The **Demo data** button in the bottom-right corner opens the demo menu
  (see [Demo menu](#demo-menu)).

Seeded data: two published facilities in Islamabad, SmashZone Sports Complex
(F-10: badminton, table tennis, padel) and The Nets Arena (I-8: indoor cricket,
badminton), with hours, court pricing and two bookings for the first player.

### Real API

Start the FastAPI backend on port 8000, set `NEXT_PUBLIC_USE_MOCKS=false`, and
restart the dev server. The backend must allow CORS from
`http://localhost:3000` exactly, with credentials, because every request sends
the session cookie (`credentials: "include"`). `/status` checks that the API is
reachable.

## Demo script

Needs mock mode (above). Run `npm run build`, then `npm start`, and open
http://localhost:3000. The build downloads the fonts once; after that
`npm start` works offline. (`npm run dev` works too, but it compiles pages on
first visit and fetches the fonts itself.) Choose **Demo data →
Reset demo data** so you start from the seed.

### Demo accounts

| Role | Name | Email | Password |
| --- | --- | --- | --- |
| ADMIN | Usman Tariq | `admin@arenabook.pk` | `Admin@123` |
| USER | Daniyal Khan | `player@arenabook.pk` | `Player@123` |
| USER | Hassan Ali | `player2@arenabook.pk` | `Player@123` |

The sign-in page lists them too. Admin accounts can't book courts.

### 1. The admin sets up and publishes a venue

1. Sign in as the **admin**. You land on the Overview.
2. **New facility**: name `Rawal Padel Club`, address `Street 1, E-7 Markaz`,
   area `E-7`, phone `+92 51 1234567`. **Create facility**. It's a draft, and
   the Courts tab opens.
3. **Add court**: name `Padel Court 1`, sport **Padel**, then **Add court**.
4. **Hours** tab: switch **Monday** open, **Copy Monday to all days**,
   **Save hours**.
5. **Pricing** tab: normal `4000`, weekend `4500`, **Save prices**.
6. **Publish** tab: every item is ticked. **Publish facility**.
7. **Log out** (top right).

### 2. The player finds it and requests a booking

1. **Explore Facilities**, then the **Padel** filter. Open **Rawal Padel Club**.
2. **Book a court**, pick tomorrow and any free slot. The price appears.
3. **Continue**, and sign in as **player**. Your slot is still selected:
   **Continue** again.
4. **Request booking**. The submitted page counts down the 30-minute hold.
5. **My bookings** lists the request as Pending. Open the account menu (your
   name, top right) and **Log out**.

### 3. The admin approves it

1. Sign in as the **admin** and click the **Pending bookings** card.
2. **Approve** Daniyal Khan's request. It moves to the **Confirmed** tab.
3. **Log out**.

### 4. The player sees it confirmed

1. Sign in as **player**. The dashboard shows Rawal Padel Club as **Confirmed**.

### More to show

- **Reject:** request another slot, then as the admin choose **Reject** and give
  a reason. The player sees the reason on the booking.
- **Withdraw:** on a pending booking's page, **Withdraw request**.
- **Price change:** on the review page, **Demo data → Simulate price change**,
  then **Request booking**. The dialog shows the old and new totals.
- **Slot taken** (tabs share one login):
  1. Tab A, as **player**: stop on the review page and copy its address.
  2. Tab B: log out, sign in as **player2**, open that address and
     **Request booking**. Then log out and sign back in as **player**.
  3. Tab A, without reloading: **Request booking** shows
     "This slot was just taken".
- **Expired hold:** with a request pending, **Demo data → Expire pending holds**
  and reload.
- **Mark completed:** with a booking confirmed, **Demo data → Finish confirmed
  sessions**. As the admin, open **Bookings → Confirmed** (reload if it was
  already open) and **Mark completed**.

### Demo menu

| Item | What it does |
| --- | --- |
| Simulate price change | Adds PKR 200/hr to the court on screen (or the first court) |
| Expire pending holds | Ends every pending hold, so those requests expire |
| Finish confirmed sessions | Moves confirmed sessions into the past, so they can be marked completed or no-show |
| Reset demo data | Restores the seed and signs you out |

After any item except Reset, reload pages that were already open.

## Where things live

| Path | Contents |
| --- | --- |
| `src/lib/api/client.ts`, `errors.ts`, `types.ts` | Fetch wrapper and ADR-003 error handling |
| `src/lib/api/models.ts` | Contract types (snake_case) |
| `src/lib/api/services/` | One file per area; the only thing pages call |
| `src/lib/api/mocks/` | Mock backend: `db.ts` (storage), `seed.ts`, `rules.ts` (business rules), one handler file per area |
| `src/components/auth/` | `AuthProvider` / `useAuth()`, auth forms, route guard |
| `src/components/states/` | `LoadingState`, `EmptyState`, `ErrorState` |
