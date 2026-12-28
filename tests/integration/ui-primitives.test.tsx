// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { CheckboxField, FormField, Input } from "@/components/ui/form-controls";

afterEach(cleanup);

it("uses the outline variant and disables a busy submit button", () => {
  render(
    <Button variant="outline" type="submit" pending>
      Sedang mengirim
    </Button>,
  );
  const button = screen.getByRole<HTMLButtonElement>("button", {
    name: "Sedang mengirim",
  });
  expect([...button.classList]).toEqual(
    expect.arrayContaining(["border", "border-border"]),
  );
  expect(button.disabled).toBe(true);
  expect(button.getAttribute("aria-busy")).toBe("true");
});

it("associates a field, its feedback and explicit checkbox consent", () => {
  render(
    <>
      <FormField id="fixture-email" label="Email" error="Periksa format email">
        <Input
          id="fixture-email"
          type="email"
          aria-invalid
          aria-describedby="fixture-email-error"
        />
      </FormField>
      <CheckboxField name="consent" required>
        Saya menyetujui ketentuan.
      </CheckboxField>
      <Alert role="status" tone="success">
        Permintaan diproses.
      </Alert>
    </>,
  );
  const email = screen.getByRole("textbox", { name: "Email" });
  expect(email.getAttribute("aria-describedby")).toBe(
    screen.getByRole("alert").id,
  );
  const consent = screen.getByRole<HTMLInputElement>("checkbox", {
    name: "Saya menyetujui ketentuan.",
  });
  expect(consent.checked).toBe(false);
  expect(consent.required).toBe(true);
  fireEvent.click(consent);
  expect(consent.checked).toBe(true);
  expect(screen.getByRole("status").textContent).toBe("Permintaan diproses.");
});
