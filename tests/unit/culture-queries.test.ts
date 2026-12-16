import { describe, expect, it } from "vitest";
import {
  assessmentPriority,
  publicAssessment,
  scoreRegeneration,
} from "@/features/exploration/assessment";
import {
  listQuery,
  mapQuery,
  queryObject,
  cultureSlug,
} from "@/features/exploration/queries";

describe("public culture request boundaries", () => {
  it("accepts combined filters and bounded pagination", () => {
    expect(
      listQuery.parse({
        search: "  Cândi & Relief  ",
        category: "architecture",
        province: "Jawa Tengah",
        city: "Magelang",
        priority: "unassessed",
        page: "2",
      }),
    ).toMatchObject({
      search: "Cândi & Relief",
      province: "Jawa Tengah",
      page: 2,
      page_size: 12,
      priority: "unassessed",
    });
  });
  it("rejects repeated, unknown, or oversized parameters", () => {
    expect(queryObject(new URLSearchParams("page=2&page=3"))).toBeNull();
    for (const input of [
      { page: "0" },
      { page: "2e1" },
      { page_size: "49" },
      { priority: "critical" },
      { status: "draft" },
    ])
      expect(listQuery.safeParse(input).success).toBe(false);
  });
  it("checks coordinate ranges and increasing bounds", () => {
    expect(mapQuery.parse({ bbox: "95,-11,142,6", zoom: "5" }).bbox).toEqual([
      95, -11, 142, 6,
    ]);
    for (const bbox of [
      "142,-11,95,6",
      "95,-11,142,-12",
      "95,-11,190,6",
      "95,,142,6",
      "95,-91,142,6",
    ])
      expect(mapQuery.safeParse({ bbox }).success).toBe(false);
    expect(cultureSlug.safeParse("../somewhere").success).toBe(false);
  });
});

describe("published assessment presentation", () => {
  it("scores the approved example, exact upper threshold, and adjacent attainable outcomes", () => {
    expect(
      scoreRegeneration({ transmission: 2, successors: 2, barriers: 1 }),
    ).toEqual({ score: 175 / 3, priority: "medium" });
    expect(
      scoreRegeneration({ transmission: 2, successors: 1, barriers: 3 }),
    ).toMatchObject({ priority: "medium" });
    expect(
      scoreRegeneration({ transmission: 3, successors: 0, barriers: 3 }),
    ).toEqual({ score: 65, priority: "high" });
    expect(
      scoreRegeneration({ transmission: 2, successors: 0, barriers: 1 }),
    ).toEqual({ score: 35, priority: "medium" });
    expect(
      scoreRegeneration({ transmission: 0, successors: 0, barriers: 0 }),
    ).toEqual({ score: 0, priority: "low" });
    expect(() =>
      scoreRegeneration({ transmission: 2, successors: 0, barriers: 4 }),
    ).toThrow(RangeError);
  });
  it("distinguishes missing evidence from every approved priority state", () => {
    expect(publicAssessment([])).toEqual({
      priority: "unassessed",
      reviewed_at: null,
    });
    expect(assessmentPriority("high")).toBe("high");
    expect(assessmentPriority("medium")).toBe("medium");
    expect(assessmentPriority("low")).toBe("low");
    expect(assessmentPriority("invalid")).toBe("unassessed");
  });

  it("uses the most recent reviewed assessment within the applicable scope", () => {
    const data = [
      {
        id: "1",
        location_id: null,
        priority_level: "high",
        reviewed_at: "2025-03-15T12:00:00Z",
      },
      {
        id: "2",
        location_id: "a",
        priority_level: "low",
        reviewed_at: "2024-03-15T12:00:00Z",
      },
      {
        id: "3",
        location_id: "a",
        priority_level: "medium",
        reviewed_at: "2025-01-01T12:00:00Z",
      },
      { id: "4", location_id: "a", priority_level: "high", reviewed_at: null },
    ];
    expect(publicAssessment(data, "a").priority).toBe("medium");
    expect(publicAssessment(data, "b").priority).toBe("high");
    expect(publicAssessment(data).priority).toBe("high");
  });
});
