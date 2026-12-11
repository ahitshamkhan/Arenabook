/**
 * Shared objects and request bodies from docs/specs/release1-api-contract.md
 * (DRAFT v2). snake_case to match the wire format. IDs are UUID strings.
 */
import type { IsoDateTime, Money, Paginated } from "./types";

export type { IsoDateTime, Money, Paginated };

/** "YYYY-MM-DD", facility local date (Asia/Karachi). */
export type LocalDate = string;
/** "HH:MM" 24h, facility local time. */
export type TimeOfDay = string;

// ---------------------------------------------------------------- accounts

export type Role = "USER" | "ADMIN";

export type User = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: Role;
  email_verified: boolean;
  created_at: IsoDateTime;
};

export type RegisterInput = {
  full_name: string;
  email: string;
  phone: string;
  password: string;
};

export type LoginInput = { email: string; password: string };
/** The token from the emailed link, or the email with its 6-digit code. Never both. */
export type VerifyEmailInput =
  | { token: string; email?: never; code?: never }
  | { email: string; code: string; token?: never };
export type ResendVerificationInput = { email: string };
export type UpdateProfileInput = { full_name: string; phone: string };

// ---------------------------------------------------------------- sports

export type SportCode = "CRICKET" | "BADMINTON" | "TABLE_TENNIS" | "PADEL";

export type Sport = { code: SportCode; name: string };

// ---------------------------------------------------------------- facilities

/** 0 = Monday ... 6 = Sunday. */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** closes_at earlier than opens_at means the period runs past midnight. */
export type HoursDay = {
  day_of_week: DayOfWeek;
  is_closed: boolean;
  opens_at: TimeOfDay | null;
  closes_at: TimeOfDay | null;
};

/** Rates are per hour. */
export type Court = {
  id: string;
  facility_id: string;
  name: string;
  sport_code: SportCode;
  is_active: boolean;
  normal_rate: Money | null;
  weekend_rate: Money | null;
};

export type FacilityStatus = "DRAFT" | "PUBLISHED" | "UNPUBLISHED";

export type Facility = {
  id: string;
  name: string;
  description: string;
  address: string;
  area: string;
  city: string;
  phone: string;
  status: FacilityStatus;
  sports: SportCode[];
  hours: HoursDay[];
  courts: Court[];
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
};

export type FacilityCard = {
  id: string;
  name: string;
  area: string;
  city: string;
  sports: SportCode[];
  starting_rate: Money | null;
  court_count: number;
};

export type FacilityInput = {
  name: string;
  description: string;
  address: string;
  area: string;
  city: string;
  phone: string;
};

export type CourtInput = {
  name: string;
  sport_code: SportCode;
  is_active: boolean;
};

export type HoursInput = { hours: HoursDay[] };

export type CourtSchedule = { court_id: string; hours: HoursDay[] };

export type PricingInput = { normal_rate: Money; weekend_rate: Money };

/** Fixed keys used by publish-check and PUBLISH_REQUIREMENTS_MISSING. */
export type PublishRequirement =
  | "FACILITY_HOURS"
  | "ACTIVE_COURT"
  | "COURT_PRICING"
  | "CONTACT_PHONE"
  | "ADDRESS";

export type PublishCheck = { ready: boolean; missing: PublishRequirement[] };

export type FacilitySearch = {
  city?: string;
  sport?: SportCode;
  q?: string;
  page?: number;
  page_size?: number;
};

// ---------------------------------------------------------------- availability and quotes

/** Allowed booking lengths. */
export type DurationMinutes = 60 | 90 | 120;

export type Slot = { start_at: IsoDateTime; end_at: IsoDateTime; available: boolean };

export type Availability = {
  court_id: string;
  date: LocalDate;
  duration_minutes: DurationMinutes;
  slots: Slot[];
};

export type PriceLine = {
  label: "Normal rate" | "Weekend rate";
  /** Decimal hours as a string, e.g. "1.5". */
  hours: string;
  rate: Money;
  amount: Money;
};

export type QuoteInput = { start_at: IsoDateTime; end_at: IsoDateTime };

export type Quote = {
  court_id: string;
  start_at: IsoDateTime;
  end_at: IsoDateTime;
  price_lines: PriceLine[];
  total: Money;
};

// ---------------------------------------------------------------- bookings

export type BookingStatus =
  | "PENDING"
  | "CONFIRMED"
  | "REJECTED"
  | "WITHDRAWN"
  | "EXPIRED"
  | "COMPLETED"
  | "NO_SHOW"
  | "CANCELLED";

export type BookingUser = Pick<User, "id" | "full_name" | "phone" | "email">;

export type Booking = {
  id: string;
  status: BookingStatus;
  facility: Pick<Facility, "id" | "name" | "area">;
  court: Pick<Court, "id" | "name" | "sport_code">;
  /** Only present in admin responses. */
  user?: BookingUser;
  start_at: IsoDateTime;
  end_at: IsoDateTime;
  price_lines: PriceLine[];
  total: Money;
  hold_expires_at: IsoDateTime | null;
  rejection_reason: string | null;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
};

/** Booking returned by /admin/bookings*: user is always included. */
export type AdminBooking = Booking & { user: BookingUser };

export type CreateBookingInput = {
  court_id: string;
  start_at: IsoDateTime;
  end_at: IsoDateTime;
  expected_total: Money;
};

/** "upcoming" = PENDING or CONFIRMED with end_at in the future. */
export type MyBookingsQuery = {
  status?: BookingStatus | "upcoming";
  page?: number;
  page_size?: number;
};

export type AdminBookingsQuery = {
  status?: BookingStatus;
  facility_id?: string;
  date?: LocalDate;
  page?: number;
  page_size?: number;
};

export type RejectBookingInput = { reason: string };

// ---------------------------------------------------------------- error details

/** One entry of FastAPI's exc.errors(), sent in VALIDATION_ERROR details.errors. */
export type ValidationIssue = {
  loc: (string | number)[];
  msg: string;
  type?: string;
};
