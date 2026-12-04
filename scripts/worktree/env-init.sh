#!/usr/bin/env bash
#
# worktree の .env を用意する。**書くだけで、値を出力しない。**
#
# なぜスクリプトが要るか:
#   .env はエージェントから読めず書けないようにしてある（.claude/settings.json の deny とフック）。
#   しかし無いと事故る: 画面と API が本体と同じポートを取り合い、API が本体の database へ繋ぎに行く。
#   この1本だけを .env の通り道にする。
#
# 何を書くか:
#   本体の .env を写し（無ければ .env.example）、画面と API の待受ポート（WEB_PORT・SERVER_PORT）は空いているもの、
#   DB の接続先（SPRING_DATASOURCE_URL）はこの worktree 専用の database に差し替える。
#   **本体の接続先の行は写さない**（写すと、ブランチで足したマイグレーションが本体の database に流れる）。
#   DB のユーザーとパスワード・ホスト側のポート（DB_PORT）は、コンテナが1つなのでそのまま写す。
#
# 安全設計:
#   1. 値を出力しない。出すのはキー名・ポート番号・database 名だけ
#   2. 既存の .env を上書きしない。足りないキーを末尾に追記するだけ（読めない＝退避も差分確認もできないファイル）
#   3. ポートを他の worktree と重ねない。範囲が埋まっていたら何もせず異常終了する（既定値へ落とさない）
set -uo pipefail

ROOT=""
DRY=false
while [ $# -gt 0 ]; do
  case "$1" in
    --dry-run) DRY=true ;;
    --root)
      ROOT="${2:-}"
      shift
      ;;
    *)
      echo "env:init: 知らない引数 '$1'（使えるのは --dry-run / --root <dir>）" >&2
      exit 2
      ;;
  esac
  shift
done

HERE="$(cd "$(dirname "$0")" && pwd)"
[ -n "$ROOT" ] || ROOT="$PWD"
cd "$ROOT" || exit 2
# git worktree list は実パスで返すので揃える（macOS の /tmp → /private/tmp）。
ROOT=$(pwd -P)

# shellcheck source=lib.sh
. "$HERE/lib.sh"

# 写さない行（この worktree の値に差し替える）。
OWN_LINES='^[[:space:]]*(WEB_PORT|SERVER_PORT|SPRING_DATASOURCE_URL)='
REQUIRED="WEB_PORT SERVER_PORT SPRING_DATASOURCE_URL"

wt_is_linked "$ROOT" || {
  echo "env:init: ${ROOT} は本体のクローン。本体の .env は README の手順（cp .env.example .env）で用意する。" >&2
  exit 1
}

# 他の worktree が .env で持っているポート（自分は除く）。
claimed_ports() {
  local path
  git -C "$ROOT" worktree list --porcelain 2>/dev/null | sed -n 's/^worktree //p' | while IFS= read -r path; do
    [ "$path" = "$ROOT" ] && continue
    [ -f "$path/.env" ] || continue
    wt_env_value "$path/.env" WEB_PORT
    wt_env_value "$path/.env" SERVER_PORT
  done
}

listening() {
  lsof -nP -iTCP:"$1" -sTCP:LISTEN -t >/dev/null 2>&1
}

# 画面と API のポートを1組で選ぶ（`画面 API`）。
pick_ports() {
  local claimed slot web api
  claimed=" $(claimed_ports | tr '\n' ' ') "
  slot=$WT_SLOT_FIRST
  while [ "$slot" -le "$WT_SLOT_LAST" ]; do
    read -r web api <<<"$(wt_slot_ports "$slot")"
    case "$claimed" in
      *" $web "* | *" $api "*) ;;
      *)
        if ! listening "$web" && ! listening "$api"; then
          printf '%s %s' "$web" "$api"
          return 0
        fi
        ;;
    esac
    slot=$((slot + 1))
  done
  return 1
}

main_root=$(wt_main_root "$ROOT")
source_file="$main_root/.env"
[ -f "$source_file" ] || source_file="$ROOT/.env.example"

db_name=$(wt_db_name "$(basename "$ROOT")")
db_port=$(wt_env_value "$source_file" DB_PORT)
url=$(wt_jdbc_url "$db_name" "${db_port:-$WT_DB_HOST_PORT}")

existing_web=$(wt_env_value .env WEB_PORT)
existing_api=$(wt_env_value .env SERVER_PORT)
if [ -n "$existing_web" ] && [ -n "$existing_api" ]; then
  web=$existing_web
  api=$existing_api
else
  ports=$(pick_ports) || {
    first=$(wt_slot_ports "$WT_SLOT_FIRST")
    last=$(wt_slot_ports "$WT_SLOT_LAST")
    echo "env:init: 空いているポートの組が（${first}）〜（${last}）に無い。使い終わった worktree を \`pnpm wt:rm\` で片づけてほしい。" >&2
    exit 1
  }
  read -r web api <<<"$ports"
fi
where="画面 ${web}・API ${api}・database ${db_name}"

value_of() {
  case "$1" in
    WEB_PORT) printf '%s' "$web" ;;
    SERVER_PORT) printf '%s' "$api" ;;
    SPRING_DATASOURCE_URL) printf '%s' "$url" ;;
  esac
}

# 既に .env がある … 既存行には触らない。足りないキーだけ末尾へ足す。
if [ -f .env ]; then
  missing=""
  for key in $REQUIRED; do
    grep -q "^[[:space:]]*${key}=" .env || missing="${missing}${key} "
  done
  [ -n "$missing" ] || {
    echo "env:init: .env は揃っている（${where}）。何もしない。"
    exit 0
  }
  if [ "$DRY" = true ]; then
    echo "env:init: [dry-run] .env の末尾へ追記する: ${missing}（${where}）"
    exit 0
  fi
  {
    echo ""
    echo "# env-init が追記"
    for key in $missing; do echo "${key}=$(value_of "$key")"; done
  } >>.env || exit 1
  echo "env:init: .env へ ${missing}を追記した（${where}）。既存の行は触っていない。"
  exit 0
fi

[ -f "$source_file" ] || {
  echo "env:init: 写す元（本体の .env か .env.example）が無い。" >&2
  exit 1
}

if [ "$DRY" = true ]; then
  echo "env:init: [dry-run] ${source_file##*/} から .env を作る（${where}）。"
  exit 0
fi

tmp=".env.env-init.$$"
{
  awk -v re="$OWN_LINES" '$0 ~ re { next } { print }' "$source_file"
  echo ""
  echo "# env-init が書いた（この worktree の待受ポートと database）"
  for key in $REQUIRED; do echo "${key}=$(value_of "$key")"; done
} >"$tmp" || {
  rm -f "$tmp"
  exit 1
}
mv "$tmp" .env || {
  rm -f "$tmp"
  exit 1
}
echo "env:init: .env を作った（${where}）。"
