import { useState } from "react";
import { generatePath, useLoaderData } from "react-router";
import type { eventLoader } from "../events.ts";
import { formatStartsAt } from "../events.ts";
import { PATHS } from "../paths.ts";
import { CalendarIcon, CheckIcon, CopyIcon, LinkIcon, PeopleIcon, PlaceIcon } from "../ui.tsx";

/** 参加表（`/events/:eventId`。募集リンク）。 */
export default function EventPage() {
  const event = useLoaderData<typeof eventLoader>();
  // 申込を受けるまでは、参加確定は誰もいない。
  const confirmed = 0;
  const link = new URL(generatePath(PATHS.event, { eventId: event.id }), window.location.origin).href;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-8 p-6">
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold break-words">{event.title}</h1>
        <p className="flex items-center gap-2 text-slate-700">
          <CalendarIcon className="size-5 shrink-0 text-slate-400" />
          <time dateTime={event.startsAt}>{formatStartsAt(event.startsAt)}</time>
        </p>
        <p className="flex items-center gap-2 break-words text-slate-700">
          <PlaceIcon className="size-5 shrink-0 text-slate-400" />
          {event.place}
        </p>
      </header>

      <section aria-label="参加枠" className="flex flex-col gap-2">
        <p className="flex items-center gap-2">
          <PeopleIcon className="size-6 text-sky-600" />
          <span className="text-4xl font-bold tabular-nums">{confirmed}</span>
          <span className="self-end pb-1 text-xl text-slate-400 tabular-nums">/{event.capacity}</span>
        </p>
        <div
          role="meter"
          aria-label="参加確定"
          aria-valuemin={0}
          aria-valuemax={event.capacity}
          aria-valuenow={confirmed}
          className="h-3 overflow-hidden rounded-full bg-slate-200"
        >
          <div className="h-full bg-sky-500" style={{ width: `${(confirmed / event.capacity) * 100}%` }} />
        </div>
      </section>

      <CopyLink link={link} />
    </main>
  );
}

/** 参加表のリンクと、それを写すボタン。写せない環境（http で開いたときなど）でも、欄から選んで写せる。 */
function CopyLink({ link }: { link: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const copy = () => {
    navigator.clipboard.writeText(link).then(
      () => setState("copied"),
      () => setState("failed"),
    );
  };
  const look = {
    idle: "bg-sky-600 text-white",
    copied: "bg-emerald-500 text-white",
    failed: "bg-rose-100 text-rose-600",
  }[state];

  return (
    <div className="flex items-center gap-2 rounded-full border border-slate-300 bg-white p-1 pl-4">
      <LinkIcon className="size-5 shrink-0 text-slate-400" />
      <input
        readOnly
        value={link}
        aria-label="参加表のリンク"
        onFocus={(e) => e.currentTarget.select()}
        className="min-w-0 flex-1 truncate bg-transparent text-sm text-slate-600 focus:outline-none"
      />
      <button
        type="button"
        onClick={copy}
        aria-label={state === "copied" ? "コピーしました" : "リンクをコピー"}
        className={`grid size-11 shrink-0 place-items-center rounded-full shadow active:scale-95 ${look}`}
      >
        {state === "copied" ? <CheckIcon className="size-5" /> : <CopyIcon className="size-5" />}
      </button>
    </div>
  );
}
