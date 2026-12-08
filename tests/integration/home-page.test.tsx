// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import HomePage from "@/app/(public)/page";

afterEach(cleanup);

it("renders the WARISAN heading in the main landmark", () => {
  render(<HomePage />);

  const heading = screen.getByRole("heading", { level: 1, name: "WARISAN" });
  expect(screen.getByRole("main").contains(heading)).toBe(true);
});
