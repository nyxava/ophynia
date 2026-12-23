# Contribute to Ophynia

## ⬡ Score a problem in your field

This is what the project needs most. No code required.

1. Choose a problem you know well.
2. On the [page](https://nyxava.github.io/ophynia/), select **I am an expert: let me score too** and answer the 36 questions **before** running the assessment.
3. Run it, then download the data (JSON). It holds both sets of scores.
4. [Open an issue](https://github.com/nyxava/ophynia/issues/new) with the file, and say where you disagree most.

## ■ Improve a measure

Questions, scales and thresholds are all in [`hexagon.js`](hexagon.js). In your pull request, say what the current measure gets wrong, with an example.

A good measure is one that two experts would score within one point of each other. A high score must always be favourable.

## ● Change the code

- No dependencies, and the same `agent.js` must run in a browser and in Node 18.
- Run `node --test test.mjs` before you send a pull request.
- Never commit an API key.

## ★ Report a problem

Include the theme, the search shown with the result, and the exported JSON. It never contains your keys.
