/** Public: GET /sports (Feature 3) and discovery (Feature 7, PUBLISHED only). */
import { get } from "../client";
import { usesMock } from "../config";
import type { Facility, FacilityCard, FacilitySearch, Sport } from "../models";
import type { Paginated } from "../types";

const mock = () => import("../mocks/facilities");
const USE_MOCKS = usesMock("facilities");

export async function listSports(): Promise<Sport[]> {
  return USE_MOCKS ? (await mock()).listSports() : get<Sport[]>("/sports");
}

export async function searchFacilities(query: FacilitySearch = {}): Promise<Paginated<FacilityCard>> {
  return USE_MOCKS
    ? (await mock()).searchFacilities(query)
    : get<Paginated<FacilityCard>>("/facilities", { query });
}

/** Only active courts. 404 when the facility is not published. */
export async function getFacility(id: string): Promise<Facility> {
  return USE_MOCKS
    ? (await mock()).getFacility(id)
    : get<Facility>(`/facilities/${encodeURIComponent(id)}`);
}
