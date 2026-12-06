# ArenaBook

**Location-based indoor sports booking platform for Islamabad, Pakistan.**

Players discover indoor sports facilities, check court availability and pricing, and request bookings. Facility administrators manage their facilities, courts, schedules, pricing and booking approvals from one dashboard.

> **Project status: Design phase.** Requirements (SRS) are complete and locked. The Software Design Specification (SDS) is in progress. There is no runnable application code yet; setup instructions will be added when the frontend and backend are scaffolded.

---

## The problem

Finding an indoor court in Islamabad usually means calling several venues and messaging owners on WhatsApp. There is no single place to see which facilities are nearby, what they cost and when courts are free. Owners take bookings by hand, which leads to double bookings and wasted time.

ArenaBook replaces that with one platform for discovery, availability, pricing and booking requests.

## Who uses it

| Role | What they do |
| --- | --- |
| **User** (customer) | Discover facilities, check availability and prices, request and manage bookings, rent equipment, pay, review facilities and chat with the facility |
| **Admin** (facility owner or manager) | Manage facilities, courts, operating hours, pricing, equipment and maintenance; approve or reject bookings; record payments; view analytics |

Admin accounts are created only after the owner is verified. There is no public Admin sign-up.

Supported sports at launch: indoor cricket, badminton, table tennis and padel.

## Key business rules

- Every booking needs **Admin approval**. A request holds the court until the earlier of 30 minutes after submission or the session start.
- **No double bookings.** Two active reservations can never overlap on the same court, even under simultaneous requests.
- **Weekend pricing** applies from Saturday 00:00 to Monday 00:00 (facility local time).
- The backend **recalculates the price** at submission and freezes the agreed price on the booking.
- Customers **pay after playing**, online or on-site. Booking status and payment status are tracked separately.
- Customers can **cancel up to 2 hours** before the session.
- **No-show** is marked by the Admin after a 15-minute grace period.

The full set of approved rules is in the project's Software Requirements Specification (SRS).

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui |
| Backend | Python, FastAPI, Pydantic |
| Database | PostgreSQL, SQLAlchemy, Alembic |
| Testing | Pytest, HTTPX, Playwright |
| Deployment | Docker, Docker Compose, Nginx, Linux VPS |
| Version control | Git, GitHub |

## Architecture

- **Client-server:** the Next.js frontend talks to the FastAPI backend through a REST API (JSON over HTTPS in production).
- **Modular monolith backend:** one deployable FastAPI app, organized into business modules (auth, facilities, scheduling, pricing, bookings, payments, and more).
- **The backend is the authority.** Pricing, availability, bookings, payments and permissions are validated on the server, never trusted from the browser.
- **The database protects integrity.** Constraints and transactions prevent conflicting reservations.

Design details are documented in the project's Software Design Specification (SDS).

## Repository structure

```text
Arenabook/
├── backend/            FastAPI application (Ahtisham)
└── frontend/           Next.js application (Ali)
```

## How we work

ArenaBook is built **requirements first**: every feature traces back to an SRS requirement ID, has an approved specification, and is verified before it is marked done.

Each feature is a **vertical slice** (database, backend, frontend and tests together) and goes through:

```text
/architect → /develop → /check verify → /test → /check review → /document → /sync
```

1. Backend and frontend agree on the API contract in the feature spec.
2. Backend builds the endpoint; frontend builds the screens against the same contract.
3. Both verify the real user journey together.
4. Each developer reviews the other's pull request.

### Git workflow

- `main` is protected: changes arrive only through pull requests with one approval.
- Branch names: `feat/<feature>`, `fix/<issue>`, `docs/<topic>`, `chore/<task>`.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/), for example `feat(bookings): add booking request endpoint`.
- Never commit secrets. Use `.env` locally and keep `.env.example` up to date.

## Roadmap

| Phase | Goal |
| --- | --- |
| 0. Design and setup | Finish the SDS, approve architecture decisions, scaffold the apps |
| 1. Admin can set up a venue | Accounts, facilities and courts, hours, pricing, publishing |
| 2. User can book | Discovery, availability and quotes, notifications, booking lifecycle, dashboard |
| 3. Money and changes | On-site payments, cancellations and refunds, maintenance closures, equipment |
| 4. Engagement | Reviews, chat, analytics, Google sign-in |
| 5. Online payments | Payment gateway and online refunds |
| 6. Extras | Refreshments, tournaments |

**Release 1** covers Phases 1 to 3.

## Getting started

Setup instructions for the backend and frontend will be added here once each application is scaffolded.

## Team

| Name | Role |
| --- | --- |
| Ahtisham Khan | Project lead, backend developer |
| Ali Huzaifa | Frontend developer |

Software Construction Lab, Department of Software Engineering, Section 5B.

## License

To be decided.
