import { describe, expect, it } from "vitest";
import { countPushes } from "./pushes";

const period = {
  from: "2025-01-01T00:00:00Z",
  to: "2025-12-31T23:59:59Z",
};

describe("countPushes", () => {
  it("counts push events inside the period and knows when the window is short", () => {
    const events = [
      { type: "PushEvent", created_at: "2025-06-01T00:00:00Z" },
      { type: "WatchEvent", created_at: "2025-06-02T00:00:00Z" },
      { type: "PushEvent", created_at: "2024-12-01T00:00:00Z" },
      { type: "PushEvent", created_at: "2026-01-02T00:00:00Z" },
    ];
    expect(countPushes(events, period, false)).toEqual({
      count: 1,
      complete: true,
    });
    expect(countPushes(events, period, true).complete).toBe(false);
  });

  it("is incomplete when every event is after the period started", () => {
    expect(
      countPushes(
        [{ type: "PushEvent", created_at: "2025-11-01T00:00:00Z" }],
        period,
        false,
      ),
    ).toEqual({ count: 1, complete: false });
  });
});
