<h1 align="center">Open Taste for Agents</h1>

<p align="center">
  <b>AI 缺失的最後一塊拼圖：人類品味。</b><br>
  讓 AI Agent 學會判斷什麼該保留、修改或刪除，並說清楚理由。<br>
  用 Markdown 寫成的 skill，可評析遊戲、視覺設計和文字。本身不需要另外的服務或 API key。
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="license MIT"></a>
  <img src="https://img.shields.io/badge/status-research%20preview-lightgrey" alt="status research preview">
  <img src="https://img.shields.io/badge/Claude%20Code-skill-D97757" alt="Claude Code skill">
  <a href="tests"><img src="https://img.shields.io/badge/tests-8%20passing-brightgreen" alt="tests 8 passing"></a>
  <a href="README.md"><img src="https://img.shields.io/badge/lang-English-green" alt="English"></a>
</p>

<p align="center">
  <img src="docs/hero-before-after.png" width="900" alt="同一張名片的三個版本。修改前：每行文字一樣重。修改後：姓名變得醒目，13 項既有優點全部保留。被擋下的版本：霓虹風格、姓名更大，但破壞了 13 項中的 10 項。">
</p>

<p align="center"><sub>圖片是<a href="experiments/OT-REG-001/2026-12-25/REPORT.md">其中一項實驗</a>的真實截圖。優點是否保留由程式自動檢查，這些版本還沒有經過真人評分。</sub></p>

<p align="center"><a href="#開始試用">開始試用</a> · <a href="#目前的實驗結果">實驗結果</a> · <a href="#參與貢獻">提供案例</a></p>

Agent 能做出一張功能正常的名片，卻可能讓每行文字看起來一樣重要。請它改好看一點，它可能把姓名放大，卻弄丟你原本喜歡的地方。

Open Taste 給 Agent 一套評析流程：先了解對象，查看實際成果，只做小幅修改，並守住原本的優點。「不建議修改」也是合理的答案。

> **研究預覽版。** 評析流程現在就能使用，但我們還沒有證明大家更喜歡改出來的結果。目前收集到的真人評審是 **0 筆**。

## 開始試用

你需要 Git，以及 Claude Code 這類 Agent。

```sh
git clone https://github.com/jaylooloomi/open-taste-for-agents
cd open-taste-for-agents
claude
```

接著貼上：

```text
用 open-taste skill 評析 experiments/OT-REG-001/2026-12-25/baseline/card.html。
告訴我該保留、修改和刪除什麼，以及理由。不要修改任何檔案。
```

我們用英文版提示詞實測時，Claude Code 發現姓名、職稱和細節全是 16px，建議放大姓名，也列出值得保留的配色和間距。它還主動說明目前沒有真人評審案例。每次的回答用字會有些不同。

想用在自己的專案，請照[手動設定說明](docs/agent-integration.md)操作。目前沒有一鍵安裝。

## 適合用在哪裡

| 領域 | Agent 會思考的問題 |
| --- | --- |
| **遊戲** | 玩家的選擇有意義嗎？哪些時間只是在等待？ |
| **視覺設計** | 大家應該先看到什麼？哪些細節值得留下？ |
| **文字** | 語氣適合讀者嗎？哪些話可以不說？ |

一般寫程式不需要用它。你的指示、無障礙、安全和正確性，永遠優先於品味。

## 運作方式

1. **先了解情境。** 給誰用、希望帶來什麼感受、哪些地方不能動？
2. **查看實際成果。** 分清楚哪些是親眼所見，哪些只是推測。
3. **選擇相關方法。** 目前有 [12 種候選方法](knowledge/README.md)，整理自 [8 個公開來源](knowledge/sources.md)。
4. **提出小幅修改。** 說明該保留、修改和刪除什麼、理由，以及建議在什麼情況下不適用。
5. **請真人判斷。** 修改是否真的更好，由人的回饋決定。

完整流程請看 [TASTE.md](TASTE.md)。

## 目前的實驗結果

以下是 2026-12-25 的小規模自動檢查，不能證明人更喜歡這些結果。

| 實驗 | 結果 |
| --- | --- |
| [同時限、獨立創作對照](experiments/controlled/README.md) | 100 題中工具組勝 43 題、對照組勝 40 題。逐票為 214 比 213，另有 73 票平手。每組僅一位作者，實際用時不同，無法單獨估計工具效果。 |
| [100 組作品對照](experiments/studio/README.md) | 五位 Codex 匿名評審在 100 組中有 87 組以多數票選擇修稿。這項結果反映模型偏好，無法單獨估計工具的效果。 |
| [守住好設計](experiments/OT-REG-001/2026-12-25/REPORT.md) | 修改後的名片保留全部 13 項優點。刻意做壞的版本破壞 10 項，因此被擋下。 |
| [製作小遊戲](experiments/OT-FUN-001/2026-12-25/REPORT.md) | Open Taste 發現自己的初版在捷徑閘門等太久，將等待時間減少 40%。但它比不用任何指引多花 35% 的時間，手機版也留下需要捲動的問題。 |
| [換到新情境](experiments/OT-TRANSFER-001/2026-12-25/REPORT.md) | 第二款遊戲能完整放進手機單一畫面，但製作時間接近無指引版本的兩倍。 |

Studio 可用清單編號（如 `001`）搜尋，或依作者自評變化篩選。未儲存的偏好只保留到重新整理或關閉分頁，按「儲存」可留在此瀏覽器。

在小遊戲實驗裡，一段 39 字的風格說明，做出的手機畫面比 Open Taste 更乾淨。我們還沒有證據能說 Open Taste 勝過一段寫得好的簡短說明，這是下一個要回答的問題。

## 相容性

| Agent | 狀態 |
| --- | --- |
| Antigravity（雲端） | 2026-12-25 實機測試通過 |
| Claude Code | 2026-12-26 以一次設計評析實機測試通過（v2.1.357，Windows） |
| Codex | 已檢查檔案，尚未實機測試 |

選用工具以 Python 執行，不需要安裝其他套件：

```sh
python tools/validate_kit.py
python -m unittest discover -s tests
python tools/retrieve_taste.py --domain visual-design --query "business card"
```

## 接下來的方向

我們想建立 **Taste Pool**：一個開放的真人判斷案例庫，讓 Agent 在需要時查詢。每個案例會記錄大家選了哪一版、為什麼、適合誰，以及誰有不同意見。目前還是空的，我們不會用捏造的投票填滿它。

1. 為現有實驗收集真人盲測結果。
2. 公開一小批遊戲、設計和文字案例。
3. 比較 Agent 有沒有這些案例時的表現差異。

詳情請看[待辦清單](docs/todo.md)和[評估計畫](docs/evaluation.md)。

<details>
<summary><b>想探索的 20 種品味</b></summary>

<br>

先從遊戲、視覺設計和文字開始。其他是未來的方向，不是現有功能。

| 領域 | 好的判斷是什麼 |
| --- | --- |
| 遊戲趣味 | 有意義的選擇、驚喜、精熟與節奏 |
| 視覺美感 | 構圖、字體、層級與個性 |
| 文學品味 | 聲音、節奏、深度與克制 |
| 幽默感 | 時機、反差與受眾 |
| 故事品味 | 角色成長、懸念與情感回報 |
| 音樂品味 | 情緒、氛圍與節奏 |
| 電影品味 | 構圖、剪接與表演 |
| 時尚品味 | 個人風格、場合與材質 |
| 空間品味 | 光影、尺度與生活感 |
| 料理品味 | 味道、口感、香氣與搭配 |
| 情感品味 | 何時安慰、傾聽或保留空間 |
| 社交分寸 | 禮貌、距離與時機 |
| 文化敏感度 | 地方、世代與社群語境 |
| 教學品味 | 何時解釋、提示或讓人自己發現 |
| 服務體驗 | 回應需求，不把人當成流程的一環 |
| 產品品味 | 什麼值得做，什麼應該刪除 |
| 工程品味 | 簡單、好維護，以及變更成本 |
| 品牌品味 | 辨識度、記憶點與信任 |
| 創新品味 | 分辨有用的創新與表面的新奇 |
| 取捨品味 | 平衡速度、品質、成本與風險 |

</details>

## 相關專案

Open Taste 參考了 [human-taste-skill](https://github.com/Alpha-Mintamir/human-taste-skill)、[taste-skills](https://github.com/Dragoon0x/taste-skills)、[RecursiveGameCreator](https://github.com/IMBALDY/RecursiveGameCreator)、[TASTE](https://github.com/purvanshi/taste)（[論文](https://arxiv.org/abs/2605.20731)）、[WritingPreferenceBench](https://github.com/WritingPreferenceBench/Writing-Preference-Bench)、[Taste Calibrator](https://github.com/wangxianda941030/taste-calibrator-skill)、[Argilla](https://github.com/argilla-io/argilla) 和 [21st Taste](https://21st.dev/docs/taste)（[skills](https://github.com/21st-dev/skill)）。

我們採用了什麼、捨棄了什麼，以及各專案的授權，都寫在[來源說明](knowledge/sources.md)。我們尚未重現它們公布的成果。

## 參與貢獻

最有幫助的是真實比較：兩個版本、大家偏好哪一個，以及為什麼。也歡迎不同意見。可以從[案例範本](taste-pool/case-template.md)開始。

請只分享自己擁有或已取得授權的作品，並移除私人和可識別身分的資訊。

## 授權

[MIT](LICENSE)。你可以自由使用、修改本專案的程式碼和原創文件，也能用於商業用途，只要保留版權和授權聲明。連結的專案、資料和媒體各自適用原本的授權。
