/**
 * 全 worktree で共有している DB コンテナ（compose.yaml の db）を、エージェントから止めたり消したりさせない。
 *
 * なぜ要るか: database は worktree ごとに分けているが、コンテナは1つ（docs/worktree.md）。
 * 「使い終わったら片づける」を素直に読むと `docker compose down` になり、別の worktree の dev サーバーまで繋がらなくなる。
 * `-v` が付けば全 worktree の database が消える。worktree の database は `pnpm wt:rm` が名前で1つだけ消す。
 *
 * 止めるもの: compose の down / stop / kill / rm / restart、db コンテナを名指しした docker の stop / kill / rm / restart、
 * ボリュームの削除と prune。compose の up・ps・logs・exec と、Testcontainers が自分で立てて消すコンテナは対象外。
 */
import { verbOf, type SimpleCommand } from "../lib/shell.ts";
import type { Check } from "../lib/types.ts";

const DB_CONTAINER = "teiin-db";
const COMPOSE_STOPPERS = new Set(["down", "stop", "kill", "rm", "restart"]);
const CONTAINER_STOPPERS = new Set(["stop", "kill", "rm", "restart"]);

const REASON =
  "DB コンテナ（teiin-db）は全 worktree で共有している。止めたり消したりすると、別の worktree の dev サーバーまで繋がらなくなる。" +
  "自分の worktree の database は `pnpm wt:rm` が名前で1つだけ消す。コンテナそのものを止める・作り直すなら人に頼む。";

/** `docker` の後ろのサブコマンドと引数（`docker --context x compose …` のような前置きを飛ばす）。 */
function dockerArgs(command: SimpleCommand): string[] | undefined {
  if (verbOf(command) !== "docker") return undefined;
  const args = command.argv.slice(1);
  const first = args.findIndex((a) => !a.startsWith("-"));
  return first < 0 ? [] : args.slice(first);
}

function composeSubcommand(args: readonly string[]): string | undefined {
  // `compose -f x.yaml --profile app down` の前置きを飛ばす（値を取るオプションは値ごと）。
  const rest = args.slice(1);
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i] ?? "";
    if (["-f", "--file", "-p", "--project-name", "--profile", "--env-file", "--project-directory"].includes(a)) {
      i += 1;
      continue;
    }
    if (a.startsWith("-")) continue;
    return a;
  }
  return undefined;
}

export const sharedDbCheck: Check = ({ commands }) => {
  for (const command of commands ?? []) {
    const verb = verbOf(command);
    if (verb === "docker-compose") {
      if (COMPOSE_STOPPERS.has(composeSubcommand(["compose", ...command.argv.slice(1)]) ?? "")) return REASON;
      continue;
    }
    const args = dockerArgs(command);
    if (args === undefined) continue;
    const [sub, ...rest] = args;
    if (sub === "compose" && COMPOSE_STOPPERS.has(composeSubcommand(args) ?? "")) return REASON;
    if (sub === "volume" && ["rm", "prune"].includes(rest[0] ?? "")) return REASON;
    if (sub === "system" && rest[0] === "prune") return REASON;
    const containerSub = sub === "container" ? rest[0] : sub;
    const targets = sub === "container" ? rest.slice(1) : rest;
    if (CONTAINER_STOPPERS.has(containerSub ?? "") && targets.some((t) => t === DB_CONTAINER)) return REASON;
  }
  return undefined;
};
