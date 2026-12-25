# Game experience: candidate methods

Evidence status: source-described methods; our proposed transfer has not been tested.

## G01 — Learn from behavior, not feature counts
**Source:** [RecursiveGameCreator](https://github.com/IMBALDY/RecursiveGameCreator#overview) describes a four-role development cycle in which programmatic player policies produce gameplay trajectories; reviews also consider visual output and preferences.

**Proposed procedure:** Freeze a playable baseline and the intended moment of enjoyment. Observe several reproducible trajectories: player decision → available alternatives → outcome → feedback. Mark where the player has a consequential choice, when they wait without agency, and when failure teaches nothing. Change one mechanism, then replay under the same conditions. Let real players decide whether it feels better.

**Example (synthetic, not evidence):** In a cooperative puzzle, compare waiting for AI assistance with choosing when to request it. Measure whether a player can explain the decision and voluntarily asks for another round, not just whether the level was completed.

**Limit:** A scripted agent may excel at reaching goals yet miss boredom, surprise and social play. Do not equate a higher win rate or repeat policy coverage with fun.

## G02 — Protect the good baseline
**Source:** [RecursiveGameCreator quick start](https://github.com/IMBALDY/RecursiveGameCreator#run-recursive-refinement) retains the current validated game unless a candidate passes configured checks and is preferred in both presentation orders.

**Proposed procedure:** Keep a reversible champion and a challenger. Verify both work first; swap anonymous A/B order across real reviewers and preserve ties, regressions and negative reports. Adopt a challenger only when the desired experience improves without unacceptable regression. Stop on a predetermined round and resource budget.

**Limit:** Requiring unanimous reviewer agreement would suppress diverse taste; keep subgroup judgments and disagreement instead of treating one comparison as a universal verdict. No repeated testing until a favored version wins.

**Acceptance to try:** Same playable task, same controls, equal testing time; record behavior and human preference separately. Neither method has yet been evaluated in this project.
