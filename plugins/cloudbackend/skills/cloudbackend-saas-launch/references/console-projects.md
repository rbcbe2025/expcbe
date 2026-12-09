# A product as a project in the console: design, website, docs and the app

Hand-written, measured 2026-11-26 in the **Projects** section of the CloudBackend PaaS console
(`https://<tenant>.db.cloudbackend.com/`, where the user signs in themselves), on a throwaway project.
Use it when the work goes through the console instead of the plugin's tenant server (Claude Desktop chat,
claude.ai), or when the owner wants a website and user docs beside the app. Sections 1 to 6 are **console**: a
click path, no API; section 7 is the same project made by the tenant server's tools. Labels are quoted as the console shows them; where a screen differs, the console wins, and the
difference goes into the context file's `## Decisions`.

## Rules for this section

- **Nothing is public until a deployment.** The website, the docs and the app are served only after a deployment
  that includes them; the editors' previews are private, but a **Private Preview** link opens for anyone who has
  it (only you can sign in). A deployment is the owner's word, each time.
- **Promise only what works today**, on the website, in the docs and in the app's own labels. Legal, privacy,
  pricing and compliance wording stays **Draft** until the owner or an expert confirmed it.
- **Change only what you were asked to.** Removing a section, block, page or file asks to confirm and is
  permanent: read the name in the confirmation, and ask the owner first.
- **The look is the owner's call.** Offer two or three directions in the live preview, save only the one chosen.
- **The user picks files.** Upload buttons open the system's file picker; ask the user to pick, naming the exact
  folder.

## 1. The project

**Projects › New Project** asks for the kind first; the choice decides the tabs and can be changed later from the
selector next to the name, without losing anything:

| Kind | Tabs it is for |
| --- | --- |
| **SaaS or App** | brand, roadmap, personas, website and docs, plus Development |
| **Database and Analytics** | design, docs and files; no marketing, roadmap or development tabs |
| **Development** | source, roadmap, pricing, statistics, design and docs; no personas or website |

Then: **Project name** (letters, digits, spaces and hyphens), **Your alias in the project**, **Project image**
(**Icon...**, **From database...**, **Upload...**; in the icon picker a click and **Select** works), **Short
description** (the project card, search, and the website's hero tagline) and **Long description**. **Create** opens
the project: Overview, Design, Development, Website, Docs, Deployments, Roadmap, Personas, Files, Mail.

- **The name cannot change.** **Edit...** has no name field, and the name is the project's database: a new app's
  `<path>` is `<project-name>://`. Settle it with the owner before **Create**.
- **Edit... opens with both descriptions empty, and Save stores them empty** (measured: the card then said "No
  description yet"). Retype the short and long description every time you save it.
- **Archive...** hides the project and deletes nothing; **Reactivate** brings it back. **Delete...** appears only on
  an archived project.

## 2. Design

The **Design** tab holds the project's themes. **Editing** picks one (**New...**, **Rename...**); a theme that
nothing uses says "Not used by the website, the docs or any app". The Website and Docs tabs each pick their theme in
their **Themes** panel; an app picks one in Development (section 5). **Save** stores it, **Revert** undoes; the
**XML** view next to **Theme** shows the source.

| Group | Controls |
| --- | --- |
| Theme | **Light** or **Dark**: one appearance per theme. **Start from a preset**: Surprise me, Cobalt, Ultraviolet, Press, Acid, Bubblegum, Ink |
| Colour | **Brand colour** (the rest derive from it), **Shuffle**, **Accent colour**, **State colours** (Error, Warning, Success), **Make readable**, **Contrast** (WCAG) |
| Surface | Neutral, Warm, Cool, Tinted |
| Type | **Personality**: Geometric, Editorial, Brutal, Rounded, Neutral. **Font**: one for headings and text, from a list or **Upload font...** (.woff2, .woff, .ttf or .otf, up to 400 KB) |
| Geometry | **Base size** S/M/L · **Radius** None/S/M/L · **Density** Compact/Comfortable/Spacious · **Elevation** Flat/Soft/Hard/Glass · **Border** Hairline/Regular/Bold |
| Logo | horizontal logo and square symbol (**Upload...**); addresses for mails (a public `https://` PNG or JPG: Gmail and Outlook show no SVG); size; description |
| Words | **Brand story**, **Copyright** (the website's footer), **Mood board** |

Owner's words to controls: *calm, professional*: Light, Neutral or Cool, Neutral or Geometric, Radius M, Comfortable.
*Friendly*: Light, Warm, Rounded, Radius L, Spacious. *Technical*: Dark or Light, Cool, Geometric, Radius S, Compact,
Border Regular. *Premium*: Neutral, Editorial, Base size L, Spacious, Border Hairline. The brand colour always comes
from the owner. Normal text needs **4.5:1**; 3:1 is enough only for large text, icons and field borders. **Make
readable** fixes the state colours. Check the Font row after a Personality: a preset can choose a serif nobody asked
for.

## 3. Website

**Start from a template**: Software product, Mobile app, Services or Developer platform. **Every template ships
invented content.** Software product has "10k+ teams", "99.9% uptime", "5 min", a quote by "Name, company" and
"try it free for 30 days". Overwrite or remove every one of them.

- **The hero** is the project's name and short description.
- **Sections** (**+ Section**): Text, Banner, 3 Boxes, 6 Boxes, Grid, Custom. A section's card opens its dialog on
  a **double-click**; a single click only selects it.
- **Blocks**, inside the section dialog: pick a template (Card, Feature, Stat, Quote, Image, Button), then **Add
  block**. Its form (title, text, icon, **Link for a button**: `https://` or `mailto:`) is open **only right after
  Add block**. Picking an existing block opens no form, so a link cannot be changed later: remove the block and add
  it again. Before the first deployment the app has no address; leave buttons to it out until then.
- **Preview** is the live page: double-click a text to change it, drag a section or block to move it. Edit one text
  at a time and check it before the next.
- **Turn off...** leaves the website out of the next deployment; it keeps what is there.
- **The folder `Resources/Website` is what puts a site at `/`.** The console makes it the first time the Website tab
  opens, and from then on each **Test as** serves the site at the root and the app under `/app/`, an untouched
  template included (measured 2026-12-02: projects of the Development kind had one too). Changing the project's kind
  leaves the folder; **Turn off...**, or the folder renamed before Test as, keeps the site out.
- **Personas and a fit scorecard reach the site whatever its settings say.** A release adds "Who it's for" and a
  "Fit scorecard" whenever `Resources/Personas/personas.xml` holds a persona: the site builder ignores
  `showPersonas` and `showScorecard` (measured 2026-12-03, reported). To keep them off, replace personas.xml with an
  empty `<personas/>` just before Test as and put the saved file back right after, at every release.

## 4. Docs

**+ Page**: Title, **Category** (Onboarding, Guides, Reference, Support), **Status** (Draft, Published, Stale),
Content. A new page starts as **Guides / Draft**: set both.

- The marks: `## Heading` (`###`, `####` smaller), `- item`, `1. item`, a paragraph starting `Note:`, `Tip:`,
  `Warning:` or `Rule:` becomes a note, code between ``` fences. The page cards show the marks as typed; the
  preview renders them.
- **The menu lists categories in the order their first page was created.** Create every Onboarding page first,
  then Guides, Reference, Support.
- **Published** only what is true today; **Draft** for a planned feature, pricing, legal or privacy wording, and
  placeholders. Each card has **Publish**; the preview marks Draft pages with a badge.
- A small product needs 8 to 14 pages: Onboarding ("Get started: your first <thing>"), a Guide per task, Reference
  for the rules and calculations the product applies, Support (FAQ, payment, privacy, contact). **Write pages** and
  **Suggest pages** (AI) need an app in Development. The Docs tab has its own **Turn off...**.

## 5. The app in Development

With no app yet: **New app...** names it (its folder is `Development/<app>/`) and starts from **Empty app**, **Hello
World** or **Import app...**, which copies an app's folder from any drive into Development. Every template creates
`index.xml`, `views/` and `processes/` with a first view and process, `layout/style.css`, `locale/en_US.xml` and an
empty `images/`. **Upload app...** takes a folder from the user's computer.

With an app:

- The tree's right-click menu: **New file**, **New Folder**, **Upload files...**, **Upload folder...**, **Rename**,
  **Delete...**. The file panel: **Open in Codepad...**, **Download**, **Delete...**. The editor: **Save**, **Find**,
  **Go to line**, **Format**; it does not complete closing tags.
- **Validate** runs the console's verification over the app's files ("No errors found"). It is not the tenant
  grammar: run `lint_project` too where the build server is connected, and fix every error first.
- **Add login screen...** opens **Configure Login**: Branding, Sign In, Sign Up, Password Reset, Verify (logo
  address, background, button and link colours, copyright, support email). xios3-app-basics `login.md` decides
  what goes in. Save writes it into the app's `index.xml`; it is the only login setting, so set it before **Test as**.
- The theme menu: **Its own theme** (kept in the app) or one of the project's themes. An app built with the
  xios3-app-basics design kit keeps its own theme; give the website and docs the matching project theme instead.
- **Preview app** runs it from Development without publishing.

**One app, one project.** An app built with the plugin's tenant server gets its project and its place in
Development from the tools in section 7. Do not also make it here with **New app...**.

## 6. Deployments

The project's **Deployments** tab is a pipeline: **My Code** (only you see it), **Private Preview** (only you can
sign in), **Project** (the project's main version), **Test** (frozen versions being tested), **Live** (tested
versions users see). A new app appears under Project as version 1.1.

The path: Project › **Test as 1.1** (a new address per version) › **Mark as Verified** › **Make Live** (answer **Go
live?**; the address stays) › **Connect Domain** (`A` record `83.140.241.4`). Every release gets a new address, so
customers get the domain. Each card's actions, every dialog and what each click does to the address, measured
2026-11-27: xios3-app-basics `deployment-pipeline.md`. Each move is the owner's word, and after every one run
`verify_deployment` or open the address yourself: the badge is the test status, not proof that an address answers.

- **Each Test as freezes everything in Development, and keeps it.** Nothing on the way deletes: `upload_project` and
  **Replace Project** add and overwrite files and never remove one (measured 2026-12-04), so old scripts are frozen
  into every version, readable before sign-in. **Remove from Test** and **Remove from Live** keep the frozen copy
  under Project; only **Delete Frozen Code** removes it, for good. With the owner's yes, delete unused files from My
  Code and Development before each Test as, and the frozen copies nothing serves. They take storage: when storage ran
  full (2026-10-30), every app on that tenant answered its signed-in calls with a fast 503 "Server Error #we" until
  it was cleared, and no change to an app fixes that.
- **Check the domain after each release and between releases.** A domain is bound to one version's address by name.
  On 2026-11-19 the platform republished every release under a new address and left a connected domain on the old
  one, which answered 404 "Webshare not found" with a valid certificate for almost four hours. Connect it again on
  the Live card (**Move Domain Here** or **Connect Domain**) or with `POST /webshares/domain` (cloudbackend-rest-api).

## 7. The same project from the plugin's tenant server

Measured 2026-12-03 on a live account, with the console's own board code read alongside. Where the tenant server is
connected, three calls do what sections 1 and 5 and the first card of section 6 do by hand:

| Step | Call | What it leaves |
| --- | --- | --- |
| The project | `create_project` with `name` | The project as **New Project** leaves it: a private group with a drive of its own (`p<id>://`), its `Development/` folder, and `Deployments/pipeline.xml` with a Project card at 1.1. A project of that name is reused and a pipeline it has is left as it is. Kind **App**, no description or image: **Edit...** adds them |
| My Code and its preview | `upload_project`, then `deploy` with `project` | The user's own copy in `home://Applications/<project_name>/`, served at `https://{tenant}-{username}-{name}.cloudbackend.cloud`. In the project's row the copy is the **My Code** card and its address the **Private Preview** card |
| The project's code | `upload_project` with `project` | The app in `p<id>://Development/<project_name>/`: the **Project** card, the Development tab's files, and what **Test as** freezes. Nothing is published, and it has no address until Test |

- **`create_project` changes the account.** A project takes three groups of the account's group limit (the project
  and its Owner and Administrator roles, measured 2026-12-03), and its name cannot change. Ask the owner first, with
  the name. The owner, an administrator or the Developer role may create one.
- **Without `project` the app has no Project card.** `deploy` then writes a tenant-wide pipeline with a Private
  Preview card only, and nothing on that board starts Test (measured 2026-12-01).
- **Upload to the project once the preview is verified, and again before each Test as.** The board freezes what is
  in Development, not what the preview serves.
- **One project, one app.** `upload_project` refuses a second app folder in a project, and a Development that holds
  an `index.xml` or `index.html` at its top: the console starts an app at the top before one in a folder of its own.
- **Leave My Code › Replace Project alone for a copy the tenant server made** (from the board's code, not provoked):
  it copies the copy's files, boot page included, to the top of Development, and the console then starts that app,
  not `Development/<app>/`. `upload_project` with `project` is this route's Replace Project. **Copy to My Code**
  takes a new folder when the name is taken (`<name>-2`), so it never writes into the tenant server's copy.
- The console adds `Resources/Settings/project.xml`, with the app recorded, when the project is first opened.
- `list_projects` names the account's projects and the app in each (`console_projects`).

## Not measured on 2026-11-26

Whether a free tenant still stops at five projects (each project is a group); the exact contrast at which the badge
says AA; whether **+ Add block** in the live preview gives a block a form; what choosing a project theme writes into
an app.

## Report to the owner

**Done** (project, theme settings, pages per category with which are Draft and why, website sections, app files,
the preview), **not done** (deployment, button links, placeholders), **gaps** (what the console could not do, with
the workaround), and **claims to check** before anything goes public.
