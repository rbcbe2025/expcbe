# The price-plans eval grader, archived 2026-12-04

What: the one `regex` entry of `evals/graders.json` that graded the assertion "Account types" of `singularity-database-3`
(`graders-regex.json`, keyed by assertion text as there). Four `focus` keys of `cloudbackend-saas-launch-1` and `-2` were
renamed in place the same day, because their assertions were reworded, not removed.

Why: the manual published on 2026-11-25 (release v2026.11.0 of docs.cloudbackend.com) has no Price plans section, so the
hub dropped `references/price-plans.md` from the `singularity-database` skill and rewrote the selling step as an invoice.
`singularity-database-3` keeps its prompt (a user asking for PayPal price plans) and now expects the skill to say that the
flow is not documented, to write no checkout from memory and to offer the invoice. `gen-evals.mjs` refuses a grader key
that matches no assertion, so this one left with its assertion.

Restore: when the manual documents Price plans again and the hub's case asserts account types again, merge
`graders-regex.json` into `evals/graders.json` under `regex` and run `node scripts/gen-evals.mjs`.
