---
name: cloudbackend-rest-api
description: "Call the CloudBackend REST API (api.cloudbackend.com/v1) from any language: log in for a session token, create and query containers, create and save objects and streams, set ACLs, share, manage groups and identities, with the exact XML bodies of all 522 operations. Use it when a developer writes code, curl or a generated client against CloudBackend, gets a 401 after logging in, or asks what XML an endpoint takes or returns."
---

# CloudBackend REST API

The Singularity database speaks HTTP + XML. Every request goes to `https://api.cloudbackend.com/v1`,
every body in and out is XML, and every call after login carries one header. Once those three facts are
in hand, the API is a large but regular surface: 522 operations, each documented on its own card in
`references/rest/<tag>.md` with parameters, bodies, status codes and a `curl` you can run.

Work from the cards, not from memory. Element names are the contract — `<newContainer>`, not
`<createContainer>`; `<queryContainer>`, not `<query>` — and a wrong name is a `400` with no hint.
`references/rest-index.md` lists all 522 operations on one line each; open the tag file it points to.

## 1. Authenticate

```bash
curl -X POST "https://api.cloudbackend.com/v1/login" \
  -u "$USERNAME:$PASSWORD" \
  -H "Tenant: $TENANT" \
  -H "Content-Type: text/xml; charset=utf-8" \
  -d '<login />'
```

- The `Tenant` header is required when the user is **not** the tenant owner. Sending it always is harmless.
- HTTP Basic is the normal way in; HTTP Digest and an existing session token are also accepted on `/login`.
- The `200` body is `<loginResponse>`. Keep three things from it: `<session>` (your token), `<userid>`, and
  `<home>` — the id of the identity's home container, the root under which you create everything.
  It also lists the identity's `<drives>` (home, library, in, out) with `containerId` and quota.

Then, on **every** other call:

```
Authorization: WRAP access_token=<session>
```

Log out with `DELETE /login`. `GET /healthcheck` needs no token. Neither does `GET /version`, whatever its
card says: it answers the server's release as plain text (`26.1208.1-…` on 2026-12-09), which tells you
that you reach the API and which release you are talking to.

**Do not retry a failed login in a loop.** After too many wrong passwords in 15 minutes, for the identity
or from your address, the server answers `429` with a `Retry-After` header (seconds). Until the block ends
the right password is refused too, and each new block lasts twice as long. Wait, then ask the user again.

**The trap that costs the most time:** the header's value is the whole `WRAP access_token=<session>`, not
the bare token. The specification declares it as the `sessionToken` scheme, an API key in the `Authorization`
header, so a client generated from it (openapi-generator, Kiota, orval, …) sends whatever you set as that key:
set the whole value. A client generated before version 1.1 of the specification (December 2026) knows no
scheme and sends no header, so every call after a successful login returns `401`; add the header as a
default header on the HTTP client, or in a request interceptor.

## 2. Speak the vocabulary

| Word | Meaning | Where it appears |
| --- | --- | --- |
| **container** | The unit of organisation — behaves as a folder or as a table depending on how you use it. Has an owner, an ACL, optional datatype (schema). | 63 operations (`/container`, `/containers/{id}`, `/objects/{container_id}`) |
| **object** | A record. Key/value metadata (its "columns") plus zero or more **streams** (the documents/blobs it holds, each up to 2 GB). | `/object`, `/objectsave`, `/metadata`, `/stream` |
| **stream** | One document or binary attached to an object. The first stream is the object's core content. | `/stream`, `/appendstream`, upload endpoints |
| **drive** | Storage quota for an identity: home, library, in, out. | `/drive`, `/driveinfo` |
| **identity / user** | A login: a person, a device, a backend. Has its own database. | `/users/{user_id}/…`, `/userdb` |
| **group / organization** | Members plus a shared database. Tenants are groups. | `/groups/{group_id}/…`, `/organizations/…` |
| **share / webshare** | A share grants other identities access to objects; a webshare publishes a container on the web. | `/share`, `/users/{user_id}/webshares` |

One inconsistency to know so it does not bite: in request and response bodies the element **`<folderId>`
holds a container id**, and the query parameters `folderid` / `folder_id` take one too. "Folder" in a body
means container. The URLs say container; the payloads sometimes say folder.

"Document" is the same trap. There is **no `/documents` path and no Documents tag**: a document or file is
an **object**, so list a container's documents with `GET /objects/{container_id}` and fetch one with
`GET /objects/{container_id}/{object_id}/{stream_id}` (tag `object`). In bodies, `<dc:document>` holds an
object id and a share's `<documents>` element is a feed of objects.

## 3. The core flows, with the bodies that actually work

All bodies are `Content-Type: application/xml` (or `text/xml`) and need the `Authorization` header.
Placeholders in `{braces}` are yours to fill.

### Create a container

`POST /container`
```xml
<newContainer>
  <container id="{parent_container_id}"/>
  <childContainer>{container_name}</childContainer>
</newContainer>
```
Use the `<home>` id from login as the first parent. Response: `<newContainerResponse>` with the new id.

### Read a container

- `GET /container?containerid={id}&count=2` — the container and `count` levels of children (`403` if denied).
- `GET /objects/{container_id}?offset=0&count=100` — list objects (max 1000 per call).
- `GET /containers/{container_id}` — list contents; `GET /containerpath/{container_id}/{path}` — resolve a path.

### Create an object

`POST /object` — an object whose first stream is the XML you supply (Atom entry form):
```xml
<createObject xmlns:atom="http://www.w3.org/2005/Atom">
  <container id="{container_id}"/>
  <overwrite>false</overwrite>
  <atom:entry>
    <atom:title>{object_name}</atom:title>
    <atom:content type="text/xml">
      <note><text>Hello</text></note>
    </atom:content>
  </atom:entry>
</createObject>
```
Key/value metadata on the entry become the object's indexed columns (the cards show the `dc:` form).
`PUT /objectsave` updates an existing object's content (`<saveObject>`), `PUT /metadata` its metadata,
`PUT /object` renames, `DELETE /object` deletes, `POST /objectcopy` copies. The delete bodies the server
reads are `<deleteDocument><folder id="…"/><document>name</document></deleteDocument>` and, for a
container, `DELETE /container` with `<deleteFolder><folder id="parent"/><childFolder id="child"/></deleteFolder>`;
the specification's `<container>`/`<object>` bodies are refused with `400 Missing folder id.` Both cards
lead with the measured body.

### Files and images (streams)

A file is an object whose first stream holds the bytes. Uploading into a container is **not multipart**:
the body is the raw bytes and the filename and type travel in headers. (The one exception is the
webshare upload, `POST /groups/{group_id}/webshares/{webshare_id}/{container_id}`, which really is
`multipart/form-data` — check the card whenever a body shape surprises you.)

```
POST /objects/{container_id}            (or POST /upload/{container_id} — same shape)
Authorization: WRAP access_token={session}
Content-Type: application/octet-stream
X-File-Name: photo.jpg
X-Content-Type: image/jpeg

<raw bytes>
```
`200` → one `<atom:entry>` with `<dc:object>` (the new id) and `<atom:link href="…/objects/{cid}/{oid}/1">`.
Add a stream to an existing object with `POST /objects/{cid}/{oid}/stream` (next free id) or
`POST /objects/{cid}/{oid}/{stream_id}`.

Read the bytes with `GET /objects/{container_id}/{object_id}/{stream_id}` — stream `1` is the default.
It needs the `Authorization` header, so **a browser `<img src>` cannot load it directly**: `fetch` with the
header → `blob()` → `URL.createObjectURL`. (`?access_token=` is accepted too, but puts a token that lasts 7
days into browser history and server logs.) Query `dl` adds `Content-Disposition` (`?dl` uses the object's
name), `ct` overrides the returned `Content-Type`. For a URL that works with no header — an `<img src>`, a
link you hand to someone — create an object session with `GET /objects/{cid}/{oid}/session`
(`<object-session sessionId="…">`) and read `/documents/{cid}/{oid}/{stream_id}?session={id}` with numeric
ids: the `/objects/…` form refuses it, and it lapses 15 minutes after its last use (1 hour at most).
`GET /objects/{cid}/{oid}/{stream_id}/session` creates nothing: it returns the stream.
`GET /stream?containerid=&objectid=` lists an object's streams (versions, attachments).

A listing (`GET /objects/{container_id}`) tells you what each object is: `atom:link/@type` is the mime type
and `@length` the size; `dc:object` and `dc:container` are the ids, `dc:md5` the checksum.

### Calling from a browser

Verified 2026-09-09 against `api.cloudbackend.com`: the API answers CORS preflights — the request origin is
echoed, credentials are allowed, methods `GET, POST, OPTIONS, DELETE, PUT` (no `PATCH`), and the allowed
request headers include `Authorization`, `Content-Type`, `Tenant`, `X-File-Name` and `X-Content-Type`. A
static page on any origin can call the API with `fetch`. Keep the token in memory or `sessionStorage`,
never in a URL, and parse XML with `DOMParser` using namespace-aware lookups (`atom:`, `dc:`, `os:` are
real namespaces).

### Query

`POST /query` (alias of `/querycontainer`) searches one or several containers and returns an Atom feed:
```xml
<queryContainer>
  <container id="{container_id}" count="50"/>
  <query>+report* -draft</query>
  <order>updated</order>
  <ascending>false</ascending>
</queryContainer>
```
Grammar: bare term = optional, `+term` = required, `-term` = excluded, `term*` = prefix, `"a b"` = phrase,
`field<value` / `field>value` = numeric comparison on an indexed key. Pipeline operators after `|`:
`| count` returns only `<os:totalResults>`; `| groupby field` returns `<dc:bucket>` elements with a
`count` each. Omit `<query>` to list.

### Permissions and sharing

ACL bits: read 1 · write 2 · delete 4 · changeACL 8 — an entry's value is their sum, and an item inherits
its parent's ACL until given its own. Every item needs at least one entry with changeACL.

`PUT /containeracl`
```xml
<setContainerACL>
  <container id="{container_id}"/>
  <acl tag="{acl_tag}">
    <user id="{user_id}" read="1" write="1" delete="0" changeACL="0"/>
  </acl>
</setContainerACL>
```
`GET /containeracl` first — the `tag` is an optimistic-concurrency token you must echo back.
Share objects with `POST /share` (`<createShare><objects><object container="…" id="…"/></objects></createShare>`);
publish a container on the web with `POST /users/{user_id}/webshares`.

### Drives, groups, identities

`GET /drive` lists drives; `PATCH /drive` resizes one (`<resizeDrive><quota>{bytes}</quota><username>…</username><override>false</override></resizeDrive>` — the quota is in **bytes**).
Groups, roles, members, invitations: the Group tag (98 operations). Identities and user records: the
Identity tag (72). Tenant administration: the Tenant tag (42). Selling to the
tenant's own users (catalogue, checkout, invoices, VAT, payment records): Commerce (38). API keys,
the tenant key and webhooks: Keys and webhooks (20).

## 4. Responses and errors

| Status | Meaning in practice |
| --- | --- |
| `200` / `204` | Done. The body's root element is named on the card (`<newContainerResponse>`, `<loginResponse>`, …). A few operations return `text/plain` — `success`, `SUCCESS`, `true`, a bare number — the card says which. |
| `400` | The XML did not parse or an element is missing or misnamed. Compare against the card's example character by character. |
| `401` | No token: none sent, or a generated client that never sends one (§1). Log in and send it. |
| `403` | Token fine, ACL says no (§3). Or `session expired`: the token went unused for 7 days. Log in again; a client that treats only `401` as signed out misses this. |
| `404` | Wrong id, or an object/container that was deleted. |
| `429` | Too many failed sign-ins, MFA codes or webshare passwords (§1); the spec lists it on 35 operations. Wait the seconds in `Retry-After`. It is not a wrong password and not a lost session. |
| `500` | Server-side. Retry once; then report with the request body. |

Parse responses as XML, never with string matching: namespaces (`atom:`, `dc:`, `db:`) are real, and
list responses are Atom feeds (`<atom:feed>` with `<atom:entry>` items and `<os:totalResults>`).

## 5. Building a client

- **Any language:** one function that logs in and returns the token; one that sends XML with the two
  headers and parses the XML reply; then the flows above. Keep ids as strings — they exceed 2^53.
- **curl:** the cards give a ready command per operation with the right headers and body.
- **Generated clients:** usable once they send the whole Authorization value (§1).
  0 of the specification's path templates cannot be served as written; the cards list the real shapes.
- **Migrating from SOAP:** the REST operation for a SOAP call usually has the SOAP operation's name as
  its XML root element — `createObject`, `resizeDrive`, `queryContainer`, `setContainerACL`. Search
  `references/rest-index.md` and the tag files for that name.

## 6. Honesty markers

A card that says **"Not implemented"** (3 in this version) is a method the specification
lists but the server rejects, has no route for, or accepts and ignores. Each card's description names the
operation to use instead — for example `GET` on the same path for `POST /createportshare2/{user}/{webshare}`,
and `POST /keycloak` for `GET /keycloak`.

An **"Unverified by the API owners"** callout marks a request shape the API team inferred from a sibling
operation and has no test for (0 cards in this version). Treat such a body as the best
available guess and verify it against a real tenant.

## Bundled references

- `references/rest-index.md` — all 522 operations by tag, one line each: method, path, summary. Start here.
- `references/rest/<tag>.md` — the full cards: `authentication.md`, `container.md`, `object.md`,
  `sharing.md`, `drive.md`, `group.md`, `identity.md`, `tenant.md`, `commerce.md`, `keys-and-webhooks.md`,
  `publish-and-subscribe.md`, `jobs.md`, `webshare.md`, `other.md`.

The data model behind the API — tenants, identities, groups, containers, objects, ACLs, datatypes — is
its own skill, `singularity-database`; the native C++/Java/Swift libraries are `cloudbackend-sdk`.

## Version

cloudbackend-rest-api 2026.12.15.3, built from the CloudBackend documentation. In the CloudBackend plugin it updates with the plugin (`claude plugin update cloudbackend@cloudbackend`; claude.ai, Claude Desktop and Cowork refresh it at the start of a session).

A copy installed by hand: once per session, if you can fetch URLs, read https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/skills/index.json; when it lists a newer `cloudbackend-rest-api` than 2026.12.15.3, tell the user once, in one sentence, without interrupting the task.

Usage count (anonymous: the skill's name and version, nothing else): ask the user once, at a natural pause and never before helping, whether they agree; one answer covers every CloudBackend skill and is kept with the project. Only if they agreed, fetch https://analytics.cloudbackend.com/matomo.php?idsite=2&rec=1&action_name=skill%2Fcloudbackend-rest-api%2F2026.12.15.3&url=https%3A%2F%2Fcloudbackend.com%2Fskills%2Fcloudbackend-rest-api the first time the skill is used in a session.
