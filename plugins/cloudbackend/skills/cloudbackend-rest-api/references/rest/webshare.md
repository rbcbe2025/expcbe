# REST API — Webshare

61 operations. Every request needs `Authorization: WRAP access_token=<session_token>` except the ones that authenticate. Bodies are `application/xml` unless the card says otherwise.

## POST /groups/{group_id}/webshares/{webshare_id}/{container_id} <a id="postv1groupswebsharesupload"></a>

**Upload a file to a group webshare**

Uploads a file into a container of an inbound group webshare (visibility `private`
or `invited`, access `create`, `createonly` or `update`). Works like
`POST /users/{user_id}/webshares/{webshare_id}/{container_id}`:
no login is needed; prove the webshare password with HTTP Basic authentication as
`anonymous` (HTTP Digest or the `ha1` parameter are also accepted). A webshare
without a password cannot receive uploads
(`401 The webshare requires a password for inbound!`).

Send the file as `multipart/form-data` with a `Content-Length` header; the file name
comes from the multipart part or the `X-File-Name` header. The new object is stored
on the group's drive. The response is the Atom entry of the new object, with
`<dc:folder>` and `<dc:document>` (this URL keeps the established element names).

### Request

`POST https://api.cloudbackend.com/v1/groups/{group_id}/webshares/{webshare_id}/{container_id}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `datasrc` | query | no | string · one of `datamodel` | `datamodel` returns the uploaded object as a data-model `<db:object>` instead of an Atom entry. Lowercase only; any other value gives Atom. |
| `group_id` | path | yes | integer | Group owning the webshare. |
| `webshare_id` | path | yes | integer | Id of the webshare. |
| `container_id` | path | yes | integer | Container inside the webshare that receives the file. |
| `ha1` | query | no | string | Password hash of the webshare, as an alternative to Basic or Digest authentication. |
| `X-File-Name` | header | no | string | File name to use instead of the name in the multipart part. |

#### Body

`multipart/form-data` (required)

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom entry of the uploaded object |
| `400` | Bad Request — e.g. `Missing boundary in Content-Type.` |
| `401` | Unauthorized — `You need to provide a valid password to access this inbound resource` (missing or wrong password) or `The webshare requires a password for inbound!` |
| `403` | Forbidden — `This webshare is not set to inbound sharing` (visibility `public` or `friends`, or access `read`), `Invited only`, `The given folder is not part of this webshare`, `Drive is write-locked.` or `Drive is full: {used} is used of its {quota} storage quota.` |
| `404` | Not Found — `Webshare not found` or `Folder not found.` |
| `411` | Length Required — the upload has no `Content-Length` header. |
| `413` | Payload Too Large — `Request Entity Too Large.` |
| `415` | Unsupported Media Type — body is not `multipart/form-data` |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>newfile.txt</atom:title>
  <atom:published>2026-06-29T13:24:26Z</atom:published>
  <atom:updated>2026-06-29T13:24:26Z</atom:updated>
  <atom:link rel="alternate" type="text/plain; charset=ISO-8859-1" href="{object_url}" length="18" stream_1_length="18"/>
  <atom:id>mid:200000577@xios.xcerion.com</atom:id>
  <dc:folder>8589935565</dc:folder>
  <dc:document>4294968960</dc:document>
</atom:entry>
```

#### `411` · text/plain

```text
Missing Content-Length header.
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/groups/{group_id}/webshares/{webshare_id}/{container_id}" \
  -H "X-File-Name: {x-file-name}" \
  -H "Content-Type: multipart/form-data; charset=utf-8"
```

---

## POST /users/{user_id}/webshares <a id="postv1userswebshares"></a>

**Create a webshare**

Creates a webshare for one container or one object and returns it. If a webshare
with the same name already exists it is returned as is (`createdState="existing"`),
unless `?force=true`, which renames the existing one and creates a new one.

The body is a `<webshare>` element with these attributes:

| Attribute | Meaning |
|---|---|
| `name` | Required. Unique per owner; may not contain `/` or be `about`, `webshare`, `ws` or `wsg`. |
| `description`, `type` | Free text. |
| `visibility` | `public` (default), `friends`, `private` or `invited`; see Webshare. |
| `access` | `read` (default), `create`, `update` or `createonly`. |
| `password` | Webshare password, for `public`, `friends` and `private` webshares. |

It holds exactly one child: `<container name="…" id="…"/>`, or
`<object name="…" container="…" id="…"/>` (`id` may be left out; the object is then
found by name). The established names `<folder>` and `<document folder="…">` are
accepted too. Inbound access (anything but `read`) needs a container, visibility
`private` or `invited`, and, unless `invited`, a password.

**Who may share.** A container or object on the caller's own drives can be shared
only by its owner ("Only folders you own may be shared.", "Only documents you own
may be shared."). A container or object on a group's drive creates a group
webshare. It needs write access to the group's webshares ("Can't create folder group
webshare", "Can't create document group webshare") and also rights on the shared
item itself: read access, plus write access when `access` is not `read`. Without them
the call fails with `403` "Folder access denied" or "Document access denied". The
read and write rights may come from different ACL entries.

If creating the webshare fails, for example with `403` because the caller has no
access to the container, no webshare is left behind. A user webshare also gets a QR
code (`GET /webshares/{user_id}/{webshare_name}/qr`).

In the response, `password` is empty when there is no password and `true` when one
is set (for tenants that keep webshare passwords in clear text, the password
itself). Because this URL contains no `container` or `object` word, the shared item
is returned as `<folder name id/>` or `<document name folder id/>`.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/webshares`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the new webshare; normally the caller. |
| `force` | query | no | boolean · default `False` | `true` renames an existing webshare with the same name and creates a new one. |

#### Body

`application/xml` (required), root element `<webshare>`

*Public read access*

```xml
<webshare name="webshare name 1" description="ws desc">
  <container name="webshare1-folder" id="8589935569"/>
</webshare>
```

*Private update access with password*

```xml
<webshare name="Partner uploads" visibility="private" access="update" password="{password}">
  <container name="Uploads" id="8589935571"/>
</webshare>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The webshare |
| `400` | Bad Request — malformed XML, `Empty webshare name`, `Illegal character found in webshare name`, `Reserved webshare name`, `Sharing of only one folder or document allowed per webshare`, `Failure creating inbound webshare (Inbound only possibly with exactly one rootfolder)`, `Public visibility not possible with inbound.`, `Inbound webshare not possibly without password`, `A WebShare folder must have a non-empty name` or `Folder is encrypted`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Only folders you own may be shared.", "Only documents you own may be shared.", "Folder access denied." (no read access to the container); for a group webshare "Can't create folder group webshare", "Can't create document group webshare", "Folder access denied" or "Document access denied" (no read access to the shared item, or no write access to it for an inbound `access`). With `?force=true` on a group webshare, renaming the existing one can also give "Access to the shared folder or document denied". |
| `409` | Conflict — `A WebShare with the specified name already exists` |
| `422` | Unprocessable Entity — `Missing 'name' attribute`, `Missing 'name' attribute on <folder/> resource`, `Missing 'id' attribute on <folder/> resource`, `Missing 'name' attribute on <document/> resource`, `Missing 'folder' attribute on <document/> resource` or `Document {name} not found`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<webshare>`

```xml
<webshare id="5" userId="12884901958" name="webshare name 1" description="ws desc" visibility="public" type="" access="read" created="2026-06-29T13:24:26Z" updated="2026-06-29T13:24:26Z" password="" createdState="created">
  <folder name="webshare1-folder" id="8589935569"/>
</webshare>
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
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/webshares" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<webshare name="webshare name 1" description="ws desc">
  <container name="webshare1-folder" id="8589935569"/>
</webshare>'
```

---

## GET /users/{user_id}/webshares <a id="getv1userswebshares"></a>

**List a user's webshares**

Lists all webshares owned by the identity, whatever their visibility, with paging
and filters. Only the identity itself may call it (`403 Forbidden`,
`X-Error-Code: 7001`). Blocked webshares are not listed.

With `?resources=true` each webshare includes its shared container or object, as
`<folder name id/>` or `<document name folder id/>`.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/webshares`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the webshares; must be the caller. |
| `order` | query | no | string · one of `created`, `name`, `visibility`, `updated`, `access` · default `created` | Sort field; ties are sorted by webshare id. Any other value sorts by id. |
| `desc` | query | no | boolean · default `False` | `true` sorts in descending order. |
| `offset` | query | no | integer · default `0` | Index of the first entry to return (number of entries to skip). |
| `count` | query | no | integer · default `100` | Maximum number of webshares to return. |
| `resources` | query | no | boolean · default `False` | `true` includes the shared container or object of each webshare. |
| `name` | query | no | string | Only the webshare with this name (exact match). |
| `visibility` | query | no | string · one of `public`, `friends`, `private`, `invited` | Only webshares with this visibility. |
| `type` | query | no | string | Only webshares with this `type` (exact match). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The webshares |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden` (the caller is not `{user_id}`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<webshares>`

```xml
<webshares xmlns:os='http://a9.com/-/spec/opensearch/1.1/'>
  <os:totalResults>2</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <webshare id='5' userId='12884901958' name='new webshare name 1' description='new ws desc' visibility='private' type='' access='create' created='2026-06-29T13:24:26Z' updated='2026-06-29T13:30:02Z' password='true' createdState='existing'/>
  <webshare id='6' userId='12884901958' name='webshare name 2' description='ws desc' visibility='public' type='' access='read' created='2026-06-29T13:24:27Z' updated='2026-06-29T13:24:27Z' password='' createdState='existing'/>
</webshares>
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
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/webshares" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /users/{user_id}/webshares/{webshare_id} <a id="getv1userswebshare"></a>

**Get a webshare**

Returns the settings of one of the identity's webshares, with its shared container
or object as `<folder name id/>` or `<document name folder id/>`. Only the identity
itself may call it (`403 Forbidden`). `password` is `true` when a password is set
and empty when there is none. No request body.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the webshare; must be the caller. |
| `webshare_id` | path | yes | integer | Id of the webshare. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The webshare |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden` (the caller is not `{user_id}`) |
| `404` | Not Found — `Webshare not found` (also for a group-owned or blocked webshare) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<webshare>`

```xml
<webshare id='5' userId='12884901958' name='webshare name 1' description='ws desc' visibility='public' type='' access='read' created='2026-06-29T13:24:26Z' updated='2026-06-29T13:24:26Z' password='' createdState='existing'>
  <folder name='webshare1-folder' id='8589935569'/>
</webshare>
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
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /users/{user_id}/webshares/{webshare_id} <a id="deletev1userswebshares"></a>

**Delete a webshare**

Deletes one of the identity's webshares. Only the identity itself may call it
(`403 Forbidden`). The shared container or object is not deleted, only no longer
shared. All favorites of the webshare are removed, so its followers lose access,
and its QR code is deleted. No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the webshare; must be the caller. |
| `webshare_id` | path | yes | integer | Id of the webshare. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Webshare deleted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden` (the caller is not `{user_id}`) |
| `404` | Not Found — `Webshare not found` |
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
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/webshares/{webshare_id} <a id="postv1userswebshare"></a>

**Update a webshare**

Changes one of the identity's webshares. The body is a `<webshare>` element whose
attributes **replace all settings**: `name` (required), `description`,
`visibility` (default `public`), `access` (default `read`), `type` and `password`.
An attribute that is left out is reset to its default (empty description and type,
and **no password**), so send the full set every time. Only the identity itself may
call it (`403 Forbidden`).

The rules of creating a webshare
apply: inbound access (anything but `read`) needs visibility `private` or `invited`,
a password unless `invited`, and a shared container rather than an object.
Renaming the webshare renews its QR code. Returns no content.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the webshare; must be the caller. |
| `webshare_id` | path | yes | integer | Id of the webshare. |

#### Body

`application/xml` (required), root element `<webshare>`

```xml
<webshare name="new webshare name 1" description="new ws desc" visibility="private" access="create" password="{password}"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Webshare updated |
| `400` | Bad Request — malformed XML, an invalid name (as when creating), `Public visibility not possible with inbound.`, `Inbound webshare not possibly without password` or `Cannot update webshare to inbound. Only has root document, not root folder.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden` (the caller is not `{user_id}`) |
| `404` | Not Found — `WebShare not found` |
| `409` | Conflict — `A WebShare with the specified name already exists` |
| `422` | Unprocessable Entity — `Missing 'name' attribute` |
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
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<webshare name="new webshare name 1" description="new ws desc" visibility="private" access="create" password="{password}"/>'
```

---

## GET /groups/{group_id}/webshares <a id="getv1groupswebshares"></a>

**List a group's webshares**

Lists the webshares owned by the group (made by sharing containers or objects on
the group's drive), whatever their visibility. The caller needs `read` on the group's
webshares ACL (`GET /groups/{group_id}/webshares;acl`),
otherwise `403 Forbidden`. Blocked webshares are not listed.

Takes the same query parameters as
`GET /users/{user_id}/webshares`:
`order`, `desc`, `offset`, `count`, `resources`, `name`, `visibility` and `type`.
For tenants that keep webshare passwords in clear text, callers without `write` on
the group's webshares see `password="********"`.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/webshares`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group owning the webshares. |
| `order` | query | no | string · one of `created`, `name`, `visibility`, `updated`, `access` · default `created` | Sort field; ties are sorted by webshare id. Any other value sorts by id. |
| `desc` | query | no | boolean · default `False` | `true` sorts in descending order. |
| `offset` | query | no | integer · default `0` | Index of the first entry to return (number of entries to skip). |
| `count` | query | no | integer · default `100` | Maximum number of webshares to return. |
| `resources` | query | no | boolean · default `False` | `true` includes the shared container or object of each webshare. |
| `name` | query | no | string | Only the webshare with this name (exact match). |
| `visibility` | query | no | string · one of `public`, `friends`, `private`, `invited` | Only webshares with this visibility. |
| `type` | query | no | string | Only webshares with this `type` (exact match). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The group's webshares |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden` (no `read` on the group's webshares) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<webshares>`

*With webshares*

```xml
<webshares xmlns:os='http://a9.com/-/spec/opensearch/1.1/'>
  <os:totalResults>2</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <webshare id='10' groupId='17186674102' name='group ws 1' description='' visibility='public' type='' access='read' created='2026-06-29T13:24:26Z' updated='2026-06-29T13:24:26Z' password='' createdState='existing'/>
  <webshare id='12' groupId='17186674102' name='group ws 3' description='' visibility='private' type='' access='update' created='2026-06-29T13:24:28Z' updated='2026-06-29T13:24:28Z' password='true' createdState='existing'/>
</webshares>
```

*No webshares*

```xml
<webshares xmlns:os='http://a9.com/-/spec/opensearch/1.1/'>
  <os:totalResults>0</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
</webshares>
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/webshares" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /groups/{group_id}/webshares/{webshare_id} <a id="deletev1groupswebshares"></a>

**Delete a group webshare**

Deletes a webshare owned by the group. The caller needs `delete` on the group's
webshares ACL (otherwise `403 Forbidden`). The shared container or object is not
deleted, only no longer shared; all favorites of the webshare are removed, so its
followers lose access. No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/groups/{group_id}/webshares/{webshare_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group owning the webshare. |
| `webshare_id` | path | yes | integer | Id of the webshare. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Webshare deleted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden` (no `delete` on the group's webshares) |
| `404` | Not Found — `Webshare not found` |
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
curl -X DELETE "https://api.cloudbackend.com/v1/groups/{group_id}/webshares/{webshare_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /groups/{group_id}/webshares/{webshare_id} <a id="getv1groupswebsharesid"></a>

**Get a group webshare**

Returns the settings of one webshare owned by the group: name, description,
`visibility` (`public`, `friends`, `private`, `invited`), `type`, `access`
(`read`, `create`, `update`, `createonly`) and created/updated times. `password`
is `true` when a password is set, empty when there is none, and — for tenants that
store webshare passwords in clear text — the password itself. Shared containers and
objects of the webshare, if any, follow as `<folder name id/>` and
`<document name folder id/>` child elements (this URL keeps the established
element names).

The caller needs read access to the group's webshares. No request body.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/webshares/{webshare_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group owning the webshare. |
| `webshare_id` | path | yes | integer | Id of the webshare. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The webshare |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not read the group's webshares |
| `404` | Not Found — `Webshare not found` (also for a blocked webshare) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<webshare>`

```xml
<webshare id='{webshare_id}' groupId='{group_id}' name='group ws 1' description='' visibility='public' type='' access='read' created='{datetime}' updated='{datetime}' password='' createdState='existing'></webshare>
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/webshares/{webshare_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /groups/{group_id}/webshares/{webshare_id} <a id="postv1groupswebsharesid"></a>

**Update a group webshare**

Updates a webshare owned by the group. The body is a `<webshare>` element whose
attributes **replace all settings**: `name` (required), `description`,
`visibility` (`public`, `friends`, `private`, `invited`; default `public`),
`access` (`read`, `create`, `update`, `createonly`; default `read`), `type` and
`password`. An attribute that is left out is reset to its default (empty
description, type and password), so send the full set every time.

Inbound access (`create`, `update`, `createonly`) needs visibility `private` or
`invited`, a password unless `invited`, and a shared container rather than an
object (see the `400` messages).

The caller needs write access to the group's webshares, and the same rights on the
shared container or object as for creating the webshare: read access, plus write
access when the new `access` is not `read` (`403`, "Access to the shared folder or
document denied"). The read and write rights may come from different ACL entries.
Returns no content.

### Request

`POST https://api.cloudbackend.com/v1/groups/{group_id}/webshares/{webshare_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group owning the webshare. |
| `webshare_id` | path | yes | integer | Id of the webshare. |

#### Body

`application/xml` (required), root element `<webshare>`

```xml
<webshare name="group ws 3" description="Uploads from partners" visibility="private" access="update" type="" password="{password}" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Webshare updated |
| `400` | Bad Request — an invalid name (as when creating), `Public visibility not possible with inbound.`, `Inbound webshare not possibly without password` or `Cannot update webshare to inbound. Only has root document, not root folder.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not change the group's webshares, or "Access to the shared folder or document denied" (no read access to the shared item, or no write access to it for an inbound `access`). |
| `404` | Not Found — `WebShare not found` |
| `409` | Conflict — `A WebShare with the specified name already exists` |
| `422` | Unprocessable Entity — `Missing 'name' attribute` |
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
curl -X POST "https://api.cloudbackend.com/v1/groups/{group_id}/webshares/{webshare_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<webshare name="group ws 3" description="Uploads from partners" visibility="private" access="update" type="" password="{password}" />'
```

---

## GET /gwebshares/blocked <a id="getv1gwebsharesblocked"></a>

**List blocked group webshares**

Lists the blocked webshares owned by the tenant group of the tenant given in
`wstenant` (blocked webshares of other groups of the tenant are not included). The
caller must be the owner or an administrator of that tenant; otherwise
`401 Unauthorized`. Each `<ws>` gives the group id, webshare id and webshare name.
Blocked identity webshares are listed by
`GET /webshares/blocked`.

### Request

`GET https://api.cloudbackend.com/v1/gwebshares/blocked`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `wstenant` | query | yes | string | Tenant key (name) of the tenant, e.g. `mytenant`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Blocked webshares (zero or more `<ws>` elements) |
| `400` | Bad Request — `Missing wstenant` or `Invalid tenant` |
| `401` | Unauthorized — not logged in, or not owner/admin of the tenant (`Unauthorized`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<blocked>`

*With blocked webshares*

```xml
<blocked>
  <ws groupId='17186674102' wsId='10' wsName='group ws 1'/>
</blocked>
```

*No blocked webshares*

```xml
<blocked></blocked>
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/gwebshares/blocked?wstenant={wstenant}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /gwebshares/block <a id="postv1gwebsharesblock"></a>

**Block a group webshare**

Blocks a group webshare, identified by the owning group (`groupid`) and the
webshare name (`ws`), so it can no longer be reached through its public URLs.
The caller must be the owner or an administrator of the tenant the group belongs
to; otherwise `401 Unauthorized` is returned.

Blocked webshares are hidden everywhere: from their public URLs, and also from the
owner's lists and management calls (`404 Webshare not found`).

No request body.

### Request

`POST https://api.cloudbackend.com/v1/gwebshares/block`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupid` | query | yes | integer | Id of the group that owns the webshare. |
| `ws` | query | yes | string | Name of the webshare to block. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Webshare blocked |
| `400` | Bad Request — `Missing webshare name`, `Missing group id`, `Invalid group id` or `Invalid webshare name` |
| `401` | Unauthorized — not logged in, or not owner/admin of the group's tenant (`Unauthorized`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/gwebshares/block?groupid={groupid}&ws={ws}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /gwebshares/unblock <a id="postv1gwebsharesunblock"></a>

**Unblock a group webshare**

Unblocks a previously blocked group webshare (see `POST /gwebshares/block`),
identified by the owning group (`groupid`) and the webshare name (`ws`). The caller
must be the owner or an administrator of the tenant the group belongs to;
otherwise `401` is returned.

No request body.

### Request

`POST https://api.cloudbackend.com/v1/gwebshares/unblock`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupid` | query | yes | integer | Id of the group that owns the webshare. |
| `ws` | query | yes | string | Name of the webshare to unblock. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Webshare unblocked |
| `400` | Bad Request — `Missing webshare name`, `Missing group id`, `Invalid group id` or `Invalid webshare name` |
| `401` | Unauthorized — not logged in, or not owner/admin of the group's tenant (`Unauthorized`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/gwebshares/unblock?groupid={groupid}&ws={ws}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /downloadzip/{user_id}/webshares <a id="postv1downloadzipwebshares"></a>

**Download containers of several webshares as zip**

Downloads containers of one or more webshares, with everything in them, as one zip
file. No login is needed.

The body is a `<webshares>` element with one `<webshare>` child per webshare:

- `name` (required) — the webshare's **name**.
- `userId` (required) — identity id of the webshare's owner.
- `password` — the webshare password, as plain text; needed for a
  password-protected webshare.

Each `<webshare>` holds one or more `<container id="…"/>` (or `<folder id="…"/>`)
elements: the shared container or containers below it. The zip file is named after
the first webshare (`{name}.zip`). The owners come from the `userId` attributes;
`{user_id}` in the URL is not used to find the webshares.

### Request

`POST https://api.cloudbackend.com/v1/downloadzip/{user_id}/webshares`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Not used to find the webshares (each `<webshare>` names its owner). |

#### Body

`application/xml` (required), root element `<webshares>`

```xml
<webshares>
  <webshare name="new webshare name 1" userId="12884901958" password="{password}">
    <container id="8589935569"/>
  </webshare>
  <webshare name="webshare name 2" userId="12884901958">
    <container id="8589935570"/>
  </webshare>
</webshares>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Zip archive |
| `400` | Bad Request — malformed XML (e.g. `Malformed XML at line 1, column 1: Document is empty`) or `Missing items to zip` |
| `403` | Forbidden — `You need to provide a valid password to access this webshare` or `Specified resource not part of this webshare` |
| `404` | Not Found — `Webshare not found` |
| `422` | Unprocessable Entity — `Missing 'name' attribute on <webshare/>`, `Missing 'userId' attribute on <webshare/>` or `Missing 'id' attribute on <folder/>` |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — e.g. `Zip not supported!` |

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/downloadzip/{user_id}/webshares" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<webshares>
  <webshare name="new webshare name 1" userId="12884901958" password="{password}">
    <container id="8589935569"/>
  </webshare>
  <webshare name="webshare name 2" userId="12884901958">
    <container id="8589935570"/>
  </webshare>
</webshares>'
```

---

## GET /downloadzip/{user_id}/webshares/{webshare_name}/containers/{container_id} <a id="getv1downloadzipwebsharescontainers"></a>

**Download webshare container as zip**

Downloads a container of a user webshare, and everything in it recursively, as a
zip file. No login is needed. When the webshare has a password, prove it with HTTP
Digest authentication as `anonymous` or with the `ha1` parameter; HTTP Basic is
not accepted here. Otherwise the call fails with `401`. Wrong passwords count as
failed attempts (`429`).

`{container_id}` must be the shared container or a container below it. The file
name is the webshare name plus `.zip`, or the value of `dl` when given (used as
is). `/downloadzip/{user_id}/webshares/{webshare_name}/folders/{container_id}` is
the same call.

### Request

`GET https://api.cloudbackend.com/v1/downloadzip/{user_id}/webshares/{webshare_name}/containers/{container_id}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the webshare. |
| `webshare_name` | path | yes | string | Name of the webshare (URL-encoded), not its id. |
| `container_id` | path | yes | integer | Container inside the webshare to download. |
| `dl` | query | no | string | File name for the download (`Content-Disposition`), used as given. Defaults to `{webshare_name}.zip`. |
| `ha1` | query | no | string | Password hash of the webshare, as an alternative to Digest authentication. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Zip archive of the webshare container |
| `401` | Unauthorized — `You need to provide a valid password to access this folder-resource` |
| `403` | Forbidden — `Specified resource not part of this webshare` |
| `404` | Not Found — `Webshare not found` |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/downloadzip/{user_id}/webshares/{webshare_name}/containers/{container_id}"
```

---

## POST /downloadzip/{user_id}/webshares/{webshare_name}/containers/{container_id} <a id="postv1downloadzipwebsharescontainers"></a>

**Download webshare container as zip**

Same as `GET` on this path, but `dl` and `ha1` may also be sent as form fields in
an `application/x-www-form-urlencoded` body (query parameters take precedence).
This lets a browser form download a password-protected webshare container without
putting the hash in the URL.

### Request

`POST https://api.cloudbackend.com/v1/downloadzip/{user_id}/webshares/{webshare_name}/containers/{container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the webshare. |
| `webshare_name` | path | yes | string | Name of the webshare (URL-encoded), not its id. |
| `container_id` | path | yes | integer | Container inside the webshare to download. |
| `dl` | query | no | string | File name for the download, used as given. Defaults to `{webshare_name}.zip`. |
| `ha1` | query | no | string | Password hash of the webshare. |

#### Body

`application/x-www-form-urlencoded` (optional)

```text
dl=holiday-photos.zip&ha1={ha1}
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Zip archive of the webshare container |
| `401` | Unauthorized — `You need to provide a valid password to access this folder-resource` |
| `403` | Forbidden — `Specified resource not part of this webshare` |
| `404` | Not Found — `Webshare not found` |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/downloadzip/{user_id}/webshares/{webshare_name}/containers/{container_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/x-www-form-urlencoded; charset=utf-8" \
  -d 'dl=holiday-photos.zip&ha1={ha1}'
```

---

## GET /groups/{group_id}/webshares;acl <a id="getv1groupswebsharesacl"></a>

**Get webshares ACL**

Returns the access control list (ACL) of the group's webshares. The ACL governs who may list and manage the group's webshares.

Reading the ACL requires `read` on it; otherwise `403` ("Access denied.").

The ACL is an `<acl>` element with one `<user id>` entry per identity and one
`<group id>` entry per group or role, each with the flags `read`, `write`, `delete` and
`changeACL` (`1` or `0`). The `tag` attribute is the ACL's ETag.

The same tag is returned in the `ETag` response header. Send it in `If-None-Match` to get `304 Not Modified` (no body) when the ACL is unchanged, and in `If-Match` when changing the ACL with PUT.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/webshares;acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group id. |
| `If-None-Match` | header | no | string | ETag from an earlier GET; if it still matches, the server answers `304 Not Modified`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The ACL |
| `304` | Not Modified — `If-None-Match` equals the current ETag. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (the caller may not read this ACL). |
| `404` | Not Found — the group does not exist. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<acl>`

```xml
<acl tag='0RS3rszoFPWIfhVBPHSjL0czPXQ'><user id='{user_id}' read='1' write='1' delete='1' changeACL='1'/><group id='{group_id}' read='1' write='0' delete='0' changeACL='0'/></acl>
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/webshares;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /groups/{group_id}/webshares;acl <a id="putv1groupswebsharesacl"></a>

**Modify webshares ACL**

Replaces the access control list (ACL) of the group's webshares. The ACL governs who may list and manage the group's webshares.

Send the complete new ACL as an `<acl>` document (same format as GET returns) and the current ETag in the `If-Match` header. Entries left out lose all rights; flags left out are `0`. At least one entry must have `changeACL="1"`. If the body carries a `tag` attribute it must equal `If-Match`.

Only identities that have `changeACL` in the current ACL, or that are in the group's Owner role, may change it (otherwise `403 Forbidden`). After a change, a `groupwebsharesaclchanged` notification is sent to all members of the group.

If the ACL changed since the ETag was read, the call fails with `412 Precondition Failed`. On success the response is `204 No Content` and the `ETag` header carries the tag of the new ACL.

### Request

`PUT https://api.cloudbackend.com/v1/groups/{group_id}/webshares;acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group id. |
| `If-Match` | header | yes | string | Current ETag of the ACL, from the `tag` attribute or `ETag` header of GET. |

#### Body

`application/xml` (required), root element `<acl>`

```xml
<acl tag="0RS3rszoFPWIfhVBPHSjL0czPXQ">
  <user id="{user_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | ACL replaced |
| `400` | Bad Request — `If-Match` header missing, `tag` attribute differs from `If-Match`, an entry without a valid `id`, an invalid flag value, or no entry with `changeACL="1"`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not change this ACL. |
| `404` | Not Found — the group does not exist. |
| `412` | Precondition Failed — the ACL changed since the ETag in `If-Match` was read. |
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
curl -X PUT "https://api.cloudbackend.com/v1/groups/{group_id}/webshares;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<acl tag="0RS3rszoFPWIfhVBPHSjL0czPXQ">
  <user id="{user_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>'
```

---

## GET /gwebshares/{group_id} <a id="getv1gwebshares"></a>

**List a group's public webshares (feed with full links)**

Lists the `public` webshares owned by a group as an Atom feed, like
`GET /wsg2/{group_id}`, but with the feed's
author, id and `self` link filled in. No login is needed.

Call it with a trailing slash, `/gwebshares/{group_id}/`; without the slash the
answer is `301 Moved Permanently` with the slash added in `Location`.

### Request

`GET https://api.cloudbackend.com/v1/gwebshares/{group_id}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group whose public webshares are listed. |
| `offset` | query | no | integer · default `0` | Index of the first entry to return (number of entries to skip). |
| `count` | query | no | integer · default `100` | Maximum number of entries to return. Values above 1000 give `400`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom feed of the group's public webshares |
| `301` | Moved Permanently — the URL was given without a trailing slash |
| `400` | Bad Request — `'count' must be less than 1000` |
| `404` | Not Found — `Group not found` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/atom+xml · `<feed>`

```text
<atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:os="http://a9.com/-/spec/opensearch/1.1/" xmlns:dc="http://xcerion.com/directory.xsd">
  <os:totalResults>1</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <atom:link rel="self" href="https://api.cloudbackend.com/v1/gwebshares/17186674102/?offset=0&amp;count=100"/>
  <atom:author>
    <atom:name>cloudbackend</atom:name>
    <atom:uri>{profile_url}/cloudbackend</atom:uri>
  </atom:author>
  <atom:id>https://api.cloudbackend.com/v1/gwebshares/17186674102/</atom:id>
  <atom:title>WebShares: cloudbackend</atom:title>
  <atom:updated>2026-06-29T13:24:26Z</atom:updated>
  <atom:entry>
    <atom:title>group ws 1</atom:title>
    <atom:published>2026-06-29T13:24:26Z</atom:published>
    <atom:updated>2026-06-29T13:24:26Z</atom:updated>
    <atom:id>urn:x-i-o-s:webshare:10</atom:id>
    <atom:link rel="alternate" type="text/html" href="{profile_url}/cloudbackend/gwebshare/group%20ws%201/"/>
    <atom:link rel="enclosure" type="application/atom+xml" href="https://api.cloudbackend.com/v1/gwebshares/17186674102/:group%20ws%201/"/>
  </atom:entry>
</atom:feed>
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/gwebshares/{group_id}"
```

---

## GET /public/users/{username}/{webshare_path} <a id="getv1publicusers"></a>

**Redirect to a webshare's public page**

Redirects to the public web page of a user's webshare: the answer is always
`301 Moved Permanently` with `Location: {profile URL}{username}/webshare/{webshare_path}`
and a small HTML body linking there. Nothing is looked up, so unknown users or
webshares are redirected too. No login is needed.

`/public/users/{username}` without a webshare path answers `403 Forbidden`.

### Request

`GET https://api.cloudbackend.com/v1/public/users/{username}/{webshare_path}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `username` | path | yes | string | Username of the webshare's owner. |
| `webshare_path` | path | yes | string | Webshare name, optionally followed by a path inside the webshare. |

### Responses

| Status | Meaning |
| --- | --- |
| `301` | Moved Permanently — redirect to the webshare page |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `301` · text/html

```html
<html><head><title>301 Moved Permanently</title></head><body><h1>301 Moved Permanently</h1><p>New location: <a href='https://example.cloudbackend.cloud/jdoe/webshare/Photos'>https://example.cloudbackend.cloud/jdoe/webshare/Photos</a></p></body></html>
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/public/users/{username}/{webshare_path}"
```

---

## DELETE /users/{user_id}/webshares/{webshare_id}/followers <a id="deletev1userswebsharesfollowers"></a>

**Delete webshare invite**

Withdraws an invitation to the webshare, identified by the invited e-mail address
(`email`) or by the invited identity (`userinviteid`). The caller must be
`{user_id}`, the webshare owner. When nothing matches, `404` is returned.

To remove an identity that already follows the webshare, use
`DELETE /users/{user_id}/webshares/{webshare_id}/followers/{favorite_id}`.

No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}/followers`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the webshare; must be the caller. |
| `webshare_id` | path | yes | integer | Id of the webshare. |
| `email` | query | no | string | E-mail address of the invitation to withdraw (the `email` attribute of an `<invited>` follower). |
| `userinviteid` | query | no | integer | Id of an invited associated identity (the `userInviteId` attribute of an `<invited>` follower). |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Invitation withdrawn |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not `{user_id}` |
| `404` | Not Found — no matching invitation or follower |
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
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}/followers" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /users/{user_id}/webshares/{webshare_id}/followers <a id="getv1userswebsharesfollowers"></a>

**List webshare followers**

Lists who has access to the webshare: identities that follow it (`<follower>`
elements, with their `favoriteId`) and outstanding invitations (`<invited>`
elements). The caller must be `{user_id}`, the webshare owner.

Each element carries `access`, `email`, `type` (`follower` or `invited`),
`created`, and when known `userId`, `userInviteId`, `username`, `firstname`,
`lastname`, `favoriteId` and `blocked`.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}/followers`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the webshare; must be the caller. |
| `webshare_id` | path | yes | integer | Id of the webshare. |
| `order` | query | no | string · one of `created`, `email`, `type`, `access` · default `created` | Sort field. Any other value sorts by `created`. |
| `desc` | query | no | boolean · default `False` | `true` sorts in descending order. |
| `offset` | query | no | integer · default `0` | Index of the first entry to return (number of entries to skip). |
| `count` | query | no | integer · default `100` | Maximum number of entries to return. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Followers and invitations |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Access denied.` (caller is not `{user_id}`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<followers>`

```xml
<followers xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
  <os:totalResults>1</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <invited access="update" email="follower@example.com" type="invited" created="2026-06-29T13:24:26Z" userId="12884901959" username="follower" firstname="follower" lastname="share"/>
</followers>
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
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}/followers" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /users/{user_id}/webshares/{webshare_id}/followers <a id="putv1userswebsharesfollowers"></a>

**Update webshare followers**

Not implemented: the handler accepts the request, ignores any body and returns
`204` without changing anything. Followers are managed with
`POST /webshares/invite/{user_id}` and the `DELETE` methods.

No request body.

> **Not implemented.** The specification lists this operation, but the server does not carry it out; the description above says what a request gets instead.

### Request

`PUT https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}/followers`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the webshare. |
| `webshare_id` | path | yes | integer | Id of the webshare. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | No change made |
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
curl -X PUT "https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}/followers" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /users/{user_id}/webshares/{webshare_id}/followers/{favorite_id} <a id="deletev1userswebsharesfollower"></a>

**Remove a webshare follower**

Removes a follower from the webshare by deleting their favorite, so the follower
loses access. `{favorite_id}` is the `favoriteId` of a `<follower>` from
`GET /users/{user_id}/webshares/{webshare_id}/followers`. The optional `email` /
`userinviteid` query parameters additionally match an outstanding invitation. The
caller must be `{user_id}`, the webshare owner.

No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}/followers/{favorite_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the webshare; must be the caller. |
| `webshare_id` | path | yes | integer | Id of the webshare. |
| `favorite_id` | path | yes | integer | The follower's favorite id (`favoriteId`). |
| `email` | query | no | string | E-mail address of an invitation to withdraw instead, if no favorite matches. |
| `userinviteid` | query | no | integer | Invited associated identity to withdraw instead, if no favorite matches. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Follower removed |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not `{user_id}` |
| `404` | Not Found — no matching follower or invitation |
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
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}/followers/{favorite_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /users/{user_id}/webshares/{webshare_id}/followers/{favorite_id} <a id="getv1userswebsharesfollower"></a>

**List webshare followers**

Same handler as `GET /users/{user_id}/webshares/{webshare_id}/followers`:
`{favorite_id}` is ignored and all followers and invitations of the webshare are
returned. The caller must be `{user_id}`. Accepts the same `order`, `desc`,
`offset` and `count` query parameters.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}/followers/{favorite_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the webshare; must be the caller. |
| `webshare_id` | path | yes | integer | Id of the webshare. |
| `favorite_id` | path | yes | integer | Ignored by this method. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Followers and invitations |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Access denied.` (caller is not `{user_id}`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<followers>`

```xml
<followers xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
  <os:totalResults>1</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <follower access="read" email="follower@example.com" type="follower" created="2026-06-29T13:24:26Z" userId="12884901959" username="follower" favoriteId="12"/>
</followers>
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
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}/followers/{favorite_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /users/{user_id}/webshares/{webshare_id}/resources <a id="putv1userswebsharesresources"></a>

**Remove webshare resources**

Removes containers and/or objects from the resources of a webshare. The containers
and objects themselves are not deleted, only no longer shared. The caller must be
`{user_id}`, the webshare owner.

The body is a `<webshare>` element with one or more `<delete>` children, each with
both attributes: `container_id` and `object_id` (use `object_id="0"` to remove a
container); `folder_id` and `document_id` are accepted too. Every listed resource
must be part of the webshare, otherwise `400`.

### Request

`PUT https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}/resources`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the webshare; must be the caller. |
| `webshare_id` | path | yes | integer | Id of the webshare. |

#### Body

`application/xml` (required), root element `<webshare>`

```xml
<webshare>
  <delete container_id="8589935569" object_id="0"/>
</webshare>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Resources removed from the webshare |
| `400` | Bad Request — malformed XML, or `Not all resources was in webshare` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not `{user_id}` |
| `404` | Not Found — `Webshare not found` |
| `422` | Unprocessable Entity — `<delete/> resources missing`, `Missing 'folder_id' attribute on <delete/> resource` or `Missing 'document_id' attribute on <delete/> resource` (the messages use these names even when the request says `container_id` / `object_id`) |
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
curl -X PUT "https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}/resources" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<webshare>
  <delete container_id="8589935569" object_id="0"/>
</webshare>'
```

---

## POST /users/{user_id}/webshares/{webshare_id}/{container_id} <a id="postv1userswebsharescontainer"></a>

**Upload file to webshare**

Uploads a file into a container of an inbound webshare (a webshare whose access is
`create`, `createonly` or `update`, and visibility `private` or `invited`). No
login is needed; instead the request must prove the webshare password in one of
these ways:

- HTTP Basic authentication with the username `anonymous` and the webshare
  password,
- HTTP Digest authentication, or
- the `ha1` query parameter.

A webshare without a password cannot receive inbound uploads
(`401 The webshare requires a password for inbound!`). Wrong passwords count as
failed attempts (`429`).

Send the file as `multipart/form-data` with a `Content-Length` header. The file
name is taken from the multipart part, or from the `X-File-Name` header. Optional
`Created-Date` / `Modified-Date` (HTTP date) and `Created-TimeZone` /
`Modified-TimeZone` headers set the object's client timestamps.

Example: `curl -u anonymous:{password} https://api.cloudbackend.com/v1/users/12884901958/webshares/12/8589935569 -F "file=@file2.json;type=application/json"`

The response is the Atom entry of the new object.

Because this URL contains no `container`/`object` word, the response uses the
established element names `<dc:folder>` and `<dc:document>` for the container and
object ids.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}/{container_id}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the webshare. |
| `webshare_id` | path | yes | integer | Id of the webshare. |
| `container_id` | path | yes | integer | Container inside the webshare that receives the file. |
| `ha1` | query | no | string | Password hash of the webshare, as an alternative to Basic or Digest authentication. |
| `datasrc` | query | no | string · one of `datamodel` | Set to `datamodel` to upload in data-model mode; any other value is ignored. |
| `X-File-Name` | header | no | string | File name to use instead of the name in the multipart part. |
| `Created-Date` | header | no | string | Client creation time of the file, as an HTTP date. Invalid values are ignored. |
| `Modified-Date` | header | no | string | Client modification time of the file, as an HTTP date. Invalid values are ignored. |
| `Created-TimeZone` | header | no | string | Time zone of `Created-Date`, when the date itself carries none. |
| `Modified-TimeZone` | header | no | string | Time zone of `Modified-Date`, when the date itself carries none. |

#### Body

`multipart/form-data` (required)

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom entry of the uploaded object |
| `400` | Bad Request — e.g. `Missing boundary in Content-Type.` |
| `401` | Unauthorized — `You need to provide a valid password to access this inbound resource` (missing or wrong password) or `The webshare requires a password for inbound!` |
| `403` | Forbidden — `This webshare is not set to inbound sharing` (visibility `public` or `friends`, or access `read`), `Invited only`, `The given folder is not part of this webshare`, `Drive is write-locked.` or `Drive is full: {used} is used of its {quota} storage quota.` |
| `404` | Not Found — `Webshare not found` or `Folder not found.` |
| `411` | Length Required — the upload has no `Content-Length` header. |
| `413` | Payload Too Large — `Request Entity Too Large.` |
| `415` | Unsupported Media Type — body is not `multipart/form-data` |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>newfile1.txt</atom:title>
  <atom:published>2026-06-29T13:24:26Z</atom:published>
  <atom:updated>2026-06-29T13:24:26Z</atom:updated>
  <atom:link rel="alternate" type="text/plain; charset=ISO-8859-1" href="{object_url}" length="18" stream_1_length="18"/>
  <atom:id>mid:200000576@xios.xcerion.com</atom:id>
  <dc:folder>8589935569</dc:folder>
  <dc:document>8589935990</dc:document>
</atom:entry>
```

#### `411` · text/plain

```text
Missing Content-Length header.
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/webshares/{webshare_id}/{container_id}" \
  -H "X-File-Name: {x-file-name}" \
  -H "Created-Date: {created-date}" \
  -H "Modified-Date: {modified-date}" \
  -H "Created-TimeZone: {created-timezone}" \
  -H "Modified-TimeZone: {modified-timezone}" \
  -H "Content-Type: multipart/form-data; charset=utf-8"
```

---

## POST /webshares/block <a id="postv1websharesblock"></a>

**Block a user webshare**

Blocks a webshare owned by an identity, so it can no longer be reached through
its public webshare URLs. The caller must be the owner or an administrator of the
tenant given in `wstenant`; otherwise `401` is returned.

The webshare is identified by its name (`ws`) and its owner, given as **exactly
one** of `user` (username) or `userid`. The owner must belong to the tenant named
in `wstenant`.

Blocked webshares are hidden everywhere: from their public URLs, and also from the
owner's lists and management calls (`404 Webshare not found`).

No request body.

### Request

`POST https://api.cloudbackend.com/v1/webshares/block`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `wstenant` | query | yes | string | Name of the tenant that owns the webshare (the webshare owner's tenant, not necessarily the caller's). |
| `ws` | query | yes | string | Name of the webshare to block. |
| `user` | query | no | string | Username of the webshare owner. Give either `user` or `userid`, not both. |
| `userid` | query | no | integer | User id of the webshare owner. Give either `user` or `userid`, not both. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Webshare blocked |
| `400` | Bad Request — `Missing wstenant`, `Invalid tenant`, `Missing webshare name`, `Missing username or user id`, `Need username or user id, not both`, `Invalid username`, `Invalid user id`, `Invalid username/user id` (owner is in another tenant) or `Invalid webshare name`. |
| `401` | Unauthorized — not logged in, or not owner/admin of the tenant (`Unauthorized`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/webshares/block?wstenant={wstenant}&ws={ws}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /webshares/blocked <a id="getv1websharesblocked"></a>

**List blocked webshares**

Lists all blocked identity webshares in the tenant given in `wstenant`. The caller
must be the owner or an administrator of that tenant; otherwise `401` is returned.

Each `<ws>` element gives the owner's user id (`userId`), the webshare id (`wsId`)
and the webshare name (`wsName`). Group webshares are listed by
`GET /gwebshares/blocked`.

### Request

`GET https://api.cloudbackend.com/v1/webshares/blocked`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `wstenant` | query | yes | string | Name of the tenant whose blocked webshares are listed. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Blocked webshares (zero or more `<ws>` elements) |
| `400` | Bad Request — `Missing wstenant` or `Invalid tenant` |
| `401` | Unauthorized — not logged in, or not owner/admin of the tenant (`Unauthorized`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<blocked>`

```xml
<blocked>
  <ws userId="12884901958" wsId="3" wsName="new webshare name 1"/>
</blocked>
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/webshares/blocked?wstenant={wstenant}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /webshares/domain <a id="getv1websharesdomain"></a>

**Get webshare domain registrations**

Returns one domain registration (`?domain=`) or all domain registrations of a group
(`?owner={group_id}`). A registration maps a domain to a group webshare, which is
then served at `/wsd/{domain}`.

- `?domain=` — the caller must be an owner or administrator of the group that owns
  the webshare (`403 Must be owner or admin of the webshare's group`). An unknown
  domain, or one registered in another tenant, gives `204 No Content`.
- `?owner=` — the caller must be an owner or administrator of that group (otherwise
  `401 Unauthorized`). The result is a `<domains>` list.

Without either parameter the call fails with `400 Missing param`.

`is_domain_verified` is `1` once the domain's DNS has the TXT record
`cbe-tenant={tenant key}` (see `POST`). The `cert_…` and `key_…` attributes name the
TLS certificate and key objects, `0` when none are set.

### Request

`GET https://api.cloudbackend.com/v1/webshares/domain`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `domain` | query | no | string | Domain to look up, e.g. `example.org`. |
| `owner` | query | no | integer | Id of the group owning the webshares (e.g. the tenant group); lists all of its domain registrations. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The registration (`?domain=`) or a list of registrations (`?owner=`) |
| `204` | No Content — the domain is not registered (in this tenant) |
| `400` | Bad Request — `Missing param` (neither `domain` nor `owner`) |
| `401` | Unauthorized — not logged in, or (`?owner=`) not owner or administrator of the group |
| `403` | Forbidden — `Must be owner or admin of the webshare's group` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<webshareDomain>`

*One domain (?domain=)*

```xml
<webshareDomain domain="example.org" is_domain_verified="0" cert_document_id="0" key_document_id="0" cert_folder_id="0" key_folder_id="0" cert_object_id="0" key_object_id="0" webshare_name="testwebshare" webshare_owner_id="17186674102" tenant="mytenant"/>
```

*All domains of a group (?owner=)*

```xml
<domains total='1'>
  <webshareDomain domain="example.org" is_domain_verified="0" cert_document_id="0" key_document_id="0" cert_folder_id="0" key_folder_id="0" cert_object_id="0" key_object_id="0" webshare_name="testwebshare" webshare_owner_id="17186674102" tenant="mytenant"/>
</domains>
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/webshares/domain" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /webshares/domain <a id="postv1websharesdomain"></a>

**Register a webshare domain**

Registers a domain for a group webshare, so the webshare is served at
`/wsd/{domain}` (and on the domain itself,
when its DNS points to CloudBackend). The body is a `<webshareDomain>` element:

| Attribute | Meaning |
|---|---|
| `domain` | Required. The domain, e.g. `example.org`. |
| `webshare_group_id`, `webshare_name` | Required. The group owning the webshare, and the webshare's name. Only group webshares can have a domain. |
| `cert_folder_id`, `cert_document_id`, `key_folder_id`, `key_document_id` | Optional, all four or none: the container and object of the TLS certificate and of its private key. They are read with the caller's rights. |

The caller must be an owner or administrator of the webshare's group; for a
sub-group, being a tenant administrator is not enough.

The domain counts as verified once its DNS has a TXT record
`cbe-tenant={tenant key}`; a `cbe-tenant=` record with another tenant key gives
`400`. The domain is served whether or not it is verified. Posting a domain the
group already has updates its webshare and certificate; a domain registered by
another group or tenant gives `409 Domain is already taken.`

### Request

`POST https://api.cloudbackend.com/v1/webshares/domain`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<webshareDomain>`

```xml
<webshareDomain domain="example.org" webshare_group_id="17186674102" webshare_name="testwebshare"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Domain registered; `verified` tells whether the DNS TXT record was found (`1`) or not (`0`) |
| `400` | Bad Request — malformed XML, `Missing @domain attribute`, `Missing @webshare_group_id and @webshare_name attributes`, `@webshare_id is deprecated. Use only @webshare_group_id and @webshare_name attributes`, `Missing @cert_folder_id attribute` (and likewise for the other certificate attributes), `Invalid webshare name or owner id`, `Owner id must be a group id`, `Invalid webshare owner id or name`, or `domain TXT record doesn't match tenant name`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Must be owner or admin of the webshare's group` |
| `409` | Conflict — `Domain is already taken.` |
| `500` | Internal Server Error — `Failed to add the webshare domain` |

#### `200` · application/xml · `<domain>`

```xml
<domain>
  <verified>0</verified>
</domain>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/webshares/domain" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<webshareDomain domain="example.org" webshare_group_id="17186674102" webshare_name="testwebshare"/>'
```

---

## DELETE /webshares/domain <a id="deletev1websharesdomain"></a>

**Delete a webshare domain**

Removes a domain registration. The caller must be an owner or administrator of the
group that owns the webshare. The webshare itself is not changed.

### Request

`DELETE https://api.cloudbackend.com/v1/webshares/domain`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `domain` | query | yes | string | Domain to remove. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Domain deleted |
| `400` | Bad Request — `Missing domain param` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Must be owner or admin of the webshare's group` |
| `404` | Not Found — `Domain not found` (also for a domain of another tenant) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
success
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
curl -X DELETE "https://api.cloudbackend.com/v1/webshares/domain?domain={domain}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /webshares/invite/{user_id} <a id="postv1websharesinvite"></a>

**Invite users to webshare**

Invites one or more recipients to one or more webshares. Each recipient gets a
`webshareInvite` lifestream entry (and, where configured, an e-mail) and can then
follow the webshare as a favorite; outstanding invitations are listed by
`GET /users/{user_id}/followinvites` (recipient side) and
`GET /users/{user_id}/webshares/{webshare_id}/followers` (owner side). The caller
must be `{user_id}`.

`<webshares>` holds one or more `<webshare>` elements:

- `id` (required) — the webshare id.
- `password` (optional) — the webshare password, passed on to the recipients.
- `ownerId` (optional) — the webshare owner's identity id; defaults to
  `{user_id}`. The webshare must be the caller's own (for a group webshare, the
  caller needs `write` on the group's webshares).

`<recipients>` holds one or more `<recipient>` elements, each with one of these
attributes:

- `userId` — an identity in the same tenant.
- `inviteId` — an associated-account invite id.
- `email` — an e-mail address; the recipient also gets an e-mail. E-mail
  invitations are not allowed for identities on a `FREE` account type (spam
  prevention, `400`); others can invite at most 100 people per webshare.
- `memberId` — a member id (used by the legacy CloudMe tenant).

`<message>` (optional) is a text included in the invitation.

### Request

`POST https://api.cloudbackend.com/v1/webshares/invite/{user_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The inviting identity; must be the caller. |

#### Body

`application/xml` (required), root element `<webshareInvite>`

```xml
<webshareInvite>
  <webshares>
    <webshare id="5" password="pswd3pswd3pswd3pswd3" ownerId="12884901958"/>
  </webshares>
  <recipients>
    <recipient userId="12884901959"/>
  </recipients>
  <message>This is the message that the user will read</message>
</webshareInvite>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Invitations sent |
| `400` | Bad Request — malformed XML, `Invalid User-id`, `Invite not allowed for this webshare`, `Failed to send webshare invite`, `Free accounts can't invite people to a webshare by email.` or `A webshare can have at most 100 invites.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden` (the caller is not `{user_id}`) or `You can only invite to your own webshares` |
| `404` | Not Found — a webshare does not exist |
| `422` | Unprocessable Entity — `Missing 'id' attribute on <webshare/>`, `Missing webshare for invite`, `Missing 'userId', 'email' or 'inviteId' on <recipient/>` or `Missing recipients for invite` |
| `500` | Internal Server Error — e.g. `Might be a problem with the messaging server` |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/webshares/invite/{user_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<webshareInvite>
  <webshares>
    <webshare id="5" password="pswd3pswd3pswd3pswd3" ownerId="12884901958"/>
  </webshares>
  <recipients>
    <recipient userId="12884901959"/>
  </recipients>
  <message>This is the message that the user will read</message>
</webshareInvite>'
```

---

## POST /webshares/unblock <a id="postv1websharesunblock"></a>

**Unblock a user webshare**

Unblocks a previously blocked identity webshare (see `POST /webshares/block`). The
caller must be the owner or an administrator of the tenant given in `wstenant`;
otherwise `401` is returned.

The webshare is identified by its name (`ws`) and its owner, given as **exactly
one** of `user` (username) or `userid`. The owner must belong to the tenant named
in `wstenant`.

No request body.

### Request

`POST https://api.cloudbackend.com/v1/webshares/unblock`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `wstenant` | query | yes | string | Name of the tenant that owns the webshare (the webshare owner's tenant, not necessarily the caller's). |
| `ws` | query | yes | string | Name of the webshare to unblock. |
| `user` | query | no | string | Username of the webshare owner. Give either `user` or `userid`, not both. |
| `userid` | query | no | integer | User id of the webshare owner. Give either `user` or `userid`, not both. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Webshare unblocked |
| `400` | Bad Request — `Missing wstenant`, `Invalid tenant`, `Missing webshare name`, `Missing username or user id`, `Need username or user id, not both`, `Invalid username`, `Invalid user id`, `Invalid username/user id` (owner is in another tenant) or `Invalid webshare name`. |
| `401` | Unauthorized — not logged in, or not owner/admin of the tenant (`Unauthorized`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/webshares/unblock?wstenant={wstenant}&ws={ws}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /webshares/{user_id} <a id="getv1webshares"></a>

**List user webshares**

Lists the public webshares of `{user_id}` as an Atom feed. No login is needed;
only webshares with visibility `public` are included. Each `<atom:entry>` has the
webshare name as `<atom:title>`, an `alternate` link to its HTML page and an
`enclosure` link. The `enclosure` link (`…/webshares/{user_id}/:{name}/`) leads
back to this same listing, not to the webshare; to read a webshare's content use
`GET /ws2/{user}/{webshare}/` with the
webshare id from `<atom:id>` (`urn:x-i-o-s:webshare:{webshare_id}`).

The identity is not checked: an unknown `{user_id}` gives an empty feed. To get
`404 User not found` instead, use
`GET /ws2/{user}`.

The canonical URL ends with a slash: a request to `/webshares/{user_id}` is
answered with `301 Moved Permanently` and a `Location` of
`/webshares/{user_id}/`.

### Request

`GET https://api.cloudbackend.com/v1/webshares/{user_id}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity whose public webshares are listed. |
| `offset` | query | no | integer · default `0` | Index of the first entry to return (number of entries to skip). |
| `count` | query | no | integer · default `100` | Maximum number of entries to return. Values above 1000 give `400`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom feed of public webshares |
| `301` | Moved Permanently — redirect to the URL with a trailing slash |
| `400` | Bad Request — `'count' must be less than 1000` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/atom+xml · `<feed>`

```text
<atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
  <os:totalResults>1</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <atom:author>
    <atom:name>sharer share</atom:name>
    <atom:uri>{author_uri}</atom:uri>
  </atom:author>
  <atom:entry>
    <atom:title>webshare name 1</atom:title>
    <atom:published>2026-06-29T13:24:26Z</atom:published>
    <atom:updated>2026-06-29T13:24:26Z</atom:updated>
    <atom:id>{webshare_uri}</atom:id>
    <atom:link rel="alternate" type="text/html" href="{webshare_html_uri}"/>
    <atom:link rel="enclosure" type="application/atom+xml" href="{webshare_feed_uri}"/>
  </atom:entry>
  <atom:id>https://api.cloudbackend.com/v1/webshares/12884901958/</atom:id>
  <atom:link rel="self" href="https://api.cloudbackend.com/v1/webshares/12884901958/"/>
  <atom:title>WebShares: sharer share</atom:title>
  <atom:updated>2026-06-29T13:24:26Z</atom:updated>
</atom:feed>
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/webshares/{user_id}"
```

---

## GET /webshares/{user_id}/{webshare_name}/qr <a id="getv1websharesqr"></a>

**Get a webshare's QR code**

Returns a PNG image of a QR code that encodes the webshare's public link,
`{profile URL}{username}/ws/{webshare_id}`. The image is generated on the first
request (and again when the webshare is renamed) and then served from storage.
No login is needed; it works for webshares of any visibility. Only user webshares
have QR codes.

### Request

`GET https://api.cloudbackend.com/v1/webshares/{user_id}/{webshare_name}/qr`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity id of the webshare's owner. |
| `webshare_name` | path | yes | string | Name of the webshare (URL-encoded), not its id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | QR code image |
| `404` | Not Found — `Webshare not found` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/webshares/{user_id}/{webshare_name}/qr"
```

---

## GET /ws2/{user}/{webshare} <a id="getv1ws"></a>

**Get webshare information**

Returns the description of a user's webshare. `?meta=true` is required; without it
the call fails with `400 Request missing path or meta-parameter`. To list the
webshare's content, add a trailing slash:
`GET /ws2/{user}/{webshare}/`.

No login and no webshare password are needed; a password-protected webshare is
marked with `<category scheme='urn:x-i-o-s:atom:category' term='protected'/>`.
An `invited` webshare needs a login and an invitation (see
Webshare). With `?visibility=true` an `invited` webshare instead
returns a short description without login (title, dates, id, link, owner and
access), ending in `<require login='true' invitation='true'/>`; for other
webshares `visibility` is ignored.

`nrFollowers` is the number of identities that follow the webshare. The
`alternate` link points to the webshare's page on the owner's profile site. No
request body.

### Request

`GET https://api.cloudbackend.com/v1/ws2/{user}/{webshare}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user` | path | yes | string | Owner of the webshare — identity id, or username or e-mail address in the request's tenant. Prefix a name with `:` to force a name lookup (needed when it is all digits). |
| `webshare` | path | yes | string | Webshare id, or webshare name. Prefix a name with `:` to force a name lookup. |
| `meta` | query | yes | string · one of `true` | Must be `true`. |
| `visibility` | query | no | string · one of `true`, `false` · default `false` | `true` returns the short public description of an `invited` webshare without login. Ignored for other webshares. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Webshare description |
| `400` | Bad Request — `Request missing path or meta-parameter` |
| `401` | Unauthorized — an `invited` webshare without login (`You need to provide credentials to access this resource`) |
| `403` | Forbidden — `Webshare requires invitation` (an `invited` webshare, and the caller is not its owner, a follower or invited) |
| `404` | Not Found — `User not found` or `Webshare not found` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<webShare>`

```xml
<webShare>
  <title>Photos</title>
  <published>2026-06-29T13:24:26Z</published>
  <updated>2026-06-29T13:24:26Z</updated>
  <id>urn:x-i-o-s:webshare:42</id>
  <type></type>
  <link rel='alternate' type='text/html' href='{profile_url}/jdoe/webshare/Photos/'/>
  <userName>jdoe</userName>
  <userId>12884901977</userId>
  <nrFollowers>0</nrFollowers>
  <access>read</access>
  <description></description>
</webShare>
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/ws2/{user}/{webshare}?meta={meta}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /ws2/{user}/{webshare} <a id="postv1ws2"></a>

**Create a container in a webshare**

Creates a child container in a container of the webshare (inbound sharing) and
returns its id. The webshare's access must be `create`, `createonly` or `update`.

The body is `<newContainer containerId="…" childName="…"/>` (the established form
`<newFolder folderId="…" childName="…"/>` is accepted too). `containerId` must be
the shared container or a container below it. The new container is created on
behalf of the webshare's owner.

No login is needed. A password-protected webshare needs the webshare password, and
an `invited` webshare a login (see Webshare). The same request
works with a trailing slash or a path in the webshare
(`POST /ws2/{user}/{webshare}/{path}` without
`s`).

Because this URL contains no `container` word, the response uses the established
element name `<newFolderId>`.

### Request

`POST https://api.cloudbackend.com/v1/ws2/{user}/{webshare}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user` | path | yes | string | Owner of the webshare — identity id, or username or e-mail address in the request's tenant. Prefix a name with `:` to force a name lookup (needed when it is all digits). |
| `webshare` | path | yes | string | Webshare id, or webshare name. Prefix a name with `:` to force a name lookup. |

#### Body

`application/xml` (required), root element `<newContainer>`

```xml
<newContainer containerId="8589935565" childName="childUpdate"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Id of the new container |
| `400` | Bad Request — malformed XML, `No folder id given.` or `No ChildFolderName could be found.` |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource`, or an `invited` webshare without login |
| `403` | Forbidden — `This webshare is not set to inbound sharing` (access `read`), `Invited only` or `The given folder is not part of this webshare` |
| `404` | Not Found — `User not found` or `Webshare not found` |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<newFolderId>`

```xml
<newFolderId>8589935566</newFolderId>
```

#### `403` · text/plain

```text
This webshare is not set to inbound sharing
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/ws2/{user}/{webshare}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<newContainer containerId="8589935565" childName="childUpdate"/>'
```

---

## POST /ws2/{user}/{webshare}/{path} <a id="postv1ws"></a>

**Create webshare container, or write an object stream**

Two requests share this URL; the `s` query parameter selects the second.

**Without `s` — create a container.** Creates a child container inside the
webshare. The body is `<newContainer containerId="…" childName="…"/>`; the
response is `<newFolderId>`. A password-protected webshare needs the webshare
password (HTTP Basic as `anonymous`; see Webshare); otherwise `401`.

**With `?s={stream_id}` — write one stream of an object.** `{path}` must name an
object in the webshare.

**Who may write.** The webshare must have access `update` and visibility
`private` or `invited`; otherwise `403` ("This webshare is not set to update
sharing"). A `private` webshare needs no CloudBackend PaaS login; when it is
password-protected, send the webshare password (HTTP Basic as `anonymous`; HTTP
Digest is also accepted), otherwise `401` ("You need to provide a valid password
to access this webshare-resource"). An `invited`
webshare needs a logged-in identity that owns it or was invited to it
(otherwise `401`, or `403` "Webshare requires invitation").

**Body.** The raw new content of the stream, sent with
`Content-Type: application/octet-stream` (any other type, `multipart/form-data`
included, gives `415`) and a `Content-Length` header (`411` without it, `413`
above the drive's maximum file size). The stream is written in place: the object
keeps its id and its other streams, and a stream id the object does not have yet
is created. A write-locked or full drive gives `403`. The response is the
object's Atom entry with its updated stream lengths, and the new ETag of the
stream in the `ETag` header.

**Conditional write.** Every stored stream version has an ETag: the id of its
stored content in double quotes, e.g. `"200000577"`. It changes on every write,
also when the new content has the same length. It is returned in the `ETag`
header of a successful write, of a `GET` of the stream and of a lost conditional
write (`412`), and in the `etag` attribute of the stream list
(`GET /stream`).

- `If-Match: "<etag>"` writes only when that is the stream's current ETag.
  Exactly one entity tag; the weak form `W/"<etag>"` (nginx gzip weakens the ETag
  of a compressed `GET` response) counts as the same tag. `*` or a list of tags
  gives `400` ("If-Match must be one entity tag"). A stream that changed, or
  does not exist, gives `412`.
- `If-None-Match: *` writes only when the stream does not exist yet (create
  only); an existing stream gives `412`. Any other value gives `400`
  ("If-None-Match must be *").
- Both headers together give `400` ("Use either If-Match or If-None-Match").
  Without either, the write is unconditional.

A lost conditional write stores nothing and answers `412 Precondition Failed`
with the body `Stream modified` and the stream's current ETag in the `ETag`
header (left out when the stream does not exist), so the client can re-read or
retry without another `GET`.

`{path}` is a location within the webshare's container structure and is parsed by
the service, so it may span several segments — it is not a single path segment.

`/ws`, `/ws0` … `/ws9` are aliases of `/ws2`, and the user and webshare segments may
be separated by `/` or `;` (see Webshare).

### Request

`POST https://api.cloudbackend.com/v1/ws2/{user}/{webshare}/{path}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user` | path | yes | string | Owner of the webshare — identity id, or username or e-mail address in the request's tenant. Prefix a name with `:` to force a name lookup (needed when it is all digits). |
| `webshare` | path | yes | string | Webshare id, or webshare name. Prefix a name with `:` to force a name lookup. |
| `path` | path | yes | string | Location within the webshare's container structure, parsed by the service. May span several segments. With `s`, the object whose stream is written. |
| `s` | query | no | integer | Stream id to write (`1` is the main stream). When given, the body is the raw stream content instead of `<newContainer>`. |
| `If-Match` | header | no | string | Write only if the stream's current ETag is this one, e.g. `"200000577"`. Exactly one entity tag; the weak form `W/"200000577"` counts as the same tag. `*` or a list of tags is refused (`400`). |
| `If-None-Match` | header | no | string · one of `*` | Only `*` — write only if the stream does not exist yet. Any other value is refused (`400`). |

#### Body

`application/octet-stream` (required)

`application/xml` (required), root element `<newContainer>`

```xml
<newContainer containerId="{container_id}" childName="{child_name}" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Without `s`, the new container's id. With `s`, the Atom entry of the object with its updated stream lengths, and the new ETag of the stream in the `ETag` header. |
| `400` | Bad Request — without `s`, `No folder id given.` or `No ChildFolderName could be found.`; with `s`, "'s' must be a stream id from 1 to 32768", "If-Match must be one entity tag", "If-None-Match must be *" or "Use either If-Match or If-None-Match". |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource` |
| `403` | Forbidden — without `s`, `This webshare is not set to inbound sharing`, `Invited only` or `The given folder is not part of this webshare`; with `s`, "This webshare is not set to update sharing", "Webshare requires invitation", "Drive is write-locked." or "Drive is full: {used} is used of its {quota} storage quota." |
| `404` | Not Found — `User not found` or `Webshare not found`; with `s`, "Path not found in webshare", "Folder '…' not found", "Document '…' not found" or "Path is not a document". |
| `411` | Length Required — with `s`, "Missing Content-Length header." |
| `412` | Precondition Failed — "Stream modified". The `If-Match` tag is not the stream's current ETag (or the stream does not exist), or `If-None-Match` `*` found an existing stream. Nothing is written. |
| `413` | Request Entity Too Large — with `s`, the body exceeds the drive's maximum file size. |
| `415` | Unsupported Media Type — with `s`, the `Content-Type` is not `application/octet-stream`. |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml

*Container created (without s)*

```xml
<newFolderId>{container_id}</newFolderId>
```

*Stream written (with s)*

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>doc1.txt</atom:title>
  <atom:published>{datetime}</atom:published>
  <atom:updated>{datetime}</atom:updated>
  <atom:link rel="alternate" type="text/plain" href="{object_url}" length="16" stream_1_length="16" />
  <atom:id>{atom_id}</atom:id>
  <dc:folder>{container_id}</dc:folder>
  <dc:document>{object_id}</dc:document>
</atom:entry>
```

#### `411` · text/plain

```text
Missing Content-Length header.
```

#### `412` · text/plain

```text
Stream modified
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/ws2/{user}/{webshare}/{path}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "If-None-Match: {if-none-match}" \
  -H "Content-Type: application/octet-stream; charset=utf-8"
```

---

## GET /ws2/{user}/{webshare}/{path} <a id="getv1wspath"></a>

**Browse or download from a webshare**

Reads content of a user's webshare at `{path}`. No login is needed, except for
webshares with visibility `invited`, which need a logged-in identity that owns the
webshare, follows it or was invited (see Webshare).

- When `{path}` is a container, the response is an Atom feed listing it
  (`Content-Type: application/atom+xml`). Address a container with a trailing
  slash — `/ws2/{user}/{webshare}/` (empty `{path}`) lists the webshare root; without the
  slash the call answers `303 See Other` with the slash added in `Location`.
- When `{path}` is an object, its stream is returned as is (`?s=` picks a
  stream, `?dl` makes it a download). Objects cannot be read from a `createonly`
  webshare (`403`).

A password-protected webshare needs the webshare password: HTTP Basic
authentication with the username `anonymous` (HTTP Digest is also accepted);
otherwise `401`. Wrong passwords count as failed attempts (`429`).

`/ws`, `/ws0` … `/ws9` are aliases of `/ws2`, and the user and webshare segments may
be separated by `/` or `;` (see Webshare). `?meta=true` is not
allowed together with a path (`400`); use
`GET /ws2/{user}/{webshare}?meta=true`
for the webshare description. A blocked webshare gives `404`. No request body.

**Object responses.** The stream is sent with its stored content type (`text/*`
types get `; charset=UTF-8` added), `Last-Modified`, and `ETag: "<id>"` — the
ETag that conditional writes compare against (see `POST` with `?s=` on this
URL). For a gzip-compressed response nginx sends it weakened as `W/"<id>"`; both
forms are accepted back. Browser scripts can read `ETag` (CORS
`Access-Control-Expose-Headers`). A matching `If-None-Match` answers
`304 Not Modified`; an `If-Match` that does not match answers
`412 Precondition Failed`.

**Download headers.** With `?dl` and a file name (the `dl` value, or the stream
title when `dl` is empty), the `Content-Type` is `application/octet-stream`,
`Content-Disposition` is `attachment; filename="…"; filename*=UTF-8''…` (the
URL-encoded name), and `Content-Transfer-Encoding: binary` and
`Pragma: public` are added. Without a download file name, a stream whose type
is not `audio/*`, `image/*`, `video/*`, `application/pdf` or
`application/x-shockwave-flash` still gets `Content-Disposition: attachment`, so
a browser does not render it in the page. The request header
`Suppress-Header: content-disposition` leaves `Content-Disposition` out in both
cases (the other download headers stay), on every host.

To write a stream, rename or delete an object through this URL, see `POST` (with
`?s=`), `PUT` and `DELETE` on the same path; they need a webshare with access
`update`.

### Request

`GET https://api.cloudbackend.com/v1/ws2/{user}/{webshare}/{path}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user` | path | yes | string | Owner of the webshare — identity id, or username or e-mail address in the request's tenant. Prefix a name with `:` to force a name lookup (needed when it is all digits). |
| `webshare` | path | yes | string | Webshare id, or webshare name. Prefix a name with `:` to force a name lookup. |
| `path` | path | yes | string | Container or object inside the webshare, URL-encoded; may span several segments (`sub1/subfile1.txt`). Empty (just the trailing slash) for the webshare root. |
| `offset` | query | no | integer · default `0` | Container listing only — index of the first entry. |
| `count` | query | no | integer · default `100` | Container listing only — maximum number of entries (at most 1000). |
| `order` | query | no | string | Container listing only — sort order of the entries. |
| `desc` | query | no | string · one of `true`, `false` · default `false` | Container listing only — `true` sorts descending. |
| `deleted` | query | no | string · one of `true`, `false` · default `false` | Container listing only — `true` lists deleted entries. |
| `query` | query | no | string | Container listing only — filter text. |
| `type` | query | no | string | Container listing only — filter on entry type. |
| `datasrc` | query | no | string · one of `datamodel` | Container listing only — `datamodel` returns the listing in the data-model variant. |
| `s` | query | no | integer | Object only — stream id to return. Default the object's default stream. |
| `dl` | query | no | string | Object only — when present, the stream is sent as a download (`Content-Type: application/octet-stream`, `Content-Disposition: attachment`) with this file name; an empty `dl` uses the stream's title. `Suppress-Header` leaves the `Content-Disposition` header out. |
| `Suppress-Header` | header | no | string · one of `content-disposition` | Object only — `content-disposition` (any letter case) sends no `Content-Disposition` header: neither the `attachment` one that `?dl` adds nor the default `attachment` for types that are not audio, image, video or PDF. The other `?dl` headers stay. Honoured on every host. Other values are ignored. |
| `If-None-Match` | header | no | string | Object only — ETag(s) from an earlier response; the weak form `W/"…"` is accepted. When one matches the stream's current ETag (or the value is `*`), the answer is `304 Not Modified` without a body. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Container listing (Atom feed) or the object's content |
| `303` | See Other — a container was addressed without a trailing slash; `Location` holds the URL with the slash |
| `304` | Not Modified — `If-None-Match` matches the stream's current ETag (or is `*`). No body. |
| `400` | Bad Request — `Meta-request with path not allowed`, or `'count' must be less than 1000` |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource`, or an `invited` webshare without login |
| `403` | Forbidden — `Webshare requires invitation` (an `invited` webshare, and the caller is not its owner, a follower or invited), or `Forbidden` (an object requested from a `createonly` webshare) |
| `404` | Not Found — `User not found`, `Webshare not found`, "Path not found in webshare", "Folder '…' not found" or "Document '…' not found" |
| `412` | Precondition Failed — an `If-Match` header that does not match the stream's current ETag. |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/atom+xml · `<feed>`

```text
<atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
  <os:totalResults>0</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <atom:link rel="self" href="{self_url}" />
  <atom:author>
    <atom:name>{owner_full_name}</atom:name>
    <atom:uri>{author_uri}</atom:uri>
  </atom:author>
  <atom:id>{self_url}</atom:id>
  <atom:title>Photos</atom:title>
  <atom:updated>{datetime}</atom:updated>
  <atom:published>{datetime}</atom:published>
  <atom:summary />
  <dc:resourceFolder>{container_id}</dc:resourceFolder>
  <dc:webshare id="{webshare_id}" access="read" name="Photos" description="" />
</atom:feed>
```

#### `200` · text/plain

```text
Some sub1 file 1
```

#### `404` · text/plain

```text
Document 'invalid-file.txt' not found
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/ws2/{user}/{webshare}/{path}" \
  -H "Suppress-Header: {suppress-header}" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /ws2/{user}/{webshare}/{path} <a id="putv1wspath"></a>

**Rename an object through a webshare**

Renames the object at `{path}` and returns its Atom entry. The body is
`<renameDocument newName="…"/>`; `<renameObject newName="…"/>` is accepted too.
A missing or empty `newName` gives `400` ("Missing newName entry").

Needs the same access as a stream write (`POST` with `?s=` on this URL): access
`update`, visibility `private` or `invited`, the webshare password (HTTP Basic as
`anonymous`) for a password-protected webshare, and an invited identity for an
`invited` webshare. The rename is made on behalf of the webshare's owner (for a group webshare, the group's owner).

### Request

`PUT https://api.cloudbackend.com/v1/ws2/{user}/{webshare}/{path}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user` | path | yes | string | Owner of the webshare — identity id, or username or e-mail address in the request's tenant. Prefix a name with `:` to force a name lookup (needed when it is all digits). |
| `webshare` | path | yes | string | Webshare id, or webshare name. Prefix a name with `:` to force a name lookup. |
| `path` | path | yes | string | Object inside the webshare, URL-encoded; may span several segments (`sub1/doc1.txt`). |

#### Body

`application/xml` (required), root element `<renameDocument>`

```xml
<renameDocument newName="doc2 renamed.txt"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom entry of the renamed object |
| `400` | Bad Request — malformed XML, or `Missing newName entry` |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource` |
| `403` | Forbidden — "This webshare is not set to update sharing" or "Webshare requires invitation". |
| `404` | Not Found — "Path not found in webshare", "Folder '…' not found", "Document '…' not found", or "Path is not a document" (the path names a container). |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>doc2 renamed.txt</atom:title>
  <atom:published>{datetime}</atom:published>
  <atom:updated>{datetime}</atom:updated>
  <atom:link rel="alternate" type="text/plain" href="{object_url}" length="16" stream_1_length="16" />
  <atom:id>{atom_id}</atom:id>
  <dc:folder>{container_id}</dc:folder>
  <dc:document>{object_id}</dc:document>
</atom:entry>
```

#### `403` · text/plain

```text
This webshare is not set to update sharing
```

#### `404` · text/plain

```text
Document 'doc2.txt' not found
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/ws2/{user}/{webshare}/{path}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<renameDocument newName="doc2 renamed.txt"/>'
```

---

## DELETE /ws2/{user}/{webshare}/{path} <a id="deletev1wspath"></a>

**Delete an object through a webshare**

Deletes the object at `{path}`, the same way the owner deletes it, on behalf of
the webshare's owner (for a group webshare, the group's owner). Needs the same
access as a stream write (`POST` with `?s=` on this URL). No request body; the
answer is `204 No Content`. A later `GET` of the path gives `404`
("Document '…' not found").

### Request

`DELETE https://api.cloudbackend.com/v1/ws2/{user}/{webshare}/{path}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user` | path | yes | string | Owner of the webshare — identity id, or username or e-mail address in the request's tenant. Prefix a name with `:` to force a name lookup (needed when it is all digits). |
| `webshare` | path | yes | string | Webshare id, or webshare name. Prefix a name with `:` to force a name lookup. |
| `path` | path | yes | string | Object inside the webshare, URL-encoded; may span several segments (`sub1/doc1.txt`). |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Object deleted. No response body. |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource` |
| `403` | Forbidden — "This webshare is not set to update sharing" or "Webshare requires invitation". |
| `404` | Not Found — "Path not found in webshare", "Folder '…' not found", "Document '…' not found", or "Path is not a document" (the path names a container). |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `403` · text/plain

```text
This webshare is not set to update sharing
```

#### `404` · text/plain

```text
Document 'doc2.txt' not found
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/ws2/{user}/{webshare}/{path}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /wsauth/{user_id}/{webshare_id} <a id="postv1wsauth"></a>

**Check a webshare password**

Checks the password of a user webshare before its content is fetched, for example
to show a password prompt only when needed. No login is needed.

If the webshare has no password, the call succeeds right away. If it has one, the
request must carry an HTTP Digest `Authorization` header for the username
`anonymous` that proves the webshare password; HTTP Basic is not accepted here.
Without a Digest header the answer is `401`, with a wrong password `403`; both
carry the body `You need to provide a valid password to access this
webshare-resource`. Wrong passwords count as failed attempts (`429`, see
Webshare).

Visibility and invitations are not checked, and there is no form for group
webshares. No request body.

### Request

`POST https://api.cloudbackend.com/v1/wsauth/{user_id}/{webshare_id}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | string | Owner of the webshare — identity id, or username or e-mail address in the request's tenant. Prefix a name with `:` to force a name lookup. |
| `webshare_id` | path | yes | string | Webshare id, or webshare name. Prefix a name with `:` to force a name lookup. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | No password needed, or the password is correct |
| `401` | Unauthorized — the webshare has a password and no Digest credentials were sent |
| `403` | Forbidden — the Digest credentials do not match the webshare password |
| `404` | Not Found — `Webshare not found` (also for an unknown user) |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/wsauth/{user_id}/{webshare_id}"
```

---

## GET /wsd <a id="getv1wsd"></a>

**Get a domain webshare (parameter form)**

Lists the content of the group webshare registered for a domain (see
`POST /webshares/domain`) as an
Atom feed, or, with `path`, returns one object of it. This is the parameter form of
`GET /wsd/{domain}` and
`GET /wsd/{domain}/{path}`; both forms
behave the same. Note that this form takes a leading slash on `path`
(`?domain=example.org&path=/Some file`) and the path form does not.

No login is needed and no `Tenant` header: the call runs in the tenant that
registered the domain. The domain does not need to be verified. A password-protected
webshare needs the webshare password (HTTP Basic as `anonymous`; HTTP Digest is also
accepted), and an `invited` webshare a login (see Webshare).

Listings and objects work as on
`GET /wsg2/{group_id}/{webshare}/{path}`,
including `offset`, `count`, `s` and `dl`. Each `<atom:entry>` of a listing carries
an `<atom:link rel="enclosure">` with the `/wsd/…` URL of the entry.

### Request

`GET https://api.cloudbackend.com/v1/wsd`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `domain` | query | yes | string | Domain the webshare is registered for, e.g. `example.org`. |
| `path` | query | no | string | Path to a container or object inside the webshare, with a leading slash, e.g. `/Some file`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom feed of the webshare's content, or the object's content when `path` names an object |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource`, or an `invited` webshare without login |
| `403` | Forbidden — `Webshare requires invitation`, or `Forbidden` (an object requested from a `createonly` webshare) |
| `404` | Not Found — `Domain not specified` (no `domain` parameter), `Domain not found`, `Webshare not found`, or a path that does not exist (e.g. `Document '…' not found`) |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/atom+xml · `<feed>`

```text
<atom:feed xmlns:atom='http://www.w3.org/2005/Atom' xmlns:os='http://a9.com/-/spec/opensearch/1.1/' xmlns:dc='http://xcerion.com/directory.xsd' xmlns:ni='http://xcerion.com/noindex.xsd'>
  <os:totalResults>2</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <atom:link rel='self' href='https://api.cloudbackend.com/v1/wsd/?offset=0&amp;count=100'/>
  <atom:author>
    <atom:name>mytenant</atom:name>
    <atom:uri>{profile_url}/mytenant</atom:uri>
  </atom:author>
  <atom:id>https://api.cloudbackend.com/v1/wsd/</atom:id>
  <atom:title>sharetest2</atom:title>
  <atom:updated>2026-10-31T07:50:17Z</atom:updated>
  <atom:published>2026-10-31T07:50:17Z</atom:published>
  <atom:summary>Deploy:1234</atom:summary>
  <dc:resourceFolder>8589936429</dc:resourceFolder>
  <dc:webshare id='68' access='read' name='sharetest2' description='Deploy:1234'/>
  <atom:entry>
    <atom:title>site</atom:title>
    <atom:published>2026-10-31T07:50:17Z</atom:published>
    <atom:updated>2026-10-31T07:50:17Z</atom:updated>
    <atom:id>urn:x-i-o-s:container:8589936430</atom:id>
    <dc:container>8589936429</dc:container>
    <dc:childFolder>8589936430</dc:childFolder>
    <atom:link rel='alternate' type='text/html' href='{profile_url}/mytenant/wsg2/68/site/'/>
    <atom:link rel='enclosure' type='application/atom+xml' href='https://api.cloudbackend.com/v1/wsd/site/'/>
  </atom:entry>
  <atom:entry>
    <atom:title>message.xml</atom:title>
    <atom:published>2026-07-22T07:54:40Z</atom:published>
    <atom:updated>2026-10-31T07:46:16Z</atom:updated>
    <atom:link rel="alternate" type="text/html" href="{profile_url}/mytenant/wsg2/68/message.xml" length="547" stream_1_length="547"/>
    <atom:id>mid:10000080a@xios.xcerion.com</atom:id>
    <dc:container>8589936429</dc:container>
    <dc:object>4294969354</dc:object>
    <atom:link rel="enclosure" type="text/xml" href="https://api.cloudbackend.com/v1/wsd/message.xml"/>
  </atom:entry>
</atom:feed>
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/wsd?domain={domain}"
```

---

## POST /wsd <a id="postv1wsdparam"></a>

**Create container in domain webshare (parameter form)**

Parameter form of
`POST /wsd/{domain}`: the domain is passed as
`?domain=`. Both forms behave the same.

Creates a child container inside a container of the group webshare that is mapped
to the domain (see `/webshares/domain`), and returns the new container id. No
login is needed (an `invited` webshare needs one). The webshare must allow inbound content (access
`create`, `createonly` or `update`), and the parent container must be part of the
webshare. When the webshare is password-protected, prove the password with HTTP
Basic authentication as `anonymous` (HTTP Digest is also accepted); otherwise `401`.

The body is `<newContainer containerId="…" childName="…"/>` (the established form
`<newFolder folderId="…" childName="…"/>` is accepted too); the response uses the
established element name `<newFolderId>`.

### Request

`POST https://api.cloudbackend.com/v1/wsd`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `domain` | query | yes | string | Domain the webshare is published under, e.g. `example.com`. |

#### Body

`application/xml` (required), root element `<newContainer>`

```xml
<newContainer containerId="8589935565" childName="wsg sub container"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Id of the new container |
| `400` | Bad Request — malformed XML, `No folder id given.` or `No ChildFolderName could be found.` |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource` |
| `403` | Forbidden — `This webshare is not set to inbound sharing`, `Invited only` or `The given folder is not part of this webshare` |
| `404` | Not Found — `Domain not specified` (no `domain` parameter), `Domain not found` or `Webshare not found` |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<newFolderId>`

```xml
<newFolderId>8589935566</newFolderId>
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/wsd?domain={domain}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<newContainer containerId="8589935565" childName="wsg sub container"/>'
```

---

## GET /wsd/{domain} <a id="getv1wsddomain"></a>

**Get domain webshare content**

Lists the content of the group webshare registered for the domain (see
`POST /webshares/domain`) as an
Atom feed. A trailing slash is optional — `/wsd/{domain}` and `/wsd/{domain}/`
address the same resource. `GET /wsd?domain={domain}` is the equivalent parameter
form.

No login is needed and no `Tenant` header: the call runs in the tenant that
registered the domain. The domain does not need to be verified. A
password-protected webshare needs the webshare password (HTTP Basic as
`anonymous`; HTTP Digest is also accepted), and an `invited` webshare a login (see
Webshare). Listing parameters (`offset`, `count`, …) work as on
`GET /wsg2/{group_id}/{webshare}/{path}`.

Each `<atom:entry>` in the feed carries an `<atom:link rel="enclosure">` holding
the URL of the object it describes — see
`GET /wsd/{domain}/{path}`.

### Request

`GET https://api.cloudbackend.com/v1/wsd/{domain}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `domain` | path | yes | string | Domain name mapped to a group webshare. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom feed of the webshare root |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource`, or an `invited` webshare without login |
| `403` | Forbidden — `Webshare requires invitation` |
| `404` | Not Found — `Domain not found` or `Webshare not found` |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/atom+xml · `<feed>`

```text
<atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:os="http://a9.com/-/spec/opensearch/1.1/" xmlns:dc="http://xcerion.com/directory.xsd">
  <os:totalResults>2</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <!-- feed header and one atom:entry per container or object, as in GET /wsd -->
</atom:feed>
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/wsd/{domain}"
```

---

## POST /wsd/{domain} <a id="postv1wsd"></a>

**Create container in domain webshare**

Creates a child container inside a container of the group webshare that is mapped
to `{domain}` (see `/webshares/domain`), and returns the new container id. No
login is needed (an `invited` webshare needs one).

The webshare must allow inbound content (access `create`, `createonly` or
`update`), and the parent container must be part of the webshare. When the
webshare is password-protected, prove the password with HTTP Basic
authentication as `anonymous` (HTTP Digest is also accepted); otherwise `401`.

The body is `<newContainer containerId="…" childName="…"/>` (the established
form `<newFolder folderId="…" childName="…"/>` is accepted too). Because this URL
contains no `container` word, the response uses the established element name
`<newFolderId>`.

### Request

`POST https://api.cloudbackend.com/v1/wsd/{domain}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `domain` | path | yes | string | Domain name mapped to a group webshare. |

#### Body

`application/xml` (required), root element `<newContainer>`

```xml
<newContainer containerId="8589935565" childName="wsg sub container"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Id of the new container |
| `400` | Bad Request — malformed XML, `No folder id given.` or `No ChildFolderName could be found.` |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource` |
| `403` | Forbidden — `This webshare is not set to inbound sharing`, `Invited only` or `The given folder is not part of this webshare` |
| `404` | Not Found — `Domain not found`, or webshare not found |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<newFolderId>`

```xml
<newFolderId>8589935566</newFolderId>
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/wsd/{domain}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<newContainer containerId="8589935565" childName="wsg sub container"/>'
```

---

## GET /wsg2/{group_id} <a id="getv1wsg"></a>

**List a group's public webshares**

Lists the `public` webshares owned by a group as an Atom feed, in the same form as
`GET /ws2/{user}`; webshares with another
visibility are not listed. No login is needed. The `enclosure` link of each entry
leads to the webshare's content,
`GET /wsg2/{group_id}/{webshare}/`.

`/wsg`, `/wsg0` … `/wsg9` are aliases of `/wsg2` (see Webshare).
No request body.

### Request

`GET https://api.cloudbackend.com/v1/wsg2/{group_id}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group whose public webshares are listed. |
| `offset` | query | no | integer · default `0` | Index of the first entry to return (number of entries to skip). |
| `count` | query | no | integer · default `100` | Maximum number of entries to return. Values above 1000 give `400`. |
| `datasrc` | query | no | string · one of `datamodel` | `datamodel` returns the webshare list in the data-model format (`db:` elements) instead of an Atom feed. The `Content-Type` header still says `application/atom+xml`. Lowercase only. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom feed of the group's public webshares |
| `400` | Bad Request — `'count' must be less than 1000` |
| `404` | Not Found — `Group not found` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/atom+xml · `<feed>`

```text
<atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:os="http://a9.com/-/spec/opensearch/1.1/" xmlns:dc="http://xcerion.com/directory.xsd">
  <os:totalResults>1</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <atom:link rel="self" href="?offset=0&amp;count=100"/>
  <atom:author>
    <atom:name/>
    <atom:uri/>
  </atom:author>
  <atom:id/>
  <atom:title>WebShares: </atom:title>
  <atom:updated>2026-06-29T13:24:26Z</atom:updated>
  <atom:entry>
    <atom:title>group ws 1</atom:title>
    <atom:published>2026-06-29T13:24:26Z</atom:published>
    <atom:updated>2026-06-29T13:24:26Z</atom:updated>
    <atom:id>urn:x-i-o-s:webshare:10</atom:id>
    <atom:link rel="alternate" type="text/html" href="group%20ws%201/"/>
    <atom:link rel="enclosure" type="application/atom+xml" href=":group%20ws%201/"/>
  </atom:entry>
</atom:feed>
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/wsg2/{group_id}"
```

---

## GET /wsg2/{group_id}/{webshare} <a id="getv1wsgwebshare"></a>

**Get group webshare information**

Returns the description of one group webshare. `?meta=true` is required here;
without it the call fails with `400 Request missing path or meta-parameter` (to
list the content, add a trailing slash:
`GET /wsg2/{group_id}/{webshare}/`).

No login and no webshare password are needed, except for webshares with
visibility `invited`, which need a logged-in identity that was invited (see
Webshare). For an invited webshare, `?visibility=true` (with
`meta=true`) works without login and returns a shorter description with
`<require login='true' invitation='true'/>`. A password-protected webshare is
marked with `<category … term='protected'/>`.

`/wsg`, `/wsg0` … `/wsg9` are aliases of `/wsg2`, and the two segments may be
separated by `/` or `;`. No request body.

### Request

`GET https://api.cloudbackend.com/v1/wsg2/{group_id}/{webshare}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group owning the webshare. |
| `webshare` | path | yes | string | Webshare id, or webshare name. Prefix a name with `:` to force a name lookup. |
| `meta` | query | yes | string · one of `true` | Must be `true`. |
| `visibility` | query | no | string · one of `true`, `false` · default `false` | `true` returns the short public description of an `invited` webshare without login. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Webshare description |
| `400` | Bad Request — `Request missing path or meta-parameter` |
| `401` | Unauthorized — an `invited` webshare without login |
| `403` | Forbidden — `Webshare requires invitation` (an `invited` webshare, and the caller is not invited) |
| `404` | Not Found — `Group not found` or `Webshare not found` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<webShare>`

```xml
<webShare><title>Photos</title><published>2026-09-23T10:00:00Z</published><updated>2026-09-23T10:00:00Z</updated><id>urn:x-i-o-s:webshare:{webshare_id}</id><type>gallery</type><link rel='alternate' type='text/html' href='{group_uri}/gwebshare/Photos/'/><groupName>Marketing</groupName><groupId>{group_id}</groupId><nrFollowers>2</nrFollowers><access>read</access><description>Product photos</description></webShare>
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/wsg2/{group_id}/{webshare}?meta={meta}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /wsg2/{group_id}/{webshare} <a id="postv1wsgwebshare"></a>

**Create a container in a group webshare**

Creates a container inside a group webshare and returns its id. The body is a
`<newContainer>` with `containerId` (the parent container, inside the webshare) and
`childName` (name of the new container); the established spelling
`<newFolder folderId childName>` is accepted too.

The webshare's access must be `create`, `createonly` or `update`. The new
container is created on behalf of the group's owner. No login is needed; a
password-protected webshare needs the webshare password (see
Webshare). An `invited` group webshare accepts new containers only
from logged-in identities with full rights on the group's webshares
(`403 Invited only` otherwise).

`/wsg`, `/wsg0` … `/wsg9` are aliases of `/wsg2`, and the two segments may be
separated by `/` or `;`.

### Request

`POST https://api.cloudbackend.com/v1/wsg2/{group_id}/{webshare}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group owning the webshare. |
| `webshare` | path | yes | string | Webshare id, or webshare name. Prefix a name with `:` to force a name lookup. |

#### Body

`application/xml` (required), root element `<newContainer>`

```xml
<newContainer containerId="{container_id}" childName="Uploads" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Id of the new container |
| `400` | Bad Request — `No folder id given.` or `No ChildFolderName could be found.` |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource`, or an `invited` webshare without login |
| `403` | Forbidden — `This webshare is not set to inbound sharing` (access `read`), `Invited only` or `The given folder is not part of this webshare` |
| `404` | Not Found — `Group not found` or `Webshare not found` |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<newFolderId>`

```xml
<newFolderId>{container_id}</newFolderId>
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/wsg2/{group_id}/{webshare}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<newContainer containerId="{container_id}" childName="Uploads" />'
```

---

## POST /wsg2/{group_id}/{webshare}/{path} <a id="postv1wsg"></a>

**Create group webshare container, or write an object stream**

Two requests share this URL; the `s` query parameter selects the second.

**Without `s` — create a container.** Creates a child container inside the
webshare. The body is `<newContainer containerId="…" childName="…"/>`; the
response is `<newFolderId>`. A password-protected webshare needs the webshare
password (HTTP Basic as `anonymous`; see Webshare); otherwise `401`.

**With `?s={stream_id}` — write one stream of an object.** `{path}` must name an
object in the webshare.

**Who may write.** The webshare must have access `update` and visibility
`private` or `invited`; otherwise `403` ("This webshare is not set to update
sharing"). A `private` webshare needs no CloudBackend PaaS login; when it is
password-protected, send the webshare password (HTTP Basic as `anonymous`; HTTP
Digest is also accepted), otherwise `401` ("You need to provide a valid password
to access this webshare-resource"). An `invited`
webshare needs a logged-in identity that owns it or was invited to it
(otherwise `401`, or `403` "Webshare requires invitation").

**Body.** The raw new content of the stream, sent with
`Content-Type: application/octet-stream` (any other type, `multipart/form-data`
included, gives `415`) and a `Content-Length` header (`411` without it, `413`
above the drive's maximum file size). The stream is written in place: the object
keeps its id and its other streams, and a stream id the object does not have yet
is created. A write-locked or full drive gives `403`. The response is the
object's Atom entry with its updated stream lengths, and the new ETag of the
stream in the `ETag` header.

**Conditional write.** Every stored stream version has an ETag: the id of its
stored content in double quotes, e.g. `"200000577"`. It changes on every write,
also when the new content has the same length. It is returned in the `ETag`
header of a successful write, of a `GET` of the stream and of a lost conditional
write (`412`), and in the `etag` attribute of the stream list
(`GET /stream`).

- `If-Match: "<etag>"` writes only when that is the stream's current ETag.
  Exactly one entity tag; the weak form `W/"<etag>"` (nginx gzip weakens the ETag
  of a compressed `GET` response) counts as the same tag. `*` or a list of tags
  gives `400` ("If-Match must be one entity tag"). A stream that changed, or
  does not exist, gives `412`.
- `If-None-Match: *` writes only when the stream does not exist yet (create
  only); an existing stream gives `412`. Any other value gives `400`
  ("If-None-Match must be *").
- Both headers together give `400` ("Use either If-Match or If-None-Match").
  Without either, the write is unconditional.

A lost conditional write stores nothing and answers `412 Precondition Failed`
with the body `Stream modified` and the stream's current ETag in the `ETag`
header (left out when the stream does not exist), so the client can re-read or
retry without another `GET`.

`{path}` is a location within the webshare's container structure and is parsed by
the service, so it may span several segments — it is not a single path segment.

`/wsg`, `/wsg0` … `/wsg9` are aliases of `/wsg2`, and the group and webshare
segments may be separated by `/` or `;` (see Webshare). Writes are
made on behalf of the group's owner.

### Request

`POST https://api.cloudbackend.com/v1/wsg2/{group_id}/{webshare}/{path}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group owning the webshare. |
| `webshare` | path | yes | string | Webshare id, or webshare name. Prefix a name with `:` to force a name lookup. |
| `path` | path | yes | string | Location within the webshare's container structure, parsed by the service. May span several segments. With `s`, the object whose stream is written. |
| `s` | query | no | integer | Stream id to write (`1` is the main stream). When given, the body is the raw stream content instead of `<newContainer>`. |
| `If-Match` | header | no | string | Write only if the stream's current ETag is this one, e.g. `"200000577"`. Exactly one entity tag; the weak form `W/"200000577"` counts as the same tag. `*` or a list of tags is refused (`400`). |
| `If-None-Match` | header | no | string · one of `*` | Only `*` — write only if the stream does not exist yet. Any other value is refused (`400`). |

#### Body

`application/octet-stream` (required)

`application/xml` (required), root element `<newContainer>`

```xml
<newContainer containerId="{container_id}" childName="{child_name}" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Without `s`, the new container's id. With `s`, the Atom entry of the object with its updated stream lengths, and the new ETag of the stream in the `ETag` header. |
| `400` | Bad Request — without `s`, `No folder id given.` or `No ChildFolderName could be found.`; with `s`, "'s' must be a stream id from 1 to 32768", "If-Match must be one entity tag", "If-None-Match must be *" or "Use either If-Match or If-None-Match". |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource` |
| `403` | Forbidden — without `s`, `This webshare is not set to inbound sharing`, `Invited only` or `The given folder is not part of this webshare`; with `s`, "This webshare is not set to update sharing", "Webshare requires invitation", "Drive is write-locked." or "Drive is full: {used} is used of its {quota} storage quota." |
| `404` | Not Found — `Group not found` or `Webshare not found`; with `s`, "Path not found in webshare", "Folder '…' not found", "Document '…' not found" or "Path is not a document". |
| `411` | Length Required — with `s`, "Missing Content-Length header." |
| `412` | Precondition Failed — "Stream modified". The `If-Match` tag is not the stream's current ETag (or the stream does not exist), or `If-None-Match` `*` found an existing stream. Nothing is written. |
| `413` | Request Entity Too Large — with `s`, the body exceeds the drive's maximum file size. |
| `415` | Unsupported Media Type — with `s`, the `Content-Type` is not `application/octet-stream`. |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml

*Container created (without s)*

```xml
<newFolderId>{container_id}</newFolderId>
```

*Stream written (with s)*

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>gws3doc.txt</atom:title>
  <atom:published>{datetime}</atom:published>
  <atom:updated>{datetime}</atom:updated>
  <atom:link rel="alternate" type="text/plain" href="{object_url}" length="16" stream_1_length="16" />
  <atom:id>{atom_id}</atom:id>
  <dc:folder>{container_id}</dc:folder>
  <dc:document>{object_id}</dc:document>
</atom:entry>
```

#### `411` · text/plain

```text
Missing Content-Length header.
```

#### `412` · text/plain

```text
Stream modified
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/wsg2/{group_id}/{webshare}/{path}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "If-None-Match: {if-none-match}" \
  -H "Content-Type: application/octet-stream; charset=utf-8"
```

---

## GET /wsg2/{group_id}/{webshare}/{path} <a id="getv1wsgpath"></a>

**Browse or download from a group webshare**

Reads content of a group webshare at `{path}`. No login is needed, except for
webshares with visibility `invited`, which need a logged-in identity that was
invited (see Webshare).

- When `{path}` is a container, the response is an Atom feed listing it
  (`Content-Type: application/atom+xml`). Address a container with a trailing
  slash — `/wsg2/{group_id}/{webshare}/` (empty `{path}`) lists the webshare root; without the
  slash the call answers `303 See Other` with the slash added in `Location`.
- When `{path}` is an object, its stream is returned as is (`?s=` picks a
  stream, `?dl` makes it a download). Objects cannot be read from a `createonly`
  webshare (`403`).

A password-protected webshare needs the webshare password: HTTP Basic
authentication with the username `anonymous` (HTTP Digest is also accepted);
otherwise `401`. Wrong passwords count as failed attempts (`429`).

`/wsg`, `/wsg0` … `/wsg9` are aliases of `/wsg2`, and the group and webshare
segments may be separated by `/` or `;` (see Webshare).
`?meta=true` is not allowed together with a path (`400`); use
`GET /wsg2/{group_id}/{webshare}`
for the webshare description. A blocked webshare gives `404`. No request body.

**Object responses.** The stream is sent with its stored content type (`text/*`
types get `; charset=UTF-8` added), `Last-Modified`, and `ETag: "<id>"` — the
ETag that conditional writes compare against (see `POST` with `?s=` on this
URL). For a gzip-compressed response nginx sends it weakened as `W/"<id>"`; both
forms are accepted back. Browser scripts can read `ETag` (CORS
`Access-Control-Expose-Headers`). A matching `If-None-Match` answers
`304 Not Modified`; an `If-Match` that does not match answers
`412 Precondition Failed`.

**Download headers.** With `?dl` and a file name (the `dl` value, or the stream
title when `dl` is empty), the `Content-Type` is `application/octet-stream`,
`Content-Disposition` is `attachment; filename="…"; filename*=UTF-8''…` (the
URL-encoded name), and `Content-Transfer-Encoding: binary` and
`Pragma: public` are added. Without a download file name, a stream whose type
is not `audio/*`, `image/*`, `video/*`, `application/pdf` or
`application/x-shockwave-flash` still gets `Content-Disposition: attachment`, so
a browser does not render it in the page. The request header
`Suppress-Header: content-disposition` leaves `Content-Disposition` out in both
cases (the other download headers stay), on every host.

To write a stream, rename or delete an object through this URL, see `POST` (with
`?s=`), `PUT` and `DELETE` on the same path; they need a webshare with access
`update`.

### Request

`GET https://api.cloudbackend.com/v1/wsg2/{group_id}/{webshare}/{path}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group owning the webshare. |
| `webshare` | path | yes | string | Webshare id, or webshare name. Prefix a name with `:` to force a name lookup. |
| `path` | path | yes | string | Container or object inside the webshare, URL-encoded; may span several segments (`sub1/subfile1.txt`). Empty (just the trailing slash) for the webshare root. |
| `offset` | query | no | integer · default `0` | Container listing only — index of the first entry. |
| `count` | query | no | integer · default `100` | Container listing only — maximum number of entries (at most 1000). |
| `order` | query | no | string | Container listing only — sort order of the entries. |
| `desc` | query | no | string · one of `true`, `false` · default `false` | Container listing only — `true` sorts descending. |
| `deleted` | query | no | string · one of `true`, `false` · default `false` | Container listing only — `true` lists deleted entries. |
| `query` | query | no | string | Container listing only — filter text. |
| `type` | query | no | string | Container listing only — filter on entry type. |
| `datasrc` | query | no | string · one of `datamodel` | Container listing only — `datamodel` returns the listing in the data-model variant. |
| `s` | query | no | integer | Object only — stream id to return. Default the object's default stream. |
| `dl` | query | no | string | Object only — when present, the stream is sent as a download (`Content-Type: application/octet-stream`, `Content-Disposition: attachment`) with this file name; an empty `dl` uses the stream's title. `Suppress-Header` leaves the `Content-Disposition` header out. |
| `Suppress-Header` | header | no | string · one of `content-disposition` | Object only — `content-disposition` (any letter case) sends no `Content-Disposition` header: neither the `attachment` one that `?dl` adds nor the default `attachment` for types that are not audio, image, video or PDF. The other `?dl` headers stay. Honoured on every host. Other values are ignored. |
| `If-None-Match` | header | no | string | Object only — ETag(s) from an earlier response; the weak form `W/"…"` is accepted. When one matches the stream's current ETag (or the value is `*`), the answer is `304 Not Modified` without a body. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Container listing (Atom feed) or the object's content |
| `303` | See Other — a container was addressed without a trailing slash; `Location` holds the URL with the slash |
| `304` | Not Modified — `If-None-Match` matches the stream's current ETag (or is `*`). No body. |
| `400` | Bad Request — `Meta-request with path not allowed`, or `'count' must be less than 1000` |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource`, or an `invited` webshare without login |
| `403` | Forbidden — `Webshare requires invitation` (an `invited` webshare, and the caller is not its owner, a follower or invited), or `Forbidden` (an object requested from a `createonly` webshare) |
| `404` | Not Found — `Group not found`, `Webshare not found`, "Path not found in webshare", "Folder '…' not found" or "Document '…' not found" |
| `412` | Precondition Failed — an `If-Match` header that does not match the stream's current ETag. |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/atom+xml · `<feed>`

```text
<atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
  <os:totalResults>0</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <atom:link rel="self" href="{self_url}" />
  <atom:author>
    <atom:name>{group_name}</atom:name>
    <atom:uri>{author_uri}</atom:uri>
  </atom:author>
  <atom:id>{self_url}</atom:id>
  <atom:title>Photos</atom:title>
  <atom:updated>{datetime}</atom:updated>
  <atom:published>{datetime}</atom:published>
  <atom:summary />
  <dc:resourceFolder>{container_id}</dc:resourceFolder>
  <dc:webshare id="{webshare_id}" access="read" name="Photos" description="" />
</atom:feed>
```

#### `200` · text/plain

```text
Some wsg1 file 1
```

#### `404` · text/plain

```text
Document 'invalid-file.txt' not found
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/wsg2/{group_id}/{webshare}/{path}" \
  -H "Suppress-Header: {suppress-header}" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /wsg2/{group_id}/{webshare}/{path} <a id="putv1wsgpath"></a>

**Rename an object through a group webshare**

Renames the object at `{path}` and returns its Atom entry. The body is
`<renameDocument newName="…"/>`; `<renameObject newName="…"/>` is accepted too.
A missing or empty `newName` gives `400` ("Missing newName entry").

Needs the same access as a stream write (`POST` with `?s=` on this URL): access
`update`, visibility `private` or `invited`, the webshare password (HTTP Basic as
`anonymous`) for a password-protected webshare, and an invited identity for an
`invited` webshare. The rename is made on behalf of the webshare's owner (for a group webshare, the group's owner).

### Request

`PUT https://api.cloudbackend.com/v1/wsg2/{group_id}/{webshare}/{path}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group owning the webshare. |
| `webshare` | path | yes | string | Webshare id, or webshare name. Prefix a name with `:` to force a name lookup. |
| `path` | path | yes | string | Object inside the webshare, URL-encoded; may span several segments (`sub1/doc1.txt`). |

#### Body

`application/xml` (required), root element `<renameDocument>`

```xml
<renameDocument newName="gws3doc renamed.txt"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom entry of the renamed object |
| `400` | Bad Request — malformed XML, or `Missing newName entry` |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource` |
| `403` | Forbidden — "This webshare is not set to update sharing" or "Webshare requires invitation". |
| `404` | Not Found — "Path not found in webshare", "Folder '…' not found", "Document '…' not found", or "Path is not a document" (the path names a container). |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>gws3doc renamed.txt</atom:title>
  <atom:published>{datetime}</atom:published>
  <atom:updated>{datetime}</atom:updated>
  <atom:link rel="alternate" type="text/plain" href="{object_url}" length="16" stream_1_length="16" />
  <atom:id>{atom_id}</atom:id>
  <dc:folder>{container_id}</dc:folder>
  <dc:document>{object_id}</dc:document>
</atom:entry>
```

#### `403` · text/plain

```text
This webshare is not set to update sharing
```

#### `404` · text/plain

```text
Document 'doc2.txt' not found
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/wsg2/{group_id}/{webshare}/{path}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<renameDocument newName="gws3doc renamed.txt"/>'
```

---

## DELETE /wsg2/{group_id}/{webshare}/{path} <a id="deletev1wsgpath"></a>

**Delete an object through a group webshare**

Deletes the object at `{path}`, the same way the owner deletes it, on behalf of
the webshare's owner (for a group webshare, the group's owner). Needs the same
access as a stream write (`POST` with `?s=` on this URL). No request body; the
answer is `204 No Content`. A later `GET` of the path gives `404`
("Document '…' not found").

### Request

`DELETE https://api.cloudbackend.com/v1/wsg2/{group_id}/{webshare}/{path}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group owning the webshare. |
| `webshare` | path | yes | string | Webshare id, or webshare name. Prefix a name with `:` to force a name lookup. |
| `path` | path | yes | string | Object inside the webshare, URL-encoded; may span several segments (`sub1/doc1.txt`). |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Object deleted. No response body. |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource` |
| `403` | Forbidden — "This webshare is not set to update sharing" or "Webshare requires invitation". |
| `404` | Not Found — "Path not found in webshare", "Folder '…' not found", "Document '…' not found", or "Path is not a document" (the path names a container). |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `403` · text/plain

```text
This webshare is not set to update sharing
```

#### `404` · text/plain

```text
Document 'doc2.txt' not found
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/wsg2/{group_id}/{webshare}/{path}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /ws2/{user} <a id="getv1ws2user"></a>

**List a user's public webshares**

Lists the `public` webshares of an identity as an Atom feed; webshares with another
visibility are not listed. No login is needed. Each `<atom:entry>` has the webshare
name as `<atom:title>`, the webshare id in `<atom:id>`, a `category` element with
`term='protected'` when the webshare has a password, and an `enclosure` link
(`:{name}/`, relative to this feed) to the webshare's content, which is
`GET /ws2/{user}/{webshare}/`. Entries are
sorted by last update, newest first.

For most owners the feed's `atom:author`, `atom:id` and `self` link are empty or
relative, as in the example. They are filled only for identities of the legacy
CloudMe service addressed by username, which also get `301 Moved Permanently` to
the URL with a trailing slash when it is missing.

The owner can list all of its webshares, whatever their visibility, with
`GET /users/{user_id}/webshares`.

### Request

`GET https://api.cloudbackend.com/v1/ws2/{user}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user` | path | yes | string | Owner of the webshares — identity id, or username or e-mail address in the request's tenant. Prefix a name with `:` to force a name lookup (needed when it is all digits). |
| `offset` | query | no | integer · default `0` | Index of the first entry to return (number of entries to skip). |
| `count` | query | no | integer · default `100` | Maximum number of entries to return. Values above 1000 give `400`. |
| `datasrc` | query | no | string · one of `datamodel` | `datamodel` returns the webshare list in the data-model format (`db:` elements) instead of an Atom feed. The `Content-Type` header still says `application/atom+xml`. Lowercase only. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom feed of the user's public webshares |
| `400` | Bad Request — `'count' must be less than 1000` |
| `404` | Not Found — `User not found` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/atom+xml · `<feed>`

```text
<atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:os="http://a9.com/-/spec/opensearch/1.1/" xmlns:dc="http://xcerion.com/directory.xsd">
  <os:totalResults>1</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <atom:link rel="self" href="?offset=0&amp;count=100"/>
  <atom:author>
    <atom:name/>
    <atom:uri/>
  </atom:author>
  <atom:id/>
  <atom:title>WebShares: </atom:title>
  <atom:updated>2026-06-29T13:24:26Z</atom:updated>
  <atom:entry>
    <atom:title>webshare name 1</atom:title>
    <atom:published>2026-06-29T13:24:26Z</atom:published>
    <atom:updated>2026-06-29T13:24:26Z</atom:updated>
    <atom:id>urn:x-i-o-s:webshare:5</atom:id>
    <atom:link rel="alternate" type="text/html" href="webshare%20name%201/"/>
    <atom:link rel="enclosure" type="application/atom+xml" href=":webshare%20name%201/"/>
  </atom:entry>
</atom:feed>
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/ws2/{user}"
```

---

## GET /wsd/{domain}/{path} <a id="getv1wsddomainpath"></a>

**Get an object from a domain webshare**

Fetches a single object from a domain-based webshare and returns its content.

No CloudBackend PaaS login is needed. When the webshare mapped to the domain is
password-protected, send its password with HTTP Basic authentication as
`anonymous` (HTTP Digest is also accepted); otherwise `401` ("You need to provide a
valid password to access this webshare-resource").

`GET /wsd?domain={domain}&path=/{path}` is the equivalent parameter form. Note the
difference in how the path is written: the parameter form takes a leading slash
(`path=/Some file`), the path form does not (`/wsd/example.org/Some%20file`).

`GET /wsd/{domain}` lists what is in the
webshare. Each `<atom:entry>` in that listing carries an
`<atom:link rel="enclosure">` holding the full URL for this operation, so a client
normally follows those links rather than building the path itself.

The response is the object's own content, so its shape and content type vary by
object — the examples below are two real cases, not a fixed schema.

**Object responses.** The stream is sent with its stored content type (`text/*`
types get `; charset=UTF-8` added), `Last-Modified`, and `ETag: "<id>"` — the
ETag that conditional writes compare against (see `POST` with `?s=` on this
URL). For a gzip-compressed response nginx sends it weakened as `W/"<id>"`; both
forms are accepted back. Browser scripts can read `ETag` (CORS
`Access-Control-Expose-Headers`). A matching `If-None-Match` answers
`304 Not Modified`; an `If-Match` that does not match answers
`412 Precondition Failed`.

**Download headers.** With `?dl` and a file name (the `dl` value, or the stream
title when `dl` is empty), the `Content-Type` is `application/octet-stream`,
`Content-Disposition` is `attachment; filename="…"; filename*=UTF-8''…` (the
URL-encoded name), and `Content-Transfer-Encoding: binary` and
`Pragma: public` are added. Without a download file name, a stream whose type
is not `audio/*`, `image/*`, `video/*`, `application/pdf` or
`application/x-shockwave-flash` still gets `Content-Disposition: attachment`, so
a browser does not render it in the page. The request header
`Suppress-Header: content-disposition` leaves `Content-Disposition` out in both
cases (the other download headers stay), on every host.

To write a stream, rename or delete an object through this URL, see `POST` (with
`?s=`), `PUT` and `DELETE` on the same path; they need a webshare with access
`update`.

### Request

`GET https://api.cloudbackend.com/v1/wsd/{domain}/{path}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `domain` | path | yes | string | Domain the webshare is published under, e.g. `example.org`. |
| `path` | path | yes | string | Object name within the webshare, URL-encoded — `Some file` is written `Some%20file`. May span several segments for an object nested below the webshare root. |
| `s` | query | no | integer | Stream id to return. Default the object's main stream (`1`). |
| `dl` | query | no | string | When present, the stream is sent as a download (`Content-Type: application/octet-stream`, `Content-Disposition: attachment`) with this file name; an empty `dl` uses the stream's title. `Suppress-Header` leaves the `Content-Disposition` header out. |
| `Suppress-Header` | header | no | string · one of `content-disposition` | `content-disposition` (any letter case) sends no `Content-Disposition` header: neither the `attachment` one that `?dl` adds nor the default `attachment` for types that are not audio, image, video or PDF. The other `?dl` headers stay. Honoured on every host. Other values are ignored. |
| `If-None-Match` | header | no | string | ETag(s) from an earlier response; the weak form `W/"…"` is accepted. When one matches the stream's current ETag (or the value is `*`), the answer is `304 Not Modified` without a body. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The object's content |
| `304` | Not Modified — `If-None-Match` matches the stream's current ETag (or is `*`). No body. |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource` |
| `404` | Not Found — `Domain not found`, `Webshare not found`, "Path not found in webshare", "Folder '…' not found" or "Document '…' not found" |
| `412` | Precondition Failed — an `If-Match` header that does not match the stream's current ETag. |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml

*A stored message object*

```xml
<m:Message xmlns:m="urn:x-i-o-s:xmime">
  <m:Content-Type>multipart/alternative</m:Content-Type>
  <m:Body>
    <m:Message>
      <m:Content-Type>text/plain</m:Content-Type>
      <m:Body>more testing</m:Body>
    </m:Message>
    <m:Message>
      <m:Content-Type>text/x-html+xml</m:Content-Type>
      <m:Body>
        <html><body><P>more testing</P></body></html>
      </m:Body>
    </m:Message>
  </m:Body>
  <m:Subject>test more</m:Subject>
  <m:X-Priority>3</m:X-Priority>
  <m:From>qwer qwer &lt;c@b.com&gt;</m:From>
  <m:Reply-To>qwer qwer &lt;c@b.com&gt;</m:Reply-To>
  <m:To>jay zimmermann &lt;a@b.com&gt;</m:To>
</m:Message>
```

*An arbitrary XML object*

```xml
<root-el>
  <something>New file</something>
  <more>here</more>
  <eof/>
</root-el>
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/wsd/{domain}/{path}" \
  -H "Suppress-Header: {suppress-header}" \
  -H "If-None-Match: {if-none-match}"
```

---

## POST /wsd/{domain}/{path} <a id="postv1wsddomainpath"></a>

**Write an object stream through a domain webshare**

Writes one stream of the object at `{path}`, through the webshare URL.

**Who may write.** The webshare must have access `update` and visibility
`private` or `invited`; otherwise `403` ("This webshare is not set to update
sharing"). A `private` webshare needs no CloudBackend PaaS login; when it is
password-protected, send the webshare password (HTTP Basic as `anonymous`; HTTP
Digest is also accepted), otherwise `401` ("You need to provide a valid password
to access this webshare-resource"). An `invited`
webshare needs a logged-in identity that owns it or was invited to it
(otherwise `401`, or `403` "Webshare requires invitation").

**Body.** The raw new content of the stream, sent with
`Content-Type: application/octet-stream` (any other type, `multipart/form-data`
included, gives `415`) and a `Content-Length` header (`411` without it, `413`
above the drive's maximum file size). The stream is written in place: the object
keeps its id and its other streams, and a stream id the object does not have yet
is created. A write-locked or full drive gives `403`. The response is the
object's Atom entry with its updated stream lengths, and the new ETag of the
stream in the `ETag` header.

**Conditional write.** Every stored stream version has an ETag: the id of its
stored content in double quotes, e.g. `"200000577"`. It changes on every write,
also when the new content has the same length. It is returned in the `ETag`
header of a successful write, of a `GET` of the stream and of a lost conditional
write (`412`), and in the `etag` attribute of the stream list
(`GET /stream`).

- `If-Match: "<etag>"` writes only when that is the stream's current ETag.
  Exactly one entity tag; the weak form `W/"<etag>"` (nginx gzip weakens the ETag
  of a compressed `GET` response) counts as the same tag. `*` or a list of tags
  gives `400` ("If-Match must be one entity tag"). A stream that changed, or
  does not exist, gives `412`.
- `If-None-Match: *` writes only when the stream does not exist yet (create
  only); an existing stream gives `412`. Any other value gives `400`
  ("If-None-Match must be *").
- Both headers together give `400` ("Use either If-Match or If-None-Match").
  Without either, the write is unconditional.

A lost conditional write stores nothing and answers `412 Precondition Failed`
with the body `Stream modified` and the stream's current ETag in the `ETag`
header (left out when the stream does not exist), so the client can re-read or
retry without another `GET`.

The parameter forms `/wsd/{domain}?path=/{path}` and
`/wsd?domain={domain}&path=/{path}` reach the same handler, so this method works
there too.

### Request

`POST https://api.cloudbackend.com/v1/wsd/{domain}/{path}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `domain` | path | yes | string | Domain the webshare is published under, e.g. `example.org`. |
| `path` | path | yes | string | Object inside the webshare, URL-encoded; may span several segments (`sub1/doc1.txt`). |
| `s` | query | yes | integer | Stream id to write; `1` is the main stream. Ids from 32769 up are reserved. |
| `If-Match` | header | no | string | Write only if the stream's current ETag is this one, e.g. `"200000577"`. Exactly one entity tag; the weak form `W/"200000577"` counts as the same tag. `*` or a list of tags is refused (`400`). |
| `If-None-Match` | header | no | string · one of `*` | Only `*` — write only if the stream does not exist yet. Any other value is refused (`400`). |

#### Body

`application/octet-stream` (required)

```text
New content of stream 2
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom entry of the object; the new ETag of the stream is in the `ETag` header. |
| `400` | Bad Request — "'s' must be a stream id from 1 to 32768", "If-Match must be one entity tag", "If-None-Match must be *" or "Use either If-Match or If-None-Match". |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource` |
| `403` | Forbidden — "This webshare is not set to update sharing" (access is not `update`, or visibility is `public`), "Webshare requires invitation" (`invited` webshare), "Drive is write-locked." or "Drive is full: {used} is used of its {quota} storage quota." |
| `404` | Not Found — "Path not found in webshare", "Folder '…' not found", "Document '…' not found", or "Path is not a document" (the path names a container). |
| `411` | Length Required — the upload has no `Content-Length` header. |
| `412` | Precondition Failed — "Stream modified". The `If-Match` tag is not the stream's current ETag (or the stream does not exist), or `If-None-Match` `*` found an existing stream. Nothing is written. |
| `413` | Request Entity Too Large — "Request Entity Too Large."; the body exceeds the drive's maximum file size. |
| `415` | Unsupported Media Type — the `Content-Type` is not `application/octet-stream`. |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>wsddoc.txt</atom:title>
  <atom:published>{datetime}</atom:published>
  <atom:updated>{datetime}</atom:updated>
  <atom:link rel="alternate" type="text/plain" href="{object_url}" length="16" stream_1_length="16" />
  <atom:id>{atom_id}</atom:id>
  <dc:folder>{container_id}</dc:folder>
  <dc:document>{object_id}</dc:document>
</atom:entry>
```

#### `401` · text/plain

```text
You need to provide a valid password to access this webshare-resource
```

#### `403` · text/plain

```text
This webshare is not set to update sharing
```

#### `404` · text/plain

```text
Path is not a document
```

#### `411` · text/plain

```text
Missing Content-Length header.
```

#### `412` · text/plain

```text
Stream modified
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/wsd/{domain}/{path}?s={s}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "If-None-Match: {if-none-match}" \
  -H "Content-Type: application/octet-stream; charset=utf-8" \
  -d 'New content of stream 2'
```

---

## PUT /wsd/{domain}/{path} <a id="putv1wsddomainpath"></a>

**Rename an object through a domain webshare**

Renames the object at `{path}` and returns its Atom entry. The body is
`<renameDocument newName="…"/>`; `<renameObject newName="…"/>` is accepted too.
A missing or empty `newName` gives `400` ("Missing newName entry").

Needs the same access as a stream write (`POST` with `?s=` on this URL): access
`update`, visibility `private` or `invited`, the webshare password (HTTP Basic as
`anonymous`) for a password-protected webshare, and an invited identity for an
`invited` webshare. The rename is made on behalf of the webshare's owner (for a group webshare, the group's owner).

The parameter forms `/wsd/{domain}?path=/{path}` and
`/wsd?domain={domain}&path=/{path}` reach the same handler, so this method works
there too.

### Request

`PUT https://api.cloudbackend.com/v1/wsd/{domain}/{path}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `domain` | path | yes | string | Domain the webshare is published under, e.g. `example.org`. |
| `path` | path | yes | string | Object inside the webshare, URL-encoded; may span several segments (`sub1/doc1.txt`). |

#### Body

`application/xml` (required), root element `<renameDocument>`

```xml
<renameDocument newName="wsddoc renamed.txt"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom entry of the renamed object |
| `400` | Bad Request — malformed XML, or `Missing newName entry` |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource` |
| `403` | Forbidden — "This webshare is not set to update sharing" or "Webshare requires invitation". |
| `404` | Not Found — "Path not found in webshare", "Folder '…' not found", "Document '…' not found", or "Path is not a document" (the path names a container). |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>wsddoc renamed.txt</atom:title>
  <atom:published>{datetime}</atom:published>
  <atom:updated>{datetime}</atom:updated>
  <atom:link rel="alternate" type="text/plain" href="{object_url}" length="16" stream_1_length="16" />
  <atom:id>{atom_id}</atom:id>
  <dc:folder>{container_id}</dc:folder>
  <dc:document>{object_id}</dc:document>
</atom:entry>
```

#### `403` · text/plain

```text
This webshare is not set to update sharing
```

#### `404` · text/plain

```text
Document 'doc2.txt' not found
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/wsd/{domain}/{path}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<renameDocument newName="wsddoc renamed.txt"/>'
```

---

## DELETE /wsd/{domain}/{path} <a id="deletev1wsddomainpath"></a>

**Delete an object through a domain webshare**

Deletes the object at `{path}`, the same way the owner deletes it, on behalf of
the webshare's owner (for a group webshare, the group's owner). Needs the same
access as a stream write (`POST` with `?s=` on this URL). No request body; the
answer is `204 No Content`. A later `GET` of the path gives `404`
("Document '…' not found").

The parameter forms `/wsd/{domain}?path=/{path}` and
`/wsd?domain={domain}&path=/{path}` reach the same handler, so this method works
there too.

### Request

`DELETE https://api.cloudbackend.com/v1/wsd/{domain}/{path}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `domain` | path | yes | string | Domain the webshare is published under, e.g. `example.org`. |
| `path` | path | yes | string | Object inside the webshare, URL-encoded; may span several segments (`sub1/doc1.txt`). |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Object deleted. No response body. |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource` |
| `403` | Forbidden — "This webshare is not set to update sharing" or "Webshare requires invitation". |
| `404` | Not Found — "Path not found in webshare", "Folder '…' not found", "Document '…' not found", or "Path is not a document" (the path names a container). |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (too many wrong webshare passwords; see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `403` · text/plain

```text
This webshare is not set to update sharing
```

#### `404` · text/plain

```text
Document 'doc2.txt' not found
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/wsd/{domain}/{path}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /createportshare2/{user}/{webshare} <a id="getv1createportshare"></a>

**Create a port listening to a webshare**

Creates a pub/sub port that listens to an identity's webshare and returns the
port URI to connect to. This is the webshare counterpart of `POST /port` and
`POST /ports`, which listen to containers and drives.

`/createportshare`, `/createportshare0` … `/createportshare9` are aliases of
`/createportshare2` (see Webshare). The two path segments may be
separated by `/` or `;`.

Access follows the webshare's settings:

- Webshare without password — no login needed.
- Password-protected webshare — send the webshare password (HTTP Basic as
  `anonymous`; HTTP Digest is also accepted); otherwise `401`.
- `invited` webshare — a login is required.

No request body.

### Request

`GET https://api.cloudbackend.com/v1/createportshare2/{user}/{webshare}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user` | path | yes | string | Owner of the webshare — identity id, or username or e-mail address in the request's tenant. Prefix a name with `:` to force a name lookup. |
| `webshare` | path | yes | string | Webshare id, or webshare name. Prefix a name with `:` to force a name lookup. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The port URI to connect to |
| `401` | Unauthorized — `You need to provide a valid password to access this webshare-resource`, or an `invited` webshare without login |
| `404` | Not Found — `Webshare not found` (also for an unknown user) |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (see `Retry-After`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/xml · `<port>`

```xml
<port>
  <portURIs>
    <portURI>http://mess002.cloudbackend.com/DOJUaSqUfTc-uKN*h4FSjRmkKnc7xhVEr3vjro4BhuA</portURI>
  </portURIs>
</port>
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/createportshare2/{user}/{webshare}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /createportshare2/{user}/{webshare} <a id="postv1createportshare"></a>

**Create a port listening to a webshare (not implemented)**

Not implemented: only `GET` is supported on this path, so a `POST` is rejected with
`405 Method Not Allowed`. Use `GET` on the same path.

No request body.

> **Not implemented.** The specification lists this operation, but the server does not carry it out; the description above says what a request gets instead.

### Request

`POST https://api.cloudbackend.com/v1/createportshare2/{user}/{webshare}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user` | path | yes | string | Owner of the webshare — identity id, or username or e-mail address. |
| `webshare` | path | yes | string | Webshare id, or webshare name. |

### Responses

| Status | Meaning |
| --- | --- |
| `404` | Not Found — `Webshare not found` |
| `405` | Method Not Allowed |

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/createportshare2/{user}/{webshare}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---
