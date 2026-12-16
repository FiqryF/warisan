import type { Priority } from "./queries";

export function scoreRegeneration(scores: {
  transmission: number;
  successors: number;
  barriers: number;
}) {
  const { transmission, successors, barriers } = scores;
  if (
    ![transmission, successors, barriers].every(
      (value) => Number.isInteger(value) && value >= 0 && value <= 3,
    )
  )
    throw new RangeError(
      "Each regeneration indicator must be an integer between 0 and 3",
    );
  const weighted = 40 * transmission + 35 * successors + 25 * barriers;
  const priority =
    weighted >= 195 ? "high" : weighted >= 105 ? "medium" : "low";
  return { score: weighted / 3, priority };
}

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
export function selectPublicAssessment(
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
  return eligible.sort((a, b) => {
    const locationOrder =
      Number(b.location_id !== null) - Number(a.location_id !== null);
    if (locationOrder) return locationOrder;
    return (
      Date.parse(b.reviewed_at ?? "") - Date.parse(a.reviewed_at ?? "") ||
      a.id.localeCompare(b.id)
    );
  })[0];
}

export function publicAssessment(
  assessments: readonly Assessment[],
  locationId?: string,
) {
  const chosen = selectPublicAssessment(assessments, locationId);
  return chosen
    ? {
        priority: assessmentPriority(chosen.priority_level),
        reviewed_at: chosen.reviewed_at,
      }
    : { priority: "unassessed" as const, reviewed_at: null };
}
