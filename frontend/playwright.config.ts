import { defineConfig } from "@playwright/test";
import { loadEnv } from "vite";

/**
 * 画面を通しで確かめる E2E（`pnpm e2e`）。手元の dev サーバー（画面・API・db）に当てる。
 * 動いていなければ `pnpm dev` で立て、終われば止める。動いていればそれを使う（止めない）。
 * ポートはこの作業場所の .env から読む（worktree ごとに違う）。
 */
const env = loadEnv("development", "..", "");
const baseURL = `http://localhost:${env["WEB_PORT"] ?? 5173}`;

export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env["CI"]),
  reporter: "list",
  use: {
    baseURL,
    browserName: "chromium",
    // スマホの幅で先に作る（.claude/rules/frontend.md）。
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
  },
  webServer: {
    command: "pnpm dev",
    cwd: "..",
    // 画面を通して API まで届いたら立ち上がったとみなす（画面だけ先に立っても待つ）。
    url: `${baseURL}/api/openapi.json`,
    reuseExistingServer: true,
    // 初回は API のビルドが走る。
    timeout: 180_000,
    // dev.sh が API と画面を片づけてから抜けられるよう、いきなり殺さない。
    gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
    stdout: "ignore",
    stderr: "pipe",
  },
});
