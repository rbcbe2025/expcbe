# REST API — Drive

5 operations. Every request needs `Authorization: WRAP access_token=<session_token>` except the ones that authenticate. Bodies are `application/xml` unless the card says otherwise.

## PUT /drive <a id="putv1drive"></a>

**Rename a drive**

Renames one of the caller's own drives: sets its `sysname` (the short name used in
paths) and its display `name`. Both are required. Only `extra-drive` and `blob-drive`
drives can be renamed; the four system drives (`home`, `library`, `incoming`,
`outgoing`) give `400` "Can only change sysname on extra drives", and a drive the
caller does not own (also a group drive) gives `403`. Any identity may call it for its
own drives. See Drive.

### Request

`PUT https://api.cloudbackend.com/v1/drive`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<renameDrive>`

```xml
<renameDrive>
  <drive id="{drive_id}" />
  <sysname>{sysname}</sysname>
  <name>{name}</name>
</renameDrive>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Drive renamed |
| `400` | Bad Request — "Missing drive ID." (no `<drive id>`), "Missing sysname", "Missing name", or "Can only change sysname on extra drives" (a system drive) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Forbidden": the drive belongs to someone else |
| `404` | Not Found — "Drive not found": unknown drive id |
| `409` | Conflict — "Drive sysname already taken" |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<renameDriveResponse>`

```xml
<renameDriveResponse>OK</renameDriveResponse>
```

#### `400` · text/plain

```text
Can only change sysname on extra drives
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
curl -X PUT "https://api.cloudbackend.com/v1/drive" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<renameDrive>
  <drive id="{drive_id}" />
  <sysname>{sysname}</sysname>
  <name>{name}</name>
</renameDrive>'
```

---

## GET /drive <a id="getv1drive"></a>

**List drives**

Lists an identity's drives with their quota, size and type (fields: see
Drive): the home, library, incoming and outgoing drives and any extra
drives. Group drives are not included; use
`GET /driveinfo` with the group's drive id.

`userid` is required: pass your own identity id to list your own drives (without it
the server answers `400`). To list another identity's drives the caller must be the
owner or an administrator of that identity's tenant (`403` otherwise).

The response has no `Content-Type` header; parse it as XML.

### Request

`GET https://api.cloudbackend.com/v1/drive`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `userid` | query | yes | integer | Identity whose drives are listed; use your own identity id to list your own drives. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of drives |
| `400` | Bad Request — "Missing user id or group id" (no `userid`, or `0`) or "Invalid user id" (unknown identity). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Forbidden": `userid` is another identity, and the caller is not the owner or an administrator of its tenant. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listDrivesResponse>`

```xml
<listDrivesResponse>
  <drives>
    <drive>
      <driveId>{drive_id}</driveId>
      <ownerId isGroupId="false">{user_id}</ownerId>
      <folderId>{container_id}</folderId>
      <sysname>xios</sysname>
      <name/>
      <system>home</system>
      <currentSize>2149</currentSize>
      <quotaLimit>104857600</quotaLimit>
      <maxFileSize>157286400</maxFileSize>
      <readLocked>false</readLocked>
      <writeLocked>false</writeLocked>
      <created>{datetime}</created>
    </drive>
    <drive>
      <driveId>{drive_id}</driveId>
      <ownerId isGroupId="false">{user_id}</ownerId>
      <folderId>{container_id}</folderId>
      <sysname>lib</sysname>
      <name/>
      <system>library</system>
      <currentSize>0</currentSize>
      <quotaLimit>1073741824</quotaLimit>
      <maxFileSize>157286400</maxFileSize>
      <readLocked>false</readLocked>
      <writeLocked>false</writeLocked>
      <created>{datetime}</created>
    </drive>
    <drive>
      <driveId>{drive_id}</driveId>
      <ownerId isGroupId="false">{user_id}</ownerId>
      <folderId>{container_id}</folderId>
      <sysname>in</sysname>
      <name/>
      <system>incoming</system>
      <currentSize>0</currentSize>
      <quotaLimit>1073741824</quotaLimit>
      <maxFileSize>157286400</maxFileSize>
      <readLocked>false</readLocked>
      <writeLocked>false</writeLocked>
      <created>{datetime}</created>
    </drive>
    <drive>
      <driveId>{drive_id}</driveId>
      <ownerId isGroupId="false">{user_id}</ownerId>
      <folderId>{container_id}</folderId>
      <sysname>out</sysname>
      <name/>
      <system>outgoing</system>
      <currentSize>0</currentSize>
      <quotaLimit>1073741824</quotaLimit>
      <maxFileSize>157286400</maxFileSize>
      <readLocked>false</readLocked>
      <writeLocked>false</writeLocked>
      <created>{datetime}</created>
    </drive>
  </drives>
</listDrivesResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/drive?userid={userid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PATCH /drive <a id="patchv1drive"></a>

**Resize a drive**

Sets a drive's storage quota, in bytes. Only the owner or an administrator of the
caller's tenant may resize drives (otherwise `400`, "Not owner or admin of tenant").

The body names the drive in one of two ways:

| Element | Description |
|---|---|
| `<username>` | The home drive of this identity in the caller's tenant. An unknown username gives `404` "Drive not found". |
| `<driveid>` | A drive by id. Used when `<username>` is left out. The drive must belong to the caller's tenant: the home or other drive of an identity of the tenant, or the drive of the tenant's group or of any group under it (subgroups and projects). Any other drive, also one that exists in another tenant, gives `404` "Drive not found". |
| `<quota>` | Required. The new quota in bytes. |
| `<override>` | Optional, default `false`. `true` allows a quota below the drive's current size. |

A drive that is over its new quota keeps its objects, but uploads and writes that
grow it are refused until it is back under the quota; see
`PUT /objectsave`. Setting the quota it
already has returns `200`.

### Request

`PATCH https://api.cloudbackend.com/v1/drive`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<resizeDrive>`

*Resize an identity's home drive*

```xml
<resizeDrive>
  <quota>{bytes}</quota>
  <username>{username}</username>
  <override>false</override>
</resizeDrive>
```

*Resize a drive by id, below its current size*

```xml
<resizeDrive>
  <driveid>30064771412</driveid>
  <quota>178257920</quota>
  <override>true</override>
</resizeDrive>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Drive resized |
| `400` | Bad Request — "Missing username or drive ID." (neither `<username>` nor `<driveid>`), "Missing drive ID." (no `<quota>`), "New quota is lower then current drive useage" (without `<override>true</override>`) or "Not owner or admin of tenant". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — "Drive not found": the drive does not exist, or `<driveid>` names a drive outside the caller's tenant. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<resizeDriveResponse>`

```xml
<resizeDriveResponse>OK</resizeDriveResponse>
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
curl -X PATCH "https://api.cloudbackend.com/v1/drive" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<resizeDrive>
  <quota>{bytes}</quota>
  <username>{username}</username>
  <override>false</override>
</resizeDrive>'
```

---

## GET /driveinfo <a id="getv1driveinfo"></a>

**Get drive info**

Returns one drive (same fields as `GET /drive`; see
Drive). The caller needs read access to the drive's root container:
its own drives and the drives of groups it can read. A tenant owner or administrator
who wants a member's drives uses `GET /drive?userid=…` instead.

The response has no `Content-Type` header; parse it as XML.

### Request

`GET https://api.cloudbackend.com/v1/driveinfo`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `driveid` | query | yes | integer | Drive to describe. Missing or `0` gives `404`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Drive information |
| `400` | Bad Request — "Invalid or incomplete XML in the request." (a `driveid` that is not a number) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Drive access denied." (no read access to the drive's root container) |
| `404` | Not Found — "Drive not found" (unknown, missing or `0` `driveid`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<getDriveInfoResponse>`

```xml
<getDriveInfoResponse>
  <drive>
    <driveId>{drive_id}</driveId>
    <ownerId isGroupId="false">{user_id}</ownerId>
    <folderId>{container_id}</folderId>
    <sysname>out</sysname>
    <name/>
    <system>outgoing</system>
    <currentSize>0</currentSize>
    <quotaLimit>1073741824</quotaLimit>
    <maxFileSize>157286400</maxFileSize>
    <readLocked>false</readLocked>
    <writeLocked>false</writeLocked>
    <created>{datetime}</created>
  </drive>
</getDriveInfoResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/driveinfo?driveid={driveid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /driveuploadsize <a id="putv1driveuploadsize"></a>

**Set the drive maximum upload size**

Sets the maximum size of a single upload (`maxFileSize`, see Drive) on
the home drive of the identity `<username>` in the caller's tenant. `<fileSize>` is
in bytes.

The caller must be the owner or an administrator of the tenant (otherwise `400`
"Not owner or admin of tenant"; this call does not use `403`).

Raising the limit (or setting the same value) needs no flag. Lowering it needs
`<override>true</override>`; otherwise the call fails with `400` "New max file size
is lower then current file size" (the check compares with the current limit, not
with existing files). Existing larger objects are kept.

### Request

`PUT https://api.cloudbackend.com/v1/driveuploadsize`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<updateDriveMaxFileSize>`

*Raise the limit for an identity*

```xml
<updateDriveMaxFileSize>
  <username>{username}</username>
  <fileSize>157286401</fileSize>
</updateDriveMaxFileSize>
```

*Lower the limit*

```xml
<updateDriveMaxFileSize>
  <username>{username}</username>
  <fileSize>157286400</fileSize>
  <override>true</override>
</updateDriveMaxFileSize>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Maximum upload size updated |
| `400` | Bad Request — "Missing username." (no `<username>`), "Missing drive ID." (no `<fileSize>`), "New max file size is lower then current file size" (lowering without `<override>true</override>`) or "Not owner or admin of tenant". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — "Drive not found" (unknown `<username>`) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<updateDriveMaxFileSizeResponse>`

```xml
<updateDriveMaxFileSizeResponse>OK</updateDriveMaxFileSizeResponse>
```

#### `400` · text/plain

*Caller is not the tenant owner or an administrator*

```text
Not owner or admin of tenant
```

*New limit is below the current limit and no override*

```text
New max file size is lower then current file size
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
curl -X PUT "https://api.cloudbackend.com/v1/driveuploadsize" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<updateDriveMaxFileSize>
  <username>{username}</username>
  <fileSize>157286401</fileSize>
</updateDriveMaxFileSize>'
```

---
