/** Mock of GET /sports (Feature 3) and public discovery (Feature 7). */
import type { Facility, FacilityCard, FacilitySearch, Sport } from "@/lib/api/models";
import type { Paginated } from "@/lib/api/types";

import { handle, notFound, paginate } from "./http";
import { SPORT_CODES, SPORT_NAMES, toFacility, toFacilityCard } from "./rules";

export function listSports(): Promise<Sport[]> {
  return handle(() => SPORT_CODES.map((code) => ({ code, name: SPORT_NAMES[code] })));
}

/** PUBLISHED only. city and sport match exactly; q searches name, area, address, description. */
export function searchFacilities(query: FacilitySearch = {}): Promise<Paginated<FacilityCard>> {
  return handle((state) => {
    const city = query.city?.trim().toLowerCase();
    const q = query.q?.trim().toLowerCase();
    const cards = state.facilities
      .filter((f) => f.status === "PUBLISHED")
      .map((f) => toFacility(f, true))
      .filter((f) => !city || f.city.toLowerCase() === city)
      .filter((f) => !query.sport || f.sports.includes(query.sport))
      .filter(
        (f) =>
          !q ||
          [f.name, f.area, f.address, f.description].some((v) => v.toLowerCase().includes(q)),
      )
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(toFacilityCard);
    return paginate(cards, query.page, query.page_size);
  });
}

/** Only active courts; 404 unless PUBLISHED. */
export function getFacility(id: string): Promise<Facility> {
  return handle((state) => {
    const facility = state.facilities.find((f) => f.id === id && f.status === "PUBLISHED");
    if (!facility) notFound("Facility");
    return toFacility(facility, true);
  });
}
