<div align="center">

<a href="https://nyxava.github.io/ophynia/"><img src="banner.svg" alt="Ophynia: how ready is a scientific problem? 6 criteria, 36 questions, one hexagon" width="100%"></a>

**An open source agent that builds problem–measure matrices for science**

[![Tests](https://github.com/nyxava/ophynia/actions/workflows/test.yml/badge.svg)](https://github.com/nyxava/ophynia/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-150732)](LICENSE)
![Node 18 or later](https://img.shields.io/badge/node-18%2B-150732)
![No dependencies](https://img.shields.io/badge/dependencies-0-150732)

**[Try it in your browser](https://nyxava.github.io/ophynia/)** · [Method](#-method) · [The 36 measures](#-the-36-measures) · [Validation](#-validation) · [Limits](#-limits) · [Contribute](CONTRIBUTING.md)

</div>

Before months of work go into a scientific problem, someone has to judge whether it is ready to be worked on. Is there enough literature? Can it be simplified? Is there data? Who would use the result? The answers are usually scattered, and rarely written down in a form that allows two problems to be compared.

Ophynia asks the same 36 questions of every problem, shows where each answer comes from, and puts the results side by side in one matrix.

## ⬡ The hexagon

<img src="hexagon.svg" alt="The 6x6 hexagon: literature, simplicity, sources, applicability, opportunities and framework, each with six questions" width="100%">

Six criteria, six questions each. Every question gets a score from 0 to 5, and a high score is always favourable.

## ■ Example

Real output for the search `photodynamic therapy photosensitizer`, run on 24 December 2026 without an AI key:

| | Question | Score | Calculated from OpenAlex |
|---|---|:---:|---|
| 1.1 | Does it exist? | **5** | 26,486 publications |
| 1.2 | The quantity and score of sources | **5** | 1,977 reviews. 18% of the works are among the 10% most cited of their field and year |
| 1.4 | How was the evolution? | **3** | 5,267 papers in 2023–2025, +23% on the three years before. All science: +15% |
| 3.1 | Is there data? | **4** | 48 datasets |
| 3.2 | Can we access the sources and reuse them? | **2** | 40% open access |
| 3.4 | Who are the experts? | **5** | 200 or more institutions |

The same run found 132 systematic reviews or meta-analyses, 197 clinical trials and 327 patents, and left out 17 retracted works.

Data alone answers these 6 questions. The other 30 need judgment, and are answered by a panel of three AI assessors from the publications, trials and patents found.

## ★ Quick start

**In a browser.** Open **[nyxava.github.io/ophynia](https://nyxava.github.io/ophynia/)** and write a theme. Add your own [Claude API key](https://platform.claude.com) for all 36 questions. Your Anthropic account is charged. The page then makes about 20 calls to Claude per theme. The key is sent only to Anthropic, stays in the open tab and is never saved.

**From the command line.** Node 18 or later, nothing to install.

```bash
git clone https://github.com/nyxava/ophynia.git && cd ophynia

# 6 questions, no key
node cli.mjs "photodynamic therapy photosensitizer" --data-only

# all 36 questions
export ANTHROPIC_API_KEY=...
node cli.mjs "light-activated drugs to treat small skin tumours" --xlsx matrix.xlsx > report.md
```

| Option | Effect |
|---|---|
| `--data-only` | Answers the 6 calculated questions only |
| `--quick` | One assessor instead of three: 8 calls to Claude instead of 20 |
| `--xlsx file.xlsx` | Also writes the coloured Excel workbook |
| `--query "keywords"` | Uses your search instead of the agent's |
| `--model id` | `claude-sonnet-5-6` (default), `claude-opus-5-6` or `claude-haiku-5-5` |
| `--json`, `--ris` | Returns structured data, or the references for Zotero and EndNote, instead of a report |

Set `OPENALEX_API_KEY` (free) to run more searches per day.

**In Excel.** Download one coloured workbook per theme (6x6 matrix, details, gaps, sources, protocol), or one for all your themes. Averages are live formulas, so they follow if you change a score.

**In your own code.**

```js
import { assess } from './agent.js';

const result = await assess('hydrogen storage in porous materials', { claudeKey });
result.score;                 // overall score, 0 to 5, or null
result.criteria[0].answers;   // score, range, confidence, reason and quotes of each answer
```

## ● Method

```mermaid
flowchart LR
  T([Theme]) --> P[Plan<br/>problem, two searches]
  P --> G[Gather<br/>papers, trials, patents]
  G --> M[Measure<br/>6 questions, from data]
  G --> A1[Methodologist]
  G --> A2[Field scientist]
  G --> A3[Translation expert]
  A1 --> V[Verify<br/>every quote, word for word]
  A2 --> V
  A3 --> V
  M --> R[Review<br/>conflicts and gaps]
  V --> R
  R --> O([Hexagon and matrix])
```

**Evidence.** Up to 57 publications from OpenAlex: the most relevant, systematic reviews and meta-analyses, the most cited reviews, the most recent, and those found with a second wording. Up to 10 trials from ClinicalTrials.gov and 5 patents from Europe PMC (life sciences only). Retracted works are left out and counted.

**Three assessors, working alone.** A methodologist, a field scientist and a translation expert each answer the 30 open questions without seeing the others. The score is their median, and is given only when at least two of them could answer. Their lowest and highest scores are always shown.

**Quotes checked word for word.** An assessor must quote the title or abstract that supports a score. The code, not the AI, looks for the quote in the text that was retrieved. If it is not there, it is rejected. A final review then looks for quotes that do not support the reason given.

**Where a score comes from.**

| Basis | Meaning |
|---|---|
| ■ Measured | Calculated from publication data with fixed thresholds |
| ⬡ Sourced | Judged by AI, with at least one verified quote you can open |
| ○ Judgment | Judged by AI from general knowledge, with no source |
| · Not assessed | Left empty, because an empty answer is better than a guess |

**Confidence follows fixed rules.** It is never the AI's own opinion.

| Confidence | Rule |
|---|---|
| High | Measured, or assessors within one point and at least two verified sources |
| Medium | Assessors within one point and one verified source. The best possible in quick mode |
| Low | No verified source, or assessors more than one point apart |

**How scores add up.** A criterion is the average of its answered questions, and needs at least 3. The overall score is the average of the six criteria, and needs all six. It comes with a range: the lowest and highest overall score when one criterion is left out. All weights are equal.

**Repeatable.** Every result records the searches, databases, model, date, agent version and a fingerprint of the measures. AI answers can still vary from one run to the next.

**Thresholds of the calculated scores.** The score is the number of steps reached.

| Question | 1 | 2 | 3 | 4 | 5 |
|---|:---:|:---:|:---:|:---:|:---:|
| 1.1 Publications | 1 | 10 | 100 | 1,000 | 10,000 |
| 1.2 Reviews | 1 | 3 | 10 | 30 | 100 |
| 1.2 Share among the 10% most cited | 2.5% | 5% | 10% | 15% | 20% |
| 1.4 Growth relative to all science | 0.5 | 0.8 | 0.95 | 1.1 | 1.5 |
| 3.1 Datasets | 1 | 3 | 10 | 30 | 100 |
| 3.2 Open access share | 15% | 40% | 60% | 80% | 95% |
| 3.4 Institutions | 1 | 5 | 20 | 50 | 200 |

Question 1.2 is the average of its two rows. Citations are compared within the same field and year, so 10% is the world average. In question 1.4, the growth over three full years is divided by the growth of all science, because science as a whole grows too. It is left empty when there are too few publications to show a trend.

## ⬡ The 36 measures

■ calculated from data · ⬡ judged by AI, with sources where they exist

<details>
<summary><b>1. Literature identified</b></summary>

| | Question | 0–1 | 2–3 | 4–5 | |
|---|---|---|---|---|:---:|
| 1.1 | Does it exist? | Fewer than 10 publications | 10 to 999 publications | 1,000 publications or more | ■ |
| 1.2 | The quantity and score of sources | No review, few highly cited works | Some reviews, citation impact near the world average | Many reviews, citation impact above the world average | ■ |
| 1.3 | Was it used in any public use (application)? | No known use outside the lab | Pilots, trials or limited use | Established products, practices or policies | ⬡ |
| 1.4 | How was the evolution? | Losing ground compared with science as a whole | Following science as a whole | Growing faster than science as a whole | ■ |
| 1.5 | What was used to confirm the results? Is the score reliable? | Isolated or unreplicated results | Several studies, mixed methods or small samples | Large, replicated or synthesised evidence | ⬡ |
| 1.6 | What can we suggest as partial or full annexes to what exists? | No clear addition can be named | Possible additions, loosely defined | Specific, documented additions to make | ⬡ |

</details>

<details>
<summary><b>2. Possibility to simplify the problem</b></summary>

| | Question | 0–1 | 2–3 | 4–5 | |
|---|---|---|---|---|:---:|
| 2.1 | Can we simplify the question and split it? | Parts cannot be separated | Can be split, with strong links between parts | Splits into independent, testable parts | ⬡ |
| 2.2 | How many variables really matter? | Unknown or too many to control | Main factors known, some uncertain | A few dominant factors, well identified | ⬡ |
| 2.3 | Is there a simpler model to test it? | No usable model | Models exist with known limits | Accepted, accessible models | ⬡ |
| 2.4 | Can it be explained simply? | No agreed definition | Clear to specialists | Clear to a non-specialist in one sentence | ⬡ |
| 2.5 | What do we lose when we simplify it? | The result would no longer be valid | Losses are real but partly known | Losses are small and well documented | ⬡ |
| 2.6 | Which part should we solve first? | No obvious starting point | Several candidates, no clear priority | One clear first step with high impact | ⬡ |

</details>

<details>
<summary><b>3. Research sources existence</b></summary>

| | Question | 0–1 | 2–3 | 4–5 | |
|---|---|---|---|---|:---:|
| 3.1 | Is there data? | No dataset, or one or two | 3 to 29 datasets indexed | 30 datasets or more indexed | ■ |
| 3.2 | Can we access the sources and reuse them? | Less than 40% is open access | 40% to 79% is open access | 80% or more is open access | ■ |
| 3.3 | Which methods and tools already exist? | Methods must be invented | Methods exist but need adapting | Standard methods and tools are available | ⬡ |
| 3.4 | Who are the experts? | Fewer than 5 institutions | 5 to 49 institutions | 50 institutions or more | ■ |
| 3.5 | Are the sources reliable and up to date? | Old, contested or unclear origin | Mixed quality or age | Recent, traceable and consistent | ⬡ |
| 3.6 | Which sources are still missing? | Essential sources are missing | Useful sources are missing | Only minor sources are missing | ⬡ |

</details>

<details>
<summary><b>4. Visibility on applicability</b></summary>

| | Question | 0–1 | 2–3 | 4–5 | |
|---|---|---|---|---|:---:|
| 4.1 | Who needs it? | No identified user | Users identified, need not measured | Clear users with a documented need | ⬡ |
| 4.2 | Where can it be used in practice? | No realistic setting | Possible settings, untested | Defined settings, already tested | ⬡ |
| 4.3 | How close is it to being used in real life? | Idea or basic principle | Prototype or trial stage | Ready for use or already in use | ⬡ |
| 4.4 | Which rules apply? | Rules unknown or blocking | Rules known, path is long | Clear path, already followed by others | ⬡ |
| 4.5 | Can it work at a larger scale, and at what cost? | Not scalable, or cost unknown | Scalable with major effort or cost | Scaling shown at an acceptable cost | ⬡ |
| 4.6 | What could stop people from using it? | Major barriers with no answer | Barriers known, partly manageable | Few barriers, or answers exist | ⬡ |

</details>

<details>
<summary><b>5. Opportunities and challenges identified</b></summary>

| | Question | 0–1 | 2–3 | 4–5 | |
|---|---|---|---|---|:---:|
| 5.1 | What can we gain? | Little or unclear gain | Useful gain in one area | Large, documented gain | ⬡ |
| 5.2 | What are the main obstacles today? | Blocking or unknown obstacles | Known obstacles, partial solutions | Known obstacles with solutions under way | ⬡ |
| 5.3 | Who else is working on this problem? | No room left, or nobody to learn from | Active field, position unclear | Active field with a clear space to fill | ⬡ |
| 5.4 | Is it the right time? | Too early or too late | Some favourable signs | Recent tools, demand or policy make it timely | ⬡ |
| 5.5 | How likely and how serious are the risks? | Serious and likely, or unknown | Moderate, partly controlled | Limited, or well controlled | ⬡ |
| 5.6 | Do the gains outweigh the challenges? | Challenges dominate | Balanced or uncertain | Gains clearly dominate | ⬡ |

</details>

<details>
<summary><b>6. Possibility to create a clear framework with a gaps bridge</b></summary>

| | Question | 0–1 | 2–3 | 4–5 | |
|---|---|---|---|---|:---:|
| 6.1 | What do we know? | Few confirmed facts | A base of facts with open debates | A solid, shared base of facts | ⬡ |
| 6.2 | Where are the gaps, and what causes them? | Gaps are not identified | Gaps listed, causes unclear | Gaps and causes are documented | ⬡ |
| 6.3 | What can bridge each of these gaps? | No known way to bridge them | Ideas for some gaps | A concrete way for each main gap | ⬡ |
| 6.4 | What are the steps? | Steps cannot be defined yet | Main steps known, order uncertain | Clear, ordered steps | ⬡ |
| 6.5 | How will we know that it works? | No indicator | Indicators without agreed thresholds | Accepted indicators and thresholds | ⬡ |
| 6.6 | Can others reuse it and improve it? | Hard to reproduce | Reusable with effort | Documented, open and reproducible | ⬡ |

</details>

To adapt Ophynia to your field, edit [`hexagon.js`](hexagon.js). It holds every question, scale and threshold.

## ⬡ Validation

Ophynia includes what is needed to test it against people.

1. On the [page](https://nyxava.github.io/ophynia/), select **I am an expert: let me score too** and answer before running the assessment. The comparison is then blind.
2. Run the assessment. The page shows the agreement at once.
3. Download the data (JSON) of each theme, then pool them:

```bash
node validate.mjs results/*.json
```

It reports the share of scores within one point, the mean error, the bias and the quadratic weighted kappa, by criterion, and lists the measures to revise first.

## ■ Limits

- **Not validated yet.** The measures and thresholds are a first version. They have not been compared with expert scores.
- **AI scoring is new.** It is covered by automated tests with simulated answers, and still needs testing on real themes.
- **Keywords matter.** Counts depend on the search. It is shown with each result so that you can check and change it.
- **Abstracts only.** The assessors read titles and abstracts, not full articles.
- **One family of models.** The three assessors have different roles but use the same AI model, so they can share the same blind spots. Their agreement is not proof.
- **Coverage.** OpenAlex is broad but incomplete. Patents cover the life sciences only.
- **A low score is not a verdict.** It can mean that a problem is new, not that it is unimportant.

## ★ Roadmap

- [x] Six criteria and 36 questions
- [x] Agent, web page and command line
- [ ] First set of themes assessed with all 36 questions
- [x] Panel of assessors, verified quotes and validation tools
- [ ] Comparison with scores given by domain experts
- [ ] Weights by field

## ● Project files

| File | Role |
|---|---|
| [`hexagon.js`](hexagon.js) | Questions, scales and thresholds |
| [`agent.js`](agent.js) | The agent, shared by the browser and Node |
| [`index.html`](index.html), [`app.js`](app.js) | Web page |
| [`xlsx.js`](xlsx.js) | Coloured Excel workbooks |
| [`cli.mjs`](cli.mjs) | Command line |
| [`validate.mjs`](validate.mjs) | Agreement with experts |
| [`test.mjs`](test.mjs) | Tests, with no network and no key |
| [Slides (PDF)](ophynia-presentation.pdf), [PowerPoint](ophynia-presentation.pptx) | Presentation of the six criteria |

## ⬡ Contribute

The most useful contribution is expertise. If you know a field well, [score one of its problems](CONTRIBUTING.md) and compare your answers with Ophynia's.

## ■ Citation and license

To cite Ophynia, use **Cite this repository** in the sidebar. Code under the [MIT license](LICENSE). Publication data from [OpenAlex](https://openalex.org) (CC0).
