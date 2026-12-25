---
schema_version: "0.1"
record_type: human-correction
id: "" # e.g. CORR-2026-001
revision: 1
date: ""
domain: "" # game | visual-design | writing
scope: one-off-request # one-off-request | personal-preference | project-preference | candidate-domain-principle
confirmation_status: provisional # provisional | confirmed | withdrawn
privacy_tier: private-local # private-local | project-internal | public-consented
publication_consent: denied # denied | granted | withdrawn
severity: medium # low | medium | high
original_version:
  id: ""
  location: ""
  version: ""
revised_version:
  id: ""
  location: ""
  version: ""
context: ""
counter_context: ""
supersedes: [] # IDs of prior correction entries updated by this entry
---

# Correction Entry: <Short Title>

> **Governance rules (E01 / E02 / E03):**
> - A `one-off-request` MUST NOT be promoted into project or global policy.
> - `private-local` or `publication_consent != granted` entries MUST stay out of public Git and public retrieval.
> - `withdrawn` entries MUST be excluded from retrieval immediately while preserving audit history where authorized.
> - Current explicit user instructions always supersede older saved corrections without silently mutating the prior profile.

## 1. Exact Requested Correction (or Consented Paraphrase)
- **Source:** human-direct | consented-paraphrase
- **Request:**

## 2. Linked Artifact Comparison
- **Original version (`original_version`):** what was observed before editing
- **Revised version (`revised_version`):** what changed and what invariants were preserved

## 3. Human-Confirmed Rationale
- **Why the human preferred or requested the change:** (leave `"unknown / user declined to elaborate"` if not supplied; never invent)
- **Confirmation check:** Did the human confirm this summary? (`provisional` until confirmed; respect `"don't remember"` or withdrawal)

## 4. Scope & Counter-Context
- **Why this scope (`one-off-request` / `personal-preference` / `project-preference` / `candidate-domain-principle`):**
- **Applies when:**
- **Does NOT apply when (counter-context):**

## 5. AI-Inferred Hypotheses (Strictly Separate from Human Rationale)
- Keep any agent-proposed explanation or transfer hypothesis here, never merged into Section 3.

## 6. Revision Outcome & Withdrawal Log
- **Human re-evaluation after edit:** `not-tested` | `accepted` | `rejected` | `tie`
- **History:**
  - `rev 1`: created (`provisional`)
