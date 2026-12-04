import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { routes } from "../routes.tsx";

/** 画面が API へ送るものを受け、決めた応答を返す。 */
const { fetchMock } = vi.hoisted(() => ({ fetchMock: vi.fn<(request: Request) => Promise<Response>>() }));

vi.mock("../api/client.ts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../api/client.ts")>();
  // jsdom では相対の URL で Request を作れないので、オリジンだけ足す。
  return { ...actual, api: actual.createApi({ baseUrl: "http://localhost", fetch: (r) => fetchMock(r) }) };
});

const EVENT = {
  id: "abcdefghijklmnopqrstuv",
  title: "フットサル",
  startsAt: "2026-12-05T05:00:00Z",
  place: "市民体育館",
  capacity: 8,
};

const problem = (status: number) =>
  new Response(JSON.stringify({ type: "about:blank", title: "x", status }), {
    status,
    headers: { "Content-Type": "application/problem+json" },
  });

const open = (path: string) => {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(<RouterProvider router={router} />);
  return router;
};

// 戻り値を返すと、vitest はそれを後片づけとして呼ぶ（mockReset は mock 自身を返す）。
beforeEach(() => {
  fetchMock.mockReset();
});
afterEach(cleanup);

describe("募集を作る", () => {
  const fill = () => {
    fireEvent.change(screen.getByLabelText("題"), { target: { value: "フットサル" } });
    fireEvent.change(screen.getByLabelText("日時"), { target: { value: "2026-12-05T14:00" } });
    fireEvent.change(screen.getByLabelText("場所"), { target: { value: "市民体育館" } });
    fireEvent.change(screen.getByLabelText("定員"), { target: { value: "8" } });
  };

  it("題・日時（日本時間）・場所・定員を送り、作れたら参加表へ移る", async () => {
    fetchMock.mockImplementation(async (request) => {
      if (request.method === "POST") return Response.json(EVENT, { status: 201 });
      return Response.json(EVENT);
    });
    const router = open("/");
    fill();
    fireEvent.click(screen.getByRole("button", { name: "作る" }));

    expect(await screen.findByRole("heading", { level: 1, name: "フットサル" })).toBeDefined();
    expect(router.state.location.pathname).toBe(`/events/${EVENT.id}`);
    // 作る画面へ戻れないよう、履歴を置き換えている。
    expect(router.state.historyAction).toBe("REPLACE");

    const sent = fetchMock.mock.calls[0]?.[0];
    expect(sent?.method).toBe("POST");
    expect(new URL(sent?.url ?? "").pathname).toBe("/api/events");
    const body = (await sent?.json()) as Record<string, unknown>;
    expect(body).toMatchObject({
      title: "フットサル",
      startsAt: "2026-12-05T05:00:00.000Z",
      place: "市民体育館",
      capacity: 8,
    });
    expect(body["requestId"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("送っている間はボタンを押せない", async () => {
    let respond: (r: Response) => void = () => {};
    fetchMock.mockImplementation(() => new Promise((resolve) => (respond = resolve)));
    open("/");
    fill();
    const button = screen.getByRole("button", { name: "作る" });
    fireEvent.click(button);
    await vi.waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(true));
    await act(async () => respond(problem(500)));
  });

  it("API に届かなければ入力を残したまま「つながりません」を出し、同じ送信の値で送り直す", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    open("/");
    fill();
    fireEvent.click(screen.getByRole("button", { name: "作る" }));

    expect((await screen.findByRole("alert")).textContent).toBe("つながりません");
    expect((screen.getByLabelText("題") as HTMLInputElement).value).toBe("フットサル");

    fetchMock.mockImplementation(async (request) =>
      request.method === "POST" ? Response.json(EVENT, { status: 201 }) : Response.json(EVENT),
    );
    fireEvent.click(screen.getByRole("button", { name: "作る" }));
    await screen.findByRole("heading", { level: 1, name: "フットサル" });

    const [first, second] = await Promise.all(
      fetchMock.mock.calls
        .slice(0, 2)
        .map(async ([r]) => ((await r.clone().json()) as { requestId: string }).requestId),
    );
    expect(second).toBe(first);
  });

  it("API が 5xx なら「うまくいきませんでした」をその場に出す", async () => {
    fetchMock.mockResolvedValueOnce(problem(500));
    open("/");
    fill();
    fireEvent.click(screen.getByRole("button", { name: "作る" }));
    expect((await screen.findByRole("alert")).textContent).toBe("うまくいきませんでした");
  });
});

describe("参加表", () => {
  it("募集の中身を日本時間で出し、定員の枠はまだ空", async () => {
    fetchMock.mockResolvedValue(Response.json(EVENT));
    open(`/events/${EVENT.id}`);

    expect(await screen.findByRole("heading", { level: 1, name: "フットサル" })).toBeDefined();
    expect(screen.getByText("12/5(土) 14:00")).toBeDefined();
    expect(screen.getByText("市民体育館")).toBeDefined();
    const meter = screen.getByRole("meter", { name: "参加確定" });
    expect(meter.getAttribute("aria-valuenow")).toBe("0");
    expect(meter.getAttribute("aria-valuemax")).toBe("8");
    expect(new URL(fetchMock.mock.calls[0]?.[0].url ?? "").pathname).toBe(`/api/events/${EVENT.id}`);
  });

  it("参加表のリンクを写せて、写せたら見た目が変わる", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    fetchMock.mockResolvedValue(Response.json(EVENT));
    open(`/events/${EVENT.id}`);

    const link = `${window.location.origin}/events/${EVENT.id}`;
    expect((await screen.findByLabelText<HTMLInputElement>("参加表のリンク")).value).toBe(link);
    fireEvent.click(screen.getByRole("button", { name: "リンクをコピー" }));
    expect(await screen.findByRole("button", { name: "コピーしました" })).toBeDefined();
    expect(writeText).toHaveBeenCalledWith(link);
    vi.unstubAllGlobals();
  });

  it("無い募集は「見つかりません」", async () => {
    fetchMock.mockResolvedValue(problem(404));
    open("/events/no-such-event");
    expect((await screen.findByRole("heading", { level: 1 })).textContent).toBe("見つかりません");
  });
});
