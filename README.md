# likspacex

小工具. The first one is **Lantern Tab (灯笼账)**, a tip calculator that hangs the tab from a paper lantern. The lantern brightens as the tip goes up, and the red seal on the receipt changes with it.

Built for **MLH Global Hack Week: Open Source Week** (Challenge 1: Build a Mini App with Grok Build) using Grok Build.

![Lantern Tab splitting an $86.40 bill at 18% between 3 people: tip $15.55, total $101.95, $33.98 each](screenshot.png)

## Run it

There is no build step and the page does not call the network. Open `index.html` in a browser.

From this folder you can also serve the files:

```bash
python3 -m http.server
```

Then visit the URL it prints.

A finished calculation is kept in the URL hash, for example `#86.40/18/3`, so a refresh opens the same tab. GitHub Pages can serve this repository as-is from the branch root (`/`). No workflow is required. An empty `.nojekyll` file is included so Pages serves the files directly.

## What it calculates

- **Bill** (账单), **tip** (小费), and **people** (人数).
- Quick tips are 10%, 15%, 18%, and 20%. Any custom tip from 0 to 100 works too, including values like `12.5`.
- **Tip**, **total**, and the **per-person** amount update as you type.
- Empty fields wait, and the totals stay blank. Negatives, words, a tip above 100, a bill of $1,000,000 or more, zero people, fractional people, and more than 100 people show an error instead of a number.
- Amounts are whole cents, rounded half up. The per-person share is the total divided by the number of people, then rounded half up. When those shares do not add back to the total exactly, the receipt says it rounded to the cent.

Try `$86.40`, `18%`, and `3` people. The receipt shows a `$15.55` tip, a `$101.95` total, and `$33.98` each.

Labels are English with Simplified Chinese.

## Tests

`calc.js` is the math, with no dependency on the page. `script.js` calls it, and so does `test.js`. From the repository root:

```bash
node test.js
```

Each check prints `ok`, and the run ends with `19 passed`. A failing check exits with status 1.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The receipt |
| `style.css` | Night sky, lantern, paper |
| `script.js` | Inputs, glow, seal |
| `calc.js` | Cents math, shared with the tests |
| `test.js` | `node test.js` |
| `LICENSE` | MIT, copyright likspace |
