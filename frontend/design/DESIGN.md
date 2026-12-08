# ArenaBook — Design Reference

Source: Stitch project **"Remix of ArenaBook"** (`projects/12981379138289437495`), pulled 2026-12-07.
All screens are Tailwind (CDN) HTML with an inline `tailwind.config`. Each folder holds `index.html`
(the Stitch export, unchanged) and `screenshot.png`.

> **Screenshots are local renders, not Stitch exports.** Stitch has no screenshot files for this remixed
> project, so each `screenshot.png` was rendered from `index.html` with headless Chrome at the Stitch canvas
> size. Some `<img>` URLs in the Stitch source are dead (e.g. two venue cards on Explore Facilities), so those
> images are blank in both the HTML and the render.

## Screens (19)

| Area | Folder | Stitch title | Canvas |
|---|---|---|---|
| Public | `premium-sports-editorial-homepage/` | Premium Sports Editorial Homepage (Desktop) | 768×4075 |
| Public | `explore-facilities/` | Explore Facilities (Redesigned) | 1280×2100 |
| Public | `smashzone-sports-complex/` | SmashZone Sports Complex (Editorial Palette), i.e. the facility detail page | 1280×2897 |
| Auth | `login/` | Login | 1280×1024 |
| Auth | `sign-up/` | Sign Up | 1280×1024 |
| Booking flow | `select-court-and-time-slot/` | Select Court & Time Slot (Editorial Cards), step 1 | 1280×2078 |
| Booking flow | `review-and-request-booking/` | Review & Request Booking (Editorial Cards), step 2 | 1280×2068 |
| Booking flow | `booking-request-submitted/` | Booking Request Submitted (Redesigned), step 3 | 1280×1865 |
| Customer | `customer-dashboard/` | Customer Dashboard (Refined Cards) | 1280×1344 |
| Customer | `customer-booking-details/` | Customer Booking Details (Mixed Palette & Editorial Rhythm) | 1280×2023 |
| Facility admin | `facility-operations-overview/` | Facility Operations Overview (Dashboard) | 1280×1360 |
| Facility admin | `bookings-and-requests/` | Bookings & Requests | 1280×1244 |
| Facility admin | `courts-and-facility-infrastructure/` | Courts & Facility Infrastructure | 1280×2372 |
| Facility admin | `schedule-and-slots-dispatcher/` | Schedule & Slots Dispatcher (Facility Operations) | 1280×1647 |
| Facility admin | `pricing-rules-and-tariffs/` | Pricing Rules & Tariffs | 1280×1290 |
| Facility admin | `payments-and-settlement/` | Payments & Settlement | 1280×1365 |
| Superadmin | `platform-administration-overview/` | Platform Administration Overview (Superadmin) | 1280×1274 |
| Superadmin | `facility-verification-and-compliance/` | Facility Verification & Compliance (Superadmin) | 1280×1957 |
| Superadmin | `platform-facility-directory/` | Platform Facility Directory (Superadmin) | 1280×1310 |

---

## Colour palette

Most screens share one Material-3 style token set, declared in each file's `tailwind.config`.

### Core tokens (light theme)

| Token | Hex | Use |
|---|---|---|
| `primary` | `#006257` | Primary buttons, links, active accents |
| `primary-container` | `#087d70` | **Brand teal**: active nav item, CTA hover, booked slots |
| `on-primary` | `#ffffff` | |
| `on-primary-container` | `#c6fff3` | |
| `primary-fixed` / `-dim` | `#96f3e3` / `#7ad7c7` | Highlight text on dark backgrounds |
| `secondary` | `#006c47` | "Live / open / verified" status dots and text |
| `secondary-container` / `secondary-fixed` | `#6efcb9` | Mint highlight, badges, icons on dark |
| `secondary-fixed-dim` | `#4edf9f` | |
| `on-secondary-container` | `#00734c` | |
| `tertiary` | `#4b5a56` | Muted labels |
| `tertiary-container` | `#63726e` | Maintenance state |
| `tertiary-fixed` / `-dim` | `#d6e6e1` / `#bacac5` | |
| `background` / `surface` / `surface-bright` | `#f6faf8` | Page background |
| `surface-container-lowest` | `#ffffff` | Cards |
| `surface-container-low` | `#f0f5f2` | Sub-cards, inputs, nav pill track |
| `surface-container` | `#eaefed` | |
| `surface-container-high` | `#e5e9e7` | Hover, neutral chips |
| `surface-container-highest` / `surface-variant` | `#dfe3e1` | Dividers, empty states |
| `surface-dim` | `#d6dbd9` | "Booked" slot dot |
| `on-surface` / `on-background` | `#181d1c` | Body text |
| `on-surface-variant` | `#3e4946` | Secondary text |
| `outline` | `#6e7a76` | Tertiary text, icons |
| `outline-variant` | `#bdc9c5` | Hairlines |
| `inverse-surface` | `#2c3130` | Dark buttons, toasts |
| `inverse-on-surface` | `#edf2ef` | |
| `error` | `#ba1a1a` | Alerts, pending-request counts |
| `error-container` / `on-error-container` | `#ffdad6` / `#93000a` | Decline buttons, "Action required" |

### Hard-coded hexes used across screens

These sit outside the token set but are repeated everywhere:

| Hex | Use |
|---|---|
| `#101514` | Brand charcoal: public footer background, headings on light pages |
| `#0c1b18` | Admin sidebar background, dark summary and KPI cards |
| `#0b1c18`, `#07251f`, `#09221d` | Variants of the dark "athletic" card and sidebar |
| `#142923` / `#1e3d34` / `#1a332c` | Sidebar inner card fill, border, and sidebar right border |
| `#9ab3a8` / `#9cb4ad` | Inactive sidebar link text |
| `#00b67a` | Brand emerald: logo dot, footer accents |
| `#eef6f3` / `#d9e9e4` | Soft mint surface and its border |
| `#e2e8e5` | Card border on screens that use borders |
| `#9da6a3` | Footer link text |

### Variant palette (Homepage and Explore Facilities only)

These two screens use their own named tokens instead of the M3 set. The values map onto the same brand:

`canvas #FAFAF8` · `brandCharcoal #101514` · `brandTeal #087D70` · `brandTealHover #06655A` ·
`brandEmerald #00B67A` · `brandMint #D9E9E4` · `mutedText #747B79` · `lightBorder #E7EBE8`

`customer-booking-details` also defines an `arena.*` set with the same values (`teal #087D70`,
`tealDark #065F55`, `tealLight #E8F5F1`, `emerald #00B67A`, `charcoal #101514`, `cardBorder #E2E8E5`,
`muted #6E7875`, `mintSurface #EEF6F3`, `softMint #D9E9E4`).

**Recommendation:** use the M3 token set as the single source and alias the variant names onto it.

---

## Typography

| Role | Family | Notes |
|---|---|---|
| Display and headlines | **Bebas Neue** (400) | Always uppercase with slight tracking. Used for page titles, section headers, prices and big numbers. |
| UI and body | **Plus Jakarta Sans** (400/500/600/700) | Every other screen |
| UI and body (variant) | **Inter** | Homepage and Explore Facilities only |
| Icons | **Material Symbols Outlined** | Google Fonts |

Type scale (`fontSize` tokens; size / line-height / tracking / weight):

| Token | Family | Value |
|---|---|---|
| `display-hero` | Bebas | 5.5rem / 0.95 / 0.02em / 400 |
| `display-hero-mobile` | Bebas | 3.5rem / 1.0 / 0.02em |
| `headline-xl` | Bebas | 3.75rem / 1.0 / 0.03em |
| `headline-xl-mobile` | Bebas | 2.5rem / 1.05 / 0.02em |
| `headline-lg` | Bebas | 2.5rem / 1.1 / 0.03em |
| `headline-md` | Bebas | 1.75rem / 1.15 / 0.03em |
| `title-md` | Jakarta | 1.125rem / 1.4 / -0.01em / 700 |
| `body-lg` | Jakarta | 1rem / 1.6 / 0 / 400 |
| `body-md` | Jakarta | 0.875rem / 1.55 / 0 / 400 |
| `body-sm` | Jakarta | 0.75rem / 1.4 / 0.01em / 500 |
| `label-md` | Jakarta | 0.875rem / 1.25 / 0.01em / 600 |
| `label-caps` | Jakarta | 0.6875rem / 1.2 / 0.08em / 700, uppercase |

A common pattern is a two-tone headline: the first word in `outline` grey or charcoal and the rest in
`primary`. Examples: "GOOD AFTERNOON, **HAMZA**" and "PLATFORM ADMINISTRATION **OVERVIEW**".

---

## Border radius

Config tokens: `DEFAULT 0.25rem` · `lg 0.5rem` · `xl 0.75rem` · `full 9999px`.
In practice the screens also use the stock Tailwind `rounded-2xl` (1rem) and `rounded-3xl` (1.5rem).

| Element | Radius |
|---|---|
| Buttons, nav links, chips, badges, search inputs, form inputs (auth) | `rounded-full` (pill) |
| Main cards and panels | `rounded-2xl` (16px). Booking-flow cards use `rounded-3xl` (24px). |
| Inner rows, list items, slot tiles, icon tiles, sidebar items | `rounded-xl` (12px) |
| Small icon squares, table header cells | `rounded-lg` (8px) |
| Public header (Homepage, Explore) | Floating `rounded-full` bar |

---

## Spacing

Config tokens:

| Token | Value |
|---|---|
| `space-xs` | 0.25rem (4px) |
| `space-sm` | 0.5rem (8px) |
| `space-md` | 1rem (16px) |
| `space-lg` | 1.5rem (24px) |
| `space-xl` | 2.5rem (40px) |
| `space-2xl` | 4rem (64px) |
| `space-3xl` | 6rem (96px) |
| `gutter` / `gutter-mobile` | 1.5rem / 1rem |
| `margin` / `margin-mobile` | 3rem / 1.25rem |

Layout conventions:
- **Content max width:** `1360px` on most screens and `1440px` on Homepage, Explore and Customer Booking Details. The booking confirmation uses a narrower `1040px`.
- **Page padding:** `px-6 lg:px-12`. Admin screens use `px-8` or `px-space-lg`.
- **Grids:** a 12-column grid with gap-6 or gap-8. Detail pages split 8+4 or 7+5.
- **Card padding:** `p-6` / `p-7` / `p-8` (24–32px). Gaps between sections are 24–64px.
- **Shadows:** very soft. Headers use `0 1px 8px rgba(0,0,0,.04)` and cards use `shadow-sm`. Dark CTAs add `shadow-primary/25`.

---

## Header / nav structure (public and customer pages)

Two header variants exist.

**A. Fixed glass bar.** Used on Select Court, Review & Request, Booking Submitted and SmashZone.
- `fixed top-0 inset-x-0 h-20 z-50 bg-surface/85 backdrop-blur-xl`, with a soft shadow and inner `max-w-[1360px]`.
- **Left:** the wordmark "ARENABOOK" in Bebas `headline-md`, followed by a 10px green dot (`bg-secondary` with a glow).
- **Centre:** a nav pill group (`bg-surface-container-low/80 rounded-full p-1.5`) with links **Home · Explore Facilities · My Bookings · How It Works**. The active link gets `bg-surface-container-high text-on-surface shadow-sm`.
- **Right:** a dark pill CTA. Logged out it reads "Login / Sign Up ↗" (`bg-inverse-surface`, hover `bg-primary`). Logged in it shows a "Book a Court" tint pill plus an avatar capsule (initials "AK", name, chevron).
- `main` gets `pt-20` to clear the bar.

**B. Floating pill bar.** Used on Homepage and Explore Facilities.
- The header is not fixed. Inside it sits a `nav` styled `bg-white/95 border rounded-full px-6 py-3`, inset 20–24px from the top.
- Uppercase 12px semibold links: **Home · Explore Facilities · How It Works**. The active link gets `bg-brandCharcoal text-white`.
- **Right:** a "LOGIN / SIGN UP" charcoal pill (hover teal).

**Customer Booking Details** uses a third, sticky white bar. It has an "A" logo tile, the wordmark "Arena**Book**", a centre nav pill with a white active tab, and on the right "Sign In", "Book a Court" and a user capsule. Below it is a breadcrumb toolbar (Back to My Bookings / Booking Details / #ref, plus Print and Share).

**Booking flow sub-bar.** On steps 1–2 a stepper strip sits under the header. It holds a breadcrumb on the left and a pill stepper on the right: "1 Select Slot › 2 Review & Request › 3 Status".

**Auth (Login and Sign Up).** These pages have no header or footer. They use a 50/50 split:
- **Left:** a dark athletic panel (`inverse-surface` with a photo at 25% opacity, a court-grid SVG and teal/mint blur blobs). It holds the logo tile and wordmark, an eyebrow, a Bebas headline, a stats row and a live-venue pill.
- **Right:** a white form column, `max-w-[480px]`. Inputs and buttons are pill-shaped with a leading icon. The "Continue with Google" button comes first, then a divider reading "or register with email".

---

## Footer (public pages)

- Full-bleed dark band, `bg-[#101514]` (SmashZone uses `#0b1c18` and Review uses `#071410`), `pt-20 pb-12`.
- A giant watermark reading **"LET'S PLAY."** in Bebas at `12–14vw`, `text-white/[0.035]`, sitting behind the content.
- Content is a 12-column grid inside `max-w-[1360px]`:
  - **Left (6 cols):** the "ARENABOOK" wordmark in Bebas `headline-lg` with an emerald `#00B67A` glowing dot, then a one-paragraph blurb in `#9da6a3`.
  - **Right (6 cols, right-aligned):** links **Explore Facilities · How It Works · Contact · Privacy Policy · Terms of Service** in `#9da6a3`, hover white. Below them: "© 2026 ArenaBook Inc. All rights reserved. • Editorial Sports Infrastructure" in `#6e7a76`.
- On Homepage and Explore the links are uppercase and tracked, with an emerald hover, separated by a `border-t border-white/10` row.
- **Admin and dashboard screens** have no dark footer. At most they show a slim in-content footer row: wordmark, version string, help links.

---

## Admin layout: **left sidebar + slim top bar**

Every admin-type screen uses a **fixed dark left sidebar** with a **fixed glass top bar**. There is no top-nav-only layout.

### Shell (common to all three variants)

```
┌────────────┬───────────────────────────────────────────────┐
│  SIDEBAR   │  TOP BAR  h-16, fixed, left-72, glass          │
│  w-72      ├───────────────────────────────────────────────┤
│  fixed     │  <main class="pl-72 pt-16">                   │
│  #0c1b18   │    max-w-[1360px] mx-auto, px-8 py-8          │
│            │    page title (Bebas headline-xl) + actions   │
│            │    KPI cards → content grid (12-col)          │
│ user card  │                                               │
└────────────┴───────────────────────────────────────────────┘
```

- **Sidebar:** `fixed left-0 top-0 h-full w-72 bg-[#0c1b18] border-r border-[#1a332c]`, a flex column with space-between.
  - Top: a logo tile (`bg-primary` or `primary-container` with a `sports_tennis` icon), the "ARENABOOK" wordmark and an "OPS" pill tag.
  - Context card: a rounded-xl block in `#142923` with a `#1e3d34` border.
  - Nav links: `rounded-xl px-4 py-2.5`, Material icon plus label, inactive text `#9ab3a8`, hover `bg-#142923 text-white`.
  - Active link: `bg-[#087d70] text-white shadow-sm`. Count badges are mint `secondary-fixed`, or red for Superadmin pending items.
  - Bottom: a user card (initials avatar, name, role) with Settings and Sign Out links.
- **Top bar:** `fixed top-0 left-72 right-0 h-16 bg-surface/85 backdrop-blur-xl`, with a soft shadow. Superadmin adds `border-b`.
  - Left: a breadcrumb (`label-caps` area › current) and a live status pill (pulsing green dot).
  - Right: round icon buttons (search, notifications with a red dot, help), a primary pill CTA and an avatar.

### Variant 1: Facility Ops (venue owner/manager)
Screens: Facility Operations Overview, Bookings & Requests, Courts & Facility, Schedule & Slots, Pricing Rules, Payments.
- Sidebar has an **"Active Venue" switcher card** ("SmashZone Sports Complex / Sector E-11", with an unfold icon). The Overview screen also adds a "Facility Operations • Owner" tag and a "MANAGEMENT" label.
- Nav: **Overview · Bookings & Requests (badge) · Courts & Facility · Schedule & Slots · Pricing Rules · Payments**.
- Top bar: "Facility Ops › SmashZone E-11", the pill "SmashZone • Open Now (Closes 12 AM)", search, notifications, and the CTA **"+ New Walk-in Booking"**.
- User card: "Hamza Malik — Facility Lead".
- Two sidebar colours break the pattern: Schedule & Slots uses `#064e43` and Payments uses `inverse-surface #2c3130`. Normalise both to `#0c1b18`.

### Variant 2: Superadmin (platform)
Screens: Platform Administration Overview, Facility Verification & Compliance, Platform Facility Directory.
- Logo block has a "SUPERADMIN" subtitle in mint and an "OPS" tag.
- Nav is grouped under section labels:
  - **PLATFORM GOVERNANCE:** Dashboard · Facility Verification ("4 Pending" badge) · Facility Directory
  - **SYSTEM & METRICS:** Platform Activity Audit · System Settings
- Nav items are `rounded-lg` with a trailing chevron. The active item uses `bg-primary`.
- Top bar: "Superadmin › Console", a network-status pill ("Islamabad, PK Network: Operational (18 Arenas Active)"), a wide **search input with a ⌘K hint**, notifications and an avatar.
- User card: "Bilal Raza — Platform Lead", with a logout icon.

### Variant 3: Customer dashboard
Screen: Customer Dashboard. The same dark sidebar pattern, but narrower:
- `w-64`, with **pill-shaped** (`rounded-full`) nav items: **Overview · My Bookings · Explore Facilities · Profile**.
- Minimal top bar on the right: notifications and avatar.
- Slim text footer: "© 2026 ArenaBook Pakistan… Help & Support • Terms • Privacy Policy".
- Note that Customer Booking Details instead uses the public top-nav layout (header variant C). Pick one layout for the customer area.

---

## Recurring components (quick reference)

- **Status pill:** `rounded-full px-3 py-1` in `label-caps` uppercase, with an optional pulsing dot. Mint means confirmed or live, teal means in progress, red means action needed, grey means upcoming.
- **KPI card:** `rounded-2xl p-5`, an uppercase label with a round icon badge, then a large Bebas number with a unit. One card per row is usually the dark `#0c1b18` variant with a mint number.
- **Dark summary card:** booking summary and price breakdown. `bg-[#0c1b18]` or `#07251f`, `rounded-2xl/3xl`, line items in `white/70`, a total box in `bg-black/40`, and a full-width pill CTA.
- **Slot tile:** `rounded-xl p-3.5`. Available tiles show a green dot. Selected tiles are `bg-primary` with a ring. Booked tiles are 50% opacity with strikethrough.
- **Alert banner:** `rounded-2xl` in `#fff8f6` with a `#fbdcd5` border, a red icon tile, a title with an "ACTION NEEDED" badge, a countdown pill and a teal CTA.
- **Table:** a header row in `surface-container-low`, `label-caps`, with rounded end cells. Rows have no borders and a hover tint.
- **Currency:** always written as "PKR 1,400", often in Bebas for emphasis.
