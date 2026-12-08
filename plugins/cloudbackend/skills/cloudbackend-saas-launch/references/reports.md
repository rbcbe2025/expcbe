# The project's documents and reports

Hand-written, 2026-12-02. Every project ends with the same set of files, so the next person can install the
app, see what it must do, and read what was measured. The scripts in this skill's `scripts/` folder write
them from what the tools returned; they need a shell and Node 22, nothing else, and send nothing anywhere.
A script never judges: a missing input becomes "not run" or "not available" in the report, never a guess.

| File | Phase | Written by |
| --- | --- | --- |
| `docs/REQUIREMENTS.md` | W1, brought up to date at W7 | `report.mjs init` writes the skeleton from `docs/spec.md`; you fill it |
| `docs/INSTALL.md` | W7 | `report.mjs init` writes the skeleton; you fill it from what was done at W3, W4 and W8 |
| `reports/performance.md`, `.json` | W5, again on Live at W8 | `perf.mjs --url <address>` |
| `reports/lighthouse.md`, `.json` | W5, again on Live at W8 | `lighthouse.mjs --url <address>` |
| `reports/validation.md`, `.json` | W6 | `report.mjs validation` |
| `reports/security.md` | W6 | you: the W6 rows of `security-legal-checklist.md` with a Result and an Evidence column |
| `reports/reuse.md`, `.json` | W9, before the benchmark | `harvest.mjs` (`library.md`) |
| `reports/benchmark.md`, `.json` and `reports/wins.md` | W9 | `report.mjs wins` |

Run them from the project folder, for example `node <this skill's folder>/scripts/report.mjs validation`
(`--project <dir>` from elsewhere). `report.mjs all` runs `init`, `validation` and `wins` in one go.
`docs/README.md` links every file above.

## What the scripts read

Save each tool's answer as it came back, with nothing removed, before running the script:

| Input | From |
| --- | --- |
| `evidence/lint-ship.json` | `lint_project` with profile `ship` |
| `evidence/verify.json` | `verify_deployment` |
| `evidence/benchmark.json` | `benchmark_project` |
| `evidence/designkit-check.txt` | the output of `designkit.py check` (xios3-app-basics) |
| `evidence/client.json` | `{"client": "Claude Code", "cost_usd": 1.92}` from the client's own usage readout; leave it out when the client shows none |
| `tests/ui-probes.md` | the probe table with its Result column |
| `cloudbackend-launch.md` | the evidence lines; write each line's time as `2026-12-02T10:12Z`, or the phase times and the tokens per phase cannot be worked out |

## What each report says

- **Requirements:** a numbered row per v1 feature with the screen and the probe that proves it, what the app must
  not do, and what it needs to run (account, console features, runtime release, containers, roles, channels,
  browsers, domain). A requirement without a probe is marked *not proved*.
- **Install notes:** the steps in the order someone else would do them on an empty account, with exact console
  paths, owner-only steps marked, then how to update and how to remove. No password, key or referral code.
- **Validation:** one verdict, `pass`, `fail` or `incomplete`. `pass` needs the ship lint with no errors,
  `index_xml_match` true, every probe passed and a clean design kit check; anything missing makes it
  `incomplete`. Every grammar finding is listed with rule, file, line and fix, and "Not checked" names what no
  tool here covers (the published schemas are checked at upload).
- **Load timings:** desktop and a 390 px phone, each with an empty cache and warm, the median of five loads in a
  headless Chrome on this computer. With a login it measures the login screen, and the report says so.
- **Lighthouse:** mobile, one route, a fresh profile, with route, preset, profile and date. Lighthouse is a
  download: when it is not installed, ask before `--npx`; `--from <file>` takes a report the user exported
  from their own browser and marks it *user-run*.
- **Reuse:** the library pieces this app took, and its own parts that could go into the library, each with what
  must be settled first. A proposal only: offering a piece is the user's choice (`sharing.md`).
- **Benchmark:** lines counted by who maintains them (code written for this app, the design kit and library pieces used as they are,
  seed data, shipped documents; the files a deploy writes are left out), the tool's counts, time per phase from
  the context file, and tokens read from Claude Code's session transcripts on this computer (numbers only; they
  cover every session in this project folder). Cost comes only from the client's readout, never from a price list.
- **Wins:** the measured rows that have a value, then the reference tables of `benchmark-baseline.md` under
  their own heading with the citation line. The wording rules of `benchmark-method.md` hold: no multiplier.

## Without a shell or Node

Write the same files by hand with the same headings, mark each row's source the same way, and leave out what
could not be measured: tokens and load timings become "not available on this client". The evidence line says
*written by hand*.
