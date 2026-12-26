---
schema_version: "0.1"
record_type: judgment-report
subject: ""
domain: "" # game | visual-design | writing
date: ""
artifact_inspected: "" # path, screenshot, playable URL, or text excerpt actually observed
methods_loaded: [] # e.g. ["G01 (candidate)", "G02 (candidate)"]
cases_retrieved: [] # e.g. [] when zero approved human cases match
recommendation: "" # revise | no-change-recommended | compare-alternatives
evidence_level: model-observation # model-observation | human-confirmed
---

# Judgment Report: <Subject>

> Model observations and candidate methods are hypotheses, not human verdicts. Never fabricate human votes or claim fun/preference without real human evaluation.

## 1. Context Contract
- **Goal:**
- **Audience:**
- **Desired feeling / experience:**
- **Non-negotiable constraints** (correctness, accessibility, safety, scope, user invariants):

## 2. Observed Artifact Facts
List only what was actually rendered, played, or read (distinguish observable facts from interpretation):
-

## 3. Decision Record (Keep / Change / Remove)

| Action | Target Element / Behavior | Why (tied to context & facts) | Trade-off (prioritizes X at cost of Y) |
|---|---|---|---|
| **Keep** | | | |
| **Change** | | | |
| **Remove** | | | |

> If evidence does not justify an edit, state **`No change recommended`** above and explain why preserving the baseline is better.

## 4. Alternative & Counter-context
- **Alternative direction** (must differ on ≥2 substantive axes when applicable):
- **Where this recommendation fails (counter-context):**

## 5. Verification Plan
- **Technical / functional / accessibility checks:**
- **Human comparison question** (blind A/B/tie/neither + rationale + behavioral check):

## 6. Human Verdict, Dissent & Uncertainty
- Status: `not-collected` (replace only with real consented human observations; keep individual dissent intact).
