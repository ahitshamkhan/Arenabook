/** Mock of Features 3-6 for ADMIN: facilities, courts, hours, pricing, publishing. */
import type {
  Court,
  CourtInput,
  CourtSchedule,
  Facility,
  FacilityInput,
  HoursInput,
  PricingInput,
  PublishCheck,
  SportCode,
} from "@/lib/api/models";
import type { Money, Paginated } from "@/lib/api/types";
import { isValidAmount, toPaisa } from "@/lib/money";

import type { MockFacility, MockState, MockUser } from "./db";
import { Issues, fail, handle, iso, newId, notFound, paginate, requireRole } from "./http";
import {
  SPORT_CODES,
  daysOutsideFacility,
  findCourt,
  publishMissing,
  refreshDerived,
  toFacility,
  validateWeek,
} from "./rules";

const FACILITY_FIELDS = ["name", "description", "address", "area", "city", "phone"] as const;

/** The admin's own facility, else 404 (missing) or 403 FORBIDDEN (someone else's). */
function ownFacility(state: MockState, admin: MockUser, id: string): MockFacility {
  const facility = state.facilities.find((f) => f.id === id);
  if (!facility) notFound("Facility");
  if (facility.admin_id !== admin.id) {
    fail(403, "FORBIDDEN", "You don't manage this facility.");
  }
  return facility;
}

function ownCourt(state: MockState, admin: MockUser, courtId: string) {
  const found = findCourt(state, courtId);
  if (!found) notFound("Court");
  ownFacility(state, admin, found.facility.id);
  return found;
}

function validateFacility(body: Partial<FacilityInput>, partial: boolean) {
  const issues = new Issues();
  const out: Partial<FacilityInput> = {};
  for (const field of FACILITY_FIELDS) {
    if (partial && body[field] === undefined) continue;
    out[field] =
      field === "name"
        ? issues.requireText(field, body[field], 120)
        : issues.optionalText(field, body[field], field === "description" ? 2000 : 200);
  }
  issues.throwIfAny();
  return out;
}

function validateCourt(body: Partial<CourtInput>, partial: boolean): Partial<CourtInput> {
  const issues = new Issues();
  const out: Partial<CourtInput> = {};
  if (!partial || body.name !== undefined) out.name = issues.requireText("name", body.name, 80);
  if (!partial || body.sport_code !== undefined) {
    if (!SPORT_CODES.includes(body.sport_code as SportCode)) {
      issues.add(["sport_code"], `Input should be ${SPORT_CODES.join(", ")}`, "enum");
    }
    out.sport_code = body.sport_code;
  }
  if (!partial || body.is_active !== undefined) {
    if (typeof body.is_active !== "boolean") {
      issues.add(["is_active"], "Input should be a valid boolean", "bool_type");
    }
    out.is_active = body.is_active;
  }
  issues.throwIfAny();
  return out;
}

export function listMyFacilities(): Promise<Paginated<Facility>> {
  return handle((state) => {
    const admin = requireRole(state, "ADMIN");
    const mine = state.facilities
      .filter((f) => f.admin_id === admin.id)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((f) => toFacility(f));
    return paginate(mine, 1, 100);
  });
}

export function createFacility(body: FacilityInput): Promise<Facility> {
  return handle((state, now) => {
    const admin = requireRole(state, "ADMIN");
    const fields = validateFacility(body, false) as FacilityInput;
    const facility: MockFacility = {
      id: newId(),
      admin_id: admin.id,
      ...fields,
      status: "DRAFT",
      sports: [],
      hours: [0, 1, 2, 3, 4, 5, 6].map((d) => ({
        day_of_week: d as Facility["hours"][number]["day_of_week"],
        is_closed: true,
        opens_at: null,
        closes_at: null,
      })),
      courts: [],
      created_at: iso(now),
      updated_at: iso(now),
    };
    state.facilities.push(facility);
    return toFacility(facility);
  });
}

export function getMyFacility(id: string): Promise<Facility> {
  return handle((state) => toFacility(ownFacility(state, requireRole(state, "ADMIN"), id)));
}

export function updateFacility(id: string, body: Partial<FacilityInput>): Promise<Facility> {
  return handle((state, now) => {
    const facility = ownFacility(state, requireRole(state, "ADMIN"), id);
    Object.assign(facility, validateFacility(body, true));
    refreshDerived(facility, now);
    return toFacility(facility);
  });
}

export function addCourt(facilityId: string, body: CourtInput): Promise<Court> {
  return handle((state, now) => {
    const facility = ownFacility(state, requireRole(state, "ADMIN"), facilityId);
    const fields = validateCourt(body, false) as CourtInput;
    const court: Court = {
      id: newId(),
      facility_id: facility.id,
      ...fields,
      normal_rate: null,
      weekend_rate: null,
    };
    facility.courts.push(court);
    refreshDerived(facility, now);
    return court;
  });
}

export function updateCourt(courtId: string, body: Partial<CourtInput>): Promise<Court> {
  return handle((state, now) => {
    const { facility, court } = ownCourt(state, requireRole(state, "ADMIN"), courtId);
    Object.assign(court, validateCourt(body, true));
    refreshDerived(facility, now);
    return court;
  });
}

export function setFacilityHours(facilityId: string, body: HoursInput): Promise<Facility> {
  return handle((state, now) => {
    const facility = ownFacility(state, requireRole(state, "ADMIN"), facilityId);
    const issues = new Issues();
    const week = validateWeek(issues, body?.hours);
    issues.throwIfAny();
    facility.hours = week;
    refreshDerived(facility, now);
    return toFacility(facility);
  });
}

export function getCourtSchedule(courtId: string): Promise<CourtSchedule> {
  return handle((state) => {
    const { facility, court } = ownCourt(state, requireRole(state, "ADMIN"), courtId);
    return { court_id: court.id, hours: state.court_schedules[court.id] ?? facility.hours };
  });
}

export function setCourtSchedule(courtId: string, body: HoursInput): Promise<CourtSchedule> {
  return handle((state) => {
    const { facility, court } = ownCourt(state, requireRole(state, "ADMIN"), courtId);
    const issues = new Issues();
    const week = validateWeek(issues, body?.hours);
    issues.throwIfAny();
    const outside = daysOutsideFacility(week, facility.hours);
    if (outside.length) {
      fail(422, "OUTSIDE_FACILITY_HOURS", "Court hours must fall within the facility's opening hours.", {
        days: outside,
      });
    }
    state.court_schedules[court.id] = week;
    return { court_id: court.id, hours: week };
  });
}

function validRate(issues: Issues, field: string, value: unknown): Money | null {
  const money = value as Partial<Money> | null;
  if (!money || money.currency !== "PKR" || !isValidAmount(money.amount) || toPaisa(money.amount) <= 0) {
    issues.add([field], 'Use {"amount": "1500.00", "currency": "PKR"} with an amount above 0');
    return null;
  }
  return { amount: money.amount, currency: "PKR" };
}

export function setCourtPricing(courtId: string, body: PricingInput): Promise<Court> {
  return handle((state, now) => {
    const { facility, court } = ownCourt(state, requireRole(state, "ADMIN"), courtId);
    const issues = new Issues();
    const normal = validRate(issues, "normal_rate", body?.normal_rate);
    const weekend = validRate(issues, "weekend_rate", body?.weekend_rate);
    issues.throwIfAny();
    if (toPaisa(weekend!.amount) <= toPaisa(normal!.amount)) {
      fail(422, "WEEKEND_RATE_TOO_LOW", "The weekend rate must be higher than the normal rate.");
    }
    court.normal_rate = normal;
    court.weekend_rate = weekend;
    refreshDerived(facility, now);
    return court;
  });
}

export function publishCheck(facilityId: string): Promise<PublishCheck> {
  return handle((state) => {
    const missing = publishMissing(ownFacility(state, requireRole(state, "ADMIN"), facilityId));
    return { ready: missing.length === 0, missing };
  });
}

export function publishFacility(facilityId: string): Promise<Facility> {
  return handle((state, now) => {
    const facility = ownFacility(state, requireRole(state, "ADMIN"), facilityId);
    const missing = publishMissing(facility);
    if (missing.length) {
      fail(409, "PUBLISH_REQUIREMENTS_MISSING", "Complete the remaining setup before publishing.", {
        missing,
      });
    }
    facility.status = "PUBLISHED";
    refreshDerived(facility, now);
    return toFacility(facility);
  });
}

export function unpublishFacility(facilityId: string): Promise<Facility> {
  return handle((state, now) => {
    const facility = ownFacility(state, requireRole(state, "ADMIN"), facilityId);
    facility.status = "UNPUBLISHED";
    refreshDerived(facility, now);
    return toFacility(facility);
  });
}
