# LLMO対策の公開物（2026-12-15）

現行リリースの写しに対し、ホスト別の robots / sitemap / llms.txt / pricing.md、404、会社情報、解説ページ3本を組み立てる。

- 組み立て: `python3 build_release.py <写し> <元のリリース>`
- 検査: `node --test router.test.mjs`
- 料金や会社情報を変えたら `content.py` と各サービスページを同時に直す。
- `_redirects` の `/x/* /index.html 200` はCloudflareが無視するため、`router.mjs` で受ける。
- 公開版: core-web `5d780006` / core-corp-edge `a080b00e`。戻し先: `1b9a79b1` / `2bf69540`。

診断ツールは `tools/llmo-check/llmo_check.py`（外部AIの利用料なし）。
