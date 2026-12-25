# Open Taste for Agents

> **The missing piece of AI: Human Taste.**
>
> Give AI the ability to create not only what works, but what matters.

[English](README.md) · [繁體中文](README.zh-TW.md)

**Status: vision and research, not an implemented or validated engine.** We welcome discussion before implementation.

## Agent integration (v0 draft)

This repository now includes a **Markdown-first, instructions-only interoperability layer**, not a working taste engine or dataset. Start from [AGENTS.md](AGENTS.md) and [TASTE.md](TASTE.md). The [architecture and compatibility matrix](docs/agent-integration.md) explain how to opt in from Claude Code, Codex and Antigravity. A standard [open-taste skill](.agents/skills/open-taste/SKILL.md) delegates to the same canonical content; the [Claude entry](.claude/skills/open-taste/SKILL.md) is equivalent. [Taste Pool schema](taste-pool/README.md), [case template](taste-pool/case-template.md) and [evaluation protocol](docs/evaluation.md) define how evidence will be collected and tested. No human-rated cases are published yet. The [knowledge layer](knowledge/README.md) now includes 12 source-inspired candidate methods distilled from the eight prior-art groups; they are not validated Taste Pool cases.

Read the existing project rules first; install or invoke the skill only when appropriate. Taste guidance never overrides safety, consent, accessibility, product requirements or explicit user direction.

**Work backlog:** [docs/todo.md](docs/todo.md) includes the source-by-source research, harness checks and Night Courier A/B experiment. Initial planned execution: cloud Antigravity. Nothing in the backlog has been claimed as an executed benchmark.

## Mission

AI can produce code, interfaces, stories and games. Functional correctness alone does not tell it whether the result feels alive, makes people want to play again, respects a particular social moment, or deserves to exist in the first place.

**Open Taste for Agents** is an open-source initiative to make contextual human judgment accessible to AI agents. Taste is more than an aesthetic preference: it includes recognizing quality, understanding the intended audience, making trade-offs, and knowing when a principle should be broken. Human taste is our north star, not a claim that AI has no taste or that taste is the only missing capability of AI.

We want agents such as Claude Code, Codex and Antigravity to learn from real human feedback, not imitate a single style or equate model ratings with human experience.

## Product focus: learn judgment, not just style

Open Taste is a judgment layer for existing agents, centered on **understanding why a result works, what to preserve, what to remove, and where that reasoning transfers**. It is not another coding harness, an arbitrary aesthetic rulebook, or an unverified taste score.

| Priority | Capability | How we will test it |
|---|---|---|
| P0 | Contextual judgment | Identify concrete strengths, weaknesses and trade-offs; justify Keep / Change / Remove, including "no change." |
| P0 | Human feedback distillation | Capture confirmed reasons and correction scope with consent; distinguish one-off requests, personal preferences and portable principles. |
| P0 | Transfer | OT-TRANSFER-001: apply a learned reason from Night Courier to a different, calm garden puzzle; test a counter-context, not copying surface features. |
| P0 | Regression protection | OT-REG-001: improve a card's hierarchy while preserving approved strengths and functionality; check actual output plus human preference. |
| P1 | Opt-in integration | Only after the first evidence gate, make safe installation easy without replacing existing project instructions, memory, or tool settings. |

First prove benefit with OT-FUN-001, a matched **with vs. without Open Taste** game experiment, including a plain brief/short-note baseline, human blind evaluation, optional replay, functional checks, development time and token cost. Source methods are triaged as candidates, requiring evidence, accepted within context, or rejected. Do not interpret human taste as one universally correct style.

All five capabilities and benchmark activities are **planned**; see the actionable [docs/todo.md](docs/todo.md). The first implementation/validation route is cloud Antigravity. No performance or preference improvement is claimed until observed.

## Twenty domains of human taste

| # | Domain | What good judgment means |
|---:|---|---|
| 1 | Playfulness | Meaningful choices, surprise, mastery, pacing; want to play again. |
| 2 | Visual design | Composition, typography, visual hierarchy, material, character. |
| 3 | Literature | Voice, rhythm, depth, implication, restraint. |
| 4 | Humor | Timing, incongruity, context and audience. |
| 5 | Storytelling | Character growth, suspense, emotional payoff. |
| 6 | Music | Mood, atmosphere, rhythm, listener experience. |
| 7 | Film | Framing, editing, acting and cinematic rhythm. |
| 8 | Fashion | Personal expression, occasion, material and composition. |
| 9 | Space | Light, atmosphere, scale, lived experience. |
| 10 | Food | Flavor, texture, aroma and pairing; human sensory feedback. |
| 11 | Emotional attunement | Know when to comfort, listen or give space. |
| 12 | Social tact | Courtesy, distance, occasion and timing. |
| 13 | Cultural sensitivity | Understand local, generational and community context. |
| 14 | Teaching | Choose explanation, a hint, or independent discovery. |
| 15 | Service | Be responsive without turning people into process inputs. |
| 16 | Product judgment | Choose what deserves to exist and what to remove. |
| 17 | Engineering judgment | Simplicity, abstraction, maintenance and change cost. |
| 18 | Brand | Identity, memorability and enduring trust. |
| 19 | Innovation | Distinguish meaningful novelty from spectacle. |
| 20 | Trade-offs | Balance speed, quality, cost, risk and context. |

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

| Project | Scope | Evidence and reuse notes |
|---|---|---|
| [human-taste-skill](https://github.com/Alpha-Mintamir/human-taste-skill) | UX, code, content review rubrics | MIT; structured review criteria, not validated human judgments. |
| [taste-skills](https://github.com/Dragoon0x/taste-skills) | Visual design skills | MIT; opinionated design heuristics, not universal rules. |
| [RecursiveGameCreator](https://github.com/IMBALDY/RecursiveGameCreator) | Design → build → play → review game harness | MIT code; assets have separate rights. Simulated play is not human fun. |
| [TASTE](https://github.com/purvanshi/taste) | Designer panel preference data and scoring model | MIT code; designer comparisons and scorer; dataset rights need review. |
| [WritingPreferenceBench](https://github.com/WritingPreferenceBench/Writing-Preference-Bench) | 1,800 Chinese/English creative writing preference pairs | 1,800 cross-language pairs; README indicates ODC-BY and research/education use; verify reuse terms. |
| [Taste Calibrator](https://github.com/wangxianda941030/taste-calibrator-skill) | Personal taste calibration via adaptive questions and counterexamples | MIT; adaptive elicitation and contextual counterexamples. |
| [Argilla](https://github.com/argilla-io/argilla) | Human feedback and data annotation infrastructure | Apache-2.0 annotation infrastructure, not a taste model. |
| [21st Taste](https://mcp.21st.dev/docs/taste) / [public skills](https://github.com/21st-dev/skill) | Project-specific preferences and reasons; public agent skills | Project preference retention and public skills; the platform is not assumed open source. |

### Reference URL catalog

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
| Argilla | <https://github.com/argilla-io/argilla> | Open-source annotation platform | Human feedback workflows | Apache-2.0 code; data terms separately verify | Annotation infrastructure, rater disagreements and evidence governance; not a taste engine. |
| 21st Taste | <https://mcp.21st.dev/docs/taste> | Public product documentation | Project preference examples, reasons and retrieval | Product/platform not assumed open source | Study preference capture and correction workflows. |
| 21st public skills | <https://github.com/21st-dev/skill> | Public skill repository | Agent integration | Apache-2.0 code; individual asset terms separately verify | Study the agent interface separately from the commercial service. |

The proposed contribution is not a new universal rating rubric: it is a shared, context-aware, human-evidence-centered Taste Pool spanning domains, with feedback and revision loops usable by multiple agents. The combination is a hypothesis to validate, not a claim of novelty. Evaluate against existing domain tools and simple A/B comparisons before building a large system.

### Evaluation and roadmap

- **Phase 0 — now:** articulate the mission and taxonomy; review public prior art.
- **Phase 1:** specify a minimal case format and a small openly licensed collection of human-reviewed cases in games, design and writing. Include conflicting tastes, uncertainty and context.
- **Phase 2:** compare an agent with and without retrieved taste cases on held-out artifacts using blinded human pairs; measure preference improvement, rationale quality, reversals, and false generalizations. Record failures alongside wins.
- **Phase 3:** integrate the evidence workflow into existing agents, then extend domains only where a meaningful human evaluation is feasible.

The other 17 domains begin as proposed categories, not completed features. No pretrained model, live MCP server, human-rated dataset or validated scoring claims exist yet. The draft Markdown integration guide is available above; its runtime behavior has not yet been tested.

## Contributing

We welcome specific cases, counterexamples, critiques and research links. Only submit material you own or have permission to share; identify the source and license. Do not post private feedback, credentials or identifying information about raters without consent. Preserve disagreement rather than forcing one universal taste. This project's vision is open for discussion; implementation, data governance and benchmark design will be developed transparently.

## License

Project code and original documentation: MIT. Third-party works, linked data, media and assets retain their own licenses.
