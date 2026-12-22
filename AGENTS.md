# AGENTS.md

紫外線よみ：UVインデックス（紫外線の強さの数）を見て、その段階（弱い・中程度・強い・非常に強い・極端に強い）を当てる1日5問の学習ゲーム。正解したら「その日の対策の目安は？」も選ぶ。紫外線のしくみ（時間・季節・地面の反射・雲・日陰・標高・日焼け止め）の問題も出る。`index.html` と `data.js`（問題の種類）を GitHub Pages で公開する。

## 準備（最初に一度）

```bash
bash scripts/setup.sh   # Node.js（版は .nvmrc）を確かめ、検査の依存とブラウザを入れる。何度実行してもよい
```

Claude Code のクラウドセッションでは `.claude/settings.json` のフックが自動で実行する。

## push する前の確認

```bash
node qa/run.mjs   # 問題（30種類×3000問：選び肢・答えは1つ・答えと2段目がマニュアルの表どおり・出典）・今日の5問と上級（3年分）・とことん・通しで遊ぶ・続きから・2段目・復習・幅320px・PWA・引き継ぎ・見やすさ（CI の QA と同じ）
```

## このリポジトリの決まり

- 中身は環境省「紫外線環境保健マニュアル2020」（<https://www.env.go.jp/content/900410650.pdf>）に書いてあることだけ。段階の区分は WHO「Global solar UV index: a practical guide」（2002）による（2026-11-17 に読んだ。要点は共有フォルダ games/shigaisen-research.md）。種類を足すときもマニュアルを読み、`qa/run.mjs` の表（`stage`・`grpOf`・`FACT`）にも足す。マニュアルが改訂されたら読み直す。
- 扱うのは、UVインデックスの段階と対策の目安、紫外線の強さが変わるわけだけ。暑さ指数・熱中症（暑さ指数よみ atsusa-shisu）・天気図（tenkizu-yomi）と重ねない。病気の治し方を書かない。
- 医療の助言にしない：遊び方と「このゲームについて」と README に、医療の助言・公式の情報の代わりではないこと、その日の紫外線は気象庁で確かめることを置く（QA が見る）。
- 問題は2つの形。UVインデックスの問題（`u<数>`）は、やさしいが選び肢3つ（答えから2つ以上はなれた段階）、ふつうが4つ、むずかしいが4つ（となりの段階を必ず入れる）。2段目は「その日の対策の目安は？」（3つ）で、段階で決まる（`GRP_OF`。1〜2 安心・3〜7 日陰・8以上 控える）。しくみの問題は答え1つとまちがい2〜3つで、2段目は無い。2回目のヒントはまちがいを消して2つにしぼり、要点（`key`）も見せる。
- 今日の5問（やさしい2・ふつう2・むずかしい1、種類は重ねない）・上級（むずかしい3、今日のむずかしいと別）は日本時間の日付の種で決まり、だれでも同じ。`Math.random()` は練習・とことんの種だけ。乱数は `sort` の比較の中で引かない。`KINDS`・言い回し・まちがいの選び肢は、足すだけでも過去の日の問題が変わる。公開後は変えず、変えるときは QA の `PINS`（3日分の5問と上級）を作り直して理由を PR に書く。`data.js` を変える PR は自動ではマージされない（`hold_paths`）。
- 上級の種類は 2026-12-24 以降、前の日と重ならないよう回して選ぶ（共通部品 `hardPick`＝shared-workflows `template/parts/data/hardPick.js` の写しで、ここでは直さない。足りない種類は「ふつう」から足す）。過去の日の問題は変えない。QA が 2026-12-25 以降の上級が前の日と重ならないことを見る（incidents/2026-12-22-hard-kinds-repeat.md）。
- ★はまちがい＋ヒントの数（0で★3・1で★2・2以上で★1）。上級はヒントなし。時間制限なし。
- 好きなだけ遊べる：チケット・ライフ・回数制限・🔒で開くモードを入れない（shared-workflows `routines/game-dev.md` F1〜F7。QA が見る）。とことん（`runs.e`）はまちがえても続き、「ここで降りる」で終わる。
- 1問を深くする：`depth.js` と `qa/depth-check.mjs` は shared-workflows `template/` の写しで、ここでは直さない。自信あり・2段目「その日の対策の目安は？」・復習（1→3→7日後）。記録 `uvy-v1`・文字 `uvy-fs`・復習 `uvy-depth`。
- 共有は遊ぶ人が押したときに開くリンクだけ。シェアの文に問題・答えを出さない。感想は Issue フォーム（`.github/ISSUE_TEMPLATE/feedback.yml`）を開くだけ。応援は Ko-fi へのただのリンクだけ。
- 外へ通信しない（CSP の `connect-src 'self'` を広げない）。見やすさ（`<!-- a11y:begin -->`〜`end`・`qa/a11y.mjs`）と引き継ぎ（`transfer.js`・`qa/transfer-check.mjs`）は shared-workflows `template/` の写しで、ここでは直さない。
- 画面の土台は震度よみ（shindo-yomi）から写した。写し元の言葉が残っていないかを QA が見る。保存の読み直しは共通部品 GameStore（`<!-- store:begin -->`〜`end`。shared-workflows `template/store/store.js` の写しで、ここでは直さない）。
- PWA：画面のファイルを足したら `sw.js` の `SHELL` にも足し、中身を大きく変えたら `CACHE` の版を上げる。アイコンは `node tools/make-icons.cjs`、`og.png` は `node tools/make-og.cjs`。
- 公開リポジトリなので、個人情報・鍵を入れない。

## 公開

- GitHub Pages は `main` のルート（`/`）を公開する。PR の QA と Secret scan が ✅ になると `automerge.yml` が自動でマージする。止めたいときは下書きにするか、ラベル「自動マージしない」を付ける。
- `sw.js`・`manifest.webmanifest`・`data.js` を変える PR は自動ではマージされない（`hold_paths`）。CodeRabbit のレビューを読み、手でマージする直前に今の head へのレビューを読み直す。CodeRabbit は PR に `@coderabbitai review` とコメントして頼む。

## 共通のきまり

- PR の作り方・マージの仕方は satou-aaaaa/shared-workflows の `routines/pr.md`、全体のきまりは `routines/common.md` に従う。
- CI の部品は shared-workflows の共通部品を呼ぶ。リポジトリ側の .github/workflows には呼び出しと設定値だけを書く。
- Claude 以外の AI・人が作業するときは、shared-workflows の `routines/tool-map.md` と `routines/without-claude.md` を読む。
