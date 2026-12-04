# 構成と選んだ理由

決定は `CLAUDE.md` と `.claude/rules/`。ここは何をどう組んだかと、その理由。

## 全体

```text
スマホのブラウザ ──> 画面（React・Vite） ──/api──> API（Spring Boot） ──> PostgreSQL
                     dev: Vite の dev サーバー           dev: Gradle の bootRun      dev・一式: compose の db
                     一式: nginx が配って /api を渡す    一式: コンテナ
```

画面と API は同じオリジン（`/api`）でつなぐ。CORS を開けず、Cookie やリンクの扱いを1つのオリジンで考えられる。

| 置き場                          | 中身                                                                 |
| ------------------------------- | -------------------------------------------------------------------- |
| `backend/`                      | API。Gradle のプロジェクト（`pnpm be <タスク>` で呼ぶ）              |
| `frontend/`                     | 画面。pnpm の workspace の1つ                                        |
| `compose.yaml`                  | 手元の PostgreSQL（`pnpm db:up`）と、一式を起こす `app` プロファイル |
| `scripts/`                      | dev サーバー・worktree・品質ゲート                                   |
| `.claude/`・`.codex/`・`tests/` | エージェントの指示と歯止め、それを固定するテスト                     |

## API

| 項目             | 選んだもの                         | 理由                                                                                                                                                                                                      |
| ---------------- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 言語             | Java 25（LTS）                     | 長く使える最新の LTS。record・sealed・パターンマッチ・仮想スレッドが標準で使える                                                                                                                          |
| フレームワーク   | Spring Boot 4.2（Spring MVC）      | 公開時点の最新。仮想スレッドを有効にし、同期の書き方のまま待ちの多い処理をさばく。WebFlux は使わない（同時申込の正しさは DB で守るので、非同期にする利点が薄い）                                          |
| ビルド           | Gradle 9（Kotlin DSL）＋ toolchain | Java の版を `build.gradle.kts` で決め、手元に無ければ Gradle が取ってくる（マシンの Java の版で結果が変わらない）。ビルドのキャッシュと configuration cache で、worktree を並べたときの再ビルドを軽くする |
| DB アクセス      | `JdbcClient` ＋素の SQL            | 中心になる「申込順を一意に記録し、先頭 N 人を参加確定とみなす」は、ウィンドウ関数・一意索引・条件付き更新で書くのが素直。JPA は SQL を隠し、同時更新の正しさをコードから読み取りにくくする                |
| マイグレーション | Flyway                             | SQL のファイルをそのまま積む。API の起動時に流れるので、worktree ごとの database も起動するだけで揃う                                                                                                     |
| DB               | PostgreSQL 19                      | 一意索引・部分索引・`timestamptz`・ウィンドウ関数がそろう。テスト（Testcontainers）と手元（compose）で同じ版を使う                                                                                        |
| API の契約       | springdoc-openapi                  | コードから OpenAPI を出す（`/api/openapi.json`）。画面の型をここから作る（最初の機能の issue で入れる）                                                                                                   |
| null の扱い      | JSpecify ＋ NullAway               | Spring Framework 7 も同じ注釈で書かれている。null になりうる所を型で分け、コンパイルで落とす                                                                                                              |
| 静的検査         | Error Prone・`-Werror`             | よくある間違いをコンパイルの時点で止める。警告を残さない                                                                                                                                                  |
| 整形             | Spotless（palantir-java-format）   | 4 スペース・120 桁。手で揃えない                                                                                                                                                                          |
| テスト           | JUnit・Testcontainers              | テストのたびにまっさらな PostgreSQL を立てる。worktree を並べても互いの database に触らない。同時申込のテストを本物の DB で回せる                                                                         |

入れていないもの:

| 入れていないもの          | 理由                                                             | 入れる時機                                                      |
| ------------------------- | ---------------------------------------------------------------- | --------------------------------------------------------------- |
| Kotlin                    | 言語を混ぜると、どちらで書くかを毎回決めることになる             | 入れない                                                        |
| Spring Security           | ログインが無い。幹事用リンクと取り消しリンクの照合はアプリで行う | ログインを足すとき                                              |
| Spring Modulith・ArchUnit | 機能が1つのうちは境界を引く相手が無い                            | 機能が2つ以上になり、パッケージをまたぐ参照を止めたくなったとき |

## 画面

| 項目   | 選んだもの                         | 理由                                                                                                            |
| ------ | ---------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 土台   | React 19 ＋ Vite 8（公式の雛形）   | 画面は SPA で足りる（検索エンジンに載せる必要が無い）。Next.js は API を Spring Boot が持つ構成では役割が重なる |
| 型     | TypeScript 7（`tsc -b`）           | 公式の雛形どおり。Go 実装で型検査が速い                                                                         |
| lint   | oxlint                             | 公式の雛形どおり。速く、React Hooks の規則も持つ                                                                |
| 見た目 | Tailwind CSS 4                     | クラスで書き、独自の CSS を増やさない                                                                           |
| テスト | Vitest ＋ Testing Library（jsdom） | Vite と設定を共有できる                                                                                         |

画面から API を呼ぶ型（openapi-typescript）・画面の遷移・E2E（Playwright）は、最初の機能の issue で入れる。

## 手元の環境

- Node 24（`package.json` の `devEngines.runtime`。`pnpm install` が入れる）と pnpm（`packageManager`）。版はリポジトリが決める。
- Java は Gradle を起こすための 17 以上が1つあればよい。API を組む Java 25 は toolchain が取ってくる。
- Docker（compose の PostgreSQL と、API のテストの Testcontainers）。
- 手元の DB の volume は PostgreSQL のメジャー版ごとに分ける（`db-data-19`）。postgres のイメージは古い版のデータが残る volume では起動しないため。版を上げると空の DB で作り直し、古い volume（例: `teiin_db-data`）は人が `docker volume rm` で消す。
- 公開はしない。手元の Docker で一式を起こして試す（`docker compose --profile app up --build`）。

## 道具が2種類ある理由

リポジトリの道具（フック・スクリプト・走査テスト）は TypeScript 6.0 と ESLint、画面は TypeScript 7 と oxlint で見る。
道具の走査テストは TypeScript の JS API（構文木）を使うが、7.0 には従来の JS API が無い。画面は公式の雛形に合わせて速い方を使う。
