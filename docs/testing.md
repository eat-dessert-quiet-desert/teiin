# 何をどれで確かめるか

規約は文章ではなく「破ったら落ちる検査」で持ち、その検査を push の前と CI で同じように回す。ここは層の分け方・ゲートの工程・手で流す確認の時機をまとめた1枚。

## テストの層

| 置き場                       | 回し方                                               | 中身                                                                                       |
| ---------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `backend/src/test/`          | `pnpm be test`（`pnpm be check` は整形と静的検査も） | API。JUnit と Testcontainers の PostgreSQL（`postgres:18-alpine`。compose の db と同じ版） |
| `frontend/src/**/*.test.tsx` | `pnpm --filter frontend test`                        | 画面の部品。Vitest・Testing Library・jsdom                                                 |
| `tests/**/*.test.ts`         | `pnpm test`                                          | 道具のロジックと走査テスト（ソースを読んで規約違反を落とすもの）                           |
| `tests/**/*.shell.test.ts`   | `pnpm test:shell`                                    | フック・worktree・ゲートのスクリプトをシェルごと起こすもの                                 |

- 全層 UTC で回す（手元の時刻帯で通ってしまう日時の不具合を拾う）。
- API のテストは手元の db コンテナを使わない。worktree を並べても互いの database に触らず、同時申込のテストを本物の DB で回せる。
- 道具のテストの層は拡張子だけで決める（`vitest.config.ts`）。層の無い拡張子を置くと `tests/test-layers.test.ts` が落ちる。
- 道具の走査テストのファイルの集め方は `tests/lib/sources.ts`、子プロセスの env と打ち切りは `tests/lib/child-env.ts` の1箇所に寄せる。
- 各走査テストには「空振りしていない」it（件数の下限と、陽性・陰性の見本）を置く。報告は `相対パス:行（理由）` の配列で、直し方は失敗の文に書く。

## 品質ゲート（`scripts/gate.sh`）

push の前（`.husky/pre-push`）・手で叩くとき（`pnpm gate`）・CI（`quality-gate`）が同じスクリプトを回す。

| レーン | 工程（直列）                                    | 分けた理由                                                                                     |
| ------ | ----------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| A      | web:typecheck → web:lint → web:test → web:build | 画面                                                                                           |
| B      | api:check                                       | API。Gradle が整形・Error Prone と NullAway つきのコンパイル・テストを1回で回す。Docker が要る |
| C      | typecheck → lint → test → test:shell            | 道具                                                                                           |
| D      | lockfile → format:check                         | 誰とも競合しない                                                                               |

- 最初に Node のメジャー版を `.nvmrc` と比べ、違えば工程を起こす前に落ちる。
- 先に落ちた工程で打ち切らず、落ちた工程のログだけをまとめて出す。
- 手元だけ道具の lint と format:check に `--cache` を付ける。CI は全ファイルを見る。
- 道具のテストのワーカーは手元 4 本・CI は絞らない（手元では API のテストと同時に走るため）。
- commit の前（`.husky/pre-commit`）は lint-staged（prettier）だけ。Java の整形は `pnpm be spotlessApply`。

## 手で流す確認

いまは無い。実サーバーが要る確認（E2E・画面の巡回・同時申込の負荷）を足したら、流す時機（画面や送信を触った回）をここに書く。

## 決めたこと

- **道具の TypeScript は 6.0。** 7.0（Go 実装）には従来の JS API が無く、typescript-eslint と走査テストの土台が動かない。画面は 7.0。
- **lint-staged は `--no-stash` で回す。** 既定では退避を `git stash` に積むが、stash は全 worktree で共有している。
- **テストのメソッド名は日本語。** Error Prone の UnicodeInCode はテストのコンパイルだけで外している。
