<div align="center">

<picture>
<source media="(prefers-color-scheme: dark)" srcset="logo-white.svg">
<img src="logo-black.svg" alt="Ophynia logo: six identical shapes turning around the center of a hexagon" width="140">
</picture>

# Ophynia

**An agent that develops problem–measure matrices for science**

★ · ⬡ · ■ · ⬡ · ★

</div>

## ★ What it does

Ophynia assesses scientific **problems** against six criteria, the corners of a **hexagon**, and lays the results out as a **matrix**: one problem per row, one criterion per column.

## ⬡ The hexagon

<div align="center">

<img src="hexagon.svg" alt="Hexagon with six criteria: literature identified, possibility to simplify the problem, existence of research sources, visibility on applicability, opportunities and challenges identified, possibility to create a clear framework that bridges gaps" width="700">

</div>

| | Criterion | Question it asks |
|:---:|---|---|
| 1 | **Literature identified** | Has the published work on this problem been found? |
| 2 | **Possibility to simplify the problem** | Can it be broken down into something simpler? |
| 3 | **Existence of research sources** | Are there sources to work from? |
| 4 | **Visibility on applicability** | Is it clear where and how a solution would be used? |
| 5 | **Opportunities and challenges identified** | Are the potential gains and the obstacles known? |
| 6 | **Possibility to create a clear framework that bridges gaps** | Can a structured approach connect what is known to what is missing? |

## ■ The matrix

| Problem | 1 | 2 | 3 | 4 | 5 | 6 |
|---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Problem 1** | · | · | · | · | · | · |
| **Problem 2** | · | · | · | · | · | · |

<sub>Empty template. Columns 1 to 6 are the criteria above. The agent fills it in, one row per theme.</sub>

## ★ The agent

Ophynia is a 6x6 hexagon: six criteria, six questions each, so 36 scores from 0 to 5.

1. **Plan.** It turns a theme into a research problem and search keywords.
2. **Gather.** It searches publications in [OpenAlex](https://openalex.org), and clinical trials in the command line version.
3. **Measure.** It calculates the 6 answers that data can give, such as the number of publications or their evolution.
4. **Score.** Claude answers the 30 other questions, criterion by criterion. It can leave a question unanswered.
5. **Check.** References that do not exist are removed. A second pass looks for scores that their sources do not support.

Every score says where it comes from:

■ calculated from publication data<br>
⬡ supported by the sources listed<br>
○ AI judgment, with no source<br>
· not assessed

### Use it in a browser

The page needs no installation, but it must be served, not opened as a file:

```
python3 -m http.server
```

Then open http://localhost:8000. Without a key it answers 6 questions. With your own [Claude API key](https://platform.claude.com) it answers all 36, and your Anthropic account is charged. Keys stay in the open tab and are never saved.

### Use it from the command line

Node 18 or later, no dependencies.

```
export ANTHROPIC_API_KEY=...
export OPENALEX_API_KEY=...   # optional, free
node cli.mjs "light-activated drugs to treat small skin tumours" > report.md
```

Options: `--data-only`, `--json`, `--query "keywords"`, `--model claude-opus-5-6`.

### Change the questions or the scale

Everything is in [`hexagon.js`](hexagon.js): the questions, what earns a low, middle or high score, and the thresholds. Run `node --test test.mjs` after a change.

### Limits

- The measures are a first version and have not been validated against expert scores.
- Publication counts depend on the search keywords. Check the search shown with each result.
- Claude reads titles and abstracts, not full articles.
- A low score can mean a problem is new, not that it is unimportant.

## ★ Presentation

[View the slides (PDF)](ophynia-presentation.pdf) · [Download the PowerPoint](ophynia-presentation.pptx)

## ● Status

■ Six criteria of the hexagon: done<br>
■ Measures for each criterion: first version<br>
■ Scoring scale and overall score: first version<br>
■ Agent: first version<br>
□ Validation against expert scores

## ■ License

[MIT](LICENSE)
