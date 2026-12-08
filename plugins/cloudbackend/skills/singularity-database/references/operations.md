# Running the service — support desk, proxy, database explorer

The console pages a tenant uses after launch: the support ticket desk (owner, member and administrator views), the API proxy, and the database explorer's WebDAV and restore features.

8 topics from the published CloudBackend documentation, generated on 2026-12-08. Each ends with its public source link; prefer the link when a detail matters, this file is a snapshot.

## Contents

- [Published](#published)
- [Proxy Setup (Web UI)](#proxy-setup-web-ui)
- [XML format](#xml-format)
- [Administrator](#administrator)
- [CloudBackend Support](#cloudbackend-support)
- [Member](#member)
- [Owner](#owner)
- [XML format](#xml-format)

## Published

Publish a container or a file to let people outside CloudBackend see it in their web browser, without logging in. You choose a name for the publication, and that name becomes part of its address.

#### Publish a container or a file

1. In the Database Explorer, right-click a container or a file and choose **Publish...**.
2. The **Publish Container** or **Publish File** window opens. It shows what you publish at the top.
3. Fill in the fields (see below) and click **Publish**.
4. A message tells you that the container or file has been published.

- **Published Name** - the name in the address, at least 3 characters. It starts with the name of the container or file.
- **Password** (optional) - visitors must type it before they see the contents.
- **Visibility** - **Public**, **Private**, **Friends** or **Invited**.
- **Access** (containers only) - what visitors may do. Point at a choice to see what it allows.
  - **Read** - read only. Visitors can make local changes only.
  - **Read/Write** - read and write, but not delete objects or containers.
  - **Update** - create, edit and delete objects and containers.
  - **Receive** - create only. Visitors cannot see what others have created or change it.
- **Description** (optional).

> **Note:** **Public** visibility can only be used with **Read** access. For a container with any write access, choose another visibility.

#### The address

Put together the address of your publication and send it to the people who should see it. It depends on the database that the container or file is in. `{username}` is your login name (as `whoami` shows it in the CLI), not your member id:

- **home://** - `https://{tenantname}.db.cloudbackend.com/published/?username={username}&sharename={publishname}`
- **tenant://** or a project or group database - `https://{tenantname}.db.cloudbackend.com/published/?groupId={groupId}&sharename={publishname}`

The page shows the name of the publication, when it was updated, its followers and who shared it. Visitors browse the containers in the tree and double-click to open a container or a file. If the publication has a password, the page asks for it first.


> **Note:** **Published or deployed?** A published container shows its files in the published file viewer, at the addresses above. To run an application on its own address, such as `https://[tenant]-[groupId]-[deployment_name].cloudbackend.cloud`, deploy it from its project instead; see [Deployments](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/deployments).

#### Brand the published page

The published page can carry your tenant's logo and colours. Open **Tenant** in the left menu and click **Open settings**. On the **Login Screen** tab, the **Logo** replaces the CloudBackend logo at the top of the published page, and the colours under **Appearance** colour its text, its password button and its lock icon. This works as long as **Apply branding on external pages** is ticked, which it is from the start.

#### Unpublish

Right-click the published container or file and choose **Unpublish...**. If it is published more than once, the **Unpublish** window lists the publications. Choose one or more of them and click **Unpublish**.

#### CLI Commands

To publish a container, type:

**CLI Syntax**

```console
publish [container path] [name] -p [password] -v [public] -a [read] -d [description] 
```

To unpublish, find the publication's id with `published` and type:

**CLI Syntax**

```console
unpublish [publication id]
unpublish [publication id] -g [group id] 
```

To see your home:// publications, type:

**CLI Syntax**

```console
published
```

To see your tenant:// or group publications, type:

**CLI Syntax**

```console
published -g/-t
```

For more information see the CLI documentation:

- [Publish Container/Object](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/sharing-commands/publish-container)
- [Unpublish Container/Object](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/sharing-commands/unpublish-container)
- [Published Container/Object](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/cli/command-line-interface/sharing-commands/published-container)

#### Next

- [Proxy](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/database-explorer/published>*

---

## Proxy Setup (Web UI)

### Creating a proxy using the Web UI

Most proxies are created with the `Create Proxy` dialog in CloudBackend PaaS. The dialog makes a simple setup that generates a valid proxy XML document and stores the API key securely in the `keyring`.

To create a proxy:

1. Open **Proxy** in the left menu under **BUILD**.
2. Click **Create** in the toolbar at the top right. (When there are no proxies yet, you can also click the **Create** link in the Proxies card.) The **Create Proxy** dialog opens on the **Quick Proxy Setup** page.
3. Enter a **Proxy name**. It becomes both the `name` and the `service` attribute in the proxy XML, and you use it when you reference the proxy from a [channel](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/reference/operations/channel). Each proxy needs its own name; if the name is taken, the dialog says **A proxy with this name already exists**.
4. Enter the **API domain**. The field starts with `https://`; keep the protocol (for example, `https://api.example.com`). It corresponds to the `http-domain` element in the XML.
5. Under **Authorization method**, choose how the API key is sent: as an HTTP header (**Add http-header**) or as a query parameter (**Add http-params**). The two options are described below.
6. Enter the key in **Secret API key**.
7. Click **Create...** at the bottom right. The proxy is saved and the dialog moves on to the access page (see *Configuring Access Control (ACL)* below).

The link **Help and advanced settings...** at the bottom left of the dialog opens the Proxy help.


#### Option 1: Send API key as HTTP header

Select **Add http-header** when the external API expects authentication in a request header (for example, `Authorization: Bearer <token>`). This is the default.

- **HTTP header** - the header name. It starts as `Authorization`; change it if the API expects another header, for example `X-API-Key`.
- **Header value** - the reference to the key, in the format `${proxyName_key}`. The field is filled in for you when you type the proxy name. In the picker to the right, choose the scheme that goes in front of the key: Bearer (the default), Digest, Basic, Hawk, AWS4-HMAC-SHA256 or AWS.
- **Secret API key** - the actual API key. This value is stored securely in the `keyring` and is not written into the XML.

When you click **Create...**, the dialog generates a proxy definition with an `http-header` element that references the stored secret, for example:

**Proxy with Header Authentication**

```xml
<proxy xmlns="https://cloudbackend.com/proxy.xsd" name="myproxy" service="myproxy">
  <http-path />
  <http-domain allow-override="false">https://api.example.com</http-domain>
  <http-header allow-override="false" name="Authorization" value="Bearer ${myproxy_key}"/>
</proxy>
```

#### Option 2: Send API key as query parameter

Select **Add http-params** when the external API expects the key as part of the request URL (for example, `?api_key=XXXX`).

- **HTTP query parameter** - the parameter name, an equals sign and the key reference, in the format `api_key=${proxyName_key}`. The field is filled in for you; change `api_key` if the API uses another name.
- **Secret API key** - the API key value. The value is stored securely in the `keyring`.

The generated proxy contains an `http-params` element referencing the secret:

**Proxy with Query Parameter Authentication**

```xml
<proxy xmlns="https://cloudbackend.com/proxy.xsd" name="myproxy" service="myproxy">
  <http-path />
  <http-domain allow-override="false">https://api.example.com</http-domain>
  <http-params allow-override="false">api_key=${myproxy_key}</http-params>
</proxy>
```

> **Note:** **Security:** In both cases, the actual API key is never stored in plain text inside the proxy XML. It is saved in the `keyring` and referenced using `${myproxy_key}`.

After you click **Create...**, the proxy is saved under `tenant://Settings/Proxy` and can be used right away in a [channel](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/reference/operations/channel) operation. If the key cannot be stored, the dialog says so and the proxy is not created; try again.

#### Configuring Access Control (ACL)

After **Create...**, the dialog shows the page **Add ACLs to the Proxy API**. Here you choose who is allowed to use the proxy. Access is controlled through an [Access Control List (ACL)](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/get-to-know/concepts/acl).

The ACL determines which users or roles are permitted to execute the proxy via a [channel](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/reference/operations/channel) operation. Only the listed users or roles can call the proxy, unless public access is turned on. If the tenant has a Developer role, it is added to the list for you, with all rights.

#### Adding users or roles

- **Add User...** - grants access to a specific user account.
- **Add Role...** - grants access to all users assigned to a specific role.
- **Add Public Access** - allows any user to call the proxy (read access for everyone).
- **Withdraw** - removes the selected row.

For each row, tick or untick **Read**, **Write**, **Delete** and **Edit** in the table. To allow a proxy to be executed in processes, the relevant execution permissions must be enabled. The rights of the Owner and Administrator roles cannot be changed here.

On the right of the page, **Code example** shows a `channel` operation that calls your new proxy. Click **Finish** to close the dialog.

> **Note:** **Security:** If no ACL entries are defined, the proxy will not be accessible. If public access is added, any user can use the proxy.

It is recommended to grant access through roles rather than individual users. This simplifies maintenance and ensures consistent access control across environments.

To change the access later, select the proxy on the API Proxy Configurator page. The Properties panel shows the same list under **API Access Control List**, with the same buttons.

#### Sending request body data (POST / PUT)

When calling APIs that require a request body (for example POST or PUT requests), the proxy must define an `http-data` element in the [XML format](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy/xml-format). In many integrations, the body content is dynamic and provided at runtime from the calling [channel](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/reference/operations/channel). Add these elements by editing the proxy XML: select the proxy and click **Advanced Options...**, or right-click it and choose **Edit**.

To allow dynamic request bodies, the `http-data` element must have its `allow-override` attribute set to `true`. This enables the process to override the static value defined in the proxy.

**Proxy with Overrideable Request Body**

```xml
<proxy xmlns="https://cloudbackend.com/proxy.xsd" name="myproxy" service="myproxy">
  <method>POST</method>
  <http-path />
  <http-domain allow-override="false">https://api.example.com</http-domain>
  <http-params allow-override="false">api_key=${myproxy_key}</http-params>
  <http-data allow-override="true"/>
  <http-header allow-override="false" name="Content-Type" value="application/json" />
</proxy>
```

In the example above:

- `method` is set to `POST`.
- `http-data` is defined and marked as overrideable.
- The `Content-Type` header is explicitly set.

> **Note:** **Important:** When sending request body data, the `Content-Type` header must be defined using an `http-header` element. For JSON payloads, this is typically `application/json`. Without the correct content type, many APIs will reject the request.

The actual body content can then be supplied dynamically from the calling `channel` operation, provided that `allow-override` is set to `true`.

#### Further reading

See also the Proxy tutorial example [Chatbot Tutorial](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/tutorials/chatbot-tutorial).

#### Next

- [XML format](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy/xml-format)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy/web-ui>*

---

## XML format

### Understanding the XML format of a proxy

A `Proxy Service` is stored as an XML document where each proxy is represented by a single XML file. The Create Proxy dialog makes a simple proxy for you; to use the other options, edit the XML directly. Select the proxy and click `Advanced Options...` in the Properties panel, or right-click it and choose `Edit`; both open the proxy in `CodePad`. All proxies must have the file extension `.cbc` and be stored under `tenant://Settings/Proxy`.

> **Note:** Always ensure the XML document is well-formed before saving. A broken XML will render the proxy inactive. CodePad or similar tools indicate the validity of the document.

Sensitive information, such as API keys, is stored in the `keyring` and referenced in the proxy using `${secret}`. Secrets can be used in `http-header` or `http-params` elements. Functions can also be applied on secrets or variables using the format `${function:secret_or_variable}`, e.g.:

- `urlenc` – URL encode / percent encode
- `json`, `jsond` – JSON string escape (double quotes)
- `jsons` – JSON string escape (single quotes)

Using functions is optional; they can also be handled in the process language when calling the proxy via a `channel`.

#### Minimal proxy declaration

A minimal valid proxy declaration looks like this:

**Minimal Proxy**

```xml
<?xml version="1.0" encoding="utf-8"?>
<proxy xmlns="https://cloudbackend.com/proxy.xsd" name="myproxy" service="myproxy"/>
```

> **Note:** This minimal proxy does not call any service, and lacks `http-header`, `http-params`, `http-path`, or secret references. It is valid but not functional until fully configured.

#### Full proxy declaration example

**Full Proxy XML**

```xml
<?xml version="1.0" encoding="utf-8"?>
<proxy xmlns="https://cloudbackend.com/proxy.xsd" name="myproxy" service="myproxy">
  <method>POST</method> <!-- GET / POST / PUT / DELETE -->
  <http-domain allow-override="false">https://api.example.com</http-domain>
  <http-path allow-override="true">v1/resource</http-path>
  <http-data allow-override="true">{"param1":"value1"}</http-data>
  <http-params allow-override="true">${urlenc:secret}</http-params>
  <http-header allow-override="true" name="Authorization" value="Bearer ${secret}"/>
  <http-header allow-override="true" name="Accept" value="application/json"/>
  <http-variable allow-override="true" name="my-variable" value="Some value"/>
  <http-variable allow-override="true" name="another-variable" value="Another value"/>
</proxy>
```

### Element: proxy

The root element is `proxy`. It must declare the namespace `https://cloudbackend.com/proxy.xsd`. All elements and attributes belong to this namespace.

#### Attributes

| Attribute | Type | Values | Description |
|---|---|---|---|
| `name` | string | Unique proxy identifier | The unique name of the proxy document. |
| `service` | string | Associated service/keyring | Links the proxy to a keyring service where secrets are stored. |
| `xmlns` | namespace | Mandatory XML namespace | Must be set to `https://cloudbackend.com/proxy.xsd`. Any other value will invalidate the proxy. |

#### Child elements

The following child elements are supported. Symbols indicate occurrence:

- `method` – single element
- `http-domain` – single, override allowed only if needed
- `http-path` – single, overrideable
- `http-data` – single, overrideable
- `http-params` – single, overrideable, can include secrets/functions
- `http-header` – multiple allowed, overrideable, can include secrets/functions
- `http-variable` – multiple allowed, overrideable, for non-secret dynamic values

### Element: method

Defines the HTTP method for the proxy: GET, POST, PUT, DELETE, etc. Occurs once per proxy.

#### Attributes

None.

#### Child elements

None.

### Element: http-domain

Defines the target domain for the proxy request.

#### Attributes

| Attribute | Type | Values | Description |
|---|---|---|---|
| `allow-override` | boolean | Whether this value can be overridden in the process | Recommended to keep `false` for security. |

### Element: http-path

Defines the path segment of the request URL. Can be overridden if dynamic paths are needed.

#### Attributes

| Attribute | Type | Values | Description |
|---|---|---|---|
| `allow-override` | boolean | Whether this value can be overridden in the process | Defaults to `true`. |

### Element: http-data

Request body data for POST/PUT requests. Can reference variables or secrets. To send dynamic data from an application this element must have its `allow-override` attribute set to `true`.

#### Attributes

| Attribute | Type | Values | Description |
|---|---|---|---|
| `allow-override` | boolean | Whether this value can be overridden in the process |  |

### Element: http-params

Query parameters for the request. Can reference secrets/variables and functions: `${secret}`, `${urlenc:secret}`, etc.

#### Attributes

| Attribute | Type | Values | Description |
|---|---|---|---|
| `allow-override` | boolean | Whether this value can be overridden in the process |  |

### Element: http-header

HTTP headers to include in the request. Multiple headers can be defined. Values can reference secrets/variables and functions.

#### Attributes

| Attribute | Type | Values | Description |
|---|---|---|---|
| `name` | string | Header name |  |
| `value` | string | Header value, can reference secret/variable |  |
| `allow-override` | boolean | Whether this value can be overridden in the process |  |

### Element: http-variable

Non-secret dynamic values that can be referenced elsewhere in the proxy using `${my-variable}`. Functions can also be applied.

#### Attributes

| Attribute | Type | Values | Description |
|---|---|---|---|
| `name` | string | Variable name |  |
| `value` | string | Variable value |  |
| `allow-override` | boolean | Whether this value can be overridden in the process |  |

#### Next

- [Webhooks](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/webhooks)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/proxy/xml-format>*

---

## Administrator

### Administrator or other support team role

The Administrator or designated support team members or engineers validate, assign and process incoming support tickets.

Tickets are sorted by the `Updated (UTC)` column, with the most recent updates at the top of the table.

Use the tabs to show only one ticket type.


Click a ticket to see and use the `Messages and case log`, where you can talk with the person who created the ticket to ask for clarification, answer questions and report back on progress.

Click `Manage` in the ticket panel, or right-click a ticket and choose `Manage`, to open the `Manage Ticket` window. There you can change the `Severity` and the `Status` of the ticket, and assign it to a team member in `Assigned to`. You can also open the ticket's attachments, and `E-mail the user`. Click `Save` to keep your changes, or `Close`.

When the matter is handled, click `Close ticket`. A closed ticket cannot be edited; `Reopen` opens it again.

#### Next

- [CloudBackend Support](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support/cloudbackend-support)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support/administrator>*

---

## CloudBackend Support

### Tickets to CloudBackend

`Support` at the top of the menu opens `CloudBackend Support`. Here you send your own feedback and support tickets to the CloudBackend support desk, and follow them up.

It works like the Service Helpdesk: click `New ticket` at the top right of the Tickets card, pick a ticket type and an area, and describe the matter. The tabs above the table show one ticket type each, and `Refresh` reloads the list.


Click a ticket to open its `Messages and case log` on the right, with `Edit` and `Attachments` at the top. If you asked for answers by e-mail, the panel shows the address under "Wants a reply at".


> **Tip:** You can also e-mail the CloudBackend support desk at support @ cloudbackend.com.

#### Next

- [Statistics](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/statistics)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support/cloudbackend-support>*

---

## Member

### Member or other role

The Owner or Administrator sets up the ticket types and areas before members are admitted to submit tickets.

To create a ticket or feedback, click **New ticket** at the top right of the Tickets card. The `New ticket` window opens.

- `Ticket type` and `Area`: pick the ticket type first, then the area.
- `Subject`: a short headline, up to 40 characters.
- `Severity`: drag the slider.
- `Also answer me by e-mail`: tick it to get the answers by e-mail as well.
- `Description`: where it happens, how to make it happen again, and what you expected instead.

> **Note:** To be useful, pick the most fitting `Ticket type` and `Area`.

The better the description is, the faster the matter can be understood. If it is hard to recreate or understand, more information may be needed.

> **Tip:** The more information you give, the better the chance that support can recreate a problem.

Click `Submit` to send the ticket, or `Add screenshots` to add screenshots or other attachments in the next step before you send it. `Cancel` closes the window without a ticket.


Click a ticket to open its `Messages and case log` on the right, where you can talk with the support team, see the status of the ticket and answer questions from the support team. Type a message at the bottom of the panel and click `Send`; the **+** next to it adds a picture. Close the panel with the **✕** in its top right corner.

The ticket's own actions, such as **Edit** and **Attachments**, sit at the top of that panel. The Owner and Administrators also see **Manage**, **Close ticket** (**Reopen** on a closed ticket) and **Delete**.

Right-clicking a ticket opens a small menu with the same actions.


If the basics of the ticket have changed, the **Edit** button in the ticket panel opens `Edit ticket`, where you can change the `Subject`, the `Reply to` address and the `Status`. Any changes you save with `Save` are written to the ticket's log.

To change the attachments of a ticket, click **Attachments** in the ticket panel, or right-click the ticket and select **Screenshots**. The `Attachments` window opens.

The `On this ticket` table lists the files already attached to the ticket, which the support team can see.

To view an attachment, double-click it. A picture opens in the picture viewer. Right-click an attachment for more options. While the window is minimized, you can bring it back by clicking **Attachments** in the menu on the left.

The `Add more` part in the lower half of the window shows the files you can attach to the ticket.

To add an attachment, click `Upload` (images only).

To remove a file from `Add more`, select it and click `Delete`.

Select the files to add and click `Attach` to add them to the ticket's attachments.

`Close` closes the window without any changes to the ticket.

#### Next

- [Administrator](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support/administrator)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support/member>*

---

## Owner

### Owner role

Before admitting members, the Owner or an Administrator sets up the ticket types and areas that members pick from when they ask for support. A default setup is loaded the first time: the ticket types `Feedback` and `Product`, each with the area `Other`. You can change it to suit your organization.

> **Warning:** The support system needs at least one `Ticket type`. Each ticket type needs at least one `Area`.

Click **Sections** at the top right of the Tickets card. The `Support sections` window opens.

1. On the left, under `Ticket types`: type a name in `New ticket type` and click `Add`.
2. Select the ticket type in the list by clicking it.
3. On the right, under `Areas`: type a name in `New area` and click `Add`. The area belongs to the selected ticket type.

`Delete type` and `Delete area` remove the selected ticket type or area. Click `Done` to close the window.


> **Tip:** To send a ticket to the CloudBackend support desk yourself, use `Support` at the top of the menu, see [CloudBackend Support](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support/cloudbackend-support).
> ( Alternatively via e-mail to support @ cloudbackend.com ).

#### Next

- [Member](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support/member)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/support/owner>*

---

## XML format

### Understanding the XML format of a webhook

Each webhook is a .cbc XML file stored in `tenant://Settings/Webhooks`.

It defines the container and file for storing incoming POST request data.

### Element: webhook

| Attribute | Type | Values | Description |
|---|---|---|---|
| `name` | string | Unique webhook name per group |  |
| `xmlns` | namespace | Mandatory XML namespace (https://cloudbackend.com/webhooks.xsd) |  |
| `secret` | boolean | If true, api key secrets to be stored here in clear text |  |

### Child elements

- container
- object
- apikeys
- store-header (*)

### Element: container

Specifies the destination container where the webhook data will be stored.

| Attribute | Type | Values | Description |
|---|---|---|---|
| `id` | string | Folder ID where incoming data is stored |  |
| `href` | string | Path of the folder where incoming data is stored |  |

### Element: object

Defines the target object name and file ending for storing POST request data. The file ending should match the type of data being received (.xml, .json, .txt, .cbc).

| Attribute | Type | Values | Description |
|---|---|---|---|
| `name` | string | Output object name |  |
| `overwrite` | boolean | If true, overwrites same file on each request; if false, a new file with timestamp is created |  |

### Element: apikeys

Lists api keys in clear text. Minimum one is required to be useful.

### Sub nodes

- apikey

| Attribute | Type | Values | Description |
|---|---|---|---|
| `name` | string | Secrets name |  |
| `id` | numeric | Unique id. |  |
| `secret` | string | api key secret in clear text. |  |

### Element: store-header

Specifies an HTTP header from the POST request to store in the result file. Multiple `store-header` elements are allowed.

| Attribute | Type | Values | Description |
|---|---|---|---|
| `name` | string | HTTP header name to store |  |

The XML documentation contains related information for advanced developers.

### Further reading

- **[XML Development](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/xml/xml-development)** — Documentation for all XML related technologies like XML, XPath, XSLT and XLink that are used by CloudBackend. *(XML)*

#### Next

- [Identities](https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/identities)

*Source: <https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/cloudbackend/docs/database/the-singularity/database-overview/webhooks/xml-format>*

---
