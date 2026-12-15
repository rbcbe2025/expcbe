# REST API — Container

34 operations. Every request needs `Authorization: WRAP access_token=<session_token>` except the ones that authenticate. Bodies are `application/xml` unless the card says otherwise.

## POST /container <a id="postv1container"></a>

**Create a child container**

Creates a new container under a parent container and returns its id. The caller needs
`write` access to the parent container.

The request body is not translated (see the introduction): name the parent with
`<folder id="…"/>` and give the new name in `<childFolder>`. With
`<container id="…"/>` the call fails with `400` "Missing folder id.". The name of the
root element is not checked. Names may not contain `/`, `\` or `:`.

Optional elements:

| Element | Meaning |
|---|---|
| `<type>`, `<listview>`, `<xlink>`, `<custom>`, `<content>` | Free strings stored on the container and returned as attributes by `GET /containers/{container_id}`. |
| `<encryption>` | `true` marks the container as encrypted; any other value removes the mark. |
| `<acl>` | The ACL of the new container, in the form `PUT /containeracl` takes. Without it the container gets its parent's ACL. |

The request needs `Content-Type: text/xml` or `application/xml`.
`POST /container/{container_id}`
is an alias.

### Request

`POST https://api.cloudbackend.com/v1/container`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<newContainer>`

```xml
<newContainer>
  <folder id="8589935539" />
  <childFolder>Photos</childFolder>
</newContainer>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Container created. `newContainerId` is the id of the new container. |
| `400` | Bad Request — "Missing folder id." or "Bad folder id." (no usable `<folder id>`), "Failed to get child folder name" (no `<childFolder>`), or "Illegal character found in folder name" (`X-Error-Code: 7017`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`): no `write` access to the parent, or the parent is locked. |
| `404` | Not Found — "Folder not found." (`X-Error-Code: 7020`): the parent container does not exist or is deleted. |
| `409` | Conflict — "Folder name already exists" (`X-Error-Code: 7030`): the parent already has a container with that name. |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<newContainerResponse>`

```xml
<newContainerResponse><newContainerId>8589936311</newContainerId></newContainerResponse>
```

#### `400` · text/plain

```text
Missing folder id.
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
curl -X POST "https://api.cloudbackend.com/v1/container" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<newContainer>
  <folder id="8589935539" />
  <childFolder>Photos</childFolder>
</newContainer>'
```

---

## PUT /container <a id="putv1container"></a>

**Modify or rename a child container**

Changes the name or the stored properties of a container. Name the parent with
`<folder id="…"/>` and the container to change with `<childFolder id="…"/>` (the
request body is not translated; `<container>`/`<childContainer>` give `400`).

Each of `<name>`, `<type>`, `<listview>`, `<xlink>`, `<custom>`, `<content>` and
`<encryption>` is optional; only the elements sent are changed. The new name may not
contain `/`, `\` or `:`.

The caller needs `write` access to the container. Locked containers and system
containers cannot be renamed. The request needs `Content-Type: text/xml` or
`application/xml`.

### Request

`PUT https://api.cloudbackend.com/v1/container`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<modifyContainer>`

*Rename a container*

```xml
<modifyContainer>
  <folder id="8589935539" />
  <childFolder id="8589936311" />
  <name>Holiday photos</name>
</modifyContainer>
```

*Change all properties*

```xml
<modifyContainer>
  <folder id="{parent_container_id}" />
  <childFolder id="{container_id}" />
  <name>{new_name}</name>
  <type>{new_type}</type>
  <listview>{new_listview}</listview>
  <xlink>{new_xlink}</xlink>
  <custom>{new_custom}</custom>
  <content>{new_content}</content>
  <encryption>true</encryption>
</modifyContainer>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Container modified |
| `400` | Bad Request — "Missing folder id.", "Missing child folder id.", "Bad child folder id." or "Illegal character found in folder name" (`X-Error-Code: 7017`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`): no `write` access to the container, the container is locked, or it is a system container. |
| `404` | Not Found — "Folder not found." (`X-Error-Code: 7020`): the parent or the child does not exist, or the child is not in that parent. |
| `409` | Conflict — "Folder name already exists" (`X-Error-Code: 7030`). |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<modifyContainerResponse>`

```xml
<modifyContainerResponse>OK</modifyContainerResponse>
```

#### `400` · text/plain

```text
Missing child folder id.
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
curl -X PUT "https://api.cloudbackend.com/v1/container" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<modifyContainer>
  <folder id="8589935539" />
  <childFolder id="8589936311" />
  <name>Holiday photos</name>
</modifyContainer>'
```

---

## GET /container <a id="getv1container"></a>

**List the objects in a container**

Returns the objects in a container (not its child containers) as an Atom feed inside
`<queryContainerResponse>`. At most the first 100 objects are returned; this call has
no paging parameters. For paging, sorting and search use
`POST /query` (`<offset>`, `<count>`) or
`GET /objects/{container_id}`. To list child containers use
`GET /containers/{container_id}`.

The caller needs `read` access to the container. Although this is a `GET`, the request
needs `Content-Type: text/xml` or `application/xml` (`415` otherwise).

The `href` of each entry points to `/v1/documents/…` (attribute values are not
renamed).

**Response format.** Atom only; this call has no data-model variant. For data-model results use `POST /query` with `<datasrc>dataModel</datasrc>`.

### Request

`GET https://api.cloudbackend.com/v1/container`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `containerid` | query | yes | integer | Container whose objects are listed. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The objects in the container, as an Atom feed. |
| `400` | Bad Request — `containerid` is not a number. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — no `read` access to the container (`X-Error-Code: 7001`). |
| `404` | Not Found — "Folder not found" (`X-Error-Code: 7020`): the container does not exist, or `containerid` is missing. |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<queryContainerResponse>`

```xml
<queryContainerResponse>
  <atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:os="http://a9.com/-/spec/opensearch/1.1/" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:ni="http://xcerion.com/noindex.xsd">
    <os:totalResults>9</os:totalResults>
    <os:startIndex>0</os:startIndex>
    <os:itemsPerPage>100</os:itemsPerPage>
    <atom:entry>
      <atom:title>file3_2.txt</atom:title>
      <atom:published>{datetime}</atom:published>
      <atom:updated>{datetime}</atom:updated>
      <atom:link rel="alternate" type="text/xml; charset=ISO-8859-1" href="https://127.0.0.1/v1/documents/{container_id}/{object_id}/1" length="4" stream_1_length="4"/>
      <atom:id>mid:1000005d7@xios.xcerion.com</atom:id>
      <dc:container>{container_id}</dc:container>
      <dc:object>{object_id}</dc:object>
    </atom:entry>
    <atom:entry>
      <atom:title>file1_2.txt</atom:title>
      <atom:published>{datetime}</atom:published>
      <atom:updated>{datetime}</atom:updated>
      <atom:link rel="alternate" type="text/xml; charset=ISO-8859-1" href="https://127.0.0.1/v1/documents/{container_id}/{object_id}/1" length="4" stream_1_length="4"/>
      <atom:id>mid:1000005d6@xios.xcerion.com</atom:id>
      <dc:container>{container_id}</dc:container>
      <dc:object>{object_id}</dc:object>
    </atom:entry>
    <atom:entry>
      <atom:title>file2_2.txt</atom:title>
      <atom:published>{datetime}</atom:published>
      <atom:updated>{datetime}</atom:updated>
      <atom:link rel="alternate" type="text/xml; charset=ISO-8859-1" href="https://127.0.0.1/v1/documents/{container_id}/{object_id}/1" length="4" stream_1_length="4"/>
      <atom:id>mid:1000005d5@xios.xcerion.com</atom:id>
      <dc:container>{container_id}</dc:container>
      <dc:object>{object_id}</dc:object>
    </atom:entry>
    <atom:entry>
      <atom:title>file2_3.txt</atom:title>
      <atom:published>{datetime}</atom:published>
      <atom:updated>{datetime}</atom:updated>
      <atom:link rel="alternate" type="text/xml; charset=ISO-8859-1" href="https://127.0.0.1/v1/documents/{container_id}/{object_id}/1" length="4" stream_1_length="4"/>
      <atom:id>mid:1000005d4@xios.xcerion.com</atom:id>
      <dc:container>{container_id}</dc:container>
      <dc:object>{object_id}</dc:object>
    </atom:entry>
    <atom:entry>
      <atom:title>file3_3.txt</atom:title>
      <atom:published>{datetime}</atom:published>
      <atom:updated>{datetime}</atom:updated>
      <atom:link rel="alternate" type="text/xml; charset=ISO-8859-1" href="https://127.0.0.1/v1/documents/{container_id}/{object_id}/1" length="4" stream_1_length="4"/>
      <atom:id>mid:1000005d3@xios.xcerion.com</atom:id>
      <dc:container>{container_id}</dc:container>
      <dc:object>{object_id}</dc:object>
    </atom:entry>
    <atom:entry>
      <atom:title>file1_3.txt</atom:title>
      <atom:published>{datetime}</atom:published>
      <atom:updated>{datetime}</atom:updated>
      <atom:link rel="alternate" type="text/xml; charset=ISO-8859-1" href="https://127.0.0.1/v1/documents/{container_id}/{object_id}/1" length="4" stream_1_length="4"/>
      <atom:id>mid:1000005d2@xios.xcerion.com</atom:id>
      <dc:container>{container_id}</dc:container>
      <dc:object>{object_id}</dc:object>
    </atom:entry>
    <atom:entry>
      <atom:title>file1_1.txt</atom:title>
      <atom:published>{datetime}</atom:published>
      <atom:updated>{datetime}</atom:updated>
      <atom:link rel="alternate" type="text/xml; charset=ISO-8859-1" href="https://127.0.0.1/v1/documents/{container_id}/{object_id}/1" length="4" stream_1_length="4"/>
      <atom:id>mid:1000005d1@xios.xcerion.com</atom:id>
      <dc:container>{container_id}</dc:container>
      <dc:object>{object_id}</dc:object>
    </atom:entry>
    <atom:entry>
      <atom:title>file2_1.txt</atom:title>
      <atom:published>{datetime}</atom:published>
      <atom:updated>{datetime}</atom:updated>
      <atom:link rel="alternate" type="text/xml; charset=ISO-8859-1" href="https://127.0.0.1/v1/documents/{container_id}/{object_id}/1" length="4" stream_1_length="4"/>
      <atom:id>mid:1000005d0@xios.xcerion.com</atom:id>
      <dc:container>{container_id}</dc:container>
      <dc:object>{object_id}</dc:object>
    </atom:entry>
    <atom:entry>
      <atom:title>file3_1.txt</atom:title>
      <atom:published>{datetime}</atom:published>
      <atom:updated>{datetime}</atom:updated>
      <atom:link rel="alternate" type="text/xml; charset=ISO-8859-1" href="https://127.0.0.1/v1/documents/{container_id}/{object_id}/1" length="4" stream_1_length="4"/>
      <atom:id>mid:1000005cf@xios.xcerion.com</atom:id>
      <dc:container>{container_id}</dc:container>
      <dc:object>{object_id}</dc:object>
    </atom:entry>
  </atom:feed>
</queryContainerResponse>
```

#### `400` · text/plain

```text
Invalid or incomplete XML in the request.
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Access denied.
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
curl -X GET "https://api.cloudbackend.com/v1/container?containerid={containerid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /container <a id="deletev1container"></a>

**Delete a child container**

Deletes a container from its parent. Name the parent with `<folder id="…"/>` and the
container with `<childFolder id="…"/>` (the request body is not translated).

The delete is soft: the container and all containers below it are marked deleted and
can be restored with
`POST /containers/{container_id}/{child_container_id}`.
The container is also removed from webshares, and if it is a tenant settings container
the related configuration is removed.

The caller needs `delete` access to the container. System containers, locked
containers and containers that hold a locked container cannot be deleted. The request
needs `Content-Type: text/xml` or `application/xml`.

### Request

`DELETE https://api.cloudbackend.com/v1/container`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<deleteContainer>`

```xml
<deleteContainer>
  <folder id="8589935539" />
  <childFolder id="8589936311" />
</deleteContainer>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Container deleted |
| `400` | Bad Request — "Missing folder id." or "Missing child folder id.". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`): no `delete` access, a system container, or the container (or one below it) is locked. |
| `404` | Not Found — "Folder not found." (`X-Error-Code: 7020`): the parent or child does not exist, or the child is already deleted. |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<deleteContainerResponse>`

```xml
<deleteContainerResponse>OK</deleteContainerResponse>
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
curl -X DELETE "https://api.cloudbackend.com/v1/container" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<deleteContainer>
  <folder id="8589935539" />
  <childFolder id="8589936311" />
</deleteContainer>'
```

---

## GET /containeracl <a id="getv1containeracl"></a>

**Get container ACL**

Returns the ACL of a container: one `<user id>` entry per identity and one
`<group id>` entry per group or role, each with its `read`, `write`, `delete` and
`changeACL` rights. The `tag` attribute identifies this version of the ACL; pass it
back when you change the ACL with `PUT /containeracl`.

A locked container (see `PUT /containeracl`) has an extra
`<user id="18446744073709551615" .../>` entry in its ACL. That entry is the lock
marker, not an identity.

Although this is a `GET`, the request needs `Content-Type: text/xml` or
`application/xml` (`415` otherwise).

### Request

`GET https://api.cloudbackend.com/v1/containeracl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `containerid` | query | yes | integer | Container whose ACL is returned. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Container ACL |
| `400` | Bad Request — `containerid` is missing or `0`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — "Folder not found" (`X-Error-Code: 7020`). |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<getContainerACLResponse>`

*An identity's home container*

```xml
<getContainerACLResponse><acl tag='tMgqBoWhtRy9RmvWzrxDqMxYpoA'><user id='12884901977' read='1' write='1' delete='1' changeACL='1'/></acl></getContainerACLResponse>
```

*A group's container (rights per group and role)*

```xml
<getContainerACLResponse><acl tag='Ihf6gHlBOOLf8TE0ULmKAEd7/Y0'><group id='17179869480' read='1' write='0' delete='0' changeACL='0'/><group id='17179869481' read='1' write='1' delete='1' changeACL='1'/><group id='17179869482' read='1' write='1' delete='1' changeACL='1'/></acl></getContainerACLResponse>
```

#### `400` · text/plain

```text
Bad folder id.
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
curl -X GET "https://api.cloudbackend.com/v1/containeracl?containerid={containerid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /containeracl <a id="putv1containeracl"></a>

**Set container ACL**

Sets the ACL permissions for a container. Name the container with
`<folder id="…"/>`: the request body is not translated, and `<container id="…"/>`
gives `400` "Missing folder id.". If a `<childFolder id="…"/>` is also given, it is
used instead of `<folder>` (kept for backward compatibility).

The `tag` attribute of `<acl>` must be the current tag of the container's ACL (`400`
"Missing ACL tag attribute." without it, `412` "ACL modified" when it is out of
date). The response carries the tag of the new ACL.

Every `<user id>` in the ACL must be an existing identity or a member id of a
group. Otherwise the call fails with `400` ("User not found.").

The caller needs the `changeACL` right in the container's current ACL, or must own
the drive the container is on. The request needs `Content-Type: text/xml` or
`application/xml`.

**Recursive.** Add `<recursive>true</recursive>` to the request to also give the
new ACL to every container and object below the container. The container itself
changes at once. The subtree is updated asynchronously, shortly after the
response. Items that are locked keep their own ACL.

```xml
<setContainerACL>
  <folder id="{container_id}" />
  <acl tag="{acl_tag}">
    <user id="{user_id}" read="1" write="1" delete="0" changeACL="1" />
  </acl>
  <recursive>true</recursive>
</setContainerACL>
```

**Lock.** To lock a container, add the lock entry
`<user id="18446744073709551615" read="0" write="0" delete="0" changeACL="1" />`
to the new ACL. Locking always applies to everything below the container, as if
`recursive` were given. In a locked container and everything below it:

- Nobody can write, delete or change the ACL, not even the owner or someone with a
  temporary share. Read access stays as the ACL grants it.
- The container cannot be renamed, moved or deleted. A container that holds a
  locked container cannot be deleted either. These attempts give `403`.
- Changing the ACL again gives `403` ("Folder is locked."). For an object ACL it
  gives `403` ("Document is locked.").

A lock cannot be undone through the API. Root (home) containers, system
containers, and containers that hold system containers cannot be locked (`403`,
"System folders can't be locked.").

### Request

`PUT https://api.cloudbackend.com/v1/containeracl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<setContainerACL>`

*Give an identity full access*

```xml
<setContainerACL>
  <folder id="8589936311" />
  <acl tag="tMgqBoWhtRy9RmvWzrxDqMxYpoA">
    <user id="12884901977" read="1" write="1" delete="1" changeACL="1" />
  </acl>
</setContainerACL>
```

*Restrict an identity's access*

```xml
<setContainerACL>
  <folder id="{container_id}" />
  <acl tag="{current_acl_tag}">
    <user id="{user_id}" read="1" write="1" delete="0" changeACL="1" />
  </acl>
</setContainerACL>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | ACL updated. The response carries the tag of the new ACL. |
| `400` | Bad Request — "Missing folder id." or "Bad folder id." (no usable `<folder id>`), "Missing ACL tag attribute." or "User not found." (an unknown `<user id>` in the ACL). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller has no `changeACL` right and does not own the drive, "Folder is locked." or "System folders can't be locked.". |
| `404` | Not Found — "Folder not found" (`X-Error-Code: 7020`). |
| `412` | Precondition Failed — "ACL modified" (`X-Error-Code: 7006`): the `tag` is not the current one. |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<setContainerACLResponse>`

```xml
<setContainerACLResponse><acl tag="8HYgaSKZrmxkxSOEToDbQI8SXbA" /></setContainerACLResponse>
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
Folder is locked.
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
curl -X PUT "https://api.cloudbackend.com/v1/containeracl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<setContainerACL>
  <folder id="8589936311" />
  <acl tag="tMgqBoWhtRy9RmvWzrxDqMxYpoA">
    <user id="12884901977" read="1" write="1" delete="1" changeACL="1" />
  </acl>
</setContainerACL>'
```

---

## POST /objects/{container_id} <a id="postv1objects"></a>

**Upload a file**

Uploads a file to a container and returns the new object as an Atom entry (or as a
data-model `<db:object>` with `?datasrc=datamodel`). The caller needs `write` access to
the container.

Two request forms:

- **Raw body.** `Content-Type: application/octet-stream`, the file bytes as the body,
  and the file name in the `X-File-Name` header (`400` "Missing X-File-Name" without
  it). `X-Content-Type` gives the MIME type stored for the file; without it the
  request's `Content-Type` is stored.
- **Multipart.** `Content-Type: multipart/form-data; boundary=…` with the file as a
  form part (`400` "Missing boundary in Content-Type." without a boundary).

Any other `Content-Type` gives `415`. `Content-Length` is required (`411` "Missing
Content-Length header."). A file larger than the drive's maximum file size gives
`413` "Request Entity Too Large.".

If the container already has an object with that name, the old object is deleted and
the upload is stored as a new object with a new id.

**Storage quota.** An upload is refused with `403` when the drive is write-locked
("Drive is write-locked.") or already over its storage quota ("Drive is full: {used}
is used of its {quota} storage quota."). The upload's own size is not checked against
the quota up front, so an upload into a drive that is under its quota is stored even
if it takes the drive over.

### Request

`POST https://api.cloudbackend.com/v1/objects/{container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `datasrc` | query | no | string · one of `datamodel` | `datamodel` returns the uploaded object as a data-model `<db:object>` (with `<db:streams>`, without custom keys) instead of an Atom entry. Lowercase only; any other value gives Atom. |
| `container_id` | path | yes | integer |  |
| `X-Content-Type` | header | no | string | The MIME type stored for the file (e.g. `image/jpeg`, `text/xml`). Defaults to the request's `Content-Type`. |
| `X-File-Name` | header | no | string | The name of the new object. Required for a raw (`application/octet-stream`) upload. |
| `Created-Date` | header | no | string | The file's creation time on the client, as an HTTP date (e.g. `Thu, 04 May 2023 11:53:06 GMT`). Stored as `dc:client_created`. An invalid date is ignored. |
| `Modified-Date` | header | no | string | The file's modification time on the client, as an HTTP date. Stored as `dc:client_modified`. An invalid date is ignored. |
| `Created-Timezone` | header | no | string | Time zone of `Created-Date`, when the date itself has none. |
| `Modified-Timezone` | header | no | string | Time zone of `Modified-Date`, when the date itself has none. |
| `Client-MD5` | header | no | string | MD5 checksum of the file, computed by the client. |
| `Is-Encrypted` | header | no | string | `true` or `1` marks the file as encrypted by the client; needs `Enc-Chunk` ("File is encrypted, but chunk size is not present"). Encrypted files can only be uploaded to encrypted containers and plain files only to plain ones (`400` "File or folder is encrypted"). |
| `Enc-Chunk` | header | no | string | Chunk size of a client-encrypted file. Implies `Is-Encrypted` when that header is missing; with `Is-Encrypted` set to another value it gives `400` "File is not encrypted, but chunk size is present". |

#### Body

`application/octet-stream` (required)

`multipart/form-data` (required)

### Responses

| Status | Meaning |
| --- | --- |
| `200` | File uploaded successfully |
| `400` | Bad Request — "Missing X-File-Name" (raw upload), "Missing boundary in Content-Type.", or an encryption header mismatch (see `Is-Encrypted`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied." (no `write` access to the container), "Drive is write-locked." or "Drive is full: {used} is used of its {quota} storage quota." |
| `404` | Not Found |
| `411` | Length Required — the upload has no `Content-Length` header. |
| `413` | Payload Too Large — "Request Entity Too Large." (larger than the drive's maximum file size). |
| `415` | Unsupported Media Type — the `Content-Type` is neither `application/octet-stream` nor `multipart/form-data`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml

*File upload response*

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>{filename}</atom:title>
  <atom:published>{datetime}</atom:published>
  <atom:updated>{datetime}</atom:updated>
  <atom:link rel="alternate" type="{mime_type}" href="http://api/v1/objects/{container_id}/{object_id}/1" length="{bytes}" stream_1_length="{bytes}" />
  <atom:id>mid:{message_id}@xios.xcerion.com</atom:id>
  <dc:container>{container_id}</dc:container>
  <dc:object>{object_id}</dc:object>
</atom:entry>
```

*Product object upload response*

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>account-product-file.cbc</atom:title>
  <atom:published></atom:published>
  <atom:updated></atom:updated>
  <atom:link rel="alternate" type="text/xml" href="" length="0" stream_1_length="0" />
  <atom:id></atom:id>
  <dc:container>{container_id}</dc:container>
  <dc:object></dc:object>
  <dc:savedCBEConfig xmlns:dc="http://xcerion.com/directory.xsd" saved="true">
    <product id="" productId="account-product-file" description="Product description" />
  </dc:savedCBEConfig>
</atom:entry>
```

*Plain text file upload response*

```xml
<atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd">
  <atom:title>file.txt</atom:title>
  <atom:published></atom:published>
  <atom:updated></atom:updated>
  <atom:link rel="alternate" type="text/xml" href="" length="0" stream_1_length="0" />
  <atom:id></atom:id>
  <dc:container>{container_id}</dc:container>
  <dc:object></dc:object>
</atom:entry>
```

#### `400` · text/plain

```text
Missing X-File-Name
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
curl -X POST "https://api.cloudbackend.com/v1/objects/{container_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "X-Content-Type: {x-content-type}" \
  -H "X-File-Name: {x-file-name}" \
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

## GET /containerxml <a id="getv1containerxml"></a>

**Get the container tree below a root container**

Returns the whole tree of containers below a **root** container (for example the
`<home>` container from login, or a group's root container) as nested
`<fs:container>` elements inside `<getContainerXMLResponse>`. Each element has the
container's `id` and `name`, and `system` for system containers. Objects are not
included.

For a container that is not a root, the result is just that container's empty
element (no children). To list the children of any container use
`GET /containers/{container_id}`.

The `fs` namespace is always `http://xcerion.com/folders.xsd`. The caller needs `read`
access to the container. Although this is a `GET`, the request needs
`Content-Type: text/xml` or `application/xml` (`415` otherwise).

### Request

`GET https://api.cloudbackend.com/v1/containerxml`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `containerid` | query | yes | integer | Root container whose tree is returned. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The container tree. |
| `400` | Bad Request — `containerid` is missing or `0`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied." (`X-Error-Code: 7001`): no `read` access to the container. |
| `404` | Not Found — "Folder not found" (`X-Error-Code: 7020`). |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<getContainerXMLResponse>`

*A group's root container (trimmed)*

```xml
<getContainerXMLResponse><fs:container id='8589935543' xmlns:xlink='http://www.w3.org/1999/xlink' xmlns:fs='http://xcerion.com/folders.xsd'>
<fs:container id='8589935544' name='Profiles' system='profiles'/>
<fs:container id='8589935562' name='Settings'>
<fs:container id='8589935563' name='Clients'/>
<fs:container id='8589935569' name='Products'/>
</fs:container>
</fs:container>
</getContainerXMLResponse>
```

*A container that is not a root*

```xml
<getContainerXMLResponse><fs:container id='8589935562' xmlns:xlink='http://www.w3.org/1999/xlink' xmlns:fs='http://xcerion.com/folders.xsd'/></getContainerXMLResponse>
```

#### `400` · text/plain

```text
Bad folder id.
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
curl -X GET "https://api.cloudbackend.com/v1/containerxml?containerid={containerid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /containerpath/{container_id}/{path} <a id="getv1containerpath"></a>

**Get container by path**

Resolves a path relative to a container and returns the containers along it as a
nested tree.

`{path}` is a relative path that may span several segments, so it is not a single
URL path segment — `/containerpath/8589935462/Objects/Music` resolves `Music`
inside `Objects` inside container `8589935462`. Leave it empty
(`/containerpath/8589935462/` or `/containerpath/8589935462`) to get the container's
immediate children.

Each container named along the path appears nested inside its parent, and the last
one also lists its own child containers. The `fs` namespace is always
`http://xcerion.com/folders.xsd`.

The caller needs `read` access to the start container and to each container along
the path (`403` "Folder access denied." otherwise). If a path segment does not exist
the answer is `404` "Folder not found.". Deleted containers are never included.

### Request

`GET https://api.cloudbackend.com/v1/containerpath/{container_id}/{path}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container the path is resolved from. |
| `path` | path | yes | string | Relative path below `container_id`, e.g. `Objects/Music`. May be empty. Slashes separate segments and are not escaped. |
| `tags` | query | no | string · one of `true`, `false` | "true" to include container tags in the result. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The containers along the resolved path, nested |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied." (`X-Error-Code: 7001`): no `read` access to a container on the path. |
| `404` | Not Found — "Folder not found." (`X-Error-Code: 7020`): a path segment does not exist. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<container>`

*Empty path — the container's immediate children*

```xml
<fs:container id="{container_id}" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:fs="http://xcerion.com/folders.xsd">
  <fs:container id="{child_id}" name="{child_name}" />
</fs:container>
```

*Path resolved one level down (/containerpath/8589935543/Settings, trimmed)*

```xml
<fs:container id='8589935543' xmlns:xlink='http://www.w3.org/1999/xlink' xmlns:fs='http://xcerion.com/folders.xsd'>
<fs:container id='8589935562' name='Settings'>
<fs:container id='8589935563' name='Clients'/>
<fs:container id='8589935569' name='Products'/>
<fs:container id='8589937004' name='Webhooks'/>
</fs:container>
</fs:container>
```

*tags=true*

```xml
<fs:container id="{container_id}" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:fs="http://xcerion.com/folders.xsd">
  <fs:container id="{child_id}" name="Playlists">
    <fs:tag type="encrypted" value="0" group="encrypted"/>
    <fs:tag type="music" value="5" group="library" propagated="true"/>
  </fs:container>
</fs:container>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Folder not found.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/containerpath/{container_id}/{path}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /containers/{container_id} <a id="getv1containers"></a>

**List child containers**

Lists the child containers of a container. The response is an `<fs:container>`
element for the requested container with one `<fs:container>` child per
sub-container (only direct children are listed). Objects are not included; use
`GET /objects/{container_id}` for those.

Each child carries `id` and `name`, and when set `system` (for example `home`,
`trashcan`, `shared`), `hidden="true"`, `link="true"`, `deleted`, `type`,
`listview`, `custom`, `content` and an `xlink:href`.

With `?tags=true` each child also lists its tags as `<fs:tag>` elements with the
attributes `type`, `value`, `group` and, for tags inherited from a parent,
`propagated="true"`.

With `?datasrc=datamodel` the elements use the `db:` prefix and namespace
`https://cloudbackend.com/db.xsd`, and each child also carries `created`.

The caller needs read access to the container (otherwise `403`, "Folder access
denied.").

### Request

`GET https://api.cloudbackend.com/v1/containers/{container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container whose child containers are listed. |
| `include_deleted` | query | no | string · one of `true`, `false` · default `false` | `true` also lists deleted child containers (they carry a `deleted` attribute). |
| `tags` | query | no | string · one of `true`, `false` · default `false` | `true` adds the `<fs:tag>` elements of each child container. |
| `datasrc` | query | no | string · one of `datamodel` | `datamodel` returns the data-model format (`db:` prefix, `created` attribute). Any other value gives the default `fs:` format. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Child containers |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied." (`X-Error-Code: 7001`). |
| `404` | Not Found — "Folder not found" (`X-Error-Code: 7020`): the container does not exist. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<container>`

*Default format with ?tags=true*

```xml
<fs:container id='{container_id}' xmlns:xlink='http://www.w3.org/1999/xlink' xmlns:fs='http://xcerion.com/folders.xsd'>
  <fs:container id='{child_container_id}' name='Playlists'>
    <fs:tag type='encrypted' value='0' group='encrypted'/>
    <fs:tag type='music' value='5' group='library' propagated='true'/>
  </fs:container>
  <fs:container id='{child_container_id}' name='{name}'/>
</fs:container>
```

*Data-model format (?datasrc=datamodel)*

```xml
<db:container id='{container_id}' xmlns:db='https://cloudbackend.com/db.xsd' xmlns:xlink='http://www.w3.org/1999/xlink'>
  <db:container id='{child_container_id}' name='{name}' created='2025-09-12T08:56:03Z'/>
</db:container>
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
curl -X GET "https://api.cloudbackend.com/v1/containers/{container_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /containers/{container_id}/{child_container_id} <a id="getv1containerschild"></a>

**Get a child container**

Returns the parent container element with only the requested child container
inside it (no grandchildren). Use it to check that a container is a child of
another and to read its attributes (`name`, `system`, `type` and so on, as in
`GET /containers/{container_id}`).

`datasrc`, `tags` and `include_deleted` are not supported here. The caller needs
`read` access to the parent container.

### Request

`GET https://api.cloudbackend.com/v1/containers/{container_id}/{child_container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Parent container. |
| `child_container_id` | path | yes | integer | Child container. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The parent container with the child container inside it. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied." (`X-Error-Code: 7001`). |
| `404` | Not Found — "Folder not found." (`X-Error-Code: 7020`): the child does not exist or is not a child of this parent. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<container>`

```xml
<fs:container id='8589935543' xmlns:xlink='http://www.w3.org/1999/xlink' xmlns:fs='http://xcerion.com/folders.xsd'><fs:container id='8589935562' name='Settings'/></fs:container>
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
curl -X GET "https://api.cloudbackend.com/v1/containers/{container_id}/{child_container_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /containers/{container_id}/{child_container_id} <a id="postv1containersrestore"></a>

**Restore a deleted container**

Restores a deleted child container (see
`DELETE /container`) under the name
given in `newName`. The body element may be `<restoreContainer>` or
`<restoreFolder>`.

The call answers `202 Accepted` with an empty body; the restore runs
asynchronously, and the container then appears in its parent under the new name. The
caller needs `write` access to the parent container. The request needs
`Content-Type: text/xml` or `application/xml`.

### Request

`POST https://api.cloudbackend.com/v1/containers/{container_id}/{child_container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Parent container. |
| `child_container_id` | path | yes | integer | Deleted container to restore. |

#### Body

`application/xml` (required), root element `<restoreContainer>`

```xml
<restoreContainer newName="Photos (restored)" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `202` | Accepted — the restore has started. Empty body. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied." (`X-Error-Code: 7001`): no `write` access to the parent. |
| `404` | Not Found — "Folder not found" (`X-Error-Code: 7020`): the child is not a deleted child of this parent. |
| `415` | Unsupported Media Type — the body is not XML. |
| `422` | Unprocessable Entity — "Missing 'newName' attribute". |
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

#### `422` · text/plain

```text
Missing 'newName' attribute
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/containers/{container_id}/{child_container_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<restoreContainer newName="Photos (restored)" />'
```

---

## GET /containers/{container_id}/{child_container_id};acl <a id="getv1containerschildacl"></a>

**Get container ACL**

Returns the access control list (ACL) of a child container, addressed through
its parent.

The ACL is an `<acl>` element with one `<user id>` entry per identity and one
`<group id>` entry per group or role, each with the flags `read`, `write`,
`delete` and `changeACL` (`1` or `0`). The `tag` attribute is the ACL's ETag.

The same tag is returned in the `ETag` response header. Send it in
`If-None-Match` to get `304 Not Modified` (no body) when the ACL is unchanged,
and in `If-Match` when changing the ACL with PUT.

The parent id in the URL is not checked: the ACL of `{child_container_id}` is
returned whatever `{container_id}` is.

### Request

`GET https://api.cloudbackend.com/v1/containers/{container_id}/{child_container_id};acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Parent container. |
| `child_container_id` | path | yes | integer | Child container whose ACL is returned. |
| `If-None-Match` | header | no | string | ETag from an earlier GET; if it still matches, the server answers `304 Not Modified`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The ACL |
| `304` | Not Modified — `If-None-Match` equals the current ETag. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — "Folder not found" (`X-Error-Code: 7020`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<acl>`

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

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/containers/{container_id}/{child_container_id};acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /containers/{container_id}/{child_container_id};acl <a id="putv1containerschildacl"></a>

**Modify container ACL**

Replaces the access control list (ACL) of a child container, addressed through
its parent.

Every `<user id>` must be an existing identity or a member id of a group.
Otherwise the call fails with `400` ("User not found."). To **lock** the child
container, include `<user id="18446744073709551615" read="0" write="0" delete="0" changeACL="1" />`.
The lock covers everything below the container and cannot be undone. See
`PUT /containeracl`. Changing the
ACL of a locked container gives `403` ("Folder is locked."). System containers
cannot be locked (`403`, "System folders can't be locked."). This URL has no
`recursive` option.

Send the complete new ACL as an `<acl>` document (same format as GET returns) and
the current ETag in the `If-Match` header. Entries left out lose all rights;
flags left out are `0`. At least one entry must have `changeACL="1"`. If the body
carries a `tag` attribute it must equal `If-Match`.

Only identities with `changeACL` in the current ACL, or the owner of the drive
the container is on, may change it (otherwise `403 Forbidden`). If the ACL
changed since the ETag was read, the call fails with `412 Precondition Failed`.
On success the response is `204 No Content` and the `ETag` header carries the tag
of the new ACL.

The parent id in the URL is not checked: the ACL of `{child_container_id}` is
changed whatever `{container_id}` is.

### Request

`PUT https://api.cloudbackend.com/v1/containers/{container_id}/{child_container_id};acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Parent container. |
| `child_container_id` | path | yes | integer | Child container whose ACL is replaced. |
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
| `400` | Bad Request — `If-Match` header missing ("Missing If-Match Header"), `tag` attribute differs from `If-Match`, no entry with `changeACL="1"`, or an unknown `<user id>` ("User not found."). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not change this ACL, the container is locked ("Folder is locked."), or a system container cannot be locked ("System folders can't be locked."). |
| `404` | Not Found — "Folder not found". |
| `412` | Precondition Failed — the ACL changed since the ETag in `If-Match` was read. Body "Precondition Failed". |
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
curl -X PUT "https://api.cloudbackend.com/v1/containers/{container_id}/{child_container_id};acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<acl tag="0RS3rszoFPWIfhVBPHSjL0czPXQ">
  <user id="{user_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>'
```

---

## GET /containers/{container_id}/:{name} <a id="getv1containerschildbyname"></a>

**Get child container by name**

Same as `GET /containers/{container_id}/{child_container_id}`, but the child
container is addressed by its name instead of its id: put a colon in front of the
name, for example `/containers/8589935462/:NewFolder`. Percent-encode characters
that are not allowed in a URL path (such as spaces).

Returns the parent container with the matching child container as XML. The caller
needs read access to the parent container (otherwise `403`, "Folder access
denied."). If the parent has no child container with that name, the answer is
`404` ("Folder not found."). No request body.

Note: the ACL of a child container cannot be addressed by name. Use the numeric
id with `/containers/{container_id}/{child_container_id};acl`, or
`/containers/{child_container_id};acl`.

### Request

`GET https://api.cloudbackend.com/v1/containers/{container_id}/:{name}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Parent container. |
| `name` | path | yes | string | Name of the child container (after the `:` prefix). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The parent container with the named child container |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied." |
| `404` | Not Found — "Folder not found." |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<container>`

```xml
<fs:container id='8589935543' xmlns:xlink='http://www.w3.org/1999/xlink' xmlns:fs='http://xcerion.com/folders.xsd'><fs:container id='8589935562' name='Settings'/></fs:container>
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
curl -X GET "https://api.cloudbackend.com/v1/containers/{container_id}/:{name}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /containers/{container_id}/:{name} <a id="postv1containerschildbyname"></a>

**Restore a deleted container (not supported by name)**

Restoring a deleted child container (`<restoreContainer newName="…"/>`) requires
the numeric id of the child container; use
`POST /containers/{container_id}/{child_container_id}`. On this by-name URL the
server first checks that the caller has write access to the parent container
(otherwise `403`) and then always answers `400 Bad Request` ("Child folder
reference must be by numeric id for POST.").

### Request

`POST https://api.cloudbackend.com/v1/containers/{container_id}/:{name}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Parent container. |
| `name` | path | yes | string | Name of the child container (after the `:` prefix). |

### Responses

| Status | Meaning |
| --- | --- |
| `400` | Bad Request — "Child folder reference must be by numeric id for POST." |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied." |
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
curl -X POST "https://api.cloudbackend.com/v1/containers/{container_id}/:{name}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /containers/{container_id};acl <a id="getv1containersacl"></a>

**Get container ACL**

Returns the access control list (ACL) of a container.

The ACL is an `<acl>` element with one `<user id>` entry per identity and one
`<group id>` entry per group or role, each with the flags `read`, `write`,
`delete` and `changeACL` (`1` or `0`). The `tag` attribute is the ACL's ETag.

The same tag is returned in the `ETag` response header. Send it in
`If-None-Match` to get `304 Not Modified` (no body) when the ACL is unchanged,
and in `If-Match` when changing the ACL with PUT.

### Request

`GET https://api.cloudbackend.com/v1/containers/{container_id};acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container whose ACL is returned. |
| `If-None-Match` | header | no | string | ETag from an earlier GET; if it still matches, the server answers `304 Not Modified`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The ACL |
| `304` | Not Modified — `If-None-Match` equals the current ETag. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — "Folder not found" (`X-Error-Code: 7020`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<acl>`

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

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/containers/{container_id};acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /containers/{container_id};acl <a id="putv1containersacl"></a>

**Modify container ACL**

Replaces the access control list (ACL) of a container.

Every `<user id>` must be an existing identity or a member id of a group.
Otherwise the call fails with `400` ("User not found."). To **lock** the
container, include `<user id="18446744073709551615" read="0" write="0" delete="0" changeACL="1" />`.
The lock covers everything below the container and cannot be undone. See
`PUT /containeracl` for what a lock
refuses. Changing the ACL of a locked container gives `403` ("Folder is locked.").
Root and system containers cannot be locked (`403`, "System folders can't be
locked."). This URL has no `recursive` option. To give an ACL to a whole subtree,
use `PUT /containeracl` with `<recursive>true</recursive>`.

Send the complete new ACL as an `<acl>` document (same format as GET returns) and
the current ETag in the `If-Match` header. Entries left out lose all rights;
flags left out are `0`. At least one entry must have `changeACL="1"`. If the body
carries a `tag` attribute it must equal `If-Match`.

Only identities with `changeACL` in the current ACL, or the owner of the drive
the container is on, may change it (otherwise `403 Forbidden`). If the ACL
changed since the ETag was read, the call fails with `412 Precondition Failed`.
On success the response is `204 No Content` and the `ETag` header carries the tag
of the new ACL.

### Request

`PUT https://api.cloudbackend.com/v1/containers/{container_id};acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container whose ACL is replaced. |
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
| `400` | Bad Request — `If-Match` header missing ("Missing If-Match Header"), `tag` attribute differs from `If-Match`, no entry with `changeACL="1"`, or an unknown `<user id>` ("User not found."). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not change this ACL, the container is locked ("Folder is locked."), or a system container cannot be locked ("System folders can't be locked."). |
| `404` | Not Found — "Folder not found". |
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
curl -X PUT "https://api.cloudbackend.com/v1/containers/{container_id};acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<acl tag="0RS3rszoFPWIfhVBPHSjL0czPXQ">
  <user id="{user_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>'
```

---

## POST /downloadzip/{user_id} <a id="postv1downloadzip"></a>

**Download multiple containers as zip**

Downloads one or more containers, with everything in them recursively, as a single
zip file. The caller needs read access to every listed container.

The body is a `<cloudDrive>` element with one or more `<container id="…"/>`
children. The zip is named after the first container id (`{container_id}.zip`)
and sent as an attachment (`Content-Disposition`). Zip streaming is done by the
front-end web server; if it is not available the call fails with `500 Zip not
supported!`.

`GET` on this path is not supported (`405`); use
`GET /downloadzip/{user_id}/containers/{container_id}` for a single container.

### Request

`POST https://api.cloudbackend.com/v1/downloadzip/{user_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity; used for the file name when no container yields content. |

#### Body

`application/xml` (required), root element `<cloudDrive>`

```xml
<cloudDrive>
  <container id="8589935569"/>
  <container id="8589935570"/>
</cloudDrive>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Zip archive of the containers |
| `400` | Bad Request — malformed XML, or `Missing items to zip` (no `<container>` given or nothing to zip) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — no read access to a container |
| `404` | Not Found — a container does not exist |
| `422` | Unprocessable Entity — `Missing 'id' attribute on <folder/>` |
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
curl -X POST "https://api.cloudbackend.com/v1/downloadzip/{user_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<cloudDrive>
  <container id="8589935569"/>
  <container id="8589935570"/>
</cloudDrive>'
```

---

## GET /downloadzip/{user_id}/containers/{container_id} <a id="getv1downloadzipcontainers"></a>

**Download container as zip**

Downloads a container and everything in it, recursively, as a zip file sent as an
attachment. The caller needs read access to the container.

The file name is `{container_id}.zip`, or the value of `dl` when given (used as
is, so include the `.zip` extension yourself).

### Request

`GET https://api.cloudbackend.com/v1/downloadzip/{user_id}/containers/{container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity. |
| `container_id` | path | yes | integer | The container to download. |
| `dl` | query | no | string | File name for the download (`Content-Disposition`), used as given. Defaults to `{container_id}.zip`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Zip archive of the container |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — no read access to the container |
| `404` | Not Found — container not found |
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
curl -X GET "https://api.cloudbackend.com/v1/downloadzip/{user_id}/containers/{container_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /downloadzip/{user_id}/containers/{container_id} <a id="postv1downloadzipcontainers"></a>

**Download multiple containers as zip**

Same handler as `POST /downloadzip/{user_id}`: `{container_id}` is ignored and the
containers listed in the `<cloudDrive>` body are zipped.

### Request

`POST https://api.cloudbackend.com/v1/downloadzip/{user_id}/containers/{container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | The logged-in identity. |
| `container_id` | path | yes | integer | Ignored by this method. |

#### Body

`application/xml` (required), root element `<cloudDrive>`

```xml
<cloudDrive>
  <container id="8589935569"/>
</cloudDrive>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Zip archive of the containers |
| `400` | Bad Request — `Missing items to zip` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — no read access to a container |
| `422` | Unprocessable Entity — `Missing 'id' attribute on <folder/>` |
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
curl -X POST "https://api.cloudbackend.com/v1/downloadzip/{user_id}/containers/{container_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<cloudDrive>
  <container id="8589935569"/>
</cloudDrive>'
```

---

## GET /downloadzip/{user_id}/favorites/{favorite_id}/containers/{container_id} <a id="getv1downloadzipfavoritescontainers"></a>

**Download a favorite webshare container as zip**

Downloads a container of a favorite (a followed webshare), and everything in it
recursively, as a zip file. The caller must be `{user_id}` (`403 Forbidden`).
`{container_id}` must be the shared container or a container below it. When the
webshare has a password, the password stored in the favorite must still be the
webshare's password.

The file name is the value of `dl` (query parameter or form field), used as given,
or else the favorite's name plus `.zip`.

### Request

`GET https://api.cloudbackend.com/v1/downloadzip/{user_id}/favorites/{favorite_id}/containers/{container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Owner of the favorite; must be the caller. |
| `favorite_id` | path | yes | integer | Id of the favorite (see `GET /users/{user_id}/favorites`). |
| `container_id` | path | yes | integer | Container inside the webshare to download. |
| `dl` | query | no | string | File name for the download, used as given (no `.zip` is added). Defaults to `{favorite name}.zip`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Zip archive |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden` (the caller is not `{user_id}`), `You need to provide a valid password to access this webshare` (the stored password no longer matches) or `Specified resource not part of this webshare` |
| `404` | Not Found — `WebShare favorite not found` |
| `429` | Too Many Requests — `Too many failed attempts, try again later` (see `Retry-After`) |
| `500` | Internal Server Error — e.g. `Zip not supported!` |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `429` · text/plain

```text
Too many failed attempts, try again later
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/downloadzip/{user_id}/favorites/{favorite_id}/containers/{container_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /links/{user_id}/{link_id} <a id="getv1links"></a>

**Download a linked object**

Downloads the content (default stream) of the object a user link points to. User
links are created with `POST /userlink`; this URL is the shareable part of such a
link and needs no session token or other CloudBackend credentials (anonymous).

The link only works while it has not expired and still has requests left
(`maxRequests` > 0); every successful download decrements the remaining number of
requests. Otherwise, or when the object has been deleted, `404` is returned.

If the link was created with a username and password, the request must carry
HTTP Digest credentials for them (`Authorization: Digest …`); missing or wrong
credentials give `401`. Repeated failed attempts are throttled.

The response body is the raw file content with the object's content type, and an
`ETag` header.

### Request

`GET https://api.cloudbackend.com/v1/links/{user_id}/{link_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity that created the link. |
| `link_id` | path | yes | integer | Id of the user link (the `id` attribute of `<userLink>` returned by `POST /userlink`). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The object's content |
| `401` | Unauthorized — the link is password-protected and Digest credentials are missing or wrong. |
| `404` | Not Found — no such link, link expired or used up, or the object was deleted. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `401` · text/plain

```text
You need to provide (correct) credentials to access this resource
```

#### `404` · text/plain

```text
User link not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/links/{user_id}/{link_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /path/{container_id} <a id="getv1path"></a>

**Get the path of a container**

Returns the path of a container from the root container of its drive, as one
`<fs:folder>` element (this URL has no `container` in it, so the internal name
`folder` is used). `path` is the full path of the requested container; `name` and
`id` are those of the first container on the path, the one directly below the root.
For a root container (for example the home container) the answer is `200` with an
empty body.

The caller needs `write` access to the container (`read` is not enough).

### Request

`GET https://api.cloudbackend.com/v1/path/{container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Container whose path is returned. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The container's path. Empty for a root container. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied" (`X-Error-Code: 7001`): no `write` access to the container. |
| `404` | Not Found — "Folder not found" (`X-Error-Code: 7020`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<folder>`

*GET /path/8589935563 (a container `Clients` inside `Settings`)*

```xml
<fs:folder xmlns:fs="http://xcerion.com/folders.xsd" name='Settings' id="8589935562" path='/Settings/Clients'/>
```

*GET /path/8589935562 (a container directly below the root)*

```xml
<fs:folder xmlns:fs="http://xcerion.com/folders.xsd" name='Settings' id="8589935562" path='/Settings'/>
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
curl -X GET "https://api.cloudbackend.com/v1/path/{container_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /search/{container_id} <a id="getv1search"></a>

**Search containers and objects**

Searches a container and everything below it and returns the matches as an Atom
feed. The call has two modes.

**Title search** (no `tag` parameter). `query` is matched against titles:

- A plain term, for example `?query=face`, matches containers and objects whose
  title starts with it (a `*` in the term is ignored).
- Space-separated `field:value` pairs search fields of the object entries, for
  example `?query=title:face type:image/jpeg`. `title:` sets the title term,
  `type:` filters by MIME type; any other field (for example `document:`) is
  matched against the entry field of that name.

Matching containers come first, as entries with `<atom:id>urn:x-i-o-s:folder:…`,
`<dc:folder>` (parent) and `<dc:childFolder>`. They are left out when a `type:`
filter is given that does not contain `folder`. Matching objects follow as their
regular Atom entries. There is no filter that returns containers only.

Containers are matched on their name only (case-insensitive, name starts with the
term); a container id in `query` is treated as text. They are searched across the
whole tree only when `container_id` is a root container, such as a drive's root
(the `<home>` id from login). From any other container the search returns objects
but no containers. To read a container whose id you already know, use
`GET /containers/{container_id}` or
`GET /path/{container_id}`.

**Tag search** (`tag` given). Lists objects by their indexed fields instead of by
title: `tag` holds one or more `field:value` pairs separated by `|`, for example
`?tag=type:image/*` or `?tag=artist:Abba|album:Gold`. A value matches entries
whose field starts with it. A bare word without `:` matches any entry that has
that field. The containers searched are paged with `folderoffset` and
`foldercount`, and the feed carries an extra `<os:folder>` element with
`<os:foldersUsed>` and the container paging.

This path has no `container` or `object` in its name, so the response keeps the
internal names (`dc:folder`, `dc:document`, `urn:x-i-o-s:folder:`).

The caller needs read access to the container (otherwise `403`, "Folder access
denied.").

### Request

`GET https://api.cloudbackend.com/v1/search/{container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Root container of the search. |
| `query` | query | no | string | Title search term, or space-separated `field:value` pairs (see above). Ignored when `tag` is given. |
| `tag` | query | no | string | Switches to tag search; `\|`-separated `field:value` pairs (see above). |
| `offset` | query | no | integer · default `0` | Index of the first entry to return (number of entries to skip). |
| `count` | query | no | integer · default `100` | Maximum number of results to return. |
| `order` | query | no | string · one of `title`, `size`, `created`, `updated` · default `title` | Sort field for objects. Unknown values sort by `title`. |
| `asc` | query | no | string · one of `true`, `false` · default `true` | `false` sorts descending; any other value sorts ascending. |
| `include_deleted` | query | no | string · one of `true`, `false` · default `false` | `true` also returns deleted containers and objects (containers then carry `<dc:deleted>`). |
| `folderoffset` | query | no | integer · default `0` | Tag search only. Index of the first container to search. |
| `foldercount` | query | no | integer · default `100` | Tag search only. Maximum number of containers to search. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Search results as an Atom feed |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied." |
| `404` | Not Found |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<feed>`

```xml
<atom:feed xmlns:atom='http://www.w3.org/2005/Atom' xmlns:os='http://a9.com/-/spec/opensearch/1.1/' xmlns:dc='http://xcerion.com/directory.xsd'>
  <os:totalResults>2</os:totalResults>
  <os:startIndex>0</os:startIndex>
  <os:itemsPerPage>100</os:itemsPerPage>
  <atom:entry>
    <atom:title>faces</atom:title>
    <atom:published>2016-02-19T09:55:30Z</atom:published>
    <atom:updated>2016-02-19T09:55:30Z</atom:updated>
    <atom:id>urn:x-i-o-s:folder:{child_container_id}</atom:id>
    <dc:folder>{container_id}</dc:folder>
    <dc:childFolder>{child_container_id}</dc:childFolder>
  </atom:entry>
  <atom:entry>
    <atom:title>a faces.jpg</atom:title>
    <atom:published>2016-02-08T10:16:32Z</atom:published>
    <atom:updated>2016-02-08T10:16:32Z</atom:updated>
    <atom:link rel="alternate" type="image/jpeg" href="https://api.cloudbackend.com/v1/documents/{container_id}/{object_id}/1" length="58537"/>
    <atom:id>mid:{message_id}@xios.xcerion.com</atom:id>
    <dc:folder>{container_id}</dc:folder>
    <dc:document>{object_id}</dc:document>
  </atom:entry>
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
curl -X GET "https://api.cloudbackend.com/v1/search/{container_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /tags/{container_id} <a id="getv1tags"></a>

**Group objects by tag values**

Groups the objects below a root container by the values of indexed fields (tags such
as `artist`, `album` or `year`). `tag` holds `|`-separated `field:value` terms, the
same syntax as the tag search of
`GET /search/{container_id}`; a value may end
in `*` (prefix) or be `*` (any value). Each `<atom:entry>` is one distinct
combination of the requested fields, its `<atom:title>` joins the values, and
`<ni:count>` is the number of objects that have it. When only one object is in a
group, all of that object's fields are returned.

Example: `/v1/tags/8589934672?tag=artist:D*|album:*|year:198*` groups the objects whose
artist starts with D by artist, album and year (1980s only).

The feed also carries an `<os:folder>` element with `<os:foldersUsed>` and the paging
of the containers searched. This URL has no `container` in it, so entries use the
internal names `dc:folder` and `dc:document`.

The caller needs `read` access to the container.

### Request

`GET https://api.cloudbackend.com/v1/tags/{container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Root container below which objects are grouped. |
| `tag` | query | no | string | `\|`-separated `field:value` terms, e.g. `artist:D*\|album:*`. A value may end in `*`, or be `*` for any value. |
| `offset` | query | no | integer · default `0` | Index of the first group returned. |
| `count` | query | no | integer · default `100` | Maximum number of groups returned. |
| `folderoffset` | query | no | integer · default `0` | Index of the first container searched. |
| `foldercount` | query | no | integer · default `100` | Maximum number of containers searched. |
| `order` | query | no | string · one of `title`, `size`, `created`, `updated` · default `title` | Sort order. Any other value sorts by title. |
| `asc` | query | no | string · one of `true`, `false` · default `true` | `false` sorts in descending order. |
| `include_deleted` | query | no | string · one of `true`, `false` · default `false` | `true` also includes deleted objects. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Successful response |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied." (`X-Error-Code: 7001`): no `read` access to the container. |
| `404` | Not Found — "Folder not found" (`X-Error-Code: 7020`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<feed>`

```xml
<atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:os="http://a9.com/-/spec/opensearch/1.1/" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:ni="http://xcerion.com/noindex.xsd">
<os:totalResults>4</os:totalResults>
<os:startIndex>0</os:startIndex>
<os:itemsPerPage>100</os:itemsPerPage>
<atom:entry>
<dc:folder>8589934679</dc:folder>
<dc:album>101 (Disc B)</dc:album>
<dc:artist>Depeche Mode</dc:artist>
<dc:year>1989</dc:year>
<dc:composer>Martin Gore</dc:composer>
<dc:genre>Other</dc:genre>
<dc:rate>0</dc:rate>
<atom:title>Depeche Mode - 101 (Disc B) - 1989</atom:title>
<atom:id>urn:x-i-o-s:dc:artist_dc:album_dc:year:Depeche Mode - 101 (Disc B) - 1989</atom:id>
<ni:count>2</ni:count>
</atom:entry>
<atom:entry>
<dc:folder>8589934679</dc:folder>
<dc:album>Alchemy: Dire Straits Live Dis</dc:album>
<dc:album>Alchemy: Dire Straits Live Disc 1</dc:album>
<dc:artist>Dire Straits</dc:artist>
<dc:year>1984</dc:year>
<dc:composer>Mark Knopfler</dc:composer>
<dc:genre>Rock</dc:genre>
<dc:rate>0</dc:rate>
<atom:title>Dire Straits - Alchemy: Dire Straits Live Dis - 1984</atom:title>
<atom:id>urn:x-i-o-s:dc:artist_dc:album_dc:year:Dire Straits - Alchemy: Dire Straits Live Dis - 1984</atom:id>
<ni:count>2</ni:count>
</atom:entry>
<atom:entry>
<dc:folder>8589934679</dc:folder>
<dc:album>A Broken Frame</dc:album>
<dc:artist>Depeche Mode</dc:artist>
<dc:year>1982</dc:year>
<dc:composer>Martin L. Gore</dc:composer>
<dc:genre>Techno</dc:genre>
<dc:rate>0</dc:rate>
<atom:title>Depeche Mode - A Broken Frame - 1982</atom:title>
<atom:id>urn:x-i-o-s:dc:artist_dc:album_dc:year:Depeche Mode - A Broken Frame - 1982</atom:id>
<ni:count>2</ni:count>
</atom:entry>
<atom:entry>
<atom:title>DEPECHE MODE - MUSIC FOR THE MASSES - 1987</atom:title>
<atom:published>2018-05-29T15:24:27Z</atom:published>
<atom:updated>2018-05-29T15:22:24Z</atom:updated>
<atom:id>urn:x-i-o-s:dc:artist_dc:album_dc:year:DEPECHE MODE - MUSIC FOR THE MASSES - 1987</atom:id>
<dc:folder>8589934679</dc:folder>
<dc:document>4294968501</dc:document>
<dc:client_modified>2018-05-29T15:22:24Z</dc:client_modified>
<dc:album>MUSIC FOR THE MASSES</dc:album>
<dc:artist>DEPECHE MODE</dc:artist>
<dc:artist>Depeche Mode</dc:artist>
<dc:name>To have and to hold</dc:name>
<dc:year>1987</dc:year>
<dc:composer>Martin Gore</dc:composer>
<dc:genre>Other</dc:genre>
<dc:track>8</dc:track>
<dc:rate>0</dc:rate>
<ni:count>1</ni:count>
</atom:entry>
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
curl -X GET "https://api.cloudbackend.com/v1/tags/{container_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /users/{user_id}/libraries/{library_id}/containers <a id="getv1userslibrariescontainers"></a>

**List library containers**

Lists the containers that have been added to a media library, as a `<containers>`
element with one `<container id='…'/>` per container. The containers are looked up
in the logged-in user's home drive; `{user_id}` is not used.

The same call is also reachable as `…/libraries/{library_id}/folders`.

### Request

`GET https://api.cloudbackend.com/v1/users/{user_id}/libraries/{library_id}/containers`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the user. Ignored; the logged-in user is used. |
| `library_id` | path | yes | integer | Id of the library (`<libraryId>`). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Containers in the library (an empty library gives `<containers></containers>`) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<containers>`

```xml
<containers><container id='8589935569'/>
<container id='8589935570'/>
</containers>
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
curl -X GET "https://api.cloudbackend.com/v1/users/{user_id}/libraries/{library_id}/containers" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/libraries/{library_id}/containers <a id="postv1userslibrariescontainers"></a>

**Add containers to library**

Adds one or more containers to a media library. The library must belong to
`{user_id}` (`403` otherwise) and every container must exist. The containers are
tagged with the library so their content is indexed for the library's media type.
Needs `Content-Type: application/xml` or `text/xml`.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/libraries/{library_id}/containers`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Identity that owns the library. |
| `library_id` | path | yes | integer | Id of the library (`<libraryId>`). |

#### Body

`application/xml` (required), root element `<addContainerToLibrary>`

```xml
<addContainerToLibrary>
  <container id="8589935569"/>
  <container id="8589935570"/>
</addContainerToLibrary>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Containers added |
| `400` | Bad Request — malformed XML |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `User is not owner of the library.`, or no right to tag the container |
| `404` | Not Found — `Can't find library.` or `Folder does not exist.` |
| `415` | Unsupported Media Type — the body is not sent as `application/xml` or `text/xml`. |
| `422` | Unprocessable Entity — `<folder/> resources missing` (no `<container>` child) or `Missing 'id' attribute on <folder/> resource` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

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
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/libraries/{library_id}/containers" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<addContainerToLibrary>
  <container id="8589935569"/>
  <container id="8589935570"/>
</addContainerToLibrary>'
```

---

## DELETE /users/{user_id}/libraries/{library_id}/containers/{container_id} <a id="deletev1userslibrariescontainers"></a>

**Remove container from library**

Removes the container from the media library (removes the library tag from it). The
library must belong to the logged-in user. No request body.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/libraries/{library_id}/containers/{container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the user. Ignored; the logged-in user is used. |
| `library_id` | path | yes | integer | Id of the library (`<libraryId>`). |
| `container_id` | path | yes | integer | Id of the container to remove from the library. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Container removed from the library |
| `400` | Bad Request — the container id is `0` or missing. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the library belongs to someone else. |
| `404` | Not Found — unknown library. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `400` · text/plain

```text
DELETE method not implemented fully!
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
User is not owner of the library.
```

#### `404` · text/plain

```text
Can't find library.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/libraries/{library_id}/containers/{container_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /movecontainer <a id="putv1movecontainer"></a>

**Move a container**

Moves a container from one parent to another, optionally renaming it. The request
body is not translated, so it uses `folder` names:

| Element | Meaning |
|---|---|
| `<srcFolder id="…"/>` | Current parent container. Required. |
| `<srcChildFolder id="…"/>` | Container to move. Required. |
| `<dstFolder id="…"/>` | New parent container. Required. |
| `<name>` | New name. Optional; missing or empty keeps the current name. |

The caller needs `write` access to the destination and `delete` access to the
container that is moved. System containers and locked containers cannot be moved.
`/movefolder` is an alias. The request needs `Content-Type: text/xml` or
`application/xml`.

**Storage quota.** A move to a container on another drive is refused up front, with
`403` and nothing moved, when the container's whole tree would take the destination
drive over its storage quota: "Destination drive does not have enough storage space
for this: it needs {size} and {free} is free." (`X-Error-Code: 7102`). A write-locked
destination drive gives "Destination drive is write-locked.". Moves within one drive
are not checked against the quota.

### Request

`PUT https://api.cloudbackend.com/v1/movecontainer`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<moveContainer>`

```xml
<moveFolder>
  <srcFolder id="{source_parent_container_id}" />
  <srcChildFolder id="{container_id}" />
  <dstFolder id="{destination_parent_container_id}" />
  <name>{new_name}</name>
</moveFolder>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Container moved |
| `400` | Bad Request — "Failed to get source folder id", "Failed to get source child folder id", "Failed to get destination folder id" (an element is missing, for example because `container` names were used), or "You can't move a folder into itself" (`srcChildFolder` equals `dstFolder`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`: no `write` access to the destination, no `delete` access to the container, a system container, or locked), "Source drive is read-locked.", "Destination drive is write-locked.", "Destination drive is full: {used} is used of its {quota} storage quota." (an empty container moved to a drive that is over its quota) or "Destination drive does not have enough storage space for this: it needs {size} and {free} is free." |
| `404` | Not Found — "Folder not found." (`X-Error-Code: 7020`). |
| `409` | Conflict — "Folder name already exists" (`X-Error-Code: 7030`): the destination already has a container with that name. |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<moveContainerResponse>`

```xml
<moveContainerResponse>OK</moveContainerResponse>
```

#### `400` · text/plain

```text
Failed to get source folder id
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
curl -X PUT "https://api.cloudbackend.com/v1/movecontainer" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<moveFolder>
  <srcFolder id="{source_parent_container_id}" />
  <srcChildFolder id="{container_id}" />
  <dstFolder id="{destination_parent_container_id}" />
  <name>{new_name}</name>
</moveFolder>'
```

---

## POST /container/{container_id} <a id="postv1containerchild"></a>

**Create child container (alias)**

Alias of `POST /container`: same body,
responses and errors. `{container_id}` in the path is ignored; the parent is the
`<folder id="…"/>` in the body. Use `POST /container` instead.

### Request

`POST https://api.cloudbackend.com/v1/container/{container_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `container_id` | path | yes | integer | Ignored. |

#### Body

`application/xml` (required), root element `<newContainer>`

```xml
<newContainer>
  <folder id="{parent_container_id}" />
  <childFolder>{container_name}</childFolder>
</newContainer>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Child container created |
| `400` | Bad Request — see `POST /container`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — see `POST /container`. |
| `404` | Not Found — see `POST /container`. |
| `409` | Conflict — see `POST /container`. |
| `415` | Unsupported Media Type — see `POST /container`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<newContainerResponse>`

```xml
<newContainerResponse><newContainerId>8589936311</newContainerId></newContainerResponse>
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
curl -X POST "https://api.cloudbackend.com/v1/container/{container_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<newContainer>
  <folder id="{parent_container_id}" />
  <childFolder>{container_name}</childFolder>
</newContainer>'
```

---

## POST /query <a id="postv1query"></a>

**Query objects in containers**

Searches the objects in one or more containers and returns the matching objects as an
Atom feed, or in the data-model format when the body has
`<datasrc>dataModel</datasrc>`. This is the main call for searching, filtering,
sorting, paging and grouping objects. Child containers are not returned; use
`GET /search/{container_id}` to find containers
by name.

`/querycontainer` and `/queryfolder` are aliases (all three use the same handler;
`/queryfolder` also answers with `container` names). The request needs
`Content-Type: text/xml` or `application/xml`. The caller needs `read` access to every
container listed.

#### Request elements

The root element's name is not checked (`<queryContainer>` by convention). This body
is translated, so `<folder id>` works as well as `<container id>`.

| Element | Default | Description |
|---|---|---|
| `<container id="…"/>` | — | Container to search. Required; repeat it to search several containers in one call. Only the objects directly in the container are searched, not those in its child containers. |
| `<query>` | all objects | Search expression; see the grammar below. Omit it (or use `*`) to list all objects. |
| `<offset>` | `0` | Index of the first result returned (paging). |
| `<count>` | `100` | Maximum number of results returned, at most `1000`. |
| `<order>` | `relevance` | Sort field: `relevance`, `title`, `updated`, `published` (creation time), `length` (size in bytes), or the name of any indexed field (for example `width` or a custom key such as `s1`). `size` and `created` are not built-in names here; they are read as field names. |
| `<ascending>` | `true` | `false` sorts in descending order. |
| `<numeric>` | `false` | `true` compares field values as numbers when sorting and grouping by a field (`1, 5, 40, 100` instead of `1, 100, 40, 5`). |
| `<locale>` | — | Locale used to sort text, for example `sv_SE`. |
| `<filter>` | — | Regular expression on element names: each entry then holds only the elements whose qualified name matches, for example `atom:title\|dc:width`. |
| `<include_deleted>` | `false` | `true` also returns deleted objects. |
| `<datasrc>` | Atom | `dataModel` (case-sensitive) returns a `<db:result>` with `<db:paging>` and one `<db:object>` per match, and `<db:bucket>` instead of `<dc:bucket>` for `groupby`. |

Paging: `os:totalResults` (Atom) or the `total` attribute of `<db:paging>` (data
model) is the number of matches; `os:startIndex`/`start` echoes `<offset>` and
`os:itemsPerPage`/`size` echoes `<count>` (the page size requested, not the number
of entries returned). At most 30000 matches are considered per query.

#### Query expression grammar

A query is a list of terms separated by spaces. Matching is case-insensitive. Field names may contain `-` (for example `camera-make:casio`).

| Form | Meaning | Example |
|---|---|---|
| `word` | Optional term: objects matching any optional term are returned, ranked by how many they match. A bare word matches a whole word of the object name (title); use `field:value` to search other fields. | `holiday beach` |
| `+term` | Required: every result must match. | `+holiday beach` |
| `-term` | Excluded: no result may match. A query with only excluded terms returns all other objects. | `-draft` |
| `word*` | Prefix. | `upload*` matches `upload-file-1.jpg` |
| `*` | Any object. | `*` |
| `"a b"` or `'a b'` | Phrase: the words in this order. Quote a full file name to match it: `'file4.txt'`. | `"new york"` |
| `field:value` | The field contains the value (whole word; a value may end in `*`, and `field:*` means the field has any value). `title` is the object name; any other name is an indexed field or custom key. | `title:upload*`, `color:red`, `city:"new york"`, `width:*` |
| `field!:value` | The field does not contain the value. | `color!:red` |
| `field=value`, `field!=value` | Equal or not equal. Numbers compare as numbers, decimals included. | `total=38.80`, `width!=1280` |
| `field<value`, `field<=value`, `field>value`, `field>=value` | Numeric comparison. | `qty>=15`, `+s1>1 +s1<3` |
| `field1\|field2:value` | The value in any of the listed fields (any operator). | `title\|total:38.80` |
| `( … )` | Group of terms, with its own `+`/`-` prefixes. | `+(color:red color:blue) +state:open` |

The `+`, `-` and bare forms combine with comparisons and groups the same way they
combine with words, so `+a b -s1<100` means "must match `a`, must not have `s1` below
100, prefer objects also matching `b`". A field that an object doesn't have never
matches, so `width!=1280` does not return objects without a `width`. An unknown field
or value gives no results, not an error. `*` wildcards work only with `:`
(`width>12*` is a syntax error). Inside an XML body write `<` as `&lt;` (and `>` as
`&gt;`, `&` as `&amp;`).

#### Pipeline operators

Append `| operator` to the query to post-process the result set. Operators can be
chained.

| Operator | Effect |
|---|---|
| `sortby <field>` | Sorts by the field (same names as `<order>`), overriding `<order>`. `<ascending>` and `<numeric>` apply. |
| `groupby <field>` | Groups the results into `<dc:bucket groupByField="…" groupByValue="…" count="…">` elements (`<db:bucket>` with `dataModel`), one per distinct value, ordered by value. Objects without the field form a bucket with an empty `groupByValue`. |
| `count` | Returns only the totals, with no entries. After `groupby` it returns one empty bucket per value, each with its `count`. |

Example: `* | groupby width | count` returns the number of objects per width.

#### Errors

A syntax error in `<query>` gives `404` with `X-Error-Code: 4003` and a message that
gives the position (1-based) of the problem, for example
`query:4 error: expected ')' to close group`. Messages include "unclosed quote",
"expected term after modifier", "empty groups are not allowed", "wildcards are only
supported with ':' comparisons" and "invalid numeric comparison value".

### Request

`POST https://api.cloudbackend.com/v1/query`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<queryContainer>`

*List a container's objects, 20 per page, newest first*

```xml
<queryContainer>
  <container id="8589935539" />
  <order>updated</order>
  <ascending>false</ascending>
  <offset>0</offset>
  <count>20</count>
</queryContainer>
```

*Search several containers, sorted by title*

```xml
<queryContainer>
  <container id="{container_id_1}" />
  <container id="{container_id_2}" />
  <query>holiday*</query>
  <order>title</order>
</queryContainer>
```

*Find an object by its file name*

```xml
<queryContainer>
  <container id="8589935539" />
  <query>'file4.txt'</query>
</queryContainer>
```

*Custom keys, comparisons and groups*

```xml
<queryContainer>
  <container id="{container_id}" />
  <query>+(color:red color:blue) +state:open +qty&gt;=15</query>
</queryContainer>
```

*Require one term, exclude another*

```xml
<queryContainer>
  <container id="{container_id}" />
  <query>+a -b c</query>
</queryContainer>
```

*Bound an indexed numeric field on both sides*

```xml
<queryContainer>
  <container id="{container_id}" />
  <query>+s1&gt;1 +s1&lt;3</query>
</queryContainer>
```

*Sort by a custom key, numerically, largest first*

```xml
<queryContainer>
  <container id="{container_id}" />
  <query>state:open | sortby qty</query>
  <numeric>true</numeric>
  <ascending>false</ascending>
</queryContainer>
```

*Return only some elements of each entry*

```xml
<queryContainer>
  <container id="8589935539" />
  <query>width:*</query>
  <filter>atom:title|dc:width</filter>
</queryContainer>
```

*Return the match count without the entries*

```xml
<queryContainer>
  <container id="{container_id}" />
  <query>a | count</query>
</queryContainer>
```

*Group by an indexed field and count each bucket*

```xml
<queryContainer>
  <container id="{container_id}" />
  <query>a b | groupby s1 | count</query>
  <numeric>true</numeric>
</queryContainer>
```

*Return the results in the data-model format*

```xml
<queryContainer>
  <container id="8589935539" />
  <order>title</order>
  <count>1</count>
  <datasrc>dataModel</datasrc>
</queryContainer>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Query results as an Atom feed, or as a data-model `<db:result>` with `<datasrc>dataModel</datasrc>`. The shape of the body depends on the pipeline operators used in `<query>`. The `href` of Atom entries points to `/v1/documents/…` (attribute values are not renamed). |
| `400` | Bad Request — "Missing parent id(s)." (no `<container id>`), "'count' must be less than 1000." (`<count>` above 1000), or a body that is not well-formed XML ("Malformed XML at line 1, column 1: …"). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`): no `read` access to one of the containers. |
| `404` | Not Found — "Folder not found" (`X-Error-Code: 7020`) when a container does not exist, or a syntax error in `<query>` (`X-Error-Code: 4003`). |
| `415` | Unsupported Media Type — the request has no `Content-Type: text/xml` or `application/xml`. Body: "Content-Type must be text/xml or appliction/xml". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<queryContainerResponse>`

*Default — one atom:entry per match*

```xml
<queryContainerResponse><atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:os="http://a9.com/-/spec/opensearch/1.1/" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:ni="http://xcerion.com/noindex.xsd"><os:totalResults>1</os:totalResults><os:startIndex>0</os:startIndex><os:itemsPerPage>100</os:itemsPerPage><atom:entry><atom:title>file4.txt</atom:title><atom:published>2026-12-07T12:11:16Z</atom:published><atom:updated>2026-12-07T12:11:16Z</atom:updated><atom:link rel="alternate" type="text/plain" href="https://api.cloudbackend.com/v1/documents/8589935539/4294970036/1" length="6" stream_1_length="6"/><atom:id>mid:100000ab4@xios.xcerion.com</atom:id><dc:container>8589935539</dc:container><dc:object>4294970036</dc:object></atom:entry></atom:feed></queryContainerResponse>
```

*With <filter>atom:title|dc:width</filter>, offset 1, count 2*

```xml
<queryContainerResponse><atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:os="http://a9.com/-/spec/opensearch/1.1/" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:ni="http://xcerion.com/noindex.xsd"><os:totalResults>4</os:totalResults><os:startIndex>1</os:startIndex><os:itemsPerPage>2</os:itemsPerPage><atom:entry><atom:title>upload-file-1.jpg</atom:title><dc:width>1280</dc:width></atom:entry><atom:entry><atom:title>upload-file-2.jpg</atom:title><dc:width>5000</dc:width></atom:entry></atom:feed></queryContainerResponse>
```

*`| count` — totals only, no entries*

```xml
<queryContainerResponse>
  <atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
    <os:totalResults>{total}</os:totalResults>
    <os:startIndex>0</os:startIndex>
    <os:itemsPerPage>100</os:itemsPerPage>
  </atom:feed>
</queryContainerResponse>
```

*`| groupby s1` — entries nested in buckets*

```xml
<queryContainerResponse>
  <atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
    <os:totalResults>{total}</os:totalResults>
    <os:startIndex>0</os:startIndex>
    <os:itemsPerPage>100</os:itemsPerPage>
    <dc:bucket groupByField="s1" groupByValue="1" count="1">
      <atom:entry>
        <atom:title>{object_name}</atom:title>
        <dc:container>{container_id}</dc:container>
        <dc:object>{object_id}</dc:object>
        <dc:s1>1</dc:s1>
      </atom:entry>
    </dc:bucket>
  </atom:feed>
</queryContainerResponse>
```

*`| groupby width | count` — empty buckets carrying counts*

```xml
<queryContainerResponse><atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:os="http://a9.com/-/spec/opensearch/1.1/" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:ni="http://xcerion.com/noindex.xsd"><os:totalResults>3</os:totalResults><os:startIndex>0</os:startIndex><os:itemsPerPage>100</os:itemsPerPage><dc:bucket groupByField="width" groupByValue="" count="1"/><dc:bucket groupByField="width" groupByValue="1280" count="1"/><dc:bucket groupByField="width" groupByValue="5000" count="2"/></atom:feed></queryContainerResponse>
```

*`<datasrc>dataModel</datasrc>`, count 1 — data-model result*

```xml
<queryContainerResponse><db:result xmlns:db="https://cloudbackend.com/db.xsd" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:atom="http://www.w3.org/2005/Atom" xlink:actuate="onRequest" xlink:href="home://"><db:paging start="0" size="1" total="4"/><db:object name="file4.txt" id="4294970036" cid="8589935539" published="2026-12-07T12:11:16Z" updated="2026-12-07T12:11:16Z" mime="text/plain"><db:streams total="6" first="6"/></db:object></db:result></queryContainerResponse>
```

#### `400` · text/plain

```text
Missing parent id(s).
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
query:4 error: expected ')' to close group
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
curl -X POST "https://api.cloudbackend.com/v1/query" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<queryContainer>
  <container id="8589935539" />
  <order>updated</order>
  <ascending>false</ascending>
  <offset>0</offset>
  <count>20</count>
</queryContainer>'
```

---

## POST /querycontainer <a id="postv1querycontainer"></a>

**Query objects in containers (alias)**

Identical to `POST /query`: same handler,
request elements, query grammar, pipeline operators, responses and errors.

### Request

`POST https://api.cloudbackend.com/v1/querycontainer`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<queryContainer>`

```xml
<queryContainer>
  <container id="{container_id}" />
  <query>'{file_name}'</query>
  <count>20</count>
</queryContainer>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Query results as an Atom feed, or as a data-model `<db:result>` with `<datasrc>dataModel</datasrc>` (see `POST /query`). |
| `400` | Bad Request — "Missing parent id(s).", "'count' must be less than 1000." or malformed XML (see `POST /query`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (`X-Error-Code: 7001`). |
| `404` | Not Found — "Folder not found" (`X-Error-Code: 7020`), or a query syntax error (`X-Error-Code: 4003`). |
| `415` | Unsupported Media Type — see `POST /query`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<queryContainerResponse>`

```xml
<queryContainerResponse>
  <atom:feed xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:os="http://a9.com/-/spec/opensearch/1.1/">
    <os:totalResults>{total}</os:totalResults>
    <os:startIndex>0</os:startIndex>
    <os:itemsPerPage>20</os:itemsPerPage>
    <!-- atom:entry elements -->
  </atom:feed>
</queryContainerResponse>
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
curl -X POST "https://api.cloudbackend.com/v1/querycontainer" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<queryContainer>
  <container id="{container_id}" />
  <query>'\''{file_name}'\''</query>
  <count>20</count>
</queryContainer>'
```

---

## POST /containercopy <a id="postv1containercopy"></a>

**Copy a container**

Copies a container, recursively, into another container: its child containers and
objects are copied under a container named `<name>` in the destination container. The
source is left unchanged. `/foldercopy` is an alias that reaches the same handler.

**Request body.** An XML document whose root element name is not checked (by
convention `<copyContainer>`), sent as `application/xml` or `text/xml`; another content
type returns `415`. Unlike the URL, the request body is not translated from the
container/object names, so the elements are named `srcFolder` and `dstFolder`:

| Element | Description |
|---|---|
| `<srcFolder id>` | Required. The container to copy. |
| `<srcFolder tenant>` | Optional. Name of the tenant the source container is in, for a cross-tenant copy (see below). |
| `<dstFolder id>` | Required. The container to copy into. |
| `<name>` | Required, not empty. Name of the copy inside `dstFolder`. |
| `<keepAcl>` | Optional. `true`: the copied containers and objects keep the source's ACLs that the caller owns. Otherwise they get the ACL of their new parent. |

**Asynchronous.** The new container is created at once and its id returned with a
`<jobId>`. The contents are copied by a background job: poll
`GET /jobs/{job_id}` until `<status>` is
`complete` (`<kind>copyFolder</kind>`, `<progress>` in percent).

**Merging.** If `dstFolder` already has a child container named `<name>`, the copy is
merged into it instead of creating a new one, and objects with the same name are
replaced. The same applies to every child container.

**Rules.** The caller needs read access to the source container and its objects and
write access to the destination. Within one tenant a container can't be copied into
itself or into one of its own child containers. Source and destination must both be
encrypted or both unencrypted. There is no limit on the number of objects copied
(copying from a followed webshare with
`POST /users/{user_id}/favorites/{favorite_id}`
keeps a limit of 100 objects per container). Each object's size is checked against
the destination drive's maximum file size.

**Storage quota.** Before anything is created, the size of the whole source tree is
checked against the destination drive's storage quota. Objects that the copy
replaces in a merge free their space, so their sizes are subtracted. A copy that does
not fit is refused with `403` "Destination drive does not have enough storage space
for this: it needs {size} and {free} is free." (`X-Error-Code: 7102`) and leaves
nothing behind. Sizes are written like `600.00 bytes` or `1.50 MB` (1024-based units).

The copy is not atomic otherwise: child containers are copied before the file-size
limit of their parent container's objects is checked, so a call that fails with `400`
"Source item too big for destination" may already have copied part of the tree.

**Cross-tenant copy.** To copy from tenant A into tenant B, log in to tenant A (the
`tenant` header names A), send the `xtenant` request header naming tenant B
(`xtenant: B` or `xtenant: B,username`), and set `tenant="A"` on `<srcFolder>`. The source
is then read in tenant A as the identity that authenticated there; the destination is
written in tenant B as the identity the `xtenant` header maps to (see
`GET /users/{user_id}/xtenant`). The
`tenant` attribute must name the tenant the caller authenticated in, and the `xtenant`
header is required with it, otherwise the call fails with `403`.

**Response.** The id of the new (or merged-into) container and the id of the copy
job. Through `/containercopy` the response is
`<copyContainerResponse><newContainerId>…</newContainerId><jobId>…</jobId>`; through
`/foldercopy` it is `<copyFolderResponse><newFolderId>…</newFolderId><jobId>…</jobId>`.

### Request

`POST https://api.cloudbackend.com/v1/containercopy`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `xtenant` | header | no | string | Only for a cross-tenant copy: the destination tenant's name, optionally followed by `,` and the username to act as there. |

#### Body

`application/xml` (required), root element `<copyContainer>`

*Copy within the tenant*

```xml
<copyContainer>
  <srcFolder id="{source_container_id}" />
  <dstFolder id="{dest_container_id}" />
  <name>{new_container_name}</name>
</copyContainer>
```

*Copy from the tenant the caller logged in to into the xtenant tenant*

```xml
<copyContainer>
  <srcFolder id="{source_container_id}" tenant="{source_tenant_name}" />
  <dstFolder id="{dest_container_id}" />
  <name>{new_container_name}</name>
</copyContainer>
```

*Copy and keep the source's ACLs*

```xml
<copyContainer>
  <srcFolder id="{source_container_id}" />
  <dstFolder id="{dest_container_id}" />
  <name>{new_container_name}</name>
  <keepAcl>true</keepAcl>
</copyContainer>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Container created; its contents are being copied by the job `jobId`. |
| `400` | Bad Request — "Failed to get source folder id", "Bad source folder id.", "Failed to get destination folder id", "Bad destination folder id.", "Failed to get destination folder name", "You can't copy a folder into itself", "Source item too big for destination" (an object above the destination drive's maximum file size), "Illegal character found in folder name"; with `xtenant`: "Invalid cross-tenant", "No user with this name on the cross-tenant". |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Folder access denied." (no read access to the source, or no write access to the destination), "Document read access denied.", "Source drive is read-locked.", "Cannot copy an encrypted folder to an unencrypted folder", "Cannot copy an unencrypted folder to an encrypted folder", "The source tenant must be the tenant you authenticated in, with an xtenant header naming the destination tenant", "Destination drive is write-locked." or "Destination drive does not have enough storage space for this: it needs {size} and {free} is free." (`X-Error-Code: 7102`). |
| `404` | Not Found — "Folder not found", "Source folder not found." or "Source document not found." |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<copyContainerResponse>`

```xml
<copyContainerResponse><newContainerId>8589953700</newContainerId><jobId>{job_id}</jobId></copyContainerResponse>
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
curl -X POST "https://api.cloudbackend.com/v1/containercopy" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "xtenant: {xtenant}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<copyContainer>
  <srcFolder id="{source_container_id}" />
  <dstFolder id="{dest_container_id}" />
  <name>{new_container_name}</name>
</copyContainer>'
```

---
