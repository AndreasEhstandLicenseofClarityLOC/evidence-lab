# Checking a signed review report

Edition 7 | 11 requests | Start with Sections 4 and 6.1.

Use the linked draft and inputs.jsonl to write your own evaluator. Each UTF-8 input line is a separate trial. Write answers.jsonl in the same order, one JSON value per line, no headers or explanations. Record any assumptions, implementation language, version and unexpected behavior separately. Do not fetch any identifiers. All data are synthetic.

Each line is the sole candidate for the fixed query in context.json. Return one JSON status string per line. Use the container test in the draft. Decode container from standard base64. The trusted reference is lowercase SHA-256 hex over the decoded bytes. Use the PEM public key reviewer for r only. Treat the signed prefix as act/performer/effective, then LF, then the report bytes. Require check, the expected reviewer, a decimal Unix second from 0 to 10 without leading zeros, basis ok and an exact query match. Only pass, fail or inconclusive can be established by this check path. There is no recording deadline. Reject a malformed report even when its signature verifies. All structurally valid reports in this fixture are in force if verified. No alternate source is available. The context and references are trusted test inputs only.

[Read the specification](https://datatracker.ietf.org/doc/html/draft-ehstand-review-evidence-profile-00)
