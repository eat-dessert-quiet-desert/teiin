---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "backend/src/test/**"
  - "tests/lib/**"
  - "vitest.config.ts"
  - "scripts/gate.sh"
  - "scripts/lib/**"
  - ".husky/**"
---

# テストと品質ゲート

- 置き場で層を分ける: API は `backend/src/test`（JUnit・Testcontainers）、画面は `frontend/src`（Vitest・Testing Library）、道具は `tests/`（`*.test.ts`＝node・`*.shell.test.ts`＝シェルを起こすもの）。
- API のテストは手元の db コンテナを使わない。`TestcontainersConfiguration` で毎回まっさらな PostgreSQL を立てる。テストのメソッド名は日本語で「何を確かめるか」を書く。
- 道具のテストでファイルを集めるなら `tests/lib/sources.ts`、子プロセスは `childEnv()` と `timeout` を付ける。自前で `readdirSync` しない。
- 走査テストには「空振りしていない」it（件数の下限と、陽性・陰性の見本）を置く。報告は `相対パス:行（理由）` の配列を `[]` と比べる。
- ゲートの工程を足すときは `scripts/gate.sh` と `tests/gate.test.ts` の `STEPS` を一緒に直す。CI のジョブは増やさない。
- 理由と層の表は `docs/testing.md`。
