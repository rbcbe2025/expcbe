# Pitfalls measured on the hosted runtime (2026.9.0 and 2026.11.0)

Found while building and publishing a large XIOS/3 application that boots the hosted runtime from a `boot.js` page
and is served from a CloudBackend webshare. Some never show on your own machine (the start-step race, the host's
headers and fallbacks); the rest show anywhere but are easy to miss. SKILL.md "Pitfalls" has one line per item;
this page has the detail and the fix.

Measured on 2026.6.0 in September and October 2026, and again on 2026-11-20 on 2026.9.0 (the release CloudBackend
PaaS served that day) beside 2026.6.0, in Chrome on a local page that boots the hosted runtime. Measured again on
2026-12-04 and 2026-12-09 on 2026.11.0, the release CloudBackend PaaS serves since early December 2026. An item says
so where the releases differ. The webshare items are the host's behaviour and were not part of that run.

- **Declare the runtime's frame in your boot page.** If the page has no `<iframe id="win">`,
  `boot.js` creates one whose document arrives asynchronously. As soon as `system.js`
  has loaded, it adjusts that document. If that comes first, start-up fails with "Cannot read
  properties of null (reading 'style')", and the page stays on its loading screen. On a webshare it
  failed in most cold loads, and preloading `system.js` makes it likelier: with `system.js` already in
  memory when `boot.js` ran, 9 of 24 cold loads failed on 2026.9.0 and 5 of 24 on 2026.6.0, and none of 24
  on either with the frame declared. 2026.11.0 fixed it: in the same test none of 24 failed without the frame,
  in two runs. Keep the frame all the same, for an app that may boot an older release. Declare
  `<iframe id="win" name="win" title="..."></iframe>` with no `src` after your loading message, and
  follow it with `<script>boot.win = document.getElementById("win").contentWindow;</script>`. Size it
  in CSS (absolute, full size, no border), and keep anything the reader must click, such as a
  "Try again" link, above it with `z-index`.
- **A `<process>` with `<script href>` children needs an XML `<step id="start">`.** Each
  export of such a script can be run as a step with `call`. Without a start step the runtime starts
  importing the script when the process starts, and a `call` to one of its functions made before the
  import has finished is skipped: in every load we made on either release, even with no delay on the
  script. On 2026.6.0 nothing is logged; the first sign is whatever the function should
  have produced going missing, for example a later "Alias is not defined" warning. On 2026.9.0 the
  console gets one line, `Step '<name>' not found in process or parent(s)`. Add
  `<step id="start"><alias name="myProcess" value="started"/></step>`. If you use a `step=` attribute
  on `<process>` instead, do not also run that step from a `Loaded` trigger, or it runs twice.
- **A failed operation: quiet on 2026.6.0, reported on 2026.9.0.** A `bind` to a document that is missing
  or is not XML, a `change` on a missing document and a `call` to a step that does not exist were swallowed
  on 2026.6.0: no log, the step's `error=` handler did not run, and the step went on. On 2026.9.0 each of
  them fails the operation, and the step's `error=` attribute decides what follows. With `error="handler"`
  the handler step runs and the step stops there. With no `error=` the console gets a line that begins
  `Process: <name>, step: <id>` and the step goes on to its next operation. With `error=""` the step goes
  on and the process logs nothing. So a step that names a handler now stops where it used to continue:
  read each one before an app moves to 2026.9.0. On either release, check the result (an alias or a
  document the step should have produced). 2026.11.0 handles these the same way as 2026.9.0.
- **A JavaScript step that throws: a failed operation on 2026.11.0, a dead end before it.** On 2026.11.0 (production)
  a `call` to an export that throws, or whose promise rejects, fails the operation like any other: with
  `error="handler"` the handler runs and the step stops; with no `error=` the console gets a
  `Process: <name>, step: <id>` line with `Error occurred in JS step '<export>'` and the step goes on. The handler's
  `!#/error/description` is that runtime text; the message your code threw reaches neither `description` nor
  `details`. On 2026.9.0 and 2026.6.0 the console got an ordinary log line (`Error occurred in JS step`), the
  calling step never continued, its `error=` handler did not run, and later triggers on that view stopped firing.
  So catch errors inside your JavaScript steps on every release: it is the only way to keep your own message,
  and on an older release the only way the run ends cleanly.
- **Render stylesheets:** use `xsl:for-each` with `xsl:call-template` for lists — `xsl:apply-templates`
  over many nodes is far slower in the runtime's XSLT engine — and emit no `<br/>`, which becomes two
  line breaks. Both hold on 2026.9.0: a 2,181-link tree took 84 to 93 ms from click to page with
  `for-each` and 400 to 415 ms with `apply-templates` (2026.6.0: 77 to 92 and 413 to 421).
- **Links inside a `render` are handled by the render, not the browser.** A click on an
  element with an `href` and no `target` is cancelled and does not bubble on. If the render has a
  `Select` trigger, the `href` goes to it; otherwise an `http(s)` or relative link does
  nothing. A `#section` link depends on the release. On 2026.6.0 it is treated like the others. On
  2026.9.0 the render takes it itself and never passes it to `Select`: it scrolls to the element with
  that id when the render is what scrolls (`scroll="true"` and a height), and does nothing when an
  outer panel scrolls. A link with a `target` is followed, but its target is rewritten to `_blank`. The `download`
  attribute is ignored, so a download link does nothing (only an `href` containing `?dl=` is let
  through), and Ctrl/Cmd-clicks are cancelled too. Give outside links `target="_blank"`. For in-page
  anchors, downloads and modifier-clicks, add a `click` listener in the capture phase on the render's
  document, which runs before the render sees the click: scroll to the anchor yourself, and start a
  download from an `<a download>` you create but never insert (`a.click()`). Test it by clicking the
  link and checking that a download begins, not that the link exists.
- **Publishing to a webshare:** the host labels a text file's charset from its content (ASCII files as
  ISO-8859-1, UTF-8 files as UTF-8), and other encodings of XML, XSL, CSS and JavaScript were not
  verified there, so keep those files ASCII (character references in XML and HTML, `\u` escapes in
  JavaScript); an `index.html` can start with a UTF-8 byte-order mark. An unknown path answers `200` with
  your `index.html`, so check a loaded document's content, not its status, and publish a real
  `/llms.txt`. A folder path (`/<folder>/`) answers a listing of its files, so publish nothing you would
  not list. The top-level `/xios/` path belongs to the host, which serves its own XIOS/3 runtime there;
  do not put your own files under it. The host's `robots.txt` (`Disallow: /xios`) matches every path
  that begins with those letters, so pages under `/xios3/` or `/xios-docs/` are not indexed by search
  engines. Choose a URL prefix that does not start with `xios`.
- **A version the console serves has the app under `/app/`; load `theme.css` from every view, and delete with
  `silent="true"`.** Both measured 2026-12-01, signed in on a Live version under `/app/`, in an app from the design
  kit. The theme's `<view look="token"><style href="ui/DesignKit/theme.css"/></view>` is resolved against the page,
  not the manifest. The plugin's Private Preview serves the app at `/`, so it loads there; under `/app/` the runtime
  asked for `/ui/DesignKit/theme.css`, got the boot page with status 200, and every component kept the runtime's plain
  token look, with no error. A view's href is resolved against the view file, so each view also starts with
  `<style href="../ui/DesignKit/theme.css"/>`, before `designkit.css` (with it, a copy placed under `/app/` loaded
  the stylesheet: a button 36 px tall, against 23 px without). `designkit.py check app` fails on a view that lacks
  it. And `<delete permanent="true"/>` raised the runtime's own dialog ("Permanently delete file ...?", in English)
  after the app's confirm; `<delete permanent="true" silent="true"/>` deleted after the one confirm. The kit's
  example writes both since that day; an app generated earlier needs the two edits.
- **Announce your app's files from the boot page.** A webshare makes the browser revalidate every file on
  every visit, and the runtime discovers files one after another (the manifest, then the processes, the
  views, the skins, the styles, the modules, the data), so a warm load is a chain of round trips. List
  them in the boot page's `<head>`: `<link rel="preload" href="..." as="fetch" crossorigin>` for what the
  runtime fetches itself (XML, XSL, CSS, data) and `<link rel="modulepreload">` for your components and
  their imports. The runtime reuses these responses, so nothing is fetched twice. In our testing this
  more than halved the time to a warm page. On 2026.9.0 they are still reused: the design kit's example
  made 12 requests with or without the preloads, none twice, and listed its records in 373 ms against
  667 ms at 40 ms a response.
- **A name is used once in a view, an `<item>`'s included.** The runtime compares every named node under the
  view: a navigation `<item name="items">` beside a list named `items` logs `Name "items" of node ... is the
  same as on ...` many times on every load (2026.9.0 and 2026.11.0, measured 2026-12-04). Prefix the names of
  navigation items (`navItems`); `designkit.py check app` fails on a repeated name.
- **A tag the runtime does not register draws nothing, and says nothing.** The hosted runtime builds a
  component only for the tags in its `config/system.xml` (and the app's own `<components>`). Any other tag in a
  view leaves no element and no console line, and `getComponent` still returns an object for it, so nothing
  fails. The view schema names 31 tags the runtime does not register, among them `progressbar`, `rating`,
  `shape`, `spinner`, `info`, `expander`, `player`, `chart`, `movie` and `icongrid`: all 31 drew nothing in a
  panel on 2026.9.0, and all but `music` on 2026.11.0 (measured 2026-12-04 and 05). Components inside such a tag
  are drawn as if it were not there, without their `label=` text. `<row>` is the exception: it is the row of a
  `table` or `form` panel, and those two types draw only what is inside a `<row>`. In a flow, columns or rows
  panel the components inside a `<row>` fail to initialize, and so does a component placed straight into a
  table or form panel; the console says so both times (all five types, both releases, 2026-12-06).
  `lint_project` warns on 29 of the names under a panel and on a filled `<row>` outside a table or form panel
  (G05; not `music`), and passes any other unknown tag. Use a tag only when
  `xios3_lookup` has its card, inside the parent the card names (a `divider` draws only in a `menu`); for a
  progress bar take the library's `progress` piece (`xios3_library`).
- **Test with network latency**, not only on your own machine — for example a local server that
  delays each response by 250 ms. Ordering problems between documents and scripts only show up there.
- **Test drag and drop with the button held.** The runtime starts a drag only once the mouse button
  has been down for 250 ms (the same timer in 2026.9.0's code; not run again). A browser-automation drag that presses, moves and releases at once never
  starts one, and the test then reports drag and drop as broken. Press, wait longer than that, move in
  steps, then release.
- **Icons:** prefer Lucide, the collection the runtime ships (ISC licence, monochrome, recoloured from the
  theme): `icon="lucide"` on the theme, then `icon://<name>?look=lucide&color=<colour>` on every icon, the
  `on-` colour on a filled button. Lucide names are lower case with hyphens (`plus`, `trash-2`); an
  IconExperience name such as `folders2` draws nothing under the Lucide theme. `icons.md`
  has the names by role and what was measured on a deployment. Do not ship a whole
  icon font for a few dozen icons (one common symbol font is 3.7 MB). The IconExperience collections need a
  licence to publish on your own domain (use through the CloudBackend service is covered, per the docs).
- **Layout stability:** reserve space for anything that renders after the first paint, never paint a
  footer before the content above it, and give icons fixed dimensions.
- **Previewing markup inside your application:** a webshare answers with `X-Frame-Options: DENY`, so
  no page on it can be framed by URL, not even by your own application; it works on your own machine,
  which hides the problem. Frame a `blob:` document instead: it has your page's origin and no framing
  header, and it can boot the runtime with the markup as its inline startup document. Running a
  runtime inside a frame is not a supported mode in 2026.6.0 or 2026.9.0. The runtime treats the outer page as its
  top window, so dropdowns, menus and dialogs open in the outer page, at the outer page's coordinates.
  Opening the same `blob:` page in a new tab needs no workaround, because there the runtime is the top
  window.
