# REST API — Tenant

42 operations. Every request needs `Authorization: WRAP access_token=<session_token>` except the ones that authenticate. Bodies are `application/xml` unless the card says otherwise.

## POST /emailrules/{organization_id} <a id="postv1emailrules"></a>

**Upload email rules**

Uploads the email rules of the caller's tenant, in the `<rules>` format that
`GET /emailrules/{organization_id}` returns.

**Project rules.** A `<rule>` can carry `project="{project_id}"` to make it a rule of
one of the tenant's projects. For an event in that project — a sign-up through
`POST /user` with `<project>`, a `projectJoin`
when an identity joins the project, or
`POST /sendemail` with `project` — the
project's rules for that event type are used. When the project has no rule for the
event type, the tenant's own rules are used instead. Project rules never fire for
events outside the project.

Project rules are event rules only, so they can't have `<filter>` criteria. The
project must be a project of the caller's tenant. A project id that is already stored
on one of the tenant's rules is always accepted, so the output of `GET /emailrules`
can be uploaded again after a project is deleted.

Mails sent for a project event can use the variables `{$project}` (the project's name)
and `{$projectid}` (its group id).

**A rule's own sender and recipients.** A `<mail>` can carry the attributes `sender`,
`senderName`, `replyTo`, `replyToName`, `to`, `toName`, `cc`, `ccName`, `bcc` and
`bccName`, as `GET /emailrules` writes them. An attribute wins over the child element
of the same name (`<sender>`, `<replyTo>` and so on), which earlier rules XML used and
is still read when the attribute is missing. So the output of `GET /emailrules` can
be uploaded unchanged without losing a rule's own sender or recipients.

The upload **replaces** all the tenant's rules and mails: rules and mails not in the
body are deleted.

The caller must be owner or administrator of the tenant; anyone else gets
`400 Not owner or admin of tenant`. The `{organization_id}` path segment is ignored —
the caller's own tenant is always used, and `POST /emailrules` works the same.

### Request

`POST https://api.cloudbackend.com/v1/emailrules/{organization_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `organization_id` | path | yes | integer |  |

#### Body

`application/xml` (required), root element `<rules>`

```xml
<rules>
  <rule project="{project_id}">
    <event type="projectJoin" />
    <mail name="Project welcome mail" group="welcome">
      <subject>Welcome to {$project}</subject>
      <body>
        <h1 />
        <p />
      </body>
    </mail>
  </rule>
</rules>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Email rules uploaded successfully |
| `400` | Bad Request. `N` is the 1-based position of the rule in the body. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*project is not a number*

```text
Rule 1: invalid project 'abc'
```

*project is not a project of the caller's tenant*

```text
Rule 1: {project_id} isn't a project of this tenant
```

*A project rule with filter criteria*

```text
Rule 1: project rules can't have filters
```

*Not owner or admin*

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/emailrules/{organization_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<rules>
  <rule project="{project_id}">
    <event type="projectJoin" />
    <mail name="Project welcome mail" group="welcome">
      <subject>Welcome to {$project}</subject>
      <body>
        <h1 />
        <p />
      </body>
    </mail>
  </rule>
</rules>'
```

---

## GET /emailrules/{organization_id} <a id="getv1emailrules"></a>

**Get email rules**

Returns the tenant's email rules — the mails sent on events such as `signup` or
`share` — in the same `<rules>` format that
`POST /emailrules/{organization_id}`
uploads. Each `<rule>` names its `<event type>`, optional `<action>` elements and
the `<mail>` to send (name, group, sender, reply-to, subject and body). A rule of one
of the tenant's projects has a `project` attribute with the project's group id; rules
without it are the tenant's own.

A mail used by only one rule is written in full; its `<sender>`, `<senderName>`,
`<replyTo>` and `<replyToName>` elements are the mail's defaults. A mail used by
several rules is written as `<mail name="..."/>` only. In both forms the rule's own
sender and recipients are `<mail>` attributes: `sender` and `senderName`, `replyTo`
and `replyToName`, `to` and `toName`, `cc` and `ccName`, `bcc` and `bccName`, each
pair written only when set (in a full `<mail>`, a sender or reply-to pair only when
it differs from the defaults).

The caller must be owner or administrator of the tenant. The `{organization_id}`
path segment is ignored — the caller's own tenant is always used, and
`GET /emailrules` works the same. No request body.

### Request

`GET https://api.cloudbackend.com/v1/emailrules/{organization_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `organization_id` | path | yes | integer | Ignored — the caller's own tenant is used. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The tenant's email rules |
| `400` | Bad Request — the caller is not owner or administrator of a tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<rules>`

```xml
<rules>
  <rule created="{datetime}" updated="{datetime}">
    <event type="signup" />
    <action name="createVerificationLink" />
    <mail name="New user welcome mail" group="welcome" created="{datetime}" updated="{datetime}" deleted="">
      <description />
      <sender />
      <senderName />
      <replyTo />
      <replyToName />
      <subject>Welcome to TestTenant</subject>
      <body>
        <h1 />
        <p />
        <info align="left" title="Username" />
        <info align="left" title="Email" />
      </body>
    </mail>
  </rule>
  <rule created="{datetime}" updated="{datetime}">
    <event type="share" />
    <mail name="User shared notification" replyTo="support@example.com" replyToName="Example Support" bcc="audit@example.com" bccName="" group="sharing" created="{datetime}" updated="{datetime}" deleted="">
      <description />
      <sender />
      <senderName />
      <replyTo />
      <replyToName />
      <subject>{$name} shared {$webshare}</subject>
      <body>
        <h1 />
        <p />
        <info title="Password" />
      </body>
    </mail>
  </rule>
</rules>
```

#### `400` · text/plain

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/emailrules/{organization_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /locales <a id="putv1locales"></a>

**Replace the strings of a locale**

Sets the translated UI strings of one locale for the caller's tenant. The tenant's
strings override CloudBackend's built-in strings with the same key. They are used in
invoices and credit notes (`invoice.*` keys) and in lifestream notification e-mails
(`from_email`, `to_email`, `email.header`, `email.footer`, `{event}.subject`,
`{event}.body.{addressee}`, `{event}.link.{addressee}`). The texts of e-mail rule
templates (`/emailrules`) are not managed
here. Changes apply at once.

Send a `<locale code="…">` element with one child element per string: the element
name is the key, its text is the string. PUT first deletes all strings the tenant
has for that locale and then stores the ones in the body; use PATCH to change
only some keys. The root element's name is not checked; `code` must be its first
attribute. Locale codes and keys are not validated.

A value is the element's text: child elements inside a value are dropped
(`<k>a <b>b</b></k>` stores `a `). To store markup, escape it (`&lt;b&gt;`) or use
`PUT /locales/{locale}/entries/{key}`.
Values may contain variables such as `${expiration_days}` (or
`${name:html_escape}`), filled in where the string is used.

This is not the same as `/locale`, which reads or sets the language of the logged
in identity. Only the owner or an administrator of the tenant may call it
(otherwise `400`, "Not owner or admin of tenant"). Returns `204 No Content`.

### Request

`PUT https://api.cloudbackend.com/v1/locales`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<locale>`

```xml
<locale code="sv_SE">
  <alpha>First value</alpha>
  <beta>Second value</beta>
</locale>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Strings of the locale replaced |
| `400` | Bad Request — "Updates not valid xml", "Locale xml must start with <locale code="..."", or "Not owner or admin of tenant". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — "Content-Type must be application/xml or text/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Locale xml must start with <locale code="..."
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `415` · text/plain

*Most XML action calls*

```text
Content-Type must be text/xml or appliction/xml
```

*Some resource calls*

```text
Content-Type must be application/xml or text/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/locales" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<locale code="sv_SE">
  <alpha>First value</alpha>
  <beta>Second value</beta>
</locale>'
```

---

## PATCH /locales <a id="patchv1locales"></a>

**Add or change strings of a locale**

Adds or overwrites some UI strings of one locale for the caller's tenant. Send a
`<locale code="…">` element with one child element per string (element name =
key, text = string). Keys that are not in the body are left unchanged.

As with `PUT /locales`, the root element's name
is not checked (`code` must be its first attribute), and child elements inside a
value are dropped; escape markup or use
`PUT /locales/{locale}/entries/{key}`.

Only the owner or an administrator of the tenant may call it (otherwise `400`,
"Not owner or admin of tenant"). Returns `204 No Content`.

### Request

`PATCH https://api.cloudbackend.com/v1/locales`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<locale>`

```xml
<locale code="sv_SE">
  <beta>Updated value</beta>
  <gamma>Third value</gamma>
</locale>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Strings added or changed |
| `400` | Bad Request — "Updates not valid xml", "Locale xml must start with <locale code="..."", or "Not owner or admin of tenant". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — "Content-Type must be application/xml or text/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Updates not valid xml
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `415` · text/plain

*Most XML action calls*

```text
Content-Type must be text/xml or appliction/xml
```

*Some resource calls*

```text
Content-Type must be application/xml or text/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PATCH "https://api.cloudbackend.com/v1/locales" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<locale code="sv_SE">
  <beta>Updated value</beta>
  <gamma>Third value</gamma>
</locale>'
```

---

## GET /locales/{locale} <a id="getv1localeslocale"></a>

**Get the strings of a locale**

Returns all UI strings the caller's tenant has stored for one locale, sorted by
key, as `<locale code="…">` with one child element per key. Built-in strings are
not included. A locale without strings returns an empty `<locale code="…"/>`.
Values are returned as stored, with `${…}` variables unfilled.

Only the owner or an administrator of the tenant may call it (otherwise `400`,
"Not owner or admin of tenant"). No request body. The response has no
`Content-Type` header; parse it as XML.

### Request

`GET https://api.cloudbackend.com/v1/locales/{locale}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `locale` | path | yes | string | Locale code, for example `sv_SE` or `en`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The strings of the locale |
| `400` | Bad Request — "Not owner or admin of tenant". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<locale>`

*Strings of a locale*

```xml
<locale code="en_US">
  <invoice.credit_title>CREDIT NOTE</invoice.credit_title>
  <invoice.invoice_expiration_days>${expiration_days} days</invoice.invoice_expiration_days>
  <invoice.title>INVOICE</invoice.title>
</locale>
```

*No strings for the locale*

```xml
<locale code="sv_SE"/>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/locales/{locale}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /locales/{locale} <a id="deletev1localeslocale"></a>

**Delete all strings of a locale**

Deletes all UI strings the caller's tenant has stored for one locale; the
built-in strings apply again. Only the owner or an administrator of the tenant
may call it (otherwise `400`, "Not owner or admin of tenant"). No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/locales/{locale}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `locale` | path | yes | string | Locale code, for example `sv_SE`. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Strings deleted |
| `400` | Bad Request — "Not owner or admin of tenant". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/locales/{locale}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /locales/{locale}/entries/{key} <a id="getv1localesentry"></a>

**Get one string of a locale**

Returns the text of one UI string as `text/plain; charset=UTF-8`. The string is
resolved the same way CloudBackend resolves it when it uses it, in this order: the
tenant's string for the locale, then for the base language (`sv` for `sv_SE`), then
CloudBackend's built-in strings for the locale and the base language, then the
tenant's and the built-in `en_US`, then the tenant's and the built-in `en`. So a key
the tenant has not set can still return a built-in text. An existing empty string
returns `200` with an empty body; `404` (empty body) if no text exists for the key.

A string that contains a `${…}` variable currently gives `500`; read such strings
with `GET /locales/{locale}`.

Only the owner or an administrator of the tenant may call it (otherwise `400`,
"Not owner or admin of tenant"). No request body.

### Request

`GET https://api.cloudbackend.com/v1/locales/{locale}/entries/{key}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `locale` | path | yes | string | Locale code, for example `sv_SE`. |
| `key` | path | yes | string | Key of the string. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The text of the string |
| `400` | Bad Request — "Not owner or admin of tenant". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — no text for this key (empty body). |
| `500` | Internal Server Error — also returned at present for a string that contains a `${…}` variable ("Server Error |

#### `200` · text/plain

```text
Updated through entry endpoint
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/locales/{locale}/entries/{key}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /locales/{locale}/entries/{key} <a id="putv1localesentry"></a>

**Set one string of a locale**

Sets the text of one UI string of the caller's tenant. The request body is the raw
text (it is stored as sent, for example `text/plain; charset=utf-8`; markup is
not interpreted). The `Content-Type` is not checked; the body is stored byte for
byte, and an empty body stores an empty string. Creates the key if it does not
exist.

Only the owner or an administrator of the tenant may call it (otherwise `400`,
"Not owner or admin of tenant"). Returns `204 No Content`.

### Request

`PUT https://api.cloudbackend.com/v1/locales/{locale}/entries/{key}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `locale` | path | yes | string | Locale code, for example `sv_SE`. |
| `key` | path | yes | string | Key of the string. |

#### Body

`text/plain` (required)

```text
<b>Updated</b> & <i>escaped</i>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | String set |
| `400` | Bad Request — "Not owner or admin of tenant". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/locales/{locale}/entries/{key}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: text/plain; charset=utf-8" \
  -d '<b>Updated</b> & <i>escaped</i>'
```

---

## DELETE /locales/{locale}/entries/{key} <a id="deletev1localesentry"></a>

**Delete one string of a locale**

Deletes one UI string of the caller's tenant for the locale. Deleting a key that
does not exist also returns `204`. Only the owner or an administrator of the
tenant may call it (otherwise `400`, "Not owner or admin of tenant").
No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/locales/{locale}/entries/{key}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `locale` | path | yes | string | Locale code, for example `sv_SE`. |
| `key` | path | yes | string | Key of the string. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | String deleted |
| `400` | Bad Request — "Not owner or admin of tenant". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/locales/{locale}/entries/{key}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /tenantOptions/{tenant_id} <a id="getv1tenantOptions"></a>

**Get tenant options**

Returns tenant-level options and configuration: every option stored for the
caller's tenant, as `<option name value>` elements. See
`POST /tenantOptions/{tenant_id}` for the
options the service reads.

The caller must be owner or administrator of the tenant; anyone else gets
`400 Not owner or admin of tenant`. The options are always those of the caller's own
tenant (the tenant the caller is logged in to, or the one they own): `{tenant_id}` is
not used, and `/tenantOptions` without it works the same.

### Request

`GET https://api.cloudbackend.com/v1/tenantOptions/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored; the caller's own tenant is used. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Tenant options |
| `400` | The caller is not owner or administrator of the tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<tenantOptions>`

*With options set*

```xml
<tenantOptions>
  <option name="option1" value="value1"/>
  <option name="option2" value="value2"/>
</tenantOptions>
```

*No options*

```xml
<tenantOptions>
</tenantOptions>
```

#### `400` · text/plain

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/tenantOptions/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /tenantOptions/{tenant_id} <a id="postv1tenantOptions"></a>

**Set tenant options**

Sets or updates tenant-level options. Each `<option>` needs a non-empty `name` and a
`value`; an option that is already set is overwritten. Any name can be stored. These
options change how the service behaves for the tenant:

| Option | Values |
|---|---|
| `purchase.invoice.enable` | `0` turns off new invoice purchases (`paymentMethod` `invoice` in `POST /users/{user_id}/purchases` then gives `403`). `1` or not set: invoices are allowed. Only `0` and `1` are accepted. Stripe or PayPal don't need to be set up to turn invoices off. |
| `usersearch.enable` | `1` turns on user search for the tenant. Not set or `0`: off. |
| `email.user.max-per-day` | Maximum number of emails a user may send per day; the name can be suffixed with `.<account type>`. |
| `pow.signup.enable` | `1` or `true` requires a proof-of-work solution to sign up, see `POST /user`. Anything else: not required. |
| `pow.signup.difficulty` | Leading zero bits of the tenant's proof-of-work challenges, `1` to `32`. Not set or out of range: `18`. |
| `honeypot.signup.mode` | What happens when a sign-up fills in the hidden `<website>` field: `log` logs it, `enforce` logs and rejects it with `422`. Anything else: nothing. |
| `password.min-length` | Minimum password length of the tenant's identities, `8` to `128`. Not set: 16, or 8 for identities with MFA and for CloudMe. Checked when a password is set; existing passwords keep working. |

All options are checked before any is stored: if one is invalid, none is stored.

The caller must be owner or administrator of the tenant; anyone else gets
`400 Not owner or admin of tenant`. The options are stored for the caller's own
tenant: `{tenant_id}` is not used, and `/tenantOptions` without it works the same.

### Request

`POST https://api.cloudbackend.com/v1/tenantOptions/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored; the caller's own tenant is used. |

#### Body

`application/xml` (required), root element `<tenantOptions>`

```xml
<tenantOptions>
  <option name="option1" value="value1"/>
  <option name="option2" value="value2"/>
</tenantOptions>
```

*Any options*

```xml
<tenantOptions>
  <option name="option1" value="value1"/>
  <option name="option2" value="value2"/>
</tenantOptions>
```

*Turn off invoice purchases*

```xml
<tenantOptions>
  <option name="purchase.invoice.enable" value="0"/>
</tenantOptions>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Options stored. No response body. |
| `400` | The caller is not owner or administrator of the tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `422` | Unprocessable Entity — an option without a name or value, an invalid `purchase.invoice.enable` or `password.min-length` value, or `purchase.invoice.enable` set to `0` for CloudMe. No option is stored. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `422` · text/plain

*purchase.invoice.enable not 0 or 1*

```text
'purchase.invoice.enable' must be 0 or 1
```

*password.min-length not a whole number from 8 to 128*

```text
'password.min-length' must be 8 to 128
```

*Invoices can't be turned off for CloudMe*

```text
Invoice can't be disabled for CloudMe
```

*An option without a name*

```text
Missing or empty 'name' attribute
```

*An option without a value*

```text
Missing 'value' attribute
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/tenantOptions/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<tenantOptions>
  <option name="option1" value="value1"/>
  <option name="option2" value="value2"/>
</tenantOptions>'
```

---

## DELETE /tenantOptions/{tenant_id} <a id="deletev1tenantOptions"></a>

**Delete tenant options**

Deletes the named options of the caller's tenant. Only the `name` attribute of each
`<option>` is read; `value` is ignored. Deleting an option that is not set is not an
error. An option without a name gives `422` and nothing is deleted.

The caller must be owner or administrator of the tenant; anyone else gets
`400 Not owner or admin of tenant`. `{tenant_id}` is not used, and `/tenantOptions`
without it works the same.

### Request

`DELETE https://api.cloudbackend.com/v1/tenantOptions/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Ignored; the caller's own tenant is used. |

#### Body

`application/xml` (required), root element `<tenantOptions>`

```xml
<tenantOptions>
  <option name="option1"/>
  <option name="option3"/>
</tenantOptions>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Options deleted. No response body. |
| `400` | The caller is not owner or administrator of the tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `422` | An `<option>` without a `name` attribute. Nothing is deleted. |
| `500` | Internal Server Error, e.g. `Could not delete option` |

#### `400` · text/plain

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `422` · text/plain

```text
Missing or empty 'name' attribute
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/tenantOptions/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<tenantOptions>
  <option name="option1"/>
  <option name="option3"/>
</tenantOptions>'
```

---

## GET /signupreferralsettings/{group_id} <a id="getv1signupreferralsettings"></a>

**Get signup referral settings**

Returns whether the caller's tenant requires a signup referral code. With
`enabled='1'`, signing up (`POST /user`) needs a
valid `<referralCode>`: without one the sign-up fails with
`400 Can't sign up without a referral code`, with an unknown one with
`403 Invalid referral code`. Codes are made with
`GET /signupreferral/{group_id}`.

The caller must be owner or administrator of the tenant; anyone else gets
`400 Not owner or admin of tenant`. `{group_id}` is not used: the caller's own tenant
is read.

### Request

`GET https://api.cloudbackend.com/v1/signupreferralsettings/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Ignored; the caller's own tenant is used. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Signup referral settings |
| `400` | The caller is not owner or administrator of the tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<signupReferralSettings>`

*Referral codes not required*

```xml
<signupReferralSettings enabled='0' />
```

*Referral codes required*

```xml
<signupReferralSettings enabled='1' />
```

#### `400` · text/plain

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/signupreferralsettings/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /signupreferralsettings/{group_id} <a id="postv1signupreferralsettings"></a>

**Update signup referral settings**

Turns the signup referral code requirement of the caller's tenant on
(`enabled="1"`) or off (`enabled="0"`). See
`GET /signupreferralsettings/{group_id}`
for what it does.

The caller must be owner or administrator of the tenant; anyone else gets
`400 Not owner or admin of tenant`. `{group_id}` is not used.

### Request

`POST https://api.cloudbackend.com/v1/signupreferralsettings/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Ignored; the caller's own tenant is used. |

#### Body

`application/xml` (required), root element `<signupReferralSettings>`

*Enable referrals*

```xml
<signupReferralSettings enabled="1" />
```

*Disable referrals*

```xml
<signupReferralSettings enabled="0" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Settings updated successfully |
| `400` | No `enabled` attribute, or the caller is not owner or administrator of the tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*No enabled attribute*

```text
Missing signupReferralSettings enabled attribute
```

*Not owner or admin*

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/signupreferralsettings/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<signupReferralSettings enabled="1" />'
```

---

## GET /signupreferral/{group_id} <a id="getv1signupreferral"></a>

**Generate a referral code**

**Creates** a new signup referral code in the caller's tenant and returns it (this GET
has a side effect). New identities give the code when they sign up; see
`GET /signupreferralsettings/{group_id}`.

Any identity of the tenant with an allowance may call it. The allowance is granted
with
`POST /signupreferral/{group_id}`
and counts **uses**, not codes: a code with `uses=3` takes 3 of it. When the new code's
uses would exceed the allowance, the call fails with `403`. An identity without any
allowance gets `400 User is not allowed to get referral codes`.

With `uses`, the code can be used that many times and the response has a
`remaining-uses` attribute; a single-use code has none.

`{group_id}` is not used: the code is always made in the caller's own tenant, and
`/signupreferral` without it works the same.

### Request

`GET https://api.cloudbackend.com/v1/signupreferral/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Ignored; the caller's own tenant is used. |
| `uses` | query | no | integer · default `1` | Number of times the code may be used. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The generated referral code |
| `400` | The caller has no referral code allowance |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | The new code's uses would exceed the caller's allowance |
| `500` | Internal Server Error, e.g. `Failed to generate a referral code` |

#### `200` · application/xml · `<code>`

*Reusable code — ?uses=2*

```xml
<code remaining-uses="2">fdc44bb54108ee70e6a458e7c4471a331c54c967</code>
```

*Single-use code*

```xml
<code>865f3c2c1aa9e7dada28a456959f0e2bf5402134</code>
```

#### `400` · text/plain

```text
User is not allowed to get referral codes
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

*Single-use code*

```text
You can't create more referral codes
```

*uses greater than 1*

```text
You can't create more referral codes, try limiting the number of uses
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/signupreferral/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /signupreferral/{group_id} <a id="postv1signupreferralconfig"></a>

**Grant code-generation allowances**

Adds or changes allowances for how many signup referral code uses identities and roles
may generate with
`GET /signupreferral/{group_id}`.

Each entry gives a `maxCodes` allowance, counted in uses (a code with `uses=3`
takes 3):

| Element | Effect |
|---|---|
| `<user id="…" maxCodes="n"/>` | That identity may generate up to `n` |
| `<user name="…" maxCodes="n"/>` | Same, addressing the identity by user name |
| `<role id="…" maxCodes="n"/>` | **Each** identity holding that role may generate up to `n` |
| `<role id="0" maxCodes="n"/>` | Role id `0` (`community`) means every member of the tenant |
| `<role name="…" maxCodes="n"/>` | Same, addressing the role by name: `community`, `admin`, `owner`, `custom`, `contact`, `contact_role`, `customer` or `sales` |

Each element needs `maxCodes` and exactly one of `id` and `name`. A `<role>`
allowance is per identity holding the role, not a pool shared between them. An
entry for the identity itself wins over role entries; a specific role wins over
`community`. Sending an entry for a user or role that already has one replaces its
`maxCodes`; entries not sent are kept. Once an identity has generated or listed codes
it stays tied to the entry that applied then: a later change of that entry's
`maxCodes` applies to it, a new, more specific entry does not.

Read the allowances back with
`GET /signupreferral/{group_id}/users`.

The caller must be owner or administrator of the tenant; anyone else gets
`400 Not owner or admin of tenant`. `{group_id}` is not used: the caller's own tenant
is changed.

### Request

`POST https://api.cloudbackend.com/v1/signupreferral/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Ignored; the caller's own tenant is used. |

#### Body

`application/xml` (required), root element `<signupReferral>`

```xml
<signupReferral>
  <!-- Let user with id 12345 generate up to 3 codes -->
  <user id="12345" maxCodes="3"/>
  <!-- Let user with name some-user generate up to 4 codes -->
  <user name="some-user" maxCodes="4"/>
  <!-- Allow each user that is role id=1 to generate up to 5 codes -->
  <role id="1" maxCodes="5"/>
  <!-- When role id is set to zero it works for all users in the group -->
  <role id="0" maxCodes="3"/>
  <!-- Allow each owner to generate up to 6 codes -->
  <role name="owner" maxCodes="6"/>
  <!-- Allow each admin to generate up to 7 codes -->
  <role name="admin" maxCodes="7"/>
</signupReferral>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Allowances updated |
| `400` | Invalid entry, or the caller is not owner or administrator of the tenant. Entries before the invalid one are not stored either. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*Not owner or admin*

```text
Not owner or admin of tenant
```

*A <user> without maxCodes*

```text
<user>: Missing maxCodes attribute
```

*A <user> with both or neither of id and name*

```text
<user>: Exactly one of id and name attributes must be used.
```

*Unknown user name*

```text
Invalid username
```

*Unknown user id*

```text
Invalid user id
```

*The identity belongs to another tenant*

```text
User is not a member of this tenant
```

*A <role> without maxCodes*

```text
<role>: Missing maxCodes attribute
```

*A <role> with both or neither of id and name*

```text
<role>: Exactly one of id and name attributes must be used.
```

*Unknown role name*

```text
Invalid role name
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/signupreferral/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<signupReferral>…</signupReferral>'
```

---

## DELETE /signupreferral/{group_id} <a id="deletev1signupreferral"></a>

**Retract a referral code**

Retracts a referral code the caller generated. Any identity of the tenant may call
it, but only for its own codes: another identity's code, like an unknown one, gives
`404 Failed to find code to delete`.

The code stops working at once, even if it had uses left. The caller's allowance is
**not** given back for the code's unused uses.

`{group_id}` is not used, and `/signupreferral?code=…` works the same.

### Request

`DELETE https://api.cloudbackend.com/v1/signupreferral/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Ignored; the caller's own tenant is used. |
| `code` | query | yes | string | The referral code to retract. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Code retracted. No response body. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | No `code`, an unknown code, or a code generated by another identity |
| `500` | Internal Server Error, e.g. `Failed to update code count` |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Failed to find code to delete
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/signupreferral/{group_id}?code={code}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /signupreferral/{group_id}/list <a id="getv1signupreferrallist"></a>

**List generated referral codes**

Lists the referral codes the caller generated in its tenant, with the caller's
allowance and how much of it is used.

On the `<codes>` element, `max` is the allowance and `used` is how much of it has
been taken, counted in uses (a code made with `uses=2` takes 2). A `<code>` carries
`remaining-uses` **only when it can still be used more than once**.

Any identity of the tenant with an allowance may call it; one without gets
`400 User is not allowed to get referral codes`. `{group_id}` is not used, and
`/signupreferral/list` works the same.

### Request

`GET https://api.cloudbackend.com/v1/signupreferral/{group_id}/list`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Ignored; the caller's own tenant is used. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Generated codes |
| `400` | The caller has no referral code allowance |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<codes>`

*A single-use code and a reusable one*

```xml
<codes max='10' used='3' ><code>0888f0c235ce32fc03d4186ce8322522eec5622d</code><code remaining-uses="2">fdc44bb54108ee70e6a458e7c4471a331c54c967</code></codes>
```

*No codes generated yet*

```xml
<codes max='10' used='0' ></codes>
```

#### `400` · text/plain

```text
User is not allowed to get referral codes
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/signupreferral/{group_id}/list" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /signupreferral/{group_id}/users <a id="getv1signupreferralusers"></a>

**List who may generate referral codes**

Returns the users and roles allowed to generate signup referral codes, with each
one's `maxCodes` allowance.

This reads back what
`POST /signupreferral/{group_id}`
sets. Note that `<role>` entries come back with the role's **name** in the `id`
attribute, e.g. `id='admin'` (role `0` as `id='community'`).

The caller must be owner or administrator of the tenant; anyone else gets
`400 Not owner or admin of tenant`. `{group_id}` is not used: the caller's own tenant
is listed.

### Request

`GET https://api.cloudbackend.com/v1/signupreferral/{group_id}/users`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Ignored; the caller's own tenant is used. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Users and roles with a code allowance |
| `400` | The caller is not owner or administrator of the tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<signupReferral>`

```xml
<signupReferral><user id='12884901976' maxCodes='2'/><user id='12884901978' maxCodes='3'/><role id='admin' maxCodes='4'/></signupReferral>
```

#### `400` · text/plain

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/signupreferral/{group_id}/users" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /users <a id="getv1userslist"></a>

**List tenant users**

Lists the identities of the caller's tenant. Only the tenant Owner or an
Administrator may call it; anyone else gets `400 Not owner or admin of tenant`.

Each identity is one `<users>` element under the `<data>` root with `user_id`,
`created` (UTC, `YYYY-MM-DD HH:MM:SS`), `username`, `firstname`, `lastname` and
`email`. Deleted identities are left out unless `deleted` says otherwise. Without
`count` every matching identity is returned.

Send `Accept: application/json` to get the same data as JSON instead of XML.

A trailing slash is optional (`/users/` also routes). No request body.

### Request

`GET https://api.cloudbackend.com/v1/users`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `has_invoices` | query | no | boolean · default `False` | `true` lists only identities that have at least one purchase paid by invoice. |
| `deleted` | query | no | string · one of `false`, `true`, `include`, `only` · default `false` | Deleted identities: `false` (default) leaves them out, `true` or `include` lists them together with active ones, `only` lists only deleted identities. |
| `from` | query | no | string | Only identities created at or after this time. An HTTP date, a UTC date (`2026-09-01`), or a time span back from now such as `30min`, `12h` or `7d`. |
| `until` | query | no | string | Only identities created before this time. Same formats as `from`. |
| `order` | query | no | string · one of `user_id`, `created`, `username`, `firstname`, `lastname`, `email` · default `user_id` | Sort column. Unknown values fall back to `user_id`. |
| `asc` | query | no | boolean | `true` (default) sorts ascending, `false` descending. Do not combine with `desc`. |
| `desc` | query | no | boolean | `true` sorts descending. Do not combine with `asc`. |
| `offset` | query | no | integer | Number of identities to skip. Only used together with `count`. |
| `count` | query | no | integer | Maximum number of identities to return. Omitted or `0` returns all. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Identities of the tenant |
| `400` | Bad Request — `Not owner or admin of tenant`, or a filter that cannot be parsed (for example `Cannot parse count; abc.` or `Both asc and desc parameters provided.`) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<data>`

```xml
<data>
  <users>
    <user_id>{user_id}</user_id>
    <created>2026-09-07 10:15:00</created>
    <username>jane</username>
    <firstname>Jane</firstname>
    <lastname>Doe</lastname>
    <email>jane@example.com</email>
  </users>
</data>
```

#### `400` · text/plain

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/users" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /campaign <a id="getv1campaign"></a>

**Activate or test a campaign code**

Activates a campaign code for the logged-in identity, or tests whether the identity
could use it. Exactly one of `usecode` or `testcode` must be given; if both are
given, `usecode` wins.

Campaign codes belong to the identity's tenant. Using a code applies the campaign —
for example extra storage quota, or a trial upgrade of a `FREE` account to a
larger account type for one or two months. A code cannot be used twice by the same
identity, and upgrade campaigns are refused for identities that already have a
paid account.

On success the response is 200 with an empty body. No request body.

### Request

`GET https://api.cloudbackend.com/v1/campaign`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `usecode` | query | no | string | Campaign code to activate for the caller. |
| `testcode` | query | no | string | Campaign code to check without activating it. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The code was activated (`usecode`) or can be used (`testcode`). Empty body. |
| `400` | Bad Request — `Invalid campaign-code or code already used`, or `Missing required parameters` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text

```

#### `400` · text/plain

```text
Invalid campaign-code or code already used
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/campaign" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /clients/{tenant_group_id} <a id="postv1clients"></a>

**Create a client**

Lets a tenant owner register another client name for the tenant. Client names
identify the applications that call the API (they are used, for example, in client
usage statistics).

The `name` attribute is required, at most 45 characters, and must be unique across
all tenants. If the name belonged to a client of the same tenant that was deleted,
that client is restored with its original id.

Only the owner of the caller's current tenant may call this; otherwise 400
`Not owner of tenant` is returned. The tenant is determined from the caller, not
from `{tenant_group_id}`: the server ignores the path segment after `/clients/`.

### Request

`POST https://api.cloudbackend.com/v1/clients/{tenant_group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_group_id` | path | yes | integer | Tenant group id. Currently ignored by the server — the caller's own tenant is used. |

#### Body

`application/xml` (required), root element `<client>`

```xml
<client name="client_name"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Client created or restored |
| `400` | Bad Request — `client name empty`, `client name too long`, `client name is already in use`, `Could not create a client`, `Could not restore client`, or `Not owner of tenant` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
client name is already in use
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `415` · text/plain

*Most XML action calls*

```text
Content-Type must be text/xml or appliction/xml
```

*Some resource calls*

```text
Content-Type must be application/xml or text/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/clients/{tenant_group_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<client name="client_name"/>'
```

---

## GET /deleteTenant <a id="getv1deleteTenant"></a>

**Request tenant deletion code**

Step one of deleting a tenant: creates a deletion confirmation code and triggers the
`deleteTenant` system event, which emails the code to the tenant owner (subject
"Delete Tenant Requested"). Pass the code to `POST /deleteTenant` within 24 hours.

Only the tenant owner (or the owner of the tenant's group) may call this. Built-in tenants
such as `cloudme`, `xios` and `cloudbackend` can never be deleted.

The response is the plain text `Ok` when the event was triggered, `Failed` otherwise
(both with status 200).

### Request

`GET https://api.cloudbackend.com/v1/deleteTenant`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant` | query | no | string | Name (key) of the tenant to delete. When omitted, the tenant of the request is used (`Tenant` header, `tenant` cookie or host name). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Deletion code created; `Ok` if the email event was triggered, `Failed` if not. |
| `400` | `Invalid tenant` (unknown or non-deletable tenant) or `Invalid user` (caller is not the tenant owner). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
Ok
```

#### `400` · text/plain

```text
Invalid tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/deleteTenant" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /deleteTenant <a id="postv1deleteTenant"></a>

**Delete a tenant**

Step two of deleting a tenant: checks the code obtained with `GET /deleteTenant` and marks the
tenant for deletion. The deletion itself runs asynchronously after the call returns.

Only the tenant owner (or the owner of the tenant's group) may call this. The code must be the latest one issued to the caller and
at most 24 hours old; a successful call consumes it.

#### Attributes of `<deleteTenant>`

| Attribute | Description |
|---|---|
| `code` | Deletion code from the email sent by `GET /deleteTenant` |
| `tenant` | Name of the tenant to delete, the same as used for the GET. When empty, the tenant of the request is used |

### Request

`POST https://api.cloudbackend.com/v1/deleteTenant`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<deleteTenant>`

```xml
<deleteTenant code="{code}" tenant="{tenant}" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Tenant marked for deletion. No response body. |
| `400` | `Invalid code` (wrong, missing or older than 24 hours), `Invalid tenant` or `Invalid user` (caller is not the tenant owner). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Invalid code
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/deleteTenant" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<deleteTenant code="{code}" tenant="{tenant}" />'
```

---

## DELETE /objects/purge <a id="deletev1objectspurge"></a>

**Purge deleted data of the tenant**

Permanently removes data that has already been deleted (soft-deleted) in the
caller's tenant: deleted containers, deleted objects and the content of deleted
identities are wiped from the database and from disk. This cannot be undone;
purged items can no longer be restored.

Only the owner or an administrator of the tenant may call it (otherwise `400`,
"Not owner or admin of tenant"), and the tenant must be a partitioned tenant
(otherwise `400`, "Must be a partitioned tenant"). The tenant is taken from the
caller's login, not from the URL.

Each kind of data is purged unless its query parameter is `false`. Only items
deleted before `before` are purged (default: now). After the purge the cached
database and object sizes of the tenant are cleared.

This is the same operation as `DELETE /groups/{group_id}/purge`, whose group id is
ignored. No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/objects/purge`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `folders` | query | no | boolean · default `True` | Purge deleted containers. Default `true`. |
| `documents` | query | no | boolean · default `True` | Purge deleted objects. Default `true`. |
| `users` | query | no | boolean · default `True` | Purge the content and metadata of deleted identities. Default `true`. |
| `forgotten_users` | query | no | boolean · default `False` | When `true`, only deleted identities whose user name starts with `forgotten_` (identities removed with "forget me") are purged. Default `false` (all deleted identities). |
| `before` | query | no | integer | Unix time in seconds; only items deleted before this time are purged. Default is the current time. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Deleted data purged |
| `400` | Bad Request — "Must be a partitioned tenant", or "Not owner or admin of tenant". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/objects/purge" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /statistictenant/users <a id="getv1statistictenantusers"></a>

**Get user count**

Gets the number of identities of the caller's tenant created between `from` and
`until` (default: all of them), as a bare number. With `project`, the members of
that project, counted from the day they joined it.

The other `/statistictenant/…` operations have `/stats/…` equivalents; this one
does not, so `/statistictenant/users` remains the way to call it. Counts every
user in the tenant rather than grouping them — `/stats/users` is a different
operation and not a substitute.

The caller must be owner or administrator of the tenant, or of the project given in
`project`; anyone else gets `403`.

### Request

`GET https://api.cloudbackend.com/v1/statistictenant/users`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `from` | query | no | string | (optional) Start of the period, as unix epoch time, an HTTP or UTC date, or a past timespan such as `30d`. |
| `until` | query | no | string | (optional) End of the period (exclusive), in the same formats as `from`. Default now. |
| `deleted` | query | no | string · one of `only`, `include` | `only` counts only deleted identities, `include` counts deleted and existing ones. Omitted: only identities that are not deleted. |
| `project` | query | no | integer | (optional) Count only the members of this project (counted from the day they joined). `0` = what is not linked to a project. The project's Owner and Administrators may call this with their project's id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Successful response. The body is a bare count (no `Content-Type` header). |
| `400` | Bad Request — `Invalid project`, `Invalid time range.`, or `Invalid query parameters: …` for an unreadable parameter. The text after `Invalid query parameters:` is currently a list of character codes (`73, 110, 118, …`) rather than readable text. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not read the tenant's (or the project's) statistics. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
262
```

#### `400` · text/plain

```text
Invalid project
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Forbidden
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/statistictenant/users" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/gifts <a id="postv1usersgifts"></a>

**Give a gift**

Gives one of the tenant's users a product for free. Works for every tenant, the
cloudbackend tenant included.

| Product | Lasts | Example |
|---|---|---|
| Tenant subscription product (`/tproducts`, `subscription="true"`) | 1 calendar month, or `days` / `expires` | a premium feature |
| One-time tenant product | for good, until revoked | an unlock |
| Plan: an account type product (`/products`) | 1 calendar month, or `days` / `expires` | a bigger account type than `FREE` |

A month is the same day and time next month, or that month's last day if it has no
such day (31 January gives 28 or 29 February).

**Who can call it.** The owner of the user's tenant or an administrator of the
tenant's group; anyone else gets `403`, as does an unknown `{user_id}`. The owner
logs in at the `cloudbackend` tenant (`Tenant: cloudbackend`), an administrator at
their own tenant; the gift is made in the user's tenant either way. The access check
comes before the body is read.

**Body.** `<gift product="…" days="…" expires="…"/>`:

| Attribute | |
|---|---|
| `product` | Required. A tenant product's `productId`; otherwise a plan, by the account type product's numeric id or its name. |
| `days` | Optional. Number of days from now, `1` to `3650`. |
| `expires` | Optional. An Atom time in the future, at most 3650 days away. |

Give `days` or `expires`, not both, and neither for a one-time product. Without
them a subscription or plan lasts one month.

**Plans.** A plan gift replaces the user's account type at once. The account then has
state `PCAN` (it ends at `expires`, like a cancelled paid plan), `expires` set, and
`subscriptionId` `gift-{purchaseId}` (see
`GET /users/{user_id}/account`). A plan
can't be given to a sub-account (whose plan comes from another account) or to a user
who pays for a plan (PayPal or Stripe subscription, also while its cancellation is in
progress, or an invoice or grouped invoice). The `FREE` plan can't be given. Shortly
after `expires` the account goes back to `FREE`.

**What the user and the tenant see.**

- A gift is a purchase with `paymentMethod` `gift` and price `0` in
  `GET /users/{user_id}/purchases`.
- An active gifted subscription is listed in the user's account under
  `<subscriptions>` with `paymentMethod="gift"`, `price="0"` and `nextCharge` its
  end. A subscription gift simply stops being active at `expires`: nothing renews
  it and no payment processor is involved.
- Who gave or revoked what is in the purchase records of kind `gift` and
  `gift-revoked`, where `by` is the giver's user id
  (`GET /users/{user_id}/purchase-records``?kind=gift`).

Keep the returned `purchaseId`: it is the id to revoke the gift with
(`DELETE /users/{user_id}/gifts/{purchase_id}`).

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/gifts`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The user who gets the gift. |

#### Body

`application/xml` (required), root element `<gift>`

*A subscription product until a date*

```xml
<gift product="premium-sub" expires="2027-01-31T00:00:00Z"/>
```

*A one-time product*

```xml
<gift product="unlock-export"/>
```

*A plan for 14 days*

```xml
<gift product="pro-plan" days="14"/>
```

*A subscription or plan for one month*

```xml
<gift product="premium-sub"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The gift. `plan` says whether it is a plan; `expires` is left out for a one-time product. |
| `400` | Invalid body or product |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | The caller is not the owner or an administrator of the user's tenant, or the user is unknown (`X-Error-Code` 7001) |
| `404` | A plan for a user without an account |
| `409` | A plan for a sub-account, or for a user who pays for a plan |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<gift>`

*A subscription product*

```xml
<gift purchaseId='990823' product='gift-sub' plan='false' expires='2030-01-31T00:00:00Z'/>
```

*A one-time product*

```xml
<gift purchaseId='990809' product='unlock-export' plan='false'/>
```

*A plan*

```xml
<gift purchaseId='990825' product='gift-plan' plan='true' expires='2026-12-21T12:08:10Z'/>
```

#### `400` · text/plain

*No product*

```text
Missing product
```

*Both days and expires*

```text
Give days or expires, not both
```

*days out of range*

```text
days must be 1 to 3650
```

*expires is not an Atom time*

```text
Invalid expires, eg. 2027-01-31T00:00:00Z
```

*expires not in the future*

```text
expires must be in the future
```

*expires too far away*

```text
expires can be at most 3650 days away
```

*days or expires with a one-time product*

```text
A one-time product doesn't expire
```

*Not a product of the user's tenant, a deleted one, a sub-account product, or the FREE plan*

```text
Invalid product
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Access denied.
```

#### `404` · text/plain

```text
No such account
```

#### `409` · text/plain

*Sub-account*

```text
The user's plan comes from another account
```

*The user pays for a plan*

```text
The user has a paid subscription
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/gifts" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<gift product="premium-sub" expires="2027-01-31T00:00:00Z"/>'
```

---

## DELETE /users/{user_id}/gifts/{purchase_id} <a id="deletev1usersgift"></a>

**Revoke a gift**

Revokes a gift made with
`POST /users/{user_id}/gifts`:

- Subscription: ends now; it is no longer listed in the user's account.
- One-time product: no longer listed in the user's purchases.
- Plan: the user goes back to `FREE` at once.

A `gift-revoked` purchase record is written. Same callers as giving: the owner of the
user's tenant (logged in at `cloudbackend`) or an administrator of the tenant's
group. No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/gifts/{purchase_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The user who got the gift. |
| `purchase_id` | path | yes | integer | The gift's `purchaseId`. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Gift revoked |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | The caller is not the owner or an administrator of the user's tenant, or the user is unknown (`X-Error-Code` 7001) |
| `404` | No gift with that id for that user (also a one-time gift that was already revoked) |
| `409` | The subscription or plan gift was already revoked, or has expired |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Access denied.
```

#### `404` · text/plain

```text
No such gift
```

#### `409` · text/plain

```text
The gift has ended
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/gifts/{purchase_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /tenantgroup <a id="getv1tenantgroup"></a>

**Get tenant group**

Returns the group id, name and tenant id of the tenant the request is made against.
No authentication: the tenant comes from the request (the `Tenant` header, the
`tenant` query parameter or cookie, or the host name; see
Authentication), not from an identity.

### Request

`GET https://api.cloudbackend.com/v1/tenantgroup`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Tenant group info |
| `404` | Unknown tenant |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<tenantgroup>`

```xml
<tenantgroup id='17186674102' name='cloudbackend' tenantId='513' />
```

#### `404` · text/plain

```text
Tenant not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/tenantgroup" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /deleteoldfreeusers/{tenant_id} <a id="postv1deleteoldfreeusers"></a>

**Delete old free users**

Deletes the tenant's free users that were created before a given date. Only allowed when free
users have been disabled for the tenant, and only for the owner of the tenant's group.

The call returns as soon as the request is validated; the users are found and deleted
asynchronously.

#### Attributes of `<deleteOldFreeUsers>`

| Attribute | Description |
|---|---|
| `beforeDate` | Required. Free users created before this time are deleted. Formats: `2024-01-31T00:00:00Z`, `Wed, 31 Jan 2024 00:00:00 GMT`, or `2024-01-31 00:00:00` |

### Request

`POST https://api.cloudbackend.com/v1/deleteoldfreeusers/{tenant_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_id` | path | yes | integer | Group id of the tenant. |

#### Body

`application/xml` (required), root element `<deleteOldFreeUsers>`

```xml
<deleteOldFreeUsers beforeDate="2024-01-31T00:00:00Z" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Deletion started. No response body. |
| `400` | `Invalid tenant group` (no tenant with that group id), `Invalid tenant` (caller is not the group owner), `Old free users can only be deleted if free users have been disabled`, `Missing @beforeDate attribute` or `Invalid beforeDate attribute`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Old free users can only be deleted if free users have been disabled
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/deleteoldfreeusers/{tenant_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<deleteOldFreeUsers beforeDate="2024-01-31T00:00:00Z" />'
```

---

## GET /organizations/check <a id="getv1organizationscheck"></a>

**Check whether a tenant name is available**

Checks whether a tenant name may be used. Returns 200 when the name is free and
409 with a plain-text reason when it is not. The name of a tenant whose creation was
started but not finished is reported as `Ok`, so its owner can retry; creating it
(`POST /organizations`) still refuses
anyone else.

No authentication.

### Request

`GET https://api.cloudbackend.com/v1/organizations/check`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `name` | query | yes | string | Tenant name to check. Must be non-empty and use only the characters `a-z` and `0-9`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The name is available |
| `400` | No `name` parameter |
| `409` | The name cannot be used. The body carries the reason as plain text. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
Ok
```

#### `400` · text/plain

```text
name parameter required
```

#### `409` · text/plain

*No name supplied*

```text
Tenant name must not be empty
```

*Name contains characters outside a-z 0-9*

```text
Tenant names must only use characters a-z 0-9
```

*A tenant with that name already exists*

```text
Tenant with that name already exists
```

*The name is reserved*

```text
Tenant name is reserved
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/organizations/check?name={name}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /organizations/{group_id}/bandwidth <a id="getv1organizationsbandwidth"></a>

**Get tenant bandwidth usage**

Returns the bandwidth used by the identities of the caller's tenant per month, sorted
by date. Each `<date>` is the first day of a month.

The caller must be owner or administrator of the tenant; anyone else gets
`400 Not owner or admin of tenant`. `{group_id}` is not used.

### Request

`GET https://api.cloudbackend.com/v1/organizations/{group_id}/bandwidth`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Tenant group id (ignored; the caller's tenant is used). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Bandwidth usage per month |
| `400` | The caller is not owner or administrator of the tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<bandwidth>`

```xml
<bandwidth><date value='2026-12-01T00:00:00Z' bandwidth='640336'/></bandwidth>
```

#### `400` · text/plain

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/organizations/{group_id}/bandwidth" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /stats/users <a id="getv1statsusers"></a>

**Get grouped user statistics**

Gets user statistics for the caller's tenant, grouped by year, month, day or hour
over a date range. Account types, subscriptions and total users can be included.

The returned `groupByValue` attribute is the year, month, day or hour selected by
`groupby`. With `groupby=hour`, `groupByValue=3` means the 3:00–4:00 hour after
`from`.

Each `<users>` element counts the identities created in one period. With
`premium=true` the counts are split by account type (`type` attribute), and
`<subscription id>` elements count the identities with each tenant subscription
product. With `groupby=total` there is no `groupByValue`.

Results for a period that ended in the past may be cached for as long again as the
time since its end, so recent changes can take a while to show for such a period.

Replaces `/statistictenant/{group_id}/usersgrouped`, which took the tenant as a
path parameter; this operation always reports on the caller's own tenant.

### Request

`GET https://api.cloudbackend.com/v1/stats/users`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupby` | query | no | string · one of `year`, `month`, `day`, `hour`, `minute`, `second`, `total` · default `month` | Length of the periods to count in. `total` counts the whole range at once. |
| `premium` | query | no | boolean · default `False` | If true, split the counts by account type and add the tenant subscription products. |
| `from` | query | no | string | (optional) Start of the period, as unix epoch time, an HTTP or UTC date, or a past timespan such as `30d`. |
| `until` | query | no | string | (optional) End of the period (exclusive), in the same formats as `from`. Default now. |
| `activeafter` | query | no | string | Count only identities that logged in within this time after they were created, as a timespan such as `30d` or a number of seconds. |
| `accounttypes` | query | no | boolean · default `True` | Include the `<users>` elements. False leaves them out. |
| `subscriptions` | query | no | boolean · default `True` | Include the `<subscription>` elements (only with `premium=true`). False leaves them out. |
| `deleted` | query | no | string · one of `only`, `include` | `only` counts only deleted identities, `include` counts deleted and existing ones. Omitted (or any other value): only identities that are not deleted. |
| `project` | query | no | integer | (optional) Limit the statistics to one project: payments by the share of their purchase's lines that belong to it, subscriptions of its products, and users who are its members (counted from the day they joined). `0` = what is not linked to a project. The project's Owner and Administrators may call this with their project's id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Successful response |
| `400` | Bad Request — `Invalid project`, `Invalid time range.` (`from` not before `until`, or `until` in the future), or `Invalid query parameters: …` for an unreadable parameter (e.g. `from`, `until` or `groupby`). The text after `Invalid query parameters:` is currently a list of character codes (`73, 110, 118, …`) rather than readable text. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not read the tenant's (or the project's) statistics. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<usersGrouped>`

*Default, grouped by month*

```xml
<usersGrouped><users count="7" groupByValue="12" /></usersGrouped>
```

*groupby=total*

```xml
<usersGrouped><users count="1"/></usersGrouped>
```

*premium=true&groupby=total*

```xml
<usersGrouped>
  <users type="10GB" count="5"/>
  <users type="200G" count="2"/>
  <users type="FREE" count="4"/>
  <subscription id="sub8" count="1"/>
  <subscription id="sub4" count="1"/>
</usersGrouped>
```

#### `400` · text/plain

```text
Invalid project
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/stats/users" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /stats/users/active <a id="getv1statsusersactive"></a>

**Get last login count**

Gets the number of users in the caller's tenant who last logged in within the
given range.

Replaces `/statistictenant/{group_id}/lastlogin`.

### Request

`GET https://api.cloudbackend.com/v1/stats/users/active`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `from` | query | no | string | (optional) Start of the period, as unix epoch time, an HTTP or UTC date, or a past timespan such as `30d`. |
| `until` | query | no | string | (optional) End of the period (exclusive), in the same formats as `from`. Default now. |
| `deleted` | query | no | string | (optional) "only" for users deleted at some point, "include" for total users whether created or deleted as of the time |
| `project` | query | no | integer | (optional) Limit the statistics to one project: payments by the share of their purchase's lines that belong to it, subscriptions of its products, and users who are its members (counted from the day they joined). `0` = what is not linked to a project. The project's Owner and Administrators may call this with their project's id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Successful response. The body is a bare count. |
| `400` | Bad Request — `Invalid project`, `Invalid time range.` (`from` not before `until`, or `until` in the future), or `Invalid query parameters: …` for an unreadable parameter (e.g. `from`, `until` or `groupby`). The text after `Invalid query parameters:` is currently a list of character codes (`73, 110, 118, …`) rather than readable text. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not read the tenant's (or the project's) statistics. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
42
```

#### `400` · text/plain

```text
Invalid project
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/stats/users/active" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /stats/users/logins <a id="getv1statsuserslogins"></a>

**Get total login count**

Gets the number of users in the caller's tenant whose total login count falls in
the given range (`greaterThan`, `lessThan`, or `equal`). The count covers all
logins ever; `from` and `until` are not applied.

Replaces `/statistictenant/{group_id}/totallogins`.

### Request

`GET https://api.cloudbackend.com/v1/stats/users/logins`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `greaterThan` | query | no | integer | Count users with more logins than this. |
| `lessThan` | query | no | integer | Count users with fewer logins than this. |
| `equal` | query | no | integer | Count users with exactly this many logins. Can't be combined with `greaterThan` or `lessThan` (`400`). |
| `deleted` | query | no | string | (optional) "only" for users deleted at some point, "include" for total users whether created or deleted |
| `project` | query | no | integer | (optional) Limit the statistics to one project: payments by the share of their purchase's lines that belong to it, subscriptions of its products, and users who are its members (counted from the day they joined). `0` = what is not linked to a project. The project's Owner and Administrators may call this with their project's id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Successful response. The body is a bare count of users. |
| `400` | Bad Request — `Invalid project`, `Invalid time range.` (`from` not before `until`, or `until` in the future), or `Invalid query parameters: …` for an unreadable parameter (e.g. `from`, `until` or `groupby`). The text after `Invalid query parameters:` is currently a list of character codes (`73, 110, 118, …`) rather than readable text. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not read the tenant's (or the project's) statistics. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
42
```

#### `400` · text/plain

```text
Invalid project
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/stats/users/logins" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /stats/users/subscriptions <a id="getv1statsuserssubscriptions"></a>

**Get premium user statistics**

Gets statistics about premium accounts in the caller's tenant, grouped by year,
month, day or hour over a date range. Added and removed accounts are reported
separately.

The returned `groupByValue` attribute is the year, month, day or hour selected by
`groupby`. With `groupby=hour`, `groupByValue=3` means the 3:00–4:00 hour after
`from`.

Without `from` and `until` the response is the current totals: one
`<account type count>` per paid account type and one `<subscription id count>` per
tenant subscription product. With either of them it lists, per period, the accounts
and subscriptions `<added>` and `<removed>`.

Replaces `/statistictenant/{group_id}/premiumusers`.

### Request

`GET https://api.cloudbackend.com/v1/stats/users/subscriptions`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupby` | query | no | string · one of `year`, `month`, `day`, `hour`, `minute`, `second`, `total` · default `month` | Length of the periods, with `from` or `until`. |
| `from` | query | no | string | (optional) Start of the period, as unix epoch time, an HTTP or UTC date, or a past timespan such as `30d`. |
| `until` | query | no | string | (optional) End of the period (exclusive), in the same formats as `from`. Default now. |
| `accounttypes` | query | no | boolean · default `True` | Include the `<account>` elements (account types). Always left out with `project`, as account types aren't linked to projects. |
| `subscriptions` | query | no | boolean · default `True` | Include the `<subscription>` elements (tenant subscription products). |
| `deleted` | query | no | string · one of `only`, `include` | `only` counts only deleted identities, `include` counts deleted and existing ones. Omitted: only identities that are not deleted. |
| `project` | query | no | integer | (optional) Limit the statistics to one project: payments by the share of their purchase's lines that belong to it, subscriptions of its products, and users who are its members (counted from the day they joined). `0` = what is not linked to a project. The project's Owner and Administrators may call this with their project's id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Successful response |
| `400` | Bad Request — `Invalid project`, `Invalid time range.` (`from` not before `until`, or `until` in the future), or `Invalid query parameters: …` for an unreadable parameter (e.g. `from`, `until` or `groupby`). The text after `Invalid query parameters:` is currently a list of character codes (`73, 110, 118, …`) rather than readable text. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not read the tenant's (or the project's) statistics. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<premiumAccounts>`

*Current totals (no from or until)*

```xml
<premiumAccounts>
  <account type="10GB" count="5"/>
  <subscription id="sub1" count="2"/>
</premiumAccounts>
```

*No premium accounts*

```xml
<premiumAccounts />
```

*With from, grouped by month*

```xml
<premiumAccounts>
  <added>
    <account type="10GB" count="1" groupByValue="6"/>
    <account type="200G" count="1" groupByValue="6"/>
    <subscription id="sub1" count="2" groupByValue="6"/>
  </added>
  <removed>
    <account type="5GB" count="1" groupByValue="7"/>
    <subscription id="sub1" count="1" groupByValue="7"/>
  </removed>
</premiumAccounts>
```

#### `400` · text/plain

```text
Invalid project
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/stats/users/subscriptions" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /stats/users/client/{client_name} <a id="getv1statsusersclient"></a>

**Get client user count**

Returns the number of users of a named client (a client name from the tenant's client
list, see `POST /clients/{tenant_group_id}`),
as a plain number. The caller needs the statistics read permission in the tenant that
owns the client (the tenant's owner or administrators).

Replaces `/statisticclient/{clientName}/users` and `/statistics/{clientName}/users`,
which were two spellings of the same route.

### Request

`GET https://api.cloudbackend.com/v1/stats/users/client/{client_name}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `client_name` | path | yes | string | Client to report on, e.g. `cloudme`. |
| `after` | query | no | string | (optional) Only accounts created after this time, as Unix epoch time or a date. |
| `before` | query | no | string | (optional) Only accounts created before this time, as Unix epoch time or a date. |
| `deleted` | query | no | string · one of `omit`, `only`, `include` · default `omit` | (optional) `only` for deleted users, `include` for deleted and non-deleted users; default `omit` (only users that are not deleted). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The number of users, as plain text (the response has no `Content-Type` header). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `client not found.` (`X-Error-Code` 7027) or `tenant not found.` for an unknown client, or `Forbidden` (`X-Error-Code` 7001) when the caller may not read the statistics of the client's tenant. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
42
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
client not found.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/stats/users/client/{client_name}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /stats/revenue <a id="getv1statsrevenue"></a>

**Get revenue statistics**

Gets the revenue of the caller's tenant from received payments, per currency and
period (by the date the payment was received). With `convertToEUR` (the default),
payments in other currencies are converted to EUR with the ECB rate of the payment
day; when a rate is missing the call fails with `422`.

Replaces `/statistictenant/{group_id}/revenue`.

### Request

`GET https://api.cloudbackend.com/v1/stats/revenue`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupby` | query | no | string · one of `year`, `month`, `day`, `hour`, `minute`, `second`, `total` · default `month` | Length of the periods. |
| `from` | query | no | string | (optional) Start of the period, as unix epoch time, an HTTP or UTC date, or a past timespan such as `30d`. |
| `until` | query | no | string | (optional) End of the period (exclusive), in the same formats as `from`. Default now. |
| `deleted` | query | no | string | Which buyers' payments count: `only` payments by deleted identities, `include` payments by deleted and existing ones. Omitted: only payments by identities that are not deleted. |
| `includeFee` | query | no | boolean · default `False` | If true, subtract the payment processor's fee, so `amount` is the net revenue. |
| `convertToEUR` | query | no | boolean · default `True` | If true, convert all payments to EUR (one `<revenue>` per period). False gives one `<revenue>` per currency and period. |
| `sub` | query | no | string · one of `all`, `sub`, `one` · default `all` | `sub` counts only subscription payments (including usage-based invoices, which are paid monthly), `one` only one-time payments, `all` both. |
| `project` | query | no | integer | (optional) Limit the statistics to one project: payments by the share of their purchase's lines that belong to it, subscriptions of its products, and users who are its members (counted from the day they joined). `0` = what is not linked to a project. The project's Owner and Administrators may call this with their project's id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Successful response |
| `400` | Bad Request — `Invalid project`, `Invalid time range.` (`from` not before `until`, or `until` in the future), or `Invalid query parameters: …` for an unreadable parameter (e.g. `from`, `until` or `groupby`). The text after `Invalid query parameters:` is currently a list of character codes (`73, 110, 118, …`) rather than readable text. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not read the tenant's (or the project's) statistics. |
| `422` | An ECB exchange rate needed for `convertToEUR` is missing; try again later. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<revenues>`

```xml
<revenues>
  <revenue amount="53.47" currency="EUR" groupby="25-03"/>
  <revenue amount="1084.69" currency="EUR" groupby="25-04"/>
</revenues>
```

#### `400` · text/plain

```text
Invalid project
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `422` · text/plain

```text
No exchange rate for 2016-02-01, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/stats/revenue" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /admin/users/total <a id="getv1adminuserstotal"></a>

**Get end user statistics**

Gets the number of end users created per tenant. Requires the caller to be the
CloudBackend owner or an administrator (`403` "Access denied." otherwise).

Give a time range with `after` and/or `before`. Without one, or with an invalid
range, the response body is just `0`.

Replaces `/statisticeus`.

### Request

`GET https://api.cloudbackend.com/v1/admin/users/total`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupby` | query | no | string | (optional) year, month, day, hour, total. Default month. |
| `after` | query | no | string | (optional) created after date (unix epoch time) |
| `before` | query | no | string | (optional) created before date (unix epoch time) |
| `deleted` | query | no | string | (optional) "only" for deleted users, "include" for deleted and non-deleted users |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Successful response |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not the CloudBackend owner or an administrator. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<endUserCount>`

```xml
<endUserCount>
  <totalResults>2</totalResults>
  <tenant name="cloudbackend" count="7" groupbyValue="1"/>
  <tenant name="cloudme" count="20" groupbyValue="3"/>
</endUserCount>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Access denied.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/admin/users/total" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /admin/deployments/stats <a id="getv1admindeploymentsstats"></a>

**Get deployment statistics**

Gets deployment counts per tenant. Requires the caller to be the CloudBackend
owner or an administrator (`403` "Access denied." otherwise).

Give a time range with `after` and/or `before`. Without one, or with an invalid
range, the response body is just `0`.

Replaces `/statisticdeploys`.

### Request

`GET https://api.cloudbackend.com/v1/admin/deployments/stats`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupby` | query | no | string | (optional) year, month, day, hour, total |
| `after` | query | no | string | (optional) after date (unix epoch time) |
| `before` | query | no | string | (optional) before date (unix epoch time) |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Successful response |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not the CloudBackend owner or an administrator. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<deployCount>`

```xml
<deployCount>
  <totalResults>2</totalResults>
  <tenant name="testtenantcbe" count="1" groupbyValue="1"/>
  <tenant name="bobtenant" count="3" groupbyValue="2"/>
</deployCount>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Access denied.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/admin/deployments/stats" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /emailcredentials <a id="postv1emailcredentials"></a>

**Add email credentials**

Stores the SMTP credentials the service uses to send email for the caller's tenant.

Unlike `/paypalcredentials/{tenant_id}` and `/stripecredentials/{tenant_id}`, this
path takes no tenant id: it applies to the tenant the caller currently has set or owns.
Anything after `/emailcredentials/` in the path is ignored. The caller must be owner or
administrator of that tenant. Only POST is implemented; other methods answer 405.

Only public mail servers can be used. `host` must resolve, and every address it
resolves to must be public: loopback, private, link-local, CGNAT, multicast, reserved
and documentation addresses (IPv4 and IPv6) are refused. The service checks the host
again each time it sends, since its DNS can change. `port` must be one of the SMTP
ports `587`, `465`, `25`, `588`, `2465`, `2525` or `2587`; `465` and `2465` use TLS
from the start, the others STARTTLS.

#### Attributes of `<emailCredentials>`

| Attribute | Description |
|---|---|
| `host` | Required. Email host, a name or an IP address that resolves to public addresses only |
| `port` | Required. SMTP port: `587`, `465`, `25`, `588`, `2465`, `2525` or `2587` |
| `username` | Required. Username. When `password` holds an API key rather than an account password, this is typically the literal `apikey` |
| `password` | Required. Password, or API key |

### Request

`POST https://api.cloudbackend.com/v1/emailcredentials`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<emailCredentials>`

```xml
<emailCredentials host="{smtp_host}" port="587" username="apikey" password="{password}" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Credentials stored. No response body. |
| `400` | `Not owner or admin of tenant`, `Invalid email host`, an invalid or non-SMTP port, a host that does not resolve or resolves to a non-public address, `Invalid email username` or `Invalid email password`. |
| `401` | Unauthorized |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |
| `502` | Bad Gateway — the host's DNS lookup failed temporarily; try again later. |

#### `400` · text/plain

*port is not one of the SMTP ports*

```text
Invalid email port: it must be 587, 465, 25, 588, 2465, 2525 or 2587
```

*host doesn't resolve*

```text
Invalid email host: it doesn't resolve
```

*host resolves to a loopback, private or other non-public address*

```text
Invalid email host: it must resolve to public addresses only
```

*host is empty*

```text
Invalid email host
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

#### `502` · text/plain

```text
Could not look up the email host, try again later
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/emailcredentials" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<emailCredentials host="{smtp_host}" port="587" username="apikey" password="{password}" />'
```

---

## GET /stats/projects <a id="getv1statsprojects"></a>

**Get statistics per project**

Gets subscription, revenue and member figures per project for the caller's tenant over
a period.

Without `project` the response has one `<project>` row for `id="0"` (what is not linked
to any project), one for every current project of the tenant (with `name`, `members`
and `membersJoined`), and one for every other project id that has payments or
subscriptions in the tenant, e.g. a deleted project (without `name`, `members` and
`membersJoined`). Rows are sorted by id. With `project` only that project's row is
returned; an id that is not one of the tenant's projects gives a row with zeros.

Who may call it: the tenant Owner and Administrators (anyone allowed to read the
tenant's statistics). With `project` set to a project id, also the Owner and
Administrators of that project; they see only that project. Everyone else gets `403`.

| Attribute of `<project>` | Description |
|---|---|
| `id` | Project group id; `0` = not linked to a project |
| `name` | Project name (current projects only) |
| `activeSubscriptions` | Active subscriptions of the project's products at the end of the period |
| `payingUsers` | Users with an active subscription at the end of the period |
| `subscriptionsAtStart` | Active subscriptions at the start of the period |
| `subscriptionsAdded` | Subscriptions started in the period |
| `subscriptionsRemoved` | Cancelled subscriptions that expired in the period |
| `members` | Current members of the project (current projects only) |
| `membersJoined` | Members who joined in the period (current projects only) |

Child elements, one per currency:

- `<revenue currency amount vat rateEUR>` — payments received in the period as paid
  (VAT included, payment processor fees not deducted); `vat` is the VAT part of
  `amount`.
- `<mrr currency amount rateEUR>` — monthly recurring revenue at the end of the period:
  the latest payment of each active subscription, without VAT, per month.

`rateEUR` is the EUR value of one unit of the currency (the ECB's latest rate in the
week before the end of the period; `1` for EUR). It is left out when no rate is known.

The `from` and `until` attributes of `<projects>` echo the period used (UTC).

### Request

`GET https://api.cloudbackend.com/v1/stats/projects`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `project` | query | no | integer | (optional) Only this project's row. `0` = what is not linked to a project. |
| `from` | query | no | string | (optional) Start of the period (inclusive): a date such as `2026-01-01`, an HTTP date, a Unix epoch time, or a timespan before now such as `30d` (units `min`, `h`, `d`, `mo`, `y`; floored to the minute, hour or midnight UTC). Default: the beginning of time. |
| `until` | query | no | string | (optional) End of the period (exclusive), same formats as `from`. Default now. Must not be in the future. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Successful response |
| `400` | Bad Request — `Invalid project`, `Invalid time range.`, or `Invalid query parameters: …` for an unreadable parameter. The text after `Invalid query parameters:` is currently a list of character codes (`73, 110, 118, …`) rather than readable text. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not read the tenant's (or the project's) statistics. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<projects>`

```xml
<projects from="2026-01-01 00:00:00" until="2026-11-01 00:00:00">
  <project id="0" activeSubscriptions="0" payingUsers="0" subscriptionsAtStart="0" subscriptionsAdded="0" subscriptionsRemoved="0"/>
  <project id="{group_id}" name="{project_name}" activeSubscriptions="12" payingUsers="11" subscriptionsAtStart="8" subscriptionsAdded="6" subscriptionsRemoved="2" members="40" membersJoined="9">
    <revenue currency="EUR" amount="1190.00" vat="238.00" rateEUR="1"/>
    <revenue currency="SEK" amount="1250.00" vat="250.00" rateEUR="0.08900000"/>
    <mrr currency="EUR" amount="96.00" rateEUR="1"/>
  </project>
</projects>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/stats/projects" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---
