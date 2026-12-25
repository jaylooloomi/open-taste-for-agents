# OT-FUN-001 Report: Night Courier A/B/C Controlled Smoke Pilot

- **Status:** Automated functional/browser gate **COMPLETE**; independent human blind evaluation **NOT COLLECTED** (pending maintainer-arranged consenting adult playtest).
- **Scale & Caveat:** Single matched triplet (`n = 1` pair across Arms A, B, C) — labeled a **smoke pilot**, NOT a 3-pair benchmark or statistical claim.
- **Date:** 2026-12-25 | **Base Commit:** `cafa60f` | **Host:** Cloud Antigravity (Ubuntu 24.04) | **Model:** `inherit` (identical across all 3 isolated subagent sessions).
- **Frozen Manifest:** [manifest.json](manifest.json) | **Independent Gate Runner:** [gate_runner.py](gate_runner.py) | **Raw Gate Output:** [evidence/gate_results.json](evidence/gate_results.json)

## 1. Controlled Comparison Table (Observed Data Only)

| Metric | Arm A — Control (no Taste) | Arm B — Open Taste (methods-only) | Arm C — Concise Style Note | Evidence / Caveat |
|---|---|---|---|---|
| **Build, automated & Playwright gate** | **PASS** (`9/9` self-tests; Playwright desktop+mobile gate PASS; `0` console/page/network errors) | **PASS** (`ALL TESTS PASSED` + 10-seed `G01` probe; Playwright gate PASS; **181px vertical scroll on 390×844 mobile**) | **PASS** (`10/10` self-tests; Playwright desktop+mobile gate PASS; `0` console/page/network errors) | `node arm-*/test_game.mjs` & `python3 experiments/OT-FUN-001/2026-12-25/gate_runner.py` |
| **Generation wall-clock time & attempts** | `8m 58s` (`12:22:25Z → 12:31:23Z`), 1 pass (`82,228` B, `2,643` code lines) | `12m 05s` (`12:22:25Z → 12:34:30Z`), 1 baseline + 1 `G01/G02` revision (`89,946` B, `2,418` code lines) | `10m 23s` (`12:22:25Z → 12:32:48Z`), 1 pass (`105,372` B, `3,275` code lines) | Exact subagent timestamps (`f800f1f6`, `d6b82ba4`, `55259c3b`); raw token counts are not exposed in subagent logs in this host (`unavailable`, not estimated) |
| **Actual Open Taste files & method IDs read** | `N/A` (isolated control) | `TASTE.md`, `knowledge/README.md`, `knowledge/game.md`, `taste-pool/README.md`; methods `G01` (`candidate`), `G02` (`candidate`); **`0` human-reviewed Taste Pool cases** | `N/A` (isolated 39-word concise note) | Arm B tested source-derived methods only, NOT human-reviewed Taste Pool cases |
| **Viewport framing (`1280×720` / `390×844`)** | Desktop `1280×720` (no scroll); Mobile `390×844` (no scroll) | Desktop `1280×720` (no scroll, largest canvas `870×522`); Mobile `390×1025` (**181px vertical overflow**, town guide below fold) | Desktop `1280×720` (no scroll); Mobile `390×844` (no scroll) | Observed in `evidence/gate_results.json` and visual screenshot inspection |
| **Human preference (A/B/C/tie/neither)** | **Not collected** | **Not collected** | **Not collected** | Requires ≥10 consenting independent adult blind playtesters ([human-blind-protocol.md](human-blind-protocol.md)) |
| **Voluntary replay counts** | **Not collected** | **Not collected** | **Not collected** | Cannot be inferred from scripted play or CI |
| **Observed technical & visual trade-offs (model observation, NOT human verdict)** | Clean single-screen desktop+mobile framing, 3 canal bridges, inline `← SAFE / CUT →` markers; dense 33×21 grid makes mobile labels small | Strongest quantitative trajectory check (`G01` cut shortcut gate wait by 40%: `12.79s → 7.69s`), explicit `OPEN/SOON/SHUT` gate badges; **defects:** +35% longer wall-clock, 181px mobile vertical overflow, player icon overlaps `DEPOT` label, street text overlaps building windows, narrow `0.48s` margin between `smart_shortcut` and `naive_shortcut` | Uncluttered visual hierarchy, pre-commitment alley-mouth traffic beacons (green/amber/red), radial obstacle countdown rings, zero label overlap, zero mobile overflow; largest codebase (`3,275` lines) | Visually verified from `evidence/arm-*-desktop-1280x720.png` and `evidence/arm-*-mobile-390x844.png` |
| **Conclusion / Stop or Revise** | Baseline functional | **REVISE METHOD — do NOT promote `G01`/`G02` or build an engine yet** | Strong contender vs. B on visual clarity & mobile fit | No evidence yet that Open Taste (methods-only) beats a 39-word concise note (`Arm C`) |

## 2. Visual & Behavioral Inspection Notes (Model Observations Only)

- **Arm A ([arm-a/](arm-a/)):**
  - Desktop screenshot: [evidence/arm-a-desktop-1280x720.png](evidence/arm-a-desktop-1280x720.png)
  - Mobile screenshot: [evidence/arm-a-mobile-390x844.png](evidence/arm-a-mobile-390x844.png)
  - Observed strength: Single-screen fit on both viewports, clear `← SAFE / CUT →` cues at junctions, 3 independent canal bridges.
  - Observed weakness: Fine 33×21 tile grid looks busy on 390px mobile and shrinks landmark text.
- **Arm B ([arm-b/](arm-b/)):**
  - Desktop screenshot: [evidence/arm-b-desktop-1280x720.png](evidence/arm-b-desktop-1280x720.png)
  - Mobile screenshot: [evidence/arm-b-mobile-390x844.png](evidence/arm-b-mobile-390x844.png)
  - Observed strength: `G01` trajectory probe caught a real baseline gameplay issue (`12.79s` mean gate-wait dead-time and degenerate naive-vs-smart shortcut balance) and fixed it in one scoped `G02` revision; text + shape `OPEN`/`SOON`/`SHUT` gate badges improve non-color accessibility.
  - Observed weakness (important failure/regression signal): Arm B did **not** load `visual-design.md` (`D01`/`D02`) and did not visually inspect rendered screenshots during generation, leaving a **181px vertical mobile overflow**, a `DEPOT` text collision with the courier sprite, and street labels overlapping window tiles. Also incurred **+35% wall-clock cost** over Control A.
- **Arm C ([arm-c/](arm-c/)):**
  - Desktop screenshot: [evidence/arm-c-desktop-1280x720.png](evidence/arm-c-desktop-1280x720.png)
  - Mobile screenshot: [evidence/arm-c-mobile-390x844.png](evidence/arm-c-mobile-390x844.png)
  - Observed strength: Clean silhouette separation between buildings and roads, pre-commitment alley-mouth beacons so the player can read route status before committing, radial countdown timers, zero label overlap, and strict single-screen mobile framing.

## 3. Milestone 4 Diagnostic: Why Arm B Did Not Clearly Beat Arm C on Visual/Mobile Craft

1. **Missing rendered inspection inside Arm B's loop:** Arm B ran scripted Node trajectory probes (`G01`) but did not inspect rendered desktop/mobile screenshots, so visual overlaps and mobile vertical overflow slipped through.
2. **Methods-only without human Taste Pool cases:** With `0` human-reviewed cases, Arm B relied purely on abstract candidate heuristics (`G01`, `G02`), which helped gameplay timing diagnostics but cost 35% more time and did not outperform Arm C's 39-word concise note on presentation clarity.
3. **Actionable hypothesis for next revision (do not expand infrastructure first):**
   - Strengthen `TASTE.md` / `G01` workflow guidance so game builds always include a single quick rendered desktop+mobile visual sanity check (`scrollHeight <= innerHeight` + label legibility check) alongside trajectory probing.
   - Run blinded human playtesting on the frozen A/B/C builds first ([human-blind-protocol.md](human-blind-protocol.md)) before changing any candidate method's triage status from `candidate`.
