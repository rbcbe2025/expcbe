# The login screen: sign in, sign up and forgot password

Every app this skill designs with a login offers all three ways in: **sign in**, **sign up** and **forgot password**.
It uses the runtime's own login application, which has the shape of the CloudBackend PaaS sign-in at
dashboard.cloudbackend.com: the logo above a white card, the labelled fields, one full-width button, and its own sign-up
and password-reset pages in the same design. This page says how to set it up, what to write, and what was measured.

## The three rules

1. **Always all three.** The sign-up link shows only when `<create>` is set, and the forgot-password link only when
   `<reset>` is set. Set both, every time, with `<createPrompt>` before the sign-up link. No exception: a team tool
   and a tenant without the CRM keep both; the CRM only decides whether their mail goes out (until then, accounts by
   hand: launch path 4b). A signed-up stranger gets no role and only their own `home://`.
2. **The CloudBackend PaaS sign-in's look.** A deep navy page with a faint grid behind the card (`login-bg.svg`), the
   app's logo above it, the title "Log in" and a welcome line (or the promise), and the app's primary colour on the button and the links.
3. **Wired so nothing opens before sign-in.** The app's views and process are `xlink:actuate="onRequest"`, the login
   application's process is declared first with `onLoad`, and the desktop view is declared first.
4. **Signed in across reloads, with a way out.** `<login session="true">`, and a visible Sign out in the app.

`python3 scripts/designkit.py app --design design/design.json --out app --login` does all of it: the `<login>` element,
`logo.svg` (a text mark in the display face, light on the dark page), `login-bg.svg` and the wiring.
`--login-page light` draws a pale grey grid page instead. `python3 scripts/designkit.py login app` checks the result (the
three ways in, the texts, the logo and page, the wiring, `session="true"` and a visible Sign out) and exits 1 if any part
is missing. `design/login.xml` (from `brief`) is the element on its own, to paste by hand.

## The element

```xml
<login session="true">
  <background dark="true">login-bg.svg</background>
  <logo>logo.svg</logo>
  <title>Log in</title>
  <description>Welcome back. Log in to Planboard.</description>
  <button>Log in</button>
  <buttonColor>#4338ca</buttonColor>
  <linkColor>#4338ca</linkColor>
  <reset>Forgot your password?</reset>
  <createPrompt>Don't have an account?</createPrompt>
  <create>Create an account</create>
  <copyright>Copyright &#169; 2026 Planboard AB</copyright>
</login>
```

| Element | What it does | Source |
| --- | --- | --- |
| `background` | the page behind the card: an image, a colour, or two colours for a bottom-up gradient; `dark` sets the text colour on the page | manual |
| `logo` | the logo above the card | manual |
| `title`, `description` | the card's heading and the line under it | manual |
| `create`, `reset` | the sign-up and forgot-password links, with their texts | manual |
| `copyright` | the line under the card | manual |
| `client` | which client gathers the metrics; not shown | manual |
| `button` | the sign-in button's text (default "Sign in") | the login application's code, measured |
| `buttonColor`, `linkColor` | the button's and the links' colour (`linkColor` falls back to `buttonColor`) | the login application's code, measured |
| `createPrompt` | the line before the sign-up link | the login application's code, measured |
| `session="true"` (attribute) | keeps the sign-in across reloads | the runtime's code (below) |

## Staying signed in

With `session="true"` the browser keeps the sign-in for seven days of use; without it every reload signs the user out.
The app needs a visible **Sign out** whose step is `<operation name="system"><logout silent="true"/></operation>`
(without `silent` the runtime first asks "Log Off?"). How the runtime stores it: `login-measured.md`.

The login application also reads `support`, `eula`, `view` (a login view of your own), `username`, `password`, and titles,
descriptions and buttons for its pages under `signup`, `recovery` and `newPassword`. Their defaults read well
("Create your account", "Reset your password"), and none of them is measured yet; leave them out until one is.

The colour on the card is the theme's primary seed, darkened until it reads at 4.5:1 on white, because the card is white
on every page. The `<theme>` does not reach the login screen: the login application paints it before the app opens.

## App promotion

Opt-in: decided at W1 (the register), the words approved at W2.

- `brief` writes a draft `promo` block into `design.json`: a headline (at most 48 characters), a line (110) and three
  features, each a Lucide icon, a title (32) and a line (70). Rewrite it from `docs/spec.md` and set
  `"status": "approved"`, or remove the block. `app --login` refuses anything else.
- Approved, `app --login` writes `login-promo.json` beside `index.xml` and starts the card's line with the headline;
  `designkit.py login` checks both.
- The plugin's boot page draws the panel from it from 1,240 px, with two pills, "Powered by CloudBackend" and `v` +
  `<about version>` (under the card when narrower); another boot page shows the card alone.

## Measured

Every rule above was measured on a deployment (2026-11-05 and 2026-11-06): the three pages, the logo and page
resolving against the app, the 470 px card and the boot page's phone fix, what opens after sign-in, and the kept
session across reloads. `login-measured.md` has each measurement with its date and what is not measured yet
(Sign out with `silent="true"`; sign-up and reset without the CRM).
