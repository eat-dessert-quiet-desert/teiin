/**
 * 画面の型（frontend/src/api/schema.d.ts）が、API の OpenAPI（frontend/src/api/openapi.json）から作ったものと同じこと。
 * API と openapi.json のずれは backend の OpenApiSpecTests が見る。2つ合わせて「API と画面の型がずれたら落ちる」。
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderSchema, SCHEMA } from "../scripts/api-types.ts";

describe("画面の型", () => {
  it("OpenAPI から作り直したものと同じ（ずれたら `pnpm api:types`）", async () => {
    expect(readFileSync(SCHEMA, "utf8"), "frontend/src/api/schema.d.ts を `pnpm api:types` で書き直す").toBe(
      await renderSchema(),
    );
  });

  it("エラーの形（ProblemDetail）を持っている", async () => {
    expect(await renderSchema()).toMatch(/^\s+ProblemDetail: \{$/m);
  });
});
