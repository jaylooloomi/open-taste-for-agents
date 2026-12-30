<h1 align="center">Open Taste for Agents</h1>

<p align="center">
  <b>The missing piece of AI: human taste.</b><br>
  Help your AI agent judge what to keep, change and remove, and explain why.<br>
  A Markdown skill for reviewing games, visual design and writing. No service or API key of its own.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="license MIT"></a>
  <img src="https://img.shields.io/badge/status-research%20preview-lightgrey" alt="status research preview">
  <img src="https://img.shields.io/badge/Claude%20Code-skill-D97757" alt="Claude Code skill">
  <a href="tests"><img src="https://img.shields.io/badge/tests-8%20passing-brightgreen" alt="tests 8 passing"></a>
  <a href="README.zh-TW.md"><img src="https://img.shields.io/badge/lang-繁體中文-green" alt="繁體中文"></a>
</p>

<p align="center">
  <img src="docs/hero-before-after.png" width="900" alt="Three versions of one contact card. Before: every line has the same weight. Revised: the name stands out and 13 of 13 accepted traits are kept. Blocked: a neon version with a bigger name that broke 10 of 13 traits.">
</p>

<p align="center"><sub>Real screenshots from <a href="experiments/OT-REG-001/2026-12-25/REPORT.md">one of our experiments</a>. The traits were checked automatically. People have not rated these versions yet.</sub></p>

<p align="center"><a href="#try-it">Try it</a> · <a href="#what-we-have-learned-so-far">Results so far</a> · <a href="#contributing">Contribute a case</a></p>

An agent can make a card that works and still give every line the same weight. Ask it to improve the card, and it may make the name bigger while losing the parts you liked.

Open Taste gives the agent a review process: understand the audience, look at the real result, make a small change, and protect what already works. "No change recommended" is a valid answer.

> **Research preview.** The review process works today. We have not shown that people prefer the results: **0 human verdicts** have been collected so far.

## Try it

You need Git and an agent such as Claude Code.

```sh
git clone https://github.com/jaylooloomi/open-taste-for-agents
cd open-taste-for-agents
claude
```

Then paste this:

```text
Use the open-taste skill to review experiments/OT-REG-001/2026-12-25/baseline/card.html.
Tell me what to keep, change and remove, and why. Do not edit any files.
```

In our test run, Claude Code found that the name, role and details all used 16px text, suggested a larger name, and listed the colors and spacing worth keeping. It also reported that no human-reviewed cases exist yet. Your wording will vary.

To use it in your own project, follow the [manual setup](docs/agent-integration.md). There is no one-command installer.

## What it helps with

| Area | Questions the agent works through |
| --- | --- |
| **Games** | Are the choices meaningful? Where is the player just waiting? |
| **Visual design** | What should people notice first? Which details deserve to stay? |
| **Writing** | Does the voice fit the reader? What can be left unsaid? |

It is not meant for routine coding. Your instructions, accessibility, safety and correctness always come before taste.

## How it works

1. **Set the context.** Who is it for, how should it feel, and what must not change?
2. **Look at the real thing.** The agent separates what it can see from what it assumes.
3. **Pick a relevant method.** There are [12 candidate methods](knowledge/README.md), drawn from [8 public sources](knowledge/sources.md).
4. **Suggest a small change.** Each review covers what to keep, change and remove, with the reason and when the advice would fail.
5. **Ask a person.** Human feedback decides whether a change was really better.

The full process is in [TASTE.md](TASTE.md).

## What we have learned so far

These are small, automated checks from 2026-12-25, not evidence of human preference.

| Experiment | What happened |
| --- | --- |
| [Independent authors, same time limits](experiments/controlled/README.md) | Across 100 briefs, Open Taste won 43 majorities and the control won 40. Judges split 214–213 with 73 ties. One author per arm and unequal time used limit causal conclusions. |
| [100 paired works](experiments/studio/README.md) | Five blinded Codex judges preferred the revision by majority in 87 of 100 comparisons. This measures model preference after editing. The effect of the kit alone remains unknown. |
| [Protecting a good design](experiments/OT-REG-001/2026-12-25/REPORT.md) | The revised card kept 13 of 13 accepted traits. A deliberately bad version broke 10 and was blocked. |
| [Making a small game](experiments/OT-FUN-001/2026-12-25/REPORT.md) | Open Taste found long waits at shortcut gates in its own first version and cut them by 40%. It also took 35% longer than using no guidance and left a scrolling problem on mobile. |
| [Moving to a new context](experiments/OT-TRANSFER-001/2026-12-25/REPORT.md) | The second game fit on one mobile screen, but took almost twice as long to make as the version without guidance. |

In Studio, search by displayed ID (e.g. `001`) or filter by author score change. Unsaved preferences stay in memory until reload or close. Save to keep them in this browser.

In the game test, a 39-word style note gave a cleaner mobile screen than Open Taste did. We have no evidence yet that Open Taste beats a short, well-written note. That is the next question to answer.

## Compatibility

| Agent | Status |
| --- | --- |
| Antigravity (cloud) | Tested live on 2026-12-25 |
| Claude Code | Tested live on 2026-12-26 with one design review (v2.1.357, Windows) |
| Codex | Files checked. Not yet tested live. |

The optional tools run on Python with no extra packages:

```sh
python tools/validate_kit.py
python -m unittest discover -s tests
python tools/retrieve_taste.py --domain visual-design --query "business card"
```

## Where this is going

The goal is a **Taste Pool**: an open collection of real human judgments that agents can look up. Each case records which version people chose, why, who it was for, and who disagreed. It is empty today, and we will not fill it with invented votes.

1. Collect blind comparisons from real people for the existing experiments.
2. Publish a small set of cases for games, design and writing.
3. Test whether agents do better with those cases than without them.

See the [task list](docs/todo.md) and [evaluation plan](docs/evaluation.md).

<details>
<summary><b>The 20 areas of taste we would like to explore</b></summary>

<br>

Games, visual design and writing come first. The rest are ideas, not features.

| Area | What good judgment means |
| --- | --- |
| Playfulness | Meaningful choices, surprise, mastery and pacing |
| Visual design | Composition, typography, hierarchy and character |
| Literature | Voice, rhythm, depth and restraint |
| Humor | Timing, contrast and audience |
| Storytelling | Character growth, suspense and payoff |
| Music | Mood, atmosphere and rhythm |
| Film | Framing, editing and acting |
| Fashion | Expression, occasion and material |
| Space | Light, scale and lived experience |
| Food | Flavor, texture, aroma and pairing |
| Emotional attunement | When to comfort, listen or give space |
| Social tact | Courtesy, distance and timing |
| Cultural sensitivity | Local, generational and community context |
| Teaching | When to explain, hint or let someone discover |
| Service | Being responsive without treating people as inputs |
| Product judgment | What deserves to exist and what to remove |
| Engineering judgment | Simplicity, maintenance and the cost of change |
| Brand | Identity, memorability and trust |
| Innovation | Telling useful novelty from spectacle |
| Trade-offs | Balancing speed, quality, cost and risk |

</details>

## Related projects

Open Taste learns from [human-taste-skill](https://github.com/Alpha-Mintamir/human-taste-skill), [taste-skills](https://github.com/Dragoon0x/taste-skills), [RecursiveGameCreator](https://github.com/IMBALDY/RecursiveGameCreator), [TASTE](https://github.com/purvanshi/taste) ([paper](https://arxiv.org/abs/2605.20731)), [WritingPreferenceBench](https://github.com/WritingPreferenceBench/Writing-Preference-Bench), [Taste Calibrator](https://github.com/wangxianda941030/taste-calibrator-skill), [Argilla](https://github.com/argilla-io/argilla) and [21st Taste](https://21st.dev/docs/taste) ([skills](https://github.com/21st-dev/skill)).

The [source notes](knowledge/sources.md) cover what we took from each, what we left out, and the license terms. We have not reproduced their reported results.

## Contributing

The most useful contribution is a real comparison: two versions, which one people preferred, and why. Disagreement is welcome. Start with the [case template](taste-pool/case-template.md).

Share only work you own or have permission to use, and leave out private or identifying details.

## License

[MIT](LICENSE). You can use, change and sell work based on this project's code and original documentation, as long as you keep the copyright and license notice. Linked projects, data and media keep their own licenses.
