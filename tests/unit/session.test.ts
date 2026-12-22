import { expect, it, vi } from "vitest";
import { countdown } from "@/features/auth/components/session-monitor";
it("counts down without showing zero before expiry", () => {
  vi.useFakeTimers();
  try {
    const deadline = Date.now() + 300000;
    expect(countdown(deadline - Date.now())).toBe("05:00");
    vi.advanceTimersByTime(1000);
    expect(countdown(deadline - Date.now())).toBe("04:59");
    vi.advanceTimersByTime(298999);
    expect(countdown(deadline - Date.now())).toBe("00:01");
    vi.advanceTimersByTime(1);
    expect(countdown(deadline - Date.now())).toBe("00:00");
  } finally {
    vi.useRealTimers();
  }
});
