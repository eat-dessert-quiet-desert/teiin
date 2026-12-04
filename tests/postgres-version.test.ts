/**
 * 手元（compose.yaml の db）と API のテスト（Testcontainers）で、PostgreSQL の版をそろえる（docs/architecture.md）。
 *
 * Dependabot は compose.yaml の側しか上げない（Java の文字列は読まない）。片方だけ上がった PR をここで落とし、
 * もう片方も同じ PR で上げさせる。
 */
import { describe, expect, it } from "vitest";
import { readSource } from "./lib/sources.ts";

const COMPOSE = "compose.yaml";
const TESTCONTAINERS = "backend/src/test/java/teiin/TestcontainersConfiguration.java";

function composeDbImage(text: string): string | undefined {
  return /^ {2}db:\n(?: {4}.*\n)*? {4}image: (\S+)$/m.exec(text)?.[1];
}

function testcontainersImage(text: string): string | undefined {
  return /POSTGRES_IMAGE = "([^"]+)"/.exec(text)?.[1];
}

describe("PostgreSQL の版", () => {
  it("読み取りが空振りしていない", () => {
    expect(composeDbImage("services:\n  db:\n    image: postgres:1-alpine\n    container_name: x\n")).toBe(
      "postgres:1-alpine",
    );
    expect(composeDbImage("services:\n  api:\n    image: x\n")).toBeUndefined();
    expect(testcontainersImage('static final String POSTGRES_IMAGE = "postgres:1-alpine";')).toBe("postgres:1-alpine");
  });

  it("compose.yaml の db と Testcontainers が同じイメージを使う", () => {
    const compose = composeDbImage(readSource(COMPOSE));
    const tests = testcontainersImage(readSource(TESTCONTAINERS));
    expect(compose, `${COMPOSE} の db の image を読めない`).toMatch(/^postgres:/);
    expect(
      tests,
      `${TESTCONTAINERS} の POSTGRES_IMAGE を ${COMPOSE} の db（${compose}）と同じにする。Dependabot は compose の側しか上げない`,
    ).toBe(compose);
  });
});
