import type { ReactNode } from "react";
import { useRevalidator, useRouteError } from "react-router";
import { classify, type Failure } from "./failure.ts";

const LOOK: Record<Failure, { heading: string; tone: string; icon: ReactNode }> = {
  "not-found": {
    heading: "見つかりません",
    tone: "bg-slate-100 text-slate-500",
    // 虫めがね
    icon: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
  },
  offline: {
    heading: "つながりません",
    tone: "bg-amber-100 text-amber-600",
    // 斜線の入った電波
    icon: (
      <>
        <path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" />
        <circle cx="12" cy="19.5" r="0.5" />
        <path d="m3 3 18 18" />
      </>
    ),
  },
  broken: {
    heading: "うまくいきませんでした",
    tone: "bg-rose-100 text-rose-600",
    // 三角の注意
    icon: (
      <>
        <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4M12 17h.01" />
      </>
    ),
  },
};

/** ルートの読み込みで失敗したとき（パスが無い・API が失敗した・API に届かない）の画面。 */
export default function ErrorPage() {
  const failure = classify(useRouteError());
  const revalidator = useRevalidator();
  const retrying = revalidator.state !== "idle";
  const look = LOOK[failure];

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 p-6">
      <div className={`grid size-20 place-items-center rounded-full ${look.tone}`}>
        <Icon className="size-10">{look.icon}</Icon>
      </div>
      <h1 className="text-xl font-bold">{look.heading}</h1>
      {failure !== "not-found" && (
        <button
          type="button"
          aria-label="もう一度読み込む"
          disabled={retrying}
          onClick={() => void revalidator.revalidate()}
          className="grid size-14 place-items-center rounded-full bg-sky-600 text-white shadow active:scale-95 disabled:bg-slate-300"
        >
          {/* 回る矢印 */}
          <Icon className={`size-7 ${retrying ? "animate-spin" : ""}`}>
            <path d="M21 12a9 9 0 1 1-2.6-6.4" />
            <path d="M21 3v6h-6" />
          </Icon>
        </button>
      )}
    </main>
  );
}

function Icon({ className, children }: { className: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}
