# From tenant to first customer — the launch path

The hand-written end-to-end guide from the CloudBackend documentation hub: the order of work for a first paid web application on CloudBackend PaaS, with a check for each step and the items the product has not settled yet. Its links point at the published manual. Read the Pre-flight section and the current step's section, not the whole file.

1 topics from the published CloudBackend documentation, generated on 2026-12-09. Each ends with its public source link; prefer the link when a detail matters, this file is a snapshot.

## Contents

- [From tenant to first customer: building a SaaS on CloudBackend PaaS](#from-tenant-to-first-customer-building-a-saas-on-cloudbackend-paas)

## From tenant to first customer: building a SaaS on CloudBackend PaaS

The end-to-end path for a developer building their first paid web application on CloudBackend PaaS: create the tenant, model the data, build a XIOS/3 application, give it a branded login screen, let users sign up, organise them into teams and roles, sell the first subscriptions, and deploy to a custom domain. Each step says what to do, the rule that is easiest to get wrong, how to check that it worked, and which published page has the detail. The published manual covers every step except selling (step 6), but spread over the Singularity database manual, the console pages and the XIOS/3 deployment guide; this page puts them in order.

Written 2026-10-06 against the documentation in this corpus and the live sign-up form at db.cloudbackend.com. Where a feature is announced but not released, it says so. Revised 2026-10-07 after the first launch that followed it end to end, on an early-access tenant: the pre-flight, the branches for a tenant that has no CRM or Price plans section, the rules marked *measured* and the deployment timeline in step 7 come from that run, not from the manual. Revised 2026-11-27 for the console's five-lane Deployments board (My Code, Private Preview, Project, Test, Live), measured on a throwaway project through two releases: step 7 and where step 3's login is set. Revised 2026-12-03 for the manual published on 2026-11-25 (release v2026.11.0), which has no Price plans section: step 6 no longer gives console steps or checkout markup, and the first subscriptions are sold by invoice (6b). Revised 2026-12-09 for the same manual's CRM, which is set up with an SMTP mail host of your choice and published (step 4), and for two pages it no longer has: Group Invites and the CRM's getting-started page.

### Before you start: the tenant

A tenant is the top-level group that owns every database, identity and deployment of one product. You create it once, with its **Owner** account, at [db.cloudbackend.com](https://db.cloudbackend.com/). The form asks for:

| Field | What to know |
| --- | --- |
| E-mail address | The Owner's e-mail. |
| Password | At least 16 characters. |
| Tenant/Organisation name | Lowercase letters a-z and digits 0-9 only ([GET /organizations/check](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/rest/tenant/getv1organizationscheck) tells you whether a name is free). It becomes part of every address the tenant has and cannot be changed later, so choose the product or company name you will still use in a year. |
| Referral code | The invite code you receive from early access ([early.cloudbackend.cloud](https://early.cloudbackend.cloud/)). |

Then, following [Onboarding](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/get-to-know/getting-started/onboarding) and [Identities](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities):

1. Sign in as the Owner and create an identity with the **Administrator** role. Do day-to-day administration as that identity and keep the Owner locked away: it is the only account that can delete the tenant, approve upgrades and configure where subscription revenue goes.
2. Create a **Developer** identity for building and testing, so test data lands in its database and not in the administrator's. Only Owner and Administrator exist as roles from the start, and an identity without a role cannot sign in to the console, so first create a role such as *Developer* (Identities › Manage Roles › Create…), give it at least read on Identities and Roles ([Role ACLs](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/role-acls)), and assign it to the identity.
3. Identities with a role sign in at `https://{tenant}.db.cloudbackend.com`; the Owner signs in at db.cloudbackend.com.

The tenant name also begins every deployment address: `https://{tenant}-{username}-….cloudbackend.cloud` for your own Private Preview, and `https://{tenant}-{project id}-{32 hex}.cloudbackend.cloud` for each version in Test and Live, a new one per version (step 7, measured 2026-11-27; the manual's [Deployments](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/deployments) page still describes the earlier board).

**Check it worked:** the Account section shows the tenant and your roles; the Identities section lists the Administrator and Developer identities, and the Developer identity can sign in at `https://{tenant}.db.cloudbackend.com`.

### Pre-flight: five minutes that decide the plan

Do this before step 1, signed in to the console. Each answer changes a later step, and finding out at that step costs a day.

| Look at | If | Then |
| --- | --- | --- |
| The console's left menu | **CRM** is missing (an early-access tenant, measured 2026-10-07: its address opens the Home page, and Account says "Early access preview. No paid products exist yet") | Step 4 takes the *CRM absent* branch (manual onboarding). Record it in the launch context as deferred, with that reason. The login keeps its `create` and `reset` links (step 3); until the CRM sends their mail, you create accounts by hand (4b). Payment is an invoice whatever the menu shows (step 6). |
| Your tools | The VS Code / Cursor extension is connected | Text files reach the tenant in one command. Otherwise every file goes up through the console's Upload Files dialog, so budget for it and keep the number of files small. |
| The browser you use for the console | It is the only profile you have | Every test as a customer is yours: a test identity you create and sign in with, in a **private window**. One session covers every CloudBackend host, and signing in from a normal tab replaces the console's session (measured). |
| Proxy, Datatypes, Identities | They are present | Everything in steps 1, 2 and 5 is available. |

**Check it worked:** the launch context says which branches apply and how files will reach the tenant.

### 1. Model the data

Decide, for every piece of data, whether it is a container, an object, a stream or a key/value before you design a screen. Start from the actors: everyone who signs in is an [identity](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/get-to-know/concepts/identity) with a private `home://` database. Shared data goes in a container on `tenant://` or on a [group](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/get-to-know/concepts/group)'s database, and access is granted to a [role](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/get-to-know/concepts/role) or group, never to individual users.

- Create one [datatype](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/datatypes) per kind of object and store it in `tenant://Settings/Datatypes`. Attached to a container it makes the container a table: the fields you filter on become indexed key/values, and the document itself goes in the object's first stream.
- The datatype file needs the `.xdt` extension, and only the Owner or an Administrator can write to `tenant://Settings/Datatypes`. Two doors put it there (measured 2026-10-07): the **Datatypes** section's toolbar **Upload**, or the CLI (`cd Settings/Datatypes`, then `upload`). The Database Explorer path the manual describes was not found.
- **Key names:** `title`, `author`, `date`, `id`, `name`, `summary` and the other reserved names ([Datatypes](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/datatypes) lists them) silently do nothing as index keys. Give the key a name outside that list; the element inside the document can keep its natural name.
- What the datatype buys today is display: the keys appear as columns in the Database Explorer and in bound components. Filtering on a custom key is not a given: on the tenant measured, custom keys showed *Indexed: NO* after upload, cloud-side extraction did not run until the CLI's `extract <object>` was called, and a `query -w` filter on such a key was not applied. Design the first version so it reads whole objects and filters in the application, and treat indexed filtering as something to prove (table below).
- An [ACL](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/get-to-know/concepts/acl) entry is a sum: read 1, write 2, delete 4, change ACL 8. Items inherit their parent's ACL. Keep at least one entry with change ACL on every item, or nobody can fix it later.

**Check it worked:** each datatype is in `tenant://Settings/Datatypes` and listed in the Datatypes section, and each shared container's ACL lists roles or groups rather than individual users. If the application filters on a custom key, run a control query: one that should match and one that should not; if both return the same rows, the key is not indexed. The manual says a datatype can be locked to a container as its schema, but not where to do it; ask before you rely on it.

### 2. Build the application

A XIOS/3 application is a manifest, one or more views and one or more processes. Small applications inline everything in one document ([Inline Package](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/application-packaging/inline-package)); larger ones use an [Advanced Package](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/application-packaging/advanced-package). Build it with the [Application Wizard](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/application-development/development-tools/application-wizard), [CodePad](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/application-development/development-tools/codepad) or [Visual Studio Code](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/application-development/development-tools/using-visual-studio-code).

- **The look is decided before the markup, and the first version is generated.** The `xios3-app-basics` skill's design kit turns the one-sentence idea into a design brief, a mood board and a *token theme*: the runtime's own mechanism (a `theme` element with `tokens="true"`, seed colours and type/shape knobs it derives every hover, border and selection from), so no view names a colour. Its generator then writes the first version: a list with search and an empty state, a detail with the fields to edit, New / Save / Delete, a status line and a phone layout, with the data logic in the process. Show the mood board, ask once ("this direction, or another?"), generate, upload, and iterate on the running app. A first version with sensible defaults in an hour beats the right answers to twenty questions.
- Every application lives in its own container, for example `home://Applications/planboard/`, and the manifest must be named `index.xml` to be deployable.
- Name every component: triggers and expressions find components by name.
- `bind` a grid or icon list to a container. Changes in the database appear in the component, and edits in the component go back to the database. There is no fetch or sync code to write.
- Object names cannot contain `? / \ ( ) # * : [ ] | % & < " ' ! { }`. Name objects from a timestamp or counter and keep the user's text in the content.
- **When the application needs JavaScript** (a browser-side model, a computation, a download): the JavaScript computes, the process writes. A document loaded from JavaScript and changed there is a copy that is never stored (measured 2026-10-07); the write path is the process's `database` operation (`create` with `content`) and `change` (`store … type="replaceText"`) followed by `save`. Hand values from JavaScript to the process through named, transparent inputs (`textarea` for anything with line breaks), and call JavaScript from steps with `<operation name="call" value="functionName"/>`, which waits for the function's promise. The copy-ready contract, with the list of authoring-guide calls that are not functions on the hosted runtime, is the xios3-app-basics skill's *JavaScript as steps* reference.
- **When the application calls an AI or another paid API**, it goes through the [Proxy](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy) section, so the key never enters the application. Three things to know before step 7: the proxy's ACL decides which of your users may call it; every call is billed to you, while the platform gives the application no way to check a user's subscription (step 6); and a request body the application may replace (`http-data` with `allow-override="true"`, which the [proxy format](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy/xml-format) requires for dynamic data) lets every admitted identity send any body, any model and any `max_tokens` on your key. Pin what can be pinned (`allow-override="false"` on the domain, the path and the headers), put a monthly spend limit on the key at the provider and give the proxy a key of its own, and state the per-call cost model in the launch context here, not at step 6. When the request body is JSON built with `eval="pct"`, an alias is substituted verbatim, so keep a JSON-escaped copy of any free text (the string `JSON.stringify(text)` produces, without its quotes) and embed that; `escape-string()` writes `\'`, which JSON rejects.
- **Development loop:** the runtime caches a module once loaded, and closing the application does not unload its process. Give JavaScript modules a versioned file name (`app.v3.js`) and reload the console page between runs. Uploads onto an existing object name do not complete by default; mint unique names.

**Check it worked:** the application opens from the Projects section and the bound list shows the container's objects; creating an object in the Database Explorer makes it appear in the list; on a phone-sized window the list comes first and the detail opens on a pick; no view or stylesheet of the app contains a hex colour. For a write the application makes, read the stored document back (CLI `cat`) instead of trusting what the screen shows.

### 3. Add the login screen

XIOS/3 ships a login application with the shape of the CloudBackend PaaS sign-in: the logo above a white card, the fields, one full-width button, and its own sign-up and password-reset pages in the same design. You configure it with one `<login>` element or with the Login Configurator ([Login Application](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/application-deployment/login-application)).

**Every login screen offers all three ways in: sign in, sign up and forgot password.** The sign-up and forgot-password links show only when `create` and `reset` are set, so always set both.

In the manifest:

1. Declare `xmlns:xlink="http://www.w3.org/1999/xlink"` on `<application>`.
2. Set `xlink:actuate="onRequest"` on your own process and views, and declare the desktop view first: after sign-in the login application opens the first view declared on every screen (measured 2026-11-05), so that view must also work on a phone. The xios3-app-basics kit's desktop view does.
3. Add `<process xlink:actuate="onLoad" xlink:href="xios://apps/login.xml"/>` before your main process.
4. Add a `<login>` element. The manual documents `background` (an image, a colour, or two colours separated by a comma for a bottom-up gradient; `dark="true|false"` tells the screen which text colour to use), `logo`, `title`, `description`, `copyright`, `create` and `reset` (each shows its link, with the element's text as the label) and `client`. The login application also reads `button` (the sign-in button's text), `buttonColor`, `linkColor` and `createPrompt` (the line before the sign-up link), and the element's `session` attribute: with `session="true"` the runtime keeps the user signed in across reloads (the session stays in the browser for seven days of use), without it every reload signs the user out. An app with a kept session needs a Sign out, a step with `<operation name="system"><logout silent="true"/></operation>` (without `silent` the runtime first asks "Log Off?" in a dialog of its own).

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
  <copyright>Copyright © 2026 Planboard AB</copyright>
</login>
```

The xios3-app-basics skill's design kit writes this element from the app's design, with a dark grid page like the CloudBackend PaaS sign-in (`login-bg.svg`) and a text-mark logo (`designkit.py app --login`), and checks it (`designkit.py login`).

Without editing the manifest, open the app in the project's **Development** tab and choose **Add login screen...** (**Edit login screen...** once there is one). Its **Configure Login** form (Branding, Sign In, Sign Up, Password Reset, Verify) writes this same element into the app's `index.xml` when you save; nothing is kept on a deployment card. Tick **Show EULA on user creation** there, and fill in both the create and the reset texts.

Measured 2026-11-27 on the console's Deployments board:

- The login is part of the app's code. Set it in Development **before Test as** (step 7): each version in Test and Live keeps the login it was frozen with, and the Live card's **Login:** row reads it from that version's `index.xml` (Configured or Not Configured). No deployment card has a login action any more.
- Keep the logo a file next to `index.xml` (below): it resolves against the app, so it follows each version to its new address. A logo given as an address on a Test or Live host breaks when that version leaves Live; if you type an `https://` address into the form, use your own domain. On 2026-10-07 the earlier configurator's folder pick wrote a path (`external/logo.svg`) that resolved to nothing and a `data:` URL broke its form; the 2026-11 form was not re-measured for either.

Measured 2026-11-05 on a Development deployment:

- In the manifest, a `logo` and a `background` that name a file next to `index.xml` render: the login application now resolves them against the app. (On 2026-10-07 a bare name was looked up in the login application's own folder.)
- **Create an account** opens the sign-up page (names, e-mail, username, a password of at least 16 characters, repeated), and **Forgot your password?** opens the reset page; `button`, `buttonColor`, `linkColor` and `createPrompt` take effect.
- The card is 470 px wide, so on a phone narrower than that it runs off the screen. The boot page that the CloudBackend plugin's tenant server writes fits it to the screen on all three pages (measured at 375 px); a deployment made with the console's Deploy Wizard keeps the overflow. The responsive card itself is the login application's to fix; it has been reported.
- Without a published `Tenant` container, the login's lookup of the tenant's licence text answers 404 in the browser console; the screen works.
- On a tenant without the CRM, the sign-up and reset flows may not finish (seen on 2026-10-07 with the earlier login application, not measured again). Keep both links on every app, a team tool included, set up the CRM before Live (step 4), and until then create customer accounts yourself (4b).
- Collect the brand assets now: the logo file (SVG, uploaded next to `index.xml`), the title, the description and the copyright holder.

**Check it worked:** the deployment's login shows the three ways in (Log in, Forgot your password?, Create an account) and each opens its page with your logo and colours; the app's `index.xml` in Development carries the `<login>` element, and once a version is in Live its card's **Login:** row says Configured.

### 4. Let users sign up

The `create` link opens the Create User application: the user picks a username, password and e-mail, the service checks that both are unused, creates the identity and sends a verification e-mail ([Creating and Managing Users](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/application-deployment/creating-and-managing-users)). Set up the CRM first, so that those e-mails go out through your own mail host, with your texts and look ([Send mail with CRM](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/crm/send-mail)):

1. Open **CRM** under Operations; the Owner and Administrators always have it. The first time, it creates the standard mails with their rules: a new password, deleting a user, a two-factor login code, a welcome mail with a verification link (it starts switched off) and a mail with a new verification link.
2. On the **Sending** tab, set up the mail host: an SMTP server of your choice (host, an encrypted port such as 587, username, password or API key) and the two addresses your mails come from and get replies to.
3. Adjust the mails, the design and the rules as you need them (a rule can filter on how long ago a user signed up or last logged in), save, then click **Publish**. Nothing reaches your users before that, and publishing needs the mail host.

**How long a password must be.** A user's password needs at least 16 characters, or 8 with MFA, unless your tenant sets its own minimum: the option `password.min-length`, a whole number from 8 to 128, which the Owner or an Administrator sets with [POST /tenantOptions](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/rest/tenant/postv1tenantOptions) (`<tenantOptions><option name="password.min-length" value="12"/></tenantOptions>`). It then applies to every user, with MFA or without. The minimum is checked when a password is set (sign-up, change and reset), so passwords set earlier keep working, and any other value answers 422. The REST card does not list this option yet. Read in the Baxide server source, release 26.1207.1 (`baxide-ws/src/ValidatedUserData.cc`, lines 63–86; `baxide-ws/src/resources/TenantOptions.cc`, lines 63–67); it has been there since release 26.1124.1. The tenant form at db.cloudbackend.com still asks for 16.

People who sign up belong to your tenant and are your legal responsibility; the manual recommends an end-user licence agreement ([Deployments](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/deployments)).

**Check it worked:** create an account through the deployed login screen with a test address; the verification mail arrives, and the new identity appears in the Identities section with no role.

#### 4b. When the tenant has no CRM: manual onboarding

This changes how accounts are made, not the login screen: the app keeps all three ways in (step 3). Until the CRM exists in your console, the sign-up and recovery flows may not finish, because their mail cannot go out, and the in-application `createUser` needs a captcha token the manual does not document. Onboard each customer by hand and write the steps down as a runbook in the project, so the second customer costs five minutes:

1. **Identities › Create**: username (lowercase letters and digits are safe), the customer's e-mail, a first password. Assign **no role**.
2. Send the customer **your domain** from step 7 and nothing else (without a domain, the Live address, with a word that it changes at every release). The console address must never reach a customer: a role-less identity that opens it is refused with "Unfortunately your role does not have permission to use this tool", and a customer who reads that assumes your product is broken.
3. Ask them to change the password at first sign-in. If the Forgot your password? flow does not finish before the CRM exists, an Administrator resets the password in Identities.
4. Keep a customer register in the project (identity, e-mail, plan, start date, invoice reference) and a log of every time you look at a customer's data with their consent. Add offboarding: remove the identity, which removes their `home://` data.

Record the step as **deferred: CRM** in the launch context; the check table accepts this substitute.

**Check it worked:** you create a test identity this way and sign in with it yourself, in a private window. At the deployment address it sees an empty application with its own data; at the console address it is refused.

### 5. Users, teams and roles

- **Customers get no role.** A role grants entry to the CloudBackend PaaS console. Identities created through a deployed application's login page have none, which is what you want: they use your application, not the database. Your own staff get identities with roles such as Developer, Tester or Support ([Create Role](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/create-role), [Manage Roles](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-roles)).
- **A customer organisation is a group** with its own database and roles ([Create Group](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-groups/create)). The manual no longer has a page on inviting someone to a group from the console: Group Invites left with release v2026.11.0. As that page had it, an invitation is accepted in the console's notification pane, which customers without a role never see. For customers, add members from your application instead; the [groups operation](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/reference/operations/groups) lists `invite` and `accept` among its instructions but does not document them yet (see the table below).
- **Two kinds of permission.** A role's group-level ACLs (Identities, Roles, Invitations, Subgroups and so on) decide who may *manage the group*, and for most roles they should be none ([Role ACLs](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/role-acls)). Access to *data* is the ACL on containers and objects, set in the Database Explorer and granted to the role or group.
- **Finer access inside a customer.** Roles belong to a group, so a Client role on an agency's group covers everything that role is granted in that group. When each client may see only their own projects, grant the ACL per project container, or give each client a sub-group of the agency's group.
- An application can manage users itself: the `tenant` operation's `createUser` and `deleteUser`, and the `groups` operation's `create type="role"`, `acl` and `addRole` ([Create Identity](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/create-identity) shows the markup).

**Check it worked:** for a team product, a test user invited to a customer group sees that group's data in your application and nothing from other groups. For a product sold to individuals, a role-less identity opens the application with its own empty data and is refused at the console. Run either check as the user, in a private window, never from the browser profile the console is signed in to.

### 6. Price plans and payments

The manual does not cover this step at present, so the path here is 6b. The Price plans section, two pages on setting up plans in the console and on starting a checkout from an application, left the manual with the release published on 2026-11-25 (v2026.11.0), and on 2026-12-03 an Owner's console had no Price plans entry in its left menu, while the CRM was there. This page no longer repeats the console steps or the checkout markup of those pages: nothing published stands behind them now.

The REST specification still lists the operations such a flow needs: account types, PayPal and Stripe credentials, purchases, purchase records and invoices ([Tenant REST operations](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/rest/tenant)), and a price list ([other operations](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/rest/other)). No page says how they fit together, or how an application checks that a subscription is active, so do not build a checkout from the operation list alone.

The tenant itself also needs a paid CloudBackend PaaS plan before it is used commercially; the plans are priced by the number of identities and groups ([cloudbackend.com/pricing](https://cloudbackend.com/pricing.html)), and the Owner changes plan under Manage plan on the [Account](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/account) page.

#### 6b. The first subscriptions: invoice

Sell the first subscriptions outside the platform: a price and interval agreed in writing, an invoice from your company, and the customer register from step 4b as the record of who has paid. The application must not try to check a subscription, because nothing documented answers that question, and the proxy's ACL (step 2) admits every identity you let in, so the register is also what you compare the proxy's usage against. Record the step as **deferred: Price plans**; return to it when the manual describes the section again.

**Check it worked:** the register names every live customer with a price and an invoice reference, and the launch context says the step is deferred and why.

### 7. Deploy and go live

([Application Deployment](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/application-deployment), [Managing Deployments](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/application-deployment/managing-deployments), [tutorial](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/tutorials/tutorials/application-deployment); they describe the earlier board)

A project's **Deployments** tab has five lanes: **My Code** and **Private Preview** (yours alone), **Project** (the code in Development), **Test** (up to three frozen versions) and **Live** (up to two, what your users see).

1. In the project's **Development** tab, run **Validate**, and the plugin's `lint_project` where it is connected: the board checks nothing, and there is no Deploy Anyway. Set the login now (step 3).
2. To try it privately: Project › **Copy to My Code**, then My Code › **Private Preview**, at `https://{tenant}-{username}-….cloudbackend.cloud`. The plugin's tenant server deploys there too, a Private Preview card on the tenant-wide board.
3. Project › **Test as 1.1** freezes version 1.1 at an address of its own. Test it as a customer would, then **Mark as Verified**.
4. **Make Live** (answer **Go live?**), then **Connect Domain**: the domain's `A` record points at `83.140.241.4`, with no other A or AAAA records, and the console requests the certificate.

Everything in a deployed container is publicly readable. Keep secrets out of it.

Measured 2026-11-27 on a throwaway project through two releases:

| Click | What happens | Address afterwards |
| --- | --- | --- |
| Project › **Test as 1.1** | About ten seconds of "Building the version…"; Project becomes 1.2, a frozen 1.1 appears under it, Test gets 1.1, **Unchecked** | a new `https://{tenant}-{project id}-{32 hex}.cloudbackend.cloud` |
| Test › **Mark as Verified** | The badge is the test status, not proof that the address answers | unchanged |
| Test › **Make Live** | **Go live?** warns about a version not marked as tested; the card moves to Live | **unchanged** |
| A changed file, **Test as 1.2**, **Make Live** | Live holds 1.2 and 1.1, each serving its own code; unchanged code is refused ("Move Failed") | 1.2 gets **its own new address** |
| **Connect Domain** | Asks for the domain, then the `A` record, then requests the certificate; not completed on the measured run | your domain |
| Live › **Remove from Live** | Unpublished; its frozen code stays under Project | **404** within seconds |

Every release has a new address and a Live address dies with its version, so the address to give customers is your domain. Connect it before anyone bookmarks a host, and move it to a new version with **Move Domain Here** on that version's Live card (not measured). The customer's address card: your domain (without one, the Live address, which changes at every release), the username, and not the console.

**Check it worked:** after each move, the card's address serves the version's `index.xml` (`verify_deployment`, or open it yourself; any path answers 200, so a status code proves nothing); the Live address opens the login screen with your logo; a role-less test identity, in a private window, signs in there; after the DNS change, your own domain does too, over HTTPS.

### 8. After launch

- The [Statistics](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/statistics) section shows connecting identities and usage; it has a switch for simulated demo data, so check that it is off before you read your own numbers.
- The [Support](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support) desk needs at least one category (Section) before users can file tickets.
- Users can delete their own account through the CRM's standard mail, set up in step 4.

### What is not settled yet

| Item | What the documentation says | Source |
| --- | --- | --- |
| Password recovery | Documented as built in since release v2026.11.0: the `reset` link opens a page that sends a reset e-mail (the earlier "upcoming feature" note is gone). Not measured here since then; without the CRM the mail may not go out (step 4b). | [Creating and Managing Users](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/application-deployment/creating-and-managing-users) |
| The CRM | The manual describes it in full and the login guide now points to it; its "has not been released yet" note left with release v2026.11.0. An early-access console may still lack the section (see the row on early-access tenants below). Confirm it is in your console before launch depends on it. | [Login Application](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/application-deployment/login-application), [CRM](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/crm) |
| Payment providers | For selling to your own customers nothing is documented since the manual dropped Price plans (2026-11-25); until then it named PayPal as the only provider. The REST specification has credential operations for PayPal and Stripe, and a purchase takes `invoice`, `paypal` or `stripe` as its payment method. | [Tenant REST operations](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/rest/tenant) |
| Checking a subscription | Not documented. The removed Price plans pages showed how to start a checkout and where the purchase record landed, but not how an application checks that a user's subscription is active, or whether one purchase can cover a whole group. The REST specification lists purchase records per tenant and per user; no page says how an application should read them. | [Tenant REST operations](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/rest/tenant) |
| Inviting customers to a group | The manual has had no page on console invitations since release v2026.11.0; before, they were accepted in the console's notification pane, which end users without a role cannot reach. The in-application markup (`invite`, `accept`) is named in the reference but not documented. | [groups operation](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/reference/operations/groups), [Manage Groups](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-groups) |
| Roles inside customer groups | Identities with a role may sign in to the console. The manual does not say whether a role in a customer group (rather than the tenant) does the same. Check before giving customers group roles. | [Identities](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities) |
| Testing payments | The manual documents no test mode. The REST cards for the PayPal and Stripe credential operations mention a sandbox; it has not been tried here. | [Tenant REST operations](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/rest/tenant) |
| Upgrading the tenant | The manual's Account page describes Manage plan: the Owner changes plan and pays with PayPal or Stripe from the Billing card. Not tried here; on 2026-10-07 an early-access account said "No paid products exist yet". cloudbackend.com lists the paid plans. | [Account](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/account) |
| The CRM on early-access tenants | The CRM section did not exist in the console of an early-access tenant on 2026-10-07, though the manual documents it in full; an Owner's console had it on 2026-12-03. Step 4b is the substitute until it appears. | [CRM](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/crm) |
| Price plans | The section left the manual with the release published on 2026-11-25, with no note on why or on what replaces it, and an Owner's console had no such entry on 2026-12-03. Step 6b is the path until the manual describes it again. | [The console](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview) |
| Filtering on custom datatype keys | Custom keys showed *Indexed: NO* after upload and a filter on them was not applied, while extraction ran only from the CLI. The manual names a schema lock without saying where it is. Prove indexing with a control query before an application relies on it. | [Datatypes](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/datatypes) |
| Who the proxy's `user id: 0` row admits | A proxy ACL row for user id 0 with Read is what let role-less identities call the proxy. Whether that means any signed-in identity or anyone at all, and so what the AI spend is exposed to, is not documented. | [Proxy](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy) |
| A domain across releases | On 2026-11-27 each release got a new address, so the domain is the only lasting one. Connect Domain was not completed and Move Domain Here not tried; the board's code says the domain moves to the Live version you pick. Try it on a second release before customers depend on it. | [Deployments](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/deployments) |
| In-application sign-up without the CRM | `createUser` needs a captcha `token`; its source is not documented, so the console's Identities › Create is the only onboarding door on a tenant without the CRM. | [Create Identity](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/create-identity) |
| The EULA box in the configurator | Read as unchecked after Save on 2026-10-07; whether it stuck is unknown. Check the Live login screen. | [Managing Deployments](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/application-deployment/managing-deployments) |

### Checking the whole path

| Step | Done when |
| --- | --- |
| Tenant | Administrator and Developer identities exist; the Owner is only used for owner-only tasks. |
| Pre-flight | The launch context says whether the CRM exists, how files reach the tenant, and that customer tests run in a private window. |
| Data model | Every shared container has a datatype and an ACL granted to roles or groups; any key the application filters on passed the control query. |
| Application | `index.xml` opens from Projects and the bound list follows changes in the database; the design brief and mood board are in the project and the user said yes to the direction; every write the application makes is read back from the stored document. |
| Login screen | The app's `index.xml` has the `<login>` element with all three ways in, set in Development before **Test as**; the Live card's **Login:** row says Configured. |
| Sign-up | A test sign-up receives the verification mail and becomes an identity with no role, **or** (CRM absent) a hand-created role-less identity signs in at the deployment and is refused at the console, and the runbook and register exist. |
| Teams and roles | A test user in one customer group cannot see another group's data, or, for individual customers, a role-less identity sees only its own data. Tested in a private window. |
| Price plans | The first customer has a written price and an invoice reference in the register, and the launch context records the step as deferred. |
| Deploy | Your domain answers over HTTPS with the Live version and its login screen with your logo; a test identity signs in there; no address from the board was given to a customer. |

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/authored/saas-launch-path>*

---
