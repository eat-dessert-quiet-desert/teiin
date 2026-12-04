---
name: start
description: issue に着手するときの台本。「#<番号> に着手して」「この issue をやって」と頼まれたら最初に使う。重複の検索から、worktree を作って入るところまで
argument-hint: <issue 番号>
---

**決定はこの台本が持たない。** 決定は `CLAUDE.md` の「進め方」「ブランチと PR」にあり、ここはコマンドの叩き方と止まる場所だけ。
PR を出すところからは skill `pr`。

**番号**: `$ARGUMENTS`。空なら依頼の文面から取り、それでも無ければ聞く（推測で進めない）。以下 `<番号>` はこれを指す。

## 1. issue を読む

```bash
gh issue view <番号> --json title,body,state,labels,comments
```

閉じている issue なら、着手してよいか聞いて止まる。

## 2. 同じ症状の issue と PR を探す

issue の症状を表す語を2〜3個選び、それぞれで引く。

```bash
gh issue list --search "<語>" --state all --limit 20
gh pr list --search "<語>" --state all --limit 20
```

同じことを直している issue や PR が見つかったら、番号を添えて止まる（並行作業で二重に直さないため）。

## 3. worktree を作って入る

本体のクローンではブランチを切り替えない（フックが止める）。タスクごとに worktree を作る。入口は `scripts/worktree/create.sh` の1本で、
ブランチ・`.env`（空いている画面と API のポート）・database・依存・git のフックまで揃える。

- 名前は `<番号>-<英小文字の短い名前>`（ブランチは `feat/<番号>-<名前>`）。種類を変えるなら `<種類>-<番号>-<名前>`（例: `fix-12-typo`）。種類は `feat`・`fix`・`chore`・`docs`・`refactor`・`test` から、コミットの中身と矛盾しないもの。
- Claude Code: `EnterWorktree` に **`name`** を渡して作って入る。`pnpm wt:new` で作ってから `path` で入らない。
- Codex など: `pnpm wt:new <名前>` で作り、標準出力に出た絶対パスを以降の作業ディレクトリにする。`git worktree add` を直に叩かない。
- 同じ issue の worktree が既にあると止まる。そのときは人に聞く（引き継ぎか取り違えかは自分で決めない）。
- 「作ったが用意が途中で止まった」なら、原因を直して同じ名前でもう一度入る（`pnpm wt:setup <パス>` でもよい）。

以降のコマンドは、すべてこの worktree の中で流す。dev サーバーは `pnpm dev`、止めるのは `pnpm dev:stop`。

## 4. 書き始める前に

- 不具合の修正なら、**直す前に**症状を再現するテストを書いて落ちることを確かめる（直した1行の写しにしかならないなら書かず、理由を PR 本文に書く）。
- 触るディレクトリの規約は `.claude/rules/` がファイルを開いた時点で載るので、先回りして読まない。理由や手順が要れば `docs/README.md` の索引から1文書だけ開く。
