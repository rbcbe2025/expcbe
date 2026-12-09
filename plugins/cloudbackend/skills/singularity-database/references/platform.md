# CloudBackend PaaS — the operations console

What an administrator sees and does in the CloudBackend PaaS console: identities, groups, datatypes, the database explorer, clients, deployments, statistics. Top-level pages only; the step-by-step pages for users and roles, the CRM, datatypes and operations are in their own reference files.

17 topics from the published CloudBackend documentation, generated on 2026-12-09. Each ends with its public source link; prefer the link when a detail matters, this file is a snapshot.

## Contents

- [CloudBackend Operations Platform](#cloudbackend-operations-platform)
- [Account](#account)
- [Build with Claude](#build-with-claude)
- [CLI](#cli)
- [Clients](#clients)
- [CRM](#crm)
- [Database Explorer](#database-explorer)
- [Datatypes](#datatypes)
- [Deployments](#deployments)
- [Home](#home)
- [Identities](#identities)
- [Projects](#projects)
- [Proxy](#proxy)
- [Statistics](#statistics)
- [Support](#support)
- [Tenant](#tenant)
- [Webhooks](#webhooks)

## CloudBackend Operations Platform

This chapter walks through CloudBackend PaaS, the web interface where you run your tenant on the CloudBackend Singularity Database. It follows the black menu on the left, one section per menu item.

There are also examples of how to use the interface, and some comparisons on how to do the equivalent via the CLI vs. in a program's process code, with links to the corresponding documentation.

The menu on the left is split into groups. Some items show only to those with the rights for them: `Tenant` and `Statistics` are for the tenant's `Owner` and `Administrator`. The arrow at the top of the menu folds it in and out. The picture under [Home](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/home) shows the whole menu.

- [Home](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/home) - your landing page
- [Tenant](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/tenant) - the tenant's landing page
- [Support](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support/cloudbackend-support) - support tickets you raise to CloudBackend

- [Projects](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/projects) creation and configuration
- [Deployments](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/deployments) management
- [Datatypes](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/datatypes) classification
- [Database](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/database-explorer) - the Database Explorer
- [Proxy](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy) configuration
- [Webhooks](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/webhooks) definition

- [Identities](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities) management
- [Service Helpdesk](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support) - support tickets from your end-users
- [Statistics](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/statistics) overview
- [CRM](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/crm) - automated e-mails to your users
- [Clients](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/clients) - the clients used for statistics
- [CLI](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/cli) - Command Line Interface

- **Documentation** - manuals and references

At the bottom of the menu, the profile button shows your name and your role. Click it for `Notifications`, `Account` and `Log out`.

#### More


Additional documentation about the SDK Web UI, the CLI and more is in other books. Open **Documentation** in the left menu and pick a book in the drop-down menu at the top right of that section.

#### Search

Type a question or a few words in `Ask or search the docs...` at the top of Documentation, such as `how do I make my app live`. The results come as you type, from every book, best first, each with the sentence that answers it. A misspelt word is corrected, and the words people use for a thing find the page that uses another, so `go live` finds Deployments. Click a result, or press Enter to open the first one; Escape clears the search.



*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview>*

---

## Account

The Account section shows the identity you are logged in with. Open it from `Account` in the menu of the profile button at the bottom of the left menu.


The strip at the top shows when you last signed in, from which client, and how many times you have signed in. Below it are these cards:

- **Profile** - your `Username`, `E-mail` and `Tenant name`. `Your data` has the `Download` button (see User Information below). `Cookies` shows whether analytics cookies are on, with a link to the `Cookie policy`.
- **Security** - `Multifactor authentication` with `Turn on` or `Turn off`, `Password` with `Change Password`, and `Email Preferences` with `Manage`, which sets which mailing groups reach your e-mail address.
- **Databases** - a tile per database you have access to, with its free space (see Databases and Roles below).
- **Danger zone** - `Delete Me` removes your access to this tenant; you get an e-mail with a link to finish it. The tenant's `Owner` also sees `Delete Tenant`, which permanently removes both databases, all identities, projects and deployments. This cannot be undone.

The column on the right holds `Plan`, `Your assigned roles`, `Tenant access` and `Legal`, where `EULA` shows the CloudBackend Tenant License Agreement.

`Tenant access` holds the important link to use as a customized login for the tenant identities. This is a required link to be used by any identity that needs to login to the database. `Copy` copies it.

> **Note:** Identities without any assigned role are not allowed to login to the database, this is because the database assumes them to be end-users of a SaaS application built on top of CloudBackend, which naturally should not have any access to the underlying database.

### User Information

To see all the information that is stored about you, press `Download` next to `Your data` in the Profile card. This opens the `User Information` window.


The window lists all the information that is stored about you. This includes, but is not limited to, your name, username, ids, e-mail, country, gender, time of creation and billing information. `Download information` saves a copy.

### Databases and Roles

The `Databases` card shows all databases that you have access to: your private `home` database, the shared `tenant` database, and the database of each project you are a member of. Each tile shows the space used and how much is free. Sometimes a database will not show up here, it is most likely because of the group it belongs to have not yet been mounted.

> **Tip:** Select a database to get further information about it under the tiles, double click on a database to explore it in the Database Explorer section.

`Your assigned roles`, in the right-hand column, tells you which role privileges you have been assigned. Roles give most commonly access to containers and objects within a database, but some roles also give administrative control over the tenant or a sub-group. Each group has its own roles, including the tenant. It is much more convenient to use roles to assign `ACLs` for a container or object, than giving a single identity the permissions. Learn more about identities and the creation of roles under the [Identities](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities) section.

### Change Password

Click `Change Password` in the Security card to receive a *Password recovery* e-mail, that allows you to change the password of your account.

### Manage plan

The tenant owner has `Manage plan` in the Plan card. It scrolls to the `Billing` card, which shows the current plan, the next charge, what the plan includes, this month's usage and the billing details. From there the owner can change plan and pay with PayPal or Stripe, edit the billing details, or cancel a paid plan, which stays active until the end of the period paid for. `Invoice History` lists every charge with its VAT and its invoice. Other identities see neither the Plan card nor the Billing card.

### CLI Commands

The Account information is available in the internal document `#Profile`. To list do:

**CLI Syntax**

```console
cat #Profile
cat #Profile#/profile/membername
cat #Profile#/profile/firstname
whoami 
```

For more information see:

- [cat](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/object-commands/print-object)
- [Who am I](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/identity-commands/who-am-i)

### Process Development Information

Example using account information.

**Process Syntax**

```xml
<alias name="userName" value="#Profile#/profile/username"/>
<alias name="adminGroupId" value="#Profile#/profile/roles/role[@name='Administrator']/@id"/>
<alias name="developerLogin" value="https://{#Profile#/profile/tenant}.db.cloudbackend.com"/> 
```

For more information see:

- [login](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/reference/operations/login)

#### Next

- [Projects](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/projects)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/account>*

---

## Build with Claude

Claude can build XIOS/3 apps for you. Connect it to your tenant with the CloudBackend connector and describe the app you want: Claude finds your projects, writes the views and processes, uploads them and checks them against the XIOS/3 schema. It does not deploy. When the app is ready, you take it to Test and Live yourself, on the project's `Deployments` tab.

> **Note:** The tenant's Owner turns on `Sign in with OAuth` once, under `Config` in [Tenant](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/tenant). Until then nobody in the tenant can sign in to the connector.

### What you need

- **Your tenant's name** - the first part of the address you sign in to.
- **The connector address** - `https://mcp.cloudbackend.com/mcp/<tenant>`, with your tenant's name at the end. Home's `Build with Claude` card shows yours.
- **The client ID** - `mcp`. Claude asks for it when it signs you in, and nothing else works in its place.

### Claude Code

In the terminal, the Claude desktop app's Code tab, VS Code or JetBrains. Install the CloudBackend PaaS plugin: it adds the connector and teaches Claude the current XIOS/3 components and operations, with a validator for the XML it writes. The quickest way is to paste this sentence, also on Home's `Build with Claude` card, into Claude Code:

**Paste into Claude Code**

```
Install the cloudbackend-paas plugin from the Claude Code marketplace CloudBackend/Claude_Plugin, ask me for my tenant name, and help me log in.
```

Or type these yourself:

**In Claude Code**

```sh
/plugin marketplace add CloudBackend/Claude_Plugin
/plugin install cloudbackend-paas@cloudbackend
```

1. Enter your tenant's name when the plugin asks for it, then restart Claude Code.
2. Type `/mcp`, choose the CloudBackend server and pick `Authenticate`.
3. Sign in with your CloudBackend account in the browser window that opens.

To add only the connector, without the plugin, run this in a terminal, with your tenant's name in place of `your-tenant`:

**In a terminal**

```sh
claude mcp add --transport http --client-id mcp cloudbackend https://mcp.cloudbackend.com/mcp/your-tenant
```

### Claude app: claude.ai, Claude Desktop and mobile

1. Open `Settings`, then `Connectors`, and choose `Add custom connector`.
2. Name it `CloudBackend` and enter your connector address, `https://mcp.cloudbackend.com/mcp/<tenant>`.
3. Open `Advanced settings`, enter `mcp` as the `OAuth Client ID` and leave the secret empty. Then choose `Add`.
4. Choose `Connect` and sign in with your CloudBackend account.

In a chat, check that CloudBackend is turned on in the tools menu. A connector you add on claude.ai or in Claude Desktop is in the mobile app too. On a Team or Enterprise plan, an Owner adds the connector once, in the organisation's settings; then each member connects it and signs in with their own CloudBackend account.

### Try it

- `List my projects`
- `Build a Hello World app with XIOS/3 in my home folder`
- `Add a search field to the contacts list in my Contacts project`
- `Which of my apps are deployed, and where?`

### What Claude does on its own, and what it asks about

Claude reads projects and uploads to the ones you asked it to change without asking: an upload is part of developing and publishes nothing. Claude asks first before it shares a project with the whole tenant, writes in a project you did not name, deletes files, or writes over a project it did not create.

- **Your own projects** - `home://Applications/`, private to you.
- **The tenant's** - `tenant://Applications/`, shared with everyone in the tenant.
- **A project's apps** - its Development folder, shared with the project's members. An archived project can not be used until it is reactivated in [Projects](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/projects).

### If signing in fails

- **Client not found, or an unknown client** - the client ID must be `mcp`. If you connected once before without it, remove the connector and add it again; in Claude Code, clear the server's sign-in in `/mcp` and authenticate again.
- **Nothing to sign in to** - the tenant has not turned on `Sign in with OAuth` yet. Ask the tenant's Owner.

#### Next

- [Tenant](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/tenant)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/build-with-claude>*

---

## CLI

Most of the functions available visually are also available as text commands in the Command Line Interface (CLI) of CloudBackend. The CLI section opens a console with the prompt `home://>`. Type `help` for usage.


Please see the separate CLI documentation below.

- **[CLI](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface)** — Test and verification tool to make it easy to see what you have stored in the database. Used for debugging while building apps. *(Web UI)*

#### Next

- [Tutorials](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/tutorials)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/cli>*

---

## Clients

The Clients section lets you name the clients that connect to the database, such as apps built on CloudBackend. The name is used to keep track of which client a user has logged in with. Knowing the clients allows gathering of statistics like how many users have logged in using iPhone vs Android, perceived latency, and geographical location of client usage. Projects that have multiple types of web user interfaces may use a unique name for each, for example a desktop or mobile web user interface.

**A client name must be defined here before an app can use it in its login.**

Click `Create Client` in the toolbar at the top right to add a client. While there are none, the card shows "No clients added yet" with a `Client Wizard...` link that does the same. Select a client to edit its `Name`, `Type` (Mobile, Web, Desktop, Cloud or IoT) and `Description` in the properties panel, and click `Save`. `Delete Client` removes the selected client. The client definitions are stored in `tenant://Settings/Clients`.


We suggest naming clients after broader product categories like iPhone, iPad or Android in order to gather useful statistics and user behavior. It is possible, but not recommended, to have one client for each model of a phone, like iPhone 12 and iPhone 13. Too much detail makes it harder to compare the uptake of users between clients, for instance iPhone vs Android, and it also complicates the use of the CRM.

> **Tip:** Use a short and clear name like `iPhone`, `Android`, or `Web` to name clients. These names are sent with all login requests to the database.

The defined clients are used by the automated CRM system, which lets you send e-mails to users that have logged in using a given client or have not logged in using it. If a service built on top of CloudBackend has both a web user interface and mobile apps, a rule can be made in the CRM system that notices that a user has not logged in using iPhone or Android, and then sends an automated e-mail suggesting that the user downloads the app from the app store and tries the mobile app. Likewise, if a user signed up using a mobile app, an e-mail can be sent automatically that tells the user about an available web user interface.

> **Note:** Do not use clients to keep track of marketing campaigns, partners and affiliates. A separate system exists that lets you name those too, which means that you can know both which partner, affiliate or marketing campaign a user came from and the clients they have used.

The partner and affiliate system is not released yet.

### CLI Commands

To list do:

**CLI Syntax**

```console
use tenant
cd Settings/Clients
ls
```

It is possible to define a client by manually creating a new client XML document with CodePad in the `tenant://Settings/Clients` container.

### Process Development Information

Example creating client.

**Process Syntax**

```xml
<operation name="database" value="tenant://Settings/Clients/">
  <create type="object" name="{$clientName}.xml">
    <content type="text/xml">
      <client type="Web" name="{$clientName}"></client>
    </content>
  </create>
</operation> 
```

For more information see:

- database create

#### Next

- [CLI](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/cli)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/clients>*

---

## CRM

CRM sends the e-mails your users get automatically: a welcome when they sign up, a new password when they forget theirs, a code when they log in with two factors. You find it under Operations in the left menu. The tenant's Owner and Administrators always have it, and other members do when they may edit the tenant's CRM.

Next to the title, `Scope` chooses whether you work on the tenant's own mails or on one project's. Then there are four tabs:

- `Rules` say which mail goes out on which event, and to whom.
- `Mail` is where you write the mails, with a preview beside the editor.
- `Design` gives every mail the same logo, colours, font and footer. A project's mails take their design from the project instead.
- `Sending` is the mail server the mails go out through, and who they come from.

Saving keeps your changes, but your users only see them once you click `Publish`, which you'll find on every tab. You need a mail server set up before you can publish.

To set it up step by step, from the mail host to the first published mail, see [Send mail with CRM](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/crm/send-mail).

#### Next

- [Send mail with CRM](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/crm/send-mail)



*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/crm>*

---

## Database Explorer

The Database Explorer lets you browse all the databases you have access to. Open **Database** in the left menu under **BUILD**. The page is called **Database Explorer**.

On the left, the **Databases** card shows a tree of your databases and the containers inside them. `home` is the private database of the logged in `identity`, and `tenant` is the database shared by the tenant. Each project also has its own database, which is shown with the project's name (for example `Plantly`). A project is a `group` in the tenant, and can limit which identities may be a member of it.

If you need the database of a group that is not shown, you can `mount` it in the `CLI`, and it will then show up in the Database Explorer. In code, use the process operation `mount` (see the SDK Web UI documentation for more information).


> **Tip:** You can restrict access to the contents of shared tenant database by setting ACLs on a container or object, or by creating groups that limit access to specified identities, or by using a combination of ACLs and groups.

#### Contents

On the right, the **Contents** card shows the containers and files in the container you selected. Double-click a container to open it. The path above the list shows where you are; click a part of it to go back. Type in the **Search Database...** box at the top right of the card to search. At the bottom of the card you see the current path and how much storage the database uses.

When a container is open, a bar above the list shows its schema, for example **Database accepts any objects**. Use **Define Schema** or **Select Schema** there to lock the container to a [datatype](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/datatypes).

#### Toolbar

The toolbar is at the top right of the page:

- **New Container**, **New File** and **Upload** show when a container is open. New File has a menu to choose the type of file.
- **Properties** opens and closes the Properties panel for the selected container or file.
- **Help** opens this page.
- The view buttons at the far right switch the Contents list between Grid List, Detailed List, Thumbnails and XML View. Point at a button to see its name.


You can upload new files to a container with **Upload**, or create one with **New File**. You can also create new containers. Unlike a table in a traditional database, a container may have sub-containers. Containers may also have ACLs that restrict access to the container for identities.

#### Right-click menus

Right-click a container or a file for more actions. For a container, you can for example choose **Open in CLI...**, **View ACL...**, **View Description...** (the schema of the container), **Query Container...**, **Export as CSV...**, **Publish...**, **Copy**, **Rename** and **Delete**. For a file, you can for example choose **Open**, **Edit**, **Preview**, **Inspect File...**, **View Streams...**, **View Meta-Data...**, **Download** and **Publish...**. The actions defined by the file's datatype are also in this menu.

When you choose one of the CLI actions, the CLI section opens with the command already written for you.

#### Drag and drop

Drag a container or a file onto a container in the tree or in the contents, whichever view mode they are in, to move it there. Drop it on the empty part of the contents to move it into the container that is open. A file can also be dragged into another database. A container cannot be moved to another database yet: copy it there, then delete it here. A container cannot be moved into itself or one of its own containers.

> **Tip:** For a container whose files have a datatype with indexed keys, **Grid List** shows a column for each key, read from the index without opening the files, and sorts by a key when you click its heading. See [Keep a list of plants](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/tutorials/keep-a-list-of-plants).

> **Tip:** In a large database, **Query Container...** is the quickest way to find data: its `query` command takes a condition in the query language, for example `-w "+type:text/xml +name:invoice*"`, that finds objects by their key/values. See [Query Container](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/container-commands/query-container) and the [Query Language](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/query-language).

#### Properties

Select a container or file and click **Properties** in the toolbar. The Properties panel opens on the right.

- **Key/Value Pairs** shows the `key/value` meta-data. Add one with **New Key...** or remove the selected one with **Delete**.
- For a container, **Deleted History (Containers and Files)** lists what was deleted in it. Click the refresh icon to update the list, and **Restore...** to bring an item back.
- For a file, **Version History** lists the earlier versions, with **Restore...**, and **Streams** lists the `streams` of the file, with **Add...**, **View...**, **Download...** and **Delete**.
- **Manage Container Access** or **Manage Object Access** is the `Access Control List (ACL)`. Each row has Read, Write, Delete and Edit tick boxes. Use **Add User...**, **Add Group...** and **Add Role...** to add a row, and **Delete** to remove the selected row. The rights of the Owner and Administrator roles cannot be changed here. For a container, the ACL also applies to new objects created inside it; **Cascade to Contents...** applies it to what is already there.



> **Tip:** Read more of how you setup the database and design its data model in this documentation under *Get to know*, [Concepts](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/get-to-know/concepts) and [Designing the data model](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/get-to-know/designing-the-data-model).

#### Next

- [Published](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/database-explorer/published)



*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/database-explorer>*

---

## Datatypes

Datatypes let you choose which indexed key data the database extracts automatically from the objects you store in it. A datatype also sets the icon of an object, its default actions like [`open`](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/reference/operations/open), `edit` and `preview`, and how the object may be displayed in some user interface components.

`Indexed key/values` let you search for information in a container by querying the container, instead of opening every object and looking inside. This affects both performance and how easy the code is to write, so design the data model so that the key/values can be extracted efficiently.

> **Note:** Information that is shown again and again in lists should always be indexed. Then a single query to a container gives all the information needed to fill the list.

#### The Datatypes Editor

Open **Datatypes** in the left menu under **BUILD**. The page is called **Datatypes Editor**. **Help** at the top right opens this page. The page has three cards:

- **My datatypes** (top left) shows the datatypes that are active in your tenant. Click **Upload** to add a datatype file from your computer, or **Create** to make a new one. Select a datatype to edit it in the Properties panel. Right-click it for **Download**, **Edit**, **View in CLI...** and **Delete**. Double-click it to show it in the CLI.
- **System datatypes** (bottom left) is a table of the datatypes built in to the platform, with Name, Mime and Description. Type in the **Filter by name…** box above the table to show only the ones whose name contains that text. Select one to view it, then click **Activate** at the bottom of the Properties panel to activate a copy of it in your tenant.
- **Library** (right) lists predefined datatypes for common file formats, such as images, audio, movies and office documents. Drag one over to My datatypes to activate it. **Activate All** under the list activates all of them after you confirm, but only activate the ones you need.


When you select a datatype, the Properties panel opens on the right. Close it with the **✕** in its top right corner. At the top are **Download** and **Delete**. Below them are these parts:

- **General**: Title, Icon, Mime, Element, Namespace and Description.
- **Actions**: pick Open, Edit or Preview in **Select action** to set the application used for that action.
- **Matching**: the file extensions and the secondary mime types that match the datatype, each with **New...** and **Delete**.
- **Indexing**: the key/value used in search, and the table of keys to extract automatically, with Key, XPath and an **Indexed** tick box, and **New...** and **Delete**.

For a datatype in My datatypes, click **Save** at the bottom of the panel to store your changes. For a system datatype or a Library datatype the fields are read-only, and the button at the bottom is **Activate**.


**Create** opens the **Create Datatype** dialog (Datatype Setup). It asks for the same information as the Properties panel: Basics, Actions, Matching and Indexing. Move between the pages with **Next** and **Previous**, and click **Create** to save the datatype. The title may hold letters, digits, spaces and `- _ . ( )`, here and in the Properties panel, and **Next** stays on the first page until it does.

> **Note:** Creating a new Datatype requires write access to `tenant://Settings/Datatypes` which the Administrator role has by default.

The datatype tells the database how to interpret the objects that you store in it (from binary files to XML documents). Right-click a datatype in My datatypes and choose **Edit** to edit the datatype document directly as XML for more settings.

> **Warning:** Try to avoid creating a catch-all datatype for any mime-type, unless you want to override pre-defined datatypes or system datatypes, for example, creating a datatype for "text/xml" without defining any namespace or element will override the built-in system datatype for XML Documents.

> **Tip:** If you have created a new XML language to store XML documents in the database as objects and need information from within the documents to show up in container listings (`db:result`), then use the `index` feature. `Index` allows you to use *XPath* expressions to select information to extract as key/value meta-data from XML documents automatically.

A datatype can also be locked to a container, and then acts as the database schema for that container. A datatype stored here affects how the database extracts information from objects. Datatypes are loaded automatically for every end-user of the tenant who logs in to the database or to a service built on top of the database.

#### Automatic key/value indexing

One of the key features of datatypes is the automatic indexing of `key/value` data that can be done on objects of the type `XML document`. Extraction from the `XML document` is done using XPath (learn how to use it in the XML Development documentation).

> **Note:** If you change values in the `key/value` returned from a container query, it will not update the information in the underlying XML document (object). Please make any changes within the XML document and save it, the datatype system of the database will then instead update the `key/value`.

> **Note:** If you change the definition of the datatypes `index key` it will not update the metadata information in the cloud database of an already existing object. Please make any changes within the XML document to be reindexed and save it. The datatype system of the database will then update the indexed `key/value`.

> **Note:** Binary formats such as images, movies, mp3 files etc have pre-defined key/values of meta-data that the system will extract if you configure a datatype to correspond to such objects. There are pre-defined datatypes available that you can upload to your tenant.

Any information contained in the XML document, either on attributes or as text nodes between `start` and `end` tags of elements can be indexed and referenced by XPath and stored as the `value` of a `key`.

- author
- category
- content
- contributor
- date
- entry
- feed
- generator
- icon
- id
- link
- logo
- name
- published
- rights
- source
- subtitle
- summary
- title
- updated
- uri
- size

The above is a list of keys that may **not** be used as keys. They are reserved by the system for other purposes. All other names on a key is allowed, as long as the key does not have any spaces in the name. The key names are case sensitive, hence an uppercase variation could be an option. Key names must start with a letter or underscore. Any name that is allowed to be used as the name of an element in XML (tag name), may be used as the name of the key. The `:` character is not allowed in the key name as it is reserved for defining a namespace prefix in XML.

Add the attribute `@index="false"` to any key that you do not want to be indexed, but still kept as key/value meta-data for the object. Indexed searchable keys take up more space than non-indexed, but choose them if you need to query a container using a key. If you only need information to show in a list, use non-indexed keys.

### CLI Commands

The Datatypes are stored in `tenant://Settings/Datatypes`. To list the tenant group's datatype objects do:

**CLI Syntax**

```console
use tenant
cd Settings
acl Datatypes
cd Datatypes
ls 
```

For more information see:

- [View a Datatype](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/database-commands/view-datatype)
- [List registered datatypes](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/database-commands/datatypes)

### Process Development Information

Example for creating a Datatype in the process language.

**Process Syntax**

```xml
<operation name="database" value="tenant://Settings/Datatypes">
  <create type="object" name="Airport.xdt" rename="false">
    <content type="text/xml">
      <type xmlns="https://cloudbackend.com/datatype.xsd" name="Airport" mime="text/xml" element="airport">
        <description>Airport in a location</description>
        <icon>icon://airplane2_landing</icon>
        <index>
          <key name="city" index="true" xpath="/airport/@city"/>
          <key name="country" index="true" xpath="/airport/@country"/>
          <key name="freetext" index="false" xpath="/airport/freetext"/>
        </index>
        <listviews/>
        <open/>
        <search/>
      </type>
    </content>
  </create>
</operation> 
```

For more information see:

- [Function datatype](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/reference/functions/datatype)
- [Tutorial example datatype](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/tutorials/notice-tutorial/datatype)

#### Further reading for developers

There is more information about using datatypes in the SDK Web UI documentation under [CloudBackend Database -> Managing Datatypes](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/cloudbackend-database/managing-datatypes). Here advanced information is available about datatypes that only affect a single user, making it possible to have different datatypes available depending who is logged in. These datatypes will not affect database extraction, for it to happen, the datatype needs to be stored in `tenant://Settings/Datatypes` and thereby available for all users of the tenant.

The entire XML document format for datatypes is further explained here: [XML format](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/datatypes/xml-format). Editing the native XML will open up all available features of datatypes.

The XML documentation contains related information for advanced developers.

- **SDK Web UI** — For developing web applications in Javascript and HTML with database connection. See code examples and tutorials. *(Javascript and HTML)*

- **[XML Development](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/xml/xml-development)** — Documentation for all XML related technologies like XML, XPath, XSLT, and XLink that are used by CloudBackend. *(XML)*

#### Next

- [XML format](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/datatypes/xml-format)



*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/datatypes>*

---

## Deployments

Deploy a project to make it available on its own address or domain. `Deployments` in the left menu shows a board with a lane for each project, and a project's own `Deployments` tab shows the same board for that project only. Each lane has five columns, and a card moves from left to right as the work goes from your own copy to what your users see:

- `My Code`: your own copy of the project's code, in your `home://Applications`. Only you see it.
- `Private Preview`: your copy running on an address only you can sign in to.
- `Project`: the project's main version, the code in its `Development` folder that everyone in the project works on. It is code, not published.
- `Test`: frozen versions being tested, each on its own address.
- `Live`: tested versions your users see, with the project's domains.

#### Moving a card

Drag a card to another column, or click it and use the buttons under it. A click selects the card and opens `Properties`, with its version, address, history and files; a drag does not. While a card moves it shows what it is doing, such as `Building the version` or `Copying file 120 of 800`.

- `Copy to My Code` on the Project card, or dragging it to `My Code`, makes your own copy.
- `Private Preview` on your copy runs it on your private address; `Stop Preview` takes that address down.
- `Replace Project`, from your copy or your preview, replaces the project's code with yours. The code it replaces is kept first, so a copy that stops part way is put back.
- `Test as` on the Project card freezes the project as the next version and puts it in Test. The version holds the app from `Development` and, when the project has them, its website and docs.
- `Make Live` on a Test card puts that same version live; nothing is copied again. Its files are checked first, and a version that was changed after it went to Test is refused.

Versions are numbered `major.minor`. Each version sent to Test takes the next minor number; `New Major Version` on the Project card starts the next major. Mark a Test version `Verified`, `Broken` or `Unchecked` as you test it. A version can go Live without being verified, or straight from Project, after a question that says so.

Only one change runs in a project at a time. When someone else is moving a card in the same project, the board says who and since when; try again when they are done. A window that was closed in the middle frees the project within 3 minutes. A move that fails is undone, and the board says what went wrong.

#### Addresses and domains

Each Test and Live version, and each Private Preview, is published on its own address with a random name, so it cannot be guessed or worked out from another one. `Copy Link` copies it. To use your own domain, add an A record for it pointing to `83.140.241.4` at your DNS provider, then use `Connect Domain` on a Live card. HTTPS is set up when you connect it; a domain whose certificate could not be issued yet says why under the card's address. `Move Domain Here` moves a domain to another Live version, and `Disconnect Domain` takes it off. A card with a domain cannot be removed until the domain is disconnected.

#### Going back and removing

Older versions of a Live card are listed under `Versions` in `Properties`; select one and press `Restore This Version` to make it live again, with the card's domains. Going back only changes which version runs; data the newer version wrote stays where it is. `Remove from Test` and `Remove from Live` take a version's address offline and then take the card off the board. If the address cannot be taken offline, the card stays.

The code each version was frozen from is kept in the project's database, under `Deployments/Code`. Only the newest few versions stay in Test and Live; an older one is taken offline when a new one comes, and its frozen code is kept as the project's history.

A version leaves out what the `.gitignore` at the top of the project lists, such as tools, caches, dependencies and keys. Its sign-in page comes with the code: set it in the project's `Development` tab. A version in Test or Live is locked: nobody can write to it without first changing its rights, but it can be read and removed.

> **Note:** Deployed projects are accessible from anyone on the Internet, please make sure you have a proper login page for users to login to for any deployed application.

Versions are published under the project's group, so their addresses use the project's group id:

**Test or Live version**

```console
https://[tenant]-[groupId]-[random name].cloudbackend.cloud
```

- **[How Deployment Works](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/guides/application-deployment)** — More information about how to deploy XIOS/3 applications can be found in the XIOS/3 documentation, here. *(XIOS/3 Documentation)*

- **[Deployment Tutorials](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/tutorials/tutorials/application-deployment)** — A practical tutorial for how to deploy your project can be found here. *(Learn to Deploy)*

#### User sign-up

You can enable the ability for users to sign-up to your published application from the login page. Any created user from your published application will show up as a new identity under the Identities section. If you do not want new users to be able to sign-up, please disable the sign-up capabilities for your application.

The login editor's `Verify` tab has `New users must verify their email before they can sign in`. When it is on, the login screen turns away a user who has not opened the link in the verification email yet, with the tab's message, which also shows after a new account is created. The link opens the app on its verify page, with the tab's title, description and button once the email is verified. Without a mail host of the tenant's own, CloudBackend sends the verification email; with one, switch on `New users must verify their email` in the project's `Mail` tab as well, which sends a verification email of its own next to the welcome email.

Users that have self-onboarded and signed up for your application will belong to your tenant, and legally be the responsibility of you.

> **Note:** It is highly recommended that you create an End-user License Agreement (EULA) that regulates the relationship between your tenant/organization and the end-user.

#### Copyright

Published application must follow copyright laws and not publish any content stored in the database that makes a copyright or trademark infringement to any third party. It is the publisher of the application that is solely responsible for any infringements.

### CLI Commands

Each address of a deployment is a publication of its live version, the same kind of publication as a [published container](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/database-explorer/published), but private and served as a running app on its own address. That is why deployments are listed among the tenant's publications:

**CLI Syntax**

```console
published -g/-t
```

> **Note:** Manage deployments in the Deployments section. Unpublishing a deployment's publication by hand takes its address down, and publishing a container by hand does not make a deployment: it opens in the published file viewer, not as an app.

For more information see:

- [Publish Container/Object](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/sharing-commands/publish-container)
- [Unpublish Container/Object](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/sharing-commands/unpublish-container)
- [Published Containers/Object](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/sharing-commands/published-container)

### Process Development Information

Example publishing.

**Process Syntax**

```xml
<alias name="published" value="tenant://Groups/.published"/>
<operation name="bind" value="$published">
  <component view="PubView" name="deploy_list" select="/db:result"/>
</operation> 
```

For more information see:

- mount

#### Next

- [Datatypes](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/datatypes)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/deployments>*

---

## Home

Home is your landing page in CloudBackend. It shows your projects and, for each one, the next step to take and why, so you can pick up where you left off. The menu on the left takes you to every other section.


CloudBackend PaaS enables you to quickly launch your next project on a secure and scalable virtual database, the CloudBackend Singularity Database, where multiple identities can communicate and selectively share data in the cloud, while at the same time keep important data private. Our SDKs for Web, Mobile, and IoT then allow for rapid app development with ready-made connections to The Singularity Database. Our SDK Web UI (XIOS/3) then allows for rapid app development with ready-made connections to The Singularity Database.

### What is on the page

- **Toolbar** - at the top right. `What's new` opens the news and changelogs, and a count on it tells you there is news you have not seen. `Invite friends`, for the tenant's Owner, gives a friend an owner account of their own. `Help` opens Support.
- **Your projects** - a card per project you are a member of. Under its name, the card shows the project's next step and why: `Add an app`, `Add a login screen`, `Take it to Test` or `Take it live`. The step opens the project's tab where you take it; the rest of the card opens the project. A live project has no next step. The project you were last in comes first, marked `Continue here`; if it is live, or you haven't opened one yet, the mark goes to the project deployed most recently that still has a next step. `New project` starts a project.
- **Overview** - how many projects the tenant has, how many are live and the last deploy. The Owner and Administrators also see this month's API calls against the plan's limit.
- **Next steps** - a few things that fit where the tenant is: before anything is live, setting up data, deciding who gets in, building the app with Claude and adding people to a project; once something is live, statistics, the next version, the Service Helpdesk, roles and webhooks.
- **No project yet** - `Start your first project`, then other ways to start: `Build with Claude` gives a sentence to paste into Claude Code and your tenant's connector address for the Claude app (see [Build with Claude](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/build-with-claude)), `Try a demo` makes a small app and its data in your private `home://` database, `Invite your team` (for the Owner), `Explore your database` and `Need a hand?`.
- **Getting started** - on the first visits, until your first app is on the web, Home shows `Let’s get your first app live` instead of the cards above. The Owner and Administrators see it while the tenant has no project and nothing live, and pick a path: `Build with Claude` (add the CloudBackend plugin to Claude, then describe your app and ask Claude to build it) or `Build in the console` (create a project, add an app from a template, deploy to Test). Each step ticks off when it is done. The console path's `Deploy to Test` opens the project's `Deployments` tab and moves the app to Test for you, without asking. Other users get three steps: open a project they are in, run its app, and see what is on the web. Once the app is on the web, Home shows its address and a few next steps. `Skip for now` or `Hide getting started` puts the cards back for good.

#### Next

- [Build with Claude](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/build-with-claude)
- [Tenant](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/tenant)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/home>*

---

## Identities

In the Identities section you manage the identities and roles of the tenant and of its projects. Here you create and delete `identities` and `roles`, and give roles to identities. All identities are members of the tenant, but they are not automatically members of the projects (groups) that are created, or of their databases. With the ACLs set on an identity, or on a role the identity has, you control what data each identity may view, create or delete.

The section has three parts:

- The toolbar at the top right: `New group...`, `Create...`, `Roles...` and `Help`.
- The `Projects` card on the left: a tree with `Tenant` at the top and the tenant's projects under it. The buttons under the tree act on what you select.
- The `Identities` card on the right: the identities of what you selected in the tree.


With `Tenant` selected, the right card lists the tenant's identities. Pick `Active` or `Deleted` at the top right of the card to see the active or the deleted identities, and type in `Search identities…` to find one by name, username or e-mail. Under the tree, `Tenant Settings...` opens the tenant's settings and `Explore...` opens the tenant's database in the [Database](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/database-explorer) section.

The tenant's `Owner` and `Administrator` see an `API access` card in an identity's `Details` panel. `Block User` asks you to confirm and then blocks the identity's API calls, and `Unblock User` allows them again. The card is not shown for the tenant's Owner or for yourself. The `Blocked` tab, next to `Identities`, lists the blocked identities; select one there to open its `Details`, where `Unblock User` allows its API calls again.

With a project selected, for example *Plantly*, the right card shows the project's `Members` and `Bans` tabs, and `Filter this project…` narrows the lists. The buttons under the tree are then `Project Settings...`, `Explore...`, `Details...` and `Delete...`. If you are a member of the project but not its owner, `Leave Project...` is shown as well. See [Manage Groups](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-groups).


### Super User - Owner

Best Practice: The *Owner* or root account is unique since it is not an `identity` of the tenant. It is the owner of the `tenant` and is only a member of the tenant, not an identity created under the `tenant` like all other identities. The Owner account is the only account that can **delete** the tenant and approve upgrades of the tenant to other subscription plans.

> **Note:** Keep this account locked away for security reasons, and make other identities for day to day work and development on the database (the e-mail used for the tenant owner account may be reused once). To make a super user, first create a new `identity` and then give it the *Administrator* role.

You can use the *Identities* section to create a few test users to try out applications while you build them in the database. If they should log in through a deployed project, do not give them a role. If you want them to try your application from inside the database and the *Projects* section, give them a role so they can log in, for instance "Tester".

> **Note:** Identities with a role log in on a different page than the owner of the tenant. Their login page is: `https://{tenant-name}.db.cloudbackend.com`. The blue bar at the bottom of the Identities section shows this link for your tenant under "Access the tenant dbPaaS using this link"; right-click it to copy it. Let every identity that should log in to the database know this link. In the link above, `{tenant-name}` is your tenant name, as shown in the Account section.

### CLI Commands

The Identities are automatically `members` of the group tenant. To list do:

**CLI Syntax**

```console
members tenant
roles 
```

For more information see:

- [Identity Commands](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/identity-commands)

### Process Development Information

Example searching for group members.

**Process Syntax**

```xml
<operation name="tenant">
  <searchUsers groupid="{$groupId}" query="{#IdentitiesView#searchIdentityInput}" count="{$pageCount}" offset="{$pageOffset}" deleted="{$pageDeleted}" responseAlias="groupIdentities"/>
</operation> 
```

#### Next

- [Create Identity](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/create-identity)
- [Create Role](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/create-role)
- [Role ACLs](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/role-acls)
- [Manage Roles](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-roles)
- [Remove Role](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/remove-role)
- [Remove Identity](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/remove-identity)
- [Manage Groups](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/manage-groups)



*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities>*

---

## Projects

A project is a [group](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/get-to-know/concepts/group) directly under the tenant group, with its own members and its own database. Only its members can see it. The `Projects` section shows the projects you are a member of as cards, with their image, short description and stage: `Beta`, `Idea` or `Paused`, and no tag for an active project. Click a card to open the project; `Projects` in the header above it takes you back.


### New Project

`New Project` in the toolbar at the top right, or `New Project...` when there are no projects yet, first asks what kind of project it is. The kind decides which tabs the project gets, and it can be changed at any time from the selector next to the project's name, where the kinds are called `App`, `Database` and `Development`; nothing entered is lost when switching.


| Kind | For | Tabs |
|---|---|---|
| **SaaS or App** | A product with users, pricing and go-to-market. | All tabs. `Website`, `Docs` and `Design` are there, and `Deployments` deploys the landing page, the docs and the app. |
| **Database and Analytics** | A managed database and analytics workspace. | `Overview`, `Docs`, `Design`, `Deployments` for the docs and `Files`. |
| **Development** | A code or component project, or an internal tool. | All tabs but `Personas`. `Docs` and `Design` are there, and `Deployments` deploys the docs and the app. |

Then give the project a name and the alias you will have in it. It may hold the letters a-z and A-Z, digits, spaces and hyphens, and cannot be the tenant's, or that of a project you already have.

The details are optional: the project's image (an icon from `Icon...`, an image already in a database from `From database...`, one from your computer with `Upload...`, or an address), a short description, shown on its card, and a long description, shown on its overview. `From database...` and `Upload...` take a PNG, JPEG, GIF or WebP image, and only the tenant's owners and administrators have them; everyone else picks an icon or types an address. `Write with AI` next to the long description has AI write it from the name and what the short and long descriptions already say, which are all it sends, to Claude Haiku through CloudBackend's AI service. Write a line about what the product does first; it needs that to build on. `Create` makes the project, mounts its database and opens it. You become its `Owner`. The database is mounted under the drive name configured for the project, or else the project's name, with the spaces taken out. When another database already has that name, a number is added: `MyProject2`, `MyProject3` and so on.

### The project page

The top of the page shows the project's image, name, kind and stage, and its long description. The project's `Owner` and `Administrator` can change the stage in the selector next to the kind: `Active`, `Beta`, `Idea` or `Paused`. The buttons at the top right are `Download`, `Archive...` and `Edit...`. `Edit...` opens the project's details, its image and descriptions. `Download` saves the project's settings as one XML file: its details, roadmap, personas, design, docs and website. Images and other files are not included.

`Archive...` hides the project from the list; nothing in it is deleted, and you can reactivate it at any time. An archived project still shows in the Identities tree, under Databases in Account and in the Database Explorer. `Show archived projects`, at the top right of the list, lists the archived ones, and opening one offers `Reactivate`, which shows it again, and `Delete...`. Only an archived project can be deleted: its database and everything in it are deleted, and its members lose access. This cannot be undone. Archive, reactivate and delete are for the project's `Owner` and `Administrator`.

The project's database holds a `Development` folder for the app's source, a `Resources` folder for what the tabs keep, such as `Resources/Roadmaps/roadmap.xml`, `Resources/Personas/personas.xml` and the website, docs and design, and a `Deployments` folder for the builds that are deployed. They are made when someone who may write to the database opens the project. A tab that needs the database says so when it is not mounted.

### Overview


The `Overview` tab sums the project up: tiles with the signals that matter for its kind, such as `Roadmap shipped`, `Personas that fit well`, `Docs published` and when the `Website` was last updated, or for a database project its storage; `Next up`, the roadmap items not yet shipped in priority order; `What needs attention`, such as an empty roadmap or no personas yet; the persona the product fits worst; and for a database project the name its database is mounted under.

### Development


The `Development` tab shows the source of the project's app, kept in the project's database. Keep the app's data outside `Development`, in containers of its own at the top of the project's database, as the tutorial's `Plants`. `Replace Project` empties `Development` before it copies new code in, and a version is built from it and write-locked, so data kept there would be lost or frozen with the code. A project has one app: the tree shows its folder under `Development`, the first folder there with an `index.xml`, which the project then keeps as its app even when other folders are added. Select a file in the tree on the left to edit it beside the tree, one file at a time: `Save` (Ctrl+S), `Find` (Ctrl+F; the arrow at its start shows a Replace row, Ctrl+H), `Go to line` (Ctrl+G) and `Format` (Ctrl+Shift+F) to indent XML and JSON. Selecting a folder leaves the open file as it is. `Open in Codepad...` opens the file in CodePad, `Download` saves a copy and `Delete...` deletes it for good, as a project has no trashcan. Right-click a file or folder to make a new file or folder, upload files or a whole folder with its subfolders, rename or delete it; new files and uploads go into that folder, or the folder of that file. Right-click the empty space below the files to add to the app's own folder. `New file`, `New folder`, `Upload files...` and `Upload folder...` under the tree do the same for the selected folder, or the folder of the selected file, and for the app's own folder while nothing is selected. A new file or folder appears in the tree, selected, with its name ready to type. Files can also be dropped on the tree. While the project has no app, members who may change the project get `New app...`, which asks for a name and a template, `Empty app` or `Hello World`, and creates the app in a folder of its own under `Development`; the name can have letters, digits, spaces and `_ . -` in it. Its `Import app...` card instead copies an app's folder from any drive into `Development` as the project's app. `Upload app...` instead uploads an app's folder, with its subfolders, as the project's app, and `Open project in XIDE...` opens the app in the XIDE application builder, with XIDE's own ways to create projects and apps hidden. It needs the project to have an app, and one you can change.

When the open file has changes that are not saved and you pick another one, you are asked to `Save`, `Discard changes` or `Keep editing`; closing the question keeps editing. Opening another project or section does not ask: the changes stay until you pick the file again.

An image shows in place of the editor, on a checkerboard; `White` and `Black` change it, so a white or a black icon stays visible. An SVG shows as a picture, and `Code` opens its source in the editor; `Picture` shows it with your changes, saved or not. Other files can only be downloaded.

The switch above the tree picks which code the tab shows, in the order the Deployments board moves it. Under `Private`, `My Code` lists your own copies, made with `Copy to My Code` on the board and kept in your `home://Applications`; only you see them, and you can edit them. With a copy open, `Delete this copy...` deletes it for good, with its record on the board. Under `Shared`, `Project` is the project's code, which members who may change the project edit, followed by the versions on `Test` and `Live`, newest first. `Older versions`, under `History`, lists the earlier versions the board still keeps; it is greyed out until there are any. A version from Test, Live or Older versions opens read-only: its files can be read, validated and downloaded, and `Preview` runs that version, but the tab offers nothing that changes it, and Find and Go to line are off in its files. Only versions kept in the project's own drive or in the tenant's Deployments are listed. Switching keeps the picked file selected when the other version has it, and the switch follows copies and moves made on the board without a reload.

The buttons at the top, beside `Open project in XIDE...`, are for the app, and the heading of the files names it and says `Login screen` or `No login screen`. `Add login screen...` opens the Login Configurator, which writes the login screen into the app's `index.xml`, so the app asks for a sign in before it opens; `Edit login screen...` changes it, and `Remove login screen` in the configurator takes it out again. People who create an account on the login screen join the project as members. The theme picker shows the theme the app runs with, its colours and its name; members who may change the project click it to pick `Its own theme` or one of the project's themes made under [Design](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/projects/design), and keeps it in step when that theme is saved, and `Edit in Design` under the themes opens the one in use there. A click outside the themes or Escape closes them. An app that has a theme of its own is asked about first; its own theme is kept in `theme.own.xml` and comes back when you pick `Its own theme` again. `Validate` checks the app's applications, views and processes and lists what is broken, file by file, without deploying anything. `Preview app` opens the app in a tab of its own, as it runs when deployed; allow pop-ups for the site if the browser blocks it. The app's code runs in your browser with your session and can act as you, so the first time an app of the project runs, here or with `Run app` in the Design preview, you are asked whether you trust the project. The browser remembers that for you and that project, and does not ask again until its site data is cleared.

### Website, Docs, Design and Roadmap

The `Website`, `Docs` and `Design` tabs hold the project's [Website](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/projects/website), its [Docs](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/projects/docs) and the [Design](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/projects/design) they share; `Preview` in each opens the live preview, and the [Roadmap](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/projects/roadmap) tab plans the work.

### Personas


The `Personas` tab describes who you build for. `New Persona...` asks for a name, a role or context, their core need, how well the product fits them today in percent, their biggest gap and a colour. Open a persona to change it or delete it with `Delete` in the dialog, or right-click it to edit or delete it. Roadmap items can be tagged with the personas they serve, and the website can show the personas and their fit.

`Suggest with AI` has AI suggest personas the project does not have yet, and `Re-score with AI` has it propose a new fit and gap for the ones there are; it shows once the project has a persona. Both send the project's name and description, its personas, the website's copy and the app's source; `Re-score with AI` also sends the roadmap's items. The suggestions open in a list: tick the ones to add and click `Add`, or type a direction and click `Suggest again`. A fit from AI is its estimate on a fixed scale, rounded to steps of 5, and a re-score keeps a fit that would move by less than 10. Only one of the two runs at a time. The AI requests below go to Claude Haiku through CloudBackend's AI service. Where a request sends the app's source, that is up to 40,000 characters of the text files in Development (.xml, .js, .mjs, .css, .json, .md, .txt, .xsl and .html). Files and folders named like config or secrets, such as .env, config, keys, secrets, credentials, tokens or private, are left out, but a key written into any other file goes too.

### Files


The `Files` tab shows everything stored in the project's database. The tiles at the top show its `Storage`, `Utilization` and how many `Containers` and `Objects` it holds. Click a folder to open it, double-click a file to download it, and right-click a file or folder and choose `Delete...` to delete it for good. The project's own folders, `Development`, `Resources` with its stores, `Deployments` and `ProjectImage`, and what is in them, cannot be deleted; what you make in `Development` or next to them can. `Upload files...` and `Upload folder...`, at the top right, upload into the selected folder, and files or folders dropped on the list are uploaded too.

### Deployments

The `Deployments` tab shows the project's lane of the Deployments board: your own copy, your private preview, the project's code, and the versions in Test and Live. Each version holds the app and, when the project has them, its website and docs. See [Deployments](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/deployments).

### Mail

The `Mail` tab sets what the project sends by e-mail. It shows only to the tenant's `Owner` and `Administrator`, unless their right to write to the tenant's CRM has been taken away. The mails are sent through the mail host set up in the `Sending` tab of the [CRM](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/crm).

The `Welcome mail` is sent when someone joins the project. The `Sign-up mail` is sent to an account made on the project's app, and people who sign up there get it instead of the tenant's sign-up mail. Switch each on with `On`. In the subject and the message, `[firstname]` and `[project]` are filled in, and `[app]` is the project's published app.

With `New users must verify their email` under `Email verification`, an account made on the project's app also gets a verification mail, apart from the sign-up mail: `Verify your email for` the project, one line and a `Verify your email` button to `[app]/?verify=` and a code, which opens the app's verify page. It is sent as a standard mail, which a user can't switch off, in the layout of the CRM's standard mails, but with the colours, font, copyright and logo of the project's Design tab, like the other two: the standard mails' layout gives a mail from a project the design of that project, and the tenant's own mails, and those of a project without a design, the tenant's. Only the CRM's **Publish** writes that layout, since every password, MFA and verification mail uses it: after a change to a project's Design tab, or the first time a project's verification mail is switched on, publish the CRM once for the verification mail to carry the project's design. A project that is removed goes back to the tenant's design at the next Publish. It needs the project's published app; without one it stays out, and Save says so. The project's mails on sign-up take the place of the tenant's, so with it off, people who sign up on the app get no verification mail, and with only it on, they get no sign-up mail. The app turns away a user who has not verified only when its login screen says so: switch on `New users must verify their email before they can sign in` on the `Verify` tab of the app's login screen as well. The two are set apart, the one for the project and the other for each app.

The mails go out from the `Sender name` and `Sender address` at the top, at first the sender of the CRM. The address must be a verified sender on your mail host. The preview shows the mail picked under `Mail` in the project's `Layout`, with the colours, font, copyright and logo of the project's Design tab. Without a logo address there, the mails show the project's image when it has an https address, and a logo that isn't https is left out. `Save` publishes the project's mails at once, the backend sends them also when nobody from your team is signed in, and `Send me a test` sends you the saved welcome mail. `Rules and other events: open in CRM` opens the project's scope in the CRM.

- **SDK Web UI** — For developing web applications in Javascript and HTML with database connection. See code examples and tutorials. *(Javascript and HTML)*

### Process Development Information

A project's database is mounted under the drive name configured for the project, or else the project's name, with the spaces taken out and a number added when another database already has that name, such as `MyProject2`. An application in its `Development` folder is opened by that name:

**Process Syntax**

```xml
<operation name="open" value="MyProject://Development/MyApp/index.xml"/> 
```

For more information see:

- [open](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/reference/operations/open)

#### Next

- [Website](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/projects/website)



*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/projects>*

---

## Proxy

A `Proxy Service` defines how to connect to an external API endpoint that requires authentication. The proxy object specifies the target domain, headers, and other settings required to make requests securely. You usually create a proxy in the [Create Proxy](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy/web-ui) dialog, which makes a simple proxy and stores it in `tenant://Settings/Proxy`.

#### The API Proxy Configurator

Open **Proxy** in the left menu under **BUILD**. The page is called **API Proxy Configurator**. The **Proxies** card shows one icon per proxy. The toolbar at the top right has:

- **Upload**: add a proxy file (.cbc) from your computer.
- **Download**: save the selected proxy to your computer.
- **Create**: open the Create Proxy dialog.
- **Delete**: delete the selected proxy.
- **Help**: open this page.


Select a proxy to open its Properties panel on the right. Close it with the **✕** in its top right corner. The panel shows the **Name of proxy (used in channel operation)**, the **API Access Control List** (see [Proxy Setup (Web UI)](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy/web-ui)), a code example for calling the proxy, and **Advanced Options...**, which opens the proxy XML in CodePad. Right-click a proxy for **Download**, **Edit**, **View in CLI...** and **Delete**.

#### Minimal proxy definition

When created through the Create Proxy dialog, a proxy object may look like this:

**Minimal Proxy XML**

```xml
<proxy xmlns="https://cloudbackend.com/proxy.xsd"
   name="myproxy"
   service="myproxy">
  <http-domain allow-override="false">https://api.themoviedb.org/3/discover/movie</http-domain>
  <http-header allow-override="false" name="Authorization" value="Bearer ${secret}"/>
</proxy>
```

> **Note:** Sensitive values such as API keys are stored in a `keyring`. When referenced in a proxy, they appear as `${secret}` for security and reusability.

#### Using a proxy in process code

To call a proxy from your process, use the `channel` operation. The channel binds to the proxy and executes the request.

**Channel Operation Example**

```xml
<operation name="channel">
  <name>myproxy</name>
  <proxy>myproxy</proxy>
  <title>My Proxy</title>
  <protocol>HTTPS</protocol>
  <adapter path="/" type="CompactJSON"/>
</operation>
```

> **Tip:** Channels let you treat external APIs like native services within CloudBackend processes. The `adapter` defines how to map the response format (e.g. JSON, XML) into usable process data.

The example above shows a minimal proxy and its use with a channel. However, the `proxy` definition also supports many additional elements such as `method`, `http-data`, `http-params`, and advanced header/variable handling. A complete list of all options is described in the [XML format](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy/xml-format).

The XML documentation contains related information for advanced developers.

- **SDK Web UI** — For developing web applications in Javascript and HTML with database connection. See code examples and tutorials. *(Javascript and HTML)*

- **[XML Development](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/xml/xml-development)** — Documentation for all XML related technologies like XML, XPath, XSLT, and XLink that are used by CloudBackend. *(XML)*

#### Next

- [Proxy Setup (Web UI)](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy/web-ui)
- [XML format](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy/xml-format)



*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy>*

---

## Statistics

The Statistics section, `Tenant Statistics`, gives an overview of the identities that connect and how the Singularity Database is used: real-time statistics of tenant usage of data, groups, and identities. Only the Owner and Administrators have it in their menu.

The tiles and charts show, for example, the number of users, the monthly active users, the daily signups and the revenue (MRR). Switch between the `Master` and `Conversion` views at the top right.

The `Demo Data` switch at the top left turns on simulated demo data. `Edit` next to it lets you change the tiles, with `Add Widget`; click `Done` when you are finished.


#### Next

- [CRM](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/crm)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/statistics>*

---

## Support

### Service Helpdesk - Tickets

This section describes the `Service Helpdesk`, in the *Operations* part of the menu. It holds the feedback and support tickets from the users of your tenant's service. Here you can:

- Create new tickets or feedback
- Write messages and clarifications on a ticket
- Close or delete a ticket

Tickets that you send to CloudBackend are not handled here, but in `Support` at the top of the menu. See [CloudBackend Support](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support/cloudbackend-support).

The `Tickets` card lists the tickets. Type in `Filter tickets by subject, status, area, user…` to narrow the list, and use the tabs above the table: `All`, and one tab per ticket type, for example `Feedback` and `Product`. `Refresh` at the top right of the card reloads the list.

The Service Helpdesk has different views and functions depending on your role. The role is determined at login. The Owner and Administrators answer tickets; other members create them.

Hover over a button to see a brief description of what it does.

> **Warning:** The support system needs at least one `Ticket type`, and every ticket type needs at least one `Area`.

With several ticket types and areas it is easier to sort the tickets and divide them between specialized people in the support organization.

> **Tip:** Right-click a ticket to open a small menu.

> **Tip:** To create support tickets, the member needs an identity role with at least **Identities** with **read** permission.

#### Next

- [Owner](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support/owner)
- [Member](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support/member)
- [Administrator](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support/administrator)
- [CloudBackend Support](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support/cloudbackend-support)



*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support>*

---

## Tenant

Tenant is where you look after the tenant as a whole. Only its `Owner` and `Administrators` see it in the menu. Its three cards take you to the three things you do here:

- **Create an identity** opens [Create Identity](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities/create-identity) in [Identities](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities), so you can give each person on your team an identity with the roles they need.
- **Publications** lets you see and stop what people have published.
- **Settings** is the tenant's branding, configuration and legal text.

### Manage Publications

If someone has published something that shouldn't be out there, you can block it. Under `Block a publication`, give the publication's name and its owner's username or user ID and click `Block`; if you have the link, `Add from URL...` fills in the fields for you. Blocked publications are listed below, and `Unblock` lets one be opened again.

The tenant owner also has an `All publications` tab. It lists everything published on your `home://`, on `tenant://` and on the drive of every project you are a member of: its name, what it is, and whether it is public or private. Select one to see its folder. Other members' own publications are not listed. `Unpublish...` takes down the selected publication, and `Unpublish all but protected...` everything in the list except the protected ones: the tenant's settings, which the login page reads, and its project images. A deployment's card leaves the [Deployments](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/deployments) board and its domains are disconnected.

> **Warning:** Unpublishing can't be undone: the links stop working for everyone who has them.

### Settings

Settings has three tabs.

- `Login Screen` is how your login page looks: the logo and background image, the messages people see before and after they sign in, and the colours. Turn on `Apply branding on external pages` to use the same look on published pages. `Preview Login` shows the result before you save.
- `Config` holds the tenant's display name and your own configuration keys, next to the standard ones, which you can read but not change. Here you can also require `Proof of work on sign-up`: the browser then solves a short puzzle before anyone signs up to your apps, which slows down bots. You choose how hard the puzzle is; owners and administrators adding identities skip it. With `Verified email to sign in` set to `Require`, identities who haven't verified their email address can't sign in to CloudBackend PaaS until they do, and are sent a link when they try; your apps and the API are not affected, and the tenant's `Owner` always can sign in. Turn it on only once the tenant has a mail host and the CRM's verification mail, or nobody gets the link. `Sign in with OAuth` sets up Keycloak for the tenant, which the CloudBackend MCP connector for Claude needs to sign your users in.
- `Legal` is the EULA. Edit it here, and choose whether new users see it the first time they sign in and whether it shows on the login screen of your deployments.

#### Next

- [Account](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/account)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/tenant>*

---

## Webhooks

### Understanding inbound webhooks

Webhooks let external services, like computers, apps and IoT appliances, send data directly into CloudBackend to be stored in specific containers.

When triggered, a webhook stores the received POST request in the container and object you specify.

#### The Webhooks Configurator

Open **Webhooks** in the left menu under **BUILD**. The page is called **Webhooks Configurator**. The **Webhooks** card shows the webhook definitions stored in `tenant://Settings/Webhooks`, one icon each. The toolbar at the top right has **Upload**, **Download**, **Create**, **Delete** and **Help**. Download and Delete work on the selected webhook.


#### Create the webhook definition

1. Click **Create** in the toolbar. (When there are no webhooks yet, you can also click the **Create** link in the Webhooks card.)
2. In the **Create Webhook** dialog, enter a **Name**. Use letters, numbers, dot, dash and underscore.
3. Tick **Save API secret** if you want to be able to look up the secrets of the webhook's API keys later. The secrets are then stored in plain text in the webhook's configuration file, and you can see them with **View...** in the Properties panel.
4. Click **Create**.


#### Set the properties

Select the webhook to open its Properties panel on the right. Close it with the **✕** in its top right corner.

- **Webhook URL** at the top is the address that external services call. Click the copy icon next to it to copy it, or click the address to open it in a new browser tab.
- Under **Received data**, click **Receiving container** to choose the container where incoming data is stored.
- Enter the **File name** and pick the **Extension**. Pick an extension that matches the data type, e.g., `.xml`, `.json`, `.txt`, `.jpg`, `.png`.
- If **Overwrite file?** is ticked, each new request replaces the file. If it is not ticked, names get a trailing timestamp to be unique.
- Under **Stored HTTP headers (optional)**, click **Add...** and enter the name of an incoming HTTP header to store it in the result. **Remove** removes the selected header.
- Under **API keys (required)**, click **Add...**. In the **Create API Key** dialog, enter a **Key name** and click **OK**. A secret is generated for the key, and the key is listed with its name and id. A webhook needs at least one key.
- If **Save API secret** was ticked when the webhook was created, select a key and click **View...**. The **Key Secret** window shows the secret; click it to copy it.
- **Revoke** removes the selected key, so callers that use it are no longer let in.

#### Data model matching a Datatype for automation of meta data extraction

> **Tip:** By formatting the incoming data as an XML object to match a defined `Datatype`, the CloudBackend service will extract the meta data keys.

For more information on this, see the [Datatypes](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/datatypes) section.

#### Calling a webhook from an external service

Once a webhook is created, external services can be configured to send their outbound webhook events into CloudBackend.

The external service must be set up with:

- Your 45 character secret, pasted in place of `<API-KEY-SECRET>` in the calling script.
- A `Content-Type` header matching the file ending defined in the webhook’s `object` element
  (e.g., `application/json`, `text/xml`, `text/plain`, `image/jpeg`, `image/png`)
- The payload data, which will be stored in the tenant database according to the webhook definition
- Incoming data will be written into a document defined by the `object` element.
- The webhook URL: `https://api.cloudbackend.com/v1/hook/{tenantName}/{webhook_name}/`, which you can copy from the Properties panel.

#### Code examples in bash

**Example: bash posting a news update - two variants**

*bash1*

```sh
#!/usr/bin/bash
SOURCE=`hostname`
curl --request POST \
     --header 'Authorization: Bearer API-KEY-SECRET' \
     --header 'Content-Type: text/xml' \
     --data "<newsfeed>Solsken i ${SOURCE}</newsfeed>" \
     https://api.cloudbackend.com/v1/hook/{tenantName}/{webhook_name}/
echo
echo ${SOURCE}
```

*bash2*

```sh
#!/usr/bin/bash
SOURCE=`hostname`
curl -X POST \
     -H 'Authorization: Bearer API-KEY-SECRET' \
     -H 'Content-Type: text/xml' \
     -d "<newsfeed>Molnigt med lätt regn i ${SOURCE}</newsfeed>" \
     https://api.cloudbackend.com/v1/hook/{tenantName}/{webhook_name}/
echo
echo ${SOURCE}
```

#### Upload a binary file

**Example: bash upload an image**

*jpeg*

```sh
#!/usr/bin/bash
PIC=/home/me/Pictures/IMG_19825.jpg
curl -X POST \
     -H 'Authorization: Bearer API-KEY-SECRET' \
     -H 'Content-Type: image/jpeg' \
     --data-binary @${PIC} \
     https://api.cloudbackend.com/v1/hook/{tenantName}/{webhook_name}/
echo
echo ${PIC}
```

*png*

```sh
#!/usr/bin/bash
PIC=/home/me/Pictures/graph1.png
curl -X POST \
     -H 'Authorization: Bearer API-KEY-SECRET' \
     -H 'Content-Type: image/png' \
     --data-binary @${PIC} \
     https://api.cloudbackend.com/v1/hook/{tenantName}/{webhook_name}/
echo
echo ${PIC}
```

#### Code example in python

**Example: python posting a news update**

*python*

```python
#!/usr/bin/python3
import requests
import subprocess

rootstart= "<newsfeed>"
rootend  = "</newsfeed>"
output   = subprocess.check_output(["hostname"], text=True).rstrip('\r\n')
message  = "Cloudy at " + output
payload  = rootstart + message + rootend

url     = 'https://api.cloudbackend.com/v1/hook/...'
headers = {"Authorization": "Bearer API-KEY-SECRET",
           "Content-Type": "text/xml"}

def post_news():
    res = requests.post(url, data=payload, headers=headers)
    print(res)

post_news() 
```

> **Warning:** If `url` contains any spelling error, the service will return "Not Found".
> If `API-KEY-SECRET` contains any typing error, the service will return "Forbidden".

The incoming XML payload will be stored in the container and object defined by the webhook’s `container` and `object` elements.

#### Verify that the new feed has arrived, using the cli


> **Tip:** The [Notice Tutorial - e5](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/tutorials/notice-tutorial/webhook) under exercise 5 provides further practical training on Webhook usage with instant displaying of the incoming data feed.

#### Advanced: edit the webhook XML

Right-click a webhook and choose **Edit** to edit the webhook object directly in `CodePad` for more advanced setups, if needed. The same menu has **Download**, **View in CLI...** and **Delete**.

The webhook is stored as XML in your tenant database under `tenant://Settings/Webhooks/`.

#### Next

- [XML format](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/webhooks/xml-format) of the webhook definition object.



*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/webhooks>*

---
