import type { SportCode } from "@/lib/api/models";

/** Sports supported at launch (README / SRS). code is the contract value used in URLs and API calls. */
export const sports = [
  {
    code: "CRICKET",
    slug: "indoor-cricket",
    name: "Indoor Cricket",
    tagline: "Pitch nets & bowling machines",
    image: "/images/cricket-nets.jpg",
  },
  {
    code: "BADMINTON",
    slug: "badminton",
    name: "Badminton",
    tagline: "BWF standard synthetic courts",
    image: "/images/badminton-court.jpg",
  },
  {
    code: "TABLE_TENNIS",
    slug: "table-tennis",
    name: "Table Tennis",
    tagline: "Championship tables & training",
    image: "/images/table-tennis.jpg",
  },
  {
    code: "PADEL",
    slug: "padel",
    name: "Padel",
    tagline: "Glass-walled indoor courts",
    image: null,
  },
] as const;

export type Sport = (typeof sports)[number];

/** ?sport= value -> contract code. Accepts codes (any case) and the older slugs; anything else is null. */
export function parseSport(value: string | null | undefined): SportCode | null {
  if (!value) return null;
  const sport = sports.find((s) => s.code === value.toUpperCase() || s.slug === value.toLowerCase());
  return sport?.code ?? null;
}

/** Illustrative photo for the first listed sport that has one (the API has no images). */
export function sportImage(codes: readonly SportCode[]): string | null {
  for (const code of codes) {
    const image = sports.find((s) => s.code === code)?.image;
    if (image) return image;
  }
  return null;
}
