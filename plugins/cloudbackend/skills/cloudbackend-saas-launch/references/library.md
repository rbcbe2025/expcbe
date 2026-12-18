# The shared library: use a piece before writing one

Hand-written, 2026-12-03. The developer portal publishes a library of reusable XIOS/3 pieces: custom
components, themes, tools (JavaScript-as-steps modules and helper scripts) and templates. CloudBackend
wrote some and other builds contributed the rest; each one was reviewed before it was published. A piece taken from the library is
code nobody has to write, test or explain again, so look there first.

## Before writing

At W2 for a theme, and at W4 before every custom component (`ui/<Comp>/`) and every script module:

1. `xios3_library` (the documentation server) with a query in plain words: "date picker", "csv export",
   "theme". A kind alone lists that kind; no argument lists everything. "No pieces yet" or no match: write it.
2. A match: `xios3_library` with `name`. The card says how to use the piece and gives every file with the
   path it takes under `app/`. A piece too large for one card lists its files instead of showing them.
3. Put the files in place with `xios3_library_copy`: the piece's `name` and `dir`, the absolute path of the
   app's package folder (the one that holds `index.xml`). It writes every file byte for byte at its path, so
   nothing is typed and a piece of any size arrives whole. It replaces nothing: when a file that differs is
   already there it writes nothing and says so, and `overwrite` is for the user to decide. Without that tool
   (no file system here), copy the files from the card to those paths unchanged; a piece that is too large
   for a card cannot be taken that way, so say so instead of writing it from memory.
4. Wire the piece as its usage text says, and run `lint_project` as for any other file. Needs that the piece
   does not meet are met in the app's own files around it, not by editing the piece: a changed copy is this
   app's code again and is not recorded as reuse.
5. Record it in `reports/reuse.json`, adding to what is there (both tools give the line):

```json
{"used": [{"name": "datePicker", "version": 2, "files": ["ui/DatePicker/CA_DatePicker.js", "ui/DatePicker/DatePicker.xsl"]}]}
```

A standard component the reference already has (`xios3_lookup`) always comes before a library piece, and a
library piece before a new custom one. Without the documentation server, skip the search and say so in the W4
evidence line.

## At the end: what this app could give back

At W9, before the benchmark, `harvest.mjs` writes `reports/reuse.md`: the pieces taken, and the app's own custom
components, script modules and theme, each with what must be settled before it could be offered (a fixed
container path, the account's name, anything that looks like a secret). The benchmark then counts library files
as reused, not written.

A candidate is a proposal. Offer one to the user only when it would plainly serve another app and nothing is
left to settle; `sharing.md` has the question and the steps, and each piece needs its own yes. Most apps have
none, and that is a fine result.
