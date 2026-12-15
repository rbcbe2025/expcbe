# REST API — Keys and webhooks

20 operations. Every request needs `Authorization: WRAP access_token=<session_token>` except the ones that authenticate. Bodies are `application/xml` unless the card says otherwise.

## DELETE /apikey <a id="deletev1apikey"></a>

**Delete an API key**

Deletes one of the logged-in identity's API keys, or all of them.

Pass exactly one selector: `all`, `api_key`, `name` or `id`. With `all=1` (or `true`)
every API key of the caller is removed and the other parameters are ignored;
`all=0` (or `false`) is the same as leaving `all` out. Combining `api_key`, `name`
and `id` returns `400 Use only one of the parameters name, id and api_key`; passing
no selector returns `400 Missing parameter name, id, api_key or all`.

Deleting a single key also removes its links to configurations (e.g. webhook
definitions); a webhook that listed the key no longer accepts it.

No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/apikey`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `name` | query | no | string | Name of the API key to delete. |
| `api_key` | query | no | string | The API key secret itself (as returned by `POST /apikey`); the server hashes it to find the key. |
| `id` | query | no | integer | Id of the API key to delete. |
| `all` | query | no | string · one of `1`, `true`, `0`, `false` | Set to `1` (or `true`) to delete all API keys of the caller. `0` or `false` means the other selectors apply. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | API key(s) deleted |
| `400` | Bad Request — no selector (`Missing parameter name, id, api_key or all`), or more than one (`Use only one of the parameters name, id and api_key`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — `Invalid API key` (unknown `api_key`), `Invalid API key name` (unknown `name`), or `API key not found` (no key with that `id` owned by the caller). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Use only one of the parameters name, id and api_key
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Invalid API key
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/apikey" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /apikey <a id="getv1apikey"></a>

**List API keys**

Lists all API keys created by the logged-in identity, with their scopes. The secret
values are never returned — they are stored only as hashes. Without keys the
response is `<apikeys></apikeys>`.

Scopes are free-form strings; the only scope the server acts on today is
`webhook:write` (inbound webhooks).

No request body.

### Request

`GET https://api.cloudbackend.com/v1/apikey`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The caller's API keys (possibly none) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<apikeys>`

```xml
<apikeys><apikey id='30' name='webhook api key 1' created='2026-12-07T12:10:30Z' updated='2026-12-07T12:10:30Z'><scope name='webhook:write' /></apikey></apikeys>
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
curl -X GET "https://api.cloudbackend.com/v1/apikey" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /apikey <a id="postv1apikey"></a>

**Create an API key**

Creates a new API key with one or more scopes for the logged-in identity. Any
logged-in identity may create keys; they belong to that identity.

The body root must be `<apikey>`. The `name` attribute is required and must be unique
per identity. At least one `<scope>` with a non-empty `name` is required. For inbound
webhooks use the scope `webhook:write`.

On success the response returns the API key id and the API key secret: 32 random
bytes, Base64url-encoded. The secret is not stored anywhere (only its SHA-256 hash
is), so the caller must store it securely — it cannot be retrieved again.

Send the secret as `Authorization: Bearer {api_key}` on
`POST /hook/{tenant}/{webhook_name}`.
For a webhook, the key must also be listed in the webhook definition, and the key's
identity needs write access to the webhook's destination container.

### Request

`POST https://api.cloudbackend.com/v1/apikey`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<apikey>`

```xml
<apikey name="webhook api key 3">
  <scope name="webhook:write" />
</apikey>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | API key created |
| `400` | Bad Request — `Invalid name`, `Missing scopes`, `Could not create an API key, make sure the name is unique`, or `Invalid or incomplete XML in the request.` (body not XML, or root not `<apikey>`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — `Content-Type` must be `application/xml` or `text/xml` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<apikey>`

```xml
<apikey id='35' secret='dGhpcy1pcy1hLWR1bW15LWtleS1ub3QtcmVhbC0wMDAw'/>
```

#### `400` · text/plain

```text
Could not create an API key, make sure the name is unique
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
curl -X POST "https://api.cloudbackend.com/v1/apikey" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<apikey name="webhook api key 3">
  <scope name="webhook:write" />
</apikey>'
```

---

## PUT /apikey <a id="putv1apikey"></a>

**Modify an API key**

Renames an API key and/or replaces its scopes. Identify the key with either `name` or
`id` (not both: `400 Use only one of the parameters name and id`). The key must belong
to the logged-in identity. Without either parameter the call returns
`404 API key not found`.

The body root must be `<apikey>`. Its `name` attribute becomes the new name (it must
stay unique per identity; if omitted the name is unchanged). The `<scope>` elements
replace all existing scopes: **a body without `<scope>` elements removes all scopes**
(unlike `POST`, an empty scope list is not rejected). The secret is not changed.

### Request

`PUT https://api.cloudbackend.com/v1/apikey`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `name` | query | no | string | Current name of the API key to modify. |
| `id` | query | no | integer | Id of the API key to modify. |

#### Body

`application/xml` (required), root element `<apikey>`

```xml
<apikey name="apikey 2">
  <scope name="new-webhook" />
  <scope name="more" />
</apikey>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | API key updated |
| `400` | Bad Request — `Use only one of the parameters name and id`, `Could not update API key` (e.g. the new name is taken), or `Invalid or incomplete XML in the request.` (body not XML, or root not `<apikey>`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — `Invalid API key name` (unknown `name`), or `API key not found` (no `name`/`id` given, or no key with that `id` owned by the caller). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Use only one of the parameters name and id
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
API key not found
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
curl -X PUT "https://api.cloudbackend.com/v1/apikey" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<apikey name="apikey 2">
  <scope name="new-webhook" />
  <scope name="more" />
</apikey>'
```

---

## DELETE /gkeys/{group_id} <a id="deletev1gkeys"></a>

**Delete group keys**

Deletes group keys from the group's keyring: all of them (`?all=true`), the key for one
service (`?service=`), or one key by id (`?id=`). Give exactly one of the parameters; they
are checked in that order and the first one present wins (`all=false` counts as absent).
Without any of them the call fails with `400 Missing query parameters`.

Deleting all keys requires the caller to be an owner or administrator of the group
(otherwise `403 Only group owner can remove all group keys`). Deleting a single key
requires owner/administrator, or `changeACL` in the key's ACL (otherwise
`403 Only group owner can remove a group key`). Deleting by a service name that does
not exist still returns `204`; an unknown `id` returns `404 Key id not found`.

Group keys are deleted permanently (unlike user keys, which are kept as deleted).
No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/gkeys/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group that owns the keyring. |
| `all` | query | no | string · one of `true`, `false`, `1`, `0` | `true` or `1` deletes every key of the group. |
| `service` | query | no | string | Service name of the key to delete. |
| `id` | query | no | integer | Id of the key to delete. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Key(s) deleted |
| `400` | Bad Request — none of `all`, `service` or `id` given. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Only group owner can remove all group keys` (`all`) or `Only group owner can remove a group key` (`service` or `id`). |
| `404` | Not Found — the key id does not exist (`X-Error-Code` 7021). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Missing query parameters
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Only group owner can remove all group keys
```

#### `404` · text/plain

```text
Key id not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/gkeys/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /gkeys/{group_id} <a id="getv1gkeys"></a>

**List group keys**

Returns the group's keyring: every group key the caller may read. Group owners and
administrators see all keys (for a project group, the tenant's owner and
administrators count as administrators); other identities see the keys whose ACL
gives them `read` (see
`GET /gkeys/{group_id}/{key_id};acl`).
A new key has an empty ACL, so only owners and administrators see it until its ACL
grants `read` to someone else.

There is no error for a group the caller has no access to, or that does not exist:
the keyring is just empty (`<keyring uri='…/gkeys/{group_id}'>` with no `<key>`).

Each `<key>` carries its `uri`, `<groupId>`, `<keyId>`, `<service>`, `<title>`,
`<summary>`, `<data>` and `<updated>` (Atom time). The secret of a group key is never
returned.

### Request

`GET https://api.cloudbackend.com/v1/gkeys/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group that owns the keyring. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The group keyring |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<keyring>`

```xml
<keyring uri="https://api.cloudbackend.com/v1/gkeys/{group_id}">
  <key uri="https://api.cloudbackend.com/v1/gkeys/{group_id}/{key_id}">
    <groupId>{group_id}</groupId>
    <keyId>{key_id}</keyId>
    <service>service1 #1</service>
    <title>title service1 #1</title>
    <summary>summary #1</summary>
    <data>data 1 2 3 #1</data>
    <updated>2024-01-01T00:00:00Z</updated>
  </key>
</keyring>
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
curl -X GET "https://api.cloudbackend.com/v1/gkeys/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /gkeys/{group_id} <a id="postv1gkeys"></a>

**Create a group key**

Adds a key to the group's keyring. Only owners and administrators of the group may add
keys (for a project group, also the tenant's owner and administrators), and the call
must be made over HTTPS.

The body is a `<key>` element: `<service>` is required and must be unique within the
group's keyring; `<title>`, `<summary>`, `<data>` and `<secret>` are optional. The secret
is stored encrypted and never returned.

When the key is used by proxy calls (`/call/{group_id}`), `<secret>` holds an escaped
`<secrets>` document of name/value pairs, for example
`<secret>&lt;secrets&gt;&lt;secret name="API_TOKEN" value="dummy-token"/&gt;&lt;/secrets&gt;</secret>`.

The new key starts with an empty ACL: only the group's owners and administrators can
read or use it until you grant access with
`PUT /gkeys/{group_id}/{key_id};acl`.

Returns the created key (without the secret).

### Request

`POST https://api.cloudbackend.com/v1/gkeys/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group that owns the keyring. |

#### Body

`application/xml` (required), root element `<key>`

```xml
<key>
  <service>service1 #1</service>
  <title>title service1 #1</title>
  <summary>summary #1</summary>
  <data>data 1 2 3 #1</data>
  <secret>some secret #1</secret>
</key>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The created key |
| `400` | Bad Request — `<service> element missing.`, `Request not allowed on unencrypted channel.` (plain HTTP, `X-Error-Code` 7050), or `Invalid or incomplete XML in the request.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not an owner or administrator of the group, or the group does not exist. |
| `409` | Conflict — the group already has a key for this service. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<key>`

```xml
<key uri="https://api.cloudbackend.com/v1/gkeys/{group_id}/{key_id}">
  <groupId>{group_id}</groupId>
  <keyId>{key_id}</keyId>
  <service>service1 #1</service>
  <title>title service1 #1</title>
  <summary>summary #1</summary>
  <data>data 1 2 3 #1</data>
  <updated>2024-01-01T00:00:00Z</updated>
</key>
```

#### `400` · text/plain

```text
<service> element missing.
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Only group owner can add a group key
```

#### `409` · text/plain

```text
Duplicate service URIs not allowed.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/gkeys/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<key>
  <service>service1 #1</service>
  <title>title service1 #1</title>
  <summary>summary #1</summary>
  <data>data 1 2 3 #1</data>
  <secret>some secret #1</secret>
</key>'
```

---

## DELETE /gkeys/{group_id}/{key_id} <a id="deletev1gkeyskey"></a>

**Delete a group key**

Deletes one key from the group's keyring permanently. Allowed for owners and
administrators of the group and for identities with `changeACL` in the key's ACL.
No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/gkeys/{group_id}/{key_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group that owns the keyring. |
| `key_id` | path | yes | integer | Id of the group key. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Key deleted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not delete this key. |
| `404` | Not Found — the key does not exist (`X-Error-Code` 7021). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Only group owner can remove a group key
```

#### `404` · text/plain

```text
Key id not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/gkeys/{group_id}/{key_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /gkeys/{group_id}/{key_id} <a id="getv1gkeyskey"></a>

**Get a group key**

Returns one group key. Allowed for owners and administrators of the group and for
identities with `read` in the key's ACL. The secret is never returned.

### Request

`GET https://api.cloudbackend.com/v1/gkeys/{group_id}/{key_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group that owns the keyring. |
| `key_id` | path | yes | integer | Id of the group key. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The group key |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not read this key. |
| `404` | Not Found — the key does not exist (`X-Error-Code` 7021). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<key>`

```xml
<key uri="https://api.cloudbackend.com/v1/gkeys/{group_id}/{key_id}">
  <groupId>{group_id}</groupId>
  <keyId>{key_id}</keyId>
  <service>service1 #1</service>
  <title>title service1 #1</title>
  <summary>summary #1</summary>
  <data>data 1 2 3 #1</data>
  <updated>2024-01-01T00:00:00Z</updated>
</key>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Must have read access to list the group keys
```

#### `404` · text/plain

```text
Key id not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/gkeys/{group_id}/{key_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /gkeys/{group_id}/{key_id} <a id="putv1gkeys"></a>

**Modify a group key**

Replaces the fields of a group key. Allowed for owners and administrators of the group
and for identities with `changeACL` in the key's ACL; the call must be made over HTTPS.
The key must exist (`404 Key id not found`); this call does not create keys.

The body is a `<key>` element: `<service>` is required (and must stay unique within the
keyring); `<title>`, `<summary>`, `<data>` and `<secret>` are optional. `<title>`,
`<summary>` and `<data>` left out are stored as empty; leave out `<secret>` (or send it
empty) to keep the current secret.

### Request

`PUT https://api.cloudbackend.com/v1/gkeys/{group_id}/{key_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group that owns the keyring. |
| `key_id` | path | yes | integer | Id of the group key. |

#### Body

`application/xml` (required), root element `<key>`

```xml
<key>
  <service>service1 #1</service>
  <title>updated title</title>
  <summary>updated summary</summary>
  <data>updated data</data>
  <secret>updated secret</secret>
</key>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Key updated |
| `400` | Bad Request — `<service> element missing.`, `Request not allowed on unencrypted channel.` (plain HTTP, `X-Error-Code` 7050), or `Invalid or incomplete XML in the request.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not change this key. |
| `404` | Not Found — the key does not exist (`X-Error-Code` 7021). |
| `409` | Conflict — another key of the group already uses this service, or the key could not be saved. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
<service> element missing.
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Only group owner can save a group key
```

#### `404` · text/plain

```text
Key id not found
```

#### `409` · text/plain

```text
Duplicate service URIs not allowed.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/gkeys/{group_id}/{key_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<key>
  <service>service1 #1</service>
  <title>updated title</title>
  <summary>updated summary</summary>
  <data>updated data</data>
  <secret>updated secret</secret>
</key>'
```

---

## GET /gkeys/{group_id}/{key_id};acl <a id="getv1gkeyskeyacl"></a>

**Get group key ACL**

Returns the access control list (ACL) of a group key. The ACL decides who besides the group's owners and administrators may read (`read`), update and delete (`changeACL`) the key. Only `read` and `changeACL` have an effect on group keys; `write` and `delete` are stored but ignored.

A new key's ACL is empty (`<acl tag='…'/>`): only the group's owners and
administrators have access. Giving `read` to the public user (id `0`) lets anonymous
proxy calls (`/call/{group_id}`) use the key.

Reading the ACL requires `read` on it, or being an owner or administrator of the
group; otherwise `403` ("Access denied.", `X-Error-Code` 7001).

The ACL is an `<acl>` element with one `<user id>` entry per identity and one
`<group id>` entry per group or role, each with the flags `read`, `write`, `delete` and
`changeACL` (`1` or `0`). The `tag` attribute is the ACL's ETag.

The same tag is returned in the `ETag` response header. Send it in `If-None-Match` to get `304 Not Modified` (no body) when the ACL is unchanged, and in `If-Match` when changing the ACL with PUT.

### Request

`GET https://api.cloudbackend.com/v1/gkeys/{group_id}/{key_id};acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group id. |
| `key_id` | path | yes | integer | Id of the group key. |
| `If-None-Match` | header | no | string | ETag from an earlier GET; if it still matches, the server answers `304 Not Modified`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The ACL |
| `304` | Not Modified — `If-None-Match` equals the current ETag. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (the caller may not read this ACL). |
| `404` | Not Found — the group key does not exist (`X-Error-Code` 7021). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<acl>`

```xml
<acl tag='0RS3rszoFPWIfhVBPHSjL0czPXQ'><user id='{user_id}' read='1' write='1' delete='1' changeACL='1'/><group id='{group_id}' read='1' write='0' delete='0' changeACL='0'/></acl>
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
Key id not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/gkeys/{group_id}/{key_id};acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /gkeys/{group_id}/{key_id};acl <a id="putv1gkeyskeyacl"></a>

**Modify group key ACL**

Replaces the access control list (ACL) of a group key. The ACL decides who besides the group's owners and administrators may read (`read`), update and delete (`changeACL`) the key.

Send the complete new ACL as an `<acl>` document (same format as GET returns) and the current ETag in the `If-Match` header. Entries left out lose all rights; flags left out are `0`. At least one entry must have `changeACL="1"`. If the body carries a `tag` attribute it must equal `If-Match`.

Only the group's owners and administrators, or identities with `changeACL` in the current ACL, may change it (otherwise `403 Only an owner can change the ACL`).

Only `read` (may read and use the key) and `changeACL` (may also change, delete and re-share it) have an effect; `write` and `delete` are ignored. Give `read` to the public user (id `0`) to let anonymous proxy calls (`/call/{group_id}`) use the key.

If the ACL changed since the ETag was read, the call fails with `412 Precondition Failed`. On success the response is `204 No Content` and the `ETag` header carries the tag of the new ACL.

### Request

`PUT https://api.cloudbackend.com/v1/gkeys/{group_id}/{key_id};acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group id. |
| `key_id` | path | yes | integer | Id of the group key. |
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
| `400` | Bad Request — `If-Match` header missing (`Missing If-Match Header`), `tag` attribute differs from `If-Match`, an entry without a valid `id`, an invalid flag value, or no entry with `changeACL="1"`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not change this ACL. |
| `404` | Not Found — the group key does not exist (`X-Error-Code` 7021). |
| `412` | Precondition Failed — the ACL changed since the ETag in `If-Match` was read. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Missing If-Match Header
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Only an owner can change the ACL
```

#### `404` · text/plain

```text
Key id not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/gkeys/{group_id}/{key_id};acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<acl tag="0RS3rszoFPWIfhVBPHSjL0czPXQ">
  <user id="{user_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>'
```

---

## POST /hook/{tenant}/{webhook_name} <a id="postv1hook"></a>

**Trigger an inbound webhook**

Inbound webhook handler: lets an external system push data into CloudBackend. The
request body is stored as an object in the destination container named by the
tenant's webhook definition.

No session login is used and no `Tenant` header is needed (the tenant comes from the
path). Instead send `Authorization: Bearer {api_key}` with an API key
(`POST /apikey`) that

- has the scope `webhook:write`,
- is listed in the `<apikeys>` of this webhook's definition (a valid key that is not
  listed is refused), and
- belongs to an identity with write access to the destination container.

The request must use HTTPS; a plain HTTP request is rejected with 400.

#### The webhook definition

A webhook is defined by an XML file the tenant stores in `/Settings/Webhooks/`, with the
extension `.xdt` or `.cbc`. `{webhook_name}` is that file's name without the extension
(for `webhook-first.xdt` it is `webhook-first`); allowed characters are `A–Z`, `a–z`,
`0–9`, `.`, `_` and `-`.

```xml
<webhook xmlns="https://cloudbackend.com/webhooks.xsd">
  <container id="{container_id}" />
  <object name="WebHook Data.txt" overwrite="true" />
  <store-header name="X-Header1" />
  <apikeys>
    <apikey id="{apikey_id}" />
  </apikeys>
</webhook>
```

| Element | Description |
|---|---|
| `<container id>` (or `<folder id>`) | Destination container. |
| `<object name overwrite>` (or `<document …>`) | Name of the stored object. `overwrite` defaults to `false`. |
| `<store-header name>` | HTTP request header to store on the object. Repeatable. |
| `<apikeys><apikey id>` | Id of an API key allowed to call this webhook (from `POST /apikey`). Repeatable. |

#### What is stored

The object is named after the `<object name>`; unless `overwrite` is `true`, a
millisecond timestamp is added (`name-1700000000000.ext`). An `X-File-Name` header
overrides the name. The object's content type is the request `Content-Type` (guessed
from the name, or `text/plain`, when missing). The headers listed with
`<store-header>` are stored as `dc:` metadata on the object.

The body is written asynchronously after the call returns, so slow senders do not time
out; the call itself returns 204 with no body. Errors while storing the object are
not reported to the sender.

Example:

```
curl -X POST https://api.cloudbackend.com/v1/hook/{tenant}/webhook-first \
  -H "Authorization: Bearer {api_key}" \
  -H "Content-Type: application/xml" \
  -H "X-Header1: Some header value 1" \
  --data '<testdata>Some data here</testdata>'
```

### Request

`POST https://api.cloudbackend.com/v1/hook/{tenant}/{webhook_name}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant` | path | yes | string · pattern `^[a-z0-9]+$` | Tenant key (the tenant's unique name, see `GET /tenantkey`) that owns the webhook. Only lower-case letters and digits are matched; for any other name the server answers `404 Unknown API endpoint`. |
| `webhook_name` | path | yes | string · pattern `^[A-Za-z0-9._-]+$` | Webhook name, the definition file's name in `/Settings/Webhooks/` without its extension. |

#### Body

`*/*` (optional)

```text
<testdata>Some data here</testdata>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Payload accepted and queued for storage. No response body. |
| `400` | Bad Request — the request was made over plain HTTP. |
| `403` | Forbidden — no or unknown bearer key, a key without the `webhook:write` scope or not listed in the webhook definition, or a key whose identity has no write access to the destination container. The body is just `Forbidden`. |
| `404` | Not Found — unknown tenant, or no webhook with that name (same text for both). An unknown tenant gives 404 even over plain HTTP. |
| `405` | Method Not Allowed — any method other than `POST`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Request not allowed on unencrypted channel.
```

#### `403` · text/plain

```text
Forbidden
```

#### `404` · text/plain

```text
Webhook not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/hook/{tenant}/{webhook_name}" \
  -H "Authorization: Bearer {api_key}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<testdata>Some data here</testdata>'
```

---

## GET /hook/signkey <a id="getv1hooksignkey"></a>

**Generate (rotate) the webhook signing key**

**Warning: every call replaces the tenant's signing key.** The previous key stops
working at once: messages are signed with the new key from then on, and receivers
that still verify with the old key reject them until you update them. Call it only
when you mean to set or rotate the key, and update your receivers right after. (This
is a `GET` that changes state; don't put the URL where link checkers or prefetchers
might open it.)

Generates a new signing key for the outbound webhooks of the caller's tenant and
returns it as `<key>whsec_…</key>`: 32 random bytes, Base64-encoded, prefixed
`whsec_`. CloudBackend signs the webhook messages it sends with this key (Standard
Webhooks), so your receiver can check that a message really comes from CloudBackend;
see Keys and webhooks for how to verify a signature. The
key is shown only once; store it safely. If it is compromised, call this API again
and update the receivers.

Outbound webhooks are sent only once the tenant has a signing key; until then their
messages are dropped.

Only the owner or an administrator of the tenant may call it (otherwise `400`,
"Not owner or admin of tenant"). The tenant is taken from the caller's login.
No request body.

Use exactly `/hook/signkey`. A URL with a tenant such as `/hook/{tenant}/signkey`
is routed to the inbound webhook `POST /hook/{tenant}/{webhook_name}` instead
and does not generate a key.

### Request

`GET https://api.cloudbackend.com/v1/hook/signkey`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The new signing key. The previous key no longer works. |
| `400` | Bad Request — the caller is not the owner or an administrator of the tenant. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — the key could not be stored. |

#### `200` · application/xml · `<key>`

```xml
<key>whsec_ZHVtbXktc2lnbmluZy1rZXktMDAwMDAwMDAwMDAwMDA=</key>
```

#### `400` · text/plain

```text
Not owner or admin of tenant
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/hook/signkey" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /keys/{user_id} <a id="getv1keys"></a>

**List user keys**

Returns the keyring of the logged-in identity: all of its keys that are not deleted.
`{user_id}` must be the caller's own identity id, otherwise `403 Keyring access denied.`

Each `<key>` carries its `uri`, `<userId>`, `<keyId>`, `<service>`, `<title>`,
`<summary>`, `<data>` and `<updated>` (Atom time). The secret is never returned. An
empty keyring is a `<keyring>` element without `<key>` children.

### Request

`GET https://api.cloudbackend.com/v1/keys/{user_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the logged-in identity. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The keyring |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `{user_id}` is not the caller (`X-Error-Code` 7001). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<keyring>`

```xml
<keyring uri='https://api.cloudbackend.com/v1/keys/12884901977'>
<key uri='https://api.cloudbackend.com/v1/keys/12884901977/3'><userId>12884901977</userId><keyId>3</keyId><service>example-service</service><title>Example service</title><summary>Login for the example service</summary><data>account=demo</data><updated>2026-12-07T16:16:19Z</updated></key></keyring>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Keyring access denied.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/keys/{user_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /keys/{user_id} <a id="postv1keys"></a>

**Create a user key**

Adds a key to the keyring of the logged-in identity. `{user_id}` must be the caller's own
identity id, and the call must be made over HTTPS.

The body is a `<key>` element: `<service>` is required and must be unique within the
keyring (among keys that are not deleted); `<title>`, `<summary>`, `<data>` and
`<secret>` are optional. The secret is stored encrypted and never returned.

The new key gets the next free id of the identity's keyring (ids 1–65535; ids of
deleted keys are not reused). The identity's other sessions get an `updateKeyring`
notification.

Returns the created key.

### Request

`POST https://api.cloudbackend.com/v1/keys/{user_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the logged-in identity. |

#### Body

`application/xml` (required), root element `<key>`

```xml
<key>
  <service>example-service</service>
  <title>Example service</title>
  <summary>Login for the example service</summary>
  <data>account=demo</data>
  <secret>dummy-secret</secret>
</key>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The created key |
| `400` | Bad Request — `<service> element missing.`, `Request not allowed on unencrypted channel.` (plain HTTP, `X-Error-Code` 7050), or `Invalid or incomplete XML in the request.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `{user_id}` is not the caller (`X-Error-Code` 7001). |
| `409` | Conflict — the keyring already has a key for this service. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<key>`

```xml
<key uri='https://api.cloudbackend.com/v1/keys/12884901977/3'><userId>12884901977</userId><keyId>3</keyId><service>example-service</service><title>Example service</title><summary>Login for the example service</summary><data>account=demo</data><updated>2026-12-07T16:16:19Z</updated></key>
```

#### `400` · text/plain

```text
<service> element missing.
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Keyring access denied.
```

#### `409` · text/plain

```text
Duplicate service URIs not allowed.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/keys/{user_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<key>
  <service>example-service</service>
  <title>Example service</title>
  <summary>Login for the example service</summary>
  <data>account=demo</data>
  <secret>dummy-secret</secret>
</key>'
```

---

## DELETE /keys/{user_id}/{key_id} <a id="deletev1keys"></a>

**Delete a user key**

Deletes one key from the keyring of the logged-in identity. `{user_id}` must be the
caller's own identity id. No request body.

The key is soft-deleted: it disappears from the keyring list, but
`GET /keys/{user_id}/{key_id}` still
returns it with a `<deleted>` time. Its service name is freed for a new key. The
identity's other sessions get an `updateKeyring` notification.

### Request

`DELETE https://api.cloudbackend.com/v1/keys/{user_id}/{key_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the logged-in identity. |
| `key_id` | path | yes | integer | Id of the key. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Key deleted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `{user_id}` is not the caller (`X-Error-Code` 7001). |
| `404` | Not Found — the key does not exist or is already deleted. Note that the text has no final period, unlike GET's. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Keyring access denied.
```

#### `404` · text/plain

```text
Key not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/keys/{user_id}/{key_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /keys/{user_id}/{key_id} <a id="getv1keyskey"></a>

**Get a user key**

Returns one key of the logged-in identity's keyring. `{user_id}` must be the caller's own
identity id. The secret is never returned.

A key that has been deleted is still returned, with an extra `<deleted>` element (Atom
time); its `<service>` is then renamed to `__deleted__{n}__{service}`.

### Request

`GET https://api.cloudbackend.com/v1/keys/{user_id}/{key_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the logged-in identity. |
| `key_id` | path | yes | integer | Id of the key. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The key |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `{user_id}` is not the caller (`X-Error-Code` 7001). |
| `404` | Not Found — the key does not exist (`X-Error-Code` 7027). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<key>`

*A key*

```xml
<key uri='https://api.cloudbackend.com/v1/keys/12884901977/3'><userId>12884901977</userId><keyId>3</keyId><service>example-service</service><title>Example service</title><summary>Login for the example service</summary><data>account=demo</data><updated>2026-12-07T16:16:19Z</updated></key>
```

*A deleted key*

```xml
<key uri='https://api.cloudbackend.com/v1/keys/12884901977/3'><userId>12884901977</userId><keyId>3</keyId><service>__deleted__3__example-service</service><title>Example service</title><summary>Login for the example service</summary><data>account=demo</data><updated>2026-12-07T16:16:40Z</updated><deleted>2026-12-07T16:16:40Z</deleted></key>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Keyring access denied.
```

#### `404` · text/plain

```text
Key not found.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/keys/{user_id}/{key_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /keys/{user_id}/{key_id} <a id="putv1keys"></a>

**Create or replace a user key**

Replaces the fields of a key in the logged-in identity's keyring. `{user_id}` must be the
caller's own identity id, and the call must be made over HTTPS.

If no key has this id, a new key is created with it (ids 1–65535); there is no 404. A
PUT on a deleted key restores it.

The body is a `<key>` element: `<service>` is required (and must stay unique within the
keyring); `<title>`, `<summary>`, `<data>` and `<secret>` are optional. `<title>`,
`<summary>` and `<data>` left out are stored as empty; leave out `<secret>` (or send it
empty) to keep the current secret.

The identity's other sessions get an `updateKeyring` notification.

### Request

`PUT https://api.cloudbackend.com/v1/keys/{user_id}/{key_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the logged-in identity. |
| `key_id` | path | yes | integer | Id of the key. A key is created with this id if none exists. |

#### Body

`application/xml` (required), root element `<key>`

```xml
<key>
  <service>example-service</service>
  <title>Example service</title>
  <summary>Updated summary</summary>
  <data>account=demo2</data>
</key>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Key updated or created |
| `400` | Bad Request — `<service> element missing.`, `Request not allowed on unencrypted channel.` (plain HTTP, `X-Error-Code` 7050), or `Invalid or incomplete XML in the request.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `{user_id}` is not the caller (`X-Error-Code` 7001). |
| `409` | Conflict — another key in the keyring already uses this service, or the key could not be saved. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
<service> element missing.
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Keyring access denied.
```

#### `409` · text/plain

```text
Duplicate service URIs not allowed.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/keys/{user_id}/{key_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<key>
  <service>example-service</service>
  <title>Example service</title>
  <summary>Updated summary</summary>
  <data>account=demo2</data>
</key>'
```

---

## GET /tenantkey <a id="getv1tenantkey"></a>

**Get tenant keys**

Returns the tenant keys (the unique tenant names, also called signup sources) owned
by the logged-in identity, as a `<tenantkeys>` list with one `<tenantkey>` element
per tenant. In a partitioned tenant database only the current tenant's key is
returned.

The tenant key is the tenant's name as used in the `Tenant` header and in inbound
webhook URLs (`/hook/{tenant}/{webhook_name}`); it is not a secret.

Only the tenant owner gets keys. For any other identity, tenant administrators
included, the request still succeeds with an empty `<tenantkeys></tenantkeys>`
element.

A trailing `/` is accepted; anything after it returns 404.

### Request

`GET https://api.cloudbackend.com/v1/tenantkey`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Tenant keys owned by the caller (empty list if none) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Path continues after `/tenantkey/` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<tenantkeys>`

*Caller owns a tenant*

```xml
<tenantkeys><tenantkey>{tenant_key}</tenantkey></tenantkeys>
```

*Caller owns no tenant*

```xml
<tenantkeys></tenantkeys>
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
curl -X GET "https://api.cloudbackend.com/v1/tenantkey" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---
