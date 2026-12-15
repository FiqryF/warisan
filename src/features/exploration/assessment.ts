import type { Priority } from "./queries";

export function assessmentPriority(value: string): Priority {
  switch (value) {
    case "low":
    case "medium":
    case "high":
      return value;
    default:
      return "unassessed";
  }
}

type Assessment = {
  id: string;
  location_id: string | null;
  priority_level: string;
  reviewed_at: string | null;
};
export function publicAssessment(
  assessments: readonly Assessment[],
  locationId?: string,
) {
  const eligible = assessments.filter(
    (row) =>
      row.reviewed_at !== null &&
      (locationId
        ? row.location_id === null || row.location_id === locationId
        : row.location_id === null),
  );
  const chosen = [...eligible].sort((a, b) => {
    const locationOrder =
      Number(b.location_id !== null) - Number(a.location_id !== null);
    if (locationOrder) return locationOrder;
    return (
      Date.parse(b.reviewed_at ?? "") - Date.parse(a.reviewed_at ?? "") ||
      a.id.localeCompare(b.id)
    );
  })[0];
  return chosen
    ? {
        priority: assessmentPriority(chosen.priority_level),
        reviewed_at: chosen.reviewed_at,
      }
    : { priority: "unassessed" as const, reviewed_at: null };
}
