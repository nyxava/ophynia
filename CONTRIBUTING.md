# Contribute to Ophynia

## ⬡ Score a problem in your field

This is what the project needs most. No code required.

1. Choose a problem you know well.
2. Answer the 36 questions yourself, from 0 to 5, **before** running Ophynia. The scales are in the [README](README.md#-the-36-measures).
3. Run Ophynia on the same problem.
4. [Open an issue](https://github.com/nyxava/ophynia/issues/new) with both sets of scores, the search used, and the questions where you disagree most.

## ■ Improve a measure

Questions, scales and thresholds are all in [`hexagon.js`](hexagon.js). In your pull request, say what the current measure gets wrong, with an example.

A good measure is one that two experts would score within one point of each other. A high score must always be favourable.

## ● Change the code

- No dependencies, and the same `agent.js` must run in a browser and in Node 18.
- Run `node --test test.mjs` before you send a pull request.
- Never commit an API key.

## ★ Report a problem

Include the theme, the search shown with the result, and the exported JSON. It never contains your keys.
