#!/usr/bin/env bash
#
# この作業場所の dev サーバー（画面と API）だけを止める。`pnpm dev:stop [--root <作業場所>]`。
#
# 名前一致（`pkill java`・`pkill -f vite`）は使わない。別の worktree や人が画面を確かめている dev サーバーまで落とす。
# 止めるのは「.env の WEB_PORT・SERVER_PORT で listen していて、そのプロセスの cwd がこの作業場所のもの」だけ。
# 本体から見ると worktree の置き場は自分の中にあるので、本体から呼んだときは置き場の中を他人として除く（wt_owns）。
set -uo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
# shellcheck source=worktree/lib.sh
. "$HERE/worktree/lib.sh"

root=""
if [ "${1:-}" = "--root" ]; then root="${2:-}"; fi
[ -n "$root" ] || root=$(git rev-parse --show-toplevel 2>/dev/null) || exit 1
root=$(cd "$root" && pwd -P) || exit 1

stopped=0
for key in WEB_PORT SERVER_PORT; do
  port=$(wt_env_value "$root/.env" "$key")
  [ -n "$port" ] || continue
  for pid in $(lsof -nP -iTCP:"$port" -sTCP:LISTEN -t 2>/dev/null); do
    pcwd=$(lsof -a -p "$pid" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p' | head -1)
    if wt_owns "$root" "$pcwd"; then
      kill "$pid" 2>/dev/null && echo "dev:stop: ${key}=${port} の PID ${pid} を止めた" && stopped=$((stopped + 1))
    else
      echo "dev:stop: ${key}=${port} は別の作業場所（${pcwd:-不明}）のプロセス ${pid} が使っている。止めない" >&2
    fi
  done
done
[ "$stopped" -gt 0 ] || echo "dev:stop: この作業場所（${root}）の dev サーバーは動いていない"
