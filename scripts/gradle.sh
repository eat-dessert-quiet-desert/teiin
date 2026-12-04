#!/usr/bin/env bash
#
# API（backend/）の Gradle を、リポジトリの頂点から呼ぶ入口。`pnpm be <タスク…>`（例: `pnpm be check`・`pnpm be spotlessApply`）。
#
# Java の版はリポジトリが決める（backend/build.gradle.kts の toolchain。手元に無ければ Gradle が取ってくる）。
# ここで探すのは Gradle 自身を起こす Java（17 以上なら何でもよい）だけ。
set -euo pipefail
cd "$(dirname "$0")/../backend"

# 有るだけでなく起動できるかで見る。macOS の /usr/bin/java は JDK が無くても有り、起こすと失敗する。
runs() { [ -x "$1" ] && "$1" -version >/dev/null 2>&1; }

if [ -z "${JAVA_HOME:-}" ] && ! runs "$(command -v java || true)"; then
  for candidate in \
    "$(/usr/libexec/java_home 2>/dev/null || true)" \
    /opt/homebrew/opt/openjdk@25 /opt/homebrew/opt/openjdk /usr/local/opt/openjdk@25 /usr/local/opt/openjdk; do
    if [ -n "$candidate" ] && runs "$candidate/bin/java"; then
      export JAVA_HOME="$candidate"
      break
    fi
  done
  if [ -z "${JAVA_HOME:-}" ]; then
    echo "Gradle を起こす Java（17 以上）が見つからない。入れ方は README の「開発」。" >&2
    exit 1
  fi
fi

exec ./gradlew "$@"
