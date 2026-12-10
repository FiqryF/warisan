// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import HomePage from "@/app/(public)/(discovery)/page";

afterEach(cleanup);
vi.stubGlobal(
  "IntersectionObserver",
  class {
    observe() {}
    disconnect() {}
  },
);

it("renders the public editorial heading and required feature previews", () => {
  render(<HomePage />);
  const heading = screen.getByRole("heading", {
    level: 1,
    name: "Hidupkan Budaya, Sambungkan Generasi.",
  });
  expect(screen.getByRole("main").contains(heading)).toBe(true);
  expect(screen.getByText("Arsip Budaya & Peta Nusantara")).toBeTruthy();
  expect(screen.getByText("Jadwal dan pemesanan belum tersedia.")).toBeTruthy();
  expect(
    screen.queryByText("Satu Ekosistem, Banyak Cara Mengenal Budaya."),
  ).toBeNull();
});
