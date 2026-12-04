import { Outlet, useNavigation } from "react-router";

/** 全ページの枠。ページの読み込み中は上端に帯を出す。 */
export default function Layout() {
  const loading = useNavigation().state !== "idle";
  return (
    <>
      <LoadingBar hidden={!loading} />
      <Outlet />
    </>
  );
}

/** 開いた直後、最初のページの読み込みを待つ間（リンクから参加表を開いたときなど）。 */
export function FirstLoad() {
  return <LoadingBar hidden={false} />;
}

function LoadingBar({ hidden }: { hidden: boolean }) {
  return (
    <div
      role="progressbar"
      aria-label="読み込み中"
      hidden={hidden}
      className="fixed inset-x-0 top-0 h-1 animate-pulse bg-sky-500"
    />
  );
}
