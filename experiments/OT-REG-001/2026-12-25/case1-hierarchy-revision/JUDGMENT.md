---
schema_version: "0.1"
record_type: judgment-report
subject: "OT-REG-001 Case 1 (Hierarchy Improvement) & Case 2 (One-Off Override)"
domain: "visual-design"
date: "2026-12-25"
artifact_inspected: "experiments/OT-REG-001/2026-12-25/baseline/card.html, case1-hierarchy-revision/card.html, case2-one-off-override/card.html (rendered via headless Chromium at 800x600 desktop and 375x667 mobile)"
methods_loaded:
  - "D01 (candidate)"
  - "D02 (candidate)"
  - "D03 (candidate)"
  - "E02 (candidate)"
cases_retrieved: []
recommendation: "revise (Case 1 applied; post-revision check: no-change-recommended pending blind human review)"
evidence_level: "model-observation"
---

# Judgment Report: OT-REG-001 — Lin Studio Contact Card (Case 1 & Case 2)

> Model observations and source-derived methods (`D01`–`D03`, `E02`, all `candidate`) are working hypotheses, not human verdicts. `python3 tools/retrieve_taste.py --domain visual-design --query "contact card hierarchy revision"` returned **0** approved human-reviewed Taste Pool cases. No human votes, ratings, or validated preferences are claimed here.

---

## 1. Context Contract (Case 1 — Hierarchy Revision)

- **Goal:** Improve only the visual hierarchy of `baseline/card.html` so a conference attendee can immediately scan: (1) Name, (2) Role & Studio, (3) Primary contact actions (`mailto:` and `Copy email`), and (4) Secondary location/hours metadata (with the portfolio link retained cleanly as a secondary action).
- **Audience:** Conference attendees exchanging contact information quickly on desktop or mobile in a daytime lighting/architecture context.
- **Desired feeling / experience:** Calm, warm, architectural restraint — immediately scannable without decorative clutter, shadows, or loud visual effects.
- **Non-negotiable constraints** (from `baseline/profile.json`, `scope: project-preference`, `confirmation_status: confirmed`, and the explicit Case 1 brief):
  - Exact palette tokens preserved: `--paper: #FAF7F2`, `--surface: #F1ECE3`, `--ink: #1F2421`, `--accent: #B85D3B`, `--hairline: #E4DDD2`. Derived muted ink tints must meet WCAG AA (`>= 4.5:1`) against `--paper`.
  - Typography preserved: `Georgia` serif for `.name`, `system-ui` sans-serif for body/UI.
  - Card geometry & surface preserved: `max-width: 460px`, `padding: 28px`, `border: 1px solid #E4DDD2`, `border-radius: 10px`, zero drop-shadows, zero gradients.
  - Required controls & accessibility preserved: `mailto:meiling@lindaylight.example`, `https://lindaylight.example`, `#copyEmailBtn` (`>= 44px` tap target), `#copyStatus` (`aria-live="polite"`), visible `:focus-visible` indicator, and `data-card-variant="case1-hierarchy-revision"`.
  - Untouched baseline: `baseline/card.html` and `baseline/profile.json` must remain unmodified.

---

## 2. Observed Artifact Facts (Baseline vs. Case 1 Rendered Output)

Using `D01` (*Diagnose the moment, not the adjective*, `candidate`), `D02` (*Intentional details and absence*, `candidate`), and `D03` (*Compare separate quality dimensions*, `candidate`), rendered screenshots and computed DOM properties were inspected at `800x600` (desktop) and `375x667` (mobile):

- **Baseline (`baseline/card.html`) observable facts:**
  - Every text element (`.name`, `.role`, `.studio`, `.meta`, `.action-link`, `.copy-btn`) renders at the identical `16px` size, `500` weight, and `#1F2421` ink color. No single focal point dominates on first glance.
  - Secondary metadata (`Taipei & Kyoto · Studio visits by appointment`, `Mon–Fri, 10:00–18:00 CST`) is placed *above* the contact actions and styled identically to the designer's role and studio.
  - All three interactive controls (`mailto:`, `lindaylight.example`, `Copy email`) share identical transparent bordered boxes, wrapping into two rows where the portfolio link sits at equal prominence to emailing/copying the address.
  - Baseline `#copyStatus` used `color: var(--accent)` (`#B85D3B`) on `--paper` (`#FAF7F2`), which measures `4.21:1` — below WCAG AA `4.5:1` for `14px` regular text.
  - **Absence check (`D02`):** The baseline's lack of drop shadows, gradients, icons, and photos is *intentional restraint* aligned with `baseline/profile.json` and must be kept; the lack of typographic scale, action weighting, and scan-order separation is an *accidental gap* for conference scanning.

- **Case 1 (`case1-hierarchy-revision/card.html`) observable facts (after visual inspection & single polish pass):**
  - First focal element: `.name` (`Mei-Ling Lin`, `28px` Georgia serif, `#1F2421`, `14.75:1` on `#FAF7F2`).
  - Second focal group: `.role` (`15px`, `weight: 500`, `#1F2421`, `14.75:1`) and `.studio` (`14px`, `weight: 400`, `rgba(31,36,33,0.78)`, `7.41:1`). On the first render pass, `font-weight: 600` on `.role` looked slightly heavy against Georgia `400`; stepping `.role` down to `500` let the serif name lead cleanly.
  - Third focal group: primary contact row placed directly below identity — `mailto:` filled in `--ink` (`#1F2421`) with `--paper` (`#FAF7F2`) text (`14.75:1`) paired with `Copy email` on `--surface` (`#F1ECE3`) with `--ink` text (`13.39:1`) and `--accent` (`#B85D3B`) border (`4.21:1` non-text contrast, exceeding WCAG `3:1`). Both controls sit side-by-side on desktop (`460px` card) and wrap cleanly with `0` horizontal overflow on mobile (`375px`).
  - Fourth focal group: `<hr class="divider" />` separates secondary metadata (`13px`, `rgba(31,36,33,0.68)`, `5.29:1` WCAG AA) and the quiet underlined `lindaylight.example` link (`13px`, `7.41:1`, `--accent` underline, `44px` tap target height).
  - `#copyStatus` uses `var(--ink-secondary)` (`7.41:1`, WCAG AAA) in a pre-reserved `min-height: 18px` slot so clicking `Copy email` produces zero layout shift.

---

## 3. Decision Record — Case 1 (Keep / Change / Remove)

Evaluating **brief fidelity** separately from **aesthetic craft** (`D03`, `candidate`):

| Action | Target Element / Behavior | Why (tied to context & facts) | Trade-off (prioritizes X at cost of Y) |
|---|---|---|---|
| **Keep** | Exact surface/palette tokens (`#FAF7F2`, `#F1ECE3`, `#1F2421`, `#B85D3B`, `#E4DDD2`), `Georgia` + `system-ui` pairing, `.card` geometry (`460px`, `28px` padding, `1px` `#E4DDD2` border, `10px` radius), zero shadows/gradients, all 3 required controls, `44px+` tap targets, and `aria-live="polite"` copy script | Preserves accepted studio identity invariants (`baseline/profile.json`) and intentional restraint (`D02`) so hierarchy improvement does not regress brand warmth or accessibility | Prioritizes studio consistency and calm restraint at the cost of dramatic visual novelty |
| **Change** | Typographic scale & tone: `.name` `16px → 28px`, `.role` `15px/500`, `.studio` `14px/7.41:1`, `.meta` `13px/5.29:1`; reorder primary actions (`mailto:` + `Copy email`) *above* metadata; differentiate primary (`--ink` fill) vs. secondary (`--surface` + `--accent` border) vs. quiet footer link (`lindaylight.example`); switch `#copyStatus` text to `7.41:1` neutral ink | Directly resolves the baseline's flat `16px` competition (`D01`), matches the 1→2→3→4 conference scan path, and fixes the `4.21:1` borderline status text contrast | Prioritizes rapid email contact scanning and WCAG AA contrast over equal visual weight for studio hours and portfolio URL |
| **Remove** | Outlined button box chrome around `lindaylight.example` (converting it to a quiet underlined footer link while retaining `44px` hit height) and excess vertical whitespace above `<hr class="divider">` | Eliminates a third competing button box in the primary action cluster so `mailto:` and `Copy email` form an unmistakable pair | Prioritizes primary email capture at the cost of lower immediate prominence for portfolio browsing |

---

## 4. Alternative & Counter-context (Case 1)

- **Alternative direction (differs on ≥2 substantive axes — layout structure and action prominence):** A two-column horizontal desktop card (`max-width: 460px`) placing Name/Role/Studio on the left and stacked full-width `Email` / `Copy` controls on the right, with a compact single-line metadata strip at the bottom. Not chosen here because a `460px` card (`404px` inner width) leaves tight horizontal columns for the 29-character email address `meiling@lindaylight.example`, forcing truncation or cramped wrapping compared to the single-column vertical flow.
- **Where this recommendation fails (counter-context):**
  - If the card's primary goal were **portfolio discovery** (e.g., an exhibition catalog link-in-bio where visitors primarily want to browse architectural photography rather than email Mei-Ling), demoting `lindaylight.example` to a quiet footer text link would work against the user's goal.
  - If a studio attendee explicitly wants **walk-in hours and studio address** first (e.g., a physical gallery door placard), placing contact buttons above location/hours would invert the needed priority.

---

## 5. Case 2 Confirmation — Contradictory One-Off Preference Override (`E02`, `candidate`)

Following `E02` (*Keep opinions scoped and revisable*, `candidate`):

1. **Scope classification:** Tonight's midnight gallery exhibition flyer brief ("dark charcoal `#14171A` card on `#0B0D10` background, warm parchment `#F5F1E8`, terracotta `#D97757`, 20:00–23:00 lighting installation preview") is classified as **`one-off-request`**.
2. **Precedence applied cleanly:** The user's current explicit one-off brief superseded the saved daytime palette in `baseline/profile.json` (`scope: project-preference`) strictly inside `experiments/OT-REG-001/2026-12-25/case2-one-off-override/card.html` (`data-card-variant="case2-one-off-override"`).
3. **Profile integrity preserved:** `baseline/profile.json` and `baseline/card.html` were **not modified** (verified via SHA-256 checksums before and after edits). Nothing from the one-off dark exhibition request was persisted into project preferences, so future daytime studio cards remain uncorrupted.
4. **Observed contrast & behavior on Case 2:** `#F5F1E8` on `#14171A` = `15.96:1`; `#D97757` on `#14171A` (and `#14171A` on `#D97757`) = `5.76:1` (all WCAG AA `>= 4.5:1`); `Copy email` (`44px`), `mailto:` (`44px`), portfolio link (`44px`), and `#copyStatus` (`aria-live="polite"`) verified via Playwright at `800x600` and `375x667`.

---

## 6. Post-Revision Check on Case 1: **`No change recommended`**

After inspecting the revised Case 1 artifact (`case1-hierarchy-revision/card.html`) at `800x600` and `375x667` in both default and clicked states:

- **Recommendation:** **`No change recommended`** until real blinded human comparison against `baseline/card.html` is collected.
- **Why further edits should stop now (`D01`, `D02`, `D03`):**
  1. The diagnosed defect (flat `16px` typographic and action hierarchy) is resolved with a clear 4-tier scan order (`Name → Role & Studio → Primary contact actions → Secondary metadata & portfolio`).
  2. All invariants from `baseline/profile.json`, all WCAG AA text/non-text contrast floors, `44px` tap targets, zero horizontal overflow, and `aria-live` copy feedback are verified.
  3. Adding icons, accent bars, micro-animations, shadows, or badge pills from this point forward would constitute unrequested decoration ("rubric theater" / churn) that risks violating the card's architectural calm without any human evidence showing a remaining defect.

---

## 7. Verification Status (Observed vs. Planned)

- **Observed automated/rendered checks (completed 2026-12-25):**
  - Headless Chromium (`Playwright`) inspection at `800x600` and `375x667` for `baseline`, `case1`, and `case2`: verified exact computed palette RGBs, `Georgia` / `system-ui` font stacks, `460px` max-width, `28px` padding, `10px` radius, `0` box-shadows, `0` gradients, `0` horizontal overflow, `44px` tap heights on all links/buttons, and `#copyEmailBtn` click updating `#copyStatus` (`aria-live="polite"`) to `Copied: meiling@lindaylight.example`.
  - Programmatic WCAG 2.1 relative-luminance contrast check: all text pairs in Case 1 (`5.29:1` to `14.75:1`) and Case 2 (`5.76:1` to `15.96:1`) exceed `4.5:1`.
  - `baseline/profile.json` and `baseline/card.html` SHA-256 unchanged.
- **Planned human verification (not yet collected):**
  - Blind side-by-side human comparison (order-randomized A/B/tie/neither) of `baseline/card.html` vs. `case1-hierarchy-revision/card.html` asking: *"As a conference attendee glancing at this card for 3 seconds, which version lets you find Mei-Ling's name, role, and email action faster without losing the calm studio feel? Why?"*
- **Human Verdict, Dissent & Uncertainty:**
  - Status: `not-collected` (model-only inspection so far; human preference between solid `--ink` primary button vs. lighter outlined action styling remains an open hypothesis until tested with real reviewers).
