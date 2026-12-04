---
paths:
  - "backend/**"
---

# API（Java・Spring Boot・SQL）

- Gradle はリポジトリの頂点から `pnpm be <タスク>` で呼ぶ（例: `pnpm be check`）。直したら `pnpm be spotlessApply` で整形する。
- 警告を残さない（`-Werror`）。Error Prone と NullAway（JSpecify）が通らない書き方を、抑止の注釈で黙らせない。null を返しうる所は `@Nullable` を付ける。
- DB は `JdbcClient` と素の SQL で読み書きする（JPA を使わない）。表の変更は `src/main/resources/db/migration/V<番号>__<内容>.sql` を足す。適用済みのマイグレーションは書き換えない。
- 定員・順番・二重送信の正しさは、アプリの中の判定ではなく SQL と DB 制約（一意索引・条件付き更新）で守る。同時に送ったときのテストを書く。
- 接続先と待受ポートは環境変数（`SPRING_DATASOURCE_URL`・`SERVER_PORT`）で渡す。`application.yaml` に既定の接続先を書かない。
- 時刻は DB に `timestamptz`（UTC）で持ち、画面に出すときに日本時間へ直す。
