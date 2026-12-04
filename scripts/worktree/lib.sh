#!/usr/bin/env bash
#
# タスクごとの git worktree で、**名前から決まるもの**を1箇所で決める共通部分（docs/worktree.md）。
#
# 作る側（create.sh / setup.sh / env-init.sh）と消す側（remove.sh / prune.sh）、dev サーバーの起動と停止
# （scripts/dev.sh / dev-stop.sh）が同じ名前から同じ置き場・ブランチ・database・ポートを導けないと、
# 消し漏れ（database だけ残る）か消しすぎ（他の worktree の database や dev サーバーを落とす）になる。
#
#   wt_main_root [<作業ツリー>]   … 本体のクローン（.git を持つ方）。worktree の中からでも辿れる
#   wt_home [<作業ツリー>]        … worktree の置き場（本体の .claude/worktrees/）
#   wt_find <名前> [<作業ツリー>] … 登録済みの worktree のうち、ディレクトリ名がそれのもののパス
#   wt_is_linked <作業ツリー>     … それが（本体ではなく）追加の worktree なら 0
#   wt_parse_name <名前>          … `種類|番号|slug|ディレクトリ名`（番号の無い名前は種類 wt）
#   wt_db_name <ディレクトリ名>   … その worktree 専用の database 名（wt_<名前>）
#   wt_slot_ports <スロット>      … そのスロットの `画面のポート API のポート`
#   wt_busy_pids <パス> [<除くPID>] … cwd がその中にあるプロセスの PID（1行1つ）
#   wt_owns <作業場所> <cwd>      … その cwd がその作業場所のものなら 0（中にある別の worktree は除く）
#
# 置き場は Claude Code の既定と同じ `<本体>/.claude/worktrees/`。.gitignore に書き、
# tsc・eslint・prettier・vitest には除外を足してある（漏れは tests/quality-gate-ignores.test.ts が落とす）。
# macOS の /bin/bash（3.2）で動くように書く（空配列の展開・連想配列を使わない）。

# DB は compose.yaml の db（コンテナ1つ）。値は手元の開発用コンテナのものだけ。本番の値をここに置かない。
WT_DB_CONTAINER="${WT_DB_CONTAINER:-teiin-db}"
WT_DB_USER="${WT_DB_USER:-teiin}"
WT_DB_HOST_PORT="${WT_DB_HOST_PORT:-5432}"

# 1つの worktree に画面と API の2つのポートを割り当てる。スロット n → 画面 5200+n・API 8100+n。
# 本体の既定（画面 5173・API 8080）とは重ならない。
WT_SLOT_FIRST="${WT_SLOT_FIRST:-1}"
WT_SLOT_LAST="${WT_SLOT_LAST:-99}"
WT_WEB_PORT_BASE="${WT_WEB_PORT_BASE:-5200}"
WT_API_PORT_BASE="${WT_API_PORT_BASE:-8100}"

# ブランチの種類（CLAUDE.md「ブランチと PR」・CI の作業ブランチ名の検査と同じ）。
WT_KINDS="feat fix chore docs refactor test"

wt_main_root() {
  local dir="${1:-$PWD}" common
  common=$(git -C "$dir" rev-parse --path-format=absolute --git-common-dir 2>/dev/null) || return 1
  dirname "$common"
}

wt_home() {
  local main
  main=$(wt_main_root "${1:-$PWD}") || return 1
  printf '%s' "${WT_HOME:-$main/.claude/worktrees}"
}

# 置き場ではなく登録（git worktree list）から探す。置き場を変えた後も、前の置き場のものを名前で片づけられる。
wt_find() {
  local name="$1" main
  main=$(wt_main_root "${2:-$PWD}") || return 1
  git -C "$main" worktree list --porcelain | sed -n 's/^worktree //p' |
    awk -v n="/$name" -v m="$main" '$0 != m && substr($0, length($0) - length(n) + 1) == n { print; exit }'
}

wt_is_linked() {
  local dir="${1:-$PWD}" gitdir common
  gitdir=$(git -C "$dir" rev-parse --path-format=absolute --git-dir 2>/dev/null) || return 1
  common=$(git -C "$dir" rev-parse --path-format=absolute --git-common-dir 2>/dev/null) || return 1
  [ "$gitdir" != "$common" ]
}

# 名前の形（EnterWorktree の name / `pnpm wt:new` の引数）:
#   12-slug / feat-12-slug / feat/12-slug → feat/12-slug（種類を書かなければ feat）
#   fix-12-slug / chore/12-slug など      → <種類>/12-slug（種類は WT_KINDS）
#   12                                    → 既存のブランチ（<種類>/12-*）を探す（slug は空）
#   それ以外（サブエージェントの自動名など） → 種類 wt・番号なし（ブランチは wt/<名前>）
# ディレクトリ名は種類を含めない `<番号>-<slug>`（同じ issue を種類違いで2つ作らないため）。
wt_parse_name() {
  # 呼び出し側の IFS に左右されない（`IFS='|' read … <<<"$(wt_parse_name …)"` では IFS がここまで効き、
  # `$WT_KINDS` が空白で分かれなくなって、種類付きの名前がすべて wt/ に落ちた）。
  local IFS=$' \t\n' raw="$1" kind="feat" rest k number slug dir
  raw=${raw#/}
  rest=$raw
  for k in $WT_KINDS; do
    case "$raw" in "$k"/* | "$k"-*)
      kind=$k
      rest=${raw#"$k"?}
      break
      ;;
    esac
  done
  number=${rest%%-*}
  case "$number" in
    '' | *[!0-9]*)
      dir=$(printf '%s' "$raw" | tr -c 'A-Za-z0-9._-' '-')
      printf 'wt|||%s\n' "$dir"
      return 0
      ;;
  esac
  slug=""
  [ "$rest" != "$number" ] && slug=${rest#*-}
  slug=$(printf '%s' "$slug" | tr 'A-Z' 'a-z' | tr -c 'a-z0-9-' '-')
  dir="$number${slug:+-$slug}"
  printf '%s|%s|%s|%s\n' "$kind" "$number" "$slug" "$dir"
}

# postgres の識別子は63バイトまで。英小文字・数字・_ だけにする（引用符なしで書けるように）。
wt_db_name() {
  local name
  name=$(printf '%s' "$1" | tr 'A-Z' 'a-z' | tr -c 'a-z0-9' '_')
  name="wt_${name}"
  printf '%s' "${name:0:63}"
}

wt_slot_ports() {
  printf '%s %s' "$((WT_WEB_PORT_BASE + $1))" "$((WT_API_PORT_BASE + $1))"
}

wt_jdbc_url() {
  printf 'jdbc:postgresql://localhost:%s/%s' "${2:-$WT_DB_HOST_PORT}" "$1"
}

# SQL を1本流す（コンテナの中の psql。手元に psql は要らない）。
# **`-i` を付けない。** 付けると呼び出し元の標準入力を読み尽くし、`while read` の中から呼ぶとループが1周で終わる。
wt_psql() {
  docker exec "$WT_DB_CONTAINER" psql -v ON_ERROR_STOP=1 -X -q -t -A -U "$WT_DB_USER" -d postgres -c "$1"
}

wt_db_exists() {
  [ "$(wt_psql "SELECT 1 FROM pg_database WHERE datname = '$1'")" = "1" ]
}

wt_db_ready() {
  docker exec "$WT_DB_CONTAINER" pg_isready -q -U "$WT_DB_USER" >/dev/null 2>&1
}

# cwd がその worktree の中にあるプロセス（テストの実行中・push の品質ゲート・dev サーバー・開いたままの
# セッションやターミナル）。消す側が同じ判定で「使われている」を見る。
wt_busy_pids() {
  local path="$1" me="${2:-$$}"
  lsof -nP -d cwd -Fpn 2>/dev/null | awk -v p="$path" -v me="$me" '
    /^p/ { pid = substr($0, 2) }
    /^n/ { n = substr($0, 2); if ((n == p || index(n, p "/") == 1) && pid != me) print pid }' | sort -u
}

# cwd がその作業場所のものか（dev サーバーの停止が kill してよい相手か）。
# 置き場が作業場所の中にある＝本体から見たときだけ、その中を他人として除く。
# worktree から見ると自分自身が置き場の中にあるので、置き場の中かどうかだけで判定すると自分まで他人になる。
wt_owns() {
  local root="$1" cwd="$2" home
  case "$cwd" in "$root" | "$root"/*) ;; *) return 1 ;; esac
  home=$(wt_home "$root" 2>/dev/null) || home=""
  case "$home" in
    "$root"/*) case "$cwd" in "$home" | "$home"/*) return 1 ;; esac ;;
  esac
  return 0
}

# .env から1つのキーの値を読む（数字やホスト名など、秘密でないキーだけに使う。値を出力しない呼び出し側の責任）。
wt_env_value() {
  [ -f "$1" ] || return 0
  sed -n "s/^[[:space:]]*$2=\\(.*\\)\$/\\1/p" "$1" | tail -1
}
