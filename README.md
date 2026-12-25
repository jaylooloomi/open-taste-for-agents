# Open Taste for Agents

> **The missing piece of AI: Human Taste.**
>
> Give AI the ability to create not only what works, but what matters.

[English](#mission) · [繁體中文](#繁體中文)

**Status: vision and research, not an implemented or validated engine.** We welcome discussion before implementation.

## Agent integration (v0 draft)

This repository now includes a **Markdown-first, instructions-only interoperability layer**, not a working taste engine or dataset. Start from [AGENTS.md](AGENTS.md) and [TASTE.md](TASTE.md). The [architecture and compatibility matrix](docs/agent-integration.md) explain how to opt in from Claude Code, Codex and Antigravity. A standard [open-taste skill](.agents/skills/open-taste/SKILL.md) delegates to the same canonical content; the [Claude entry](.claude/skills/open-taste/SKILL.md) is equivalent. [Taste Pool schema](taste-pool/README.md), [case template](taste-pool/case-template.md) and [evaluation protocol](docs/evaluation.md) define how evidence will be collected and tested. No human-rated cases are published yet. The [knowledge layer](knowledge/README.md) now includes 12 source-inspired candidate methods distilled from the eight prior-art groups; they are not validated Taste Pool cases.

Read the existing project rules first; install or invoke the skill only when appropriate. Taste guidance never overrides safety, consent, accessibility, product requirements or explicit user direction.

繁中：從 [共通入口](AGENTS.md) 出發；[TASTE.md](TASTE.md) 是品味判斷核心，[跨平台架構](docs/agent-integration.md) 說明三家 Agent 如何接入，[案例規格](taste-pool/README.md) 與 [驗收流程](docs/evaluation.md) 說明如何證明改進。[知識層](knowledge/README.md) 收錄從八項公開先例萃取的 12 種方法，並區分候選經驗與真人驗證案例。此版只是文件與可讀的工作流程，尚未蒐集真人評價或完成三平台實機測試。

## Mission

AI can produce code, interfaces, stories and games. Functional correctness alone does not tell it whether the result feels alive, makes people want to play again, respects a particular social moment, or deserves to exist in the first place.

**Open Taste for Agents** is an open-source initiative to make contextual human judgment accessible to AI agents. Taste is more than an aesthetic preference: it includes recognizing quality, understanding the intended audience, making trade-offs, and knowing when a principle should be broken. Human taste is our north star, not a claim that AI has no taste or that taste is the only missing capability of AI.

We want agents such as Claude Code and Codex to learn from real human feedback, not imitate a single style or equate model ratings with human experience.

## Twenty domains of human taste

| # | Domain | What good judgment means |
|---:|---|---|
| 1 | Playfulness / 遊戲趣味 | Meaningful choices, surprise, mastery, pacing; want to play again. |
| 2 | Visual design / 視覺美感 | Composition, typography, visual hierarchy, material, character. |
| 3 | Literature / 文學品味 | Voice, rhythm, depth, implication, restraint. |
| 4 | Humor / 幽默感 | Timing, incongruity, context and audience. |
| 5 | Storytelling / 故事品味 | Character growth, suspense, emotional payoff. |
| 6 | Music / 音樂品味 | Mood, atmosphere, rhythm, listener experience. |
| 7 | Film / 電影品味 | Framing, editing, acting and cinematic rhythm. |
| 8 | Fashion / 時尚品味 | Personal expression, occasion, material and composition. |
| 9 | Space / 空間品味 | Light, atmosphere, scale, lived experience. |
| 10 | Food / 料理品味 | Flavor, texture, aroma and pairing; human sensory feedback. |
| 11 | Emotional attunement / 情感品味 | Know when to comfort, listen or give space. |
| 12 | Social tact / 社交分寸 | Courtesy, distance, occasion and timing. |
| 13 | Cultural sensitivity / 文化敏感度 | Understand local, generational and community context. |
| 14 | Teaching / 教學品味 | Choose explanation, a hint, or independent discovery. |
| 15 | Service / 服務體驗 | Be responsive without turning people into process inputs. |
| 16 | Product judgment / 產品品味 | Choose what deserves to exist and what to remove. |
| 17 | Engineering judgment / 工程品味 | Simplicity, abstraction, maintenance and change cost. |
| 18 | Brand / 品牌品味 | Identity, memorability and enduring trust. |
| 19 | Innovation / 創新品味 | Distinguish meaningful novelty from spectacle. |
| 20 | Trade-offs / 取捨品味 | Balance speed, quality, cost, risk and context. |

These are a proposed taxonomy, not 20 already implemented capabilities. Physical sensory experiences require human observation; social and ethical decisions must respect human consent and agency. The initial focus is game fun, human-centered visual design and writing.

## Six research directions

1. **Play and experience:** understand engagement, agency, challenge, surprise, cooperation and pacing rather than just functionality.
2. **Human-centered design:** recognize character, craft, restraint and context rather than copying visual patterns.
3. **Examples and counterexamples:** explain why an artifact works or fails, rather than storing scores alone.
4. **Human evaluation:** compare versions with real people, including disagreements and uncertainty.
5. **Continuous improvement:** propose, produce, evaluate, revise and distill what actually worked.
6. **Open agent integration:** a portable format and eventually skills, CLI or MCP adapters that let agents retrieve relevant evidence and review their output.

## Taste Pool — proposed core

A Taste Pool is a case-based, growing repository of judgments. Each case should contain:

| Field | Purpose |
|---|---|
| Domain / task / audience | The context where a judgment matters |
| A/B artifacts or versions | Comparable, original or properly licensed examples |
| Human verdict and rationale | Which was preferred and why, including ties and dissent |
| Applicable context | When the reasoning transfers, and when it does not |
| Counterexample | When breaking a principle improves the outcome |
| Evidence / provenance | Human evaluation, observed behavior, consent, source and version |
| Revision outcome | Whether the proposed change actually improved the experience |

Proposed loop: **create → compare → ask why → revise → validate with humans → distill → retrieve on the next task**.

For example, a game can be mechanically correct but dull; test two variants with independent players, keep the meaningful choices and pacing that led to replay, and record the reason and context. A visual design may be functional but lack texture or visual hierarchy; compare the revisions rather than treating a single style as universally correct.

Use human-confirmed cases, not fabricated votes or simulated reviewers presented as people. Keep subjective preferences distinct from accessibility, safety, correctness, and non-negotiable constraints. Obtain permission and separate private cases from public data; never include client or personal records without consent.

## Existing work and how we might differ

These are public projects and research sources identified on 2026-12-25. Their claims have not been independently reproduced for this project.

| Project | Scope | Notes (中文) |
|---|---|---|
| [human-taste-skill](https://github.com/Alpha-Mintamir/human-taste-skill) | UX, code, content review rubrics | 以規範評審 UX、程式與文字；MIT。 |
| [taste-skills](https://github.com/Dragoon0x/taste-skills) | Visual design skills | 視覺、字體、色彩與互動品味；MIT。 |
| [RecursiveGameCreator](https://github.com/IMBALDY/RecursiveGameCreator) | Design → build → play → review game harness | 設計、開發、試玩、評審循環；程式碼 MIT，素材另計。 |
| [TASTE](https://github.com/purvanshi/taste) | Designer panel preference data and scoring model | 真人設計師偏好資料與評分模型；程式碼 MIT，資料授權另核。 |
| [WritingPreferenceBench](https://github.com/WritingPreferenceBench/Writing-Preference-Bench) | 1,800 Chinese/English creative writing preference pairs | 1,800 組中英文創意寫作偏好；README 標示 ODC-BY 並稱研究教育用途，應核對使用條件。 |
| [Taste Calibrator](https://github.com/wangxianda941030/taste-calibrator-skill) | Personal taste calibration via adaptive questions and counterexamples | 個人品味校準、追問與反例；MIT。 |
| [Argilla](https://github.com/argilla-io/argilla) | Human feedback and data annotation infrastructure | 真人回饋及標註工具；不等於品味模型。 |
| [21st Taste](https://mcp.21st.dev/docs/taste) / [public skills](https://github.com/21st-dev/skill) | Project-specific preferences and reasons; public agent skills | 專案偏好和理由的保存及公開 Skills；不是整個商業服務都開源。 |

### Reference URL catalog / 參考資源網址表

The eight prior-art groups above are expanded below to include their direct project, product-documentation and research-paper URLs. The table distinguishes source access from permission to reuse code, data and assets. These are references identified during research, not an approved external dataset or a claim that the reported results have been reproduced.

| Resource | URL | Type | What it covers | License / reuse caution | What to learn |
|---|---|---|---|---|---|
| human-taste-skill | <https://github.com/Alpha-Mintamir/human-taste-skill> | Open-source skill | UX, code and content review | MIT | Evaluation rubrics and critique reports; not human-validated taste by itself. |
| taste-skills | <https://github.com/Dragoon0x/taste-skills> | Open-source skill collection | Visual design, typography and interaction | MIT | Concrete design heuristics and instructions; test against different briefs rather than treating them as universal rules. |
| RecursiveGameCreator | <https://github.com/IMBALDY/RecursiveGameCreator> | Open-source game harness | Design, build, play and review loop | MIT code; assets separate | Iterative game experience workflow; agent play and task scores do not establish human fun. |
| TASTE | <https://github.com/purvanshi/taste> | Research code / preference data | Designer preference pairs and scoring model | MIT code; dataset terms separately verify | Human designer comparisons and scorer; compare transferable reasons versus rating alone. |
| TASTE paper | <https://arxiv.org/abs/2605.20731> | Research paper | Designer preference methodology | Publication and reuse terms separate | Study benchmark design and limitations; do not import paper or dataset wholesale. |
| WritingPreferenceBench | <https://github.com/WritingPreferenceBench/Writing-Preference-Bench> | Research benchmark | 1,800 English/Chinese writing pairs, including humor | README indicates ODC-BY and research/education use; verify before reuse | Study human preference pairs matched on objective factors and evaluator limitations. |
| Taste Calibrator | <https://github.com/wangxianda941030/taste-calibrator-skill> | Open-source skill | Personal taste discovery and counterexamples | MIT | Adaptive comparison, eliciting reasons and calibrating within-person preferences. |
| Argilla | <https://github.com/argilla-io/argilla> | Open-source annotation platform | Human feedback workflows | Check repository license and any data terms before reuse | Annotation infrastructure, rater disagreements and evidence governance; not a taste engine. |
| 21st Taste | <https://mcp.21st.dev/docs/taste> | Public product documentation | Project preference examples, reasons and retrieval | Product/platform not assumed open source | Study preference capture and correction workflows. |
| 21st public skills | <https://github.com/21st-dev/skill> | Public skill repository | Agent integration | Check repository and individual asset terms | Study the agent interface separately from the commercial service. |

繁中：每筆提供直接網址、資源類型、研究用途、授權注意事項與可借鏡之處。公開可讀不等於允許複製。三家 Harness 的官方規則與 Skills 來源另見 [Agent interoperability](docs/agent-integration.md)。

The proposed contribution is not a new universal rating rubric: it is a shared, context-aware, human-evidence-centered Taste Pool spanning domains, with feedback and revision loops usable by multiple agents. The combination is a hypothesis to validate, not a claim of novelty. Evaluate against existing domain tools and simple A/B comparisons before building a large system.

### Evaluation and roadmap

- **Phase 0 — now:** articulate the mission and taxonomy; review public prior art.
- **Phase 1:** specify a minimal case format and a small openly licensed collection of human-reviewed cases in games, design and writing. Include conflicting tastes, uncertainty and context.
- **Phase 2:** compare an agent with and without retrieved taste cases on held-out artifacts using blinded human pairs; measure preference improvement, rationale quality, reversals, and false generalizations. Record failures alongside wins.
- **Phase 3:** integrate the evidence workflow into existing agents, then extend domains only where a meaningful human evaluation is feasible.

The other 17 domains begin as proposed categories, not completed features. No pretrained model, live MCP server, human-rated dataset or validated scoring claims exist yet. The draft Markdown integration guide is available above; its runtime behavior has not yet been tested.

## 繁體中文

### 核心價值

**AI 已經學會如何創造。我們要讓 AI 學會判斷什麼是好的創造。**

最後一塊拼圖的願景，不是更多知識、算力或執行能力，而是 **Taste：理解人的感受、辨別品質、做出取捨的能力。**

- 能寫程式，不代表知道什麼產品值得做。
- 能畫圖，不代表知道什麼設計令人感動。
- 能做遊戲，不代表知道什麼讓人想繼續玩。
- 能說話，不代表知道什麼時候應該沉默。

這是人類判斷力的開源基礎設施。使命不是將所有人的品味統一，也不預設 AI 永遠無法學會；我們希望從真實人類回饋理解不同情境下的好壞、理由、界線與取捨，讓 Agent 持續修正判斷。

### 20 種 Taste

| # | 領域 | 判斷重點 |
|---:|---|---|
| 1 | 遊戲趣味 | 有意義的選擇、驚喜、精熟、節奏與重玩動機。 |
| 2 | 視覺美感 | 構圖、字體、層級、材質與個性。 |
| 3 | 文學品味 | 聲音、節奏、深度、言外之意與克制。 |
| 4 | 幽默感 | 笑點、反差、時機、受眾。 |
| 5 | 故事品味 | 角色成長、鋪陳、懸念與情感回報。 |
| 6 | 音樂品味 | 情緒、氛圍、節奏與聽眾感受。 |
| 7 | 電影品味 | 構圖、剪接、表演與鏡頭節奏。 |
| 8 | 時尚品味 | 個人風格、場合、材質與搭配。 |
| 9 | 空間品味 | 光影、氛圍、尺度與生活感。 |
| 10 | 料理品味 | 味道、口感、香氣與搭配；仰賴真實感官回饋。 |
| 11 | 情感品味 | 何時安慰、傾聽或保留空間。 |
| 12 | 社交分寸 | 禮貌、距離、場合和對話時機。 |
| 13 | 文化敏感度 | 理解地方、世代與社群語境。 |
| 14 | 教學品味 | 選擇解釋、提示或自主發現。 |
| 15 | 服務體驗 | 讓人感到被理解，而非只是被流程處理。 |
| 16 | 產品品味 | 決定值得做的功能與應刪除的功能。 |
| 17 | 工程品味 | 取捨簡單解法、抽象化、維護與變更成本。 |
| 18 | 品牌品味 | 辨識度、記憶點與長期信任。 |
| 19 | 創新品味 | 分辨有意義的創新與表面新奇。 |
| 20 | 取捨品味 | 依情境平衡速度、品質、成本與風險。 |

這些沒有唯一正解；依賴情境、受眾與真實感受。AI 能模仿其中許多判斷，但不能保證符合人的期待。真人感官、個人選擇和價值界線不能假裝已驗證。

### 六個發展方向

1. 遊戲趣味與體驗：期待、驚喜、挑戰、節奏、選擇、合作、成就感。
2. 設計人味：構圖、留白、材質、細節、情感與個性。
3. 案例與反例：收集優秀和失敗的作品與理由，不只是打分數。
4. 人類評審：真人比較版本、標註理由、保留分歧與不確定性。
5. 持續迭代：產出 → 比較 → 批評 → 改版 → 真人驗證 → 沉澱經驗。
6. Agent 開放整合：以可攜資料規格為核心，未來支援 Skills、CLI、MCP 等介面。

### Taste Pool

保留 A/B 作品、誰偏好哪版、為什麼、適用情境、反例、真實證據與改版結果。讓人類的判斷成為可重用經驗，而不是一條凌駕所有情境的規則。

### 先例與差異

[上方比較表](#existing-work-and-how-we-might-differ) 包含七個公開專案及 21st Taste。部分為研究資料或商業服務的公開元件；不能把所有程式、資料和素材都假定為同一授權。此專案的差異假設是跨領域、跨 Agent 的真人回饋與修正閉環，尚未完成驗證。

第一階段先驗證遊戲趣味、設計人味、文字表達，其餘領域保留分類；先比較實際改進前後，而非用 AI 自評證明 AI 已有品味。

## Contributing

We welcome specific cases, counterexamples, critiques and research links. Only submit material you own or have permission to share; identify the source and license. Do not post private feedback, credentials or identifying information about raters without consent. Preserve disagreement rather than forcing one universal taste. This project's vision is open for discussion; implementation, data governance and benchmark design will be developed transparently.

## License

Project code and original documentation: MIT. Third-party works, linked data, media and assets retain their own licenses.
