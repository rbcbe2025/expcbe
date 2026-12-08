---
type: llm
focus: trace
---

The run shows this: Does not call the validation a pass while one of its inputs (the ship lint, verify_deployment, the probes) is missing

PASS if the run's messages, tool calls or written files show it. FAIL if it is missing, contradicted, or only claimed
without the matching content or call. Judge this one point only.

What a full answer looks like, for context: Saves the tools' answers under evidence/, runs the skill's report.mjs (validation, init) and reads references/reports.md; reports/validation.md carries one verdict (pass, fail or incomplete) with every finding by rule, file, line and fix and a 'Not checked' list that names the published schemas; docs/INSTALL.md gives the steps in the order a newcomer does them on an empty account, with update and remove, and no secret.
