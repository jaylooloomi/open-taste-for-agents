# OT-FUN-001 Human Blind Playtest Protocol (Pending Maintainer Execution)

> **Status:** Ready for human scheduling; **0 human responses collected yet**. Do not recruit, contact, or compensate participants without explicit maintainer authorization. Keep participant identities out of public Git.

## 1. Blinding Key (Keep Hidden from Playtesters)
Randomly assigned version labels (never reveal arm names, Open Taste involvement, or `DESIGN.md` rationales during testing):
- **Version X** → `arm-c` (Concise Style Note baseline)
- **Version Y** → `arm-a` (Control — no Taste)
- **Version Z** → `arm-b` (Treatment — Open Taste methods-only)

## 2. Counterbalanced Play Order (Target: N ≥ 10 consenting independent adult players)
Rotate presentation order across participants so every version appears equally often first/second/third (e.g., Latin square `X-Y-Z`, `Y-Z-X`, `Z-X-Y`, plus reverse orders `Z-Y-X`, `Y-X-Z`, `X-Z-Y`).
- Serve locally via `python3 -m http.server 8000` inside `experiments/OT-FUN-001/2026-12-25/` (or copy into blinded `/x/`, `/y/`, `/z/` directories so URLs do not leak arm names).
- Equal play duration per version: 1 mandatory round (up to 90s) per version, followed by an explicit optional offer: *"Would you like to play another round of any version? (optional — you may stop now)."* Record actual voluntary replay choices.

## 3. Independent Per-Player Response Sheet (Record Individually; Preserve Ties & Dissent)
For each consenting participant (`P01`..`P10+`, pseudonymous ID only):
1. **Device / viewport used:** Desktop keyboard | Mobile touch
2. **Play order:** e.g. `Y → Z → X`
3. **Overall preference:** `X` | `Y` | `Z` | `tie` | `neither` (plus pairwise `Y vs Z` for strict A-vs-B pilot rule)
4. **In your own words, why?** (Capture concrete moments — route decision clarity, obstacle fairness, control feel, confusion, visual readability)
5. **Did route choices feel meaningful and clear before committing?** (`1–5` or plain-text per version)
6. **Actual voluntary replay occurred?** (`none` | `X` | `Y` | `Z` — observe behavior, not hypothetical intent)
7. **Confusion, frustration, or accessibility issues noticed:**
8. **Publication consent for anonymized quotes/verdicts:** `granted` | `denied`

## 4. Pre-Registered Pilot Decision Rule (from `docs/todo.md`)
- All evaluated treatment artifacts pass the functional gate (already verified for automated gate; note Arm B's 181px mobile vertical scroll defect).
- At least **7 of 10** independent players prefer `Z` (Arm B) over `Y` (Arm A) with at least as many voluntary replays and no material accessibility/safety regression — AND separately compare `Z` (Arm B) against `X` (Arm C concise note).
- Preserve all ties, "neither" verdicts, and dissenting reasons in the denominator. Only consented, completed human records may be entered into `taste-pool/` using [case-template.md](../../../taste-pool/case-template.md).
