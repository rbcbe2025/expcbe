# REST API — Authentication

23 operations. Every request needs `Authorization: WRAP access_token=<session_token>` except the ones that authenticate. Bodies are `application/xml` unless the card says otherwise.

## POST /login <a id="postv1login"></a>

**Log in**

Logs in an identity and returns its profile, a new session token and the
drives and group tree it belongs to. This is normally the first call a client
makes.

**Credentials** are checked before the call runs, from the `Authorization`
header:

- HTTP Basic (`Basic base64(username:password)`). The username may also be the
  identity's e-mail address when it is unique within the tenant.
- HTTP Digest.
- An existing session token: `WRAP access_token=<session>` (or the
  `?access_token=` / `?session=` query parameter).
- A tenant OAuth2 access token: `Bearer <JWT>` issued by the tenant's Keycloak
  realm.

The **tenant** is identified by the `Tenant` request header (or the `?tenant=`
query parameter, a `tenant` cookie, or the host name). A missing or unknown
tenant name is not rejected as such: the login runs against a default tenant
where the identity is not found, and returns `401 Invalid username or password`.
A login with a session token needs no tenant; the token selects it.

**Session token.** Every successful call creates a new session; its token is
returned in `<session>`. Send it as `Authorization: WRAP access_token=<session>`
on later calls instead of the password. End it with
`POST /logout`.

**MFA.** If the identity has e-mail MFA turned on, a login with username and
password but without `<code>` generates a 6-digit code, e-mails it to the
identity and returns `401 Missing mfa code` (error number 7130). A new code is
e-mailed on each call without `<code>`. Repeat the call with the code in
`<code>` within 5 minutes to finish the login; a wrong or expired code returns
`401 Invalid mfa code` (7131). If the identity has no e-mail address, the call
returns `400 Missing user email`. A login with a session token needs no code
(turning MFA on or off ends the identity's sessions). Sending a `<code>` for an
identity without MFA returns `400 MFA is not enabled for this user; omit the code`.

Login also works while the tenant is blocked for unpaid invoices.

**Request body.** Required: an XML document with any root element (by convention
`<login/>`) and the `Content-Type` `application/xml` or `text/xml`; another
content type returns `415`. An empty or non-XML body returns
`400 Malformed XML at line 1, column 1: ...`. Optional child elements:

- `<code>` — the e-mailed MFA code.
- `<client>` — a client name, stored as the `client` attribute of
  `<lastlogin>`.
- `<tenant_client>` — a client name stored for the tenant's login statistics.

**Response.** `<loginResponse>` with `<userid>`, `<username>`, `<firstname>`,
`<lastname>`, `<locale>`, `<lastlogin client="">` (previous login time),
`<logins>` (login count), the ids of the identity's system containers
(`<home>`, `<library>`, `<in>`, `<out>`), `<contacts>` (contacts group id),
`<settings>`, `<params>` (an XML fragment), `<session>`, `<pollinterval>`
(seconds), `<verified>` (verification time, empty if not verified), `<eula>`,
`<drives>` and the identity's group tree (`<group>` with tenant groups and
roles). Depending on the account it also contains `<branding>` (tenant
branding; omitted for the legacy default tenant), `<managed>` (account managed
by an external marketplace), `<externalPayment>`, `<associatedAccount>`,
`<adminAccount>` and `<businessAccount>`.

**Throttling.** After too many wrong passwords or MFA codes for the identity, or
from the client address, the call answers `429 Too Many Requests` with a
`Retry-After` header (seconds), even with the right credentials, until the block
ends.

The login response is not renamed to the public naming: drive and group
entries carry `folderId` (the container id) exactly as shown in the example.

### Request

`POST https://api.cloudbackend.com/v1/login`

Authenticates the caller — no session token yet. Send HTTP basic credentials.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `Tenant` | header | no | string | Name of the identity's tenant. Needed with a username and password or a bearer token, unless the host name selects the tenant (tenant owners log in at `api.cloudbackend.com` without it). Not needed with a session token. |

#### Body

`application/xml` (required), root element `<login>`

*Log in*

```xml
<login />
```

*Log in with the e-mailed MFA code*

```xml
<login>
  <code>{mfa_code}</code>
</login>
```

*Log in and record the client name*

```xml
<login>
  <client>my-app</client>
</login>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Logged in |
| `400` | Malformed body, an MFA code sent for an identity without MFA, or MFA turned on and the identity has no e-mail address |
| `401` | Unauthorized. `Missing mfa code` has `X-Error-Code: 7130`, `Invalid mfa code` has `X-Error-Code: 7131`. |
| `403` | Forbidden — the account is suspended (`X-Error-Code: 7000`), the tenant does not allow free users (`7000`), or the session token used was not used for 7 days. |
| `415` | Content-Type is not `application/xml` or `text/xml` |
| `429` | Too Many Requests — too many failed attempts for the identity or from the client address. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<loginResponse>`

```xml
<loginResponse>
  <userid>12884901977</userid>
  <username>testTenantCBE</username>
  <firstname>test</firstname>
  <lastname>tenant</lastname>
  <locale>en_US</locale>
  <lastlogin client="">2026-08-06T13:24:45Z</lastlogin>
  <logins>70</logins>
  <home>8589935539</home>
  <library>8589935540</library>
  <in>8589935541</in>
  <out>8589935542</out>
  <contacts>17179869476</contacts>
  <settings>xios</settings>
  <params />
  <session>4dbdf238d75385e6fe2b3ed36f2d1fd4</session>
  <pollinterval>10</pollinterval>
  <verified />
  <branding partner="cloudbackend" bgcolor="" hcolor="" href="" visible="false" />
  <eula version="1200" accepted="2023-08-30T11:04:51Z" />
  <drives>
    <drive>
      <driveId>30064771318</driveId>
      <ownerId isGroupId="false">12884901977</ownerId>
      <folderId>8589935539</folderId>
      <sysname>xios</sysname>
      <name />
      <system>home</system>
      <currentSize>2515108</currentSize>
      <quotaLimit>104857600</quotaLimit>
      <maxFileSize>157286400</maxFileSize>
      <readLocked>false</readLocked>
      <writeLocked>false</writeLocked>
      <created>2023-08-30T11:04:51Z</created>
    </drive>
    <drive>
      <driveId>30064771319</driveId>
      <ownerId isGroupId="false">12884901977</ownerId>
      <folderId>8589935540</folderId>
      <sysname>lib</sysname>
      <name />
      <system>library</system>
      <currentSize>0</currentSize>
      <quotaLimit>1073741824</quotaLimit>
      <maxFileSize>157286400</maxFileSize>
      <readLocked>false</readLocked>
      <writeLocked>false</writeLocked>
      <created>2023-08-30T11:04:51Z</created>
    </drive>
    <drive>
      <driveId>30064771320</driveId>
      <ownerId isGroupId="false">12884901977</ownerId>
      <folderId>8589935541</folderId>
      <sysname>in</sysname>
      <name />
      <system>incoming</system>
      <currentSize>152</currentSize>
      <quotaLimit>1073741824</quotaLimit>
      <maxFileSize>157286400</maxFileSize>
      <readLocked>false</readLocked>
      <writeLocked>false</writeLocked>
      <created>2023-08-30T11:04:51Z</created>
    </drive>
    <drive>
      <driveId>30064771321</driveId>
      <ownerId isGroupId="false">12884901977</ownerId>
      <folderId>8589935542</folderId>
      <sysname>out</sysname>
      <name />
      <system>outgoing</system>
      <currentSize>879</currentSize>
      <quotaLimit>1073741824</quotaLimit>
      <maxFileSize>157286400</maxFileSize>
      <readLocked>false</readLocked>
      <writeLocked>false</writeLocked>
      <created>2023-08-30T11:04:51Z</created>
    </drive>
  </drives>
  <group id="17179869184" name="cbe">
    <group id="17179869480" memberId="12884901979" driveId="30064771322" folderId="8589935543" name="testtenantcbe" alias="testTenantCBE" owner="true" tenantgroup="true">
      <group id="17179869481" role="Owner" />
      <group id="17179869482" role="Administrator" />
    </group>
    <group id="17186674102" memberId="12884901978" driveId="30064771301" folderId="8589935518" name="cloudbackend" alias="testTenantCBE" tenantgroup="true" />
  </group>
</loginResponse>
```

#### `400` · text/plain

*Empty or non-XML body*

```text
Malformed XML at line 1, column 1: Document is empty
```

*A code was sent for an identity without MFA*

```text
MFA is not enabled for this user; omit the code
```

*MFA is on but the identity has no e-mail address*

```text
Missing user email
```

#### `401` · text/plain

*Invalid username or password (also when the tenant is missing or wrong)*

```text
Invalid username or password
```

*No credentials, or an unknown session token*

```text
You need to provide credentials to access this resource
```

*MFA is on and no code was sent (a code has been e-mailed)*

```text
Missing mfa code
```

*Wrong or expired MFA code*

```text
Invalid mfa code
```

#### `403` · text/plain

*The account is suspended*

```text
Account suspended
```

*The tenant does not allow free users*

```text
Free users can't use this API
```

*The session token has expired*

```text
session expired
```

#### `415` · text/plain

```text
Content-Type must be application/xml or text/xml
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
curl -X POST "https://api.cloudbackend.com/v1/login" \
  -u "{username}:{password}" \
  -H "Tenant: {tenant}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<login />'
```

---

## DELETE /login <a id="deletev1login"></a>

**Log out (no-op)**

Kept for compatibility with the SOAP `logoff` action. It authenticates the
caller and returns an empty `<logoffResponse>`, but it does **not** invalidate
the session token in the current code. To end a session, call
`POST /logout` with the token, or
`DELETE /sessions` to end all
sessions of the identity.

The request needs an XML body (any root element, e.g. `<logoff/>`) with the
`Content-Type` `application/xml` or `text/xml`; another content type returns
`415`, and an empty body returns `400`.

### Request

`DELETE https://api.cloudbackend.com/v1/login`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<logoff>`

```xml
<logoff/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Empty logoff response |
| `400` | Bad Request — the body is empty or not XML |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Content-Type is not `application/xml` or `text/xml` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<logoffResponse>`

```xml
<logoffResponse></logoffResponse>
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
Content-Type must be application/xml or text/xml
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/login" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<logoff/>'
```

---

## GET /sessions <a id="getv1sessions"></a>

**List sessions**

Lists all sessions of the authenticated identity, oldest first, including ones that
have expired but were not yet purged. Each `<user-session>` has the session id
(`sessionId`) and the identity id (`userId`); no times. No request body.

### Request

`GET https://api.cloudbackend.com/v1/sessions`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of sessions |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<sessions>`

```xml
<sessions><totalResults>2</totalResults><user-session sessionId='00000000000000000000000000000001' userId='12884901977'/><user-session sessionId='00000000000000000000000000000002' userId='12884901977'/></sessions>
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
curl -X GET "https://api.cloudbackend.com/v1/sessions" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /sessions <a id="deletev1sessions"></a>

**End all sessions**

Ends all sessions of the authenticated identity, including the session used to make
this call. Returns the number of sessions ended as bare text (e.g. `3`); the response
has no `Content-Type` header. No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/sessions`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Number of sessions deleted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
3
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
curl -X DELETE "https://api.cloudbackend.com/v1/sessions" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /sessions <a id="postv1sessions"></a>

**End the current session**

Same handler as `POST /logout`: ends the
session whose token is used to make this call. The call must be authenticated with
a session token (`Authorization: WRAP access_token=<session>`); that token is
deleted and can no longer be used. Other sessions of the identity stay valid — use
`DELETE /sessions` to end them all.

The token must be in the `Authorization` header. A token passed as the
`?access_token=` or `?session=` query parameter authenticates the call but is not
ended: the call returns `404 Requires token login`, as it does for Basic or Digest
authentication.

Returns the bare text `success` (no `Content-Type` header). Calling again with the
same token returns `401`, because the token no longer exists. No request body.

### Request

`POST https://api.cloudbackend.com/v1/sessions`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Session ended |
| `401` | Unauthorized — the token was already ended or is unknown |
| `404` | The call was not authenticated with a session token in the `Authorization` header |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
success
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

*Authenticated with a password, or the token was sent in the query string*

```text
Requires token login
```

*The session ended between authentication and this call (rare)*

```text
Session not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/sessions" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /auth <a id="postv1auth"></a>

**Authenticate SyncML user**

Verifies the credentials of a SyncML client. This call needs no credentials of its
own (anonymous); it returns 204 when the credentials in the body are valid and an
error otherwise. It does not create a session.

The body root must be `<syncML>` with the child elements `<username>`, `<digest>` and
`<nonce>`, all required:

- `<nonce>` is a nonce chosen by the client.
- `<digest>` is `base64(md5(userDigest + ":" + nonce))`, where `userDigest` is
  `base64(md5(lower-case username + ":" + password))`. The nonce string is used as
  sent (not decoded).

The user is looked up in the tenant named by the `tenant` query parameter; only this
parameter is used, not the `Tenant` header. If that tenant does not allow free users,
identities on the `FREE` account type are refused; a suspended identity gets
`403 Account suspended`.

An unknown user, a user without a SyncML digest and a wrong digest all return the
same `403 Authentication failed`, so the response does not tell whether a username
exists. Only an unknown tenant returns `404`.

Failed attempts are limited like password logins and count toward the same block
for that username: after too many failures the call returns `429` with a
`Retry-After` header, even for a correct digest, until the block ends.

### Request

`POST https://api.cloudbackend.com/v1/auth`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant` | query | yes | string | Name of the tenant the user belongs to. Only this query parameter is used (not the `Tenant` header); without it, or with an unknown tenant, the call returns `404 Tenant not found`. |

#### Body

`application/xml` (required), root element `<syncML>`

```xml
<syncML>
  <username>{username}</username>
  <digest>{digest}</digest>
  <nonce>{nonce}</nonce>
</syncML>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Credentials are valid |
| `400` | Bad Request — the body is not well-formed XML |
| `403` | Forbidden — `Authentication failed` (unknown user, no SyncML digest, or wrong digest), `Account suspended` or `Free users can't use this API`; all with `X-Error-Code: 7000` |
| `404` | Not Found — `Tenant not found` |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `422` | Unprocessable Entity — `Invalid root element: …` or `Required syncML element(s) missing` |
| `429` | Too Many Requests — "Too many failed attempts, try again later". The `Retry-After` header gives the seconds to wait. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `403` · text/plain

*Unknown user, no SyncML digest, or wrong digest*

```text
Authentication failed
```

*The identity is suspended*

```text
Account suspended
```

#### `404` · text/plain

```text
Tenant not found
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

#### `422` · text/plain

*A required element is missing*

```text
Required syncML element(s) missing
```

*The root element is not syncML*

```text
Invalid root element: foo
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
curl -X POST "https://api.cloudbackend.com/v1/auth?tenant={tenant}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<syncML>
  <username>{username}</username>
  <digest>{digest}</digest>
  <nonce>{nonce}</nonce>
</syncML>'
```

---

## POST /logout <a id="postv1logout"></a>

**Log out (end the session)**

Ends the session whose token is used to make this call. The call must be
authenticated with a session token in the `Authorization` header
(`Authorization: WRAP access_token=<session>`); that token is deleted and can no
longer be used. Other sessions of the identity stay valid; use
`DELETE /sessions` to end them all.

A token passed as the `?access_token=` or `?session=` query parameter
authenticates the call but is not ended: the call returns `404 Requires token
login`, as it does for Basic or Digest authentication.

Returns the bare text `success` (no `Content-Type` header). Calling again with the
same token returns `401`, because the token no longer exists.

No request body.

### Request

`POST https://api.cloudbackend.com/v1/logout`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Session ended |
| `401` | Unauthorized — the token was already ended or is unknown |
| `404` | The call was not authenticated with a session token in the `Authorization` header |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
success
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

*Authenticated with a password, or the token was sent in the query string*

```text
Requires token login
```

*The session ended between authentication and this call (rare)*

```text
Session not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/logout" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /logout <a id="getv1logout"></a>

**List sessions (alias of /sessions)**

Same handler as `GET /sessions`:
lists all sessions of the authenticated identity, oldest first. Prefer `/sessions`.

### Request

`GET https://api.cloudbackend.com/v1/logout`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of sessions |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<sessions>`

```xml
<sessions><totalResults>2</totalResults><user-session sessionId='00000000000000000000000000000001' userId='12884901977'/><user-session sessionId='00000000000000000000000000000002' userId='12884901977'/></sessions>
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
curl -X GET "https://api.cloudbackend.com/v1/logout" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /logout <a id="deletev1logout"></a>

**End all sessions (alias of /sessions)**

Same handler as `DELETE /sessions`:
ends all sessions of the authenticated identity, including the one used to make this
call, and returns the number of sessions ended as plain text. Prefer `/sessions`.

No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/logout`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Number of sessions deleted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
3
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
curl -X DELETE "https://api.cloudbackend.com/v1/logout" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /recover <a id="getv1recover"></a>

**Request password recovery email**

Sends a password recovery email containing a recovery code. No credentials are
needed (anonymous).

Every request mails a new code and is counted. After too many requests for the
same account (default 10 in 15 minutes), more requests get `429 Too Many Requests`
with a `Retry-After` header until the block ends. Unknown users (`400`, "Unknown
user") are counted per client address.

Identify the account with either `user` or `email`: the username is looked up
first, and the e-mail address only if no identity has that username. Both are looked
up in the request's tenant (`Tenant` header, `?tenant=`, `tenant` cookie or host
name). Follow up with `POST /recover` to set the new password.

The body is `Ok` when the recovery e-mail was triggered and `Failed` (still status
200) when the e-mail event could not be triggered.

### Request

`GET https://api.cloudbackend.com/v1/recover`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user` | query | no | string | Username of the account to recover. Use this or `email`. |
| `email` | query | no | string | Email address of the account to recover. Use this or `user`. |
| `useDefault` | query | no | boolean | Send CloudBackend's default recovery email when the tenant has no e-mail rule of its own for `changePassword`. |
| `tenant` | query | no | string | Tenant the account belongs to. May also be supplied as the `Tenant` header. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | `Ok` if the recovery email was triggered, otherwise `Failed` |
| `400` | Bad Request — "Missing or empty user/email argument" or "Unknown user". |
| `429` | Too Many Requests — "Too many failed attempts, try again later". The `Retry-After` header gives the seconds to wait. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
Ok
```

#### `400` · text/plain

```text
Missing or empty user/email argument
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/recover" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /recover <a id="postv1recover"></a>

**Change password with recovery code**

Sets a new password using the recovery code emailed by `GET /recover`. No
credentials are needed (anonymous). The code is valid for 24 hours and is removed
after use; once it expires, request a new one.

The tenant is read only from the `?tenant=` query parameter, not from the `Tenant`
header.

A successful change ends all of the user's sessions and sends
`<updateUserSecurity action="passwordChanged">` to the user's drive listeners,
as with `POST /users/{user_id}`.

Wrong, missing and expired codes are counted per account, and unknown users per
client address. After too many failures (default 10 per account or 20 per address
in 15 minutes), the call answers `429 Too Many Requests` with a `Retry-After`
header, even when the code is right, until the block ends.

Identify the account with either `username` or `email` on the `<recover>`
element.

### Request

`POST https://api.cloudbackend.com/v1/recover`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `tenant` | query | yes | string | Tenant the account belongs to. Only this query parameter is used, not the `Tenant` header; without it the call returns `400 Missing or empty tenant argument`. |

#### Body

`application/xml` (required), root element `<recover>`

```xml
<recover code="{recovery_code}" username="{username}" password="{new_password}" />
```

*Identify the account by username*

```xml
<recover code="{recovery_code}" username="{username}" password="{new_password}" />
```

*Identify the account by email*

```xml
<recover code="{recovery_code}" email="{email}" password="{new_password}" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Password changed. Empty body. |
| `400` | Bad Request — missing `code`, `password`, `username`/`email` or `tenant`, "Unknown tenant", "Unknown user", "Confirmation code not found", "Confirmation code does not match", "Confirmation code expired", or the new password does not meet the tenant's password rules. |
| `429` | Too Many Requests — "Too many failed attempts, try again later". The `Retry-After` header gives the seconds to wait. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Missing or empty tenant argument
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/recover?tenant={tenant}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<recover code="{recovery_code}" username="{username}" password="{new_password}" />'
```

---

## GET /userauth <a id="getv1userauth"></a>

**Validate user and get HA1 session**

Validates the logged-in identity and returns an `HA1` session key (`HAS`) in an
`<auth>` element.

The `HAS` can be exchanged exactly once, within 5 minutes, for the identity's
`HA1` digest hash through the OpenID login handler
(`GET /openidlogin?op=login&has={HAS}`). The session is deleted when it is used.

No request body.

### Request

`GET https://api.cloudbackend.com/v1/userauth`

The specification does not say whether this operation needs a session token; it declares no security scheme anywhere. Try it without one first.

### Responses

| Status | Meaning |
| --- | --- |
| `200` | HA1 session key |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<auth>`

```xml
<auth>f086476c2100b3936106cb6ef39cd684</auth>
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
curl -X GET "https://api.cloudbackend.com/v1/userauth" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /users/{user_id}/mfa <a id="getusersmfa"></a>

**Get MFA status**

Returns the user's multi-factor authentication type in the `type` attribute:
`none` (MFA off) or `email` (a code is e-mailed at login). Only the user itself may
call it.

When MFA is on, requests authenticated with username/password are rejected with
`401 mfa must be used`; authenticate with a user session instead (see
`GET /users/{user_id}/session`, then pass `?session=...`).

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/mfa`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the user. Must be the logged-in user. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | MFA status |
| `401` | Unauthorized (also `mfa must be used` when MFA is on and no session is used) |
| `403` | Forbidden (not the logged-in user) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<mfa>`

```xml
<mfa userId='12884901977' type='none'/>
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
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/mfa" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/mfa <a id="postusersmfa"></a>

**Change MFA type**

Changes the user's MFA type. No request body. The new type and the verification code
are query parameters. Only the user itself may call it.

Turning on `email` is a two-step flow:

1. `POST ...?mfa=email` — a 6-digit code is e-mailed to the user; the result has
   `code="1"` and `<sentTo email='...'/>`. If the user has no e-mail address, the
   call returns `400 Missing user email`.
2. `POST ...?mfa=email&code=<code>` within 5 minutes — the result has `code="0"`
   and MFA is changed.

Turning MFA off (`mfa=none`) needs no code; sending one returns
`400 MFA is not enabled for this user; omit the code`. While MFA is on, calls with
username and password get `401 mfa must be used`, so authenticate this call with a
session token.

The response is `200` with `<mfaResult code message>`:
`0` = MFA changed, `1` = need MFA code (code sent), `2` = invalid MFA code.

When the change succeeds (`code="0"`), all of the user's sessions end, including
the one that made the call. The user's drive listeners get
`<updateUserSecurity action="mfaChanged">`. Log in again with the new MFA method.

Wrong codes are counted per user. After too many (default 10 in 15 minutes),
further codes are refused with `429 Too Many Requests` and a `Retry-After` header.
The same limit applies to the MFA `<code>` in `POST /login`.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/mfa`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the user. Must be the logged-in user. |
| `mfa` | query | yes | string · one of `none`, `email` | New MFA type. `none` turns MFA off; `email` sends a code by e-mail at login. |
| `code` | query | no | string | The MFA code received by e-mail, when confirming the change. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Result of the change |
| `400` | Bad Request — missing `mfa` query parameter, a code sent with `mfa=none`, or no e-mail address for `mfa=email` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden (not the logged-in user) |
| `429` | Too Many Requests — too many wrong MFA codes. The `Retry-After` header gives the seconds to wait. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<mfaResult>`

*MFA changed*

```xml
<mfaResult code="0" message="MFA changed" />
```

*Code sent by e-mail*

```xml
<mfaResult code="1" message="Need MFA code">
  <sentTo email="{email}" />
</mfaResult>
```

*Invalid code*

```xml
<mfaResult code="2" message="Invalid MFA code" />
```

#### `400` · text/plain

*No mfa query parameter*

```text
Missing mfa query param
```

*A code was sent when turning MFA off*

```text
MFA is not enabled for this user; omit the code
```

*The user has no e-mail address*

```text
Missing user email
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
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/mfa?mfa={mfa}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /users/{user_id}/session <a id="getv1userssession"></a>

**Create user session**

Creates a user session for the logged-in user and returns its id. Use the session id
instead of username/password on later requests, either as the query parameter
`?session=<id>` (or `?access_token=<id>`) or in the header
`Authorization: WRAP access_token="<id>"`. A session expires 7 days after it was last
used; call this API again to get a new one.

Works with any credentials, including username and password, also for an identity
with MFA: like `POST /login`, it does its own MFA check. If the user has MFA turned
on and the call uses a password, the first call fails with `401 Missing mfa code` and
a 6-digit code is e-mailed; call again within 5 minutes with `?code=<code>`. With a
session token no code is needed. Sending a `code` for a user without MFA returns
`400 MFA is not enabled for this user; omit the code`. The call also works while the
tenant is blocked.

`user_id` must be the logged-in user. The response has no `Content-Type` header.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/session`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the user. Must be the logged-in user. |
| `code` | query | no | string | MFA code received by e-mail. Needed only when the user has MFA turned on. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The new session |
| `400` | Bad Request — a `code` was sent for a user without MFA |
| `401` | Unauthorized — `user_id` is not the logged-in user, `Missing mfa code` (`X-Error-Code: 7130`, a code has been e-mailed), or `Invalid mfa code` (`7131`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<user-session>`

```xml
<user-session sessionId='af37cc80bef6b43f5ef92a8dda1da62c' userId='12884901958'/>
```

#### `400` · text/plain

```text
MFA is not enabled for this user; omit the code
```

#### `401` · text/plain

*user_id is not the logged-in user*

```text
Bad User ID
```

*MFA is on and no code was sent*

```text
Missing mfa code
```

*Wrong or expired MFA code*

```text
Invalid mfa code
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/session" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /users/{user_id}/session <a id="deletev1userssession"></a>

**Clear all user sessions**

Deletes all user sessions of the logged-in user (logs out everywhere), including the
session used to make this call. The response body is the number of sessions removed,
as plain text. The `user_id` in the path is not used. Same as `DELETE /sessions`.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/session`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the user. Ignored; the logged-in user is used. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Number of sessions removed |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
3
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
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/session" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/session <a id="postv1userssession"></a>

**Clear current session**

Deletes the session used to make this request (log out). The request must be
authenticated with `Authorization: WRAP access_token="<session id>"` in the header;
a token sent as the `?session=` or `?access_token=` query parameter is not ended
and the call returns `404 Requires token login`. Calling again with the same token
returns `401`, because the token no longer exists.
No request body. Returns `success` as plain text. Same as `POST /logout`.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/session`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the user. Ignored. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Session cleared |
| `401` | Unauthorized — the token was already ended or is unknown |
| `404` | Not Found — `Requires token login` when no session token is sent in the `Authorization` header (`Session not found` only if the session ended during the call) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
success
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Requires token login
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/session" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /openidlogin <a id="getv1openidlogin"></a>

**OpenID 2.0 login (AppDirect marketplace)**

Browser endpoint for signing in through an OpenID 2.0 provider, used by the
AppDirect marketplace integration. It is called by the browser and the
provider, not with the `Authorization: WRAP access_token=…` scheme the rest of
this API uses; no credentials are needed. The `op` query parameter selects the
step:

1. **Initiate** (no `op`): `?openid={identifier}` starts the flow. The server
   sets an `ht_session` cookie and answers `303 See Other` with a `Location`
   pointing at the OpenID provider (return URL `/openidlogin?op=confirm&asid=…`).
   A missing `openid` returns `400`.
2. **Confirm** (`op=confirm`): the provider redirects the browser back here with
   its `openid.*` response parameters. When the asserted identity belongs to a
   CloudBackend identity, the server creates a one-time HA1 session (valid 5
   minutes) and answers `303` to the server's configured web UI URL (with `/en`
   replaced by the identity's language) with
   `?u={username}&has={has}&openid={identifier}`. If no web UI URL is configured, the
   login fails (see below).
   If no identity is linked to the OpenID it returns `500` with the text
   `No user for this open-id … was found`; if the provider response has no
   identity, `500 No openid identity was found`.
3. **Login** (`op=login`): `?op=login&has={has}` returns the identity's HA1
   digest hash as plain text, which the web UI uses to sign in. The `has` value
   can be used only once; an unknown or used value returns `403`, a missing one
   `400 Missing session`.

If initiating or confirming throws, the server answers `303` to
`/en/?msg=loginFailed&msg2={error message}` instead.

### Request

`GET https://api.cloudbackend.com/v1/openidlogin`

The specification does not say whether this operation needs a session token; it declares no security scheme anywhere. Try it without one first.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `op` | query | no | string · one of `confirm`, `login` | Step of the flow. Omit it to initiate; `confirm` handles the provider's redirect back; `login` exchanges a one-time `has` value for the HA1 hash. |
| `openid` | query | no | string | OpenID identifier to sign in with. Required when `op` is omitted. |
| `has` | query | no | string | One-time HA1 session id from the confirm redirect. Required when `op=login`. |
| `asid` | query | no | string | Association id the server adds to its own return URL; sent back by the provider with `op=confirm`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | `op=login`: the identity's HA1 hash |
| `303` | Redirect to the OpenID provider (initiate), to the web UI (confirm), or to the login-failed page |
| `400` | Missing `openid` (initiate) or missing `has` (login) |
| `403` | `op=login` with an unknown or already used `has` |
| `500` | No identity linked to the OpenID, or no identity in the provider response |

#### `200` · text/plain

```text
{ha1}
```

#### `400` · text/plain

*Initiate without openid*

```text
Missing ?openid={openid} in endpoint configuration on AppDirect Marketplace
```

*op=login without has*

```text
Missing session
```

#### `403` · text/plain

```text
Forbidden
```

#### `500` · text/plain

```text
No openid identity was found
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/openidlogin" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /keycloak <a id="getv1keycloak"></a>

**Keycloak login entry point**

Not implemented in the current code: the `/keycloak` resource only implements POST
(initialize Keycloak for the tenant), so a GET answers 405 Method Not Allowed. The route
also matches paths below `/keycloak/` and the matrix form `/keycloak;...`.

> **Not implemented.** The specification lists this operation, but the server does not carry it out; the description above says what a request gets instead.

### Request

`GET https://api.cloudbackend.com/v1/keycloak`

The specification does not say whether this operation needs a session token; it declares no security scheme anywhere. Try it without one first.

### Responses

| Status | Meaning |
| --- | --- |
| `405` | Method Not Allowed |

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/keycloak" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /keycloak <a id="postv1keycloak"></a>

**Initialize Keycloak for the tenant**

Sets up Keycloak sign-in for the caller's tenant. Creates a Keycloak realm named after the
tenant, adds the `baxide.user.id` user attribute, trusts `127.0.0.1` and `localhost`, adds the
CloudBackend storage provider, and adds an optional `full` client scope. Request
`scope=full` to get a token the API accepts (see
Authentication).

It also creates two public PKCE clients in the realm:

- `mcp`, for MCP clients: redirect URIs `http://localhost:*`, `http://127.0.0.1:*`,
  `https://claude.ai/api/mcp/auth_callback` and
  `https://claude.com/api/mcp/auth_callback`; audience
  `https://mcp.cloudbackend.com/mcp/<tenant>`.
- `sso`, for signing in to CloudBackend PaaS from `https://<tenant>.db.cloudbackend.com`.

Safe to repeat: each step keeps what already exists, so a failed setup can be retried,
and a repeat brings existing clients up to date.

Only the owner or an administrator of the tenant may call this. No request body; the response
is 200 with no body.

### Request

`POST https://api.cloudbackend.com/v1/keycloak`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Keycloak initialized. No response body. |
| `400` | `Not owner or admin of tenant`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |
| `502` | Bad Gateway — a Keycloak setup step failed. Repeat the call to retry. |
| `503` | Service Unavailable — Keycloak is not configured on this server |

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

#### `502` · text/plain

```text
Keycloak: failed to create the realm
```

#### `503` · text/plain

```text
Keycloak is not configured on this server
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/keycloak" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /oauthprovider <a id="getv1oauthprovider"></a>

**List enabled login providers**

Lists the external login (OAuth / OpenID Connect) providers enabled in the Keycloak
realm of the caller's tenant. Only the tenant Owner or an Administrator may call it
(`400 Not owner or admin of tenant` otherwise).

Each `<provider>` has the provider type (`id`), its `alias`, `displayname`,
`enabled` (`1`/`0`) and Keycloak's `internalID`. With none enabled the answer is
`<providers/>`.

A trailing slash is optional. No request body.

### Request

`GET https://api.cloudbackend.com/v1/oauthprovider`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Enabled providers |
| `400` | Bad Request — `Not owner or admin of tenant` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |
| `502` | Bad Gateway — Keycloak could not be reached or answered with an error |
| `503` | Service Unavailable — Keycloak is not configured on this server |

#### `200` · application/xml · `<providers>`

```xml
<providers>
  <provider id='github' alias='github' displayname='' enabled='1' internalID='5f0c1c0e-6a51-4d55-9a9e-2b8f3c7d1a10'/>
  <provider id='google' alias='google' displayname='' enabled='1' internalID='89e83fc5-7c5c-435a-8777-d72f8a3b91ed'/>
</providers>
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

#### `502` · text/plain

```text
Failed to list providers in Keycloak
```

#### `503` · text/plain

```text
Keycloak is not configured on this server
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/oauthprovider" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /oauthprovider <a id="postv1oauthprovider"></a>

**Enable a login provider**

Enables an external login provider in the Keycloak realm of the caller's tenant,
so identities can log in with it. Only the tenant Owner or an Administrator may
call it (`400 Not owner or admin of tenant` otherwise).

The body is a `<provider>` with the attributes `name` (alias of the provider in the
realm), `providerid` (provider type known to Keycloak, e.g. `google` or `github` —
see `GET /oauthproviders`), `clientid` and `secret` (the OAuth client credentials
issued by the provider). All four are required. Posting again with the same `name`
and `providerid` updates the client id and secret.

If the tenant has no Keycloak realm name, nothing is done. The response has no
body.

### Request

`POST https://api.cloudbackend.com/v1/oauthprovider`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<provider>`

```xml
<provider name="github" providerid="github" clientid="{client_id}" secret="{client_secret}"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Provider enabled |
| `400` | Bad Request — `Not owner or admin of tenant`, or a body that is not XML |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `409` | Conflict — a provider with this `name` exists with another `providerid` |
| `422` | Unprocessable Entity — a missing attribute (checked in the order `name`, `providerid`, `clientid`, `secret`; the message for `clientid` says `Missing 'clientId' attribute`), or a `providerid` that Keycloak does not know |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |
| `502` | Bad Gateway — Keycloak answered with an error |
| `503` | Service Unavailable — Keycloak is not configured on this server |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `409` · text/plain

```text
Provider 'github' already exists with another providerid than 'google'
```

#### `422` · text/plain

*An attribute is missing*

```text
Missing 'secret' attribute
```

*Unknown provider type*

```text
Invalid provider 'bogus' with providerid 'does-not-exist', see GET /oauthproviders for supported ones
```

#### `500` · text/plain

```text
Server Error #we
```

#### `502` · text/plain

```text
Failed to enable provider 'github' in Keycloak
```

#### `503` · text/plain

```text
Keycloak is not configured on this server
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/oauthprovider" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<provider name="github" providerid="github" clientid="{client_id}" secret="{client_secret}"/>'
```

---

## GET /oauthproviders <a id="getv1oauthproviders"></a>

**List supported login providers**

Lists the external login provider types that can be enabled with
`POST /oauthprovider`. Currently a fixed list: Google and Github; it does not call
Keycloak. Requires a logged-in identity.

A trailing slash is optional. No request body.

### Request

`GET https://api.cloudbackend.com/v1/oauthproviders`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Supported providers |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<providers>`

```xml
<providers>
  <provider name='Google' id='google'/>
  <provider name='Github' id='github'/>
</providers>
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
curl -X GET "https://api.cloudbackend.com/v1/oauthproviders" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---
