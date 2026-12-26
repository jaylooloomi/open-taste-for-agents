# Knowledge layer — source-derived judgment methods

This layer distills transferable ideas from existing projects and papers into our own working hypotheses. It is a separate layer from [Taste Pool](../taste-pool/README.md): third-party methods and reported results are not our human-rated cases. No external datasets, code, images, or private feedback were copied. Original notes are attributed to primary sources at pinned versions; check [the source catalog and decision ledger](sources.md) for commit SHAs, licenses, rejected patterns, and unresolved questions.

## Deterministic retrieval map (v0.2, 2026-12-25)

Select **only** the file(s) matching the active task domain. Do not load unrelated domain files into context.

| Domain / Need | Method IDs | Triage Status | File | Load When |
|---|---|---|---|---|
| Game experience, behavior, version retention | `G01`–`G02` | `candidate` | [Game experience](game.md) | Creating, revising, or evaluating playable game loops, pacing, agency, or replayability |
| Visual craft, hierarchy, absence, transfer | `D01`–`D04` | `candidate` | [Visual design](visual-design.md) | Creating, revising, or critiquing UI, cards, typography, spacing, layout, or visual hierarchy |
| Writing voice, specificity, preference parity | `W01`–`W02` | `candidate` | [Writing](writing.md) | Drafting or editing creative, editorial, or user-facing prose where voice/tone matters |
| Elicitation, scoped memory, governance, calibration | `E01`–`E03` (`candidate`), `E04` (`needs-evidence`) | `candidate` / `needs-evidence` | [Evidence and calibration](evidence.md) | Capturing human corrections, running blind comparisons, or auditing rubrics |
| Source provenance, pinned versions, rejected ideas | Ledger | Reference | [Source catalog & ledger](sources.md) | Auditing provenance, licenses, triage status, or rejected upstream patterns |

### On-demand loading rules
1. Match task domain (`game`, `visual-design`, `writing`, or `evidence`). If the task is routine engineering, bug fixing, security, or mechanically verifiable work alone, **load nothing** from `knowledge/`.
2. Load at most 1–2 relevant method files (plus `evidence.md` only when recording feedback or running an evaluation).
3. Cite exact method IDs (`G01`, `D02`, etc.) and their current triage status (`candidate` or `needs-evidence`) in your judgment report.
4. For deterministic CLI/script lookup, use `python3 tools/retrieve_taste.py --domain <domain> --query "<brief>"` (returns only matching methods and approved public cases, or an explicit zero-match fallback).
5. Treat every method as a **falsifiable hypothesis**, not an authority. Apply via small reversible revisions and ask a real human to confirm consequential taste judgments.

Public references and reported observations stay here. Only a consented, comparable human assessment meeting the case schema enters [Taste Pool](../taste-pool/README.md), even when a source has been peer-reviewed. Promote a candidate to `accepted-in-context` only after replicated human validation within its stated scope, preserving failures and exceptions.

繁中：把外部專案的「如何判斷、如何比較、如何驗證」消化成自己的候選方法，每項保留固定版本來源、授權界線、分流狀態、適用情境、反例與可證偽驗收條件。這不是已取得的真人回饋資料；按任務領域載入必要檔案，不直接複製第三方程式、圖片或資料集。
