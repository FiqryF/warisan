// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import HomePage from "@/app/(public)/(discovery)/page";

vi.mock("@/features/exploration/server/preview", () => ({
  readCulturePreview: vi.fn(() => new Promise(() => undefined)),
}));
vi.mock("@/features/learning/server/catalogue", () => ({
  readPublicLandingLanguages: vi.fn(() => new Promise(() => undefined)),
}));
vi.mock("@/features/regeneration/server/catalogue", () => ({
  readPublicLandingRegenerationPrograms: vi.fn(
    () => new Promise(() => undefined),
  ),
}));

afterEach(cleanup);
vi.stubGlobal(
  "IntersectionObserver",
  class {
    observe() {}
    disconnect() {}
  },
);

it("streams the public shell while feature data is pending", () => {
  render(HomePage());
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
  expect(screen.getByText("Memuat peta budaya Nusantara…")).toBeTruthy();
  expect(screen.getByText("Memuat Program Regenerasi…")).toBeTruthy();
  expect(screen.getByText("Memuat pembelajaran bahasa…")).toBeTruthy();
  expect(screen.queryByText(/Jadwal dan pemesanan belum tersedia/)).toBeNull();
  expect(
    screen.queryByText("Satu Ekosistem, Banyak Cara Mengenal Budaya."),
  ).toBeNull();
});
