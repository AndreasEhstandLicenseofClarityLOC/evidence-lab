# Resolving a term at a handoff

Edition 7 | 60 requests | Start with Sections 4 and 6.1.

Use the linked draft and inputs.jsonl to write your own evaluator. Each UTF-8 input line is a separate trial. Write answers.jsonl in the same order, one JSON value per line, no headers or explanations. Record any assumptions, implementation language, version and unexpected behavior separately. Do not fetch any identifiers. All data are synthetic.

For each line, evaluate root against query. Return one JSON status string per line. In flags, issuer_ok means the issuer is accepted, snapshot_ok means the checkpoint and coverage are verified, generation is the accepted generation or null if unavailable, and definition_ok means the matching content is usable and verified. Peers are verified windows of the same generation. Only root and query are profile objects. The other fields are test controls.

[Read the specification](https://datatracker.ietf.org/doc/html/draft-ehstand-semantic-continuity-00)
