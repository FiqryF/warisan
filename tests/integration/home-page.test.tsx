// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import HomePage from "@/app/(public)/(discovery)/page";

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("@/features/exploration/server/preview", () => ({
  readCulturePreview: vi
    .fn()
    .mockResolvedValue({ locations: [], unavailable: false }),
}));
vi.mock("@/features/learning/server/catalogue", () => ({
  readPublicLandingLanguages: vi
    .fn()
    .mockResolvedValue({ items: [], unavailable: false }),
}));
vi.mock("@/features/regeneration/server/catalogue", () => ({
  readPublicLandingRegenerationPrograms: vi
    .fn()
    .mockResolvedValue({ items: [], unavailable: false }),
}));

afterEach(cleanup);
vi.stubGlobal(
  "IntersectionObserver",
  class {
    observe() {}
    disconnect() {}
  },
);

it("renders the public editorial heading and required feature previews", async () => {
  render(await HomePage());
  const heading = screen.getByRole("heading", {
    level: 1,
    name: "Hidupkan Budaya, Sambungkan Generasi.",
  });
  expect(screen.getByRole("main").contains(heading)).toBe(true);
  expect(
    screen
      .getByRole("link", { name: "Jelajahi Peta Budaya" })
      .getAttribute("href"),
  ).toBe("#arsip");
  expect(
    screen.getByRole("heading", {
      level: 2,
      name: "Jelajahi Budaya dari Berbagai Penjuru Nusantara.",
    }),
  ).toBeTruthy();
  expect(
    screen.getByRole("searchbox", { name: "Cari destinasi budaya" }),
  ).toBeTruthy();
  expect(screen.queryByText(/Jadwal dan pemesanan belum tersedia/)).toBeNull();
  expect(
    screen.queryByText("Satu Ekosistem, Banyak Cara Mengenal Budaya."),
  ).toBeNull();
});
