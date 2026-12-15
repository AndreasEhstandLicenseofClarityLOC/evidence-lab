# Evidence Lab · What survives a handoff?

Andreas Ehstand · [Interactive cases](https://augmanitai.com/en/evidence-lab/) · [Two commit IDs, ten identical files](examples/wcag/README.md)

**Can an export keep every pair count and still lose all four answers?** Try the memory suite. It compares all assignments consistent with a reader's evidence. On the four ambiguous inputs it must return `unresolved`. Guessing a name can look right by accident.

## Run locally

Extract the archive. From the directory containing this file, run the following command using Node.js. The tested version is 24.21.0. No package install, network, API key or account is required.

```sh
node index.js
```

All four suites should match 105 fixture answers. For code-level checks run `node test.js`. The library also works from another project via `require('./index.js')` with the appropriate relative path.

| Suite | Rows | Reader task | Specification |
|---|---:|---|---|
| memory | 20 | Recover the reviewer or leave the answer open | [Transfer](https://datatracker.ietf.org/doc/html/draft-ehstand-memory-association-tests-00#section-4.1) |
| review | 11 | Verify a detached test report | [Human checks](https://datatracker.ietf.org/doc/html/draft-ehstand-review-evidence-profile-00#section-6.1) |
| semantic | 60 | Resolve a term at a given instant | [Term bindings](https://datatracker.ietf.org/doc/html/draft-ehstand-semantic-continuity-00#section-4) |
| human | 14 | Decide whether two measurements can be compared | [Performance](https://datatracker.ietf.org/doc/html/draft-ehstand-human-ai-performance-evidence-00#section-5) |

The [fifth draft on oversight](https://datatracker.ietf.org/doc/html/draft-ehstand-oversight-acts-00#section-2) supplies vocabulary. It has no executable conformance suite here. These are individual Internet-Drafts. This kit is a local research implementation.

## Test your own reader

1. Give the developer only the corresponding folder under `cases/` and the linked draft. Each README specifies the controls, the response format and any fixed policy. Input files are UTF-8 JSON Lines. Preserve the order. The solution files under `answers/` and the reference code reveal the expected behavior.
2. Keep the answer key separate until the developer returns a file containing one JSON answer per line. Record which examples the developer saw. Never send live customer records. Public cases cannot establish a blinded evaluation.
3. Score the file with the command below. You may pass `-` for standard input. The output lists one-based mismatch lines. The scorer compares data only. It never runs submitted code.

```sh
node index.js score memory answers.jsonl
```

To inspect the local implementation's answers, run `node index.js run memory`. To score its own output, pipe it directly into `node index.js score memory -`. Use the same names for the other suites. A match exits with code 0, an answer mismatch with 1, and invalid input, wrong line count or a package check failure with 2. Run `node index.js` in a continuous integration job to detect a regression in the bundled reference implementation. To test a different product, send that product's outputs to the scorer instead.

## JavaScript API

```js
const kit = require('./index.js');
kit.verify();
const {inputs, context} = kit.getSuite('review');
const rows = kit.evaluate('review', inputs, context);
const report = kit.score('review', kit.encode(rows));
console.log(report.matched);
```

`evaluate` accepts decoded fixture objects with trusted test controls. It assumes the caller has checked the original syntax. `run` loads the verified local fixtures. `getSuite` also returns expected answers and input and context hashes. `score` reads UTF-8 bytes or a string. `verify` detects changes to listed files relative to the bundled manifest. The manifest does not authenticate its own origin.

## Report a result

Use [REPORT.md](REPORT.md). A useful discrepancy includes a public input line number, a draft section, actual and expected output, and a reason two readers could differ. Report whether you replayed the bundled code, wrote a separate reader or used a product. State any shared code, operator and trust assumptions. A match on examples is not certification.

The inputs come from local edition 7 with unchanged input order. Public test keys, evidence selection, comparison policy and time coverage are fixture controls. The signed test containers do not define a production transport. The performance example measures information retained by two automated views. It gives no estimate of gains for a person or team. No contact details or private logs are required.

15 December 2026 · No software license is granted by this release.
