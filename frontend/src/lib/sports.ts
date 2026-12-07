/** Sports supported at launch (README / SRS). */
export const sports = [
  {
    slug: "indoor-cricket",
    name: "Indoor Cricket",
    tagline: "Pitch nets & bowling machines",
    image: "/images/cricket-nets.jpg",
  },
  {
    slug: "badminton",
    name: "Badminton",
    tagline: "BWF standard synthetic courts",
    image: "/images/badminton-court.jpg",
  },
  {
    slug: "table-tennis",
    name: "Table Tennis",
    tagline: "Championship tables & training",
    image: "/images/table-tennis.jpg",
  },
  {
    slug: "padel",
    name: "Padel",
    tagline: "Glass-walled indoor courts",
    image: null,
  },
] as const;

export type Sport = (typeof sports)[number];
