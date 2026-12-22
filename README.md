# Statistics practice

[Open the practice page](https://maydalabs.github.io/inference-practice/)

A short practice session for Chapters 7–9. The 26 exercises are original study examples. They illustrate statistical methods and do not predict any particular quiz question.

- **Chapter 7** covers confidence intervals for a mean, a proportion and a variance, plus margin of error and sample size.
- **Chapter 8** compares paired or independent means and independent proportions.
- **Chapter 9** covers one-population tests, tail choice, critical values, p-values, errors and power.

Pick a chapter or open the question bank. Check individual fields as you go. Include a percent sign for percentages and keep unrounded intermediate values on paper. Use the provided cutoffs to match the worked examples. Open **Show steps** before or after checking your answers. Each step shows the formula, substitutes the numbers and explains why the calculation fits the question. **One at a time** lets you pause between steps. **All steps** shows the full solution. Compare your written conclusion with the interpretation at the end. The timer is optional. The illustrative standard normal graph is separate from the given cutoffs.

All grading runs locally. Answers, completion status and the timer stay in this browser's local storage. The page has no analytics or third-party requests. You can save or open `index.html` directly for offline practice in a modern browser with MathML support.

## Maintenance

Use Node 22 and Python 3. Change exercises in `src/ch7.json`, `src/ch8.json` and `src/ch9.json`. Numeric fields store the label, answer, absolute tolerance and optional percent flag. Choice fields store a label, answer and options. Each item in `steps` has a plain-language `title` and `why`, a TeX `formula`, and an array of TeX lines called `work` that show the substitution and calculation. An optional `lookup` selects the row and upper-tail probability to highlight in the critical-value table. The build uses KaTeX to convert the formula strings to native MathML, then bundles the complete page in one file.

```sh
npm ci --ignore-scripts
npm run build
npm test
python3 -B -m unittest discover -s tests -v
```

The Python tests recompute all answer keys. The Node tests exercise the bundled HTML in jsdom. Publish the regenerated `index.html` with its source on the main branch. GitHub Pages serves the repository root.
