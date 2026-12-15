import { z } from "zod";

export const priorities = ["unassessed", "low", "medium", "high"] as const;
export const priorityLabels = {
  unassessed: "Belum dinilai",
  low: "Rendah",
  medium: "Sedang",
  high: "Tinggi",
} as const;
export type Priority = keyof typeof priorityLabels;
export const cultureSlug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(150);
const region = z.string().trim().min(1).max(100);
const boundedInt = (maximum: number) =>
  z
    .string()
    .regex(/^[1-9][0-9]*$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(maximum));
const filters = z.object({
  search: z.string().trim().max(120).optional(),
  category: cultureSlug.optional(),
  province: region.optional(),
  city: region.optional(),
  priority: z.enum(priorities).optional(),
});
export const listQuery = filters
  .extend({
    sort: z.enum(["name", "recent"]).default("name"),
    page: boundedInt(500).default(1),
    page_size: boundedInt(48).default(12),
  })
  .strict();

const bbox = z
  .string()
  .regex(/^-?\d+(?:\.\d+)?(?:,-?\d+(?:\.\d+)?){3}$/)
  .transform((value) => value.split(",").map(Number))
  .pipe(
    z.tuple([
      z.number().min(-180).max(180),
      z.number().min(-90).max(90),
      z.number().min(-180).max(180),
      z.number().min(-90).max(90),
    ]),
  )
  .refine(([west, south, east, north]) => west < east && south < north);
export const mapQuery = filters
  .extend({
    layer: z.enum(["culture", "regeneration"]).default("culture"),
    bbox: bbox.optional(),
    zoom: boundedInt(19).optional(),
  })
  .strict();

export type CultureListQuery = z.output<typeof listQuery>;
export type CultureMapQuery = z.output<typeof mapQuery>;

export function queryObject(query: URLSearchParams) {
  const params: Record<string, string> = Object.create(null);
  for (const [name, value] of query) {
    if (Object.hasOwn(params, name)) return null;
    params[name] = value;
  }
  return params;
}
