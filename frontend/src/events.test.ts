import { describe, expect, it } from "vitest";
import { formatStartsAt, newRequestId, toStartsAt } from "./events.ts";

describe("日時", () => {
  it("入れた日時は日本時間とみなし、UTC にして API へ渡す", () => {
    expect(toStartsAt("2026-12-05T14:00")).toBe("2026-12-05T05:00:00.000Z");
    // 日本時間の朝 8 時は、UTC では前の日。
    expect(toStartsAt("2026-12-05T08:00")).toBe("2026-12-04T23:00:00.000Z");
  });

  it("API の日時（UTC）は日本時間で見せる", () => {
    expect(formatStartsAt("2026-12-05T05:00:00Z")).toBe("12/5(土) 14:00");
    expect(formatStartsAt("2026-12-04T23:00:00Z")).toBe("12/5(土) 08:00");
  });
});

describe("送信ごとの値", () => {
  it("UUID v4 の形で、作るたびに違う", () => {
    const a = newRequestId();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newRequestId()).not.toBe(a);
  });
});
