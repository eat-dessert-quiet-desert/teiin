import type { RouteObject } from "react-router";
import ErrorPage from "./ErrorPage.tsx";
import { createEventAction, eventLoader } from "./events.ts";
import Layout, { FirstLoad } from "./Layout.tsx";
import CreateEventPage from "./pages/CreateEventPage.tsx";
import EntryPage from "./pages/EntryPage.tsx";
import EventPage from "./pages/EventPage.tsx";
import ManagePage from "./pages/ManagePage.tsx";
import { PATHS } from "./paths.ts";

export const routes: RouteObject[] = [
  {
    Component: Layout,
    ErrorBoundary: ErrorPage,
    HydrateFallback: FirstLoad,
    children: [
      { path: PATHS.createEvent, Component: CreateEventPage, action: createEventAction },
      { path: PATHS.event, Component: EventPage, loader: eventLoader },
      { path: PATHS.manage, Component: ManagePage },
      { path: PATHS.entry, Component: EntryPage },
    ],
  },
];
