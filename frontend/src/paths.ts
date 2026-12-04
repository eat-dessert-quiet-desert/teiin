/**
 * 画面の URL。リンクを作るときは `generatePath(PATHS.event, { eventId })` のようにここから作る。
 * 推測できない値（幹事用・本人用のトークン）を持つ URL は、index.html の Referrer-Policy で外へ漏らさない。
 * ルート（routes.tsx）と読み込み・送信（events.ts など）の両方が引くので、ルートとは別の置き場にする。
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
