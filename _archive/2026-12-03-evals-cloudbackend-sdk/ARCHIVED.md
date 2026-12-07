# The SDK skill's eval graders, archived 2026-12-03

What: the six `regex` entries and the two `focus` entries of `evals/graders.json` that graded `cloudbackend-sdk-1`
and `cloudbackend-sdk-2` (`graders-regex.json` and `graders-focus.json`, keyed by assertion text as there). Both cases were also listed as `saturated` in
`evals/tiers.json`.

Why: the `cloudbackend-sdk` skill was retired in the documentation hub on 2026-12-03, because release v2026.11.0 of
docs.cloudbackend.com hides the native SDK book (the hub's `_skills/_archive/2026-12-03-native-sdk-hidden/ARCHIVED.md`
has the whole account). `gen-evals.mjs` refuses a grader key that matches no assertion, so they left with the cases.

Restore: once the skill is back in the hub and synced, merge `graders-regex.json` into `evals/graders.json` under
`regex` and `graders-focus.json` under `focus`, add the two case ids to `saturated` in `evals/tiers.json`, and run `node scripts/gen-evals.mjs`.
