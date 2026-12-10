/** Human labels for contract enums (pure, no fetching). */
import type { BookingStatus, DayOfWeek, FacilityStatus, PublishRequirement, SportCode } from "./models";

export const SPORT_LABELS: Record<SportCode, string> = {
  CRICKET: "Indoor Cricket",
  BADMINTON: "Badminton",
  TABLE_TENNIS: "Table Tennis",
  PADEL: "Padel",
};

export const FACILITY_STATUS_LABELS: Record<FacilityStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  UNPUBLISHED: "Unpublished",
};

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  REJECTED: "Rejected",
  WITHDRAWN: "Withdrawn",
  EXPIRED: "Expired",
  COMPLETED: "Completed",
  NO_SHOW: "No-show",
  CANCELLED: "Cancelled",
};

/** 0 = Monday ... 6 = Sunday. */
export const DAY_NAMES: Record<DayOfWeek, string> = {
  0: "Monday",
  1: "Tuesday",
  2: "Wednesday",
  3: "Thursday",
  4: "Friday",
  5: "Saturday",
  6: "Sunday",
};

/** Workspace tabs, in order. */
export const FACILITY_TABS = ["details", "courts", "hours", "pricing", "publish"] as const;
export type FacilityTab = (typeof FACILITY_TABS)[number];

export function isFacilityTab(value: string | null): value is FacilityTab {
  return FACILITY_TABS.includes(value as FacilityTab);
}

/** Publish checklist: every fixed key, what it means, and the tab that fixes it. */
export const PUBLISH_REQUIREMENTS: {
  key: PublishRequirement;
  label: string;
  hint: string;
  tab: FacilityTab;
}[] = [
  {
    key: "ADDRESS",
    label: "Street address",
    hint: "Players need to know where the venue is.",
    tab: "details",
  },
  {
    key: "CONTACT_PHONE",
    label: "Contact phone",
    hint: "A number players can call about their booking.",
    tab: "details",
  },
  {
    key: "ACTIVE_COURT",
    label: "At least one active court",
    hint: "Add a court and switch it on.",
    tab: "courts",
  },
  {
    key: "FACILITY_HOURS",
    label: "Opening hours",
    hint: "Open on at least one day of the week.",
    tab: "hours",
  },
  {
    key: "COURT_PRICING",
    label: "Court pricing",
    hint: "Every active court needs a normal and a weekend rate.",
    tab: "pricing",
  },
];
