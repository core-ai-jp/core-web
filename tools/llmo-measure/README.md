# AIの回答に会社が出る割合を測る

Claude・ChatGPT・Geminiへ同じ質問を送り、自社が出た割合、引用元、費用を記録する。**実行するとAIの利用料がかかる。**

```
npm ci
npm test                                                             # 費用なし
node measure.mjs questions-core.json --out <保存先> --cap 3000        # 予定の表示だけ
node --env-file=$HOME/.config/core-llmo/keys.env measure.mjs questions-core.json --out <保存先> --cap 3000 --go
```

- 鍵は `LLMO_ANTHROPIC_API_KEY` / `LLMO_OPENAI_API_KEY` / `LLMO_GEMINI_API_KEY`。この測定専用の名前で、他製品の鍵は自動では読まない。Gitに入れない。
- 上限：毎回「使った額＋次の1回の見込み最大額」を調べ、上限を超えるなら尋ねない。費用は1ドル165円、Geminiの検索は見えた回数の2倍で多めに数える。1回の回答が見込みを大きく超えると、上限を少し超える可能性は残る。各社の管理画面でも上限を設定する。
- 判定：`confirmed`＝自社ドメインが本文か引用にある。`name_only`＝名前だけ（同名の別会社の可能性があり人が確認）。`none`＝出ていない。
- `named`（社名を入れた質問）は、紹介された割合に混ぜない。
- 開発者向けの窓口で測るため、アプリの画面の回答とは異なることがある。
