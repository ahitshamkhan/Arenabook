/**
 * Demo seed: one ADMIN, two verified USERs, two PUBLISHED facilities in
 * Islamabad covering all four sports, plus two bookings for the first player.
 * Booking times are relative to "now" so the demo always has an upcoming game.
 */
import type { Court, DayOfWeek, HoursDay } from "@/lib/api/models";
import { pkr } from "@/lib/money";
import { addDays, localToUtc, toIsoUtc, todayLocal } from "@/lib/time";

import type { MockBooking, MockFacility, MockState, MockUser } from "./db";
import { priceSession } from "./rules";

/** Verification fields of an account with nothing pending. */
export const NO_VERIFICATION = {
  verification_token: null,
  verification_expires_at: null,
  verification_code: null,
  verification_code_expires_at: null,
  verification_code_attempts: 0,
} satisfies Partial<MockUser>;

export const DEMO_ACCOUNTS = {
  admin: { email: "admin@arenabook.pk", password: "Admin@123" },
  player: { email: "player@arenabook.pk", password: "Player@123" },
  player2: { email: "player2@arenabook.pk", password: "Player@123" },
} as const;

const ADMIN_ID = "0b6f1c3e-8a52-4d1e-9a01-3f5c2b7d9e10";
const PLAYER_ID = "5d2a9e47-1c3b-4f86-b2d0-7e8a6c4f1b21";
const PLAYER2_ID = "8c4f7b12-6e9d-4a35-b7c8-1d2e3f4a5b62";
const SMASHZONE_ID = "a1c4e7f0-2b5d-4e8a-9c1f-6d3b8e2a7c40";
const NETS_ID = "b7e2d9c4-5a1f-4c3e-8b6d-2f9a4e7c1d50";

const SEEDED_AT = "2026-11-01T09:00:00Z";

function week(spec: Record<DayOfWeek, [string, string] | null>): HoursDay[] {
  return ([0, 1, 2, 3, 4, 5, 6] as DayOfWeek[]).map((day) => {
    const period = spec[day];
    return period
      ? { day_of_week: day, is_closed: false, opens_at: period[0], closes_at: period[1] }
      : { day_of_week: day, is_closed: true, opens_at: null, closes_at: null };
  });
}

function court(
  id: string,
  facilityId: string,
  name: string,
  sport: Court["sport_code"],
  normal: number,
  weekend: number,
): Court {
  return {
    id,
    facility_id: facilityId,
    name,
    sport_code: sport,
    is_active: true,
    normal_rate: pkr(normal * 100),
    weekend_rate: pkr(weekend * 100),
  };
}

export function createSeed(now: Date): MockState {
  const users: MockUser[] = [
    {
      id: ADMIN_ID,
      full_name: "Usman Tariq",
      email: DEMO_ACCOUNTS.admin.email,
      phone: "+923001112233",
      role: "ADMIN",
      email_verified: true,
      created_at: SEEDED_AT,
      password: DEMO_ACCOUNTS.admin.password,
      ...NO_VERIFICATION,
    },
    {
      id: PLAYER_ID,
      full_name: "Daniyal Khan",
      email: DEMO_ACCOUNTS.player.email,
      phone: "+923214445566",
      role: "USER",
      email_verified: true,
      created_at: SEEDED_AT,
      password: DEMO_ACCOUNTS.player.password,
      ...NO_VERIFICATION,
    },
    {
      // Second customer, for showing a slot being taken by someone else.
      id: PLAYER2_ID,
      full_name: "Hassan Ali",
      email: DEMO_ACCOUNTS.player2.email,
      phone: "+923335556677",
      role: "USER",
      email_verified: true,
      created_at: SEEDED_AT,
      password: DEMO_ACCOUNTS.player2.password,
      ...NO_VERIFICATION,
    },
  ];

  const smashzone: MockFacility = {
    id: SMASHZONE_ID,
    admin_id: ADMIN_ID,
    name: "SmashZone Sports Complex",
    description:
      "Climate-controlled racket sports hall with pro-grade badminton mats, competition table tennis tables and a glass-walled padel court.",
    address: "Plot 14, Main Double Road, F-10 Markaz",
    area: "F-10",
    city: "Islamabad",
    phone: "+92512345678",
    status: "PUBLISHED",
    sports: ["BADMINTON", "TABLE_TENNIS", "PADEL"],
    // Weekends run past midnight: Sat/Sun close at 01:00.
    hours: week({
      0: ["08:00", "23:00"],
      1: ["08:00", "23:00"],
      2: ["08:00", "23:00"],
      3: ["08:00", "23:00"],
      4: ["08:00", "23:00"],
      5: ["08:00", "01:00"],
      6: ["08:00", "01:00"],
    }),
    courts: [
      court("c1a0e5b2-7d4f-4a9c-8e1b-3f6d2a9c5e01", SMASHZONE_ID, "Badminton Court 1", "BADMINTON", 1500, 1800),
      court("c1a0e5b2-7d4f-4a9c-8e1b-3f6d2a9c5e02", SMASHZONE_ID, "Badminton Court 2", "BADMINTON", 1500, 1800),
      court("c1a0e5b2-7d4f-4a9c-8e1b-3f6d2a9c5e03", SMASHZONE_ID, "Table Tennis Table 1", "TABLE_TENNIS", 800, 1000),
      court("c1a0e5b2-7d4f-4a9c-8e1b-3f6d2a9c5e04", SMASHZONE_ID, "Padel Court A", "PADEL", 4000, 5000),
    ],
    created_at: SEEDED_AT,
    updated_at: SEEDED_AT,
  };

  const nets: MockFacility = {
    id: NETS_ID,
    admin_id: ADMIN_ID,
    name: "The Nets Arena",
    description:
      "Floodlit indoor cricket nets with bowling machines, plus a hardwood badminton court for warm-downs.",
    address: "Street 7, Industrial Area, I-8 Markaz",
    area: "I-8",
    city: "Islamabad",
    phone: "+92519876543",
    status: "PUBLISHED",
    sports: ["CRICKET", "BADMINTON"],
    // Evening venue; Mon-Thu close at midnight, Fri-Sun at 02:00.
    hours: week({
      0: ["15:00", "00:00"],
      1: ["15:00", "00:00"],
      2: ["15:00", "00:00"],
      3: ["15:00", "00:00"],
      4: ["12:00", "02:00"],
      5: ["12:00", "02:00"],
      6: ["12:00", "02:00"],
    }),
    courts: [
      court("d2b1f6c3-8e5a-4b0d-9f2c-4a7e3b0d6f01", NETS_ID, "Cricket Net 1", "CRICKET", 3000, 3500),
      court("d2b1f6c3-8e5a-4b0d-9f2c-4a7e3b0d6f02", NETS_ID, "Cricket Net 2", "CRICKET", 3000, 3500),
      court("d2b1f6c3-8e5a-4b0d-9f2c-4a7e3b0d6f03", NETS_ID, "Badminton Court", "BADMINTON", 1200, 1500),
    ],
    created_at: SEEDED_AT,
    updated_at: SEEDED_AT,
  };

  // Padel has its own shorter schedule, inside the facility hours.
  const court_schedules: MockState["court_schedules"] = {
    [smashzone.courts[3].id]: week({
      0: ["10:00", "22:00"],
      1: ["10:00", "22:00"],
      2: ["10:00", "22:00"],
      3: ["10:00", "22:00"],
      4: ["10:00", "22:00"],
      5: ["10:00", "23:00"],
      6: ["10:00", "23:00"],
    }),
  };

  const today = todayLocal(now);
  const booking = (
    id: string,
    status: MockBooking["status"],
    facility: MockFacility,
    courtIndex: number,
    date: string,
    startMinutes: number,
    minutes: number,
  ): MockBooking => {
    const c = facility.courts[courtIndex];
    const start = localToUtc(date, startMinutes);
    const end = localToUtc(date, startMinutes + minutes);
    const price = priceSession(c, start, end)!;
    return {
      id,
      status,
      user_id: PLAYER_ID,
      facility_id: facility.id,
      court_id: c.id,
      start_at: toIsoUtc(start),
      end_at: toIsoUtc(end),
      price_lines: price.price_lines,
      total: price.total,
      hold_expires_at: null,
      rejection_reason: null,
      created_at: toIsoUtc(new Date(now.getTime() - 2 * 86_400_000)),
      updated_at: toIsoUtc(new Date(now.getTime() - 86_400_000)),
    };
  };

  const bookings: MockBooking[] = [
    // Upcoming confirmed game: tomorrow 19:00-20:00 local.
    booking("e3c2a7d4-9f6b-4c1e-a0d3-5b8f4c1e7a01", "CONFIRMED", smashzone, 0, addDays(today, 1), 19 * 60, 60),
    // Past completed session: 3 days ago 20:00-21:30 local.
    booking("e3c2a7d4-9f6b-4c1e-a0d3-5b8f4c1e7a02", "COMPLETED", nets, 0, addDays(today, -3), 20 * 60, 90),
  ];

  return {
    version: 4,
    users,
    facilities: [smashzone, nets],
    court_schedules,
    bookings,
    session_user_id: null,
    login_failures: {},
    verification_resends: {},
  };
}
