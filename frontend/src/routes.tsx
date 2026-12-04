import type { RouteObject } from "react-router";
import ErrorPage from "./ErrorPage.tsx";
import Layout from "./Layout.tsx";
import CreateEventPage from "./pages/CreateEventPage.tsx";
import EntryPage from "./pages/EntryPage.tsx";
import EventPage from "./pages/EventPage.tsx";
import ManagePage from "./pages/ManagePage.tsx";

/**
 * 画面の URL。リンクを作るときは `generatePath(PATHS.event, { eventId })` のようにここから作る。
 * 推測できない値（幹事用・本人用のトークン）を持つ URL は、index.html の Referrer-Policy で外へ漏らさない。
 */
export const PATHS = {
  /** 募集を作る（幹事の入口）。 */
  createEvent: "/",
  /** 参加表（募集リンク）。共有された相手も開く前提。 */
  event: "/events/:eventId",
  /** 募集を直す・締める（幹事用リンク）。 */
  manage: "/manage/:organizerToken",
  /** 自分の申込を見る・取り消す（本人用の取り消しリンク）。 */
  entry: "/entries/:entryToken",
} as const;

export const routes: RouteObject[] = [
  {
    Component: Layout,
    ErrorBoundary: ErrorPage,
    children: [
      { path: PATHS.createEvent, Component: CreateEventPage },
      { path: PATHS.event, Component: EventPage },
      { path: PATHS.manage, Component: ManagePage },
      { path: PATHS.entry, Component: EntryPage },
    ],
  },
];
