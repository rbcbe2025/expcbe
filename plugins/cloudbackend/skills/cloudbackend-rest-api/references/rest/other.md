# REST API — Other

31 operations. Every request needs `Authorization: WRAP access_token=<session_token>` except the ones that authenticate. Bodies are `application/xml` unless the card says otherwise.

## GET /spellcheck <a id="getv1spellcheck"></a>

**List spell-check languages**

Returns the languages the spell checker supports, as `<availableLanguages>` with
one `<lang>` per dictionary (`tag`, plus the English `name` and the `native` name
when known).

Although this is a GET, the server reads the request as XML: send
`Content-Type: application/xml` (or `text/xml`) with an XML body such as
`<getSpellCheckLanguages/>`, otherwise the answer is `415`. Any logged in identity
may call it.

### Request

`GET https://api.cloudbackend.com/v1/spellcheck`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<getSpellCheckLanguages>`

```xml
<getSpellCheckLanguages />
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Available languages |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<availableLanguages>`

```xml
<availableLanguages>
  <lang tag="en" name="English" native="English" />
  <lang tag="en_GB" name="English United Kingdom" native="English" />
  <lang tag="en_US" name="English United States" native="English" />
</availableLanguages>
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
curl -X GET "https://api.cloudbackend.com/v1/spellcheck" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<getSpellCheckLanguages />'
```

---

## POST /spellcheck <a id="postv1spellcheck"></a>

**Spell-check text**

Spell-checks the text inside `<text>` and returns the same `<text>` element in
which every misspelled word is replaced by an `<sc:spell>` element
(namespace `urn:x-i-o-s:spellcheck`) holding the original word in `<sc:orig>` and
up to `suggestions` corrections in `<sc:sugg>`. `<text>` may contain markup; only
its text nodes are checked.

- `<text>` — required.
- `<suggestions>` — required; maximum number of suggestions per word.
- `<lang>` — optional language tag from `GET /spellcheck`; default `en`.

An unsupported language gives `400` ("Failed to spellcheck, probably unsupported
language"). Any logged in identity may call it.

### Request

`POST https://api.cloudbackend.com/v1/spellcheck`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<spellCheck>`

```xml
<spellCheck>
  <suggestions>5</suggestions>
  <lang>en_US</lang>
  <text>helo wrld</text>
</spellCheck>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The text with misspelled words marked |
| `400` | Bad Request — "Missing text element", "Missing suggestions element", or "Failed to spellcheck, probably unsupported language". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<text>`

```xml
<text xmlns:sc="urn:x-i-o-s:spellcheck"><sc:spell><sc:orig>helo</sc:orig><sc:sugg>hello</sc:sugg><sc:sugg>help</sc:sugg></sc:spell> <sc:spell><sc:orig>wrld</sc:orig><sc:sugg>world</sc:sugg></sc:spell></text>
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
curl -X POST "https://api.cloudbackend.com/v1/spellcheck" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<spellCheck>
  <suggestions>5</suggestions>
  <lang>en_US</lang>
  <text>helo wrld</text>
</spellCheck>'
```

---

## DELETE /unsubscribe <a id="deletev1unsubscribe"></a>

**Unsubscribe email**

Turns off every e-mail category for the identity with this e-mail address in the
tenant: `receive` is set to false in all the identity's e-mail settings. Meant for
the unsubscribe link in mails.

### Request

`DELETE https://api.cloudbackend.com/v1/unsubscribe`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `email` | query | yes | string | The e-mail address to unsubscribe. |
| `tenant` | query | no | string | The tenant name. Defaults to the request's tenant (the `Tenant` header, `tenant` cookie or host name, see Authentication). |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Unsubscribed successfully |
| `400` | Missing parameter, unknown tenant, or no identity with that address in the tenant |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*No email*

```text
Missing &email=xxx
```

*No tenant in the query or the request*

```text
Missing &tenant=xxx
```

*Unknown tenant*

```text
Invalid tenant
```

*No identity with that address in the tenant*

```text
Invalid email or tenant
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/unsubscribe?email={email}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE / <a id="deletev1"></a>

**Digest handshake check**

Digest handshake check. Answers `204 No Content` when the request carries a Digest
`Authorization` header with the user name `*`; otherwise `401` with a Digest
challenge. A client can use it to get a Digest nonce before it knows which user will
log in. Only the user name is checked; no identity is authenticated and no session is
created or ended. Same as `GET /`.

### Request

`DELETE https://api.cloudbackend.com/v1/`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `204` | The `Authorization` header is Digest with the user name `*`. No response body. |
| `401` | No Digest `Authorization` header, or a user name other than `*`. The response carries `WWW-Authenticate` headers for Digest (realm `os@xcerion.com`, a fresh `nonce`, `qop="auth"`, `algorithm=SHA-256`) and `WRAP`. |

#### `401` · text/plain

```text
Please provide '*' as username for this resource.
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET / <a id="getv1"></a>

**Digest handshake check**

Digest handshake check. Answers `204 No Content` when the request carries a Digest
`Authorization` header with the user name `*`; otherwise `401` with a Digest
challenge. A client can use it to get a Digest nonce before it knows which user will
log in. Only the user name is checked; no identity is authenticated and no session is
created or ended.

### Request

`GET https://api.cloudbackend.com/v1/`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `204` | The `Authorization` header is Digest with the user name `*`. No response body. |
| `401` | No Digest `Authorization` header, or a user name other than `*`. The response carries `WWW-Authenticate` headers for Digest (realm `os@xcerion.com`, a fresh `nonce`, `qop="auth"`, `algorithm=SHA-256`) and `WRAP`. |

#### `401` · text/plain

```text
Please provide '*' as username for this resource.
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /agreement/{agreementName}/{group_id} <a id="getv1agreement"></a>

**Get agreement version**

Returns the version of the named agreement (for example a EULA or terms of service)
that the logged-in identity has accepted within the given group, typically the
tenant group. The group id is only a key: it isn't checked, and any number works.

The response body is the bare version number as plain text. `0` means the
identity has not accepted any version of this agreement.

### Request

`GET https://api.cloudbackend.com/v1/agreement/{agreementName}/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `agreementName` | path | yes | string | Name of the agreement, chosen by the application (for example `terms`). |
| `group_id` | path | yes | integer | Group the agreement belongs to, usually the tenant group id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Accepted version, or `0` if never accepted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
0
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
curl -X GET "https://api.cloudbackend.com/v1/agreement/{agreementName}/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /agreement/{agreementName}/{group_id} <a id="postv1agreement"></a>

**Accept agreement**

Records that the logged-in identity has accepted the given version of the named
agreement within the group. Posting again overwrites the stored version. Without a
`version` attribute, version `0` is stored. The group id is only a key: it isn't
checked.

### Request

`POST https://api.cloudbackend.com/v1/agreement/{agreementName}/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `agreementName` | path | yes | string | Name of the agreement, chosen by the application (for example `terms`). |
| `group_id` | path | yes | integer | Group the agreement belongs to, usually the tenant group id. |

#### Body

`application/xml` (required), root element `<agreement>`

```xml
<agreement version="100" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Agreement version stored |
| `400` | Bad Request — body is not an `<agreement>` element |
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
curl -X POST "https://api.cloudbackend.com/v1/agreement/{agreementName}/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<agreement version="100" />'
```

---

## DELETE /node <a id="deletev1node"></a>

**Delete all nodes of a tenant**

Deletes every cloud node registered for the tenant named in the request body.
Only the owner of that tenant may call it; anyone else gets `403`. To delete a
single node, use `DELETE /node/{node_id}`.

The body is a `<node>` element with a `<tenant>` child holding the tenant name.
Returns `204 No Content`.

### Request

`DELETE https://api.cloudbackend.com/v1/node`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<node>`

```xml
<node>
  <tenant>{tenant_name}</tenant>
</node>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | All nodes of the tenant deleted |
| `400` | Missing `<tenant>` or not a valid tenant name |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Caller is not the tenant owner (`X-Error-Code` 7001) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*No <tenant> element*

```text
Missing <tenant> element
```

*Unknown tenant*

```text
Not a valid tenant name.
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
curl -X DELETE "https://api.cloudbackend.com/v1/node" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<node>
  <tenant>{tenant_name}</tenant>
</node>'
```

---

## POST /node <a id="postv1node"></a>

**Create a node**

Registers a new cloud node for a tenant. Only the owner of the tenant named in
`<tenant>` may call it; anyone else gets `403`.

Body (`<node>`):

- `<tenant>` — tenant name (required).
- `<network>` — at least one of `<ipv4>`, `<ipv6>` and `<dns_name>`; each is
  validated (`400 Invalid ipv4 address.` etc.).
- `<data>` — optional free text stored with the node.
- `<location>` — optional `<country>`, `<latitude>` and `<longitude>`;
  latitude and longitude must be given together and be valid coordinates.

Returns the created node. Empty values are left out of the response, and
`<location>` only appears when a country or a latitude/longitude pair is set.

### Request

`POST https://api.cloudbackend.com/v1/node`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<node>`

```xml
<node>
  <tenant>{tenant_name}</tenant>
  <network>
    <ipv4>123.234.34.45</ipv4>
    <ipv6>1234:5678:9abc:def0::5</ipv6>
    <dns_name>domain.name.com</dns_name>
  </network>
  <location>
    <country>Sweden</country>
    <latitude>59.324603</latitude>
    <longitude>18.055355</longitude>
  </location>
  <data>the data</data>
</node>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Node created |
| `400` | Invalid body, invalid network or location value, unknown tenant, or the node could not be created |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Caller is not the tenant owner (`X-Error-Code` 7001) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<node>`

```xml
<node id='{node_id}'><network><ipv4>123.234.34.45</ipv4><ipv6>1234:5678:9abc:def0::5</ipv6><dns_name>domain.name.com</dns_name></network><location><country>Sweden</country><latitude>59.324603</latitude><longitude>18.055355</longitude></location><data>the data</data></node>
```

#### `400` · text/plain

*Invalid IPv4 address*

```text
Invalid ipv4 address.
```

*Invalid IPv6 address*

```text
Invalid ipv6 address.
```

*Invalid DNS name*

```text
Invalid DNS address.
```

*No network address given*

```text
Must specify at least one network subtag (ipv4, ipv6, dns_name).
```

*Invalid latitude*

```text
Invalid input latitude.
```

*Invalid longitude*

```text
Invalid input longitude.
```

*Only one of latitude and longitude*

```text
Must supply both latitude and longitude or not not at all.
```

*Unknown tenant*

```text
Not a valid tenant name.
```

*Storing the node failed*

```text
Node could not be created.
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
curl -X POST "https://api.cloudbackend.com/v1/node" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<node>
  <tenant>{tenant_name}</tenant>
  <network>
    <ipv4>123.234.34.45</ipv4>
    <ipv6>1234:5678:9abc:def0::5</ipv6>
    <dns_name>domain.name.com</dns_name>
  </network>
  <location>
    <country>Sweden</country>
    <latitude>59.324603</latitude>
    <longitude>18.055355</longitude>
  </location>
  <data>the data</data>
</node>'
```

---

## GET /node/list/{tenant_name} <a id="getv1nodelist"></a>

**List tenant nodes**

Lists the cloud nodes of a tenant. Only the owner of the tenant may call it; anyone
else gets `403`. A tenant without nodes gives an empty `<nodes>` element.

### Request

`GET https://api.cloudbackend.com/v1/node/list/{tenant_name}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant_name` | path | yes | string | Tenant name (key), e.g. `mytenant`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The tenant's nodes |
| `400` | Unknown tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | The caller is not the tenant owner (`X-Error-Code` 7001) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<nodes>`

*One node*

```xml
<nodes tenant_name='mytenant' tenant_id='58' owner_id='12884901977'><node id='2'><network><ipv4>123.234.34.45</ipv4><ipv6>1234:5678:9abc:def0::5</ipv6><dns_name>domain.name.com</dns_name></network></node></nodes>
```

*No nodes*

```xml
<nodes tenant_name='mytenant' tenant_id='58' owner_id='12884901977'></nodes>
```

#### `400` · text/plain

```text
Not a valid tenant name.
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
curl -X GET "https://api.cloudbackend.com/v1/node/list/{tenant_name}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /node/{node_id} <a id="deletev1nodeid"></a>

**Delete a node**

Deletes one cloud node. Only the owner of the node's tenant may call it; anyone else
gets `403`. Returns a confirmation text.

### Request

`DELETE https://api.cloudbackend.com/v1/node/{node_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `node_id` | path | yes | integer | Id of the cloud node. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Node deleted |
| `400` | No node with this id, or it could not be deleted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | The caller is not the owner of the node's tenant (`X-Error-Code` 7001) |
| `404` | Node id `0` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
Node with id 2 deleted.
```

#### `400` · text/plain

*No node with this id*

```text
Node does not exist.
```

*Deleting failed*

```text
Node could not be deleted.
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
Node not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/node/{node_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /node/{node_id} <a id="getv1node"></a>

**Get a node**

Returns one cloud node. Requires a logged-in identity.
Empty values are left out, and `<location>` only appears when a country or a
latitude/longitude pair is set.

### Request

`GET https://api.cloudbackend.com/v1/node/{node_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `node_id` | path | yes | integer | Id of the cloud node. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The node |
| `400` | No node with this id |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Node id `0` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<node>`

*A node with only an IPv4 address*

```xml
<node id='3'><network><ipv4>123.234.34.45</ipv4></network></node>
```

*A node with location and data*

```xml
<node id='2'><network><ipv4>123.234.34.45</ipv4><ipv6>1234:5678:9abc:def0::5</ipv6><dns_name>domain.name.com</dns_name></network><location><country>Sweden</country><latitude>59.324603</latitude><longitude>18.055355</longitude></location><data>the data</data></node>
```

#### `400` · text/plain

```text
Node does not exist.
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Node not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/node/{node_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /node/{node_id} <a id="putv1node"></a>

**Modify a node**

Replaces the node's network, location and data with the body. Fields left out are
**cleared**: sending only `<dns_name>` removes the node's IPv4 and IPv6 addresses.
`<tenant>` is ignored (a node can't move to another tenant). Same body format and
validation as `POST /node`; at least one of
`<ipv4>`, `<ipv6>` and `<dns_name>` is needed.

Only the owner of the node's tenant may call it; anyone else gets `403`. Returns
the updated node.

### Request

`PUT https://api.cloudbackend.com/v1/node/{node_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `node_id` | path | yes | integer | Id of the cloud node. |

#### Body

`application/xml` (required), root element `<node>`

```xml
<node>
  <network>
    <dns_name>a.b.com</dns_name>
  </network>
</node>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The updated node |
| `400` | No node with this id, an invalid body, or the update failed |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | The caller is not the owner of the node's tenant (`X-Error-Code` 7001) |
| `404` | Node id `0` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<node>`

```xml
<node id='2'><network><dns_name>a.b.com</dns_name></network></node>
```

#### `400` · text/plain

*No node with this id*

```text
Node does not exist.
```

*Invalid IPv4 address*

```text
Invalid ipv4 address.
```

*Invalid IPv6 address*

```text
Invalid ipv6 address.
```

*Invalid DNS name*

```text
Invalid DNS address.
```

*No network address given*

```text
Must specify at least one network subtag (ipv4, ipv6, dns_name).
```

*Invalid latitude*

```text
Invalid input latitude.
```

*Invalid longitude*

```text
Invalid input longitude.
```

*Only one of latitude and longitude*

```text
Must supply both latitude and longitude or not not at all.
```

*Updating failed*

```text
Could not update node.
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
Node not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/node/{node_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<node>
  <network>
    <dns_name>a.b.com</dns_name>
  </network>
</node>'
```

---

## GET /organizations <a id="getv1organizations"></a>

**List organizations**

Lists the tenants (organizations) owned by the logged-in identity.

Each `<organization>` gives the tenant group `id`, its `parentGroupId`, `name`,
`signupSourceId` (the tenant id) and `signupSource` (the tenant name), followed by:

- `<subscription>` — the caller's own subscription (product, price, VAT, payment
  method, next charge, period); it is the same for every tenant in the list.
- `<limits>` — the tenant's API call limit (`api`), the object storage limit of the
  subscription's account type (`storage`), and the allowed numbers of users (`user`)
  and groups (`groups`) of the subscription.

Tenants that were not completely created are included; deleted tenants are not. An
identity that owns no tenant gets `<organizations></organizations>`.

### Request

`GET https://api.cloudbackend.com/v1/organizations`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Tenants owned by the caller |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<organizations>`

```xml
<organizations><organization id="17179869700" parentGroupId="17179869184" name='mytenant' signupSourceId="58" signupSource='mytenant'><subscription product='FREE' productId='0' description='No current subscription' price='0' vat='0' paymentMethod='' nextCharge='0' period='0'/><limits api='30000' storage='1073741824' user='25' groups='6'/></organization></organizations>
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
curl -X GET "https://api.cloudbackend.com/v1/organizations" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /organizations <a id="postv1organizations"></a>

**Create an organization**

Creates a new tenant (organization) owned by the logged-in identity. Only identities of
the `cloudbackend` or `xios` tenant may create tenants.

The body is an `<organization>` element with the attributes:

- `name` (required) — tenant name: lower-case letters and digits only, not `master`,
  and not used by any existing or deleted tenant.
- `key` (required when creating a top-level tenant, which is the normal case) — an
  activation key issued to the caller for creating an organization. The key is
  consumed on success.
- `parent` (optional) — parent group id; `0` or left out means the root group, which
  is what a tenant should use.
- `displayname` (optional) — display name for the tenant's defaults; defaults to
  `name`.

The tenant group, tenant settings and the owner's sessions in the new tenant are set
up before the call returns `204 No Content`. If an earlier attempt by the same owner
stopped half-way, creating the same name again completes it. Needs
`Content-Type: text/xml` or `application/xml`.

### Request

`POST https://api.cloudbackend.com/v1/organizations`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<organization>`

```xml
<organization name="mytenant" key="{activation_key}" displayname="My Tenant" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Tenant created |
| `400` | Bad Request — `Tenant name must not be empty`, `Tenant names must only use characters a-z 0-9`, `Tenant name is reserved`, `Malformed XML at line L, column C: …` or `Invalid or incomplete XML in the request.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden` (the caller may not create tenants) or `You do not have the correct key to create an organisation`. |
| `404` | Not Found — `Organization owner not found`. |
| `409` | Conflict — the name is used by another tenant. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — `Tenant creation failed, please try again`. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `409` · text/plain

```text
Tenant with that name already exists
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
curl -X POST "https://api.cloudbackend.com/v1/organizations" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<organization name="mytenant" key="{activation_key}" displayname="My Tenant" />'
```

---

## POST /organizations/{group_id} <a id="postv1organizationsid"></a>

**Create an organization (alias)**

Same as `POST /organizations`: the request is handled by the same code and
`{group_id}` is ignored. Use `POST /organizations` instead.

### Request

`POST https://api.cloudbackend.com/v1/organizations/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Ignored. |

#### Body

`application/xml` (required), root element `<organization>`

```xml
<organization name="mytenant" key="{activation_key}" displayname="My Tenant" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Tenant created |
| `400` | Bad Request — invalid tenant name or malformed XML (texts as for `POST /organizations`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not create tenants, or the activation key is wrong. |
| `409` | Conflict — `Tenant with that name already exists`. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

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
curl -X POST "https://api.cloudbackend.com/v1/organizations/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<organization name="mytenant" key="{activation_key}" displayname="My Tenant" />'
```

---

## GET /organizations/{group_id}/api/calls <a id="getv1organizationsapicalls"></a>

**Get total API calls per month**

Returns the total number of API calls made by all identities of the caller's tenant,
per month, sorted by date. Each `<date>` is the first day of a month.

`start` and `end` limit the months: for October and November 2024 pass
`start=1727740800` (2024-10-01 00:00:00 UTC) and `end=1730419200`
(2024-11-01 00:00:00 UTC).

The caller must be owner or administrator of the tenant; anyone else gets
`400 Not owner or admin of tenant`. `{group_id}` is not used.

### Request

`GET https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Tenant group id (ignored; the caller's tenant is used). |
| `start` | query | no | integer · default `0` | First month to include, as Unix time (inclusive, compared with the first day of each month). `0` or omitted = no limit. |
| `end` | query | no | integer · default `0` | Last month to include, as Unix time (inclusive, compared with the first day of each month). `0` or omitted = no limit. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | API calls per month |
| `400` | The caller is not owner or administrator of the tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<calls>`

```xml
<calls><date value='2026-11-01T00:00:00Z' numCalls='2'/><date value='2026-12-01T00:00:00Z' numCalls='3893'/></calls>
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
curl -X GET "https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /organizations/{group_id}/api/calls/user/{user_id} <a id="getv1organizationsapicallsuser"></a>

**Get API calls for a user**

Returns the number of API calls one identity of the caller's tenant made per month,
for all months, sorted by date. Deleted identities that are still stored are
included, as this is historical data.

The caller must be owner or administrator of the tenant, and the identity must belong
to it. `{group_id}` is not used.

### Request

`GET https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls/user/{user_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Tenant group id (ignored; the caller's tenant is used). |
| `user_id` | path | yes | integer | Identity whose calls are counted. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | API calls per month |
| `400` | The caller is not owner or administrator of the tenant, or the identity is unknown or not in the caller's tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<calls>`

```xml
<calls><user id='12884902043' date='2026-12-01T00:00:00Z' numCalls='1'/></calls>
```

#### `400` · text/plain

*Not owner or admin*

```text
Not owner or admin of tenant
```

*Unknown identity, or one of another tenant*

```text
Invalid user id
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
curl -X GET "https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls/user/{user_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /organizations/{group_id}/api/calls/user/{user_id}/block <a id="getv1organizationsapicallsuserblock"></a>

**Get user blocked status**

Returns whether an identity of the caller's tenant is blocked from calling APIs
(`blocked='true'`) or not (`blocked='false'`). Same as the GET on the `/unblock` path.

The caller must be owner or administrator of a tenant, and the identity must belong to
that tenant. `{group_id}` is not used: the tenant is the one the caller owns or
administers.

### Request

`GET https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls/user/{user_id}/block`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Tenant group id (ignored; the caller's tenant is used). |
| `user_id` | path | yes | integer | Identity to check. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Blocked status |
| `400` | Bad Request — the caller is not owner or administrator of a tenant (`Not owner or admin of tenant`), or the identity is unknown or not in the caller's tenant (`Invalid user id`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<user>`

```xml
<user id='{user_id}' blocked='true'/>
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
curl -X GET "https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls/user/{user_id}/block" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /organizations/{group_id}/api/calls/user/{user_id}/block <a id="postv1organizationsapicallsuserblock"></a>

**Block user from APIs**

Blocks an identity of the caller's tenant from calling any API until it is unblocked
with `POST /organizations/{group_id}/api/calls/user/{user_id}/unblock`. Blocked
identities are listed by `GET /organizations/{group_id}/api/calls/users/blocked`.
Every call of a blocked identity then fails with `503` and the text
`Your user account has been blocked from making API calls by the tenant owner.`

The caller must be owner or administrator of a tenant; the identity must belong to that
tenant and must not be the tenant owner. `{group_id}` is not used. No request body.

### Request

`POST https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls/user/{user_id}/block`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Tenant group id (ignored; the caller's tenant is used). |
| `user_id` | path | yes | integer | Identity to block. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Identity blocked |
| `400` | Bad Request — the caller is not owner or administrator of a tenant, or the identity is unknown, not in the caller's tenant, or the tenant owner (`Invalid user id`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Invalid user id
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
curl -X POST "https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls/user/{user_id}/block" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /organizations/{group_id}/api/calls/user/{user_id}/unblock <a id="getv1organizationsapicallsuserunblock"></a>

**Get user blocked status**

Returns whether an identity of the caller's tenant is blocked from calling APIs
(`blocked='true'`) or not (`blocked='false'`). Same as the GET on the `/block` path.

The caller must be owner or administrator of a tenant, and the identity must belong to
that tenant. `{group_id}` is not used: the tenant is the one the caller owns or
administers.

### Request

`GET https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls/user/{user_id}/unblock`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Tenant group id (ignored; the caller's tenant is used). |
| `user_id` | path | yes | integer | Identity to check. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Blocked status |
| `400` | Bad Request — the caller is not owner or administrator of a tenant (`Not owner or admin of tenant`), or the identity is unknown or not in the caller's tenant (`Invalid user id`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<user>`

```xml
<user id='{user_id}' blocked='false'/>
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
curl -X GET "https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls/user/{user_id}/unblock" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /organizations/{group_id}/api/calls/user/{user_id}/unblock <a id="postv1organizationsapicallsuserunblock"></a>

**Unblock user from APIs**

Lets an identity of the caller's tenant call APIs again after it was blocked with
`POST /organizations/{group_id}/api/calls/user/{user_id}/block`.

The caller must be owner or administrator of a tenant; the identity must belong to that
tenant and must not be the tenant owner. `{group_id}` is not used. No request body.

### Request

`POST https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls/user/{user_id}/unblock`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Tenant group id (ignored; the caller's tenant is used). |
| `user_id` | path | yes | integer | Identity to unblock. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Identity unblocked |
| `400` | Bad Request — the caller is not owner or administrator of a tenant, or the identity is unknown, not in the caller's tenant, or the tenant owner (`Invalid user id`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Invalid user id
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
curl -X POST "https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls/user/{user_id}/unblock" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /organizations/{group_id}/api/calls/users <a id="getv1organizationsapicallsusers"></a>

**Get API calls per user**

Returns the number of API calls each identity of the caller's tenant made per month.
Months are sorted by date; within a month the identities are sorted by number of
calls, then user id. Deleted identities that are still stored are included, as this
is historical data.

`start` and `end` limit the months as in
`GET /organizations/{group_id}/api/calls`.

The caller must be owner or administrator of the tenant; anyone else gets
`400 Not owner or admin of tenant`. `{group_id}` is not used.

### Request

`GET https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls/users`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Tenant group id (ignored; the caller's tenant is used). |
| `start` | query | no | integer · default `0` | First month to include, as Unix time (inclusive, compared with the first day of each month). `0` or omitted = no limit. |
| `end` | query | no | integer · default `0` | Last month to include, as Unix time (inclusive, compared with the first day of each month). `0` or omitted = no limit. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | API calls per month and identity |
| `400` | The caller is not owner or administrator of the tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<calls>`

```xml
<calls><date value='2026-12-01T00:00:00Z'><user id='12884902037' date='2026-12-01T00:00:00Z' numCalls='1'/><user id='12884902043' date='2026-12-01T00:00:00Z' numCalls='1'/></date></calls>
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
curl -X GET "https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls/users" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /organizations/{group_id}/api/calls/users/blocked <a id="getv1organizationsapicallsusersblocked"></a>

**List blocked users**

Lists the identities of the caller's tenant that are blocked from calling APIs (see
`POST …/block`).

The caller must be owner or administrator of the tenant; anyone else gets
`400 Not owner or admin of tenant`. `{group_id}` is not used.

### Request

`GET https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls/users/blocked`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Tenant group id (ignored; the caller's tenant is used). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Blocked identities |
| `400` | The caller is not owner or administrator of the tenant |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<blockedUsers>`

*One blocked identity*

```xml
<blockedUsers><user id='12884902043'/></blockedUsers>
```

*None blocked*

```xml
<blockedUsers></blockedUsers>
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
curl -X GET "https://api.cloudbackend.com/v1/organizations/{group_id}/api/calls/users/blocked" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /ratings <a id="deletev1ratings"></a>

**Remove a rating**

Removes the caller's own rating of an object, and subtracts it from the
object's totals. If the caller has not rated the object, nothing changes.

Requires a logged-in identity (the public user gets `403`). The rating
definition's ACL must give the caller DELETE access (an ACL of `0` allows
everyone). The object is identified by `item_id` and `parent_id`, and its
datatype must match the rating definition.

Returns `204 No Content`. No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/ratings`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `name` | query | yes | string | Name of the rating definition (defined for a datatype in the tenant). |
| `item_id` | query | yes | integer | Id of the rated object. |
| `parent_id` | query | yes | integer | Id of the container holding the object. |
| `item_kind` | query | no | string · one of `document` · default `document` | Kind of rated item. Only `document` (an object) is supported; any other value returns `400 Invalid item_kind`. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Rating removed |
| `400` | Missing or invalid parameter, unknown rating name, or the object cannot be rated with this definition |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Public user, or the rating ACL denies DELETE |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*parent_id missing*

```text
Missing parent_id
```

*No rating definition with that name*

```text
Rating name does not exist
```

*Object's datatype does not match the definition*

```text
It's not possible to rate this document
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
curl -X DELETE "https://api.cloudbackend.com/v1/ratings?name={name}&item_id={item_id}&parent_id={parent_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /ratings <a id="getv1ratings"></a>

**Get ratings**

Returns the rating totals of an object for one rating definition, and what the
caller rated it.

Can be called by a logged-in identity or by the public user (no credentials).
The rating definition's ACL must give the caller READ access (an ACL of `0`
allows everyone). The object is identified by `item_id` and `parent_id`, and
its datatype must match the rating definition.

The response is a single `<rating>` element: `name`, `min_value` and
`max_value` of the definition, `total_ratings` (number of ratings),
`sum_ratings` (sum of all ratings), `user_rating` (the caller's rating, `0` if
none) and `user_has_rated` (`true`/`false`; always `false` for the public
user).

### Request

`GET https://api.cloudbackend.com/v1/ratings`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `name` | query | yes | string | Name of the rating definition (defined for a datatype in the tenant). |
| `item_id` | query | yes | integer | Id of the rated object. |
| `parent_id` | query | yes | integer | Id of the container holding the object. |
| `item_kind` | query | no | string · one of `document` · default `document` | Kind of rated item. Only `document` (an object) is supported; any other value returns `400 Invalid item_kind`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Rating totals and the caller's rating |
| `400` | Missing or invalid parameter, unknown rating name, invalid object, or the object cannot be rated with this definition |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | The rating ACL denies READ |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<rating>`

```xml
<rating name="dt1-acl3" min_value="-100" max_value="100" total_ratings="0" sum_ratings="0" user_rating="0" user_has_rated="false" />
```

#### `400` · text/plain

*parent_id missing*

```text
Missing parent_id
```

*Unsupported item_kind*

```text
Invalid item_kind
```

*item_id/parent_id do not name an object*

```text
Invalid folder id or document id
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
curl -X GET "https://api.cloudbackend.com/v1/ratings?name={name}&item_id={item_id}&parent_id={parent_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /ratings <a id="postv1ratings"></a>

**Rate an item**

Rates an object, or changes the caller's earlier rating of it. The totals are
updated: a first rating adds one to `total_ratings`, a changed rating only
adjusts `sum_ratings`.

Can be called by a logged-in identity or by the public user (no credentials).
Public ratings are not stored per user, so every public call counts as a new
rating. The rating definition's ACL must give the caller WRITE access (an ACL
of `0` allows everyone). The object is identified by `item_id` and
`parent_id`, and its datatype must match the rating definition. `rating` must
lie between the definition's minimum and maximum.

Returns `204 No Content`. No request body; all input is in query parameters.

### Request

`POST https://api.cloudbackend.com/v1/ratings`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `name` | query | yes | string | Name of the rating definition (defined for a datatype in the tenant). |
| `item_id` | query | yes | integer | Id of the object to rate. |
| `parent_id` | query | yes | integer | Id of the container holding the object. |
| `item_kind` | query | no | string · one of `document` · default `document` | Kind of rated item. Only `document` (an object) is supported; any other value returns `400 Invalid item_kind`. |
| `rating` | query | no | integer | The rating value, between the definition's `min_value` and `max_value` (may be negative). Defaults to `0` if omitted. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Rating stored |
| `400` | Missing or invalid parameter, rating out of range, unknown rating name, or the object cannot be rated with this definition |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | The rating ACL denies WRITE |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

*Below the minimum*

```text
Rating value is less than min value
```

*Above the maximum*

```text
Rating value is greater than max value
```

*No rating definition with that name*

```text
Rating name does not exist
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
curl -X POST "https://api.cloudbackend.com/v1/ratings?name={name}&item_id={item_id}&parent_id={parent_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /referral <a id="postv1referral"></a>

**Validate a referral code**

Checks whether a referral (campaign) code is valid for the tenant the request is
made against. No authentication is required.

The tenant is resolved from the `Tenant` request header, the `?tenant=` query
parameter, the `tenant` cookie or the host name, in that order. The code is looked
up among the tenant's referral codes and campaign codes for the given action; when
`email` is given, the code is also checked for having already been used by that
e-mail address.

The request body is a `<validCode>` element:

- `code` (required) — the referral code to check.
- `email` (optional) — e-mail address of the identity about to use the code.
- `action` (optional) — the campaign action. Only `signup` is accepted (the
  default); any other value returns 400.

The response echoes the attributes in a `<response>` element whose text is the
result: `VALID_CODE`, `INVALID_CODE` (unknown or expired code) or `INVALID_EMAIL`
(the e-mail address has already used this code). The `action` attribute is empty
when no action was sent.

### Request

`POST https://api.cloudbackend.com/v1/referral`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant` | query | no | string | Tenant key, used only when no `Tenant` header is sent. Selects the tenant whose referral campaigns are checked. |

#### Body

`application/xml` (required), root element `<validCode>`

```xml
<validCode code="ABC123" email="new.user@example.com" action="signup" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Validation result |
| `400` | Body is not a `<validCode>` element, `code` is missing, `action` is not `signup`, or the tenant is unknown or has no referral campaign owner |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<response>`

*Code is valid*

```xml
<response code='ABC123' email='new.user@example.com' action='signup'>VALID_CODE</response>
```

*Code already used by this e-mail address*

```xml
<response code='ABC123' email='new.user@example.com' action='signup'>INVALID_EMAIL</response>
```

*Unknown or expired code*

```xml
<response code='NOPE' email='' action=''>INVALID_CODE</response>
```

#### `400` · text/plain

*Root element is not <validCode>*

```text
Invalid action for POST-request
```

*No code attribute*

```text
Missing code-value
```

*action other than signup*

```text
Invalid action-code
```

*An attribute can't be read*

```text
Invalid code, email or action entry
```

*Unknown tenant, or one without referral campaigns*

```text
Unknown or missing tenant
```

*The body can't be processed*

```text
Could not process request
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/referral" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<validCode code="ABC123" email="new.user@example.com" action="signup" />'
```

---

## GET /version <a id="getv1version"></a>

**Get API version**

Returns the version string of the running service as plain text (the response has no
`Content-Type` header). No authentication.

### Request

`GET https://api.cloudbackend.com/v1/version`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | API version |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
0.1.1-
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/version" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /healthcheck <a id="getv1healthcheck"></a>

**Health check**

Checks that the service is up and can read from the database. No authentication is required.

Returns 200 with an empty body and no `Content-Type` header when healthy. On a
microcloud build the body is `<microcloud/>`.

### Request

`GET https://api.cloudbackend.com/v1/healthcheck`

Needs no session token: the description above says how this operation is authorized.

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Service is healthy. Empty body (or `<microcloud/>` on a microcloud build). |
| `500` | `Database connection error.` |

#### `200` · application/xml

```xml
<microcloud/>
```

#### `500` · text/plain

```text
Database connection error.
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/healthcheck"
```

---

## POST /callai <a id="postv1callai"></a>

**Proxy a request to the AI provider**

Forwards a request to the configured AI provider and returns the raw provider
response along with token usage. The provider payload is carried verbatim inside
`<http-data>`, normally in a CDATA section, and is not interpreted by the service.
With `result-cdata="false"` on `<proxy>` the provider's response is returned
XML-escaped in `<data>` instead of in a CDATA section.

Can be called by a logged-in identity or by the public user (no credentials).

**Daily limit per tenant.** Each tenant has a daily AI token budget: a tenant whose
owner has a paid CloudBackend account uses its own configured limit, other tenants the
limit of the FREE account type, or a small fixed daily allowance if that is not set.
When the day's usage has reached the limit the call fails with
`403 Input token limit exceeded for today`; a tenant with a limit of `0` gets
`403 This tenant doesn't allow AI usage`. `totalInputTokenUsage` and
`totalOutputTokenUsage` in the response are the tenant's totals for today,
including this call.

Compare `/call/{group_id}`, which proxies to a group's configured endpoint.

### Request

`POST https://api.cloudbackend.com/v1/callai`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<proxy>`

```xml
<proxy>
  <http-data><![CDATA[{
    "model": "claude-sonnet-4-5",
    "max_tokens": 1,
    "messages": [
      {"role": "user", "content": "..."}
    ]
  }]]></http-data>
</proxy>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Proxy result. `serverHttpCode` carries the provider's own status code, so a 200 here does not by itself mean the provider call succeeded. |
| `401` | Unauthorized (wrong credentials; no credentials at all run as the public user) |
| `403` | The tenant's daily AI token limit is reached, or the tenant doesn't allow AI usage |
| `500` | Internal Server Error, e.g. when the payment state of the tenant's owner can't be read |

#### `200` · application/xml · `<result>`

```xml
<result>
  <curlCode>0</curlCode>
  <serverHttpCode>200</serverHttpCode>
  <totalInputTokenUsage>{tokens}</totalInputTokenUsage>
  <totalOutputTokenUsage>{tokens}</totalOutputTokenUsage>
  <dataContentType>application/json</dataContentType>
  <data><![CDATA[{provider_response_body}]]></data>
</result>
```

#### `403` · text/plain

*Daily limit reached*

```text
Input token limit exceeded for today
```

*The tenant's limit is 0*

```text
This tenant doesn't allow AI usage
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/callai" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<proxy>
  <http-data><![CDATA[{
    "model": "claude-sonnet-4-5",
    "max_tokens": 1,
    "messages": [
      {"role": "user", "content": "..."}
    ]
  }]]></http-data>
</proxy>'
```

---
