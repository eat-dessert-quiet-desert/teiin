import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import App from "./App.tsx";

afterEach(cleanup);

it("サービス名を見出しに出す", () => {
  render(<App />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("teiin");
});
