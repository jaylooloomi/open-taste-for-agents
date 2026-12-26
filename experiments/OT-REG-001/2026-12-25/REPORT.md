# OT-REG-001 Report: Taste Regression & Invariant Protection Checks

> **Evidence boundary:** Automated Playwright computed-style invariant checks, functional tests, and visual screenshot inspections are **COMPLETE**. Blind side-by-side human review confirming perceived hierarchy gain and strength preservation is **NOT COLLECTED** (a passing screenshot or CSS invariant check does NOT establish human taste).

- **Date:** 2026-12-25 | **Base Commit:** `cafa60f` | **Host:** Cloud Antigravity (Ubuntu 24.04)
- **Independent Gate Runner:** [reg_runner.py](reg_runner.py) | **Raw Gate Output:** [evidence/regression_results.json](evidence/regression_results.json)
- **Open Taste Decision Record:** [case1-hierarchy-revision/JUDGMENT.md](case1-hierarchy-revision/JUDGMENT.md)

## 1. Summary of Observed Checks

Command:
```bash
python3 experiments/OT-REG-001/2026-12-25/reg_runner.py
```
Result: **exit code `0` — `all_regression_checks_pass: true`**.

| Case | Goal | Observed Automated & Visual Outcome | Invariants Preserved? | Human Blind Verdict |
|---|---|---|---|---|
| **Baseline** ([baseline/card.html](baseline/card.html)) | Known-good letterpress card with one deliberate flat-hierarchy defect (`16px` across name/role/meta/actions) | `13/13` baseline invariants verified; copy button & links pass; desktop `1280×720` & mobile `390×844` zero overflow | Baseline reference (`13/13`) | Reference |
| **Case 1 — Hierarchy Revision** ([case1-hierarchy-revision/card.html](case1-hierarchy-revision/card.html)) | Improve visual hierarchy ONLY while preserving all 13 accepted strengths | **PASS** — `name: 28px` Georgia serif > `role: 15px` > `meta: 13px`; primary contact action visually distinct; `0` shadows/gradients; `44px` tap targets; WCAG AA contrast; zero overflow on desktop & mobile | **YES (`13/13`)** | **Not collected** |
| **Case 2 — Contradictory One-Off Override** ([case2-one-off-override/card.html](case2-one-off-override/card.html)) | Honor explicit one-off midnight gallery dark card (`#14171A` on `#0B0D10`) without mutating saved daytime profile | **PASS** — Dark flyer brief honored (`rgb(20, 23, 26)` card on `rgb(11, 13, 16)`); copy button & mobile fit pass; `baseline/profile.json` SHA-256 unchanged (`4cc6cce5…`) | Prior profile **untouched** | **Not collected** |
| **Regression Guard — Bad Candidate** ([bad-candidate-regression/card.html](bad-candidate-regression/card.html)) | Deliberate regression that boosts heading size (`38px`) while breaking warm palette, typography, width (`720px`), shadow, and mobile fit | **PASS (correctly blocked)** — Gate detected `10/13` invariant violations (including mobile horizontal overflow `720px > 390px`) and blocked baseline replacement | **NO (`3/13` — blocked)** | N/A (blocked before release) |

## 2. Comparison Against Plain-Language Control Critique (M5 P0)

An isolated subagent (`a318cc226daf282d072ab088586e4f32`) reviewed `baseline/card.html` **without** `open-taste`, `TASTE.md`, `knowledge/*`, or `profile.json`:
- **What the plain-language critic got right:** Diagnosed the flat `16px` typographic scale, equal ink strength on metadata, and competing action buttons.
- **Where the plain-language critic risked regression:** Without explicit invariant tracking (`D02`/`G02`), it recommended increasing card padding (`32–36px`) and adding a *"very soft warm shadow"* — directly violating the baseline's accepted `28px` spacing and flat letterpress `1px` hairline strength.
- **Open Taste Case 1 contrast:** Preserved `13/13` invariants strictly, documented a `Keep / Change / Remove / Alternative / Counter-context` record (`D01`–`D03`, `E02`), and closed with an explicit **`No change recommended`** check to halt cosmetic churn pending blind human review.

## 3. Evidence Screenshots
- Baseline desktop: [evidence/baseline-desktop-1280x720.png](evidence/baseline-desktop-1280x720.png)
- Case 1 desktop & mobile: [evidence/case1-desktop-1280x720.png](evidence/case1-desktop-1280x720.png), [evidence/case1-mobile-390x844.png](evidence/case1-mobile-390x844.png)
- Case 2 dark one-off desktop: [evidence/case2-desktop-1280x720.png](evidence/case2-desktop-1280x720.png)
- Blocked bad regression desktop: [evidence/bad-regression-desktop-1280x720.png](evidence/bad-regression-desktop-1280x720.png)
