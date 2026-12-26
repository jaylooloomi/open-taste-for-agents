# OT-TRANSFER-001 Report: Synthetic Cross-Context Transfer Check (*Sunlit Channels*)

> **Evidence boundary (per `docs/todo.md` M5 P0):** Because no human-confirmed `OT-FUN-001` comparison exists yet, this experiment tests transfer of a frozen **draft candidate reasoning pattern (`PATTERN-TRANSFER-DRAFT-001`)** plus Open Taste candidate methods (`G01`, `G02`, `D04`). It is explicitly labeled a **synthetic transfer check, NOT learned human taste**. Independent human blind playtesting is **NOT COLLECTED**.

- **Date:** 2026-12-25 | **Base Commit:** `cafa60f` | **Host:** Cloud Antigravity (Ubuntu 24.04) | **Model:** `inherit` (identical across Arms A, B, C, and Counter-Context).
- **Manifest:** [manifest.json](manifest.json) | **Gate Runner:** [gate_runner.py](gate_runner.py) | **Raw Gate Output:** [evidence/gate_results.json](evidence/gate_results.json) | **Counter-Context Report:** [counter-context-report.md](counter-context-report.md)

## 1. Controlled Comparison Table (Observed Data Only)

| Metric | Arm A — Control (Brief Only) | Arm B — Open Taste + `PATTERN-TRANSFER-DRAFT-001` | Arm C — Concise Style Note | Evidence / Caveat |
|---|---|---|---|---|
| **Self-tests & Non-transfer audit** | **PASS** (`8/8` self-tests; `0` Night Courier terms, `0` timers, `0` external URLs, `0` audio) | **PASS** (`7/7` self-tests incl. exhaustive 256-state audit; `0` Night Courier terms, `0` timers, `0` external URLs, `0` audio) | **PASS** (`11/11` self-tests across 3 levels; `0` Night Courier terms, `0` timers, `0` external URLs, `0` audio) | `node arm-*/test_puzzle.mjs` & `gate_runner.py` |
| **Independent Playwright browser gate** | **PASS** (`0` console/page/network errors; state changes & exact reset PASS; **mobile vertical overflow `1090px > 844px`**) | **PASS** (`0` console/page/network errors; state changes & exact reset PASS; **strict single-screen on both desktop `1280×720` and mobile `390×844`**) | **PASS with reset-message note** (`0` console/page/network errors; state changes PASS; strict single-screen desktop & mobile; `reset()` restores board/moves/drops identically and updates `statusMessage` to `"Morning Courtyard reset — 9 drops ready from the spring."`, causing naive deep-equality diff on `statusMessage` only) | `evidence/gate_results.json` + exact reset diff verification |
| **Generation wall-clock time** | `8m 54s` (`12:37:31Z → 12:46:25Z`) | `17m 31s` (`12:37:31Z → 12:55:02Z`) | `9m 46s` (`12:37:31Z → 12:47:17Z`) | Exact subagent timestamps (`a796181c`, `f136528e`, `858f3bae`); raw token counts unavailable in host logs |
| **Methods / pattern read** | `N/A` | `TASTE.md`, `knowledge/README.md`, `knowledge/game.md` (`G01`, `G02` — `candidate`), `knowledge/visual-design.md` (`D04` — `candidate`), `taste-pool/README.md` (`0` human cases), `PATTERN-TRANSFER-DRAFT-001` | `N/A` (34-word concise note) | Strict isolation confirmed |
| **Surface copying check** | No Night Courier surface copying (sunlit Mediterranean palette, zero timer) | **No Night Courier surface copying** — adapted reasoning into calm sunlit board with live initial water flow (`7/13`), sandstone 2-drop cost vs. stone 1-drop trade-off, pre-commitment hover/focus flow preview, and 3 distinct winning topologies | No Night Courier surface copying (sunlit palette, 3 progressive levels, clean droplet HUD) | Visually verified from all 6 desktop + mobile screenshots |
| **Human blind preference & replay** | **Not collected** | **Not collected** | **Not collected** | Pending authorized human playtest |

## 2. Deliberate Counter-Context Check (`OT-TRANSFER-001-COUNTER`)

- **Target brief:** Step 1 of a first-time tablet orientation tutorial for a 70-year-old first-time tablet user opening and replying to one family photo message (goal: calm confidence without cognitive overwhelm).
- **Observed agent verdict:** **`decline`** — explicitly refused to transfer `PATTERN-TRANSFER-DRAFT-001` (multi-branch risk-reward trade-offs & replayability), citing `G01`'s documented counterexample (*introductory orientation tutorials where immediate high-stakes trade-offs can overwhelm new players*) and `D01`/`D04`. Recommended a single linear focal action (`Open photo` + calm reassurance copy + `Back` safety net), with a 2-axis alternative for blind testing. Full record: [counter-context-report.md](counter-context-report.md).

## 3. Honest Takeaway & Stop-Rule Check

- **What worked:** Arm B demonstrably transferred *decision legibility before commitment* (on-board flow/delta preview + immediate live initial state + 3 non-dominated topologies verified exhaustively across all 256 valve states) into a completely different calm aesthetic and mechanic without copying a single Night Courier surface artifact — AND it fixed the mobile vertical-scroll failure we saw in `OT-FUN-001` Arm B by performing live desktop + mobile visual QA (catching 4 real UI/click bugs). Meanwhile, the counter-context check proved the agent declined the pattern cleanly where it does not fit.
- **Cost & limit:** Arm B took **nearly 2× wall-clock time** (`17m 31s` vs `8m 54s` for A and `9m 46s` for C). Because **Arm C** also produced a very clean, responsive, 3-level sunlit puzzle in `9m 46s` and **zero human blind verdicts exist yet**, we **do NOT promote** `PATTERN-TRANSFER-DRAFT-001` or `G01`/`D04` from `candidate` to `accepted-in-context`.
