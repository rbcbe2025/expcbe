# REST API — Sharing

34 operations. Every request needs `Authorization: WRAP access_token=<session_token>` except the ones that authenticate. Bodies are `application/xml` unless the card says otherwise.

## POST /share <a id="postv1share"></a>

**Create a share**

Creates a share: a named package of your containers and objects offered to other
identities and groups (see Sharing). Recipients get read access to
the shared objects and the objects in the shared containers, and find the share with
`GET /availableshares`. Each recipient
identity gets a share-package notification in its lifestream. A share does not change
any ACL.

The body (`Content-Type: application/xml`) may contain:

- `<description>` — free text, optional.
- `<folders><folder parent="{parent_container_id}" child="{container_id}"/></folders>` —
  containers to share.
- `<documents><document folder="{container_id}" id="{object_id}"/></documents>` —
  objects to share, by `id` or by `name` (looked up in `folder`).
- `<users><user id="{user_id}"/></users>` — identities of the tenant the share is for.
- `<groups><group id="{group_id}"/></groups>` — groups the share is for (not checked).

The caller must hold the `changeACL` right on every shared container and object.

This path is not translated from the public names (see the
Response Format): the elements must be spelled
`folders`/`folder` and `documents`/`document`. `<containers>` or `<objects>` are
ignored, which gives a share without items.

Returns the id of the new share wrapped in `<createShareResponse>`.

### Request

`POST https://api.cloudbackend.com/v1/share`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<createShare>`

```xml
<createShare>
  <description>Share 1</description>
  <folders>
    <folder parent="8589935540" child="8589935600" />
  </folders>
  <documents>
    <document folder="8589935540" name="file1.txt" />
  </documents>
  <users>
    <user id="12884901961" />
  </users>
</createShare>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Share created |
| `400` | Bad Request — `Missing parent or child id on folder.`, `Missing folder id on document.`, `Missing id or name on document.`, `Document not found.` (no object with that name), `User not found.` (a `<user id>` that is not an identity of the tenant) or `Malformed XML at line …`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Only folders you own may be shared.` or `Only documents you own may be shared.` (no `changeACL` right). |
| `404` | Not Found — `Document not found` (the object id is not in that container, X-Error-Code `7021`). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `application/xml` or `text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<createShareResponse>`

```xml
<createShareResponse>25769803777</createShareResponse>
```

#### `400` · text/plain

```text
Missing parent or child id on folder.
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Only folders you own may be shared.
```

#### `404` · text/plain

```text
Document not found
```

#### `415` · text/plain

```text
Content-Type must be text/xml or appliction/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/share" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<createShare>
  <description>Share 1</description>
  <folders>
    <folder parent="8589935540" child="8589935600" />
  </folders>
  <documents>
    <document folder="8589935540" name="file1.txt" />
  </documents>
  <users>
    <user id="12884901961" />
  </users>
</createShare>'
```

---

## GET /share <a id="getv1share"></a>

**List my shares**

Lists the shares the caller owns, each with its containers (`<folders>`), objects
(`<documents>`, an Atom feed) and recipients (`<users>`, `<groups>`). Each of these
elements appears only when it is not empty. Element names are not translated:
`folder`, `document`, `dc:folder`, `dc:document`.

Although this is a `GET`, it needs a body: any well-formed XML document (for example
`<listMyShares/>`; its content is ignored) sent with `Content-Type: application/xml`
or `text/xml`. An empty body gives `400`.

### Request

`GET https://api.cloudbackend.com/v1/share`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<listMyShares>`

```xml
<listMyShares/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The caller's shares. Without shares the list is `<listMySharesResponse><shares></shares></listMySharesResponse>`. |
| `400` | Bad Request — the body is empty or not well-formed XML. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `application/xml` or `text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listMySharesResponse>`

```xml
<listMySharesResponse>
  <shares>
    <share id="25769803777" owner="12884901960" created="2026-11-27T13:39:22Z" description="Share rest">
      <folders>
        <folder parent="8589935540" child="8589935600" name="ShareFolder1" content="" />
      </folders>
      <documents>
        <atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
          <os:totalResults>1</os:totalResults>
          <os:startIndex>0</os:startIndex>
          <os:itemsPerPage>1</os:itemsPerPage>
          <atom:entry>
            <atom:title>file1.txt</atom:title>
            <atom:published>2026-11-27T13:39:22Z</atom:published>
            <atom:updated>2026-11-27T13:39:22Z</atom:updated>
            <atom:link rel="alternate" type="text/plain" href="https://api.cloudbackend.com/v1/documents/8589935540/8589935990" length="6" stream_1_length="6" />
            <atom:id>mid:200000576@xios.xcerion.com</atom:id>
            <dc:folder>8589935540</dc:folder>
            <dc:document>8589935990</dc:document>
          </atom:entry>
        </atom:feed>
      </documents>
      <users>
        <user id="12884901961" />
      </users>
    </share>
  </shares>
</listMySharesResponse>
```

#### `400` · text/plain

```text
Malformed XML at line 1, column 1: Document is empty
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `415` · text/plain

```text
Content-Type must be text/xml or appliction/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/share" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<listMyShares/>'
```

---

## DELETE /share <a id="deletev1share"></a>

**Delete a share**

Deletes a share. The body (`Content-Type: application/xml`) names the share in
`<share id>`. Only the owner of the share may delete it. A share id that does not
exist also gives `403`.

### Request

`DELETE https://api.cloudbackend.com/v1/share`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<deleteShare>`

```xml
<deleteShare>
  <share id="{share_id}" />
</deleteShare>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Share deleted |
| `400` | Bad Request — `<share id>` missing. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the share does not exist or the caller does not own it. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `application/xml` or `text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<deleteShareResponse>`

```xml
<deleteShareResponse>OK</deleteShareResponse>
```

#### `400` · text/plain

```text
Missing share id.
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
You can only delete your own shares.
```

#### `415` · text/plain

```text
Content-Type must be text/xml or appliction/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/share" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<deleteShare>
  <share id="{share_id}" />
</deleteShare>'
```

---

## POST /listmyshare <a id="postv1listmyshare"></a>

**Get one of my shares**

Returns one share the caller owns, with its containers, objects and recipients (the
same `<share>` element as `GET /share`). The body
names the share in `<share id>`.

### Request

`POST https://api.cloudbackend.com/v1/listmyshare`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<listMyShare>`

```xml
<listMyShare>
  <share id="25769803777" />
</listMyShare>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The share |
| `400` | Bad Request — no `<share id>`, or malformed XML. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the share belongs to another identity. |
| `404` | Not Found — no share with that id. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `application/xml` or `text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listMyShareResponse>`

```xml
<listMyShareResponse>
  <share id="25769803777" owner="12884901960" created="2026-11-27T13:39:22Z" description="Share rest">
    <folders>
      <folder parent="8589935540" child="8589935600" name="ShareFolder1" content="" />
    </folders>
    <documents>
      <atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
        <os:totalResults>1</os:totalResults>
        <os:startIndex>0</os:startIndex>
        <os:itemsPerPage>1</os:itemsPerPage>
        <atom:entry>
          <atom:title>file1.txt</atom:title>
          <atom:published>2026-11-27T13:39:22Z</atom:published>
          <atom:updated>2026-11-27T13:39:22Z</atom:updated>
          <atom:link rel="alternate" type="text/plain" href="https://api.cloudbackend.com/v1/documents/8589935540/8589935990" length="6" stream_1_length="6" />
          <atom:id>mid:200000576@xios.xcerion.com</atom:id>
          <dc:folder>8589935540</dc:folder>
          <dc:document>8589935990</dc:document>
        </atom:entry>
      </atom:feed>
    </documents>
    <users>
      <user id="12884901961" />
    </users>
  </share>
</listMyShareResponse>
```

#### `400` · text/plain

```text
Missing share id.
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
You can only list your own shares.
```

#### `404` · text/plain

```text
Share not found.
```

#### `415` · text/plain

```text
Content-Type must be text/xml or appliction/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/listmyshare" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<listMyShare>
  <share id="25769803777" />
</listMyShare>'
```

---

## GET /users/{user_id}/favorites <a id="getv1usersfavorites"></a>

**List favorites**

Lists the webshares `{user_id}` follows (its favorites). The caller must be
`{user_id}`.

In each `<favorite>`, a user webshare has `sharingUserId`/`sharingUserName` and a group
webshare `sharingGroupId`/`sharingGroupName`. `access` is left out when it is `read`.
`password` is the stored webshare password only on tenants that keep webshare
passwords in clear text; otherwise it is empty.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/favorites`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The identity whose favorites these are; must be the caller. |
| `order` | query | no | string · one of `created`, `favoritename`, `sharinguserid`, `sharingusername` · default `created` | Sort order. Any other value sorts by `created`. |
| `desc` | query | no | boolean · default `False` | Sort in descending order. |
| `offset` | query | no | integer · default `0` | Number of favorites to skip. |
| `count` | query | no | integer · default `100` | Maximum number of favorites to return. |
| `webshareid` | query | no | integer | Only the favorite of this webshare. |
| `favoritename` | query | no | string | Only favorites with exactly this name. |
| `sharinguserid` | query | no | integer | Only webshares of this identity. |
| `sharingusername` | query | no | string | Only webshares of the identity with exactly this username. |
| `sharinggroupid` | query | no | integer | Only webshares of this group. |
| `sharinggroupname` | query | no | string | Only webshares of the group with exactly this name. |
| `extended` | query | no | boolean · default `False` | `true` adds the webshare's `description` and `access`, and `folder_id`/`document_id` when the webshare has exactly one item. It also leaves out favorites of blocked webshares. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of favorites |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not `{user_id}` (X-Error-Code `7001`). |
| `404` | Not Found — a numeric filter (`webshareid`, `sharinguserid`, `sharinggroupid`) is not an integer. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<favorites>`

```xml
<favorites xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
  <os:totalResults>1</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <favorite id="12" userId="12884901959" sharingUserId="12884901958" sharingUserName="sharer" webShareId="5" created="2026-06-29T13:24:26Z" name="favorite webshare 1" password="" description="" access="create" />
</favorites>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Forbidden
```

#### `404` · text/plain

```text
Wrong type on webshareid! Integer expected.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/favorites" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/favorites <a id="postv1usersfavorites"></a>

**Follow a webshare (add a favorite)**

Follows a webshare: adds it to `{user_id}`'s favorites and returns the favorite. The
caller must be `{user_id}`.

Attributes of `<favorite>`:

- `webShareId` or `webShareName` — the webshare.
- Its owner: `sharingUserId` or `sharingUsername` (lower-case `n`) for a user
  webshare, or `sharingGroupId` or `sharingGroupname` for a group webshare (by name,
  only groups of the caller's tenant).
- `name` — the favorite's name; default the webshare's name.
- `password` — for a password-protected `public` or `private` webshare, the webshare's
  password (clear text, or the hash the webshare site stores).

A webshare with visibility `invited` can only be followed with a pending invitation
(see `GET /users/{user_id}/followinvites`);
following it accepts the invitation. The favorite's access is the higher of the
webshare's access and the invitation's. Following a webshare that is already a
favorite returns the existing favorite. An `access` attribute in the request is
ignored.

The response names the shared item with `folder_id`, `document_id` and `<folder>`
(not translated). `password="true"` on `<webshare>` means the webshare has a password.
Too many wrong passwords give `429` (see Authentication).

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/favorites`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The identity whose favorites these are; must be the caller. |

#### Body

`application/xml` (required), root element `<favorite>`

```xml
<favorite webShareId="5" sharingUserId="12884901958" name="favorite webshare 1" password="pswd1pswd1pswd1pswd1" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The new (or existing) favorite |
| `400` | Bad Request — owner attributes of a user and a group webshare mixed (`Must be a user webshare`, `Must be a group webshare`), or malformed XML. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden` (the caller is not `{user_id}`), `Wrong password` (X-Error-Code `7001`) or `Missing invitation` (an `invited` webshare without a pending invitation). |
| `404` | Not Found — `Sharing owner not found!` or `WebShare not found!`. |
| `409` | Conflict — the webshare is already a favorite (rare; normally the existing favorite is returned). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `application/xml` or `text/xml`. |
| `422` | Unprocessable Content — `You must provide either 'webShareId' or 'webShareName'`, `You must provide 'sharingUsername' or 'sharingUserId'` or `You must provide 'sharingGroupname' or 'sharingGroupId'`. |
| `429` | Too Many Requests — too many wrong webshare passwords; see `Retry-After`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<favorite>`

```xml
<favorite id="14" userId="12884901959" sharingUserId="12884901958" sharingUserName="sharer" webShareId="7" created="2026-06-29T13:24:26Z" name="invitedFavorite" password="" description="ws desc 3" access="update" folder_id="8589935569" document_id="0">
  <webshare id="7" userId="12884901958" name="webshare name 3" description="ws desc 3" visibility="invited" type="" access="update" created="2026-06-29T13:20:00Z" updated="2026-06-29T13:20:00Z" password="true" createdState="existing">
    <folder name="webshare3-folder" id="8589935569" />
  </webshare>
</favorite>
```

#### `400` · text/plain

```text
Must be a user webshare
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Wrong password
```

#### `404` · text/plain

```text
WebShare not found!
```

#### `409` · text/plain

```text
The WebShare is already added as a favorite
```

#### `415` · text/plain

```text
Content-Type must be application/xml or text/xml
```

#### `422` · text/plain

```text
You must provide either 'webShareId' or 'webShareName'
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
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/favorites" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<favorite webShareId="5" sharingUserId="12884901958" name="favorite webshare 1" password="pswd1pswd1pswd1pswd1" />'
```

---

## GET /users/{user_id}/favorites/{favorite_id} <a id="getv1usersfavorite"></a>

**Get a favorite**

Returns one of `{user_id}`'s favorites with its webshare. The caller must be
`{user_id}`. The shared item is named with `folder_id`, `document_id` and `<folder>`
(not translated). When the webshare was deleted or its password changed since the
favorite was stored, `<webshare>` is replaced by `<error cause="WebShare not found"/>`
or `<error cause="Wrong password"/>`; update the password with
`PUT`.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The identity whose favorites these are; must be the caller. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The favorite |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not `{user_id}`. |
| `404` | Not Found — no such favorite. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<favorite>`

```xml
<favorite id="11" userId="12884901959" webShareId="4" description="" sharingUserId="12884901958" sharingUserName="sharer" name="readWebshare" password="" folder_id="8589935570" document_id="0">
  <webshare id="4" userId="12884901958" name="readWebshare" description="" visibility="public" type="" access="read" created="2026-06-29T13:20:00Z" updated="2026-06-29T13:20:00Z" password="" createdState="existing">
    <folder name="readWebshare" id="8589935570" />
  </webshare>
</favorite>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Forbidden
```

#### `404` · text/plain

```text
WebShare favorite not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /users/{user_id}/favorites/{favorite_id} <a id="deletev1usersfavorites"></a>

**Unfollow a webshare (remove a favorite)**

Removes a favorite: `{user_id}` stops following the webshare. The webshare and its
content are not changed. The favorite's lifestream entries are removed, and if the
favorite came from an invitation, the invitation becomes pending again (it is listed
by `GET /users/{user_id}/followinvites`).
The caller must be `{user_id}`.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The identity whose favorites these are; must be the caller. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Favorite removed |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not `{user_id}`. |
| `404` | Not Found — no such favorite. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Forbidden
```

#### `404` · text/plain

```text
Webshare favorite not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/favorites/{favorite_id} <a id="postv1usersfavorite"></a>

**Copy favorite content**

Copies containers and objects from a favorite (followed) webshare to a destination
container. The body is a `<copy destinationContainer>` element holding
`<containers><container childContainer/></containers>` and/or
`<objects><object container object/></objects>`; every item must be part of the
favorite's webshare (`403`, "Item not part of Favorite").

The caller needs write access to the destination container ("Destination folder
access denied"), which may not be encrypted ("Cannot copy to an encrypted folder").
The destination drive must not be write-locked or already over its storage quota
("Drive is write-locked.", "Drive is full: {used} is used of its {quota} storage
quota.").

**Limits.** Each object must fit within the destination drive's maximum file size
(`400`, "Source item too big for destination"). Each object and each container tree
is checked against the destination drive's storage quota before it is copied, and
refused with `403` "Destination drive does not have enough storage space for this: it
needs {size} and {free} is free." (`X-Error-Code: 7102`). The items are copied one by
one, so items listed before a refused one may already have been copied.

**Result.** Objects are copied before the response. An object with the same name in
the destination container is replaced, which needs the delete right on it
(`403 Not allowed to replace the existing document`). Each container is copied in the
background by a job: the response lists one `<job id>` per container; follow it with
`GET /jobs/{job_id}`. The caller must be
`{user_id}`.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The identity whose favorites these are; must be the caller. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |

#### Body

`application/xml` (required), root element `<copy>`

```xml
<copy destinationContainer="{container_id}">
  <containers>
    <container childContainer="{child_container_id}" />
  </containers>
</copy>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Copy done or queued; one job per copied container (an empty list when only objects were copied). |
| `400` | Bad Request — `Missing <copy> element`, `Source item too big for destination` or `You can't copy a folder into itself`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Forbidden" (the caller is not `{user_id}`), "Destination folder access denied", "Cannot copy to an encrypted folder", "Item not part of Favorite", "Not allowed to replace the existing document", "Drive is write-locked.", "Drive is full: {used} is used of its {quota} storage quota." or "Destination drive does not have enough storage space for this: it needs {size} and {free} is free." |
| `404` | Not Found — `WebShare favorite not found`, `Source document not found` or `Source folder not found`. |
| `422` | Unprocessable Content — a required attribute is missing. The texts use the internal names (`Missing 'destinationFolder' attribute on <copy/> resource` (for `destinationContainer`), `Missing 'childFolder' attribute on <folder/> resource`, `Missing 'document' attribute on <document/> resource`, `Missing 'folder' attribute on <document/> resource`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |
| `503` | Service Unavailable — a container copy could not be queued. |

#### `200` · application/xml · `<jobs>`

```xml
<jobs><job id="ZMAWS27AKBW4"/></jobs>
```

#### `400` · text/plain

```text
Source item too big for destination
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Item not part of Favorite
```

#### `404` · text/plain

```text
Source folder not found
```

#### `422` · text/plain

```text
Missing 'destinationFolder' attribute on <copy/> resource
```

#### `500` · text/plain

```text
Server Error #we
```

#### `503` · text/plain

```text
The copy could not be queued, try again later
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<copy destinationContainer="{container_id}">
  <containers>
    <container childContainer="{child_container_id}" />
  </containers>
</copy>'
```

---

## PUT /users/{user_id}/favorites/{favorite_id} <a id="putv1usersfavorite"></a>

**Update a favorite**

Renames a favorite or updates the webshare password stored with it (for example after
the webshare's owner changed it). Empty attributes are ignored; at least one of
`name` and `password` must be set. The caller must be `{user_id}`.

### Request

`PUT https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The identity whose favorites these are; must be the caller. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |

#### Body

`application/xml` (required), root element `<favorite>`

```xml
<favorite name="{new_name}" password="{password}" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Favorite updated |
| `400` | Bad Request — neither `name` nor `password` is set. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not `{user_id}`. |
| `404` | Not Found — no such favorite. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Nothing to update
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Forbidden
```

#### `404` · text/plain

```text
WebShare favorite not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<favorite name="{new_name}" password="{password}" />'
```

---

## GET /users/{user_id}/favorites/{favorite_id}/webshare <a id="getv1usersfavoriteswebshare"></a>

**List the root of a favorite webshare**

Lists the root of the favorite's webshare (or returns the shared object) as an Atom
feed (`Content-Type: application/atom+xml`). Same as
`GET /users/{user_id}/favorites/{favorite_id}/webshare/{webshare_path}`
with an empty path, with the same query parameters. The caller must be `{user_id}`.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/webshare`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The identity whose favorites these are; must be the caller. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |
| `order` | query | no | string · one of `title`, `size`, `created`, `updated` · default `title` | Sort order. |
| `desc` | query | no | boolean · default `False` | Sort in descending order. |
| `deleted` | query | no | boolean · default `False` | List deleted items. |
| `query` | query | no | string | Filter text. |
| `offset` | query | no | integer · default `0` | Number of entries to skip. |
| `count` | query | no | integer · default `100` | Maximum number of entries; more than 1000 gives `400 'count' must be less than 1000`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Webshare root listing |
| `400` | Bad Request — `count` above 1000. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden` (the caller is not `{user_id}`) or `You need to provide a valid password to access this webshare` (the stored password is no longer valid). |
| `404` | Not Found — no such favorite. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/atom+xml · `<feed>`

```text
<atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
  <os:totalResults>0</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <atom:link rel="self" href="" />
  <atom:author>
    <atom:name>sharer</atom:name>
    <atom:uri></atom:uri>
  </atom:author>
  <atom:id></atom:id>
  <atom:title>readWebshare</atom:title>
  <atom:updated></atom:updated>
  <atom:published></atom:published>
  <atom:summary />
  <dc:resourceFolder>8589935570</dc:resourceFolder>
  <dc:webshare id="4" access="read" name="readWebshare" description="" />
</atom:feed>
```

#### `400` · text/plain

```text
'count' must be less than 1000
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Forbidden
```

#### `404` · text/plain

```text
WebShare favorite not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/webshare" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/favorites/{favorite_id}/webshare <a id="postv1usersfavoriteswebshare"></a>

**Create a container in a favorite webshare**

Creates a child container named `childName` in the container `containerId` of the
favorite's webshare (inbound sharing). The webshare's access must be `create`,
`createonly` or `update`. The caller must be `{user_id}`. The body may also use the
names `<newFolder folderId childName/>`. Returns the new container's id in
`<newFolderId>`.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/webshare`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The identity whose favorites these are; must be the caller. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |

#### Body

`application/xml` (required), root element `<newContainer>`

```xml
<newContainer containerId="8589935569" childName="childContainer" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Container created |
| `400` | Bad Request — `No folder id given.` or `No ChildFolderName could be found.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `This webshare is not set to inbound sharing` (access `read`) or `Forbidden` (the caller is not `{user_id}`). |
| `404` | Not Found — no such favorite. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<newFolderId>`

```xml
<newFolderId>8589935601</newFolderId>
```

#### `400` · text/plain

```text
No folder id given.
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
This webshare is not set to inbound sharing
```

#### `404` · text/plain

```text
WebShare favorite not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/webshare" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<newContainer containerId="8589935569" childName="childContainer" />'
```

---

## GET /userlink <a id="getv1userlink"></a>

**List user links**

Lists the caller's user links (download links for single objects; see
`POST /userlink`). Expired and used-up links
are still listed. Although this is a `GET` without a body, it needs
`Content-Type: application/xml` or `text/xml`.

### Request

`GET https://api.cloudbackend.com/v1/userlink`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of user links |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `application/xml` or `text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listUserLinksResponse>`

```xml
<listUserLinksResponse>
  <userLinks>
    <userLink id="3" folderId="8589935539" documentId="8589935990" expires="2027-01-07T10:00:00Z" maxRequests="9" username="" xiosPath="" />
  </userLinks>
</listUserLinksResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `415` · text/plain

```text
Content-Type must be text/xml or appliction/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/userlink" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /userlink <a id="postv1userlink"></a>

**Create a user link**

Creates a download link for one object the caller owns (needs the `changeACL` right):
`GET /links/{user_id}/{link_id}`, which needs
no login. Elements of the body:

- `<folder id="…"/>` — the object's container. Required.
- `<document id="…"/>` or `<document>{name}</document>` — the object. Required.
- `<validity>` — seconds until the link expires; default 30 days.
- `<maxRequests>` — number of downloads allowed; default unlimited
  (`9223372036854775807`).
- `<username>` and `<password>` — optional; the link then needs these as HTTP Digest
  credentials.
- `<xiosPath>` — optional text, stored and returned only.

The link stops working after `expires` or when its request budget is used up. This
path is not translated from the public names: write `<folder>` and `<document>`
(with `<container>` the call answers `400 Missing folder id.`). The response uses
`folderId` and `documentId`.

### Request

`POST https://api.cloudbackend.com/v1/userlink`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<createUserLink>`

```xml
<createUserLink>
  <folder id="8589935539" />
  <document>report.pdf</document>
  <validity>86400</validity>
  <maxRequests>10</maxRequests>
</createUserLink>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | User link created |
| `400` | Bad Request — `Missing folder id.`, `Bad folder id.`, `Failed to get document id or document name.` or `Bad document id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller lacks the `changeACL` right on the object. |
| `404` | Not Found — no object with that name in the container. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `application/xml` or `text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<createUserLinkResponse>`

```xml
<createUserLinkResponse>
  <userLink id="3" folderId="8589935539" documentId="8589935990" expires="2026-12-09T10:00:00Z" maxRequests="10" username="" xiosPath="" />
</createUserLinkResponse>
```

#### `400` · text/plain

```text
Missing folder id.
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Only documents you own may be published.
```

#### `404` · text/plain

```text
Document not found.
```

#### `415` · text/plain

```text
Content-Type must be text/xml or appliction/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/userlink" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<createUserLink>
  <folder id="8589935539" />
  <document>report.pdf</document>
  <validity>86400</validity>
  <maxRequests>10</maxRequests>
</createUserLink>'
```

---

## DELETE /userlink <a id="deletev1userlink"></a>

**Delete a user link**

Deletes one of the caller's user links, named in `<link id>`.

### Request

`DELETE https://api.cloudbackend.com/v1/userlink`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<deleteUserLink>`

```xml
<deleteUserLink>
  <link id="{link_id}" />
</deleteUserLink>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Link deleted |
| `400` | Bad Request — no `<link id>`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — the caller has no link with that id. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `application/xml` or `text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<deleteUserLinkResponse>`

```xml
<deleteUserLinkResponse>OK</deleteUserLinkResponse>
```

#### `400` · text/plain

```text
missing linkId parameter
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
User Link does not exist.
```

#### `415` · text/plain

```text
Content-Type must be text/xml or appliction/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/userlink" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<deleteUserLink>
  <link id="{link_id}" />
</deleteUserLink>'
```

---

## GET /users/{user_id}/favorites/{favorite_id}/webshare/{webshare_path} <a id="getv1usersfavoriteswebsharepath"></a>

**Browse favorite webshare**

Optional query params that are used if it's a container. If it's a file, only "s" is used. If it's a container, this API will list the container, else this API will download the file.

A file is sent with `ETag: "<id>"` (the ETag that conditional writes compare
against; `W/"<id>"` when nginx compressed the response) and `Last-Modified`. A
matching `If-None-Match` (the weak form is accepted) answers `304 Not Modified`.

To write a stream, rename or delete an object through this URL, see `POST` (with
`?s=`), `PUT` and `DELETE` on the same path.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/webshare/{webshare_path}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer |  |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |
| `webshare_path` | path | yes | string |  |
| `order` | query | no | string | title or size or created or updated |
| `desc` | query | no | string | true or false |
| `deleted` | query | no | string | true or false |
| `query` | query | no | string | any string |
| `offset` | query | no | string | integer |
| `count` | query | no | string | integer; more than 1000 gives `400 'count' must be less than 1000` |
| `s` | query | no | string | stream id |
| `download` | query | no | string | 0 or 1 |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Successful response |
| `304` | Not Modified — `If-None-Match` matches the file's current ETag. |
| `400` | Bad Request |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<feed>`

```xml
<atom:feed xmlns:atom="http://www.w3.org/2005/Atom"
  xmlns:dc="http://xcerion.com/directory.xsd"
  xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
  <os:totalResults>0</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <!-- zero or more atom:entry elements -->
</atom:feed>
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
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/webshare/{webshare_path}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/favorites/{favorite_id}/webshare/{webshare_path} <a id="postv1usersfavoriteswebsharepath"></a>

**Write an object stream through a favorited webshare**

Writes one stream of the object at `{webshare_path}` in the favorited webshare.

**Who may write.** The caller must be logged in as `{user_id}`. The favorite's
webshare must have visibility `private` or `invited`, and the higher of the
webshare's and the favorite's access must be `update`; otherwise `403` ("This
webshareFavorite is not set to update sharing", checked before the path, so for
any path). For a password-protected webshare, the password stored with the
favorite must still be valid (`403`, "You need to provide a valid password to
access this webshare"); no password is sent with the request.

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

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/webshare/{webshare_path}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity that follows the webshare. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |
| `webshare_path` | path | yes | string | Object inside the favorited webshare, URL-encoded; may span several segments (`sub1/doc1.txt`). |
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
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — caller is not `{user_id}`, "This webshareFavorite is not set to update sharing", or "You need to provide a valid password to access this webshare", "Drive is write-locked." or "Drive is full: {used} is used of its {quota} storage quota.". |
| `404` | Not Found — "WebShare favorite not found", "Path not found in webshare", "Folder '…' not found", "Document '…' not found", "Path is not a document" (the path names a container), or "The given folder is not part of this webshareFavorite". |
| `411` | Length Required — the upload has no `Content-Length` header. |
| `412` | Precondition Failed — "Stream modified". The `If-Match` tag is not the stream's current ETag (or the stream does not exist), or `If-None-Match` `*` found an existing stream. Nothing is written. |
| `413` | Request Entity Too Large — "Request Entity Too Large."; the body exceeds the drive's maximum file size. |
| `415` | Unsupported Media Type — the `Content-Type` is not `application/octet-stream`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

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

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
This webshareFavorite is not set to update sharing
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

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/webshare/{webshare_path}?s={s}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "If-None-Match: {if-none-match}" \
  -H "Content-Type: application/octet-stream; charset=utf-8" \
  -d 'New content of stream 2'
```

---

## PUT /users/{user_id}/favorites/{favorite_id}/webshare/{webshare_path} <a id="putv1usersfavoriteswebsharepath"></a>

**Rename an object through a favorited webshare**

Renames the object at `{webshare_path}` and returns its Atom entry. The body is
`<renameDocument newName="…"/>`; `<renameObject newName="…"/>` is accepted too.
A missing or empty `newName` gives `400` ("Missing newName entry"). Needs the
same access as a stream write (`POST` with `?s=` on this URL); the rename is
made on behalf of the webshare's owner.

### Request

`PUT https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/webshare/{webshare_path}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity that follows the webshare. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |
| `webshare_path` | path | yes | string | Object inside the favorited webshare, URL-encoded; may span several segments (`sub1/doc1.txt`). |

#### Body

`application/xml` (required), root element `<renameDocument>`

```xml
<renameDocument newName="doc3 renamed.txt"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom entry of the renamed object |
| `400` | Bad Request — malformed XML, or `Missing newName entry` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — caller is not `{user_id}`, "This webshareFavorite is not set to update sharing", or "You need to provide a valid password to access this webshare". |
| `404` | Not Found — "WebShare favorite not found", "Path not found in webshare", "Folder '…' not found", "Document '…' not found", "Path is not a document" (the path names a container), or "The given folder is not part of this webshareFavorite". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>doc3 renamed.txt</atom:title>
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
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
This webshareFavorite is not set to update sharing
```

#### `404` · text/plain

```text
Path is not a document
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/webshare/{webshare_path}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<renameDocument newName="doc3 renamed.txt"/>'
```

---

## DELETE /users/{user_id}/favorites/{favorite_id}/webshare/{webshare_path} <a id="deletev1usersfavoriteswebsharepath"></a>

**Delete an object through a favorited webshare**

Deletes the object at `{webshare_path}` the same way as
`DELETE /users/{user_id}/favorites/{favorite_id}/{container_id}/objects/{object_id}`,
on behalf of the webshare's owner. Needs the same access as a stream write
(`POST` with `?s=` on this URL). No request body; the answer is
`204 No Content`.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/webshare/{webshare_path}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity that follows the webshare. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |
| `webshare_path` | path | yes | string | Object inside the favorited webshare, URL-encoded; may span several segments (`sub1/doc1.txt`). |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Object deleted. No response body. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — caller is not `{user_id}`, "This webshareFavorite is not set to update sharing", or "You need to provide a valid password to access this webshare". |
| `404` | Not Found — "WebShare favorite not found", "Path not found in webshare", "Folder '…' not found", "Document '…' not found", "Path is not a document" (the path names a container), or "The given folder is not part of this webshareFavorite". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
This webshareFavorite is not set to update sharing
```

#### `404` · text/plain

```text
Path is not a document
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/webshare/{webshare_path}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/favorites/{favorite_id}/{container_id} <a id="postv1usersfavoritecontainer"></a>

**Upload file to favorite**

Uploads a file into a container of a webshare favorite (a webshare of another
identity that `{user_id}` follows). The caller must be `{user_id}`, and the
favorite's webshare must allow inbound uploads (access `create`, `createonly` or
`update`); otherwise `403`.

Send the file as `multipart/form-data` with a `Content-Length` header. The file
name is taken from the multipart part, or from the `X-File-Name` header. Optional
`Created-Date` / `Modified-Date` headers (HTTP date) and `Created-TimeZone` /
`Modified-TimeZone` set the object's client timestamps.

The `Relative-Path` header (or the `relative_path` query parameter) only affects
the `href` of the returned entry: it is appended to the favorite's `webshare/`
URL.

Example: `curl -u user:pass https://api.cloudbackend.com/v1/users/12345678/favorites/12/89101112 -F "file=@file.json;type=application/json"`

The response is the Atom entry of the new object.

Because this URL contains no `container`/`object` word, the response uses the
established element names `<dc:folder>` and `<dc:document>` for the container and
object ids.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/{container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity that follows the webshare. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |
| `container_id` | path | yes | integer | Container inside the favorite's webshare that receives the file. |
| `relative_path` | query | no | string | Path below the favorite's webshare root, used only to build the `href` of the returned entry. Ignored when the `Relative-Path` header is sent. |
| `Relative-Path` | header | no | string | Same as the `relative_path` query parameter; takes precedence over it. |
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
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — caller is not `{user_id}`, webshare password no longer valid, or `This webshare is not set to inbound sharing` |
| `404` | Not Found — `WebShare favorite not found`, or the container is not part of the favorite |
| `411` | Length Required — the upload has no `Content-Length` header. |
| `413` | Payload Too Large — `Request Entity Too Large.` |
| `415` | Unsupported Media Type — body is not `multipart/form-data` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>new file1.txt</atom:title>
  <atom:published>2026-06-29T13:24:26Z</atom:published>
  <atom:updated>2026-06-29T13:24:26Z</atom:updated>
  <atom:link rel="enclosure" type="text/plain; charset=ISO-8859-1" href="{object_url}" length="31" stream_1_length="31"/>
  <atom:id>mid:200000576@xios.xcerion.com</atom:id>
  <dc:folder>8589935569</dc:folder>
  <dc:document>8589935990</dc:document>
</atom:entry>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `411` · text/plain

```text
Missing Content-Length header.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/{container_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Relative-Path: {relative-path}" \
  -H "X-File-Name: {x-file-name}" \
  -H "Created-Date: {created-date}" \
  -H "Modified-Date: {modified-date}" \
  -H "Created-TimeZone: {created-timezone}" \
  -H "Modified-TimeZone: {modified-timezone}" \
  -H "Content-Type: multipart/form-data; charset=utf-8"
```

---

## DELETE /users/{user_id}/favorites/{favorite_id}/{container_id}/containers/{child_container_id} <a id="deletev1usersfavoritescontainers"></a>

**Delete container in favorite**

Deletes (moves to the trash) a child container inside a webshare favorite. The
caller must be `{user_id}`, and the favorite's webshare must grant `update`
access; otherwise `403`. A deleted container can be brought back with `POST` on
the same URL.

No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/{container_id}/containers/{child_container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity that follows the webshare. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |
| `container_id` | path | yes | integer | Parent container inside the favorite's webshare. |
| `child_container_id` | path | yes | integer | The container to delete. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Container deleted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — caller is not `{user_id}`, or `This webshareFavorite is not set to update sharing` |
| `404` | Not Found — `WebShare favorite not found` or `The given folder is not part of this webshareFavorite` |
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
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/{container_id}/containers/{child_container_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/favorites/{favorite_id}/{container_id}/containers/{child_container_id} <a id="postv1usersfavoritescontainers"></a>

**Restore container in favorite**

Restores a deleted child container inside a webshare favorite (see `DELETE` on
the same URL) under the name given in `newName`. The caller must be `{user_id}`,
and the favorite's webshare must grant `update` access.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/{container_id}/containers/{child_container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity that follows the webshare. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |
| `container_id` | path | yes | integer | Parent container inside the favorite's webshare. |
| `child_container_id` | path | yes | integer | The deleted container to restore. |

#### Body

`application/xml` (required), root element `<restoreContainer>`

```xml
<restoreContainer newName="Restored folder name 1"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `202` | Container restored (empty body) |
| `400` | Bad Request — malformed XML |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — caller is not `{user_id}`, or the favorite does not grant `update` access |
| `404` | Not Found — favorite or container not found |
| `422` | Unprocessable Entity — `Missing 'newName' attribute` |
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
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/{container_id}/containers/{child_container_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<restoreContainer newName="Restored folder name 1"/>'
```

---

## PUT /users/{user_id}/favorites/{favorite_id}/{container_id}/containers/{child_container_id} <a id="putv1usersfavoritescontainers"></a>

**Rename container in favorite**

Renames a child container inside a webshare favorite. The caller must be
`{user_id}`, and the favorite's webshare must grant `update` access.

### Request

`PUT https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/{container_id}/containers/{child_container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity that follows the webshare. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |
| `container_id` | path | yes | integer | Parent container inside the favorite's webshare. |
| `child_container_id` | path | yes | integer | The container to rename. |

#### Body

`application/xml` (required), root element `<renameContainer>`

```xml
<renameContainer newName="Renamed Folder 1"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Container renamed |
| `400` | Bad Request — malformed XML, `Missing newName entry` or `Must have a name` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — caller is not `{user_id}`, or `This webshareFavorite is not set to update sharing` |
| `404` | Not Found — favorite or container not found |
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
curl -X PUT "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/{container_id}/containers/{child_container_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<renameContainer newName="Renamed Folder 1"/>'
```

---

## DELETE /users/{user_id}/favorites/{favorite_id}/{container_id}/objects/{object_id} <a id="deletev1usersfavoritesobjects"></a>

**Delete object in favorite**

Deletes (moves to the trash) an object inside a webshare favorite. The caller
must be `{user_id}`, and the favorite's webshare must grant `update` access;
otherwise `403`. A deleted object can be brought back with `POST` on the same
URL.

No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/{container_id}/objects/{object_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity that follows the webshare. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | integer | The object to delete. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Object deleted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — caller is not `{user_id}`, or `This webshareFavorite is not set to update sharing` |
| `404` | Not Found — favorite, container or object not found |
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
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/{container_id}/objects/{object_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/favorites/{favorite_id}/{container_id}/objects/{object_id} <a id="postv1usersfavoritesobjects"></a>

**Restore object in favorite**

Restores a deleted object, or writes one stream of an object, inside a webshare
favorite. The caller must be `{user_id}`.

- **Without `s`**: restores a deleted object (see `DELETE` on the same URL)
  under the name given in `newName` (`<restoreObject newName="…"/>`), and returns
  its Atom entry.
- **With `?s={stream_id}`**: writes that stream of the object in place. The object
  keeps its id and its other streams, and a stream id the object does not have
  yet is created. The body is the raw stream content, sent with
  `Content-Type: application/octet-stream` (any other type gives `415`) and a
  `Content-Length` header (`411` without it, `413` when the drive's maximum file
  size is exceeded). The favorite's webshare must have visibility `private` or
  `invited`, and the higher of the webshare's and the favorite's access must be
  `update` (`403`, "This webshareFavorite is not set to update sharing"). For a
  password-protected webshare, the password stored with the favorite must still
  be valid (`403`, "You need to provide a valid password to access this
  webshare"). These checks, and that the container is part of the webshare and
  holds the object (`404`), come before `s` is checked: `s` must be from 1 to
  32768 (`400`, "'s' must be a stream id from 1 to 32768"). A write-locked or
  full drive gives `403`. The response is the object's Atom entry with its
  updated stream lengths, and the new ETag of the stream in the `ETag` header.
  The same write is available by path, through
  `POST /users/{user_id}/favorites/{favorite_id}/webshare/{webshare_path}`.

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

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/{container_id}/objects/{object_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity that follows the webshare. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | integer | The deleted object to restore, or the object whose stream is written. |
| `s` | query | no | integer | Stream id to write (1 is the main stream). When given, the body is the raw stream content instead of `<restoreObject>`. |
| `If-Match` | header | no | string | Write only if the stream's current ETag is this one, e.g. `"200000577"`. Exactly one entity tag; the weak form `W/"200000577"` counts as the same tag. `*` or a list of tags is refused (`400`). |
| `If-None-Match` | header | no | string · one of `*` | Only `*` — write only if the stream does not exist yet. Any other value is refused (`400`). |

#### Body

`application/octet-stream` (required)

`application/xml` (required), root element `<restoreObject>`

```xml
<restoreObject newName="restored file1.txt"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom entry of the restored object, or with `s` of the object whose stream was written |
| `400` | Bad Request — malformed XML, `Missing newName entry` or `Must have a name`; with `s`, "'s' must be a stream id from 1 to 32768", "If-Match must be one entity tag", "If-None-Match must be *" or "Use either If-Match or If-None-Match". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — caller is not `{user_id}`; with `s`, also `This webshareFavorite is not set to update sharing`, `You need to provide a valid password to access this webshare`, `Drive is write-locked.` or `Drive is full: {used} is used of its {quota} storage quota.` |
| `404` | Not Found — object not found, "WebShare favorite not found", "The given folder is not part of this webshareFavorite", "Document not found" or "Folder not found." |
| `411` | Length Required — with `s`, "Missing Content-Length header." |
| `412` | With `s` only. Precondition Failed — "Stream modified". The `If-Match` tag is not the stream's current ETag (or the stream does not exist), or `If-None-Match` `*` found an existing stream. Nothing is written. |
| `413` | Request Entity Too Large — with `s`, the content exceeds the drive's maximum file size. |
| `415` | Unsupported Media Type — with `s`, the `Content-Type` is not `application/octet-stream`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>restored file1.txt</atom:title>
  <atom:published>2026-06-29T13:24:26Z</atom:published>
  <atom:updated>2026-06-29T13:30:02Z</atom:updated>
  <atom:link rel="alternate" type="text/plain; charset=ISO-8859-1" href="{object_url}" length="31" stream_1_length="31"/>
  <atom:id>mid:200000576@xios.xcerion.com</atom:id>
  <dc:container>8589935569</dc:container>
  <dc:object>8589935990</dc:object>
</atom:entry>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `411` · text/plain

```text
Missing Content-Length header.
```

#### `412` · text/plain

```text
Stream modified
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/{container_id}/objects/{object_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "If-None-Match: {if-none-match}" \
  -H "Content-Type: application/octet-stream; charset=utf-8"
```

---

## PUT /users/{user_id}/favorites/{favorite_id}/{container_id}/objects/{object_id} <a id="putv1usersfavoritesobjects"></a>

**Rename object in favorite**

Renames an object inside a webshare favorite and returns its Atom entry. The
caller must be `{user_id}`, and the favorite's webshare must grant `update`
access.

### Request

`PUT https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/{container_id}/objects/{object_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity that follows the webshare. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | integer | The object to rename. |

#### Body

`application/xml` (required), root element `<renameObject>`

```xml
<renameObject newName="renamed file1.txt"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom entry of the renamed object |
| `400` | Bad Request — malformed XML, `Missing newName entry` or `Must have a name` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — caller is not `{user_id}`, or `This webshareFavorite is not set to update sharing` |
| `404` | Not Found — favorite, container or object not found |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>renamed file1.txt</atom:title>
  <atom:published>2026-06-29T13:24:26Z</atom:published>
  <atom:updated>2026-06-29T13:28:40Z</atom:updated>
  <atom:link rel="alternate" type="text/plain; charset=ISO-8859-1" href="{object_url}" length="31" stream_1_length="31"/>
  <atom:id>mid:200000576@xios.xcerion.com</atom:id>
  <dc:container>8589935569</dc:container>
  <dc:object>8589935990</dc:object>
</atom:entry>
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
curl -X PUT "https://api.cloudbackend.com/v1/users/{user_id}/favorites/{favorite_id}/{container_id}/objects/{object_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<renameObject newName="renamed file1.txt"/>'
```

---

## GET /users/{user_id}/followinvites <a id="getv1usersfollowinvites"></a>

**List follow invites**

Lists the webshare invitations that `{user_id}` has received and not yet acted
on (see `POST /webshares/invite/{user_id}`). The caller must be `{user_id}`.

Each `<invited>` element gives the invite `id`, the invited `userId` and/or
`email`, the `access` level when it is not read-only, the sharing identity
(`sharingUserId` / `sharingUsername`, or `sharingGroupId` / `sharingGroupname`
for a group webshare), `webShareName`, `webShareId`, `created`, and the webshare
`password` when one was passed with the invitation.

To decline an invitation use `DELETE /users/{user_id}/followinvites/{invite_id}`.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/followinvites`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The invited identity; must be the caller. |
| `sharinguserid` | query | no | integer · default `0` | Only list invitations from this sharing user id. `0` lists all. A non-numeric value gives `404`. |
| `order` | query | no | string · one of `created`, `name`, `sharinguserid`, `sharingusername` · default `created` | Sort field (`name` is the webshare name). Any other value sorts by `created`. |
| `desc` | query | no | boolean · default `False` | `true` sorts in descending order. |
| `offset` | query | no | integer · default `0` | Index of the first entry to return (number of entries to skip). |
| `count` | query | no | integer · default `100` | Maximum number of invitations to return. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Received invitations |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not `{user_id}` |
| `404` | Not Found — `Wrong type on sharinguserid! Integer expected.` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<followinvites>`

```xml
<followinvites xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
  <os:totalResults>1</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <invited id="30" userId="12884901959" email="follower@example.com" access="update" sharingUserId="12884901958" sharingUsername="sharer" webShareName="webshare name 3" webShareId="5" created="2026-06-29T13:24:26Z"/>
</followinvites>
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
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/followinvites" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /users/{user_id}/followinvites/{invite_id} <a id="deletev1usersfollowinvites"></a>

**Decline follow invite**

Declines (deletes) a webshare invitation that `{user_id}` has received. The
caller must be `{user_id}`. `{invite_id}` is the `id` of an `<invited>` element
from `GET /users/{user_id}/followinvites`.

No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/followinvites/{invite_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The invited identity; must be the caller. |
| `invite_id` | path | yes | integer | Id of the invitation. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Invitation declined |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not `{user_id}`. |
| `404` | Not Found — no such invitation. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Forbidden
```

#### `404` · text/plain

```text
Webshare invite not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/followinvites/{invite_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /users/{user_id}/xtenant <a id="getv1usersxtenant"></a>

**List cross-tenant grants**

Lists the cross-tenant grants the caller has given. A grant lets an identity
(`usingUserId`) that reaches this tenant with the `xtenant` request header use one
of the caller's containers or objects.

`resourceKind` is `folder-recursively` (a container and everything below it),
`folder` (one container and the objects in it) or `document` (one object);
`resourceId` is the container or object id. `read`, `write` and `delete` are `1` or
`0`.

`{user_id}` must be the logged-in identity (`403` otherwise). No request body.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/xtenant`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Grants (zero or more) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `{user_id}` is not the logged-in identity |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<xtenantResources>`

```xml
<xtenantResources>
  <xtenantResource id='1' givingUserId='{user_id}' resourceId='{container_id}' usingUserId='{using_user_id}' read='1' write='0' delete='0' resourceKind='folder-recursively'/>
  <xtenantResource id='2' givingUserId='{user_id}' resourceId='{object_id}' usingUserId='{using_user_id}' read='1' write='0' delete='0' resourceKind='document'/>
</xtenantResources>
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
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/xtenant" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/xtenant <a id="postv1usersxtenant"></a>

**Grant cross-tenant access**

Gives an identity cross-tenant access to one of the caller's containers or objects.
The body is an `<xtenantResource>` with the attributes `resourceKind`
(`folder-recursively`, `folder` or `document`), `resourceId` (container or object
id), `usingUserId` (identity that gets access) and the optional rights `read`,
`write` and `delete` (`1`/`0`, default `0`).

`usingUserId` is an identity **of this tenant**. Identities of other tenants act as it
when they send `xtenant: {this tenant's name}`, through a mapping made with
`/users/{user_id}/xtenantmappings`
or by having the same username and password. A grant never gives more than the
granting identity has: the rights are checked against the granter's own access at
the time of each request. `folder` covers the container and the objects directly in
it, `folder-recursively` also everything below it, `document` one object. The server
does not check `resourceId` or `usingUserId` when the grant is stored.

`{user_id}` must be the logged-in identity (`403` otherwise). The response has
`Content-Type: application/xml` and an empty body.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/xtenant`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity, which gives the access. |

#### Body

`application/xml` (required), root element `<xtenantResource>`

```xml
<xtenantResource resourceKind="folder-recursively" resourceId="{container_id}" usingUserId="{using_user_id}" read="1" write="0" delete="0" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Grant added |
| `400` | Bad Request — `Missing @resourceId`, `Missing @usingUserId` or `Missing @resourceKind`, or malformed XML |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `{user_id}` is not the logged-in identity |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `application/xml` or `text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Missing @resourceKind
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `415` · text/plain

```text
Content-Type must be application/xml or text/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/xtenant" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<xtenantResource resourceKind="folder-recursively" resourceId="{container_id}" usingUserId="{using_user_id}" read="1" write="0" delete="0" />'
```

---

## DELETE /users/{user_id}/xtenant <a id="deletev1usersxtenant"></a>

**Remove cross-tenant grants**

Removes grants the caller has given. Use one query parameter: `all=1` removes every
grant, `usingUserId` removes all grants to that identity, `id` removes one grant.
Without any of them nothing is removed (still `200`).

`{user_id}` must be the logged-in identity (`403` otherwise). No request body. The
response has no body.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/xtenant`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity. |
| `all` | query | no | boolean | `1`/`true` removes all grants of the caller. |
| `usingUserId` | query | no | integer | Remove all grants to this identity. |
| `id` | query | no | integer | Remove the grant with this `id`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Grants removed |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `{user_id}` is not the logged-in identity |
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
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/xtenant" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /availableshares <a id="getv1availableshares"></a>

**List available shares**

Lists all shares available to the caller (shared with the caller directly or with one
of the caller's contact groups), each with its containers (`<folders>`) and objects
(`<documents>`). Recipients are not listed. Without shares the list is
`<listAvailableSharesResponse><shares></shares></listAvailableSharesResponse>`.

Although this is a `GET` without a body, it needs `Content-Type: application/xml` or
`text/xml`.

### Request

`GET https://api.cloudbackend.com/v1/availableshares`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Available shares |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `application/xml` or `text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listAvailableSharesResponse>`

```xml
<listAvailableSharesResponse>
  <shares>
    <share id="{share_id}" owner="{user_id}" created="{datetime}" description="Share 1">
      <folders>
        <folder parent="{container_id}" child="{container_id}" name="ShareFolder1" content=""/>
        <folder parent="{container_id}" child="{container_id}" name="ShareFolder2" content=""/>
        <folder parent="{container_id}" child="{container_id}" name="ShareFolder3" content=""/>
      </folders>
      <documents>
        <atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:os="http://a9.com/-/spec/opensearch/1.1/" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:ni="http://xcerion.com/noindex.xsd">
          <os:totalResults>3</os:totalResults>
          <os:startIndex>0</os:startIndex>
          <os:itemsPerPage>3</os:itemsPerPage>
          <atom:entry>
            <atom:title>file1.txt</atom:title>
            <atom:published>{datetime}</atom:published>
            <atom:updated>{datetime}</atom:updated>
            <atom:link rel="alternate" type="text/plain" href="https://api.cloudbackend.com/v1/documents/{container_id}/{object_id}" length="6" stream_1_length="6"/>
            <atom:id>mid:1000005a9@xios.xcerion.com</atom:id>
            <dc:folder>{container_id}</dc:folder>
            <dc:document>{object_id}</dc:document>
          </atom:entry>
          <atom:entry>
            <atom:title>file2.txt</atom:title>
            <atom:published>{datetime}</atom:published>
            <atom:updated>{datetime}</atom:updated>
            <atom:link rel="alternate" type="text/plain" href="https://api.cloudbackend.com/v1/documents/{container_id}/{object_id}" length="6" stream_1_length="6"/>
            <atom:id>mid:1000005aa@xios.xcerion.com</atom:id>
            <dc:folder>{container_id}</dc:folder>
            <dc:document>{object_id}</dc:document>
          </atom:entry>
          <atom:entry>
            <atom:title>file3.txt</atom:title>
            <atom:published>{datetime}</atom:published>
            <atom:updated>{datetime}</atom:updated>
            <atom:link rel="alternate" type="text/plain" href="https://api.cloudbackend.com/v1/documents/{container_id}/{object_id}" length="6" stream_1_length="6"/>
            <atom:id>mid:1000005ab@xios.xcerion.com</atom:id>
            <dc:folder>{container_id}</dc:folder>
            <dc:document>{object_id}</dc:document>
          </atom:entry>
        </atom:feed>
      </documents>
    </share>
    <share id="{share_id}" owner="{user_id}" created="{datetime}" description="Share 2">
      <folders>
        <folder parent="{container_id}" child="{container_id}" name="ShareFolder3" content=""/>
      </folders>
      <documents>
        <atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:os="http://a9.com/-/spec/opensearch/1.1/" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:ni="http://xcerion.com/noindex.xsd">
          <os:totalResults>1</os:totalResults>
          <os:startIndex>0</os:startIndex>
          <os:itemsPerPage>1</os:itemsPerPage>
          <atom:entry>
            <atom:title>file3.txt</atom:title>
            <atom:published>{datetime}</atom:published>
            <atom:updated>{datetime}</atom:updated>
            <atom:link rel="alternate" type="text/plain" href="https://api.cloudbackend.com/v1/documents/{container_id}/{object_id}" length="6" stream_1_length="6"/>
            <atom:id>mid:1000005ab@xios.xcerion.com</atom:id>
            <dc:folder>{container_id}</dc:folder>
            <dc:document>{object_id}</dc:document>
          </atom:entry>
        </atom:feed>
      </documents>
    </share>
  </shares>
</listAvailableSharesResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `415` · text/plain

```text
Content-Type must be text/xml or appliction/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/availableshares" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /sharelist <a id="getv1sharelist"></a>

**Get a share available to you**

Returns one share that is available to the caller (shared with the caller directly
or with one of the caller's contact groups), with its containers (`<folders>`) and
objects (`<documents>`). Unlike
`POST /listmyshare`, recipients are not
listed. Shares the caller owns are found here only when they are also shared with the
caller.

Although this is a `GET` without a body, it needs `Content-Type: application/xml` or
`text/xml`.

### Request

`GET https://api.cloudbackend.com/v1/sharelist`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `shareid` | query | yes | integer | Share to describe. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Share details |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — no share with that id is available to the caller. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `application/xml` or `text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listShareResponse>`

```xml
<listShareResponse>
  <share id="{share_id}" owner="{user_id}" created="{datetime}" description="Share 1">
    <folders>
      <folder parent="{container_id}" child="{container_id}" name="ShareFolder1" content=""/>
      <folder parent="{container_id}" child="{container_id}" name="ShareFolder2" content=""/>
      <folder parent="{container_id}" child="{container_id}" name="ShareFolder3" content=""/>
    </folders>
    <documents>
      <atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:os="http://a9.com/-/spec/opensearch/1.1/" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:ni="http://xcerion.com/noindex.xsd">
        <os:totalResults>3</os:totalResults>
        <os:startIndex>0</os:startIndex>
        <os:itemsPerPage>3</os:itemsPerPage>
        <atom:entry>
          <atom:title>file1.txt</atom:title>
          <atom:published>{datetime}</atom:published>
          <atom:updated>{datetime}</atom:updated>
          <atom:link rel="alternate" type="text/plain" href="https://api.cloudbackend.com/v1/documents/{container_id}/{object_id}" length="6" stream_1_length="6"/>
          <atom:id>mid:1000005a9@xios.xcerion.com</atom:id>
          <dc:folder>{container_id}</dc:folder>
          <dc:document>{object_id}</dc:document>
        </atom:entry>
        <atom:entry>
          <atom:title>file2.txt</atom:title>
          <atom:published>{datetime}</atom:published>
          <atom:updated>{datetime}</atom:updated>
          <atom:link rel="alternate" type="text/plain" href="https://api.cloudbackend.com/v1/documents/{container_id}/{object_id}" length="6" stream_1_length="6"/>
          <atom:id>mid:1000005aa@xios.xcerion.com</atom:id>
          <dc:folder>{container_id}</dc:folder>
          <dc:document>{object_id}</dc:document>
        </atom:entry>
        <atom:entry>
          <atom:title>file3.txt</atom:title>
          <atom:published>{datetime}</atom:published>
          <atom:updated>{datetime}</atom:updated>
          <atom:link rel="alternate" type="text/plain" href="https://api.cloudbackend.com/v1/documents/{container_id}/{object_id}" length="6" stream_1_length="6"/>
          <atom:id>mid:1000005ab@xios.xcerion.com</atom:id>
          <dc:folder>{container_id}</dc:folder>
          <dc:document>{object_id}</dc:document>
        </atom:entry>
      </atom:feed>
    </documents>
  </share>
</listShareResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Share not found.
```

#### `415` · text/plain

```text
Content-Type must be text/xml or appliction/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/sharelist?shareid={shareid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /acl <a id="putv1acl"></a>

**Set temporary ACLs**

Grants temporary rights on containers or objects to other identities. This is
the REST form of the SOAP action `setTempACLs`.

**Temporary rights expire 5 minutes after they are set.** Setting rights again for the
same identity, container and object replaces the flags and restarts the 5 minutes.
They are checked in addition to the ACL (unless the container or object is locked for
that right) and do not appear in ACL listings. A `<tacl>` without `<document>` grants
rights on the container itself, not on the objects in it. A body without `<tacl>`
elements answers `200 OK` and saves nothing.

The body is an XML document whose root element name is not checked. It holds
one `<tacl>` element per grant:

| Element | Description |
|---|---|
| `<folder id="…"/>` | Container the grant applies to. Required. |
| `<document id="…"/>` or `<document>name</document>` | Optional. Object in that container, by id or by name. Leave out to grant on the container itself. |
| `<user id="…" read="1" write="0" delete="0" changeACL="0"/>` | Identity that receives the rights. Flags left out are `0`. |

This path has no `container` or `object` in its name, so the server does not
translate public names in the body: the container and object elements must be
written `<folder>` and `<document>`, as shown.

The caller must hold `changeACL` on every container or object named (otherwise
`403 Forbidden`, "Folder ACL access denied." or "Document ACL access denied.").
An object given by a name that does not exist gives `404`.

Only PUT is implemented on this path. A GET returns `405`.

### Request

`PUT https://api.cloudbackend.com/v1/acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<setTempACLs>`

```xml
<setTempACLs>
  <tacl>
    <folder id="{container_id}" />
    <document>{object_name}</document>
    <user id="{user_id}" read="1" write="0" delete="0" changeACL="0" />
  </tacl>
</setTempACLs>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Temporary rights saved |
| `400` | Bad Request — `Missing folder id.`, `Bad folder id.` (id `0`), `Missing user id.`, `Bad user id.` or `Bad document id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller lacks `changeACL` on a named container (`Folder ACL access denied.`) or object (`Document ACL access denied.`), X-Error-Code `7001`. |
| `404` | Not Found — an object name does not exist in the container. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `application/xml` or `text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<setTempACLsResponse>`

```xml
<setTempACLsResponse>OK</setTempACLsResponse>
```

#### `400` · text/plain

```text
Missing folder id.
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Folder ACL access denied.
```

#### `404` · text/plain

```text
Document not found.
```

#### `415` · text/plain

```text
Content-Type must be text/xml or appliction/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<setTempACLs>
  <tacl>
    <folder id="{container_id}" />
    <document>{object_name}</document>
    <user id="{user_id}" read="1" write="0" delete="0" changeACL="0" />
  </tacl>
</setTempACLs>'
```

---
