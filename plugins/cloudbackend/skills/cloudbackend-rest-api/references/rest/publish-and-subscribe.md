# REST API — Publish and Subscribe

19 operations. Every request needs `Authorization: WRAP access_token=<session_token>` except the ones that authenticate. Bodies are `application/xml` unless the card says otherwise.

## POST /port <a id="postv1port"></a>

**Create a port**

Creates a port (see Publish and Subscribe) and returns
its URI. Long-poll the URI with `GET` to receive the notifications.

The body lists the listeners, any number and mix, at least one. The root element name
is not checked. The body is not translated (see the
Response Format): write `folder` and `document`.

- `<folderListener><folder id="…"/></folderListener>` — changes in a container; needs
  read access.
- `<documentListener><folder id="…"/><document id="…"/></documentListener>` (or
  `<document>{name}</document>`) — changes to one object; needs read access.
- `<userListener><user id="…"/></userListener>` (optional `<group id="…"/>`) — an
  identity's online status, directory entry and public lifestream changes.

Unlike `POST /ports`, the call fails
as a whole if any listener is refused (`403 Listener access denied.`). Use
`POST /ports` for drive and favorite listeners and to get per-listener failures.

Needs `Content-Type: application/xml` or `text/xml`.

### Request

`POST https://api.cloudbackend.com/v1/port`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<createPort>`

```xml
<createPort>
  <folderListener>
    <folder id="8589935539"/>
  </folderListener>
</createPort>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Port created |
| `400` | Bad Request — "No documentListener/folderListener/userListener elements", "Missing folder id.", "Failed to get member user id or member alias." (a `<userListener>` without user), or malformed XML. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Listener access denied.": a listener was refused (no read access, or an unknown container or identity id). |
| `404` | Not Found — "Document not found.": a `<documentListener>` names an object that does not exist. |
| `415` | Unsupported Media Type — "Content-Type must be text/xml or appliction/xml" (sic) |
| `500` | Internal Server Error — the message server could not be reached (`X-Error-Code: 5000`). |

#### `200` · application/xml · `<createPortResponse>`

```xml
<createPortResponse><portURI>http://mess002.cloudbackend.com/RRlwovSYs40KxclUK59ciikwUVL8ru1GDNQynTWCy6c</portURI></createPortResponse>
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

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/port" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<createPort>
  <folderListener>
    <folder id="8589935539"/>
  </folderListener>
</createPort>'
```

---

## POST /ports <a id="postv1ports"></a>

**Create a port with drive and favorite listeners**

Creates a port (see Publish and Subscribe) and returns
its URI. Accepts all the listeners of
`POST /port` plus:

- `<driveListener><drive id="…"/></driveListener>` — changes on a drive.
- `<favoriteListener><user id="…"/></favoriteListener>` — changes to the caller's
  favorites; only the caller's own id is accepted.

A drive listener is only granted for the caller's own drive, or the drive of a group
the caller owns or is a member of. An `owner` attribute on `<drive>` is ignored. The
caller's own drive listener also gets security notifications for the caller:
`<updateUserSecurity userId="{user_id}" action="passwordChanged|mfaChanged" client="{client_id}">{datetime}</updateUserSecurity>`.
After this notification the session is no longer valid, so the client should log
out.

Refused or unknown listeners do not fail the call: they are listed under
`<failures>` with `httpStatus` and `errorCode`
(`<document id|name="…" folderId="…" …/>`, `<folder id …/>`, `<user id …/>`,
`<drive id …/>`), and the port is created for the rest, even when every listener
failed. Unknown identity ids fail with `403`/`7001`, unknown objects with
`404`/`7021` and unknown containers with `404`/`7020`.

The body is not translated: write `folder` and `document`. Needs
`Content-Type: application/xml` or `text/xml`.

### Request

`POST https://api.cloudbackend.com/v1/ports`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<createPorts>`

```xml
<createPorts>
  <driveListener>
    <drive id="30064771318"/>
  </driveListener>
  <folderListener>
    <folder id="8589935539"/>
  </folderListener>
</createPorts>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Port created; refused listeners are listed under `<failures>`. |
| `400` | Bad Request — "No documentListener/folderListener/userListener/driveListener/favoriteListener elements", "Missing folder id.", "Missing drive ID.", "Failed to get member user id or member alias.", or malformed XML. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — "Content-Type must be text/xml or appliction/xml" (sic) |
| `500` | Internal Server Error — the message server could not be reached (`X-Error-Code: 5000`). |

#### `200` · application/xml · `<createPortsResponse>`

```xml
<createPortsResponse>
  <port>
    <portURIs>
      <portURI>http://mess002.cloudbackend.com/PKEmqCUQnyBtEnwcpH7ZjL3GyuTMcDG7PH0WBkCrsVk</portURI>
    </portURIs>
    <failures>
      <folder id='1' httpStatus='404' errorCode='7020'/>
      <user id='999' httpStatus='403' errorCode='7001'/>
      <drive id='1' httpStatus='404' errorCode='0'/>
    </failures>
  </port>
</createPortsResponse>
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

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/ports" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<createPorts>
  <driveListener>
    <drive id="30064771318"/>
  </driveListener>
  <folderListener>
    <folder id="8589935539"/>
  </folderListener>
</createPorts>'
```

---

## DELETE /lifestreams/{user_id} <a id="deletev1lifestreams"></a>

**Delete a lifestream thread**

Deletes all lifestream entries of one type that belong to one thread in the
lifestream of `{user_id}`. Both query parameters are required. The caller must be
`{user_id}`; otherwise `403` is returned.

No request body. Unlike the other lifestream changes, no lifestream notification
is sent for this deletion.

### Request

`DELETE https://api.cloudbackend.com/v1/lifestreams/{user_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity whose lifestream is changed. Must be the caller. |
| `type` | query | yes | string · one of `friendRequest`, `friendAccept`, `guestbookEntry`, `sharePackage`, `statusMessage`, `statusChanged`, `profileVisitor`, `profileUpdate`, `itemExpiry`, `webshareUpdate`, `campaignMessage`, `webshareInvite`, `emailMessage`, `associationInvite` | Type of the entries to delete. |
| `thread` | query | yes | integer | Thread id (the `threadId` attribute of the entries) whose entries are deleted. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Entries deleted (empty body) |
| `400` | Bad Request — "Missing required parameters" (`type` empty or `thread` missing/0), or "Invalid value for parameter 'type'" (unknown type) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Lifestream access denied." (`X-Error-Code: 7001`); the caller is not `{user_id}` |
| `404` | Not Found — "Entry not found." (`X-Error-Code: 7023`); no entries of that type in that thread |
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
curl -X DELETE "https://api.cloudbackend.com/v1/lifestreams/{user_id}?type={type}&thread={thread}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /lifestreams/{user_id} <a id="getv1lifestreams"></a>

**List public lifestream entries**

Lists the lifestream of `{user_id}` as seen by other identities: only entries with
visibility `public` are returned, plus entries with visibility `friends` when the
caller is in `{user_id}`'s contacts. Private entries are never returned here, not
even to `{user_id}` — use
`GET /users/{user_id}/lifestream`
to see the complete lifestream of the logged-in identity. Only entries that
`{user_id}` sent or received are listed, not events passed on to it from others.
Anonymous calls get `401`.

Results are paged with `offset` and `count` and can be filtered with `type`,
`sender`, `receiver` and `thread`. Each `<event>` carries `id`, an optional
`threadId`, `type`, `visibility`, `time`, sender and receiver ids, group ids and
names, and `seen`; the type-specific payload is inside `<data>`.

Lifestream types: `friendRequest`, `friendAccept`, `guestbookEntry`,
`sharePackage`, `statusMessage`, `statusChanged`, `profileVisitor`,
`profileUpdate`, `itemExpiry`, `webshareUpdate`, `campaignMessage`,
`webshareInvite`, `emailMessage`, `associationInvite`.

### Request

`GET https://api.cloudbackend.com/v1/lifestreams/{user_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity whose lifestream is listed. |
| `offset` | query | no | integer · default `0` | Index of the first entry to return (number of entries to skip). |
| `count` | query | no | integer · default `100` | Maximum number of entries to return. Values above 1000 give `400`. |
| `ascending` | query | no | boolean · default `True` | Sort order by time; `false` returns the newest entries first. |
| `type` | query | no | string · one of `friendRequest`, `friendAccept`, `guestbookEntry`, `sharePackage`, `statusMessage`, `statusChanged`, `profileVisitor`, `profileUpdate`, `itemExpiry`, `webshareUpdate`, `campaignMessage`, `webshareInvite`, `emailMessage`, `associationInvite` | Only return entries of this type. **Currently not usable on this path:** with `type` set the call fails with `500` (known issue). To filter your own lifestream by type, use `GET /users/{user_id}/lifestream`. |
| `sender` | query | no | integer | Only return entries sent by this user id. |
| `receiver` | query | no | integer | Only return entries received by this user id. |
| `thread` | query | no | integer | Only return entries of this thread id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Lifestream entries |
| `400` | Bad Request — "'count' must be less than 1000" (1000 itself is allowed) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — also "Server Error |

#### `200` · application/xml · `<lifestream>`

```xml
<lifestream xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
  <os:totalResults>1</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <event id="1150" type="guestbookEntry" visibility="public" time="2026-06-29T13:24:26Z" senderId="12884901977" senderGroupId="17179869184" senderName="Test Owner" receiverId="12884901977" receiverGroupId="17179869184" receiverName="Test Owner" seen="false">
    <data><entry>Hello from the guestbook</entry></data>
  </event>
</lifestream>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/lifestreams/{user_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /lifestreams/{user_id} <a id="postv1lifestreams"></a>

**Add a lifestream entry**

Adds an entry to the lifestream of `{user_id}`. The root element of the XML body
selects the entry type; only these types can be posted:

- `<guestbookEntry>` — writes a guestbook entry to `{user_id}`. Child elements:
  `<entry>` (required, the message text), `<visibility>` (optional, `public`
  (default), `friends`, `private` or `invited`) and `<thread id="…"/>` (optional,
  to reply within a thread). Returns `202`.
- `<profileVisitor/>` — registers the sender as a visitor of `{user_id}`'s
  profile. Returns `202`.
- `<statusMessage>` — sets the status message of `{user_id}`, which must be the
  caller. Child element `<message>` (required). Returns `200`.
- `<campaignMessage>` — uses a campaign/referral code for `{user_id}`, which must
  be the caller, and sends a private `campaignMessage` entry. Child element
  `<campaign code="…"/>` (required). A code can only be used once (`400`).
  Returns `200`.

Every body may contain `<sender id="…"/>`; it defaults to the caller and must be
the caller (or an identity whose real user is the caller), otherwise `403`. Any
other root element gives `422 Invalid root element`.

`202` means accepted: the entry is written asynchronously (normally within a
second) to the receiver's and the sender's lifestreams and announced on ports as
`<updateLifestream action="addLifestreamEntry">` (see
Publish and Subscribe).

**Threads.** Replying with `<thread id="{event_id}"/>` puts the reply and the
original entry in that thread (the original gets `threadId` = its own id). Delete a
whole thread with
`DELETE /lifestreams/{user_id}?type=guestbookEntry&thread={id}`.

A `statusMessage` also sets the identity's online status message (sent to
identity listeners as `<updateOnlineStatus>`) and `dc:message` in its directory
entry, and creates a public `statusMessage` event.

Same as `POST /users/{user_id}/lifestream`.

### Request

`POST https://api.cloudbackend.com/v1/lifestreams/{user_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity whose lifestream receives the entry. |

#### Body

`application/xml` (required), root element `<guestbookEntry>`

*Guestbook entry*

```xml
<guestbookEntry>
  <sender id="12884901977"/>
  <entry>coverage guestbook entry</entry>
  <visibility>private</visibility>
</guestbookEntry>
```

*Profile visit*

```xml
<profileVisitor/>
```

*Status message*

```xml
<statusMessage>
  <message>Out of office until Monday</message>
</statusMessage>
```

*Campaign code*

```xml
<campaignMessage>
  <campaign code="SPRING2026"/>
</campaignMessage>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Status message or campaign message stored (empty body) |
| `202` | Guestbook entry or profile visit accepted (empty body) |
| `400` | Bad Request — "Malformed XML at line 1, column 1: …", "Invalid or incomplete XML in the request." (e.g. an unknown `<visibility>` value), or "CampaignEvent already sent" |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`); the sender (or, for `statusMessage`/`campaignMessage`, `{user_id}`) is not the caller |
| `404` | Not Found — "User not found." (`X-Error-Code: 7023`); unknown `{user_id}` |
| `422` | Unprocessable Entity — "Invalid root element: {name}" (e.g. `Invalid root element: sharePackage`), "Missing <entry/> child", "Missing <message/> child" or "Missing <campaign/> child or code-attribute" |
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
curl -X POST "https://api.cloudbackend.com/v1/lifestreams/{user_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<guestbookEntry>
  <sender id="12884901977"/>
  <entry>coverage guestbook entry</entry>
  <visibility>private</visibility>
</guestbookEntry>'
```

---

## DELETE /lifestreams/{user_id}/{event_id} <a id="deletev1lifestreamsevent"></a>

**Delete a lifestream entry**

Deletes one entry from the lifestream of `{user_id}`. The caller must be
`{user_id}`. Listeners get `<updateLifestream action="removeLifestreamEntry">` (see
Publish and Subscribe). Same as
`DELETE /users/{user_id}/lifestream/{event_id}`.

No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/lifestreams/{user_id}/{event_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity whose lifestream is changed. Must be the caller. |
| `event_id` | path | yes | integer | Id of the lifestream entry (the `id` attribute of `<event>`). |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Entry deleted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`); the caller is not `{user_id}` |
| `404` | Not Found — "Entry not found." (`X-Error-Code: 7023`) |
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
curl -X DELETE "https://api.cloudbackend.com/v1/lifestreams/{user_id}/{event_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /lifestreams/{user_id}/{event_id} <a id="getv1lifestreamsevent"></a>

**Get a lifestream entry**

Returns one lifestream entry as an `<event>` element. `{user_id}` itself can read
any of its entries. Other identities can only read entries that `{user_id}` sent or
received with visibility `public`, or `friends` when they are in `{user_id}`'s
contacts (otherwise `403`). Same as
`GET /users/{user_id}/lifestream/{event_id}`.

### Request

`GET https://api.cloudbackend.com/v1/lifestreams/{user_id}/{event_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity whose lifestream holds the entry. |
| `event_id` | path | yes | integer | Id of the lifestream entry (the `id` attribute of `<event>`). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The lifestream entry |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`); the entry is not visible to the caller |
| `404` | Not Found — "Entry not found." (`X-Error-Code: 7023`); also for an id in another lifestream |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<event>`

```xml
<event id="1150" type="guestbookEntry" visibility="public" time="2026-06-29T13:24:26Z" senderId="12884901977" senderGroupId="17179869184" senderName="Test Owner" receiverId="12884901977" receiverGroupId="17179869184" receiverName="Test Owner" seen="false">
  <data><entry>Hello from the guestbook</entry></data>
</event>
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
curl -X GET "https://api.cloudbackend.com/v1/lifestreams/{user_id}/{event_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /lifestreams/{user_id}/{event_id} <a id="postv1lifestreamsevent"></a>

**Modify a lifestream entry**

Changes the `seen` flag and/or the visibility of one lifestream entry. The caller
must be `{user_id}`. Both attributes of `<entry>` are optional. An `<entry/>`
without attributes changes nothing and returns `204` without checking that the
entry exists. To change a single attribute with a plain-text body, use
`PUT /lifestreams/{user_id}/{event_id};seen`
or `;visibility`.

- `seen` — `true`/`false` (or `1`/`0`).
- `visibility` — `public`, `friends`, `private` or `invited`.

Listeners get `<updateLifestream action="replaceLifestreamEntry">` (see
Publish and Subscribe).

### Request

`POST https://api.cloudbackend.com/v1/lifestreams/{user_id}/{event_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity whose lifestream is changed. Must be the caller. |
| `event_id` | path | yes | integer | Id of the lifestream entry (the `id` attribute of `<event>`). |

#### Body

`application/xml` (required), root element `<entry>`

```xml
<entry seen="true" visibility="private"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Entry updated |
| `400` | Bad Request — malformed XML, or "Invalid or incomplete XML in the request." (an invalid `seen` or `visibility` value) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`); the caller is not `{user_id}` |
| `404` | Not Found — "Entry not found." (`X-Error-Code: 7023`) |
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
curl -X POST "https://api.cloudbackend.com/v1/lifestreams/{user_id}/{event_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<entry seen="true" visibility="private"/>'
```

---

## PUT /lifestreams/{user_id}/{event_id};seen <a id="putv1lifestreamseventseen"></a>

**Mark a lifestream entry seen or unseen**

Sets the `seen` flag of one lifestream entry. The attribute is a matrix-style suffix on
the event id, e.g. `PUT /v1/lifestreams/12884901977/1177;seen` (`%3B` for `;` and a trailing `/` also
work). The plain-text body is the new value, `true`, `false`, `1` or `0`, compared
exactly: send it without trailing whitespace or newline. Any request `Content-Type`
is accepted. The caller must be `{user_id}`. Same as `PUT /users/{user_id}/lifestream/{event_id};…`.

Listeners get `<updateLifestream action="replaceLifestreamEntry">` (see
Publish and Subscribe). To set `seen` and `visibility`
at once, use `POST /lifestreams/{user_id}/{event_id}`
with an `<entry>` body. Only `PUT` is supported (`GET` gives `405`).

### Request

`PUT https://api.cloudbackend.com/v1/lifestreams/{user_id}/{event_id};seen`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity whose lifestream is changed. Must be the caller. |
| `event_id` | path | yes | integer | Id of the lifestream entry (the `id` attribute of `<event>`). |

#### Body

`text/plain` (required)

```text
true
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Flag set (empty body) |
| `400` | Bad Request — "'seen' is not a boolean value" |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`); the caller is not `{user_id}` |
| `404` | Not Found — "Entry not found." (`X-Error-Code: 7023`) |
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
curl -X PUT "https://api.cloudbackend.com/v1/lifestreams/{user_id}/{event_id};seen" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: text/plain; charset=utf-8" \
  -d 'true'
```

---

## PUT /lifestreams/{user_id}/{event_id};visibility <a id="putv1lifestreamseventvisibility"></a>

**Set the visibility of a lifestream entry**

Sets the visibility of one lifestream entry. The attribute is a matrix-style suffix on
the event id, e.g. `PUT /v1/lifestreams/12884901977/1177;visibility` (`%3B` for `;` and a trailing `/`
also work). The plain-text body is the new value, `public`, `friends`, `private` or
`invited`, compared exactly: send it without trailing whitespace or newline. Any
request `Content-Type` is accepted. The caller must be `{user_id}`. Same as `PUT /users/{user_id}/lifestream/{event_id};…`.

Listeners get `<updateLifestream action="replaceLifestreamEntry">`. To set `seen` and
`visibility` at once, use
`POST /lifestreams/{user_id}/{event_id}` with an
`<entry>` body. Only `PUT` is supported.

### Request

`PUT https://api.cloudbackend.com/v1/lifestreams/{user_id}/{event_id};visibility`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity whose lifestream is changed. Must be the caller. |
| `event_id` | path | yes | integer | Id of the lifestream entry (the `id` attribute of `<event>`). |

#### Body

`text/plain` (required)

```text
private
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Visibility set (empty body) |
| `400` | Bad Request — "Invalid 'visibility' value" |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`); the caller is not `{user_id}` |
| `404` | Not Found — "Entry not found." (`X-Error-Code: 7023`) |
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
curl -X PUT "https://api.cloudbackend.com/v1/lifestreams/{user_id}/{event_id};visibility" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: text/plain; charset=utf-8" \
  -d 'private'
```

---

## DELETE /users/{user_id}/lifestream <a id="deletev1userslifestream"></a>

**Delete a lifestream thread**

Deletes all lifestream entries of one type that belong to one thread in the
logged-in identity's lifestream. Both query parameters are required. The caller
must be `{user_id}`; otherwise `403` is returned. Same as
`DELETE /lifestreams/{user_id}`.

No request body. No lifestream notification is sent for this deletion.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/lifestream`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity. |
| `type` | query | yes | string · one of `friendRequest`, `friendAccept`, `guestbookEntry`, `sharePackage`, `statusMessage`, `statusChanged`, `profileVisitor`, `profileUpdate`, `itemExpiry`, `webshareUpdate`, `campaignMessage`, `webshareInvite`, `emailMessage`, `associationInvite` | Type of the entries to delete. |
| `thread` | query | yes | integer | Thread id (the `threadId` attribute of the entries) whose entries are deleted. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Entries deleted (empty body) |
| `400` | Bad Request — "Missing required parameters" (`type` empty or `thread` missing/0), or "Invalid value for parameter 'type'" (unknown type) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Lifestream access denied." (`X-Error-Code: 7001`); the caller is not `{user_id}` |
| `404` | Not Found — "Entry not found." (`X-Error-Code: 7023`); no entries of that type in that thread |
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
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/lifestream?type={type}&thread={thread}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /users/{user_id}/lifestream <a id="getv1userslifestream"></a>

**List own lifestream entries**

Lists the complete lifestream of the logged-in identity, including private
entries such as `emailMessage` and `sharePackage` notifications. The caller must
be `{user_id}`; otherwise `403` is returned; anonymous calls get `401`. The list holds
entries of all types, including events passed on to the identity from others. To
read another identity's public entries use
`GET /lifestreams/{user_id}`.

Results are paged with `offset` and `count` and can be filtered with `type`,
`sender`, `receiver` and `thread`. Each `<event>` carries `id`, an optional
`threadId`, `type`, `visibility`, `time`, sender and receiver ids, group ids and
names, and `seen`; the type-specific payload is inside `<data>`.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/lifestream`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity. |
| `offset` | query | no | integer · default `0` | Index of the first entry to return (number of entries to skip). |
| `count` | query | no | integer · default `100` | Maximum number of entries to return. Values above 1000 give `400`. |
| `ascending` | query | no | boolean · default `True` | Sort order by time; `false` returns the newest entries first. |
| `type` | query | no | string · one of `friendRequest`, `friendAccept`, `guestbookEntry`, `sharePackage`, `statusMessage`, `statusChanged`, `profileVisitor`, `profileUpdate`, `itemExpiry`, `webshareUpdate`, `campaignMessage`, `webshareInvite`, `emailMessage`, `associationInvite` | Only return entries of this type. An unknown value is ignored (no type filter). |
| `sender` | query | no | integer | Only return entries sent by this user id. |
| `receiver` | query | no | integer | Only return entries received by this user id. |
| `thread` | query | no | integer | Only return entries of this thread id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Lifestream entries |
| `400` | Bad Request — "'count' must be less than 1000" (1000 itself is allowed) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Lifestream access denied.` (caller is not `{user_id}`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<lifestream>`

```xml
<lifestream xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
  <os:totalResults>2</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <event id="1145" type="sharePackage" visibility="private" time="2026-06-29T13:24:26Z" senderId="12884901977" senderGroupId="17179869184" senderName="test tenant" receiverId="12884901977" receiverGroupId="17179869184" receiverName="test tenant" seen="false">
    <data><share id="25769803777"/></data>
  </event>
  <event id="1150" type="guestbookEntry" visibility="private" time="2026-06-29T13:25:02Z" senderId="12884901977" senderGroupId="17179869184" senderName="test tenant" receiverId="12884901977" receiverGroupId="17179869184" receiverName="test tenant" seen="false">
    <data><entry>coverage guestbook entry</entry></data>
  </event>
</lifestream>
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
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/lifestream" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/lifestream <a id="postv1userslifestream"></a>

**Add a lifestream entry**

Adds an entry to the lifestream of `{user_id}`. Identical to
`POST /lifestreams/{user_id}`
(see there for threads and the side effects of `statusMessage`): the root element of
the XML body selects the type.

- `<guestbookEntry>` — children `<entry>` (required), `<visibility>` (optional,
  `public` (default), `friends`, `private`, `invited`), `<thread id="…"/>`
  (optional). Returns `202`.
- `<profileVisitor/>` — registers a profile visit. Returns `202`.
- `<statusMessage>` — child `<message>` (required); `{user_id}` must be the
  caller. Returns `200`.
- `<campaignMessage>` — child `<campaign code="…"/>` (required); `{user_id}`
  must be the caller; a code can only be used once. Returns `200`.

`<sender id="…"/>` is optional and defaults to the caller; it must be the caller,
otherwise `403`. Any other root element gives `422 Invalid root element`.

`202` means accepted: the entry is written asynchronously (normally within a
second) and announced on ports as `<updateLifestream action="addLifestreamEntry">`.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/lifestream`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity whose lifestream receives the entry. |

#### Body

`application/xml` (required), root element `<guestbookEntry>`

*Guestbook entry*

```xml
<guestbookEntry>
  <entry>Hello from the guestbook</entry>
  <visibility>public</visibility>
</guestbookEntry>
```

*Profile visit*

```xml
<profileVisitor/>
```

*Status message*

```xml
<statusMessage>
  <message>Out of office until Monday</message>
</statusMessage>
```

*Campaign code*

```xml
<campaignMessage>
  <campaign code="SPRING2026"/>
</campaignMessage>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Status message or campaign message stored (empty body) |
| `202` | Guestbook entry or profile visit accepted (empty body) |
| `400` | Bad Request — "Malformed XML at line 1, column 1: …", "Invalid or incomplete XML in the request." (e.g. an unknown `<visibility>` value), or "CampaignEvent already sent" |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`); sender or `{user_id}` is not the caller |
| `404` | Not Found — "User not found." (`X-Error-Code: 7023`); unknown `{user_id}` |
| `422` | Unprocessable Entity — "Invalid root element: {name}", "Missing <entry/> child", "Missing <message/> child" or "Missing <campaign/> child or code-attribute" |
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
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/lifestream" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<guestbookEntry>
  <entry>Hello from the guestbook</entry>
  <visibility>public</visibility>
</guestbookEntry>'
```

---

## DELETE /users/{user_id}/lifestream/{event_id} <a id="deletev1userslifestreamevent"></a>

**Delete a lifestream entry**

Deletes one entry from the logged-in identity's lifestream. Listeners get
`<updateLifestream action="removeLifestreamEntry">`. The caller must be `{user_id}`.

No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/lifestream/{event_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity. |
| `event_id` | path | yes | integer | Id of the lifestream entry (the `id` attribute of `<event>`). |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Entry deleted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`); the caller is not `{user_id}` |
| `404` | Not Found — "Entry not found." (`X-Error-Code: 7023`) |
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
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/lifestream/{event_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /users/{user_id}/lifestream/{event_id} <a id="getv1userslifestreamevent"></a>

**Get a lifestream entry**

Returns one lifestream entry as an `<event>` element. `{user_id}` can read any of
its entries; other identities only entries that `{user_id}` sent or received with
visibility `public`, or `friends` when they are in `{user_id}`'s contacts (otherwise
`403`).

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/lifestream/{event_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity whose lifestream holds the entry. |
| `event_id` | path | yes | integer | Id of the lifestream entry (the `id` attribute of `<event>`). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The lifestream entry |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`); the entry is not visible to the caller |
| `404` | Not Found — "Entry not found." (`X-Error-Code: 7023`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<event>`

```xml
<event id="1150" type="guestbookEntry" visibility="private" time="2026-06-29T13:25:02Z" senderId="12884901977" senderGroupId="17179869184" senderName="test tenant" receiverId="12884901977" receiverGroupId="17179869184" receiverName="test tenant" seen="false">
  <data><entry>coverage guestbook entry</entry></data>
</event>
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
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/lifestream/{event_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/lifestream/{event_id} <a id="postv1userslifestreamevent"></a>

**Modify a lifestream entry**

Changes the `seen` flag and/or the visibility of one lifestream entry and sends a
lifestream notification with the updated entry. The caller must be `{user_id}`.
Both attributes of `<entry>` are optional; an `<entry/>` without attributes
changes nothing and returns `204` without checking that the entry exists.

- `seen` — `true`/`false` (or `1`/`0`).
- `visibility` — `public`, `friends`, `private` or `invited`.

To change a single attribute with a plain-text body, use
`PUT /users/{user_id}/lifestream/{event_id};seen`
or `;visibility`.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/lifestream/{event_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity. |
| `event_id` | path | yes | integer | Id of the lifestream entry (the `id` attribute of `<event>`). |

#### Body

`application/xml` (required), root element `<entry>`

```xml
<entry seen="true" visibility="private"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Entry updated |
| `400` | Bad Request — malformed XML, or "Invalid or incomplete XML in the request." (an invalid `seen` or `visibility` value) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`); the caller is not `{user_id}` |
| `404` | Not Found — "Entry not found." (`X-Error-Code: 7023`) |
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
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/lifestream/{event_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<entry seen="true" visibility="private"/>'
```

---

## PUT /users/{user_id}/lifestream/{event_id};seen <a id="putv1userslifestreameventseen"></a>

**Mark a lifestream entry seen or unseen**

Sets the `seen` flag of one lifestream entry. The attribute is a matrix-style suffix on
the event id, e.g. `PUT /v1/users/12884901977/lifestream/1177;seen` (`%3B` for `;` and a trailing `/` also
work). The plain-text body is the new value, `true`, `false`, `1` or `0`, compared
exactly: send it without trailing whitespace or newline. Any request `Content-Type`
is accepted. The caller must be `{user_id}`. Same as `PUT /lifestreams/{user_id}/{event_id};…`.

Listeners get `<updateLifestream action="replaceLifestreamEntry">` (see
Publish and Subscribe). To set `seen` and `visibility`
at once, use `POST /users/{user_id}/lifestream/{event_id}`
with an `<entry>` body. Only `PUT` is supported (`GET` gives `405`).

### Request

`PUT https://api.cloudbackend.com/v1/users/{user_id}/lifestream/{event_id};seen`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity whose lifestream is changed. Must be the caller. |
| `event_id` | path | yes | integer | Id of the lifestream entry (the `id` attribute of `<event>`). |

#### Body

`text/plain` (required)

```text
true
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Flag set (empty body) |
| `400` | Bad Request — "'seen' is not a boolean value" |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`); the caller is not `{user_id}` |
| `404` | Not Found — "Entry not found." (`X-Error-Code: 7023`) |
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
curl -X PUT "https://api.cloudbackend.com/v1/users/{user_id}/lifestream/{event_id};seen" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: text/plain; charset=utf-8" \
  -d 'true'
```

---

## PUT /users/{user_id}/lifestream/{event_id};visibility <a id="putv1userslifestreameventvisibility"></a>

**Set the visibility of a lifestream entry**

Sets the visibility of one lifestream entry. The attribute is a matrix-style suffix on
the event id, e.g. `PUT /v1/users/12884901977/lifestream/1177;visibility` (`%3B` for `;` and a trailing `/`
also work). The plain-text body is the new value, `public`, `friends`, `private` or
`invited`, compared exactly: send it without trailing whitespace or newline. Any
request `Content-Type` is accepted. The caller must be `{user_id}`. Same as `PUT /lifestreams/{user_id}/{event_id};…`.

Listeners get `<updateLifestream action="replaceLifestreamEntry">`. To set `seen` and
`visibility` at once, use
`POST /users/{user_id}/lifestream/{event_id}` with an
`<entry>` body. Only `PUT` is supported.

### Request

`PUT https://api.cloudbackend.com/v1/users/{user_id}/lifestream/{event_id};visibility`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity whose lifestream is changed. Must be the caller. |
| `event_id` | path | yes | integer | Id of the lifestream entry (the `id` attribute of `<event>`). |

#### Body

`text/plain` (required)

```text
private
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Visibility set (empty body) |
| `400` | Bad Request — "Invalid 'visibility' value" |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`); the caller is not `{user_id}` |
| `404` | Not Found — "Entry not found." (`X-Error-Code: 7023`) |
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
curl -X PUT "https://api.cloudbackend.com/v1/users/{user_id}/lifestream/{event_id};visibility" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: text/plain; charset=utf-8" \
  -d 'private'
```

---

## POST /message <a id="postv1message"></a>

**Send a message**

Sends a message to an identity in real time. The message is not stored: it is
delivered only to ports that listen to the receiver's `in` container (a
`<folderListener>` on the `in` container id from
`POST /login`) at that moment, as
`<notifyFolder folderId="{in}"><message from="{sender id}">{message}</message></notifyFolder>`
(see Publish and Subscribe).

| Element | Description |
|---|---|
| `<sender id="…"/>` | Required. The identity the message is from: the caller, or one of the caller's identities. |
| `<user id="…"/>` | Required. The identity the message is sent to. |
| `<message>` | Required. Text or XML; the content is passed on as is. |

The caller needs write access to the receiver's `in` container. Needs
`Content-Type: application/xml` or `text/xml`.

### Request

`POST https://api.cloudbackend.com/v1/message`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<sendMessage>`

```xml
<sendMessage>
  <sender id="12884901977"/>
  <user id="12884901978"/>
  <message><chat>Hello</chat></message>
</sendMessage>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Message sent to the ports listening at this moment |
| `400` | Bad Request — "Missing user ID.", "Missing sender ID." or "Missing message element." |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied" (the sender is not the caller; `X-Error-Code: 0`) or "Folder write access denied." (no write access to the receiver's `in` container; `X-Error-Code: 7001`) |
| `404` | Not Found — "User not found." (unknown receiver) |
| `415` | Unsupported Media Type — "Content-Type must be text/xml or appliction/xml" (sic) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<sendMessageResponse>`

```xml
<sendMessageResponse>OK</sendMessageResponse>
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
curl -X POST "https://api.cloudbackend.com/v1/message" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<sendMessage>
  <sender id="12884901977"/>
  <user id="12884901978"/>
  <message><chat>Hello</chat></message>
</sendMessage>'
```

---
