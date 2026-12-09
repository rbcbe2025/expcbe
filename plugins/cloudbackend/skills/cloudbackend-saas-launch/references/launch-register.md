# The launch register: what every new app decides, builds or rules out

Hand-written, 2026-12-09, from the owner's list of what a new app must have considered. Read it at W1 and copy
every row into `docs/spec.md` under `## Launch register` with one decision each; read it again at W9 and give
every row its status. A row is never silently dropped.

| Decision at W1 | Status at W9 |
| --- | --- |
| **v1**: built in this release | **done**, with the evidence line or report that proves it |
| **v2**: planned, with the reason | **planned** |
| **not for this app**, with the reason | **n/a** |
| **gap**: the platform or the kit cannot today, with the source | **gap**, said as such to the owner |

**The design is the owner's.** A row that would change how the app looks (a login, a theme, light or dark, the
pills) is offered as a choice at W2, never applied to pass a check. Rows about data, settings, folders and the
runtime change no screen: if one would, stop and ask.

## The console Project (one row per tab)

| Row | At | Where | Done when |
| --- | --- | --- | --- |
| The project | W4 | `create_project` (ask first); **Edit...**: image, short and long description, retyped every save (`console-projects.md` 1, 7) | `list_projects` names it with the app; the card shows the description |
| Design | W2 | the project theme matching the kit's, for the website and docs (2) | the theme is used by them |
| Development | W4, W8 | `upload_project` with `project`; **Configure Login** before Test as (5) | the Project card holds this version |
| Website | W7 | a template with every invented claim replaced or removed, or **Turn off...** (3) | each claim is true today |
| Docs | W7 | 8 to 14 pages, categories in order, Draft for anything unconfirmed (4) | pages per category, Draft ones named |
| Deployments | W8 | Project › Test › Live, the domain (6; xios3-app-basics `deployment-pipeline.md`) | Live verified |
| Roadmap, Personas, Files, Mail | W7 | console, **not measured**: the user's click path, or "not used"; personas reach the website (3) | filled or recorded as not used |

## The app's surface

| Row | At | Where | Done when |
| --- | --- | --- | --- |
| App icon | W2 | `icon=` on `<application>`, Lucide with look and colour (xios3-app-basics `icons.md`) | `designkit.py icons` clean |
| Icons and tooltips | W4 | an icon on every button and menu item the direction gives one; every icon-only one has `title=`, its tooltip and its name for screen readers | the views read once for `title=`; no lint rule yet |
| Descriptions and help texts | W4, W7 | `<about><description>`; a short line on each form and on each feature with rules; the empty state and first-run line (`data-logic.md`); the manual's section per screen | each screen has its line |
| Login with app promotion | W2 | sign in, sign up, forgot password, kept session; the `promo` block approved or removed: a panel beside the card, the promise as its line (`login.md`, App promotion) | `designkit.py login` clean; the owner chose the promotion |
| Powered by CloudBackend and version pills | W2 | on the sign-in page with the promotion; in the app **planned**: a text in the header or the status line, the version equal to `<about version>` | the shown version equals the manifest's |
| Light and dark | W2 | one appearance per theme today (the kit's `night` direction; the console's Light or Dark); a switch is a kit gap | the owner's choice recorded |
| Theme and responsive layout | W2, W5 | the token theme over every component (`theme.md`), phone and desktop views, probes at 390 px | `designkit.py check` clean |
| Account page | W4 | who is signed in, a visible Sign out, password reset through the login, the plan, Upgrade, the deletion request | each probe passes |
| Settings | W3 | one settings document per user in the app's own folder (`home://<App>/`), defaults shipped in `app/data/`; shared settings on `tenant://` with an ACL to a role | read back after Save |
| Sample data for new users | W3 | sample mode and the first-run step (`data-logic.md`); samples marked as such and removable in one action, only in the user's own folder | a new identity sees samples, not an error |
| Cookie notice | W6 | the kept session is needed to sign in; analytics or a channel that stores anything needs consent first (`security-legal-checklist.md`) | the Live address's storage read and recorded |
| Up-to-date texts | W8 | every label, page and claim true for this version (`console-projects.md` rules) | re-read before Test as |

## Data, access and the platform

| Row | At | Where | Done when |
| --- | --- | --- | --- |
| XIOS/3 runtime and folders | W4 | the hosted runtime, never shipped; the tree in `project-layout.md`; `lint_project` build before every upload, ship before Test | lint ship 0 errors |
| Data and settings on the account | W3 | per user on `home://<App>/`, shared on `tenant://` behind ACLs; every write a process operation, read back (`data-logic.md`, singularity-database) | read-backs in `evidence/` |
| ACL management | W3, W6 | grants to roles and groups only (singularity-database; the W6 row) | the Database Explorer shows no grant to a person |
| Deletion and backup | W6 | the deletion runbook (W6 row); an export of a user's own records is v1 or v2; the account's own backup: ask CloudBackend, not documented here | the manual names both |
| Single sign-on | W1 | one CloudBackend session covers every CloudBackend host (measured); sign-in through another identity provider for app users is not documented: gap | the decision recorded |
| Version management | W8 | `<about version>`, the console's Test version, versioned script names, a line per release in `## Decisions` | the three agree |
| Author and owner | W4 | the copyright line in `<about>`, the login and the manual; a header comment `Copyright <year> <owner>` in each authored file, in ASCII (G09) | present in every authored file |
| Cross-app integration | W1 | shared data on `tenant://` behind an ACL, the `app` component to embed another application, REST from outside (cloudbackend-rest-api) | each link in the spec with its owner |
| AI opportunities | W1 | candidate features with a cost line each; none wired without its row (`ai-and-integrations-via-proxy.md`) | listed, decided |

## The business

| Row | At | Where | Done when |
| --- | --- | --- | --- |
| Business model and case | W1 | `docs/business-case.md`: who pays, the price, the cost lines (channels, storage), break-even; the owner's numbers or "not available" | the owner said yes |
| Pricing model and pricing page | W7 | an invoice (launch-path 6b); the prices on the website, Draft until the owner confirms them | the page matches the decision |
| Upgrade options | W4 | an Upgrade action that sends a request (mail or the CRM); no checkout | the request reaches the owner |
| Payment provider | W1 | not in v1 (invoice); where price plans and checkout stand: singularity-database; a later decision in `## Decisions` | recorded |
| Monetization report | W9 | `reports/monetization.md`: customers, plans, invoiced, channel costs, from the owner's numbers | written, or "not available" per line |
| Analytics and statistics | W1, W6 | none, or one endpoint with consent (spec row; W6 row) | consent kept before the first event |
| Cross-app promotion | W2, W7 | the owner's other live apps on the login, the website and the About text; never a promise of one not live | each link opens a live app |

## Quality and evidence

| Row | At | Where | Done when |
| --- | --- | --- | --- |
| Performance report | W5, W8 | `perf.mjs` → `reports/performance.md` (`reports.md`) | saved for preview and Live |
| Lighthouse report | W5, W8 | `lighthouse.mjs` → `reports/lighthouse.md`, with route, preset, profile and date | saved, or "not run" with the reason |
| Tests | W5 | `tests/ui-probes.md`, `verify_deployment`, read-backs (`verification-checklist.md`) | every probe passed and dated |
| Code optimisation | W9 | `benchmark_project`, lint ship, the fixes in "Lighthouse high, app feels slow" | the benchmark rows have a Source |
| Overlapping logic | W9 | `harvest.mjs` (`library.md`): pieces taken, own parts that could be shared, one step per write | `reports/reuse.md` written |
| Theme future-proofing | W6 | no colour outside the token theme (G10), every component covered, phone and desktop | lint ship and `designkit.py check` clean |

## Documents

| Row | At | Where | Done when |
| --- | --- | --- | --- |
| Documentation | W7 | README, INSTALL, REQUIREMENTS, `api.md`, agent notes (`reports.md`) | they exist |
| Manual | W7 | `docs/manual.md`, a section per screen; the console's Docs pages | its screens equal the probes |
| GDPR and legal | W6 | EULA, privacy notice, deletion, data location (`security-legal-checklist.md`); Draft until the owner or an expert confirms | the texts on the Live login and in the app |
| Roadmap | W1, W9 | the v2 rows of the spec, in the console's Roadmap tab or `docs/roadmap.md`; updated at W9 | updated this release |

At W9 the reply carries one line: `Register: N rows — N done, N planned, N n/a, N gaps`, and names each gap.
