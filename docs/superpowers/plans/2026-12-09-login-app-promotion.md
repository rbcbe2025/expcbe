# Sign-in page promotion panel — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An app whose owner approved a promotion shows a panel (icon, headline, line, three features, two pills) beside the runtime's sign-in card on wide screens, and the promise under the card's title everywhere.

**Architecture:** The design kit (`designkit.py`, hub) writes an approved `promo` block from `design.json` into `login-promo.json` beside `index.xml` and the promise into `<login><description>`. The plugin's boot page (`servers/tenant/files/index.html`) reads that file and `index.xml` and builds the panel as HTML text in each login frame. No file, no panel: every other app and every other boot page stays as today.

**Tech Stack:** Python 3.9+ standard library (kit, `unittest`); plain browser JavaScript in the boot page; Node `node:test` + `vm` (tenant tests).

**Spec:** `docs/superpowers/specs/2026-12-09-login-app-promotion-design.md` (plugin repo). Read it with this plan.

## Global Constraints

- Hub paths are relative to the estate-docs checkout on big; plugin paths to this repository's checkout there. Run commands on big over ssh (`export PATH=/opt/homebrew/bin:$HOME/.local/bin:$PATH`).
- No commits until Robin says so (his standing rule). Each task ends with its tests green and `git status` showing only its own files. Stage by explicit path when he asks.
- Kit: standard library only, no network, Python 3.9 syntax (the hub's `PythonFloor` test parses every file as 3.9).
- Boot page: no dependencies; text only through `textContent`, never `innerHTML`; icon names must match `^[a-z0-9-]+$`; `accent` accepted only as `#rrggbb`.
- Limits: headline at most 48 characters, text at most 110, feature title at most 32, feature text at most 70, exactly three features, icon names in `assets/lucide-names.txt`.
- Accent: the primary seed lightened (dark page) or darkened (light page) in steps of 8 % until it reaches 3:1 against the page: the dark page is tested against `#0f1a33`, the light page against `#eef2f8`.
- Opt-in: `promo.status` is `"draft"` or `"approved"`; only `"approved"` is written; a draft stops `app --login` with a message naming `design.json`'s `promo` block; no block keeps today's output byte for byte.
- Description with a promotion: `<headline> Log in to <App>.`; without: today's `Welcome back. Log in to <App>.`
- Naming: "CloudBackend", "XIOS/3"; the pill reads exactly `Powered by CloudBackend`; the version pill reads `v` + `<about version>`.
- Budgets: the build run stays at or under 31,100 tokens and the saas-launch `SKILL.md` at or under 16,384 bytes (`scripts/context-budget.mjs`); no limit raise.
- Never deploy, upload or change the account without Robin's yes at that step (Task 4).

## Review Focus

1. An existing app or `design.json` without a `promo` block: `app --login` output identical to today, `login app` passes. Test in Task 1.
2. A webshare answers a missing `login-promo.json` with 200 and the boot page's HTML: no panel, no error. Test in Task 3 (`cbePromo.check` on HTML text returns null).
3. Hostile or broken promo text (markup, a script tag, an icon name like `../x`, a colour like `red;background:url(x)`): rendered as text or rejected. Test in Task 3.
4. A non-ASCII headline (Swedish å, ä, ö): written as UTF-8 by the kit, counted in characters not bytes, shown intact. Tests in Tasks 1 and 3.
5. An app icon that is not a Lucide `icon://` (or none): the panel draws without the icon tile. Test in Task 3.

---

### Task 1: The kit writes and checks an approved promotion

**Files:**
- Modify: `_skills/xios3-app-basics/scripts/designkit.py` (`make_design` ~254, `write_app` ~279, `login_xml` ~497, `check_login` ~563, the docstring at the top)
- Create: `_tools/tests/test_designkit.py`
- Modify: `_tools/tests/README.md` (one table row)

**Interfaces:**
- Produces: `draft_promo(design: dict) -> dict`; `promo_accent(design: dict, page: str = "dark") -> str`; `promo_json(design: dict, page: str = "dark") -> str`; `check_promo(promo: dict, page: str = "dark") -> list`; `login_xml(design, page)` unchanged in signature. The JSON shape is the spec's: `accent`, `headline`, `text`, `features[3]{icon,title,text}`; no `status` in the written file.
- Consumes: `contrast`, `mix`, `lucide_names`, `LOGIN_PAGES`, `esc`.

- [ ] **Step 1: Write the failing tests** in `_tools/tests/test_designkit.py`, importing the kit with `importlib.util.spec_from_file_location` from `_skills/xios3-app-basics/scripts/designkit.py`, each writing into a `tempfile.TemporaryDirectory()`:
  - `test_brief_writes_a_draft_promo`: `make_design("Planboard", "a project board for small agencies")["promo"]["status"] == "draft"` and it has three features.
  - `test_no_promo_keeps_todays_login`: a design without `promo` → `write_app(..., login=True)` writes no `login-promo.json`, `<description>` is `Welcome back. Log in to Planboard.`, and `check_login(out) == []`.
  - `test_draft_promo_stops_app_login`: `write_app` with a draft block raises `SystemExit` whose text contains `promo`.
  - `test_approved_promo_writes_file_and_description`: approved block with headline `Your team's week, on one board.` → `login-promo.json` parses, has no `status`, `accent` matches `^#[0-9a-f]{6}$`, `contrast(accent, "#0f1a33") >= 3.0`; `<description>` is `Your team's week, on one board. Log in to Planboard.`; `check_login(out) == []`.
  - `test_light_page_accent`: `contrast(promo_accent(d, "light"), "#eef2f8") >= 3.0`.
  - `test_check_promo_limits`: a 49-character headline, two features, an unknown icon `not-an-icon`, and `accent` `"red"` each give one problem; a 48-character headline of `å` passes the length rule.
  - `test_check_login_reads_promo`: hand-edit the written `login-promo.json` to two features → `check_login(out)` reports it; delete the file → `[]` again.

- [ ] **Step 2: Run them and see them fail**

Run: `python3 -m unittest _tools.tests.test_designkit -v` (from the hub; if the package import fails, `python3 -m unittest discover -s _tools/tests -p test_designkit.py -v`)
Expected: errors naming `draft_promo` / `promo_accent` / `check_promo`.

- [ ] **Step 3: Implement** the four functions and the changes:
  - `make_design` adds `design["promo"] = draft_promo(design)`. The draft's headline is the idea with its first letter capitalised and a full stop, cut at 48 characters; its text and features are visible placeholders (`"One line from docs/spec.md: what <App> does for whom."`, titles `First feature`… with icons `check`, `check`, `check`).
  - `promo_accent` walks `mix(c, "#ffffff", 0.08)` (dark page) or `mix(c, "#000000", 0.08)` (light page) from `seeds.primary`, at most 20 steps, until `contrast(c, page_bg) >= 3.0`.
  - `login_xml` uses the promise description when `design.get("promo", {}).get("status") == "approved"`.
  - `write_app(login=True)`: draft → `SystemExit("design.json: the promo block is a draft; rewrite it from docs/spec.md and set \"status\": \"approved\" (references/login.md, App promotion)")`; approved → also write `login-promo.json` (UTF-8, `ensure_ascii=False`, indent 1) and count it.
  - `check_login`: when `login-promo.json` exists, add `check_promo(...)` problems (prefixed `login-promo.json: `) and a problem when `<description>` does not start with the file's headline. The page for the accent check comes from `<background dark>`.
  - Docstring: one line under `app --login` naming `login-promo.json`.

- [ ] **Step 4: Run the kit tests and the whole engine suite**

Run: `python3 -m unittest discover -s _tools/tests` (about 20 s)
Expected: all pass, including `PythonFloor`.

- [ ] **Step 5: Lint a generated app with the promotion**

Run: `python3 _skills/xios3-app-basics/scripts/designkit.py brief --app Tasktrack --idea "a task board for small teams" --out <tmp>/design`, set the block to approved with real text by hand, `designkit.py app --design <tmp>/design/design.json --out <tmp>/app --login`, then `designkit.py login <tmp>/app` and the plugin build server's lint at both profiles (`lint_project` with `profile` `build` and `ship`).
Expected: `login` prints no problems; lint passes. If lint flags `login-promo.json` (G09 non-ASCII, G10 colour, an unknown root file), stop and report the rule and message to Robin before changing anything.

- [ ] **Step 6: Add the README row** for `test_designkit.py` ("the design kit's login promotion: opt-in, the draft refusal, the file, the accent at 3:1, the check") and confirm `git status` lists only this task's three files.

### Task 2: The mood board shows the sign-in page, and the skill texts explain it

**Files:**
- Modify: `_skills/xios3-app-basics/scripts/designkit.py` (`moodboard_html` ~200)
- Modify: `_skills/xios3-app-basics/references/login.md`, `references/login-measured.md`, `references/design-brief.md`
- Modify: `_skills/cloudbackend-saas-launch/references/launch-register.md` (the two rows)
- Test: `_tools/tests/test_designkit.py`

**Interfaces:**
- Consumes: `promo_accent`, the `promo` block (Task 1).

- [ ] **Step 1: Failing test** `test_moodboard_shows_promo`: with a `promo` block, `moodboard_html(d)` contains the headline and each feature title (HTML-escaped) and the text `Powered by CloudBackend`; without one it contains none of them.
- [ ] **Step 2: Run it**: `python3 -m unittest discover -s _tools/tests -p test_designkit.py` → FAIL.
- [ ] **Step 3: Implement** a "Sign-in page" card in `moodboard_html`: a wide preview (navy page, panel left, white card right) and a 390 px preview (card only, the promise under "Log in"), using the spec's colours and `promo_accent`; a draft block is shown with a "Draft: rewrite from docs/spec.md" label. Escape every promo string with `esc`.
- [ ] **Step 4: Run the suite**: `python3 -m unittest discover -s _tools/tests` → PASS.
- [ ] **Step 5: Skill texts.**
  - `login.md`: a section `## App promotion` (opt-in at W2, the `promo` block and its status, what `app --login` writes, what the boot page draws, the limits, that other boot pages show the card only). Pay for it inside the file: move the body of `## Staying signed in` to `login-measured.md`, keeping two sentences and a pointer.
  - `design-brief.md`: one paragraph on the `promo` block (where its words come from; approval sets the status).
  - `launch-register.md`: the "Login with app promotion" row's Where becomes `login.md` "App promotion"; the pills row's Done when becomes "drawn by the plugin's boot page with the promotion; planned elsewhere". No net growth.
- [ ] **Step 6: Budget**

Run: build to a kept temp folder (the `shutil.rmtree` wrapper around `_tools/build_skills.py --check` used on 2026-12-09), then `node scripts/context-budget.mjs --skills <that folder>` in the plugin.
Expected: `within budget`, build run ≤ 31,100, saas-launch `SKILL.md` ≤ 16,384 B. If over, trim the new text, never the limit.

### Task 3: The boot page draws the panel

**Files:**
- Modify: `plugins/cloudbackend/servers/tenant/files/index.html`
- Test: `plugins/cloudbackend/servers/tenant/test.mjs`

**Interfaces:**
- Consumes: `login-promo.json` (Task 1's shape), `/index.xml`.
- Produces, in a side-effect-free `<script id="cbe-promo-lib">` before the existing script: `var cbePromo = { check(text) -> object|null, info(xmlText) -> {icon: string|null, version: string|null, dark: boolean} }`. `check` parses JSON, enforces the Global Constraints' shape, limits and patterns, and returns `{accent, headline, text, features}` or `null`; `info` reads `<application icon="icon://NAME?...look=lucide...">` (NAME only when `look=lucide`), `<about version="...">` and `<login><background dark="...">` (default `true`) with regular expressions.

- [ ] **Step 1: Failing tests** in `test.mjs`, a `test('boot page: promotion panel library', ...)` that reads `files/index.html`, extracts the `cbe-promo-lib` script and runs it with `vm.runInNewContext` (no DOM), then asserts:
  - `check(valid)` returns the four fields; `check('<html><body>boot page</body></html>') === null`; `check(JSON with two features) === null`; `check(icon "../x") === null`; `check(accent "red;background:url(x)") === null`; `check(headline of 49 chars) === null`; `check(headline of 48 "å") !== null`.
  - `info(xml with icon="icon://clipboard-check?look=lucide&amp;color=4338ca", about version="1.2", background dark="false")` → `{icon:'clipboard-check', version:'1.2', dark:false}`; an icon without `look=lucide` → `icon: null`; no `<login>` → `dark: true`.
  - The deploy test's boot page matches `/cbePromo\.check\(/` and `/textContent/` and does not match `/innerHTML/`.
- [ ] **Step 2: Run**: `node --test plugins/cloudbackend/servers/tenant/test.mjs` → the new test fails.
- [ ] **Step 3: Implement.**
  - The library script as above.
  - In the existing per-frame `fit()`, after `add(d,"cbe-fit",css)`: when the frame has `.signupPage`, call `promo(d)`. `promo(d)` fetches `/login-promo.json` and `/index.xml` once per page load (one shared promise), returns quietly on `null`, and otherwise builds, only once per frame, a `section#cbe-promo` (aria-label = headline) appended to the frame's `body`, and a `div#cbe-pills` appended to `.signupPage`, plus a `style#cbe-promo-css`.
  - Wide (`min-width:1240px`, Task 4 measures it): `.signupPage` gets `padding-right:max(64px,7vw)`, its wrapper divs `justify-self:end!important;width:470px!important` with the logo still visible and centred over the card; `#cbe-promo` is absolute at `left:max(64px,6vw)`, top aligned with the card, `max-width:540px`; `#cbe-pills` hidden. Narrow: `#cbe-promo` hidden, `#cbe-pills` centred under the copyright line.
  - Sizes and colours exactly as the spec's "The look": app tile 56 px in `accent` with the icon in the page colour (`#0f1a33` dark, `#ffffff` light) and no tile when `info.icon` is null; feature tile 40 px in `accent` at 22 % opacity, icon 24 px in `accent`; icons as `mask-image:url(https://icons.xios3.com/lucide/v1/NAME.svg)`; text colours per page from the spec; pills 13 px.
- [ ] **Step 4: Run** `node --test plugins/cloudbackend/servers/build/test.mjs plugins/cloudbackend/servers/tenant/test.mjs` → all pass; `node scripts/guard.mjs` → exit 0.

### Task 4: Measure it on a deployment and send the screenshots

**Files:**
- Modify: `_skills/xios3-app-basics/references/login-measured.md` (the measurements)
- Modify: `plugins/cloudbackend/servers/tenant/files/index.html` (the measured breakpoint and positions only)

- [ ] **Step 1: Ask Robin** for the deploy, naming it: the kit's app with an approved promotion, uploaded and deployed over `pluginprobe` (its existing probe address) with the new boot page placed in the folder and `keep_index_html`, because this session's tenant server writes the released boot page. Stop until he answers.
- [ ] **Step 2: Measure** in the browser pane, sign-in, sign-up and reset pages, at 1,024, 1,240, 1,280, 1,440, 1,920 and 390 px, dark page; and once at 1,280 px with `--login-page light`. Record: no overlap between panel and card, the logo visible, the pills, the breakpoint where they first fit; a page with the file removed looks as today.
- [ ] **Step 3: Fix** the breakpoint and positions in the boot page if the measurements say so; rerun Task 3's tests.
- [ ] **Step 4: Screenshots to Robin** at 1,280 px (dark and light) and 390 px, saved under the plugin's `docs/superpowers/` folder and sent with SendUserFile. Anything that differs from the approved drawing is put to him as a decision.
- [ ] **Step 5: Write `login-measured.md`'s entry** (date, runtime release, widths, what was seen, what is not measured: Test and Live copies), rebuild the skills (`python3 _tools/build_skills.py --only xios3-app-basics` and `--only cloudbackend-saas-launch`), and report both repos' `git status` for Robin's commit word.
