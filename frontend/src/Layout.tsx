import { Outlet, useNavigation } from "react-router";

/** 全ページの枠。ページの読み込み中は上端に帯を出す。 */
export default function Layout() {
  const loading = useNavigation().state !== "idle";
  return (
    <>
      <div
        role="progressbar"
        aria-label="読み込み中"
        hidden={!loading}
        className="fixed inset-x-0 top-0 h-1 animate-pulse bg-sky-500"
      />
      <Outlet />
    </>
  );
}
