# REST API — Object

42 operations. Every request needs `Authorization: WRAP access_token=<session_token>` except the ones that authenticate. Bodies are `application/xml` unless the card says otherwise.

## GET /object <a id="getv1object"></a>

**Load an object (currently not usable)**

**Currently not usable.** The server answers every request to this call with `400`
"Missing folder id.", whatever parameters are given. Use one of these instead:

- `GET /objects/{container_id}/{object_id}/{stream_id}`
  with stream `1` to read an object's content (any content type), or
- `GET /objects/{container_id}/{object_id}`
  to read an XML object as it is stored, or
- `GET /metadata` for the object's metadata.

The call was meant to load a small object by name (`containerid` and `objectname`) and
return its content wrapped in `<loadObjectResponse>`.

### Request

`GET https://api.cloudbackend.com/v1/object`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `containerid` | query | yes | integer | Container holding the object. |
| `objectname` | query | yes | string | Name of the object to load. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Not returned at present; see the description. |
| `400` | Bad Request — returned for every request at present. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Missing folder id.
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
curl -X GET "https://api.cloudbackend.com/v1/object?containerid={containerid}&objectname={objectname}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /object <a id="postv1object"></a>

**Create an object**

Creates a new object in a container and returns it as a data-model `<db:object>`. The
body's root element name is free (`<createObject>` is customary). The request body is
not translated from the public names: name the container with `<folder id="…"/>`, not
`<container>`. The object is given in one of two forms.

**Atom form.** `<folder id="{container_id}"/>` and an `<atom:entry>` with:

- `<atom:title>` — the object's name (required).
- `<atom:link rel="alternate" type="{mime}"/>` — the MIME type (optional).
- `<atom:content type="{mime}">` — the content of the main stream (stream 1) (optional).
- Custom keys as `<dc:{key}>value</dc:{key}>` (indexed and searchable) or
  `<ni:{key}>value</ni:{key}>` (stored, not indexed).
- `<atom:published>` / `<atom:updated>` — default to now.

**Data-model form.** A `<db:object cid="{container_id}" name="{name}" mime="{mime}">`
(`published` and `updated` attributes are optional) with one
`<key name="{key}">value</key>` child per custom key (add `index="false"` for a key that
is stored but not indexed) and an optional `<db:content type="{mime}">` with the content.
No `<folder>` element is needed. A key's value is its text, or its first child element if
it has no text. Key names must be valid XML names; other keys are silently skipped.

**Options** (both forms):

- `<overwrite>true</overwrite>` (or `1`): if an object with that name already exists it
  is deleted and a **new object with a new id** is created. Default `false`: the call
  fails with `409`.
- `<extraction>true</extraction>` (only the literal `true`): runs metadata extraction on
  the content. For XML content the root element and its namespace become the keys
  `root` and `namespace`; keys defined by the tenant's data types and the keys of XIOS/3
  applications (`name`, `icon`, `desc`, `version`, `developer`, `publisher`, `db`) are
  added as well.
- `<acl>…</acl>` (same format as
  `GET /objects/{container_id}/{object_id};acl`):
  the object's own ACL. Default: the container's ACL.

**Content.** For XML MIME types the first child element of `<atom:content>` /
`<db:content>` is stored (with a warning if there are none or several). For text and
JSON types the text value is stored; child tags are stripped with a warning, so wrap
such content in CDATA. Other MIME types cannot be sent in the body; upload them with
`POST /upload/{container_id}`.

Object names may not contain `/`, `:` or control characters. An empty name gets a
generated name (the object id as 16 hexadecimal digits, e.g. `0000000100000530`).

**Side effects.** An object created in the caller's outgoing container is sent as a
message. Webhooks for "document created" and change notifications are triggered.

**Response format.** The response is always the data-model `<db:object>`, whichever form
the request used. `<datasrc>` is not needed; it is ignored. It may start with a
`<warning>` element, for example "Xml-like tags found in non-xml document data. Escape
content with CDATA to avoid stripping tags."

### Request

`POST https://api.cloudbackend.com/v1/object`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<createObject>`

*Create object with an Atom entry*

```xml
<createObject>
  <folder id="8589935539" />
  <overwrite>true</overwrite>
  <atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
    <atom:title>restdoc</atom:title>
    <dc:s1>92</dc:s1>
  </atom:entry>
</createObject>
```

*Create object with Atom entry and JSON content*

```xml
<createObject>
  <folder id="8589935539" />
  <overwrite>false</overwrite>
  <atom:entry xmlns:atom="http://www.w3.org/2005/Atom">
    <atom:title>settings.json</atom:title>
    <atom:link rel="alternate" type="application/json" />
    <atom:content type="application/json"><![CDATA[{"theme": "dark"}]]></atom:content>
  </atom:entry>
</createObject>
```

*Create object with data model and XML content*

```xml
<createObject>
  <overwrite>true</overwrite>
  <extraction>true</extraction>
  <db:object xmlns:db="https://cloudbackend.com/db.xsd" cid="8589935539" name="settings.xml" mime="text/xml">
    <db:content type="text/xml">
      <settings>
        <theme>dark</theme>
      </settings>
    </db:content>
  </db:object>
</createObject>
```

*Create object with data model, keys only*

```xml
<createObject>
  <overwrite>true</overwrite>
  <db:object xmlns:db="https://cloudbackend.com/db.xsd" cid="8589935539" name="contact-1" mime="text/xml">
    <key name="firstName">Ada</key>
    <key name="note" index="false">not searchable</key>
  </db:object>
</createObject>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Object created successfully |
| `400` | Bad Request — "Missing folder id.", "Missing atom:entry element.", "Missing name.", "Missing container." (data-model form without `cid`), or "Illegal character found in document name" (`X-Error-Code: 7017`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied." (no write access to the container), "Drive is write-locked.", "Drive is full: {used} is used of its {quota} storage quota." (`X-Error-Code: 7101`), or "Destination drive does not have enough storage space for this: it needs {size} and {free} is free." (`X-Error-Code: 7102`). |
| `404` | Not Found — the container does not exist (`X-Error-Code: 7020`). |
| `409` | Conflict — an object with that name exists and `overwrite` is not `true` (`X-Error-Code: 7031`). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<createObjectResponse>`

```xml
<createObjectResponse>
  <db:object name="restdoc" id="4294995205" cid="8589935539" published="2026-11-27T13:39:22Z" updated="2026-11-27T13:39:22Z" mime="text/plain">
    <db:streams total="0" first="0" />
    <s1>92</s1>
  </db:object>
</createObjectResponse>
```

#### `400` · text/plain

```text
Missing folder id.
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Folder not found.
```

#### `409` · text/plain

```text
Document already exists.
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
curl -X POST "https://api.cloudbackend.com/v1/object" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<createObject>
  <folder id="8589935539" />
  <overwrite>true</overwrite>
  <atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
    <atom:title>restdoc</atom:title>
    <dc:s1>92</dc:s1>
  </atom:entry>
</createObject>'
```

---

## DELETE /object <a id="deletev1object"></a>

**Delete an object**

Deletes an object from a container. Name the container with `<folder id="…"/>` and the
object with `<document>{name}</document>` or `<document id="{object_id}"/>` (the request
body is not translated to `container`/`object`).

Deletion is a soft delete: the object moves to the deleted list, its size is no longer
counted on the drive and it is removed from webshares. It can be restored with
`POST /objects/{container_id}/{object_id}/restore`
until the tenant's deleted data is purged
(`DELETE /objects/purge`).

With `<stream id="N"/>` (N greater than 1) only that stream is deleted, not the object.
The caller needs delete access to the object.

### Request

`DELETE https://api.cloudbackend.com/v1/object`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<deleteObject>`

*Delete an object by name*

```xml
<deleteObject>
  <folder id="8589935539" />
  <document>restdoc</document>
</deleteObject>
```

*Delete an object by id*

```xml
<deleteObject>
  <folder id="8589935539" />
  <document id="4294995205" />
</deleteObject>
```

*Delete stream 2 of an object*

```xml
<deleteObject>
  <folder id="8589935539" />
  <document id="4294995205" />
  <stream id="2" />
</deleteObject>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Object deleted successfully |
| `400` | Bad Request — "Missing folder id.", "Failed to get document id or document name." or "Can not delete stream id 1." |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Delete access denied." (`X-Error-Code: 7001`). |
| `404` | Not Found — unknown object, or unknown container. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<deleteObjectResponse>`

```xml
<deleteObjectResponse>OK</deleteObjectResponse>
```

#### `400` · text/plain

```text
Missing folder id.
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Document not found.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/object" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<deleteObject>
  <folder id="8589935539" />
  <document>restdoc</document>
</deleteObject>'
```

---

## PUT /object <a id="putv1object"></a>

**Rename an object**

Renames an object in its container. The object keeps its id. Name the container with
`<folder id="…"/>`, the object with `<document>{current name}</document>` or
`<document id="…"/>`, and give the new name in `<newName>` (the request body is not
translated to `container`/`object`). The caller needs write access to the object.

With `<stream id="N"/>` (N greater than 1) that stream is renamed instead, and the
response is `OK` inside `<renameObjectResponse>`.

**Response format.** Always the data-model format (`db:` namespace). Nothing needs to be passed to get it; a `<datasrc>` element in the body is ignored.

### Request

`PUT https://api.cloudbackend.com/v1/object`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<renameObject>`

```xml
<renameObject>
  <folder id="8589935539" />
  <document>restxml</document>
  <newName>restxml2</newName>
</renameObject>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Object renamed successfully |
| `400` | Bad Request — "Missing folder id.", "Failed to get document id or document name.", "Failed to get new name.", "Can not rename stream id 1." or "Illegal character found in document name" (`X-Error-Code: 7017`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Rename access denied." (no write access to the object). |
| `404` | Not Found |
| `409` | Conflict — an object with the new name already exists (`X-Error-Code: 7031`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<renameObjectResponse>`

```xml
<renameObjectResponse>
  <db:object name="restxml2" id="4294995207" cid="8589935539" published="2026-11-27T13:39:22Z" updated="2026-11-27T13:39:22Z" mime="application/xml">
    <db:streams total="1595" first="1595" />
    <root>application</root>
    <name>atestapp</name>
    <version>1.0</version>
  </db:object>
</renameObjectResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Document not found.
```

#### `409` · text/plain

```text
Document already exists.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/object" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<renameObject>
  <folder id="8589935539" />
  <document>restxml</document>
  <newName>restxml2</newName>
</renameObject>'
```

---

## PUT /objectsave <a id="putv1objectsave"></a>

**Save or update an object**

Saves new content to a stream of an existing object. The request body is not translated
to `container`/`object`; it contains:

- `<folder id="{container_id}"/>` — the container.
- `<document>{name}</document>` or `<document id="{object_id}"/>` — the object.
- `<stream id="N" title="…" type="{mime}"/>` (optional) — the stream to save (default
  `1`) and its MIME type (default `application/xml`). Saving stream 1 also sets the
  object's MIME type to `type`.
- `<extraction>true</extraction>` (optional) — re-run metadata extraction, as on
  `POST /object`.
- `<content>` — the new content. XML types: one root element. Text and JSON types: the
  text, preferably in CDATA.

**No versioning.** The stream is replaced unconditionally (last write wins). There is no
ETag or `If-Match` check and no earlier version is kept. The object keeps its id; its
`updated` time becomes now.

**Storage quota.** When the object's drive is already over its storage quota, a save
that makes the stream larger is refused with `403` "Drive is full: {used} is used of
its {quota} storage quota."; a save that keeps the stream's size or makes it smaller
succeeds, so content can be trimmed to get the drive back under its quota. A
write-locked drive refuses every save ("Drive is write-locked.").

**Response format.** Always the data-model format (`db:` namespace). Nothing needs to be passed to get it; a `<datasrc>` element in the body is ignored. The response may start with a `<warning>` element, for example "XML document empty.", "XML document at <atom:content> may only have one tag which is root. Ignoring other tags." or the CDATA warning described under `POST /object`.

### Request

`PUT https://api.cloudbackend.com/v1/objectsave`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<saveObject>`

*Save XML content*

```xml
<saveObject>
  <folder id="8589935539" />
  <document>restxml</document>
  <extraction>true</extraction>
  <content>
    <application name="atestapp" icon="icon://rocket" instances="0">
      <about loader="false" version="1.0" publisher="Acme Inc.">
        <description>atestapp</description>
      </about>
    </application>
  </content>
</saveObject>
```

*Save text content*

```xml
<saveObject>
  <folder id="8589935539" />
  <document id="4294970036" />
  <stream type="text/plain" />
  <content><![CDATA[Hello, world]]></content>
</saveObject>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Object saved successfully |
| `400` | Bad Request — "Missing folder id." or "Failed to get document id or document name." |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document write access denied.", "Drive is write-locked." or "Drive is full: {used} is used of its {quota} storage quota." (the save makes the stream larger and the drive is already over its quota). The quota refusals carry `X-Error-Code: 7101`. |
| `404` | Not Found — "Document not found." or "Folder not found." |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<saveObjectResponse>`

```xml
<saveObjectResponse>
  <db:object name="restxml" id="4294995207" cid="8589935539" published="2026-11-27T13:39:22Z" updated="2026-11-27T13:39:22Z" mime="application/xml">
    <db:streams total="1595" first="1595" />
  </db:object>
</saveObjectResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Drive is full: 550.00 bytes is used of its 500.00 bytes storage quota.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/objectsave" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<saveObject>
  <folder id="8589935539" />
  <document>restxml</document>
  <extraction>true</extraction>
  <content>
    <application name="atestapp" icon="icon://rocket" instances="0">
      <about loader="false" version="1.0" publisher="Acme Inc.">
        <description>atestapp</description>
      </about>
    </application>
  </content>
</saveObject>'
```

---

## GET /metadata <a id="getv1metadata"></a>

**Get object metadata**

Returns an object's metadata: its name, id, container, dates, MIME type, stream sizes
and custom keys. Give `containerid` and either `objectid` or `objectname`.

The request must carry `Content-Type: text/xml` or `application/xml` even though it has
no body; otherwise the answer is `415`.

The caller needs read access to the object or to its container.

Custom keys appear as plain child elements (`<s1>92</s1>`). Keys such as `root`,
`namespace`, `name`, `icon`, `desc`, `version` and `publisher` exist only after metadata
extraction of XML or XIOS/3 application content (`<extraction>true</extraction>` on
create or save).

**Response format.** Always the data-model format (`db:` namespace); nothing needs to be passed to get it. The object is wrapped in an outer `<db:object>` element, as in the example. The 200 response carries no `Content-Type` header.

### Request

`GET https://api.cloudbackend.com/v1/metadata`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `containerid` | query | yes | integer | Container holding the object. Missing or `0` gives `400` "Bad folder id.". |
| `objectname` | query | no | string | Object name. Used when `objectid` is 0 or omitted. One of `objectid` and `objectname` is required. |
| `objectid` | query | no | integer · default `0` | Object id. Takes precedence over `objectname` when non-zero. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Object metadata |
| `400` | Bad Request — "Bad folder id." (`containerid` missing or `0`) or "Failed to get document id or document name." (neither `objectid` nor `objectname`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document/folder read access denied." |
| `404` | Not Found — unknown object id or container ("Document not found", `X-Error-Code: 7021`) or unknown name ("Document not found."). |
| `415` | Unsupported Media Type — the request has no XML `Content-Type`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<loadMetadataResponse>`

```xml
<loadMetadataResponse>
  <db:object xmlns:db="https://cloudbackend.com/db.xsd">
    <db:object name="file4.txt" id="4294970036" cid="8589935539" published="2026-12-07T12:11:16Z" updated="2026-12-07T12:11:16Z" mime="text/plain">
      <db:streams total="6" first="6" />
    </db:object>
  </db:object>
</loadMetadataResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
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
curl -X GET "https://api.cloudbackend.com/v1/metadata?containerid={containerid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /metadata <a id="putv1metadata"></a>

**Save object metadata**

Replaces an object's metadata. **The body replaces all custom keys**: keys that are not
in the request are removed; nothing is merged. Metadata does not count towards the
drive's size, so a metadata save succeeds even when the drive is over its storage quota;
only a write-locked drive refuses it (`403`, "Drive is write-locked."). The caller
needs write access to the object.

`<content>` holds the metadata in one of two forms.

**Atom form.** Name the object with `<folder id="…"/>` and `<document>{name}</document>`
or `<document id="…"/>` (the request body is not translated to `container`/`object`),
and put an `<atom:entry>` in `<content>`:

- `<atom:title>` (required) — the object's name. A different title **renames the
  object** (`409` if the name is taken).
- `<atom:link rel="alternate" type="{mime}"/>` (required) — sets the MIME type.
- `<atom:updated>` (optional) — sets the object's updated time.
- `<dc:{key}>` / `<ni:{key}>` — the custom keys (indexed / not indexed).
  `<dc:encrypted>true</dc:encrypted>` marks the object as encrypted.

**Data-model form.** `<content><db:object cid="…" name="…" mime="…">` with
`<key name="…">value</key>` children; no `<folder>`/`<document>` needed. `cid` and one
of `name` or `id` are required. Always give `mime`: without it the object's MIME type
becomes empty.

**Response format.** Always the data-model format (`db:` namespace). Nothing needs to be passed to get it; a `<datasrc>` element in the body is ignored. Stored keys come back as plain elements (`<s1>92</s1>`).

### Request

`PUT https://api.cloudbackend.com/v1/metadata`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<saveMetadata>`

*Atom form*

```xml
<saveMetadata>
  <folder id="8589935539" />
  <document>restdoc</document>
  <content>
    <atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
      <atom:title>restdoc</atom:title>
      <atom:updated>2007-08-30T06:46:57Z</atom:updated>
      <atom:link rel="alternate" type="text/xml" />
      <dc:tag>images icons clocks</dc:tag>
      <dc:s1>92</dc:s1>
    </atom:entry>
  </content>
</saveMetadata>
```

*Data-model form*

```xml
<saveMetadata>
  <content>
    <db:object xmlns:db="https://cloudbackend.com/db.xsd" cid="8589935539" name="restdoc" mime="text/xml">
      <key name="tag">images icons clocks</key>
      <key name="s1">92</key>
    </db:object>
  </content>
</saveMetadata>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Metadata saved successfully |
| `400` | Bad Request — "Missing content element.", "Missing atom:title element.", "atom:link lacks type attribute.", "Not an Atom entry", "Missing folder id.", "Missing container id." or "Missing object id." (data-model form). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document write access denied." (`X-Error-Code: 7001`) or "Drive is write-locked." |
| `404` | Not Found — "Document not found." or "Folder not found." |
| `409` | Conflict — `atom:title` renames the object to a name that is taken. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<saveMetadataResponse>`

```xml
<saveMetadataResponse>
  <db:object name="restdoc" id="4294995205" cid="8589935539" published="2007-08-30T06:46:57Z" updated="2007-08-30T06:46:57Z" mime="text/xml">
    <db:streams total="0" first="0" />
    <tag>images icons clocks</tag>
    <s1>92</s1>
  </db:object>
</saveMetadataResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `409` · text/plain

```text
Document already exists.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/metadata" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<saveMetadata>…</saveMetadata>'
```

---

## GET /objects/{container_id} <a id="getv1objects"></a>

**List objects in a container**

Lists the objects in a container as an Atom feed (`Content-Type: application/atom+xml`),
one `<atom:entry>` per object with its name, dates, MIME type, size, stream link and
custom keys. Child containers are not listed.

Paging: `offset` is the index of the first object, `count` the maximum number of entries
(default 100, at most 1000). `os:totalResults` is the number of objects in the
container; `os:itemsPerPage` echoes `count`, not the number of entries returned.

In this listing `stream_1_length` is always `0`; use `length` for the size.

**Response format.** Atom only; this call has no data-model variant. For data-model results use `POST /query` with `<datasrc>dataModel</datasrc>`.

### Request

`GET https://api.cloudbackend.com/v1/objects/{container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer |  |
| `offset` | query | no | integer · default `0` | Index of the first object to list. |
| `count` | query | no | integer · default `100` | Maximum number of objects to list. Larger values give `400` "'count' must be less than 1000" (1000 itself is accepted). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of objects in the container |
| `400` | Bad Request — "Invalid value for parameter 'count'" (not a number) or "'count' must be less than 1000". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — no read access to the container. |
| `404` | Not Found — the container does not exist (`X-Error-Code: 7020`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/atom+xml · `<feed>`

```text
<atom:feed xmlns:atom='http://www.w3.org/2005/Atom' xmlns:os='http://a9.com/-/spec/opensearch/1.1/' xmlns:dc='http://xcerion.com/directory.xsd' xmlns:ni='http://xcerion.com/noindex.xsd'>
<os:totalResults>4</os:totalResults>
<os:startIndex>0</os:startIndex>
<os:itemsPerPage>3</os:itemsPerPage>
<atom:entry><atom:title>file4.txt</atom:title><atom:published>2026-12-07T12:11:16Z</atom:published><atom:updated>2026-12-07T12:11:16Z</atom:updated><atom:link rel='alternate' type='text/plain' length='6' stream_1_length='0' href='https://api.cloudbackend.com/v1/documents/8589935539/4294970036/1'/><atom:id>mid:100000ab4@xios.xcerion.com</atom:id><dc:container>8589935539</dc:container><dc:object>4294970036</dc:object><dc:md5>fb431b803e9e0d1d10588d481cccdf97</dc:md5></atom:entry>
<atom:entry><atom:title>upload-file-1.jpg</atom:title><atom:published>2026-12-07T12:11:24Z</atom:published><atom:updated>2026-12-07T12:11:24Z</atom:updated><atom:link rel='alternate' type='image/jpeg' length='104766' stream_1_length='0' href='https://api.cloudbackend.com/v1/documents/8589935539/4294970072/1'/><atom:id>mid:100000ad8@xios.xcerion.com</atom:id><dc:container>8589935539</dc:container><dc:object>4294970072</dc:object><dc:client_created>2023-05-04T11:53:06Z</dc:client_created><dc:client_modified>2023-05-04T11:53:06Z</dc:client_modified><dc:md5>d7b660d1a4bd34ef6a1abb2ee0a2b695</dc:md5><dc:thumbnail>32769</dc:thumbnail></atom:entry>
</atom:feed>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Folder not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/objects/{container_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /objects/{container_id}/{object_id} <a id="getv1objectsxml"></a>

**Get XML content of an object**

Returns the main stream (stream `1`) of an object exactly as it is stored, without
any wrapper. It is meant for objects whose content is an XML document, which can
then be changed node by node with PUT on the same URL.

`object_id` can also be given as `:name` to address the object by its name in the
container (see `/objects/{container_id}/:{name}`). The caller must be logged in.
The caller needs read access to the object (`403`, "Document read access
denied."). If the content cannot be read the answer is `404`. No request body.

This call only works for objects whose stream 1 is well-formed XML. For any other
content (for example a `text/plain` object) the answer is `400` "Malformed XML at line
1, column 1: Start tag expected, '<' not found". The 200 response carries no
`Content-Type` header.

To download a stream with its own content type and download headers, use
`GET /objects/{container_id}/{object_id}/{stream_id}` instead.

### Request

`GET https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object id, or `:name` to address the object by name. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The stored content of stream 1 |
| `400` | Bad Request — stream 1 is not well-formed XML ("Malformed XML at line …"). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document read access denied." |
| `404` | Not Found — unknown object, name or container, or the content does not exist (`X-Error-Code: 7021`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml

```xml
<settings>
  <theme>dark</theme>
  <items>
    <item id="1">First</item>
  </items>
</settings>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Document not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /objects/{container_id}/{object_id} <a id="putv1objectsxml"></a>

**Change XML content of an object**

Changes the XML document stored in the main stream (stream `1`) of an object
without uploading the whole document. Send an `<object>` element with two
attributes and, for `add` and `replace`, the new XML node as its only child:

- `xpath` — XPath expression that selects the node(s) to change in the stored
  document. `xpath="/"` with `action="replace"` replaces the whole document with
  the child element of the request.
- `action` — `add` (default when missing or unknown): the new node is appended as
  the last child of every selected node; `replace`: every selected node is
  replaced by the new node; `remove`: every selected node is removed (no child
  element needed).

The changed document is saved as stream 1 with content type `application/xml`.
The request body may use `<object>` or the legacy `<document>` as root element.
`object_id` can also be given as `:name`.

Returns `204 No Content` on success, `400` if the new node is not well-formed XML,
and `404` if the current content cannot be read.

The caller needs write access to the object (`403`, "Document write access
denied."). For `add`, `replace` and `remove` on a node other than `/`, the
current document is read first, so read access is needed too (`403`, "Document
read access denied.").

### Request

`PUT https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object id, or `:name` to address the object by name. |

#### Body

`application/xml` (required), root element `<object>`

*Append a node under /settings/items*

```xml
<object action="add" xpath="/settings/items">
  <item id="2">Second</item>
</object>
```

*Replace a node*

```xml
<object action="replace" xpath="/settings/theme">
  <theme>light</theme>
</object>
```

*Remove nodes*

```xml
<object action="remove" xpath="/settings/items/item[@id='1']" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Content changed |
| `400` | Bad Request — the new node could not be parsed. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document write access denied." or "Document read access denied." |
| `404` | Not Found — the object or its content does not exist ("Document not found"). |
| `415` | Unsupported Media Type — "Content-Type must be application/xml or text/xml". |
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
curl -X PUT "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<object action="add" xpath="/settings/items">
  <item id="2">Second</item>
</object>'
```

---

## GET /objects/{container_id}/:{name} <a id="getv1objectsxmlbyname"></a>

**Get XML content of an object by name**

Same as `GET /objects/{container_id}/{object_id}`, but the object is addressed by
its name in the container: put a colon in front of the name, for example
`/objects/8589935462/:settings.xml`. Percent-encode characters that are not
allowed in a URL path (such as spaces).

The `:name` form also works on the sub-resources of an object, for example
`/objects/{container_id}/:{name}/1` (stream 1), `/:{name}/session`,
`/:{name}/restore` and `/:{name}/;acl` (note the `/` before `;acl`: in
`/:{name};acl` the `;acl` is taken as part of the name). An empty name
(`/objects/{container_id}/:`) gives `400` "Bad name in URL". No request body.

As for the id form, stream 1 must be well-formed XML (otherwise `400` "Malformed
XML at line …") and the caller needs read access (`403`, "Document read access
denied.").

### Request

`GET https://api.cloudbackend.com/v1/objects/{container_id}/:{name}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `name` | path | yes | string | Name of the object (after the `:` prefix). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The stored content of stream 1 |
| `400` | Bad Request — "Bad name in URL" (empty name) or stream 1 is not well-formed XML ("Malformed XML at line …"). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document read access denied." |
| `404` | Not Found — no object with that name, or its content does not exist ("Document not found"). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml

```xml
<settings>
  <theme>dark</theme>
</settings>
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
curl -X GET "https://api.cloudbackend.com/v1/objects/{container_id}/:{name}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /objects/{container_id}/:{name} <a id="putv1objectsxmlbyname"></a>

**Change XML content of an object by name**

Same as `PUT /objects/{container_id}/{object_id}`, but the object is addressed by
its name (`:` prefix). Send `<object action="add|replace|remove" xpath="…">` with
the new node as child; returns `204 No Content`.

### Request

`PUT https://api.cloudbackend.com/v1/objects/{container_id}/:{name}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `name` | path | yes | string | Name of the object (after the `:` prefix). |

#### Body

`application/xml` (required), root element `<object>`

```xml
<object action="replace" xpath="/settings/theme">
  <theme>light</theme>
</object>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Content changed |
| `400` | Bad Request — the new node could not be parsed. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document write access denied." or "Document read access denied." |
| `404` | Not Found — no object with that name, or its content does not exist ("Document not found"). |
| `415` | Unsupported Media Type — "Content-Type must be application/xml or text/xml". |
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
curl -X PUT "https://api.cloudbackend.com/v1/objects/{container_id}/:{name}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<object action="replace" xpath="/settings/theme">
  <theme>light</theme>
</object>'
```

---

## POST /objectcopy <a id="postv1objectcopy"></a>

**Copy an object**

Copies an object to a container under a new name. The request body is not translated
from the container/object names, so its elements are `srcFolder`, `srcDocument`,
`dstFolder` and `dstDocument`. `<srcDocument>` takes either an `id` attribute or the
object's name as text; `<dstDocument>` is the name of the copy.

The copy is a new object (with a new id) holding the source's content, streams and
custom keys. It gets the destination container's ACL. There is no overwrite: if the
destination container already has an object with that name, the call fails with `409`.
A copy into the caller's outgoing container is sent as a message. The caller needs
read access to the source object and write access to the destination container.

For a cross-tenant copy, log in to the source tenant, send the `xtenant` header naming
the destination tenant and set `tenant` on `<srcFolder>` to the source tenant's name;
see `POST /containercopy`. Without the
header, or with another tenant's name, the call fails with `403`.

**Storage quota.** The copy is refused up front, with `403` and nothing created, when
the object's size would take the destination drive over its storage quota:
"Destination drive does not have enough storage space for this: it needs {size} and
{free} is free." (`X-Error-Code: 7102`). When the copy is sent as an instant message
to another identity (destination is the caller's outgoing container), the
recipient's drive is checked and the message starts with "The recipient's drive".
Sizes are written like `600.00 bytes` or `1.50 MB` (1024-based units).

**Response format.** Always the data-model format (`db:` namespace). Nothing needs to be passed to get it; a `<datasrc>` element in the body is ignored.

### Request

`POST https://api.cloudbackend.com/v1/objectcopy`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<copyObject>`

```xml
<copyObject>
  <srcFolder id="{source_container_id}" />
  <srcDocument id="{source_object_id}" />
  <dstFolder id="{dest_container_id}" />
  <dstDocument>{dest_object_name}</dstDocument>
</copyObject>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Object copied successfully |
| `400` | Bad Request — "Failed to get source folder id", "Failed to get id or name of source document.", "Failed to get destination folder id", "Failed to get destination document name" or "Illegal character found in document name" (`X-Error-Code: 7017`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document read access denied.", "Source drive is read-locked.", "Cannot copy document between encrypted and not encrypted folders", a cross-tenant copy without a matching `xtenant` header ("The source tenant must be the tenant you authenticated in, with an xtenant header naming the destination tenant"), "Folder access denied." (no write access to the destination), "Destination drive is write-locked.", "Destination drive does not have enough storage space for this: it needs {size} and {free} is free." or "The recipient's drive does not have enough storage space for this: it needs {size} and {free} is free." (`X-Error-Code: 7102`). |
| `404` | Not Found — "Source folder not found.", "Source document not found." (source by id), "Document not found." (source by name) or "Folder not found." (destination). |
| `409` | Conflict — the destination container already has an object with that name (`X-Error-Code: 7031`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<copyObjectResponse>`

```xml
<copyObjectResponse>
  <db:object name="restxml3" id="4294995208" cid="8589935539" published="2026-11-27T13:39:22Z" updated="2026-11-27T13:39:22Z" mime="application/xml">
    <db:streams total="1595" first="1595" />
    <root>application</root>
    <name>atestapp</name>
    <version>1.0</version>
  </db:object>
</copyObjectResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `409` · text/plain

```text
Document already exists.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/objectcopy" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<copyObject>
  <srcFolder id="{source_container_id}" />
  <srcDocument id="{source_object_id}" />
  <dstFolder id="{dest_container_id}" />
  <dstDocument>{dest_object_name}</dstDocument>
</copyObject>'
```

---

## POST /stream <a id="postv1stream"></a>

**Copy a stream**

Copies the content of one stream into a stream of the same or another object. The
destination object must already exist; the destination stream is created, or replaced
when it exists (`dstStream` `1` replaces the destination's main content). The copy gets
the source stream's content type, and the title given in `<newName>` or, without it,
the source stream's title. A `<getStreams>` body is not supported here; list streams
with `GET /stream`.

| Element | Description |
|---|---|
| `<srcFolder id="…"/>` | Container of the source object. Required. |
| `<srcDocument id="…"/>` or `<srcDocument>name</srcDocument>` | Source object. Required. |
| `<srcStream id="…"/>` | Stream to copy. Required. |
| `<dstFolder id="…"/>` | Container of the destination object. Required. |
| `<dstDocument id="…"/>` or `<dstDocument>name</dstDocument>` | Destination object (must exist). Required. |
| `<dstStream id="…"/>` | Stream to write, `1` or higher. Required. |
| `<newName>` | Title of the destination stream. Optional; control characters are refused. |

The body uses the `folder`/`document` element names (see the introduction); with
`<srcContainer>`/`<srcObject>` the call answers `400` "Failed to get source folder id".
The request needs `Content-Type: text/xml` or `application/xml`.

The caller needs read access to the source object and write access to the destination
object.

**Storage quota.** The destination drive must not be write-locked or
already over its storage quota ("Destination drive is write-locked.", "Destination
drive is full: {used} is used of its {quota} storage quota."). When the copy grows
the destination (the copied stream is larger than the stream it replaces), the
growth must fit in the quota, otherwise `403` "Destination drive does not have enough
storage space for this: it needs {size} and {free} is free." (`X-Error-Code: 7102`).

The response is the bare Atom entry of the destination stream (no wrapper element, no
`length` attribute). When an existing stream is replaced it keeps its `published` time.

### Request

`POST https://api.cloudbackend.com/v1/stream`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<copyStream>`

```xml
<copyStream>
  <srcFolder id="8589935539"/>
  <srcDocument id="4294968610"/>
  <srcStream id="2"/>
  <dstFolder id="8589935539"/>
  <dstDocument id="4294968610"/>
  <dstStream id="3"/>
  <newName>new stream 2 name</newName>
</copyStream>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom entry of the destination stream |
| `400` | Bad Request — "Failed to get source folder id", "Failed to get id or name of source document.", "Failed to get source stream id." (also given when `dstStream` is missing), "Failed to get destination folder id", "Failed to get id or name of destination document.", "Bad … id." (an id of `0`) or "Control character found in name" (`newName`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Source drive is read-locked.", "Access denied" (`X-Error-Code: 7001`, no read access to the source or no write access to the destination), "Destination drive is write-locked.", "Destination drive is full: {used} is used of its {quota} storage quota." or "Destination drive does not have enough storage space for this: it needs {size} and {free} is free." |
| `404` | Not Found — "Source folder not found.", "Destination folder not found." (`X-Error-Code: 7020`), "Document not found." (unknown object name) or "Stream not found" (the source stream does not exist, `X-Error-Code: 7022`). |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom='http://www.w3.org/2005/Atom' xmlns:os='http://a9.com/-/spec/opensearch/1.1/' xmlns:dc='http://xcerion.com/directory.xsd' xmlns:ni='http://xcerion.com/noindex.xsd'>
  <dc:stream>3</dc:stream>
  <atom:id>cid:100000522/3@xios.xcerion.com</atom:id>
  <atom:link rel='alternate' type='' href='https://api.cloudbackend.com/v1/documents/8589935539/4294968610/3'/>
  <atom:title>new stream 2 name</atom:title>
  <atom:published>2026-11-27T13:39:22Z</atom:published>
  <atom:updated>2026-11-27T13:39:22Z</atom:updated>
</atom:entry>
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
curl -X POST "https://api.cloudbackend.com/v1/stream" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<copyStream>
  <srcFolder id="8589935539"/>
  <srcDocument id="4294968610"/>
  <srcStream id="2"/>
  <dstFolder id="8589935539"/>
  <dstDocument id="4294968610"/>
  <dstStream id="3"/>
  <newName>new stream 2 name</newName>
</copyStream>'
```

---

## PUT /stream <a id="putv1stream"></a>

**Rename a stream**

Sets the title of a stream of an object. The main stream `1` cannot be renamed
(`400` "Bad stream id."); rename the object instead. Only control characters are
refused in the new name. Renaming updates the object's `updated` time.

| Element | Description |
|---|---|
| `<folder id="…"/>` | Container of the object. Required. |
| `<document id="…"/>` or `<document>name</document>` | The object. Required. |
| `<stream id="…"/>` | Stream to rename, `2` or higher. Required. |
| `<newName>` | New title. Required. |

The body uses the `folder`/`document` element names (see the introduction); with
`<container>`/`<object>` the call answers `400` "Missing folder id.". The request needs
`Content-Type: text/xml` or `application/xml`. The caller needs write access to the
object. The response is the bare text `OK`.

### Request

`PUT https://api.cloudbackend.com/v1/stream`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<renameStream>`

```xml
<renameStream>
  <folder id="8589935539"/>
  <document id="4294968610"/>
  <stream id="3"/>
  <newName>new stream 3 name</newName>
</renameStream>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Stream renamed. The body is `OK` (no `Content-Type` header). |
| `400` | Bad Request — "Missing folder id.", "Failed to get document id or document name.", "Missing stream id.", "Bad stream id." (stream `1` or `0`), "Failed to get new name." or "Control character found in name" (`X-Error-Code: 7017`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document write access denied." (`X-Error-Code: 7001`). |
| `404` | Not Found — "Document not found." or "Stream not found" (`X-Error-Code: 7022`). |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
OK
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
curl -X PUT "https://api.cloudbackend.com/v1/stream" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<renameStream>
  <folder id="8589935539"/>
  <document id="4294968610"/>
  <stream id="3"/>
  <newName>new stream 3 name</newName>
</renameStream>'
```

---

## DELETE /stream <a id="deletev1stream"></a>

**Delete a stream**

Deletes a stream from an object. The main stream `1` cannot be deleted (`400` "Bad
stream id."); delete the object instead. Deleted streams are not kept: there is no
restore. The stream's size is subtracted from the drive's used storage, and the
object's `updated` time changes. Deleting works also on a write-locked drive.

The body is `<deleteStream>` with `<folder id="…"/>`, `<document id="…"/>` (or
`<document>name</document>`) and `<stream id="…"/>`; with `<container>`/`<object>`
the call answers `400` "Missing folder id.". The request needs `Content-Type: text/xml`
or `application/xml`. The caller needs write access to the object. The response is
the bare text `OK`.

### Request

`DELETE https://api.cloudbackend.com/v1/stream`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<deleteStream>`

```xml
<deleteStream>
  <folder id="8589935539"/>
  <document id="4294968610"/>
  <stream id="3"/>
</deleteStream>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Stream deleted. The body is `OK`. |
| `400` | Bad Request — "Missing folder id.", "Missing stream id." or "Bad stream id." (stream `1` or `0`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document write access denied." (`X-Error-Code: 7001`). |
| `404` | Not Found — "Folder not found." or "Stream not found" (`X-Error-Code: 7022`). |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
OK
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
curl -X DELETE "https://api.cloudbackend.com/v1/stream" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<deleteStream>
  <folder id="8589935539"/>
  <document id="4294968610"/>
  <stream id="3"/>
</deleteStream>'
```

---

## GET /stream <a id="getv1stream"></a>

**List object streams**

Lists all streams of an object: the main content, attachments, append streams and
thumbnails. Stream ids are 1 to 65535 and are used as follows:

| Stream ids | Use |
|---|---|
| `1` | Main content. It has the object's content type; metadata extraction (keys, thumbnails) runs only when it is written. |
| `2`–`4096` | Free streams (attachments). `POST /objects/{container_id}/{object_id}/stream` picks the lowest unused id from 2. |
| `4097`–`8192` | Append streams, created by `POST /upload/{group_id}/{container_id}/{md5}` and listed by `GET /appendstream`. |
| `32769`–`32772` | Thumbnails written by metadata extraction. `32769` is the one named in `<dc:thumbnail>` of object listings. |

Each stream's `<db:link>` carries an `etag` attribute: the stream's current ETag
including its double quotes (`"200000577"`), the same value the stream's `GET`
and upload responses send in the `ETag` header. Send it unchanged as `If-Match`
to write the stream only if nobody changed it since (see
`POST /objects/{container_id}/{object_id}/{stream_id}`).

Although this is a `GET`, the request needs `Content-Type: text/xml` or
`application/xml` (`415` otherwise). The caller needs read access to the object. The
200 response carries no `Content-Type` header; `href` links point to `/v1/documents/…`.

**Response format.** Always the data-model format (`db:` namespace); nothing needs to be passed to get it.

### Request

`GET https://api.cloudbackend.com/v1/stream`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `containerid` | query | yes | integer | Id of the container holding the object (numeric; no name form). Missing gives `400` "Bad folder id.". |
| `objectid` | query | yes | integer | Id of the object whose streams are listed (numeric; no name form). Missing gives `400` "Bad document id.". |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of streams |
| `400` | Bad Request — "Bad folder id." or "Bad document id." (parameter missing or `0`), or "Invalid or incomplete XML in the request." (a non-numeric id). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document read access denied." (`X-Error-Code: 7001`). |
| `404` | Not Found — "Document not found" (`X-Error-Code: 7021`): the object or the container does not exist. |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<getStreamsResponse>`

```xml
<getStreamsResponse>
  <db:streams xmlns:atom='http://www.w3.org/2005/Atom' xmlns:db='https://cloudbackend.com/db.xsd'>
    <db:stream>
      <db:id>1</db:id>
      <db:cid>cid:100000ad8/1@xios.xcerion.com</db:cid>
      <db:link rel='alternate' type='image/jpeg' length='104766' etag='&quot;6199&quot;' href='https://api.cloudbackend.com/v1/documents/8589935539/4294970072/1'/>
      <db:title></db:title>
      <db:published>2026-12-07T12:11:24Z</db:published>
      <db:updated>2026-12-07T12:11:24Z</db:updated>
    </db:stream>
    <db:stream>
      <db:id>32769</db:id>
      <db:cid>cid:100000ad8/8001@xios.xcerion.com</db:cid>
      <db:link rel='alternate' type='image/jpeg' length='6770' etag='&quot;6201&quot;' href='https://api.cloudbackend.com/v1/documents/8589935539/4294970072/32769'/>
      <db:title>Thumbnail</db:title>
      <db:published>2026-12-07T12:11:24Z</db:published>
      <db:updated>2026-12-07T12:11:24Z</db:updated>
    </db:stream>
  </db:streams>
</getStreamsResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/stream?containerid={containerid}&objectid={objectid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /appendstream <a id="getv1appendstream"></a>

**List append streams**

Lists the append streams of an object: only the streams with ids 4097 to 8192, which
are created by chunked uploads with `POST /upload/{group_id}/{container_id}/{md5}`
(each chunk becomes the next append stream, with the title and type of stream 1). An
object without append streams gives an empty `<db:streams>` element. To list all
streams use `GET /stream`. Unlike there, the
entries carry no `etag` attribute.

The query parameters are `container` and `object` (not `containerid`/`objectid` as on
`GET /stream`). Although this is a `GET`, the request needs `Content-Type: text/xml` or
`application/xml` (`415` otherwise). The caller needs read access to the object.

**Response format.** Always the data-model format (`db:` namespace); nothing needs to be passed to get it.

### Request

`GET https://api.cloudbackend.com/v1/appendstream`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container` | query | yes | integer | Id of the container holding the object. Missing gives `400` "Bad folder id.". |
| `object` | query | yes | integer | Id of the object whose append streams are listed. Missing gives `400` "Bad document id.". |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of append streams |
| `400` | Bad Request — "Bad folder id." or "Bad document id." (parameter missing or `0`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document read access denied." (`X-Error-Code: 7001`). |
| `404` | Not Found — "Document not found" (`X-Error-Code: 7021`): the object or the container does not exist. |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<getAppendStreamsResponse>`

*Object with two append streams*

```xml
<getAppendStreamsResponse>
  <db:streams xmlns:atom="http://www.w3.org/2005/Atom" xmlns:db="https://cloudbackend.com/db.xsd">
    <db:stream>
      <db:id>4097</db:id>
      <db:cid>cid:100000522/1001@xios.xcerion.com</db:cid>
      <db:link rel="alternate" type="" length="19" href="https://api.cloudbackend.com/v1/documents/8589935539/4294968610/4097"/>
      <db:title/>
      <db:published>2026-11-27T13:39:22Z</db:published>
      <db:updated>2026-11-27T13:39:22Z</db:updated>
    </db:stream>
    <db:stream>
      <db:id>4098</db:id>
      <db:cid>cid:100000522/1002@xios.xcerion.com</db:cid>
      <db:link rel="alternate" type="" length="19" href="https://api.cloudbackend.com/v1/documents/8589935539/4294968610/4098"/>
      <db:title/>
      <db:published>2026-11-27T13:39:22Z</db:published>
      <db:updated>2026-11-27T13:39:22Z</db:updated>
    </db:stream>
  </db:streams>
</getAppendStreamsResponse>
```

*Object without append streams*

```xml
<getAppendStreamsResponse><db:streams xmlns:atom='http://www.w3.org/2005/Atom' xmlns:db='https://cloudbackend.com/db.xsd'></db:streams></getAppendStreamsResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/appendstream?container={container}&object={object}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /objects/{container_id}/{object_id}/stream <a id="postv1objectsstreamnext"></a>

**Upload to next free stream**

Stores the request body as a new stream of an existing object, using the next
free stream id (2 and up; the main stream 1 is never chosen). The response is
the Atom entry of the new **stream**, not of the object: read `<dc:stream>` to get
the id that was assigned.

Send the file either as the raw request body with
`Content-Type: application/octet-stream` (other non-multipart types give `415`), or
as `multipart/form-data` with one file part (the first part that has a file
name; none gives `400`, "No File Content"). A raw body gives the new stream an
empty content type and an empty title: `X-Content-Type` and `X-File-Name` are
ignored here. A multipart body records the part's `Content-Type` for the stream;
the title stays empty (the part's file name is not recorded). Set a title later
with `PUT /stream`. A `Content-Length`
header is required. Bodies under 151 MiB are always accepted; larger ones must be
smaller than the drive's maximum file size (`413` otherwise).

Ids are tried from 2 upwards up to 32768, so on an object whose streams 2 to 4096
are all used the id can fall in the append-stream range (see
`GET /stream`).

The response carries the new stream's ETag (`"<id>"`) in the `ETag` header.
`If-Match` / `If-None-Match` are checked as on
`POST /objects/{container_id}/{object_id}/{stream_id}`;
since the stream is always new, `If-None-Match: *` always passes and `If-Match`
always fails with `412` (without an `ETag` header).

The caller needs write access to the container (otherwise `403`, "Folder access
denied."). Only POST is implemented; a GET on this URL returns `404`.

### Request

`POST https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/stream`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object id, or `:name` to address the object by name. |
| `If-Match` | header | no | string | Write only if the stream's current ETag is this one, e.g. `"200000577"`. Exactly one entity tag; the weak form `W/"200000577"` counts as the same tag. `*` or a list of tags is refused (`400`). |
| `If-None-Match` | header | no | string · one of `*` | Only `*` — write only if the stream does not exist yet. Any other value is refused (`400`). |

#### Body

`application/octet-stream` (required)

```text
This is stream any 1
```

`multipart/form-data` (required)

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom entry of the new stream. For a raw body `type` and the title are empty; for a multipart body `type` is the part's `Content-Type`. |
| `400` | Bad Request — for example "Missing boundary in Content-Type.", "No File Content", "Incorrect start of multipart data.", "Unexpected end of multipart data. saveToStream", encryption headers that do not match the container, "If-Match must be one entity tag", "If-None-Match must be *" or "Use either If-Match or If-None-Match". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied.", "Document write access denied.", "Drive is write-locked." or "Drive is full: {used} is used of its {quota} storage quota." (the drive is already over its quota). |
| `404` | Not Found — the object does not exist. |
| `411` | Length Required — the upload has no `Content-Length` header. |
| `412` | Precondition Failed — "Stream modified". The `If-Match` tag is not the stream's current ETag (or the stream does not exist), or `If-None-Match` `*` found an existing stream. Nothing is written. |
| `413` | Request Entity Too Large — "Request Entity Too Large." The body is 151 MiB or larger and not smaller than the drive's maximum file size. |
| `415` | Unsupported Media Type — a raw body whose `Content-Type` is not `application/octet-stream`. |
| `500` | Internal Server Error — for example "No more stream ids left". |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom='http://www.w3.org/2005/Atom' xmlns:os='http://a9.com/-/spec/opensearch/1.1/' xmlns:dc='http://xcerion.com/directory.xsd' xmlns:ni='http://xcerion.com/noindex.xsd'>
  <dc:stream>2</dc:stream>
  <atom:id>cid:100000ab4/2@xios.xcerion.com</atom:id>
  <atom:link rel='alternate' type='' length='25' href='https://api.cloudbackend.com/v1/documents/8589935539/4294970036/2'/>
  <atom:title></atom:title>
  <atom:published>2026-11-27T13:39:22Z</atom:published>
  <atom:updated>2026-11-27T13:39:22Z</atom:updated>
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

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/stream" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "If-None-Match: {if-none-match}" \
  -H "Content-Type: application/octet-stream; charset=utf-8" \
  -d 'This is stream any 1'
```

---

## GET /objects/{container_id}/{object_id}/{stream_id} <a id="getv1objectsstream"></a>

**Get object stream**

Returns the content of stream `{stream_id}` of an object (`1` is the main content;
see `GET /stream` for the stream ids). The
caller needs read access to the object, uses `favoriteId` for an object in a webshare
the caller can access, or passes an object session as `session` (see below). `HEAD`
works too and returns the headers only. No request body.

**Response headers.** The body is the raw stream content.
- `Content-Type` is the stream's stored type; `text/*` types without a charset get
  `; charset=UTF-8`. A stream with an empty type is sent without `Content-Type`.
- `Content-Disposition`: none for types a browser can safely show (`image/png`,
  `image/jpeg`, `image/gif`, `image/webp`, `image/avif`, `image/bmp`, icons,
  `audio/*`, `video/*`, `application/pdf`); `attachment` for every other type.
  `cd=inline` is honoured only for those safe types.
- Always `X-Content-Type-Options: nosniff`, and `Content-Security-Policy: sandbox`
  except for `application/pdf`.
- `ETag: "<id>"`, `Last-Modified`, `Accept-Ranges: bytes` and
  `Cache-Control: private, max-age=0`.

**ETag and conditional requests.** The `ETag` is the one that conditional uploads
(`POST` on this URL with `If-Match`) compare against; for a gzip-compressed
response nginx sends it weakened as `W/"<id>"`, and both forms are accepted back.
Browser scripts can read it (CORS `Access-Control-Expose-Headers`). A matching
`If-None-Match` (strong, weak or `*`), or an `If-Modified-Since` not older than
`Last-Modified`, answers `304 Not Modified`; an `If-Match` that does not match
answers `412 Precondition Failed`.

**Ranges.** `Range: bytes=…` returns `206 Partial Content` with `Content-Range`
(several ranges give `multipart/byteranges`); `If-Range` with a different ETag
returns the whole stream with `200`. A range outside the stream answers `416` with
`Content-Range: bytes */{size}`.

**Object sessions.** A session from
`GET /objects/{container_id}/{object_id}/session`
is accepted only on the `/documents/{container_id}/{object_id}/{stream_id}` form of
this URL, with numeric ids, for example
`GET /documents/8589935539/4294970036/1?session={session_id}`. The `/objects/…` form
and `:name` answer `401` with a session. It is valid for `GET` only, until 15 minutes
after its last use and at most 1 hour.

### Request

`GET https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/{stream_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object id, or `:name` to address the object by name. |
| `stream_id` | path | yes | integer | Stream to return; `1` is the main content. `0` gives `404` "Stream not found"; ids above 65535 give `404` "Unknown API endpoint". |
| `favoriteId` | query | no | integer | Id of a webshare (favorite) through which the caller reads the object; the container must be part of that webshare. A non-numeric value gives `404` "Wrong type on favoriteid! Integer expected.". |
| `session` | query | no | string | Object session id from `GET /objects/{container_id}/{object_id}/session`, used instead of logging in. Accepted only on the `/documents/{container_id}/{object_id}/{stream_id}` form of the URL with numeric ids (see the description). |
| `dl` | query | no | string | Download instead of view: `Content-Type` becomes `application/octet-stream` and `Content-Disposition` becomes `attachment; filename="…"; filename*=UTF-8''…`. Give the file name, or send `?dl` without a value to use the stream title or else the object name. The name is sent percent-encoded in both parameters. |
| `ct` | query | no | string | Overrides `Content-Type`. Must be a media type `type/subtype` with optional `;` parameters, otherwise `400` "Invalid ct". `text/*` gets `; charset=UTF-8` unless a charset is given. |
| `cd` | query | no | string | Overrides `Content-Disposition`. `inline` or `attachment`, optionally followed by `;` parameters (e.g. `attachment; filename="a.txt"`), otherwise `400` "Invalid cd". `inline` is only honoured for images, audio, video and PDF; other types are always sent as attachment. |
| `deleted` | query | no | string · one of `true` | `true` also returns the stream of a deleted object. |
| `fallbackimage` | query | no | string · default `true` | For the thumbnail streams `32769`–`32772` of an object whose type contains `image`, a missing thumbnail returns the main stream instead of `404`. Any value other than `true` turns this off. |
| `If-None-Match` | header | no | string | ETag(s) from an earlier response; the weak form `W/"…"` is accepted. When one matches the stream's current ETag (or the value is `*`), the answer is `304 Not Modified` without a body. |
| `If-Modified-Since` | header | no | string | HTTP date; when the stream was not modified after it, the answer is `304 Not Modified`. |
| `If-Match` | header | no | string | ETag; when it does not match the stream's current ETag, the answer is `412`. |
| `Range` | header | no | string | Byte ranges, e.g. `bytes=0-1023` or `bytes=-500`. |
| `If-Range` | header | no | string | ETag or date; the `Range` is applied only when it still matches, otherwise the whole stream is returned. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The stream content, with the stream's own content type (or the one set by `ct`/`dl`). |
| `206` | Partial Content — the requested byte range(s). Several ranges come as `multipart/byteranges`. |
| `304` | Not Modified — `If-None-Match` matches the stream's current ETag (or is `*`), or the stream was not modified since `If-Modified-Since`. No body. |
| `400` | Bad Request — "Invalid ct" or "Invalid cd". |
| `401` | Unauthorized — also for an object session used on the `/objects/…` form of the URL, on `:name`, or for another object. |
| `403` | Forbidden — "Document read access denied." (`X-Error-Code: 7001`), "Cannot access WebShare." or "Forbidden" (unknown `favoriteId`). |
| `404` | Not Found — "Document not found" (unknown object or container, `X-Error-Code: 7021`), "Document stream not found." (the object has no such stream), "Stream not found" (stream `0`), "Folder not found in WebShare." or "Wrong type on favoriteid! Integer expected." |
| `412` | Precondition Failed — an `If-Match` header that does not match the stream's current ETag. Body "Precondition Failed". |
| `416` | Range Not Satisfiable — the range lies outside the stream. Sent by nginx with an HTML body and `Content-Range: bytes */{size}`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/{stream_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}" \
  -H "If-Modified-Since: {if-modified-since}" \
  -H "If-Match: {if-match}" \
  -H "Range: {range}" \
  -H "If-Range: {if-range}"
```

---

## POST /objects/{container_id}/{object_id}/{stream_id} <a id="postv1objectsstream"></a>

**Upload a stream to an object**

Stores the request body as stream `{stream_id}` of an existing object, in place:
the object keeps its id and its other streams. Stream `1` replaces the main
content. The caller needs write access to the container (otherwise `403`,
"Folder access denied.").

**Body.** Either the raw content with `Content-Type: application/octet-stream`
(other non-multipart types give `415`), or `multipart/form-data` with one
file part (the first part that has a file name; none gives `400`, "No File
Content"). A `Content-Length` header is required (`411`); bodies under 151 MiB are
always accepted, larger ones must be smaller than the drive's maximum file size
(`413`). A raw body creates the stream when the object does not have it yet.
`X-Content-Type` and `X-File-Name` are ignored for a raw body: an existing stream
keeps its title and type, and a new stream gets an empty title and an empty type
(stream `1` always keeps the object's type). Set a stream title with
`PUT /stream`. A multipart body to an existing stream keeps that stream's
title and content type; a multipart body creates a missing stream only together
with `If-None-Match: *` (it then records the part's `Content-Type`). A multipart
upload to an object addressed as `:name` that does not exist creates the object;
`If-Match` then fails with `412` (without an `ETag` header).

Writing stream `1` runs metadata extraction (keys, thumbnails) and updates the
object's `updated` time; writing other streams only changes the object's size.
`{stream_id}` `0` stores the body in the next free stream, but the response is
still the object's entry, which does not say which id was used; use
`POST /objects/{container_id}/{object_id}/stream`
for that instead.

The response is the Atom entry of the object, and the stream's new ETag is in
the `ETag` header (not for a multipart upload that created the object).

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

`POST https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/{stream_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object id, or `:name` to address the object by name. |
| `stream_id` | path | yes | integer | Stream to write; `1` is the main content, `0` the next free stream. |
| `If-Match` | header | no | string | Write only if the stream's current ETag is this one, e.g. `"200000577"`. Exactly one entity tag; the weak form `W/"200000577"` counts as the same tag. `*` or a list of tags is refused (`400`). |
| `If-None-Match` | header | no | string · one of `*` | Only `*` — write only if the stream does not exist yet. Any other value is refused (`400`). |

#### Body

`application/octet-stream` (required)

```text
Stream content
```

`multipart/form-data` (required)

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom entry of the object (`dc:container`/`dc:object` here, `dc:folder`/`dc:document` through `/documents/…`); the stream's new ETag is in the `ETag` header. |
| `400` | Bad Request — for example "Missing boundary in Content-Type.", "No File Content", "Incorrect start of multipart data.", "Unexpected end of multipart data. saveToStream", "If-Match must be one entity tag", "If-None-Match must be *" or "Use either If-Match or If-None-Match". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied.", "Document write access denied.", "Drive is write-locked." or "Drive is full: {used} is used of its {quota} storage quota." The last is given only when the write makes the stream larger and the drive is already over its storage quota; a write that keeps the stream's size or makes it smaller succeeds over the quota. |
| `404` | Not Found — the object does not exist (or, for a multipart body without `If-None-Match`, the stream does not exist). |
| `411` | Length Required — the upload has no `Content-Length` header. |
| `412` | Precondition Failed — "Stream modified". The `If-Match` tag is not the stream's current ETag (or the stream does not exist), or `If-None-Match` `*` found an existing stream. Nothing is written. |
| `413` | Request Entity Too Large — "Request Entity Too Large." The body is 151 MiB or larger and not smaller than the drive's maximum file size. |
| `415` | Unsupported Media Type — a raw body whose `Content-Type` is not `application/octet-stream`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>file1.txt</atom:title>
  <atom:published>2026-11-27T13:39:22Z</atom:published>
  <atom:updated>2026-11-27T13:39:22Z</atom:updated>
  <atom:link rel="alternate" type="text/plain" href="https://api.cloudbackend.com/v1/documents/8589935539/4294970036/1" length="42" stream_1_length="25" />
  <atom:id>mid:100000ab4@xios.xcerion.com</atom:id>
  <dc:container>8589935539</dc:container>
  <dc:object>4294970036</dc:object>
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
curl -X POST "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/{stream_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "If-None-Match: {if-none-match}" \
  -H "Content-Type: application/octet-stream; charset=utf-8" \
  -d 'Stream content'
```

---

## GET /objects/{container_id}/{object_id}/{stream_id}/session <a id="getv1objectssession"></a>

**Get object stream (not a session)**

Not a separate call: listed only to prevent confusion. This URL does not create a
session. It is
`GET /objects/{container_id}/{object_id}/{stream_id}/{filename}`
with the file name `session`: the server ignores everything after the stream id
and returns the content of the stream.

To create an object session, call
`GET /objects/{container_id}/{object_id}/session`
(without a stream id), which returns an `<object-session sessionId="…">` element.
Pass the session id as `?session=` on the `/documents/` form of the stream URL, with
numeric ids: `GET /documents/{container_id}/{object_id}/{stream_id}?session={session_id}`.
The `/objects/…` form does not accept object sessions (`401`).

### Request

`GET https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/{stream_id}/session`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object id, or `:name` to address the object by name. |
| `stream_id` | path | yes | integer | Stream to return; `1` is the main stream. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The stream content, with the stream's own content type. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden |
| `404` | Not Found |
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
curl -X GET "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/{stream_id}/session" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /objects/{container_id}/{object_id}/{stream_id}/{filename} <a id="getv1objectsstreamfilename"></a>

**Get object stream with a file name in the URL**

Same as `GET /objects/{container_id}/{object_id}/{stream_id}`,
including its response headers, conditional requests and `Range` support. Everything
after the stream id is ignored by the server; it only lets a browser pick a good file
name when the link is opened or saved, for example
`/objects/8589935462/8589936001/1/report.pdf`.

The caller needs read access to the object, or uses `favoriteId` for an object in
a webshare the caller can access. An object session from
`GET /objects/{container_id}/{object_id}/session` can be passed as `?session=`
instead of logging in, but only on the `/documents/` form of the URL with numeric
ids, e.g. `/documents/8589935462/8589936001/1/report.pdf?session={session_id}`; the
`/objects/…` form answers `401`. The session is valid for `GET` only, until 15
minutes after its last use and at most 1 hour. No request body.

### Request

`GET https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/{stream_id}/{filename}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object id, or `:name` to address the object by name. |
| `stream_id` | path | yes | integer | Stream to return; `1` is the main content. `0` gives `404` "Stream not found"; ids above 65535 give `404` "Unknown API endpoint". |
| `filename` | path | yes | string | Any file name; ignored by the server. |
| `favoriteId` | query | no | integer | Id of a webshare (favorite) through which the caller reads the object; the container must be part of that webshare. A non-numeric value gives `404` "Wrong type on favoriteid! Integer expected.". |
| `session` | query | no | string | Object session id from `GET /objects/{container_id}/{object_id}/session`, used instead of logging in. Accepted only on the `/documents/{container_id}/{object_id}/{stream_id}` form of the URL with numeric ids (see the description). |
| `dl` | query | no | string | Download instead of view: `Content-Type` becomes `application/octet-stream` and `Content-Disposition` becomes `attachment; filename="…"; filename*=UTF-8''…`. Give the file name, or send `?dl` without a value to use the stream title or else the object name. The name is sent percent-encoded in both parameters. |
| `ct` | query | no | string | Overrides `Content-Type`. Must be a media type `type/subtype` with optional `;` parameters, otherwise `400` "Invalid ct". `text/*` gets `; charset=UTF-8` unless a charset is given. |
| `cd` | query | no | string | Overrides `Content-Disposition`. `inline` or `attachment`, optionally followed by `;` parameters (e.g. `attachment; filename="a.txt"`), otherwise `400` "Invalid cd". `inline` is only honoured for images, audio, video and PDF; other types are always sent as attachment. |
| `deleted` | query | no | string · one of `true` | `true` also returns the stream of a deleted object. |
| `fallbackimage` | query | no | string · default `true` | For the thumbnail streams `32769`–`32772` of an object whose type contains `image`, a missing thumbnail returns the main stream instead of `404`. Any value other than `true` turns this off. |
| `If-None-Match` | header | no | string | ETag(s) from an earlier response; the weak form `W/"…"` is accepted. When one matches the stream's current ETag (or the value is `*`), the answer is `304 Not Modified` without a body. |
| `If-Modified-Since` | header | no | string | HTTP date; when the stream was not modified after it, the answer is `304 Not Modified`. |
| `If-Match` | header | no | string | ETag; when it does not match the stream's current ETag, the answer is `412`. |
| `Range` | header | no | string | Byte ranges, e.g. `bytes=0-1023` or `bytes=-500`. |
| `If-Range` | header | no | string | ETag or date; the `Range` is applied only when it still matches, otherwise the whole stream is returned. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The stream content, with the stream's own content type (or the one set by `ct`/`dl`). |
| `206` | Partial Content — the requested byte range(s). Several ranges come as `multipart/byteranges`. |
| `304` | Not Modified — `If-None-Match` matches the stream's current ETag (or is `*`), or the stream was not modified since `If-Modified-Since`. No body. |
| `400` | Bad Request — "Invalid ct" or "Invalid cd". |
| `401` | Unauthorized — also for an object session used on the `/objects/…` form of the URL, on `:name`, or for another object. |
| `403` | Forbidden — "Document read access denied." (`X-Error-Code: 7001`), "Cannot access WebShare." or "Forbidden" (unknown `favoriteId`). |
| `404` | Not Found — "Document not found" (unknown object or container, `X-Error-Code: 7021`), "Document stream not found." (the object has no such stream), "Stream not found" (stream `0`), "Folder not found in WebShare." or "Wrong type on favoriteid! Integer expected." |
| `412` | Precondition Failed — an `If-Match` header that does not match the stream's current ETag. Body "Precondition Failed". |
| `416` | Range Not Satisfiable — the range lies outside the stream. Sent by nginx with an HTML body and `Content-Range: bytes */{size}`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/{stream_id}/{filename}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}" \
  -H "If-Modified-Since: {if-modified-since}" \
  -H "If-Match: {if-match}" \
  -H "Range: {range}" \
  -H "If-Range: {if-range}"
```

---

## POST /objects/{container_id}/{object_id}/{stream_id}/{filename} <a id="postv1objectsstreamfilename"></a>

**Upload a stream with a file name in the URL**

Same as `POST /objects/{container_id}/{object_id}/{stream_id}`; the file name
segment is ignored. Stores the request body as the given stream of an existing
object (stream `1` replaces the main content).

Body formats, `If-Match` / `If-None-Match` and the `ETag` response header are
as on `POST /objects/{container_id}/{object_id}/{stream_id}`:
the raw body needs `Content-Type: application/octet-stream` (other non-multipart
types give `415`) and a `Content-Length` header; `multipart/form-data` with one
file part is accepted too. The file name in the URL is not recorded, and
`X-Content-Type` and `X-File-Name` are ignored: an existing stream keeps its title
and type, a new stream gets an empty title and (for a raw body) an empty type.
Bodies under 151 MiB are always accepted; larger ones must be smaller than the
drive's maximum file size. The caller needs write access to the
container (otherwise `403`, "Folder access denied."). Returns the Atom entry of
the object, with the stream's new ETag (`"<id>"`) in the `ETag` header.
`If-Match: "<etag>"` writes only over that stream version, `If-None-Match: *`
only creates; a lost conditional write answers `412` with the body
`Stream modified` and the current ETag in `ETag`.

### Request

`POST https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/{stream_id}/{filename}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object id, or `:name` to address the object by name. |
| `stream_id` | path | yes | integer | Stream to write; `1` is the main stream. |
| `filename` | path | yes | string | Any file name; ignored by the server. |
| `If-Match` | header | no | string | Write only if the stream's current ETag is this one, e.g. `"200000577"`. Exactly one entity tag; the weak form `W/"200000577"` counts as the same tag. `*` or a list of tags is refused (`400`). |
| `If-None-Match` | header | no | string · one of `*` | Only `*` — write only if the stream does not exist yet. Any other value is refused (`400`). |

#### Body

`application/octet-stream` (required)

```text
Stream content
```

`multipart/form-data` (required)

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom entry of the object (`dc:container`/`dc:object` here, `dc:folder`/`dc:document` through `/documents/…`) |
| `400` | Bad Request — for example "Missing boundary in Content-Type.", "No File Content", "Incorrect start of multipart data.", "Unexpected end of multipart data. saveToStream", "If-Match must be one entity tag", "If-None-Match must be *" or "Use either If-Match or If-None-Match". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied.", "Document write access denied.", "Drive is write-locked." or "Drive is full: {used} is used of its {quota} storage quota." Writing an existing stream is refused for the quota only when it makes the stream larger and the drive is already over its quota. |
| `404` | Not Found — the object does not exist. |
| `411` | Length Required — the upload has no `Content-Length` header. |
| `412` | Precondition Failed — "Stream modified". The `If-Match` tag is not the stream's current ETag (or the stream does not exist), or `If-None-Match` `*` found an existing stream. Nothing is written. |
| `413` | Request Entity Too Large — "Request Entity Too Large." The body is 151 MiB or larger and not smaller than the drive's maximum file size. |
| `415` | Unsupported Media Type — a raw body whose `Content-Type` is not `application/octet-stream`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>file1.txt</atom:title>
  <atom:published>2026-11-27T13:39:22Z</atom:published>
  <atom:updated>2026-11-27T13:39:22Z</atom:updated>
  <atom:link rel="alternate" type="text/plain" href="https://api.cloudbackend.com/v1/documents/8589935539/4294970036/1" length="42" stream_1_length="25" />
  <atom:id>mid:100000ab4@xios.xcerion.com</atom:id>
  <dc:container>8589935539</dc:container>
  <dc:object>4294970036</dc:object>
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
curl -X POST "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/{stream_id}/{filename}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "If-None-Match: {if-none-match}" \
  -H "Content-Type: application/octet-stream; charset=utf-8" \
  -d 'Stream content'
```

---

## GET /objects/{container_id}/{object_id}/session <a id="getv1objectssessioncreate"></a>

**Create object session**

Creates an object session: a session id that grants read access to this one
object without a username and password. Pass it as `?session=` when reading a
stream through the `/documents/` form of the stream URL, with numeric ids, for
example `GET /documents/{container_id}/{object_id}/1?session={session_id}` (an
optional file name may follow the stream id). The `/objects/…` form, `:name`,
other objects, other methods than `GET` and other calls (such as `GET /stream`)
answer `401` with an object session. The session stays valid until 15 minutes
after its last use and at most 1 hour after it was created. A session created with
`favoriteId` works only together with the same `favoriteId`.

The caller needs read access to the object (otherwise `403`, "Document access
denied."). As on every call, an identity that must use multi-factor
authentication gets `401` ("mfa must be used") when it uses basic authentication.

The 200 response carries no `Content-Type` header. Element and attribute names
follow the URL: through the `/documents/…` alias the element is
`<document-session sessionId folderId documentId/>`.

With `favoriteId` the session is created through a favorite (an inbound
webshare) instead: the caller needs access to the webshare and the container
must be inside it, and the session element then carries `favoriteId`.

POST and DELETE on this URL are handled by the general session resource and do
not concern the object: DELETE clears all sessions of the caller (like
`DELETE /sessions`) and POST ends the session of the token used for the call
(like `POST /logout`).

### Request

`GET https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/session`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object id, or `:name` to address the object by name. |
| `favoriteId` | query | no | integer | Favorite (inbound webshare) id to create the session through. A non-numeric value gives `404`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The new object session |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document access denied.", or "Forbidden" (no access to the favorite). |
| `404` | Not Found — "Document not found" (unknown object id or name, `X-Error-Code: 7021`), "Wrong type on favoriteid! Integer expected." (`favoriteId` is not a number) or "Folder not found." (the container is not in the favorite). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<object-session>`

*Session on the caller's own access*

```xml
<object-session sessionId='{session_id}' containerId='{container_id}' objectId='{object_id}'/>
```

*Session created with favoriteId*

```xml
<object-session sessionId='{session_id}' favoriteId='{favorite_id}' containerId='{container_id}' objectId='{object_id}'/>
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
curl -X GET "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/session" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /objects/{container_id}/{object_id}/restore <a id="postv1objectsrestore"></a>

**Restore a deleted object**

Restores a deleted object into its container under a new name and returns the
Atom entry of the restored object.

The body is a `<restoreObject>` element whose `newName` attribute is the name to
restore the object as. Without it the call fails with `422` ("Missing 'newName'
attribute").

The caller needs write access to the container (checked first: `403` "Folder
access denied.") and to the object. Restoring fails with `409` when an object with
that name already exists, and with `400` when the object is not in the deleted
list. Address the deleted object by its **id**: a `:name` lookup only finds objects
that are not deleted, so it answers `404` "documentId not found".

Restoring counts the object's size on the drive again and triggers the "document
created" webhook. The response is an Atom entry; its element names follow the URL
(`dc:container`/`dc:object` here, `dc:folder`/`dc:document` via `/documents/…`).

### Request

`POST https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/restore`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container the object was deleted from. |
| `object_id` | path | yes | string | Id of the deleted object. (`:name` is accepted but cannot find a deleted object.) |

#### Body

`application/xml` (required), root element `<restoreObject>`

```xml
<restoreObject newName="new-file1.txt"/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Atom entry of the restored object |
| `400` | Bad Request — "Could not restore document, entry not in deleted list." |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied.", "Delete access denied.", "Drive is write-locked." or "Drive is full: {used} is used of its {quota} storage quota." |
| `404` | Not Found — "Document not found" (unknown or already purged id, `X-Error-Code: 7021`), "documentId not found" (`:name` not found) or "Parent folder missing". |
| `409` | Conflict — "Document already exists." An object with `newName` already exists. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `422` | Unprocessable Entity — "Missing 'newName' attribute". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom='http://www.w3.org/2005/Atom' xmlns:dc='http://xcerion.com/directory.xsd'>
  <atom:title>new-file1.txt</atom:title>
  <atom:published>{datetime}</atom:published>
  <atom:updated>{datetime}</atom:updated>
  <atom:link rel="alternate" type="text/plain" href="https://api.cloudbackend.com/v1/documents/{container_id}/{object_id}/1" length="12" stream_1_length="12" />
  <atom:id>mid:{message_id}@xios.xcerion.com</atom:id>
  <dc:container>{container_id}</dc:container>
  <dc:object>{object_id}</dc:object>
</atom:entry>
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
curl -X POST "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/restore" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<restoreObject newName="new-file1.txt"/>'
```

---

## GET /objects/{container_id}/{object_id};acl <a id="getv1objectsacl"></a>

**Get object ACL**

Returns the access control list (ACL) of an object.

The ACL is an `<acl>` element with one `<user id>` entry per identity and one
`<group id>` entry per group or role, each with the flags `read`, `write`,
`delete` and `changeACL` (`1` or `0`). The `tag` attribute is the ACL's ETag.

The same tag is returned in the `ETag` response header. Send it in
`If-None-Match` to get `304 Not Modified` (no body) when the ACL is unchanged,
and in `If-Match` when changing the ACL with PUT.

To address the object by name use `/objects/{container_id}/:{name}/;acl` (with a
`/` before `;acl`).

### Request

`GET https://api.cloudbackend.com/v1/objects/{container_id}/{object_id};acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object whose ACL is returned (id; for a name see the description). |
| `If-None-Match` | header | no | string | ETag from an earlier GET; if it still matches, the server answers `304 Not Modified`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The ACL |
| `304` | Not Modified — `If-None-Match` equals the current ETag. The `ETag` header is still sent. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — unknown object or container (`X-Error-Code: 7021`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<acl>`

*ACL of an object in the owner's home container*

```xml
<acl tag='tMgqBoWhtRy9RmvWzrxDqMxYpoA'><user id='12884901977' read='1' write='1' delete='1' changeACL='1'/></acl>
```

*General shape*

```xml
<acl tag="0RS3rszoFPWIfhVBPHSjL0czPXQ">
  <!-- zero or more -->
  <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
  <!-- zero or more -->
  <user id="{user_id}" read="1" write="1" delete="1" changeACL="1" />
</acl>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Document not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id};acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /objects/{container_id}/{object_id};acl <a id="putv1objectsacl"></a>

**Modify object ACL**

Replaces the access control list (ACL) of an object.

Send the complete new ACL as an `<acl>` document (same format as GET returns) and
the current ETag in the `If-Match` header. Entries left out lose all rights;
flags left out are `0`. At least one entry must have `changeACL="1"`. If the body
carries a `tag` attribute it must equal `If-Match`.

Only identities with `changeACL` in the current ACL, or the owner of the drive
the object is on, may change it (otherwise `403 Forbidden`). If the ACL changed
since the ETag was read, the call fails with `412 Precondition Failed`. On
success the response is `204 No Content` and the `ETag` header carries the tag of
the new ACL.

### Request

`PUT https://api.cloudbackend.com/v1/objects/{container_id}/{object_id};acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object whose ACL is replaced (id; by name use `/objects/{container_id}/:{name}/;acl`). |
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
| `400` | Bad Request — "Missing If-Match Header"; "If-Match HTTP Hedear and tag attribute in ACL XML must match." (the `tag` attribute differs from `If-Match`; the typo is the server's); "Missing changeACL attribute(s) in ACL XML." (no entry with `changeACL="1"`); or "User not found." (unknown identity id). The checks run in this order: `If-Match` present, object exists (`404`), `If-Match` current (`412`), then the body. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Forbidden" (the caller may not change this ACL) or "Document is locked." |
| `404` | Not Found — "Document not found". |
| `412` | Precondition Failed — the ACL changed since the ETag in `If-Match` was read. |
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
curl -X PUT "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id};acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<acl tag="0RS3rszoFPWIfhVBPHSjL0czPXQ">
  <user id="{user_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>'
```

---

## POST /objects/{container_id}/{object_id}/tmpurl <a id="postv1objectstmpurl"></a>

**Create a temporary decryption URL**

For an object whose content is stored encrypted on the client side: creates a
decryption session and returns a temporary URL from which the decrypted content
can be downloaded without logging in.

Send a `<decrypt>` element with the AES-256 key and IV of the object's main stream
(stream `1`), each RSA-encrypted with the public key of a server key pair and
Base64-encoded, together with the index of that key pair (`1` or `2`). The key
pairs are configured on the server for specific integrations; no API call returns
their public keys, so this call is only usable by partners who were given one. Only
`base64` is accepted as `encoding`.

The elements are checked in this order: missing elements (`422`, in the order
`encryptedKey`, `encryptedIv`, `encoding`, `privateKeyIndex`; another root element
than `<decrypt>` gives `422` "Missing 'encryptedKey'"), then `encoding` and
`privateKeyIndex` (`400`), then the caller's read access to the object (`403`,
"Document access denied.").

The returned URL needs no login and is valid for 15 minutes after this call
(using it does not extend that). It has the form
`…/v1/documents/{container_id}/{object_id}/tmpurl/{session}/{object_name}`; see
`GET /objects/{container_id}/{object_id}/tmpurl/{session}/{filename}`. Delete the
session afterwards with
`GET /objects/{container_id}/{object_id}/tmpurl/{session}/{filename}/delete`.

### Request

`POST https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/tmpurl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object id, or `:name` to address the object by name. |

#### Body

`application/xml` (required), root element `<decrypt>`

```xml
<decrypt>
  <encryptedKey>{rsa_encrypted_base64_key}</encryptedKey>
  <encryptedIv>{rsa_encrypted_base64_iv}</encryptedIv>
  <encoding>base64</encoding>
  <privateKeyIndex>1</privateKeyIndex>
</decrypt>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Temporary URL of the decrypted object |
| `400` | Bad Request — "Only base64 encoding supported" or "Invalid privateKeyIndex". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document access denied." |
| `404` | Not Found — "Document not found" (unknown object id or name) or "Could not find document". |
| `415` | Unsupported Media Type — "Content-Type must be application/xml or text/xml". |
| `422` | Unprocessable Entity — "Missing 'encryptedKey'", "Missing 'encryptedIv'", "Missing 'encoding'" or "Missing 'privateKeyIndex'". |
| `500` | Internal Server Error — for example "Could not generate unique session". |

#### `200` · application/xml · `<decryptionSessionUrl>`

```xml
<decryptionSessionUrl>https://api.cloudbackend.com/v1/documents/{container_id}/{object_id}/tmpurl/{session}/{object_name}</decryptionSessionUrl>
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
curl -X POST "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/tmpurl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<decrypt>
  <encryptedKey>{rsa_encrypted_base64_key}</encryptedKey>
  <encryptedIv>{rsa_encrypted_base64_iv}</encryptedIv>
  <encoding>base64</encoding>
  <privateKeyIndex>1</privateKeyIndex>
</decrypt>'
```

---

## GET /objects/{container_id}/{object_id}/tmpurl/{session} <a id="getv1objectstmpurlsession"></a>

**Download decrypted object**

Streams the decrypted content of an encrypted object (its main stream), using a
decryption session created with
`POST /objects/{container_id}/{object_id}/tmpurl`.
No login is needed: the session id in the URL is the credential. The session must
belong to this container and object (otherwise `400`, "Session mismatch") and is
valid for 15 minutes after it was created; an expired or unknown session gives
`400` "Invalid session".

The content is decrypted on the fly and sent without `Content-Type`, `ETag` or
`Range` support.

The URL returned by the POST also carries the object name after the session id
(`/tmpurl/{session}/{filename}`); both forms return the same content.
No request body.

### Request

`GET https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/tmpurl/{session}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object id, or `:name` to address the object by name. |
| `session` | path | yes | string | Decryption session id from the URL returned by the POST. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The decrypted content |
| `400` | Bad Request — "Invalid session" (unknown or expired session) or "Session mismatch" (the session is for another object). |
| `404` | Not Found — "Document not found" (the object has no main stream). |
| `500` | Internal Server Error — for example "Could not open encrypted file", "Crypt error 1" or "Missing configuration for BX_PRIVATE_KEY_DIRECTORY". |

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/tmpurl/{session}"
```

---

## GET /objects/{container_id}/{object_id}/tmpurl/{session}/{filename} <a id="getv1objectstmpurlsessionfilename"></a>

**Download decrypted object with a file name in the URL**

Same as `GET /objects/{container_id}/{object_id}/tmpurl/{session}`; the file name
segment is ignored (it lets a browser pick a good file name). This is the form of
the URL returned by `POST /objects/{container_id}/{object_id}/tmpurl`. No login is
needed; the session is valid for 15 minutes after it was created. The decrypted
content is sent without `Content-Type`, `ETag` or `Range` support. No request body.

### Request

`GET https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/tmpurl/{session}/{filename}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object id, or `:name` to address the object by name. |
| `session` | path | yes | string | Decryption session id. |
| `filename` | path | yes | string | Any file name; ignored by the server. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The decrypted content |
| `400` | Bad Request — "Invalid session" (unknown or expired session) or "Session mismatch" (the session is for another object). |
| `404` | Not Found — "Document not found" (the object has no main stream). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/tmpurl/{session}/{filename}"
```

---

## GET /objects/{container_id}/{object_id}/tmpurl/{session}/{filename}/delete <a id="getv1objectstmpurldelete"></a>

**Delete a decryption session**

Deletes a decryption session created with
`POST /objects/{container_id}/{object_id}/tmpurl`, so that its temporary URL stops
working. Call it with the temporary URL plus `/delete`.

Unlike the download, this call requires login: the caller needs read access to the
object (otherwise `403`, "Document access denied."), and the session must belong to
this container and object. Returns `200` with an empty body. No request body.

### Request

`GET https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/tmpurl/{session}/{filename}/delete`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container holding the object. |
| `object_id` | path | yes | string | Object id, or `:name` to address the object by name. |
| `session` | path | yes | string | Decryption session id. |
| `filename` | path | yes | string | Any file name; ignored by the server. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Session deleted (empty body) |
| `400` | Bad Request — "Invalid session" (unknown or already deleted session) or "Session mismatch". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document access denied." |
| `404` | Not Found — "Document not found" (unknown object). |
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
curl -X GET "https://api.cloudbackend.com/v1/objects/{container_id}/{object_id}/tmpurl/{session}/{filename}/delete" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /objectmove <a id="putv1objectmove2"></a>

**Move an object**

Moves an object to another container, or renames it in place, in one call. The
request body is not translated from the container/object names, so its elements are
`srcFolder`, `srcDocument`, `dstFolder` and `dstDocument`. `<srcDocument>` takes either
an `id` attribute or the object's name as text; `<dstDocument>` is the object's name
after the move.

The object keeps its id, content, streams and custom keys. It **takes the destination
container's ACL** (its own ACL is replaced). The caller needs delete access to the
object and write access to the destination container. Objects cannot be moved between
tenants, nor between encrypted and non-encrypted containers. If the destination
already has an object with the new name, the call fails with `409`.

**Storage quota.** A move to a container on another drive is refused up front, with
`403`, when the object's size would take the destination drive over its storage
quota: "Destination drive does not have enough storage space for this: it needs
{size} and {free} is free." (`X-Error-Code: 7102`). When the object is sent as an
instant message to another identity, the recipient's drive is checked and the
message starts with "The recipient's drive". Moves within one drive are not checked
against the quota.

**Response format.** Always the data-model format (`db:` namespace). Nothing needs to be passed to get it; a `<datasrc>` element in the body is ignored.

### Request

`PUT https://api.cloudbackend.com/v1/objectmove`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<moveObject>`

```xml
<moveObject>
  <srcFolder id="8589935539" />
  <srcDocument>restxml3</srcDocument>
  <dstFolder id="8589935539" />
  <dstDocument>restmoved</dstDocument>
</moveObject>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Object moved |
| `400` | Bad Request — "Failed to get source folder id", "Failed to get id or name of source document.", "Failed to get destination folder id", "Failed to get destination document name" or "Illegal character found in document name" (`X-Error-Code: 7017`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document delete access denied.", "Folder write access denied.", "Source drive is read-locked.", "Cannot move document between encrypted and not encrypted folders" (`X-Error-Code: 7120`), "Destination drive is write-locked.", "Destination drive does not have enough storage space for this: it needs {size} and {free} is free." or "The recipient's drive does not have enough storage space for this: it needs {size} and {free} is free." (`X-Error-Code: 7102`). |
| `404` | Not Found — "Source folder not found.", "Source document not found.", "Destination folder not found." or "Document not found." |
| `409` | Conflict — the destination already has an object with that name (`X-Error-Code: 7031`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<moveObjectResponse>`

```xml
<moveObjectResponse>
  <db:object name="restmoved" id="4294995208" cid="8589935539" published="2026-11-27T13:39:22Z" updated="2026-11-27T13:39:22Z" mime="application/xml">
    <db:streams total="1595" first="1595" />
    <root>application</root>
    <name>atestapp</name>
    <icon>icon://rocket</icon>
    <desc>atestapp</desc>
    <version>1.0</version>
    <publisher>Acme Inc.</publisher>
  </db:object>
</moveObjectResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `409` · text/plain

```text
Document already exists.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/objectmove" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<moveObject>
  <srcFolder id="8589935539" />
  <srcDocument>restxml3</srcDocument>
  <dstFolder id="8589935539" />
  <dstDocument>restmoved</dstDocument>
</moveObject>'
```

---

## POST /upload/{container_id} <a id="postv1upload"></a>

**Upload a file**

Uploads a file to a container, creating a new object, and returns the object's Atom
entry. The request passes through the upload proxy in front of the API, which stores
the file and hands it to the server. The file can be sent in two ways:

- **Multipart:** `Content-Type: multipart/form-data` with one file part; the object's
  name and MIME type are taken from the part.
- **Raw, resumable:** the file's bytes as the body, with
  `Content-Disposition: attachment; name="Filedata"; filename="{name}"`,
  `Content-Type: {mime}`, `X-Content-Range: bytes {first}-{last}/{total}` and a
  `Session-ID` of your choice that stays the same for all chunks of one file. A large
  file can be sent in several chunks: each chunk except the last answers `201` with
  the range received so far (for example `0-399999/1192728`); the last chunk answers
  `200` with the Atom entry.

Optional headers: `Created-Date` and `Modified-Date` (for example
`2023-05-04 11:53:06`; stored as `dc:client_created` and `dc:client_modified`),
`Created-Timezone`, `Modified-Timezone`, `Client-MD5`, and for client-side encrypted
files `Is-Encrypted: 1` together with `Enc-Chunk` (the encryption chunk size).

If the container already has an object with that name, it is replaced by a **new
object with a new id**. The size must be within the drive's maximum file size.

Unlike `POST /objects/{container_id}`, which
takes the raw body with an `X-File-Name` header, this call goes through the upload
proxy (multipart or resumable chunks) and records the client's file dates.

To append to an existing stream rather than create, see
`POST /upload/{group_id}/{container_id}/{md5}`.

**Storage quota.** An upload is refused with `403` when the drive is write-locked
("Drive is write-locked.") or already over its storage quota ("Drive is full: {used}
is used of its {quota} storage quota."), as on
`POST /objects/{container_id}`.

**Response format.** Atom only. Element names are never translated here: the entry
says `dc:folder` and `dc:document`.

### Request

`POST https://api.cloudbackend.com/v1/upload/{container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer |  |
| `Content-Disposition` | header | no | string | Raw upload only: `attachment; name="Filedata"; filename="{name}"`. The filename becomes the object name. |
| `X-Content-Range` | header | no | string | Raw upload only: the bytes in this request, as `bytes {first}-{last}/{total}`. |
| `Session-ID` | header | no | string | Raw upload only. Identifies the upload; use the same value for every chunk of one file. |
| `Created-Date` | header | no | string | The file's creation date on the client, e.g. `2023-05-04 11:53:06`. Stored as `dc:client_created`. |
| `Modified-Date` | header | no | string | The file's modification date on the client. Stored as `dc:client_modified`. |
| `Created-Timezone` | header | no | string | Time zone of `Created-Date`. |
| `Modified-Timezone` | header | no | string | Time zone of `Modified-Date`. |
| `Client-MD5` | header | no | string | MD5 digest of the file as computed by the client. |
| `Is-Encrypted` | header | no | string · one of `1`, `true` | Marks the file as encrypted on the client. Requires `Enc-Chunk`. |
| `Enc-Chunk` | header | no | integer | Encryption chunk size; only together with `Is-Encrypted`. |

#### Body

`application/octet-stream` (required)

`multipart/form-data` (required)

### Responses

| Status | Meaning |
| --- | --- |
| `200` | File uploaded (or the last chunk received) |
| `201` | Chunk received (resumable upload, not the last chunk). The body is the range received so far. |
| `400` | Bad Request — "Missing boundary in Content-Type.", "File is encrypted, but chunk size is not present" or "File is not encrypted, but chunk size is present". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — for example "Folder access denied.", "Drive is write-locked." or "Drive is full: {used} is used of its {quota} storage quota." |
| `404` | Not Found |
| `411` | Length Required — the upload has no `Content-Length` header. |
| `413` | Request Entity Too Large — "Request Entity Too Large." (the file exceeds the drive's maximum file size). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>upload-file-1.jpg</atom:title>
  <atom:published>2026-12-07T12:11:24Z</atom:published>
  <atom:updated>2026-12-07T12:11:24Z</atom:updated>
  <atom:link rel="alternate" type="image/jpeg" href="https://api.cloudbackend.com/v1/documents/8589935539/4294970072/1" length="104766" stream_1_length="104766" />
  <atom:id>mid:100000ad8@xios.xcerion.com</atom:id>
  <dc:folder>8589935539</dc:folder>
  <dc:document>4294970072</dc:document>
  <dc:client_created>2023-05-04T11:53:06Z</dc:client_created>
  <dc:client_modified>2023-05-04T11:53:06Z</dc:client_modified>
</atom:entry>
```

#### `201` · text/plain

```text
0-399999/1192728
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `411` · text/plain

```text
Missing Content-Length header.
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
curl -X POST "https://api.cloudbackend.com/v1/upload/{container_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Disposition: {content-disposition}" \
  -H "X-Content-Range: {x-content-range}" \
  -H "Session-ID: {session-id}" \
  -H "Created-Date: {created-date}" \
  -H "Modified-Date: {modified-date}" \
  -H "Created-Timezone: {created-timezone}" \
  -H "Modified-Timezone: {modified-timezone}" \
  -H "Client-MD5: {client-md5}" \
  -H "Is-Encrypted: {is-encrypted}" \
  -H "Enc-Chunk: {enc-chunk}" \
  -H "Content-Type: application/octet-stream; charset=utf-8"
```

---

## GET /metadataextract <a id="getv1metadataextract"></a>

**Re-extract object metadata (currently not usable)**

**Currently not usable.** The server answers every request to this call with `400`
"Missing folder id.", whatever parameters are given. To re-run metadata extraction,
save the object's content again with `<extraction>true</extraction>` using
`PUT /objectsave`; to read the current
metadata use `GET /metadata`.

The call is meant to re-run metadata extraction on an object (for example the
dimensions and duration of media files) and **rewrite the object's metadata and
thumbnail**. It is therefore not a pure read: it needs write access to the object
(`403` "Document write access denied.") and a drive that is not write-locked. The
request must carry `Content-Type: text/xml` or `application/xml`. The response would be
an Atom entry whose element names are never translated (`dc:folder`, `dc:document`).

### Request

`GET https://api.cloudbackend.com/v1/metadataextract`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `containerid` | query | yes | integer | Container holding the object. |
| `filename` | query | yes | string | Name of the object to extract metadata from. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Not returned at present; see the description. The intended response shape is shown. |
| `400` | Bad Request — returned for every request at present. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Document write access denied." or "Drive is write-locked." |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<extractMetadataResponse>`

```xml
<extractMetadataResponse>
  <atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
    <atom:title>white.mp4</atom:title>
    <atom:published>{datetime}</atom:published>
    <atom:updated>{datetime}</atom:updated>
    <atom:link rel="alternate" type="video/mp4" href="https://api.cloudbackend.com/v1/documents/{container_id}/{object_id}/1" length="1537" stream_1_length="1537" />
    <atom:id>mid:1000005a7@xios.xcerion.com</atom:id>
    <dc:folder>{container_id}</dc:folder>
    <dc:document>{object_id}</dc:document>
    <dc:width>32</dc:width>
    <dc:height>32</dc:height>
    <dc:thumbnail>32769</dc:thumbnail>
  </atom:entry>
</extractMetadataResponse>
```

#### `400` · text/plain

```text
Missing folder id.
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
curl -X GET "https://api.cloudbackend.com/v1/metadataextract?containerid={containerid}&filename={filename}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /editurl <a id="getv1editurl"></a>

**Get an external editor URL for an object (not available)**

Not available: the server currently answers `400` "Missing folder id." to every
request, and the Zoho and Pixlr editor integrations this call relied on are not
configured. It is listed for completeness only.

It was meant to return editing URLs for an object in the Zoho office editors
(`getZohoEditUrlResponse`) and the Pixlr image editor (`getPixlrEditUrlResponse`),
each embedding a save key for the callbacks
`POST /zoho/{save_key}` and
`GET /pixlr/{save_key}`. Although this is a
`GET`, the request needs `Content-Type: text/xml` or `application/xml` (`415`
otherwise).

### Request

`GET https://api.cloudbackend.com/v1/editurl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `containerid` | query | no | integer | Container holding the object. |
| `objectid` | query | no | integer | Object to edit, or `0` for a new document. |
| `editor` | query | no | string · one of `writer`, `sheet`, `show` · default `writer` | Zoho editor to open the object in. Another value gives `400` "Wrong or no value for parameter editor provided". |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Not returned at present (see the description). Was meant to return a `getZohoEditUrlResponse` and a `getPixlrEditUrlResponse` element, each with a `<url>`. |
| `400` | Bad Request — "Missing folder id." (currently every request). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |
| `502` | Bad Gateway — "The communication with Zoho failed: Unexpected response code." |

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
curl -X GET "https://api.cloudbackend.com/v1/editurl" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /objectacl <a id="getv1objectacl"></a>

**Get object ACL (currently not usable)**

**Currently not usable.** The server answers every request to this call with `400`
"Missing folder id.", whatever parameters are given. Use
`GET /objects/{container_id}/{object_id};acl`
instead; it returns the same `<acl>` element, with its tag also in the `ETag` header.

### Request

`GET https://api.cloudbackend.com/v1/objectacl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `containerid` | query | yes | integer | Container holding the object. |
| `objectid` | query | yes | integer | Object whose ACL is returned. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Not returned at present; see the description. |
| `400` | Bad Request — returned for every request at present. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
Missing folder id.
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
curl -X GET "https://api.cloudbackend.com/v1/objectacl?containerid={containerid}&objectid={objectid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /objectacl <a id="putv1objectacl"></a>

**Set object ACL**

Replaces the access control list (ACL) of an object. The request body is not translated
from the public names: name the container with `<folder id="…"/>` and the object with
`<document id="…"/>` or `<document>{name}</document>`.

`<acl>` holds the complete new ACL (one `<user id>` or `<group id>` entry per identity
or group, with the flags `read`, `write`, `delete` and `changeACL`); entries left out
lose all rights. Its `tag` attribute is required and must be the current tag of the
ACL, read with
`GET /objects/{container_id}/{object_id};acl`.
If the ACL changed since then, the call fails with `412` ("ACL modified"). At least one
entry must have `changeACL="1"`.

Only identities with `changeACL` in the current ACL, or the owner of the drive, may
change it. The response carries the new tag.

`PUT /objects/{container_id}/{object_id};acl`
does the same with the tag in an `If-Match` header.

### Request

`PUT https://api.cloudbackend.com/v1/objectacl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<setObjectACL>`

```xml
<setObjectACL>
  <folder id="8589935539" />
  <document id="4294970036" />
  <acl tag="tMgqBoWhtRy9RmvWzrxDqMxYpoA">
    <user id="12884901977" read="1" write="1" delete="1" changeACL="1" />
    <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
  </acl>
</setObjectACL>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | ACL updated |
| `400` | Bad Request — "Missing folder id.", "Missing ACL tag attribute.", "Missing changeACL attribute(s) in ACL XML." or "User not found." (unknown identity id). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Forbidden" (no `changeACL` right and not the drive owner) or "Document is locked." |
| `404` | Not Found |
| `412` | Precondition Failed — the `tag` is not the ACL's current tag (`X-Error-Code: 7006`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<setObjectACLResponse>`

```xml
<setObjectACLResponse><acl tag='fAnIcewn83L7g55g6kK1TNY6No0'/></setObjectACLResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Document not found.
```

#### `412` · text/plain

```text
ACL modified
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/objectacl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<setObjectACL>
  <folder id="8589935539" />
  <document id="4294970036" />
  <acl tag="tMgqBoWhtRy9RmvWzrxDqMxYpoA">
    <user id="12884901977" read="1" write="1" delete="1" changeACL="1" />
    <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
  </acl>
</setObjectACL>'
```

---

## PUT /touchkey <a id="putv1touchkey"></a>

**Touch a key**

Updates the modification timestamp of a key in a keyring and sends a keyring
notification for it. This is the REST form of the SOAP action `touchKey`. See
`/keys/{user_id}` for the keyring itself.

| Element | Description |
|---|---|
| `<user id="…"/>` | Owner of the keyring. Required, and must be the caller. |
| `<key id="…"/>` | Key to touch, 1 to 65535. Required ("Missing key ID."). |

The request needs `Content-Type: text/xml` or `application/xml`. The response is the
bare text `OK`, without a wrapper element or `Content-Type` header. It answers `OK`
also when the key does not exist; nothing is changed then and no notification is
sent.

### Request

`PUT https://api.cloudbackend.com/v1/touchkey`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<touchKey>`

```xml
<touchKey>
  <key id="{key_id}" />
  <user id="{user_id}" />
</touchKey>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Key touched |
| `400` | Bad Request — "Missing user id.", "Bad user id." (id `0`), "Missing key ID." or "Invalid or incomplete XML in the request." (a key id above 65535). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Keyring access denied." (`X-Error-Code: 7001`): the user is not the caller. |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
OK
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
curl -X PUT "https://api.cloudbackend.com/v1/touchkey" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<touchKey>
  <key id="{key_id}" />
  <user id="{user_id}" />
</touchKey>'
```

---

## POST /zoho/{save_key} <a id="postv1zohosave"></a>

**Zoho editor save callback (legacy)**

Legacy: this callback belongs to the
`GET /editurl` flow, which is not available,
so no valid save key can currently be obtained.

Receives an edited document back from the Zoho editor and saves it into the
container the edit session was opened for. No CloudBackend login is required; the
save key authorizes the call. The key is an encrypted token holding the identity,
container and object of the session and is valid for 12 hours. The path accepts
exactly one segment — anything with an embedded `/` returns 404. It is called by the
Zoho editor, not by API clients.

The body is `multipart/form-data` with the fields `filename`, `format` and
`content` (the file data). If `filename` does not already end with `format`, the
server appends `.{format}`. The file is saved under that name in the session's
container, acting as the identity in the key, which needs write access to the
container. An existing object with the same name is replaced by a new object. On
success the response is the plain text `{name} saved.` with content type
`application/text`.

### Request

`POST https://api.cloudbackend.com/v1/zoho/{save_key}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `save_key` | path | yes | string | Edit-session key issued by `GET /editurl`. A single path segment. |

#### Body

`multipart/form-data` (required)

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Document saved |
| `400` | Bad Request — "Invalid savekey. This incident has been logged." (the key cannot be decrypted), or the `Content-Type` has no boundary. |
| `403` | Forbidden — "Forbidden". The identity in the save key has no write access to the container. |
| `404` | Not Found — "Invalid save key" (malformed or expired key), or the path contained more than one segment. |
| `405` | Method Not Allowed — any method other than `POST`. |
| `411` | Length Required — the upload has no `Content-Length` header. |
| `413` | Request Entity Too Large — "Request Entity Too Large." The file is 151 MiB or larger and not smaller than the drive's maximum file size. |
| `415` | Body is not `multipart/form-data` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/text

```text
report.doc saved.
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
curl -X POST "https://api.cloudbackend.com/v1/zoho/{save_key}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: multipart/form-data; charset=utf-8"
```

---

## GET /pixlr/{save_key} <a id="getv1pixlrsave"></a>

**Pixlr editor load and save callback (legacy)**

Legacy: this callback belongs to the
`GET /editurl` flow, which is not available,
so no valid save key can currently be obtained.

Callback used by the Pixlr image editor; it is called by Pixlr, not by API
clients, and needs no credentials — the `{save_key}` itself authorizes the
call. `GET /editurl` embedded this URL (as both `image=` and `target=`) in the
Pixlr edit URL with `method=GET`. The key is encrypted, identifies the identity,
container and object the edit session was opened for, and expires 12 hours
after it was issued. Only `GET` is implemented; `POST` answers `405`.

- **Load** (no query parameters): returns the object's default stream (the
  image to edit) with its content type and an `ETag`.
- **Save** (`image`, `type` and `title`): the server downloads the edited image
  from the `image` URL and saves it as `{title}.{type}` in the same container, as
  the identity that opened the edit session (which needs write access to the
  container). An existing object with that name is replaced by a new object.
  Returns `200` with an empty body.

If only some of `image`, `type` and `title` are present it returns `500`; if the
image cannot be fetched, `502`.

### Request

`GET https://api.cloudbackend.com/v1/pixlr/{save_key}`

Needs no session token: the description above says how this operation is authorized.

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `save_key` | path | yes | string | Edit-session key issued by `GET /editurl`. A single path segment. |
| `image` | query | no | string | Save step. URL on Pixlr's server where the edited image can be downloaded. |
| `type` | query | no | string | Save step. File extension of the edited image (for example `png`), appended to `title`. |
| `title` | query | no | string | Save step. Name for the saved object, without extension. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Load returns the image stream; save returns an empty body |
| `400` | The save key could not be decrypted |
| `403` | Forbidden — "Document read access denied." (load), or the identity that opened the edit session has no write access to the container (save). |
| `404` | Not Found — "Invalid save key" (malformed or expired key), "Document stream not found." (load), or the path contained more than one segment. |
| `500` | Incomplete save parameters |
| `502` | Bad Gateway — the edited image could not be fetched from the `image` URL. |

#### `400` · text/plain

```text
Invalid savekey. This incident has been logged.
```

#### `500` · text/plain

```text
Could not save document from Pixlr
```

#### `502` · text/plain

```text
The communication with Pixlr failed. This incident has been logged.
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/pixlr/{save_key}"
```

---

## POST /upload/{group_id}/{container_id}/{md5} <a id="postv1uploadappend"></a>

**Append a file to an object's main stream**

Appends an uploaded file to the end of an existing object's main stream (stream
1), rather than creating a new object.
`POST /upload/{container_id}` is the create
form.

Despite the parameter names in this path, the three segments are, in order: the
**container** holding the object, the **object**, and the current **MD5** of the
object's main stream. The segments may be separated by `/` or `;`. The object must
be given by its numeric id (the `:name` form is not accepted here). The response is
never translated: it says `dc:folder` and `dc:document`.

The MD5 works as an optimistic-concurrency check: the server compares it with
the digest of the main stream as stored now, and refuses the append with `400`
("Checksum mismatch. Expected …", followed by the current digest) when they
differ, for example because someone else changed the object in the meantime.

The file is sent as `multipart/form-data`. Like `/upload/{container_id}`, the
request passes through the upload proxy in front of the API, which stores the
file part and hands it to the server; resumable uploads with `X-Content-Range`
and `Session-ID` headers are supported by that proxy. A `Content-Length` header
is required and the size must be within the drive's maximum file size.

The caller needs write access to the container (otherwise `403`, "Folder access
denied."). The response is the object's updated Atom entry.

### Request

`POST https://api.cloudbackend.com/v1/upload/{group_id}/{container_id}/{md5}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Despite its name, the id of the container holding the object. |
| `container_id` | path | yes | integer | Despite its name, the id of the object whose main stream is appended to. |
| `md5` | path | yes | string · pattern `^[a-fA-F0-9]{32}$` | Current MD5 digest of the object's main stream, as 32 hexadecimal characters. The append is refused when it does not match. |

#### Body

`multipart/form-data` (required)

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Data appended; the body is the object's updated Atom entry. |
| `400` | Bad Request — "Checksum mismatch. Expected {md5}", or a missing boundary in `Content-Type`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied." |
| `404` | Not Found — "documentId not found" or "Existing document not found" (the object or its main stream does not exist). |
| `411` | Length Required — the upload has no `Content-Length` header. |
| `413` | Request Entity Too Large — "Request Entity Too Large." (the size exceeds the drive's maximum file size). |
| `415` | Unsupported Media Type — the body is not `multipart/form-data`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<entry>`

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>{file_name}</atom:title>
  <atom:published>{datetime}</atom:published>
  <atom:updated>{datetime}</atom:updated>
  <atom:link rel="alternate" type="{mime_type}" href="https://api.cloudbackend.com/v1/documents/{container_id}/{object_id}/1" length="{bytes}" stream_1_length="{bytes}" />
  <atom:id>mid:{message_id}@xios.xcerion.com</atom:id>
  <dc:folder>{container_id}</dc:folder>
  <dc:document>{object_id}</dc:document>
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
curl -X POST "https://api.cloudbackend.com/v1/upload/{group_id}/{container_id}/{md5}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: multipart/form-data; charset=utf-8"
```

---
