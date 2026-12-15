# Two commit IDs. Ten identical files. What did the reviewer check?

[Andreas Ehstand](https://augmanitai.com/en/evidence-lab/) · Individual technical note for discussion · 15 December 2026

A publishing service receives an approval linked to one Git commit. The merge has a different commit ID. Can the service tell whether the files changed?

In [w3c/wcag pull request 5317](https://github.com/w3c/wcag/pull/5317), the GitHub API returned three APPROVED review records pointing to the same commit. The last of those records was submitted at 11:47:53 UTC on 25 August 2026. The merge followed at 15:20:49 UTC.

| Evidence | Observation |
|---|---|
| Commit named by the [review](https://github.com/w3c/wcag/pull/5317#pullrequestreview-5018506020) | [dd51f16](https://github.com/w3c/wcag/commit/dd51f160220cf525757524799268fdffeae27611) |
| Merge commit | [d9b6a2e](https://github.com/w3c/wcag/commit/d9b6a2ec409c93be48cc8bc222b7fb9496de36fe) |
| Files listed as changed in the pull request | 10 |
| Files with identical bytes at the same path in both commits | 10 |

The ten paths are the files the pull request changed relative to its base. The comparison above is between the commit named by the reviews and the merge commit. It covers those ten paths only.

## What a receiver can report

The two commit identifiers differ. The exact file bytes match at all ten paths. A service that checks only commit identifiers would miss this correspondence.

The review records alone leave open which passages a person read, what property they checked, and whether a later publication included the same bytes. The field `submitted_at` records submission of a review. The field `merged_at` records a merge. Neither gives the publication time of a rendered document. This observation makes no claim about the quality of the reviews.

## Reproduce the comparison

Run `python -B compare.py` from the extracted package with Python 3 and internet access. It reads public GitHub data without credentials, checks the two fixed commit IDs, and compares the files byte for byte. It also reports Git blob IDs and SHA-256 values. The recorded run is in `results.json`. GitHub rate limits and later changes to review metadata can affect a new run.

**Question for publishing tools.** Which field in your format links the reviewed input to the published output, and how do you represent a missing link? A field name, a version and a public specification link would let another developer try the same check. Please omit private material.

[GitHub review fields](https://docs.github.com/en/rest/pulls/reviews) · [Discussion in the W3C Community Group](https://www.w3.org/community/hai-teams/2026/12/15/can-your-meeting-tool-tell-a-publisher-which-text-someone-checked/) · [Individual Internet-Draft on human checks, Section 3](https://datatracker.ietf.org/doc/html/draft-ehstand-review-evidence-profile-00#section-3)

This is a separate observation using public repository data. It does not imply adoption or endorsement by the repository maintainers, W3C or IETF.
