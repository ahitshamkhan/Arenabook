/** ADMIN: Features 3-6 (facilities, courts, hours, pricing, publishing). */
import { get, patch, post, put } from "../client";
import { usesMock } from "../config";
import type {
  Court,
  CourtInput,
  CourtSchedule,
  Facility,
  FacilityInput,
  HoursDay,
  PricingInput,
  PublishCheck,
} from "../models";
import type { Paginated } from "../types";

const mock = () => import("../mocks/admin-facilities");
const USE_MOCKS = usesMock("admin-facilities");
const id = encodeURIComponent;

/** Facilities this admin manages. */
export async function listMyFacilities(): Promise<Paginated<Facility>> {
  return USE_MOCKS
    ? (await mock()).listMyFacilities()
    : get<Paginated<Facility>>("/admin/facilities");
}

/** 201 Facility in DRAFT. */
export async function createFacility(body: FacilityInput): Promise<Facility> {
  return USE_MOCKS
    ? (await mock()).createFacility(body)
    : post<Facility>("/admin/facilities", body);
}

export async function getMyFacility(facilityId: string): Promise<Facility> {
  return USE_MOCKS
    ? (await mock()).getMyFacility(facilityId)
    : get<Facility>(`/admin/facilities/${id(facilityId)}`);
}

export async function updateFacility(
  facilityId: string,
  body: Partial<FacilityInput>,
): Promise<Facility> {
  return USE_MOCKS
    ? (await mock()).updateFacility(facilityId, body)
    : patch<Facility>(`/admin/facilities/${id(facilityId)}`, body);
}

/** 201 Court (no pricing yet). */
export async function addCourt(facilityId: string, body: CourtInput): Promise<Court> {
  return USE_MOCKS
    ? (await mock()).addCourt(facilityId, body)
    : post<Court>(`/admin/facilities/${id(facilityId)}/courts`, body);
}

export async function updateCourt(courtId: string, body: Partial<CourtInput>): Promise<Court> {
  return USE_MOCKS
    ? (await mock()).updateCourt(courtId, body)
    : patch<Court>(`/admin/courts/${id(courtId)}`, body);
}

/** Replaces the facility's weekly hours (7 entries). */
export async function setFacilityHours(facilityId: string, hours: HoursDay[]): Promise<Facility> {
  return USE_MOCKS
    ? (await mock()).setFacilityHours(facilityId, { hours })
    : put<Facility>(`/admin/facilities/${id(facilityId)}/hours`, { hours });
}

/** A court with no schedule of its own returns the facility hours. */
export async function getCourtSchedule(courtId: string): Promise<CourtSchedule> {
  return USE_MOCKS
    ? (await mock()).getCourtSchedule(courtId)
    : get<CourtSchedule>(`/admin/courts/${id(courtId)}/schedule`);
}

/** 422 OUTSIDE_FACILITY_HOURS when the court opens outside facility hours. */
export async function setCourtSchedule(courtId: string, hours: HoursDay[]): Promise<CourtSchedule> {
  return USE_MOCKS
    ? (await mock()).setCourtSchedule(courtId, { hours })
    : put<CourtSchedule>(`/admin/courts/${id(courtId)}/schedule`, { hours });
}

/** 422 WEEKEND_RATE_TOO_LOW unless weekend > normal. */
export async function setCourtPricing(courtId: string, body: PricingInput): Promise<Court> {
  return USE_MOCKS
    ? (await mock()).setCourtPricing(courtId, body)
    : put<Court>(`/admin/courts/${id(courtId)}/pricing`, body);
}

export async function getPublishCheck(facilityId: string): Promise<PublishCheck> {
  return USE_MOCKS
    ? (await mock()).publishCheck(facilityId)
    : get<PublishCheck>(`/admin/facilities/${id(facilityId)}/publish-check`);
}

/** 409 PUBLISH_REQUIREMENTS_MISSING with details.missing. */
export async function publishFacility(facilityId: string): Promise<Facility> {
  return USE_MOCKS
    ? (await mock()).publishFacility(facilityId)
    : post<Facility>(`/admin/facilities/${id(facilityId)}/publish`);
}

export async function unpublishFacility(facilityId: string): Promise<Facility> {
  return USE_MOCKS
    ? (await mock()).unpublishFacility(facilityId)
    : post<Facility>(`/admin/facilities/${id(facilityId)}/unpublish`);
}
