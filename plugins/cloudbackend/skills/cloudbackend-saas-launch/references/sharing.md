# Sharing with CloudBackend: the numbers, an app profile, a library piece

Hand-written, 2026-12-03. A finished build can tell CloudBackend how it went, so the platform, these skills and
the shared library improve. It is the user's choice every time, off until they say yes, and never a condition
for anything. `scripts/share.mjs` does the work; where the plugin's tenant server lists `send_feedback`, use that
tool instead: it runs the same code under a name the user can approve. Neither needs a sign-in.

## When, and the two questions

At W9, after the reports are written and never before helping. First `share.mjs status` (or `send_feedback` with
`action: "status"`): when it does not answer `switched_on: true`, say nothing about sharing and stop here.

Then `share.mjs preview`, show the user `reports/shared/feedback.json` as it is, and ask once per project:

1. "May I send these numbers to CloudBackend? They are the counts and timings of the reports: no name, address,
   path or text from your project. Yes or no."
2. "May I also send a short profile of the app: its kind, its features and what was hard to build? I will show
   you the text first. Yes or no."

Write the answers into `cloudbackend-launch.md`, in the user's words only. Never write a yes they did not give,
and never read silence as one:

```markdown
## Sharing
- numbers: yes 2026-12-03
- app profile: no
```

A no is final for the project unless the user brings it up; they may change either line at any time.

## Sending

1. Numbers only: `share.mjs send` sends the previewed file. It refuses when the reports changed since the
   preview: run `preview` again and show the new file first.
2. With a profile: write `reports/shared/profile.json`, run `preview` again, show the whole file, and send only
   after the yes to question 2.

```json
{"category": "task tracker", "features": ["a list with a due date", "a done view"],
 "components": ["grid", "datefield"], "what_was_hard": "The filter on the due date needed a control query."}
```

Say afterwards what was sent in one line, with the file's name. A send that fails is reported and left: sharing
never blocks or fails a build, and is not retried in a loop.

## What goes, what never does

- **The numbers** (`feedback/v1`): files, lines and bytes by category and file type; counts of views, processes,
  steps and components; minutes per phase; tokens in total, per phase and per model; load timings and Lighthouse
  scores without the address; the validation verdict with findings counted per rule; the client's kind; this
  skill's version; and a random id kept in `reports/shared/project-id`, so two sends of one project are not
  counted twice. The script picks these field by field from `reports/*.json`.
- **The profile**: the four fields above, shortened, as the user read them.
- **Never**: a tenant, identity or deployment name, an address, a file name or path, a finding's text, a cost,
  seed data, a password, key or token. The script refuses a profile or a piece that looks like it holds a
  secret, an e-mail address or the account's name, and says which line; fix the text, never the check.

What was sent stays in `reports/shared/` with a line in `sent.log`. To have it removed, the user asks
CloudBackend and quotes the project id.

## A piece for the shared library

Only when `status` says `library: true`. A component, theme, tool or template that would serve another app,
with nothing of this customer in it; `reports/reuse.md` (`harvest.mjs`, `library.md`) lists the candidates. Each piece is its own question, with its own line:

1. `share.mjs contribute ui/DatePicker/CA_DatePicker.js ui/DatePicker/DatePicker.xsl --name datePicker --kind component --description "A date picker with a range mode."`
   writes `reports/shared/contribution-datePicker.json` (paths are under `app/`; seed data is refused).
2. Show the user the file list and ask: "May I send this piece to CloudBackend's shared library, where other
   builders can use it? Yes or no."
3. On a yes, add `- contribution datePicker: yes 2026-12-03` under `## Sharing`, then
   `share.mjs send --contribution datePicker`.

The yes for the numbers never covers a piece, and one piece's yes never covers another.
