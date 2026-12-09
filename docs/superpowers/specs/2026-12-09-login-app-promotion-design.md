# The sign-in page promotes the app: a panel beside the card

Design, 2026-12-09. Status: approved by Robin on 2026-12-09. A fresh reader checked it the same day; its two
questions (opt-in or always; which picture the panel matches) are answered below as my calls.

## Intent

Robin asked for the login and sign-up screen to promote the app. A visitor who reaches an app's address, often from
a link, lands on the sign-in page before they know what the app does, and the sign-up link is one click away. The
page should tell them what the app is for and why to make an account, in the app's own words, without changing the
sign-in card the runtime draws. Robin picked layout **B** of three on 2026-12-09: a promotion panel beside the card
on wide screens, the promise in the card everywhere.

## Goals

- Wide screens: the app's icon, a headline, a line under it, three features with Lucide icons, and two pills
  ("Powered by CloudBackend", the version) on the left; the logo, the card and the copyright line on the right.
- The same panel on all three pages the runtime draws: sign in, sign up, forgot password.
- Narrow screens and every deployment, whoever deployed it: the card as today, with the app's promise as the line
  under the "Log in" title.
- The texts are the app's own, written from `docs/spec.md` and approved with the rest of the look at W2.
- The design kit writes it, checks it and explains it; the launch register's "Login with app promotion" row points
  to it.

## Non-goals

- Changing the card: its fields, size, colours or the runtime's three pages stay the runtime's.
- An app's own sign-in view (`<login><view>`, layout C). Not chosen; it would copy XIOS/3's view into every app.
- Cross-app promotion (other apps of the same owner). A separate register row.
- Pricing or a call to action other than the runtime's own "Create an account".

## Anti-goals (failure even if it works)

- A panel drawn behind a centred card: on any deployment whose boot page is not the plugin's, or between the
  layouts.
- Promotion only in pixels: a screen reader or a translator must reach every word.
- A changed look for apps that have no promotion file: their sign-in page stays exactly as it is today.

## What was measured (2026-12-09, `pluginprobe`, runtime 2026.11.0, in the browser pane only)

- The login view is `.signupPage` (a grid, `justify-content: center`) holding three wrappers: the logo (245 px), the
  card (470 px) and the copyright line (full width). Each wrapper carries an inline `place-self: flex-start center`,
  so a rule needs `justify-self: end !important` to move it.
- The background is `#!bgimage`, a full-frame div whose `background-image` the runtime sets inline to a blob of the
  manifest's `login-bg.svg`, drawn at its own size from the top left (`background-size: auto`).
- Moving the three wrappers to the right at 1280 px left room for a 540 px panel; the sign-up page took the same rule
  in its own frame. At 390 px the card stayed as today.
- Lucide icons are served at `https://icons.xios3.com/lucide/v1/<name>.svg` with `Access-Control-Allow-Origin: *`
  (`references/icons.md`); the card's own icons come from the same host.
- The runtime's login view has 45 named parts its process drives; replacing it (`<login><view>`) means copying them.

## Approaches considered

| | What | Trade-off | Outcome |
| --- | --- | --- | --- |
| A | The promise in the card's description line, the pills as text in the copyright line | Every deployment, nothing new; modest | Kept as the base layer |
| **B** | A panel beside the card on wide screens | The look Robin wants; depends on the plugin's boot page and the runtime's class names, as today's card fix does | **Chosen by Robin** |
| C | The app's own sign-in view with the panel as XIOS/3 components | Real components, but a copy of XIOS/3's view per app, sign-in page only, unmeasured | Not chosen |

Within B, two ways to draw the panel (my call, below):

| | What | Trade-off |
| --- | --- | --- |
| B1 | The panel drawn into `login-bg.svg` | Simple, but the words are pixels, the kit has no Lucide path data (it is standard library only, no network), and a deployment without the plugin's boot page shows the panel behind a centred card |
| **B2** | The panel as HTML text that the plugin's boot page builds from a `login-promo.json` the kit writes | Real text, the runtime's own Lucide icons, and no panel at all where the boot page is not the plugin's; more script in the boot page |

**My call: B2.** It keeps the look Robin picked and removes two of B's three drawbacks: screen readers read the
panel, and a Deploy Wizard deployment falls back to today's look instead of showing a panel behind the card. The
third (runtime class names) is shared with the boot page's existing card fix.

## The design

### Opt-in, per app (my call, from the launch register's rule)

The register says a row that changes the look is offered at W2 and never applied to pass a check, and W1 records a
decision for the "Login with app promotion" row. So the promotion is the owner's choice per app:

- `design.json` has no `promo` block until `brief` writes a draft (`"status": "draft"`). The owner or the session
  rewrites it from `docs/spec.md`; approving it at W2 sets `"status": "approved"`.
- `app --login` writes `login-promo.json` and the promise description only for an approved block. A draft block
  stops it with a message naming the block; no block keeps today's page and today's "Welcome back. Log in to <App>."
- `login app` checks the promotion only when the app has a `login-promo.json`. Today's login apps, older
  `design.json` files and the eval cases stay green.
- The register row reads v1 when the owner approved a promotion, "not for this app" when they declined it.

### The look (the B mockup Robin approved, and the live spike's values)

The panel matches layout B as drawn on 2026-12-09 and as tried on `pluginprobe`: at 1,280 px, a 56 px icon tile, a
44 px bold headline in white over two lines, a 17 px line under it, three feature rows (a 40 px tile with a 24 px
icon, a 16 px semibold title, a 14 px line), then the two pills (13 px, a white wash with a hairline border, a small
dot before "Powered by CloudBackend"). On the dark page the texts are white, `#eaf1fb`, `#a5b4cf` and `#94a3b8`; on the
light page their dark counterparts.

The icons are not the card's button colour: that colour is darkened to read on white and disappears on the navy page.
The kit computes a second colour, the primary seed lightened (dark page) or darkened (light page) until it reaches 3:1
against the page (the WCAG figure for non-text marks), and writes it into `login-promo.json` as `"accent"`; the
tiles take it at about 22 % opacity, the icons at full strength. The builder checks whether lint's colour rule (G10)
reaches a `.json` file and, if it does, says so before choosing another way.

Before the plugin commit, screenshots of the built panel at 1,280 and 390 px, dark and light page, go to Robin:
anything that differs from the drawing comes back to him as a decision.

### The file the kit writes: `login-promo.json`, next to `index.xml`

```json
{
  "accent": "#a5b4fc",
  "headline": "Your team's week, on one board.",
  "text": "Every request becomes a task with an owner and a date.",
  "features": [
    {"icon": "calendar", "title": "Plan the week", "text": "Drag tasks onto days; see who is over-booked."},
    {"icon": "users", "title": "Share with your team", "text": "Invite colleagues; each sees what is theirs."},
    {"icon": "bell", "title": "Never miss a date", "text": "A reminder the day before anything is due."}
  ]
}
```

- Exactly three features. Icons are Lucide names from `assets/lucide-names.txt`.
- The app's icon and version are not repeated here: the boot page reads them from `index.xml` (the
  `<application icon>` and `<about version>`), so a version bump never leaves the panel stale.
- Limits the check enforces (my call, to keep the panel's height inside a 720 px screen): headline at most 48
  characters, text at most 110, a feature title at most 32 and its text at most 70.

### The manifest (every deployment, every width)

- `<description>` becomes the app's promise: the headline, then "Log in to <App>." on the sign-in page. Today's
  line is "Welcome back. Log in to <App>."
- `<copyright>` stays "Copyright &#169; <year> <owner>".
- The pills are not in the manifest: the boot page draws them (below). My call: a Deploy Wizard deployment shows no
  pills, which is the register's "planned" state for them today.

### The boot page (the plugin's `servers/tenant/files/index.html`, plugin deployments)

On each login frame (one that has `.signupPage`), once the frame is built (the existing `!baseCss` wait):

1. Fetch `/login-promo.json` once per page load. A webshare answers a missing file with 200 and the boot page, so
   accept it only when it parses as JSON and has the shape above; otherwise do nothing more, and the page stays as
   today.
2. Read the app's icon name and version from `/index.xml` (a `DOMParser`, the `<application icon>` and
   `<about version>`).
3. Build the panel with `textContent` only (never `innerHTML`), icon names checked against `^[a-z0-9-]+$`, icons as
   CSS masks from `icons.xios3.com/lucide/v1/<name>.svg` in the file's `accent` (accepted only as `#rrggbb`).
4. Wide layout (a media query; the breakpoint is where the panel and the card fit side by side, about 1,240 px, to
   be measured): the three wrappers move to the right, the panel sits in the space to their left, vertically
   aligned with the card. Below the breakpoint the panel is hidden and the two pills sit under the copyright line.
5. Text colours follow the login page: light text on the dark page, dark text on `--login-page light` (from the
   manifest's `<background dark>`).
6. The panel is a `section` with an `aria-label` of the headline; the pills are text.

### The design kit (`_skills/xios3-app-basics/scripts/designkit.py`)

- `brief` adds a draft `promo` block to `design.json`, prefilled from `--idea`; `design-brief.md` says where the
  words come from and that approval sets the status.
- `moodboard` shows the sign-in page with the panel at desktop width and the card at phone width when there is a
  `promo` block, so the W2 approval covers it.
- `app --login` writes `login-promo.json` (with the computed `accent`) and the promise description for an approved
  block only (above).
- `login app`, when the app has a `login-promo.json`: the file parses, three features, known Lucide names, the length
  limits, `accent` at 3:1 against the page, and the description line starts with the headline.

### The skill texts

- `references/login.md`: a short "App promotion" section. The build run is at 31,083 of 31,100 tokens and
  `login.md` is on its list, so the section must be paid for inside `login.md` (move the "Staying signed in" detail
  to `login-measured.md`, which is not on the list). No limit raise.
- `references/login-measured.md`: the measurements of the built panel.
- `cloudbackend-saas-launch/references/launch-register.md`: the "Login with app promotion" and "Powered by
  CloudBackend and version pills" rows point to `login.md`; the pills are done on plugin deployments.

## Constraints

- Standard library only in the kit; the boot page has no dependencies.
- Product naming: "CloudBackend", "XIOS/3"; headings say "account", not "tenant".
- Lint: the kit's app with `login-promo.json` must pass `lint_project` at both profiles; whether a `.json` at the
  package root needs a tenant-grammar entry is for the builder to find out.
- The tenant server's tests (`servers/tenant/test.mjs`) and the kit's own checks stay green.
- The measurement needs a Development deployment of the kit's app with the promotion: that is a deploy to Robin's
  account and needs his yes at that step.

## Left to the builder

- The exact breakpoint, panel width and vertical alignment, measured at 1,024, 1,280, 1,440 and 1,920 px and at 390 px.
- How the panel survives the runtime moving between the three pages (each page is a new frame load; the existing
  per-frame hook should cover it).
- Whether `verify_deployment` reports the promotion file (served as JSON or not) next to its login gate.

## Not covered, as follow-ups

- cbemcp's boot page (`mcp-cloudbackend`) draws no panel; its deployments show today's look.
- Whether Test and Live (the console's frozen copies) keep the plugin's boot page is not measured.
- The launch page's login designer does not offer the promotion fields.
