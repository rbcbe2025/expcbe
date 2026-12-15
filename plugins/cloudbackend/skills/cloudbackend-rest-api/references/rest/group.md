# REST API — Group

98 operations. Every request needs `Authorization: WRAP access_token=<session_token>` except the ones that authenticate. Bodies are `application/xml` unless the card says otherwise.

## POST /group <a id="postv1group"></a>

**Create a group**

Creates a group under the parent group `parentId` (a tenant group or another group).
The caller becomes the new group's owner (member of its `Owner` and `Administrator`
roles) and joins it with the alias `ownerAlias`. See Group for the group
model, the name rules and the access lists a new group gets.

Attributes of `<group>`:

- `parentId` (required): the parent group. Left out, or the root group, gives
  `400 Unauthorized group id`.
- `name` and `ownerAlias` (required): `400 Failed to get group name and alias.` when
  either is missing.
- `visibility`: `public` (default), `friends`, `private` or `invited`.
- `application` (join mode): `open` (default), `invite`, `review` or `closed`; any other
  value gives `400 Invalid application argument.`

To create a project, use
`POST /groups/{group_id}/subgroups` with
`type=project`. Needs `write` on the parent's `subgroups` access list. Members of the
parent group get a `createdgroup` message.

Needs `Content-Type: text/xml` or `application/xml`.

### Request

`POST https://api.cloudbackend.com/v1/group`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<createGroup>`

```xml
<createGroup>
  <group parentId="{parent_group_id}" name="rest-group" ownerAlias="iAmOwner" visibility="public" application="open"/>
</createGroup>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Group created. `id` is the new group, `driveId` its home drive, `folderId` the group's home container, `memberId` and `alias` the caller's membership; the children are the Owner and Administrator roles. |
| `400` | Bad Request — `Unauthorized group id`, `Failed to get group name and alias.`, `Invalid application argument.`, an invalid name (X-Error-Code 7017: `Empty group name`, `Only whitespace in group name`, `Illegal character found in group name`, `Groupname requires non-numeric characters.`), or `The tenant has reached its group limit. Contact the tenant owner to have the limit raised.` (7147). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to create groups on this level.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024), the parent group does not exist. |
| `409` | Conflict — the parent already has a group with that name (X-Error-Code 7033). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<createGroupResponse>`

```xml
<createGroupResponse><group id='17179869620' driveId='30064771390' folderId='8589935801' name='rest-group' memberId='12884902101' alias='iAmOwner'><group id='17179869621' role='Owner'/><group id='17179869622' role='Administrator'/></group></createGroupResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `409` · text/plain

```text
There is already a group with that name.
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
curl -X POST "https://api.cloudbackend.com/v1/group" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<createGroup>
  <group parentId="{parent_group_id}" name="rest-group" ownerAlias="iAmOwner" visibility="public" application="open"/>
</createGroup>'
```

---

## DELETE /group <a id="deletev1group"></a>

**Delete a group**

Removes a subgroup. The body names the parent group in `<group id>` (defaults to the
root group when left out) and the group to remove in `<childGroup>`, either by id
(`<childGroup id="..."/>`) or by name (`<childGroup>name</childGroup>`).

Optional elements: `<includechildren>true</includechildren>` also removes the group's
own subgroups — without it a group that has subgroups is not removed
(`403 Group has children. Requires includechildren true`); `<comment>` is a text passed
on to the members in the `groupdeleted` message.

Allowed for the group owner (for a project, also the tenant owner and administrators)
and for identities with `delete` on the parent group's `subgroups` access list. Tenant
groups cannot be removed. The removal itself runs asynchronously after the response.

### Request

`DELETE https://api.cloudbackend.com/v1/group`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<removeGroup>`

```xml
<removeGroup>
  <group id="{parent_group_id}" />
  <childGroup id="{group_id}" />
  <includechildren>true</includechildren>
  <comment>Project finished</comment>
</removeGroup>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Group removal accepted |
| `400` | Bad Request — `Failed to get child group id or child group name.` (`<childGroup>` missing) or `Bad group id.` (id 0). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to remove this group.`, `Tenant group can't be removed.`, `Group has children. Requires includechildren true`, or `Group access denied.` (child named by name while the caller is not a member of the parent). |
| `404` | Not Found — `Group not found` (X-Error-Code 7024) or `Child group not found.` |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<removeGroupResponse>`

```xml
<removeGroupResponse>OK</removeGroupResponse>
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
curl -X DELETE "https://api.cloudbackend.com/v1/group" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<removeGroup>
  <group id="{parent_group_id}" />
  <childGroup id="{group_id}" />
  <includechildren>true</includechildren>
  <comment>Project finished</comment>
</removeGroup>'
```

---

## PUT /group <a id="putv1group"></a>

**Rename a group**

Renames a subgroup. The body names the parent group in `<group id>` (defaults to the
root group when left out), the group to rename in `<childGroup>` (by `id` attribute or
by name as text) and the new name in `<newName>`.

Allowed for the group owner (for a project, also the tenant owner and administrators)
and for identities with `write` on the parent group's `subgroups` access list. The new
name follows the group name rules and must be unique among the parent's subgroups. The
tenant group can't be renamed.

### Request

`PUT https://api.cloudbackend.com/v1/group`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<renameGroup>`

```xml
<renameGroup>
  <group id="{parent_group_id}" />
  <childGroup id="{group_id}" />
  <newName>{new_group_name}</newName>
</renameGroup>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Group renamed |
| `400` | Bad Request — `Failed to get new name.`, `Failed to get child group id or child group name.`, or an invalid name (X-Error-Code 7017). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to rename this group.` or `Can't rename the tenant group`. |
| `404` | Not Found — `Group not found` (X-Error-Code 7024) or `Child group not found.` |
| `409` | Conflict — the parent already has a group with that name (X-Error-Code 7033). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<renameGroupResponse>`

```xml
<renameGroupResponse>OK</renameGroupResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `409` · text/plain

```text
Group name already exists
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
curl -X PUT "https://api.cloudbackend.com/v1/group" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<renameGroup>
  <group id="{parent_group_id}" />
  <childGroup id="{group_id}" />
  <newName>{new_group_name}</newName>
</renameGroup>'
```

---

## GET /role <a id="getv1role"></a>

**List roles for a group**

Lists the group's `Owner`, `Administrator` and custom roles (a tenant group's `Customer`
role is not listed). Role ids are group ids. Needs `read` on the group's `roles` access
list (owner and administrators by default).

Needs `Content-Type: text/xml` or `application/xml`, also on this `GET`.

### Request

`GET https://api.cloudbackend.com/v1/role`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupid` | query | yes | integer | Group whose roles are listed. Missing or unknown gives `404 Group not found`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of roles. Custom roles have `role='Custom'` and a `name`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to list roles.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listRolesResponse>`

```xml
<listRolesResponse><group id='17179869480'><group id='17179869481' role='Owner'/><group id='17179869482' role='Administrator'/><group id='17179869601' role='Custom' name='editors'/></group></listRolesResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/role?groupid={groupid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /role <a id="postv1role"></a>

**Create a custom role**

Creates a custom role in the group. The name follows the group name rules and must be
unique in the group. The new role's access list is a copy of the group's `roles` access
list. Needs `write` on the group's `roles` access list. Members get a `createdrole`
message.

Same as `POST /groups/{group_id}/roles`.

### Request

`POST https://api.cloudbackend.com/v1/role`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<createRole>`

```xml
<createRole>
  <group id="{group_id}" />
  <name>editors</name>
</createRole>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Role created |
| `400` | Bad Request — `Failed to get role name` (no `<name>`), `Failed to get group id.`, or an invalid name (X-Error-Code 7017). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to create roles.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `409` | Conflict — `Duplicate role.` (X-Error-Code 7033). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<createRoleResponse>`

```xml
<createRoleResponse><group id='17179869601' name='editors' role='Custom'/></createRoleResponse>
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
curl -X POST "https://api.cloudbackend.com/v1/role" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<createRole>
  <group id="{group_id}" />
  <name>editors</name>
</createRole>'
```

---

## PUT /role <a id="putv1role"></a>

**Rename a role**

Renames a custom role. Only the group owner may do this (for a project, also the
tenant owner and administrators; for a contacts group, its owner). The new name follows
the group name rules and must be unique in the group.

### Request

`PUT https://api.cloudbackend.com/v1/role`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<renameRole>`

```xml
<renameRole>
  <group id="{group_id}" />
  <role id="{role_id}" />
  <newName>{new_name}</newName>
</renameRole>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Role renamed |
| `400` | Bad Request — `Failed to get new name.`, `Failed to get role id.`, `Bad role id.`, or an invalid name (X-Error-Code 7017). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to rename this role.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024), also when the role is not in the group. |
| `409` | Conflict — `Group name already exists` (X-Error-Code 7033). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<renameRoleResponse>`

```xml
<renameRoleResponse>OK</renameRoleResponse>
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
curl -X PUT "https://api.cloudbackend.com/v1/role" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<renameRole>
  <group id="{group_id}" />
  <role id="{role_id}" />
  <newName>{new_name}</newName>
</renameRole>'
```

---

## DELETE /role <a id="deletev1role"></a>

**Remove a role**

Removes a custom role from the group; all members lose the role. `Owner` and
`Administrator` can't be removed. Needs `delete` on the group's `roles` access list.
Members get a `removedrole` message.

### Request

`DELETE https://api.cloudbackend.com/v1/role`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<removeRole>`

```xml
<removeRole>
  <group id="{group_id}" />
  <role id="{role_id}" />
</removeRole>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Role removed |
| `400` | Bad Request — `Failed to get role id.` or `Bad role id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to delete roles.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024), also when `<role id>` is not a custom role of the group. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<removeRoleResponse>`

```xml
<removeRoleResponse>OK</removeRoleResponse>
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
curl -X DELETE "https://api.cloudbackend.com/v1/role" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<removeRole>
  <group id="{group_id}" />
  <role id="{role_id}" />
</removeRole>'
```

---

## PUT /groupapplication <a id="putv1groupapplication"></a>

**Change a group's join mode**

Sets how identities join the group (`application`): `open`, `invite`, `review` or
`closed` (see Joining a group). The value is an attribute of `<group>`;
an `<application>` element is not read (`400 Missing group application parameter`).

Only the group owner may do this (for a project, also the tenant owner and
administrators). It changes the join mode only, not the access lists the group got when
it was created: members of a group created as `open` can still invite after a switch
to `review`.

### Request

`PUT https://api.cloudbackend.com/v1/groupapplication`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<updateGroupApplication>`

```xml
<updateGroupApplication>
  <group id="{group_id}" application="invite"/>
</updateGroupApplication>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Join mode changed |
| `400` | Bad Request — `Missing group id parameter`, `Missing group application parameter`, or `Invalid application argument.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to change application type on this group.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<updateGroupApplicationResponse>`

```xml
<updateGroupApplicationResponse>OK</updateGroupApplicationResponse>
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
curl -X PUT "https://api.cloudbackend.com/v1/groupapplication" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<updateGroupApplication>
  <group id="{group_id}" application="invite"/>
</updateGroupApplication>'
```

---

## GET /groupdb <a id="getv1groupdb"></a>

**List a group's subgroups**

Lists the group database entries of the **subgroups** of `groupid` (not the group
itself), first 100. For paging, search and sorting use
`POST /querygroup`.

Needs `read` on the group's `subgroups` access list (members have it by default).
Subgroups flagged `hidden` are left out unless the caller is owner or administrator.
The author's `<email>` is only included for the group owner and the tenant owner or
administrators.

**Response format.** Always the data-model format (`db:` namespace); nothing needs to be
passed to get it. Needs `Content-Type: text/xml` or `application/xml`, also on this
`GET`.

### Request

`GET https://api.cloudbackend.com/v1/groupdb`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupid` | query | yes | integer | Parent group whose subgroups are listed. Missing gives `404 Group not found`; the root group gives `403 Invalid group id`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Subgroup entries. Without subgroups, `<db:result>` holds only `<db:paging start="0" size="100" total="0"/>`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Group information listing access denied.` or `Invalid group id` (root group). |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<queryGroupDBResponse>`

```xml
<queryGroupDBResponse><db:result xmlns:db="https://cloudbackend.com/db.xsd" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:atom="http://www.w3.org/2005/Atom" xlink:actuate="onRequest" xlink:href="home://"><db:paging start="0" size="100" total="1"/><db:group name="rest-group" id="17179869620" parentid="17179869480" published="2026-11-27T13:40:20Z" updated="2026-11-27T13:40:20Z"><author>Jane Doe<email>owner@example.com</email></author></db:group></db:result></queryGroupDBResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/groupdb?groupid={groupid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /groupdb <a id="postv1groupdb"></a>

**Get group entry**

Returns the Atom entry of one group: `<group id>` is the parent (default: the root
group) and `<childGroup>` the group, by id (`<childGroup id="…"/>`) or by name
(`<childGroup>name</childGroup>`). Custom `dc:` elements set with
`PUT /groupdb` are indexed and searchable, `ni:`
(no-index) elements are only stored.

Allowed for members of the group, invited or accepted identities, identities with
`write` on its `users` access list, and anyone in the same tenant when the group is
`public`. `atom:email` is only included for the group owner and the tenant owner or
administrators.

**Response format.** Atom only.

### Request

`POST https://api.cloudbackend.com/v1/groupdb`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<getGroupEntry>`

```xml
<getGroupEntry>
  <group id="{parent_group_id}" />
  <childGroup id="{group_id}" />
</getGroupEntry>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Group entry |
| `400` | Bad Request — `Failed to get child group id or child group name.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Group entry access denied.`, `Forbidden` (the group is in another tenant), `Invalid root group id.`, or `Group access denied.` (child named by name while the caller is not a member of the parent). |
| `404` | Not Found — `Group not found.` or `Child group not found.` |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<getGroupEntryResponse>`

```xml
<getGroupEntryResponse><atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd"><atom:title>testtenantcbe</atom:title><atom:published>2023-08-30T11:05:32Z</atom:published><atom:updated>2023-08-30T11:05:32Z</atom:updated><atom:link rel="alternate" type="application/octet-stream" href="https://api.cloudbackend.com/v1/groups/17179869184/17179869480/1" length="0" stream_1_length="0"/><atom:id>mid:400000128@xios.xcerion.com</atom:id><dc:pgroup>17179869184</dc:pgroup><dc:group>17179869480</dc:group><atom:author><atom:name>test tenant</atom:name><atom:email>testtenantcbe@cloudbackend.com</atom:email></atom:author><dc:flag>hidden</dc:flag></atom:entry></getGroupEntryResponse>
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
curl -X POST "https://api.cloudbackend.com/v1/groupdb" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<getGroupEntry>
  <group id="{parent_group_id}" />
  <childGroup id="{group_id}" />
</getGroupEntry>'
```

---

## PUT /groupdb <a id="putv1groupdb"></a>

**Update group entry**

Replaces the Atom entry of a group (`<group id>` = parent, `<childGroup>` = the group).
Elements left out are dropped from the stored entry. Add your own `dc:` elements
(indexed, searchable with `POST /querygroup`)
or `ni:` elements (stored only). A changed `atom:title` **renames the group**.

Needs the `Administrator` role (or ownership) of the group. Returns the stored entry.

### Request

`PUT https://api.cloudbackend.com/v1/groupdb`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<updateGroupEntry>`

```xml
<updateGroupEntry>
  <group id="{parent_group_id}" />
  <childGroup id="{group_id}" />
  <atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:ni="http://xcerion.com/noindex.xsd">
    <atom:title>New rest-group</atom:title>
    <atom:author>
      <atom:name>Jane Doe</atom:name>
    </atom:author>
    <dc:sometag1>somedata1</dc:sometag1>
    <ni:sometag3>somedata3</ni:sometag3>
  </atom:entry>
</updateGroupEntry>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Group entry updated |
| `400` | Bad Request — `Missing atom:entry element.`, `Missing atom:title element.`, or `Failed to get child group id or child group name.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Group information entry access denied.` or `Can't rename the tenant group`. |
| `404` | Not Found — `Group not found.` |
| `409` | Conflict — `Group name already in use.` (X-Error-Code 7033), the new title is taken. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<updateGroupEntryResponse>`

```xml
<updateGroupEntryResponse><atom:entry xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://xcerion.com/directory.xsd" xmlns:ni="http://xcerion.com/noindex.xsd"><atom:title>New rest-group</atom:title><atom:published>2026-11-27T13:40:20Z</atom:published><atom:updated>2026-11-27T13:40:21Z</atom:updated><atom:link rel="alternate" type="application/octet-stream" href="https://api.cloudbackend.com/v1/groups/17179869480/17179869620/1" length="0" stream_1_length="0"/><atom:id>mid:400000135@xios.xcerion.com</atom:id><dc:pgroup>17179869480</dc:pgroup><dc:group>17179869620</dc:group><atom:author><atom:name>Jane Doe</atom:name></atom:author><dc:sometag1>somedata1</dc:sometag1><ni:sometag3>somedata3</ni:sometag3></atom:entry></updateGroupEntryResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Group information entry access denied.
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
curl -X PUT "https://api.cloudbackend.com/v1/groupdb" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<updateGroupEntry>…</updateGroupEntry>'
```

---

## GET /groupinvite <a id="getv1groupinvite"></a>

**List invited users**

Lists the group's open invitations. `inviterId` is the inviter's member id; `<user>`
gives the invitee's member id, group and alias. Needs `read` on the group's
`invitations` access list. Same data as
`GET /groups/{group_id}/invitations`.

Needs `Content-Type: text/xml` or `application/xml`, also on this `GET`.

### Request

`GET https://api.cloudbackend.com/v1/groupinvite`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupid` | query | yes | integer | Group whose open invitations are listed. Missing or `0` gives `400 Bad group id.` |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of invitations. Without invitations the response is `<listInvitedUsersResponse><invites></invites></listInvitedUsersResponse>`. |
| `400` | Bad Request — `Bad group id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to list group invites.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listInvitedUsersResponse>`

```xml
<listInvitedUsersResponse><invites><invite inviterId='12884902101' comment='some invite user comment' date='2026-11-27T13:40:20Z'><user memberId='12884902035' groupId='17179869480' alias='rest-c'/></invite></invites></listInvitedUsersResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/groupinvite?groupid={groupid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /groupinvite <a id="postv1groupinvite"></a>

**Invite a user to a group**

Invites an identity to the group. The invitee gets an `invite` message in their
CloudBackend inbox (no e-mail is sent) and joins with
`POST /groupjoinrequests`, whatever the
group's join mode, or declines with
`DELETE /groupinvite`.

- `<user id>`: the identity's user id, or its member id in another group. (A
  `<user>alias</user>` is looked up in the target group, so it can't name a
  non-member.)
- `<comment>` (optional): text shown with the invitation.
- `<validity>` (optional): seconds until the invitation expires; default 120 days.

Needs `write` on the group's `invitations` access list. Inviting the same identity
again is not an error. A banned identity can't be invited (`400 User is member`).

To invite people by e-mail address into a tenant, see
`POST /organizations/{group_id}/users`.

### Request

`POST https://api.cloudbackend.com/v1/groupinvite`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<inviteGroupUser>`

```xml
<inviteGroupUser>
  <group id="{group_id}" />
  <user id="{user_id}" />
  <comment>some invite user comment</comment>
</inviteGroupUser>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Identity invited |
| `400` | Bad Request — `User is member` (X-Error-Code 7013; also for banned identities), `Failed to get group id.`, `Missing user id.` or `Bad user id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to invite users` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024) or `User not found` (7023). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<inviteGroupUserResponse>`

```xml
<inviteGroupUserResponse>OK</inviteGroupUserResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
You are not allowed to invite users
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
curl -X POST "https://api.cloudbackend.com/v1/groupinvite" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<inviteGroupUser>
  <group id="{group_id}" />
  <user id="{user_id}" />
  <comment>some invite user comment</comment>
</inviteGroupUser>'
```

---

## DELETE /groupinvite <a id="deletev1groupinvite"></a>

**Decline a group invitation**

Declines an invitation **made to the caller** for the group in `<group id>`. Only
`<group id>` is read; any `<user>` or `<comment>` element is ignored. There is no call
to withdraw an invitation made to someone else.

### Request

`DELETE https://api.cloudbackend.com/v1/groupinvite`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<rejectInviteGroupUser>`

```xml
<rejectInviteGroupUser>
  <group id="{group_id}" />
</rejectInviteGroupUser>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Invitation declined |
| `400` | Bad Request — `Failed to get group id.` or `Bad group id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller has no open invitation to the group. |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<rejectInviteGroupUserResponse>`

```xml
<rejectInviteGroupUserResponse>OK</rejectInviteGroupUserResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
You must have a standing invitation in order to reject it!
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
curl -X DELETE "https://api.cloudbackend.com/v1/groupinvite" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<rejectInviteGroupUser>
  <group id="{group_id}" />
</rejectInviteGroupUser>'
```

---

## GET /groupjoinrequests <a id="getv1groupjoinrequests"></a>

**List join group requests**

Lists the group's open join requests. `userId` is the requester's user id (use it with
`PUT` and
`DELETE /groupmembership`); `accepted`
is only present on requests that were accepted but not yet completed by the requester.
Needs `read` on the group's `requests` access list. Same data as
`GET /groups/{group_id}/requests`.

Needs `Content-Type: text/xml` or `application/xml`, also on this `GET`.

### Request

`GET https://api.cloudbackend.com/v1/groupjoinrequests`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupid` | query | yes | integer | Group whose open join requests are listed. Missing or `0` gives `400 Bad group id.` |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of join requests. Without requests the response is `<listJoinGroupRequestsResponse><requests></requests></listJoinGroupRequestsResponse>`. |
| `400` | Bad Request — `Bad group id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to list group requests.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listJoinGroupRequestsResponse>`

```xml
<listJoinGroupRequestsResponse><requests><request userId='12884902034' alias='rest-c' date='2026-11-27T13:40:20Z' comment='let me join this review group'/></requests></listJoinGroupRequestsResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/groupjoinrequests?groupid={groupid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /groupjoinrequests <a id="postv1groupjoinrequests"></a>

**Join a group or request membership**

Joins the group or asks to join it, depending on its join mode (see
Joining a group):

- `open` group, or the caller was invited or their request was accepted: the caller
  joins at once and gets the `<group …>` element back (`memberId` and `alias` of the new
  membership, `folderId` the group's home container).
- `review` group: a join request is filed and the response is `Group request accepted`.
  After someone accepts it with
  `PUT /groupmembership`, call this again
  to join.
- `invite` or `closed` group without an invitation: `403 You can not request
  membership in this group`.

Body: `<group id>`; `<alias>` (required), the caller's alias in the group; optional
`<comment>` (shown to whoever reviews the request), `<visibility>` (of the membership:
`public`, the default, `friends`, `private` or `invited`) and `<validity>` (seconds until
a request expires, default 120 days). To join a subgroup the caller must be a member of
its parent. Members get a `joined` (or `joinrequest`) message. When a tenant member joins
a project, the tenant's project welcome e-mail may be sent.

### Request

`POST https://api.cloudbackend.com/v1/groupjoinrequests`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<requestGroupMembership>`

```xml
<requestGroupMembership>
  <group id="{group_id}" />
  <alias>rest-b</alias>
  <comment>let me join</comment>
  <visibility>public</visibility>
</requestGroupMembership>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Joined, or join request filed |
| `400` | Bad Request — `Missing member alias`, an invalid alias (X-Error-Code 7017), or `Failed to get group id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You can not request membership in this group`, `Must be member of parent group` (X-Error-Code 7010), or `You cannot request membership in this group because you are banned`. |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `409` | Conflict — `User already member of group` or `Member alias is taken` (X-Error-Code 7034). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<requestGroupMembershipResponse>`

*Joined (open group, invited or accepted)*

```xml
<requestGroupMembershipResponse><group id='17179869620' parentGroupId='17179869480' memberId='12884902102' folderId='8589935801' driveId='30064771390' name='rest-group' alias='rest-b'/></requestGroupMembershipResponse>
```

*Request filed (review group)*

```xml
<requestGroupMembershipResponse>Group request accepted</requestGroupMembershipResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
You can not request membership in this group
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
curl -X POST "https://api.cloudbackend.com/v1/groupjoinrequests" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<requestGroupMembership>
  <group id="{group_id}" />
  <alias>rest-b</alias>
  <comment>let me join</comment>
  <visibility>public</visibility>
</requestGroupMembership>'
```

---

## PUT /groupmembership <a id="putv1groupmembership"></a>

**Accept join group request**

Accepts an open join request. `<user id>` is the requester's **user id** (as listed by
`GET /groupjoinrequests`); the optional
`<comment>` goes into the `accepted` message the requester gets. Accepting does not add
the member yet: the requester completes it by calling
`POST /groupjoinrequests` again. Needs
`write` on the group's `requests` access list.

This path also answers GET and POST, but they duplicate
`GET /groupjoinrequests` and
`POST /groupjoinrequests` exactly.
Use `/groupjoinrequests` to list pending requests or request membership; use this
path to accept (PUT) or reject (DELETE) one.

### Request

`PUT https://api.cloudbackend.com/v1/groupmembership`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<acceptJoinGroupRequest>`

```xml
<acceptJoinGroupRequest>
  <group id="{group_id}" />
  <user id="{user_id}" />
  <comment>welcome</comment>
</acceptJoinGroupRequest>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Request accepted |
| `400` | Bad Request — `Failed to get group id.`, `Missing user id.` or `Bad user id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to accept group requests.` |
| `404` | Not Found — `Request not found` (X-Error-Code 7026) or `Group not found` (7024). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<acceptJoinGroupRequestResponse>`

```xml
<acceptJoinGroupRequestResponse>OK</acceptJoinGroupRequestResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Request not found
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
curl -X PUT "https://api.cloudbackend.com/v1/groupmembership" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<acceptJoinGroupRequest>
  <group id="{group_id}" />
  <user id="{user_id}" />
  <comment>welcome</comment>
</acceptJoinGroupRequest>'
```

---

## DELETE /groupmembership <a id="deletev1groupmembership"></a>

**Reject group join request**

Rejects and deletes an open join request. `<user id>` is the requester's user id; the
optional `<comment>` goes into the `rejected` message the requester gets. Needs `write`
on the group's `requests` access list.

### Request

`DELETE https://api.cloudbackend.com/v1/groupmembership`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<rejectJoinGroupRequest>`

```xml
<rejectJoinGroupRequest>
  <group id="{group_id}"/>
  <user id="{user_id}"/>
  <comment>sorry</comment>
</rejectJoinGroupRequest>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Request rejected |
| `400` | Bad Request — `Failed to get group id.`, `Missing user id.` or `Bad user id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to reject group requests.` |
| `404` | Not Found — `Request not found` (X-Error-Code 7026) or `Group not found` (7024). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<rejectJoinGroupRequestResponse>`

```xml
<rejectJoinGroupRequestResponse>OK</rejectJoinGroupRequestResponse>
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
curl -X DELETE "https://api.cloudbackend.com/v1/groupmembership" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<rejectJoinGroupRequest>
  <group id="{group_id}"/>
  <user id="{user_id}"/>
  <comment>sorry</comment>
</rejectJoinGroupRequest>'
```

---

## GET /groups/{group_id} <a id="getv1groups"></a>

**Get group info**

Returns group metadata including visibility and application settings. `type` is
`project` for a project (a group directly under a tenant group, see
`POST /groups/{group_id}/subgroups`)
and `group` for any other group. `drive_id` is the group's home drive and
`home_folder_id` its home container. For the root group `parent_group_id` is `0`.

Needs `read` on the group's `subgroups` access list (members have it by default).

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer |  |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Group info |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You don't have rights for this group` (needs `read` on the group's `subgroups` access list). |
| `404` | Not Found — `Group not found` (X-Error-Code 7024), also for role ids. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<groupInfo>`

```xml
<groupInfo parent_group_id='17179869184' group_id='17179869480' drive_id='30064771322' home_folder_id='8589935543' visibility='private' application='open' type='group' />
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /groups/{group_id} <a id="putv1groups"></a>

**Make a group a project**

Changes a group's type. The only change is `type=project`, which makes a group that
sits directly under the tenant group a project; a project can't be changed back to a
group. Sending `type=project` for a group that is already a project repairs the
project's grants (see below) and succeeds.

The field is sent as a form (`Content-Type: application/x-www-form-urlencoded`).

To make a group a project the caller must be owner or administrator of the group or
of its tenant, and needs `write` on the tenant's projects ACL
(`/groups/{tenant_group_id}/projects;acl`). By default the tenant's Owner and
Administrator roles have all rights there and the tenant's `Developer` role has
read/write. The tenant's Owner and Administrator roles then get all rights on every
ACL of the project. `type=group` changes nothing and only needs the right to read the
group.

Returns the group info as for `GET`.

### Request

`PUT https://api.cloudbackend.com/v1/groups/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer |  |

#### Body

`application/x-www-form-urlencoded` (required)

```text
type=project
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The group info after the change |
| `400` | Bad Request |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden |
| `404` | Not Found |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<groupInfo>`

```xml
<groupInfo parent_group_id="{tenant_group_id}" group_id="{group_id}" drive_id="{drive_id}" home_folder_id="{container_id}" visibility="{visibility}" application="{application}" type="project" />
```

#### `400` · text/plain

*No type field*

```text
Missing type argument
```

*type is not project or group*

```text
Invalid type argument
```

*The group is not directly under a tenant group (or is a role or a tenant group)*

```text
Only groups directly under the tenant group can be projects
```

*type=group for a project*

```text
A project can't be changed back to a group
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

*Not owner/administrator, or no write on the tenant's projects ACL*

```text
You are not allowed to make this group a project
```

*type=group without read access to the group*

```text
You don't have rights for this group
```

#### `404` · text/plain

```text
Group not found.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X PUT "https://api.cloudbackend.com/v1/groups/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/x-www-form-urlencoded; charset=utf-8" \
  -d 'type=project'
```

---

## PUT /groupvisibility <a id="putv1groupvisibility"></a>

**Update group visibility**

Sets who can see the group: `public`, `friends`, `private` or `invited`. Private and
hidden groups are left out of group listings (`GET /groupdb`, `POST /querygroup`) for
callers who are not owner or administrator.

Only the group owner may do this (for a project, also the tenant owner and
administrators; an identity may also change its own contacts group).

### Request

`PUT https://api.cloudbackend.com/v1/groupvisibility`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<updateGroupVisibility>`

```xml
<updateGroupVisibility>
  <group id="{group_id}" visibility="private" />
</updateGroupVisibility>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Visibility updated |
| `400` | Bad Request — `Missing group id parameter`, or `Missing group visibility parameter` (also for a value that is not one of the four). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to change visibility on this group.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<updateGroupVisibilityResponse>`

```xml
<updateGroupVisibilityResponse>OK</updateGroupVisibilityResponse>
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
curl -X PUT "https://api.cloudbackend.com/v1/groupvisibility" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<updateGroupVisibility>
  <group id="{group_id}" visibility="private" />
</updateGroupVisibility>'
```

---

## PUT /onlinestatus <a id="putv1onlinestatus"></a>

**Update online status**

Sets the caller's online status in one or more groups: one `<status>` element per group
with `groupId`, `status` (`offline`, `online`, `away`, `busy` or `dnd`) and an optional
`message`. A status expires after 5 minutes (`offline` after one week) unless it is set
again, so clients refresh it periodically. Changes are announced to the group.

### Request

`PUT https://api.cloudbackend.com/v1/onlinestatus`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<updateOnlineStatus>`

```xml
<updateOnlineStatus>
  <status groupId="{group_id}" status="online" message="In a meeting until 3" />
</updateOnlineStatus>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Status updated |
| `400` | Bad Request — `Missing group id.` or `Missing status`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — `You are not a member of group {group_id}`. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<updateOnlineStatusResponse>`

```xml
<updateOnlineStatusResponse>OK</updateOnlineStatusResponse>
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
curl -X PUT "https://api.cloudbackend.com/v1/onlinestatus" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<updateOnlineStatus>
  <status groupId="{group_id}" status="online" message="In a meeting until 3" />
</updateOnlineStatus>'
```

---

## GET /onlinestatus <a id="getv1onlinestatus"></a>

**Get online status**

Returns a group member's online status. `userId` in the response is the member id and
`lastSeen` an Atom time. When the member has no current status, or a parameter is
missing, the response is empty: `<getOnlineStatusResponse></getOnlineStatusResponse>`.
Any authenticated caller may ask.

Needs `Content-Type: text/xml` or `application/xml`, also on this `GET`.

### Request

`GET https://api.cloudbackend.com/v1/onlinestatus`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupid` | query | yes | integer | Group the member belongs to. |
| `memberid` | query | yes | integer | Member id (in `groupid`) of the member whose status is returned. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Online status, or an empty response when there is none |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<getOnlineStatusResponse>`

```xml
<getOnlineStatusResponse><status groupId='17179869620' userId='12884902102' status='online' message='' lastSeen='2026-11-27T13:40:20Z'/></getOnlineStatusResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/onlinestatus?groupid={groupid}&memberid={memberid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /membershipvisibility <a id="putv1membershipvisibility"></a>

**Update membership visibility**

Sets the visibility of the caller's own membership in a group (`public`, `friends`,
`private` or `invited`): who can see that the caller is a member, for example in
`GET /groupmemberships`. For the tenant
group it also updates the caller's user entry, which controls whether the caller shows
up in user searches.

### Request

`PUT https://api.cloudbackend.com/v1/membershipvisibility`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<updateMembershipVisibility>`

```xml
<updateMembershipVisibility>
  <group id="{group_id}" visibility="private" />
</updateMembershipVisibility>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Membership visibility updated |
| `400` | Bad Request — `Missing group id parameter` or `Missing group visibility parameter`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `User not member of specified group.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<updateMembershipVisibilityResponse>`

```xml
<updateMembershipVisibilityResponse>OK</updateMembershipVisibilityResponse>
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
curl -X PUT "https://api.cloudbackend.com/v1/membershipvisibility" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<updateMembershipVisibility>
  <group id="{group_id}" visibility="private" />
</updateMembershipVisibility>'
```

---

## GET /groupbanuser <a id="getv1groupbanuser"></a>

**List banned users**

Lists the identities banned from the group: `id` is the banned member id, `name` the
alias, `bannedBy` the member id of who banned them. Needs `read` on the group's `bans`
access list. Same data as
`GET /groups/{group_id}/bans`.

Needs `Content-Type: text/xml` or `application/xml`, also on this `GET`.

### Request

`GET https://api.cloudbackend.com/v1/groupbanuser`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupid` | query | yes | integer | Group whose banned identities are listed. Missing or `0` gives `400 Bad group id.` |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of banned identities. Without bans the response is `<listBannedUsersResponse><users></users></listBannedUsersResponse>`. |
| `400` | Bad Request — `Bad group id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to list banned users.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listBannedUsersResponse>`

```xml
<listBannedUsersResponse><users><user id='12884902103' name='rest-c' bannedBy='12884902101' bannedDate='2026-11-27T13:40:20Z' bannedReason='some ban reason'/></users></listBannedUsersResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/groupbanuser?groupid={groupid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /groupbanuser <a id="postv1groupbanuser"></a>

**Ban a user from a group**

Removes a member from the group and bans them, so they can't request membership again
or be invited. Also works for an identity that was already kicked.

- `<user>`: the member, by member id (`<user id="…"/>`) or alias (`<user>alias</user>`).
- `<reason>` (required; `<comment>` is used when there is no `<reason>`): shown in the
  ban list and the `banned` message.
- `<validity>` (optional): seconds the ban lasts; default 100 years.

Needs `write` on the group's `bans` access list. The owner can't be banned.

### Request

`POST https://api.cloudbackend.com/v1/groupbanuser`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<banGroupUser>`

```xml
<banGroupUser>
  <group id="{group_id}" />
  <user>rest-c</user>
  <reason>some ban reason</reason>
</banGroupUser>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Member banned |
| `400` | Bad Request — `Failed to get comment parameter.` (no `<reason>` or `<comment>`), `Failed to get member user id or member alias.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to ban users.` or `You can't ban yourself!` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024), `User not found` (7023) or `Member user not found.` (unknown alias). |
| `409` | Conflict — `Group owner cant be banned` (X-Error-Code 7011). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<banGroupUserResponse>`

```xml
<banGroupUserResponse>OK</banGroupUserResponse>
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
curl -X POST "https://api.cloudbackend.com/v1/groupbanuser" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<banGroupUser>
  <group id="{group_id}" />
  <user>rest-c</user>
  <reason>some ban reason</reason>
</banGroupUser>'
```

---

## DELETE /groupbanuser <a id="deletev1groupbanuser"></a>

**Unban a user**

Lifts a ban. `<user id>` is the banned member id (as listed by
`GET /groupbanuser`); `<reason>` and
`<comment>` are ignored. The identity gets an `unbanned` message and may join again;
they are not made a member. Needs `delete` on the group's `bans` access list. Same as
`DELETE /groups/{group_id}/bans/{member_user_id}`.

### Request

`DELETE https://api.cloudbackend.com/v1/groupbanuser`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<unbanGroupUser>`

```xml
<unbanGroupUser>
  <group id="{group_id}" />
  <user id="{member_id}" />
</unbanGroupUser>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Ban lifted |
| `400` | Bad Request — `Missing user id.` or `Bad user id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to unban users.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024) or `User not found` (7023). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<unbanGroupUserResponse>`

```xml
<unbanGroupUserResponse>OK</unbanGroupUserResponse>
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
curl -X DELETE "https://api.cloudbackend.com/v1/groupbanuser" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<unbanGroupUser>
  <group id="{group_id}" />
  <user id="{member_id}" />
</unbanGroupUser>'
```

---

## DELETE /groupkickuser <a id="deletev1groupkickuser"></a>

**Kick a user from a group**

Removes a member from the group. Unlike a ban, the identity may join again.

- `<user>`: the member, by member id (`<user id="…"/>`) or alias (`<user>alias</user>`).
- `<reason>` (required; `<comment>` is used when there is no `<reason>`): sent with the
  `kicked` message.

Needs `delete` on the group's `users` access list. The owner can't be kicked, and
nobody can be kicked from the tenant group.

### Request

`DELETE https://api.cloudbackend.com/v1/groupkickuser`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<kickGroupUser>`

```xml
<kickGroupUser>
  <group id="{group_id}" />
  <user>rest-c</user>
  <reason>inactive</reason>
</kickGroupUser>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Member removed |
| `400` | Bad Request — `Failed to get comment parameter.` (no `<reason>` or `<comment>`), `Failed to get member user id or member alias.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to kick users.` or `You can't kick yourself!` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024), `User not found` (7023) or `Member user not found.` (unknown alias). |
| `409` | Conflict — `Group owner can't be kicked` (X-Error-Code 7011) or `User can't be kicked out of the main group` (7018, tenant group). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<kickGroupUserResponse>`

```xml
<kickGroupUserResponse>OK</kickGroupUserResponse>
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
curl -X DELETE "https://api.cloudbackend.com/v1/groupkickuser" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<kickGroupUser>
  <group id="{group_id}" />
  <user>rest-c</user>
  <reason>inactive</reason>
</kickGroupUser>'
```

---

## GET /groupusers <a id="getv1groupusers"></a>

**List group users**

Lists the group's members: `id` is the member id, `name` the alias. Members with a
`private` membership are only listed to the owner and administrators. Needs `read` on
the group's `users` access list.

Needs `Content-Type: text/xml` or `application/xml`, also on this `GET`.

### Request

`GET https://api.cloudbackend.com/v1/groupusers`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupid` | query | yes | integer | Group whose members are listed. Missing or `0` gives `400 Bad group id.` |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of members |
| `400` | Bad Request — `Bad group id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to list users of this group.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listGroupUsersResponse>`

```xml
<listGroupUsersResponse><users><user id='12884901979' name='testTenantCBE'/><user id='12884902030' name='testtenantcbebuyer'/></users></listGroupUsersResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/groupusers?groupid={groupid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /leavegroup <a id="postv1leavegroup"></a>

**Leave a group**

Removes the caller from the group. The owner can't leave (transfer ownership first with
`PUT /changegroupowner`), and nobody
can leave the tenant group.

### Request

`POST https://api.cloudbackend.com/v1/leavegroup`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<leaveGroup>`

```xml
<leaveGroup>
  <group id="{group_id}" />
</leaveGroup>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Left the group |
| `400` | Bad Request — `Failed to get group id.` or `Bad group id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — `Group not found` (X-Error-Code 7024) or `User not found` (the caller is not a member). |
| `409` | Conflict — `Group owner cannot leave` (X-Error-Code 7011) or `User can't leave main group` (7018). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<leaveGroupResponse>`

```xml
<leaveGroupResponse>OK</leaveGroupResponse>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `409` · text/plain

```text
Group owner cannot leave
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
curl -X POST "https://api.cloudbackend.com/v1/leavegroup" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<leaveGroup>
  <group id="{group_id}" />
</leaveGroup>'
```

---

## POST /associatedinvite <a id="postv1associatedinvite"></a>

**Validate invite key**

Validates an association invitation key and returns details about the invitation:
the inviting identity, the account type (product) offered, and the invitation
message.

This call does not require authentication. The key is read from
`<association><validate key="…"/></association>`. The `Content-Type` is not checked.

The key comes from the invitation e-mail sent by
`POST /users/{user_id}/accounts/invites`.

### Request

`POST https://api.cloudbackend.com/v1/associatedinvite`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<association>`

```xml
<association>
  <validate key="{invite_key}" />
</association>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Invitation found |
| `400` | Bad Request — the body is not well-formed XML |
| `404` | Not Found — `No invitation found`, `Inviting user not found`, or `Account type not found` |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<invitation>`

```xml
<invitation>
  <user username="{username}" name="{firstname} {lastname}"/>
  <account type="LARG" size="1.00 GB"/>
  <message>Welcome aboard!</message>
</invitation>
```

#### `404` · text/plain

```text
No invitation found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/associatedinvite" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<association>
  <validate key="{invite_key}" />
</association>'
```

---

## DELETE /call/{group_id} <a id="deletev1call"></a>

**Proxy DELETE to external API**

Calls an external HTTP API through a proxy definition set up by the tenant owner,
sending an HTTP `DELETE` to the external server unless the body's `<method>` says
otherwise. Behaviour, setup, the request body and variable syntax are identical for
all four methods — see
`GET /call/{group_id}` for the full description.

The request body is required even for `DELETE` (`Content-Type: application/xml`).

### Request

`DELETE https://api.cloudbackend.com/v1/call/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Id of the tenant group that owns the proxy definition and the group key. |

#### Body

`application/xml` (required), root element `<proxy>`

```xml
<proxy name="proxy1name">
  <http-path>/items/42</http-path>
</proxy>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The external call was attempted; see `<curlCode>` and `<serverHttpCode>` for its outcome |
| `400` | Bad Request — invalid proxy name, override not allowed, invalid variable, domain, path, params or header |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller has no read access to the group key of the proxy's service |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<result>`

```xml
<result>
  <curlCode>0</curlCode>
  <serverHttpCode>200</serverHttpCode>
  <dataContentType>application/json</dataContentType>
  <data><![CDATA[{"deleted":true}]]></data>
</result>
```

#### `400` · text/plain

```text
Can't override <variable> 'VARIABLE1'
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
curl -X DELETE "https://api.cloudbackend.com/v1/call/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<proxy name="proxy1name">
  <http-path>/items/42</http-path>
</proxy>'
```

---

## GET /call/{group_id} <a id="getv1call"></a>

**Proxy GET to external API**

Calls an external HTTP API defined by the tenant owner and returns the external
server's response wrapped in XML. Secrets such as API keys stay on the server: they
are stored in a group key and substituted into the outgoing request, never returned
to the caller. `GET`, `POST`, `PUT` and `DELETE` on this path behave identically;
the HTTP method of this call becomes the method of the external request unless the
body's `<method>` element overrides it.

The call is open to logged-in identities and to the public (anonymous) user; access
is decided by the group key ACL (see below).

#### Setup by the tenant owner / admin

1. Add a group key with
   `POST /gkeys/{group_id}` (edit it with
   `PUT /gkeys/{group_id}/{key_id}`). Its
   `<service>` names the service; its `<secret>` holds the secret variables as an
   XML string (escape `&`, `<`, `>` as `&amp;`, `&lt;`, `&gt;`, or use a CDATA
   section):

   ```xml
   <secrets>
     <secret name="THEMOVIEDB_API_KEY" value="..."/>
     <secret name="THEMOVIEDB_ACCESS_TOKEN" value="..."/>
   </secrets>
   ```

2. Give identities and/or groups **read** access to that group key with
   `PUT /gkeys/{group_id}/{key_id};acl`.
   Add the public user id (`0`) to allow anonymous callers. Group owners and admins
   always have access.

3. Upload a proxy definition into the tenant's `/Settings/Proxy/` container as an
   object with the extension `.xdt` or `.cbc`. The object name without extension is
   the proxy name callers use (e.g. `themoviedb.xdt` → `themoviedb`) and must be
   unique per tenant:

   ```xml
   <proxy service="themoviedb" xmlns="https://cloudbackend.com/proxy.xsd">
     <http-domain>https://api.themoviedb.org</http-domain>
     <http-path allow-override="true">/3/search/movie</http-path>
     <http-params>api_key=${THEMOVIEDB_API_KEY}</http-params>
     <http-data></http-data>
     <http-header name="Authorization" value="Bearer ${THEMOVIEDB_ACCESS_TOKEN}"/>
     <http-header name="Accept" value="application/json"/>
     <variable name="LANGUAGE" value="en-US" allow-override="true"/>
   </proxy>
   ```

Elements of the proxy definition (all optional except the `service` attribute):

| Element | Meaning | `allow-override` default | Secrets allowed |
|---|---|---|---|
| `service` attribute | Must equal the `<service>` of a group key. | — | — |
| `<http-domain>` | Scheme and host, e.g. `https://api.example.com`. If missing, the caller must supply it. Keep it fixed (no override) so callers cannot redirect requests to an arbitrary host. | `false` | no |
| `<http-path>` | Path appended to the domain. Must not contain `?` or `&`. | `true` | no |
| `<http-params>` | URL-encoded query string, e.g. `a=123&b=x%20z`. Callers can always add more with `<http-append-params>`. | `false` | yes |
| `<http-data>` | Request body sent to the server. Also send a `Content-Type` `<http-header>`. | `false` | no |
| `<http-header name value>` | HTTP header; any number. | `false` | yes |
| `<variable name value>` | Non-secret variable usable in the other elements and in the caller's XML; any number. Never store secrets here. | `false` | no |

`allow-override="true"` lets the caller replace the value; if it is `false`, a
caller that sends the element gets 400 `Can't override <…>`.

#### Request body

The `<proxy>` body's `name` attribute is the proxy name. All other elements are
optional and override or extend the definition:

- `<method>` — `GET`, `POST`, `PUT` or `DELETE` (upper case) for the external call.
- `<http-domain>`, `<http-path>`, `<http-params>`, `<http-data>` — replace the
  defined value (only if overriding is allowed).
- `<http-append-params>` — appended to the query string with `&`; always allowed.
- `<http-header name value>`, `<variable name value>` — add new headers/variables
  or replace overridable ones.
- `result-cdata` attribute on `<proxy>` (default `true`) — set to `false` to get
  `<data>` XML-escaped instead of wrapped in a CDATA section.

#### Variables

`${NAME}` references a variable or secret; `${func2,func1:NAME}` transforms the value
first, right to left (`func2(func1(NAME))`). Supported functions: `json` and
`jsond` (escape for a double-quoted JSON string), `jsons` (single-quoted JSON5
string) and `urlenc` (percent-encode). `${$}` produces a literal `$`. Example: with
`NAME` = `Double quote " in string`, `"${json:NAME}"` becomes
`"Double quote \" in string"`. Secrets may be used only in `<http-header>` and
`<http-params>`/`<http-append-params>`; anywhere else an unknown name returns 400
`Invalid variable name '…'`.

#### Response

The status is 200 whenever the request was attempted, even if the external server
failed. `<curlCode>` is `0` on success or a curl error code (e.g. `7` when the
connection was refused — connections to private, loopback and other reserved IPv4 addresses and to any IPv6 address are
always refused); `<serverHttpCode>` is the external HTTP status (`0` if no
response); `<dataContentType>` and `<data>` carry the external response.

### Request

`GET https://api.cloudbackend.com/v1/call/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Id of the tenant group that owns the proxy definition and the group key. |

#### Body

`application/xml` (required), root element `<proxy>`

*Call a proxy with its defaults*

```xml
<proxy name="proxy2name">
</proxy>
```

*Override domain, append params and add a variable*

```xml
<proxy name="proxy2name">
  <http-domain>https://www.github.com</http-domain>
  <http-append-params>xyxy=${urlenc:NEW-VARIABLE1}&amp;yxyx=${urlenc:NEW-VARIABLE2}</http-append-params>
  <variable name="NEW-VARIABLE1" value="a b c"/>
  <variable name="NEW-VARIABLE2" value="1 2 3"/>
</proxy>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The external call was attempted; see `<curlCode>` and `<serverHttpCode>` for its outcome |
| `400` | Bad Request — e.g. `Invalid proxy name`, `No such proxy name`, `Invalid <method> value`, `Can't override <http-domain>`, `Invalid variable name '…'`, `Invalid variable function '…'`, `Invalid domain`, `Scheme must be http:// or https://`, `Use <http-params> or <http-append-params> to add query parameters`, `Invalid http header`, `{element}: Missing name attribute`, `{element}: Missing value attribute`, `Can't override <variable> '…'`, `Invalid path`, `Invalid params`, `Invalid url` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller has no read access to the group key of the proxy's service |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<result>`

*External server answered*

```xml
<result>
  <curlCode>0</curlCode>
  <serverHttpCode>200</serverHttpCode>
  <dataContentType>text/html; charset=utf-8</dataContentType>
  <data><![CDATA[<!DOCTYPE html>...]]></data>
</result>
```

*Connection refused (e.g. a private address)*

```xml
<result>
  <curlCode>7</curlCode>
  <serverHttpCode>0</serverHttpCode>
  <dataContentType>text/plain</dataContentType>
  <data />
</result>
```

#### `400` · text/plain

```text
No such proxy name
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
Forbidden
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
curl -X GET "https://api.cloudbackend.com/v1/call/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<proxy name="proxy2name">
</proxy>'
```

---

## POST /call/{group_id} <a id="postv1call"></a>

**Proxy POST to external API**

Calls an external HTTP API through a proxy definition set up by the tenant owner,
sending an HTTP `POST` to the external server unless the body's `<method>` says
otherwise. The external request body comes from `<http-data>` (in the definition,
or from the caller if overriding is allowed). Behaviour, setup, the request body and
variable syntax are identical for all four methods — see
`GET /call/{group_id}` for the full description.

### Request

`POST https://api.cloudbackend.com/v1/call/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Id of the tenant group that owns the proxy definition and the group key. |

#### Body

`application/xml` (required), root element `<proxy>`

```xml
<proxy name="proxy2name">
  <http-header name="Content-Type" value="application/json"/>
  <http-data>{"query": "${json:SEARCH}"}</http-data>
  <variable name="SEARCH" value="some text"/>
</proxy>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The external call was attempted; see `<curlCode>` and `<serverHttpCode>` for its outcome |
| `400` | Bad Request — invalid proxy name, override not allowed, invalid variable, domain, path, params or header |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller has no read access to the group key of the proxy's service |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<result>`

```xml
<result>
  <curlCode>0</curlCode>
  <serverHttpCode>201</serverHttpCode>
  <dataContentType>application/json</dataContentType>
  <data><![CDATA[{"id":123}]]></data>
</result>
```

#### `400` · text/plain

```text
Can't override <variable> 'VARIABLE1'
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
curl -X POST "https://api.cloudbackend.com/v1/call/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<proxy name="proxy2name">
  <http-header name="Content-Type" value="application/json"/>
  <http-data>{"query": "${json:SEARCH}"}</http-data>
  <variable name="SEARCH" value="some text"/>
</proxy>'
```

---

## PUT /call/{group_id} <a id="putv1call"></a>

**Proxy PUT to external API**

Calls an external HTTP API through a proxy definition set up by the tenant owner,
sending an HTTP `PUT` to the external server unless the body's `<method>` says
otherwise. Behaviour, setup, the request body and variable syntax are identical for
all four methods — see
`GET /call/{group_id}` for the full description.

### Request

`PUT https://api.cloudbackend.com/v1/call/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Id of the tenant group that owns the proxy definition and the group key. |

#### Body

`application/xml` (required), root element `<proxy>`

```xml
<proxy name="proxy2name">
  <http-path>/items/42</http-path>
  <http-header name="Content-Type" value="application/json"/>
  <http-data>{"title": "${json:TITLE}"}</http-data>
  <variable name="TITLE" value="New title"/>
</proxy>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The external call was attempted; see `<curlCode>` and `<serverHttpCode>` for its outcome |
| `400` | Bad Request — e.g. `Invalid <method> value` (the value must be upper case), or an override that is not allowed |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller has no read access to the group key of the proxy's service |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<result>`

```xml
<result>
  <curlCode>0</curlCode>
  <serverHttpCode>200</serverHttpCode>
  <dataContentType>application/json</dataContentType>
  <data><![CDATA[{"updated":true}]]></data>
</result>
```

#### `400` · text/plain

```text
Invalid <method> value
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
curl -X PUT "https://api.cloudbackend.com/v1/call/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<proxy name="proxy2name">
  <http-path>/items/42</http-path>
  <http-header name="Content-Type" value="application/json"/>
  <http-data>{"title": "${json:TITLE}"}</http-data>
  <variable name="TITLE" value="New title"/>
</proxy>'
```

---

## GET /groups/{group_id}/bans <a id="getv1groupsbans"></a>

**List banned users**

Lists the members banned from the group. Each `<user>` gives the banned member id
(`id`), its alias in the group (`name`), the member who banned it (`bannedBy`), when
(`bannedDate`, Atom time) and why (`bannedReason`). An empty list is returned as
`<users></users>`.

The caller needs `read` on the group's bans ACL (`/groups/{group_id}/bans;acl`). Same
data as `GET /groupbanuser`.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/bans`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Banned members |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to list banned users.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<users>`

```xml
<users><user id='{member_id}' name='{alias}' bannedBy='{banned_by_member_id}' bannedDate='2024-03-05T07:11:00Z' bannedReason='{reason}'/></users>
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/bans" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /groups/{group_id}/bans/{member_user_id} <a id="deletev1groupsbans"></a>

**Remove a ban**

Lifts a ban, like `DELETE /groupbanuser`.
The identity gets an `unbanned` message and may join again; it is not made a member.
Lifting a ban that does not exist also answers `204`. Needs `delete` on the group's
bans ACL.

### Request

`DELETE https://api.cloudbackend.com/v1/groups/{group_id}/bans/{member_user_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group id. |
| `member_user_id` | path | yes | integer | Member id of the banned identity (`id` in the ban list). |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Ban lifted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to unban users.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024) or `User not found` (7023). |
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
curl -X DELETE "https://api.cloudbackend.com/v1/groups/{group_id}/bans/{member_user_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /groups/{group_id}/bans;acl <a id="getv1groupsbansacl"></a>

**Get bans ACL**

Returns the access control list (ACL) of the group's ban list: `read` lets an identity list banned members (`GET /groups/{group_id}/bans`, `GET /groupbanuser`), `write` ban members (`POST /groupbanuser`) and `delete` lift bans.

Reading the ACL requires `read` on it (for a project, the tenant owner and administrators may always read it); otherwise `403` ("Access denied.").

The ACL is an `<acl>` element with one `<user id>` entry per identity and one
`<group id>` entry per group or role, each with the flags `read`, `write`, `delete` and
`changeACL` (`1` or `0`). The `tag` attribute is the ACL's ETag.

The same tag is returned in the `ETag` response header. Send it in `If-None-Match` to get `304 Not Modified` (no body) when the ACL is unchanged, and in `If-Match` when changing the ACL with PUT.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/bans;acl`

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
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/bans;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /groups/{group_id}/bans;acl <a id="putv1groupsbansacl"></a>

**Modify bans ACL**

Replaces the access control list (ACL) of the group's ban list: `read` lets an identity list banned members (`GET /groups/{group_id}/bans`, `GET /groupbanuser`), `write` ban members (`POST /groupbanuser`) and `delete` lift bans.

Send the complete new ACL as an `<acl>` document (same format as GET returns) and the current ETag in the `If-Match` header. Entries left out lose all rights; flags left out are `0`. At least one entry must have `changeACL="1"`. If the body carries a `tag` attribute it must equal `If-Match`.

Only identities that have `changeACL` in the current ACL, or that are in the group's Owner role, may change it (otherwise `403 Forbidden`). After a change, a `groupbansaclchanged` notification is sent to all members of the group.

If the ACL changed since the ETag was read, the call fails with `412 Precondition Failed`. On success the response is `204 No Content` and the `ETag` header carries the tag of the new ACL.

### Request

`PUT https://api.cloudbackend.com/v1/groups/{group_id}/bans;acl`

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
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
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
curl -X PUT "https://api.cloudbackend.com/v1/groups/{group_id}/bans;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<acl tag="0RS3rszoFPWIfhVBPHSjL0czPXQ">
  <user id="{user_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>'
```

---

## GET /groups/{group_id}/invitations <a id="getv1groupsinvitations"></a>

**List group invitations**

Lists the group's open invitations, like
`GET /groupinvite`: `inviterId` is the
inviter's member id, `date` the Atom time of the invitation, and `<user>` the invitee's
member id, group and alias. Without invitations the response is `<invites></invites>`.
Needs `read` on the group's invitations ACL.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/invitations`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Open invitations |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to list group invites.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<invites>`

```xml
<invites><invite inviterId='12884902101' comment='some invite user comment' date='2026-11-27T13:40:20Z'><user memberId='12884902035' groupId='17179869480' alias='rest-c'/></invite></invites>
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/invitations" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /groups/{group_id}/invitations;acl <a id="getv1groupsinvitationsacl"></a>

**Get invitations ACL**

Returns the access control list (ACL) of the group's invitations: `read` lets an identity list invitations, `write` invite identities (`POST /groupinvite`) and `delete` delete e-mail invitations (`DELETE /organizations/{group_id}/users/{user}`).

Reading the ACL requires `read` on it (for a project, the tenant owner and administrators may always read it); otherwise `403` ("Access denied.").

The ACL is an `<acl>` element with one `<user id>` entry per identity and one
`<group id>` entry per group or role, each with the flags `read`, `write`, `delete` and
`changeACL` (`1` or `0`). The `tag` attribute is the ACL's ETag.

The same tag is returned in the `ETag` response header. Send it in `If-None-Match` to get `304 Not Modified` (no body) when the ACL is unchanged, and in `If-Match` when changing the ACL with PUT.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/invitations;acl`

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
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/invitations;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /groups/{group_id}/invitations;acl <a id="putv1groupsinvitationsacl"></a>

**Modify invitations ACL**

Replaces the access control list (ACL) of the group's invitations: `read` lets an identity list invitations, `write` invite identities (`POST /groupinvite`) and `delete` delete e-mail invitations (`DELETE /organizations/{group_id}/users/{user}`).

Send the complete new ACL as an `<acl>` document (same format as GET returns) and the current ETag in the `If-Match` header. Entries left out lose all rights; flags left out are `0`. At least one entry must have `changeACL="1"`. If the body carries a `tag` attribute it must equal `If-Match`.

Only identities that have `changeACL` in the current ACL, or that are in the group's Owner role, may change it (otherwise `403 Forbidden`). After a change, a `groupinvitationsaclchanged` notification is sent to all members of the group.

If the ACL changed since the ETag was read, the call fails with `412 Precondition Failed`. On success the response is `204 No Content` and the `ETag` header carries the tag of the new ACL.

### Request

`PUT https://api.cloudbackend.com/v1/groups/{group_id}/invitations;acl`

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
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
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
curl -X PUT "https://api.cloudbackend.com/v1/groups/{group_id}/invitations;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<acl tag="0RS3rszoFPWIfhVBPHSjL0czPXQ">
  <user id="{user_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>'
```

---

## DELETE /groups/{group_id}/purge <a id="deletev1groupspurge"></a>

**Purge deleted data of the tenant (alias)**

Same operation as
`DELETE /objects/purge`, with the same
query parameters (`folders`, `documents`, `users`, `forgotten_users`, `before`):
permanently removes already-deleted containers, objects and identities of the
**caller's tenant**. `{group_id}` is ignored. This cannot be undone.

Only the owner or an administrator of the tenant may call it (otherwise
`400 Not owner or admin of tenant`), and the tenant must be partitioned (otherwise
`400 Must be a partitioned tenant`). Returns `204 No Content`.

### Request

`DELETE https://api.cloudbackend.com/v1/groups/{group_id}/purge`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Ignored; the caller's tenant is purged. |
| `folders` | query | no | boolean · default `True` | Purge deleted containers. Default `true`. |
| `documents` | query | no | boolean · default `True` | Purge deleted objects. Default `true`. |
| `users` | query | no | boolean · default `True` | Purge the content and metadata of deleted identities. Default `true`. |
| `forgotten_users` | query | no | boolean · default `False` | When `true`, only deleted identities whose user name starts with `forgotten_` are purged. Default `false`. |
| `before` | query | no | integer | Unix time in seconds; only items deleted before this time are purged. Default is the current time. |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Deleted data purged |
| `400` | Bad Request — `Not owner or admin of tenant` or `Must be a partitioned tenant`. |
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
curl -X DELETE "https://api.cloudbackend.com/v1/groups/{group_id}/purge" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /groups/{group_id}/requests <a id="getv1groupsrequests"></a>

**List group requests**

Lists the group's open join requests, like
`GET /groupjoinrequests`: `userId` is the
requester's user id, `date` the Atom time of the request, and `accepted` (only present
on accepted requests that the requester has not completed yet) the time it was
accepted. Without requests the response is `<requests></requests>`. Needs `read` on the
group's requests ACL.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/requests`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Open join requests |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to list group requests.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<requests>`

```xml
<requests><request userId='12884902034' alias='rest-c' date='2026-11-27T13:40:20Z' comment='let me join this review group'/></requests>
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/requests" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /groups/{group_id}/requests;acl <a id="getv1groupsrequestsacl"></a>

**Get requests ACL**

Returns the access control list (ACL) of the group's membership requests: `read` lets an identity list join requests, `write` accept or reject them (`PUT` and `DELETE /groupmembership`).

Reading the ACL requires `read` on it (for a project, the tenant owner and administrators may always read it); otherwise `403` ("Access denied.").

The ACL is an `<acl>` element with one `<user id>` entry per identity and one
`<group id>` entry per group or role, each with the flags `read`, `write`, `delete` and
`changeACL` (`1` or `0`). The `tag` attribute is the ACL's ETag.

The same tag is returned in the `ETag` response header. Send it in `If-None-Match` to get `304 Not Modified` (no body) when the ACL is unchanged, and in `If-Match` when changing the ACL with PUT.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/requests;acl`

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
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/requests;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /groups/{group_id}/requests;acl <a id="putv1groupsrequestsacl"></a>

**Modify requests ACL**

Replaces the access control list (ACL) of the group's membership requests: `read` lets an identity list join requests, `write` accept or reject them (`PUT` and `DELETE /groupmembership`).

Send the complete new ACL as an `<acl>` document (same format as GET returns) and the current ETag in the `If-Match` header. Entries left out lose all rights; flags left out are `0`. At least one entry must have `changeACL="1"`. If the body carries a `tag` attribute it must equal `If-Match`.

Only identities that have `changeACL` in the current ACL, or that are in the group's Owner role, may change it (otherwise `403 Forbidden`). After a change, a `grouprequestsaclchanged` notification is sent to all members of the group.

If the ACL changed since the ETag was read, the call fails with `412 Precondition Failed`. On success the response is `204 No Content` and the `ETag` header carries the tag of the new ACL.

### Request

`PUT https://api.cloudbackend.com/v1/groups/{group_id}/requests;acl`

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
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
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
curl -X PUT "https://api.cloudbackend.com/v1/groups/{group_id}/requests;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<acl tag="0RS3rszoFPWIfhVBPHSjL0czPXQ">
  <user id="{user_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>'
```

---

## POST /groups/{group_id}/roles <a id="postv1groupsroles"></a>

**Create a role**

Creates a custom role in the group. The role name is sent as a form field `name`
(`Content-Type: application/x-www-form-urlencoded`); it must not be empty and must be
unique within the group.

The caller needs `write` on the group's roles ACL (`/groups/{group_id}/roles;acl`). The
new role gets that ACL as its own role ACL, and all group members are notified.
Returns the new role as a `<group>` element with `role='Custom'`.

### Request

`POST https://api.cloudbackend.com/v1/groups/{group_id}/roles`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group id. |

#### Body

`application/x-www-form-urlencoded` (required)

```text
name=new-role
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The created role |
| `400` | Bad Request — `Missing or empty name argument`, or an invalid name (X-Error-Code 7017). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to create roles.` |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `409` | Conflict — `Duplicate role.` (X-Error-Code 7033). |
| `415` | Unsupported Media Type — the body is not `application/x-www-form-urlencoded`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<group>`

```xml
<group id='{role_id}' name='new-role' role='Custom'/>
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
curl -X POST "https://api.cloudbackend.com/v1/groups/{group_id}/roles" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/x-www-form-urlencoded; charset=utf-8" \
  -d 'name=new-role'
```

---

## GET /groups/{group_id}/roles/{role_id};acl <a id="getv1groupsroleacl"></a>

**Get role ACL**

Returns the access control list (ACL) of one role of the group: `read` lets an identity list the role's members (`GET /rolemember`; not used for the Owner role), `write` add members to the role and `delete` remove them (`POST` and `DELETE /rolemember`). A new role starts with a copy of the group's roles ACL (`/groups/{group_id}/roles;acl`).

Reading the ACL requires `read` on it (for a project, the tenant owner and administrators may always read it); otherwise `403` ("Access denied.").

The ACL is an `<acl>` element with one `<user id>` entry per identity and one
`<group id>` entry per group or role, each with the flags `read`, `write`, `delete` and
`changeACL` (`1` or `0`). The `tag` attribute is the ACL's ETag.

The same tag is returned in the `ETag` response header. Send it in `If-None-Match` to get `304 Not Modified` (no body) when the ACL is unchanged, and in `If-Match` when changing the ACL with PUT.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/roles/{role_id};acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group id. |
| `role_id` | path | yes | integer | Id of the role (roles are groups). |
| `If-None-Match` | header | no | string | ETag from an earlier GET; if it still matches, the server answers `304 Not Modified`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The ACL |
| `304` | Not Modified — `If-None-Match` equals the current ETag. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (the caller may not read this ACL). |
| `404` | Not Found — `Group not found` or `Role not found` (X-Error-Code 7024). |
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/roles/{role_id};acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /groups/{group_id}/roles/{role_id};acl <a id="putv1groupsroleacl"></a>

**Modify role ACL**

Replaces the access control list (ACL) of one role of the group: `read` lets an identity list the role's members (`GET /rolemember`; not used for the Owner role), `write` add members to the role and `delete` remove them (`POST` and `DELETE /rolemember`). A new role starts with a copy of the group's roles ACL (`/groups/{group_id}/roles;acl`).

Send the complete new ACL as an `<acl>` document (same format as GET returns) and the current ETag in the `If-Match` header. Entries left out lose all rights; flags left out are `0`. At least one entry must have `changeACL="1"`. If the body carries a `tag` attribute it must equal `If-Match`.

Only identities that have `changeACL` in the current ACL, or that are in the group's Owner role, may change it (otherwise `403 Forbidden`).

If the ACL changed since the ETag was read, the call fails with `412 Precondition Failed`. On success the response is `204 No Content` and the `ETag` header carries the tag of the new ACL.

### Request

`PUT https://api.cloudbackend.com/v1/groups/{group_id}/roles/{role_id};acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Group id. |
| `role_id` | path | yes | integer | Id of the role (roles are groups). |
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
| `404` | Not Found — `Group not found` or `Role not found` (X-Error-Code 7024). |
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
curl -X PUT "https://api.cloudbackend.com/v1/groups/{group_id}/roles/{role_id};acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<acl tag="0RS3rszoFPWIfhVBPHSjL0czPXQ">
  <user id="{user_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>'
```

---

## GET /groups/{group_id}/roles;acl <a id="getv1groupsrolesacl"></a>

**Get roles ACL**

Returns the access control list (ACL) of the group's roles: `read` lets an identity list roles and other members' roles, `write` create roles (`POST /role`, `POST /groups/{group_id}/roles`) and `delete` delete roles; new roles get this ACL as their initial role ACL.

Reading the ACL requires `read` on it (for a project, the tenant owner and administrators may always read it); otherwise `403` ("Access denied.").

The ACL is an `<acl>` element with one `<user id>` entry per identity and one
`<group id>` entry per group or role, each with the flags `read`, `write`, `delete` and
`changeACL` (`1` or `0`). The `tag` attribute is the ACL's ETag.

The same tag is returned in the `ETag` response header. Send it in `If-None-Match` to get `304 Not Modified` (no body) when the ACL is unchanged, and in `If-Match` when changing the ACL with PUT.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/roles;acl`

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
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/roles;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /groups/{group_id}/roles;acl <a id="putv1groupsrolesacl"></a>

**Modify roles ACL**

Replaces the access control list (ACL) of the group's roles: `read` lets an identity list roles and other members' roles, `write` create roles (`POST /role`, `POST /groups/{group_id}/roles`) and `delete` delete roles; new roles get this ACL as their initial role ACL.

Send the complete new ACL as an `<acl>` document (same format as GET returns) and the current ETag in the `If-Match` header. Entries left out lose all rights; flags left out are `0`. At least one entry must have `changeACL="1"`. If the body carries a `tag` attribute it must equal `If-Match`.

Only identities that have `changeACL` in the current ACL, or that are in the group's Owner role, may change it (otherwise `403 Forbidden`). After a change, a `grouprolesaclchanged` notification is sent to all members of the group.

If the ACL changed since the ETag was read, the call fails with `412 Precondition Failed`. On success the response is `204 No Content` and the `ETag` header carries the tag of the new ACL.

### Request

`PUT https://api.cloudbackend.com/v1/groups/{group_id}/roles;acl`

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
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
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
curl -X PUT "https://api.cloudbackend.com/v1/groups/{group_id}/roles;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<acl tag="0RS3rszoFPWIfhVBPHSjL0czPXQ">
  <user id="{user_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>'
```

---

## GET /groups/{group_id}/subgroups <a id="getv1groupssubgroups"></a>

**List group tree**

Returns the tree of all groups the logged-in identity belongs to, as nested `<group>`
elements under `<groups>`. Note that `{group_id}` is not used: the result is the same
for any group id.

Each group carries `id`, `memberId` (the caller's member id in it), `driveId`,
`folderId` (the group's root container — this response keeps the internal attribute
name), `name` and `alias` (the caller's alias); `owner="true"` marks groups the
caller owns, `tenantgroup="true"` marks tenant groups and `type="project"` marks
projects. Role entries appear as child `<group id role>` elements (`Owner`,
`Administrator`, ...). The root of the tree is the `cbe` group.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/subgroups`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Any group id (ignored). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The caller's group tree |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<groups>`

```xml
<groups>
  <group id="{root_group_id}" name="cbe">
    <group id="{tenant_group_id}" memberId="{member_id}" driveId="{drive_id}" folderId="{container_id}" name="{tenant_name}" alias="{alias}" owner="true" tenantgroup="true">
      <group id="{group_id}" memberId="{member_id}" driveId="{drive_id}" folderId="{container_id}" name="{group_name}" alias="covOwner" owner="true">
        <group id="{owner_role_id}" role="Owner" />
        <group id="{admin_role_id}" role="Administrator" />
      </group>
      <group id="{owner_role_id}" role="Owner" />
      <group id="{admin_role_id}" role="Administrator" />
    </group>
  </group>
</groups>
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/subgroups" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /groups/{group_id}/subgroups <a id="postv1groupssubgroups"></a>

**Create a subgroup**

Creates a subgroup of `{group_id}` with the caller as owner. The fields are sent as a
form (`Content-Type: application/x-www-form-urlencoded`):

- `name` (required) — name of the new group, unique among the parent's subgroups.
- `alias` (required) — the caller's alias in the new group.
- `application` (optional) — how identities join: `open` (default), `invite`, `review`
  or `closed`.
- `visibility` (optional) — `public` (default), `friends`, `private` or `invited`.
- `type` (optional) — `group` (default) or `project`.

**Projects.** With `type=project` the new group is a project of the tenant. A project
can only be created directly under a tenant group, so `{group_id}` must be the tenant
group. Instead of `write` on the subgroups ACL, the caller needs `write` on the
tenant's projects ACL (`/groups/{tenant_group_id}/projects;acl`); by default the
tenant's Owner and Administrator roles have all rights there and the tenant's
`Developer` role has read/write. The tenant's Owner and Administrator roles get all
rights on every ACL of the new project, so they can administer it like its own owner
and administrators. Projects count toward the tenant's group limit. An existing group
directly under the tenant group can be made a project with
`PUT /groups/{group_id}`.

For any other group the caller needs `write` on the parent's subgroups ACL. Returns
the new group with its drive, root container (`folderId`), the caller's member id and
alias, and its Owner and Administrator roles; a project also has `type='project'`.

### Request

`POST https://api.cloudbackend.com/v1/groups/{group_id}/subgroups`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Parent group id. For `type=project`, the tenant group. |

#### Body

`application/x-www-form-urlencoded` (required)

*A group*

```text
name=new-group&alias=my-alias&application=open
```

*A project under the tenant group*

```text
name=new-project&alias=my-alias&type=project
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The created group |
| `400` | Bad Request — `name` or `alias` missing, invalid `application`, `visibility` or `type`, the root group as parent, `type=project` under a group that is not a tenant group, or the tenant's group limit reached. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not create groups under this parent, or (with `type=project`) has no `write` on the tenant's projects ACL. |
| `409` | Conflict — the parent already has a group with that name. |
| `415` | Unsupported Media Type — the body is not `application/x-www-form-urlencoded`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<group>`

*A group*

```xml
<group id='{group_id}' driveId='{drive_id}' folderId='{container_id}' name='new-group' memberId='{member_id}' alias='my-alias'>
  <group id='{owner_role_id}' role='Owner' />
  <group id='{admin_role_id}' role='Administrator' />
</group>
```

*A project*

```xml
<group id='{group_id}' driveId='{drive_id}' folderId='{container_id}' name='new-project' memberId='{member_id}' alias='my-alias' type='project'>
  <group id='{owner_role_id}' role='Owner' />
  <group id='{admin_role_id}' role='Administrator' />
</group>
```

#### `400` · text/plain

*type is not group or project*

```text
Invalid type argument
```

*type=project and {group_id} is not a tenant group*

```text
Projects can only be created directly under the tenant group
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

*No write on the parent's subgroups ACL*

```text
You are not allowed to create groups on this level.
```

*No write on the tenant's projects ACL*

```text
You are not allowed to create projects
```

#### `409` · text/plain

```text
There is already a group with that name.
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/groups/{group_id}/subgroups" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/x-www-form-urlencoded; charset=utf-8" \
  -d 'name=new-group&alias=my-alias&application=open'
```

---

## GET /groups/{group_id}/subgroups;acl <a id="getv1groupssubgroupsacl"></a>

**Get subgroups ACL**

Returns the access control list (ACL) of the group's subgroups: `read` lets an identity see the group's info and list and query its subgroups (`GET /groups/{group_id}`, `GET /groupdb`, `POST /querygroup`), `write` create or rename subgroups and `delete` remove them.

Reading the ACL requires `read` on it (for a project, the tenant owner and administrators may always read it); otherwise `403` ("Access denied.").

The ACL is an `<acl>` element with one `<user id>` entry per identity and one
`<group id>` entry per group or role, each with the flags `read`, `write`, `delete` and
`changeACL` (`1` or `0`). The `tag` attribute is the ACL's ETag.

The same tag is returned in the `ETag` response header. Send it in `If-None-Match` to get `304 Not Modified` (no body) when the ACL is unchanged, and in `If-Match` when changing the ACL with PUT.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/subgroups;acl`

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
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/subgroups;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /groups/{group_id}/subgroups;acl <a id="putv1groupssubgroupsacl"></a>

**Modify subgroups ACL**

Replaces the access control list (ACL) of the group's subgroups: `read` lets an identity see the group's info and list and query its subgroups (`GET /groups/{group_id}`, `GET /groupdb`, `POST /querygroup`), `write` create or rename subgroups and `delete` remove them.

Send the complete new ACL as an `<acl>` document (same format as GET returns) and the current ETag in the `If-Match` header. Entries left out lose all rights; flags left out are `0`. At least one entry must have `changeACL="1"`. If the body carries a `tag` attribute it must equal `If-Match`.

Only identities that have `changeACL` in the current ACL, or that are in the group's Owner role, may change it (otherwise `403 Forbidden`). After a change, a `groupsubgroupsaclchanged` notification is sent to all members of the group.

If the ACL changed since the ETag was read, the call fails with `412 Precondition Failed`. On success the response is `204 No Content` and the `ETag` header carries the tag of the new ACL.

### Request

`PUT https://api.cloudbackend.com/v1/groups/{group_id}/subgroups;acl`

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
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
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
curl -X PUT "https://api.cloudbackend.com/v1/groups/{group_id}/subgroups;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<acl tag="0RS3rszoFPWIfhVBPHSjL0czPXQ">
  <user id="{user_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>'
```

---

## GET /groups/{group_id}/users;acl <a id="getv1groupsusersacl"></a>

**Get users ACL**

Returns the access control list (ACL) of the group's member list: `read` lets an identity list members (`GET /groupusers`), `write` join the group when it is `open` and `delete` kick members (`DELETE /groupkickuser`).

Reading the ACL requires `read` on it (for a project, the tenant owner and administrators may always read it); otherwise `403` ("Access denied.").

The ACL is an `<acl>` element with one `<user id>` entry per identity and one
`<group id>` entry per group or role, each with the flags `read`, `write`, `delete` and
`changeACL` (`1` or `0`). The `tag` attribute is the ACL's ETag.

The same tag is returned in the `ETag` response header. Send it in `If-None-Match` to get `304 Not Modified` (no body) when the ACL is unchanged, and in `If-Match` when changing the ACL with PUT.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/users;acl`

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
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/users;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /groups/{group_id}/users;acl <a id="putv1groupsusersacl"></a>

**Modify users ACL**

Replaces the access control list (ACL) of the group's member list: `read` lets an identity list members (`GET /groupusers`), `write` join the group when it is `open` and `delete` kick members (`DELETE /groupkickuser`).

Send the complete new ACL as an `<acl>` document (same format as GET returns) and the current ETag in the `If-Match` header. Entries left out lose all rights; flags left out are `0`. At least one entry must have `changeACL="1"`. If the body carries a `tag` attribute it must equal `If-Match`.

Only identities that have `changeACL` in the current ACL, or that are in the group's Owner role, may change it (otherwise `403 Forbidden`). After a change, a `groupusersaclchanged` notification is sent to all members of the group.

If the ACL changed since the ETag was read, the call fails with `412 Precondition Failed`. On success the response is `204 No Content` and the `ETag` header carries the tag of the new ACL.

### Request

`PUT https://api.cloudbackend.com/v1/groups/{group_id}/users;acl`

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
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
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
curl -X PUT "https://api.cloudbackend.com/v1/groups/{group_id}/users;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<acl tag="0RS3rszoFPWIfhVBPHSjL0czPXQ">
  <user id="{user_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{group_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>'
```

---

## POST /invitationValidation <a id="postv1invitationValidation"></a>

**Validate group invitation key**

Looks up an invitation by its key. When a user has been invited by a group, the invitation
key from the invitation email can be validated with this call before the invitation is
accepted. Requires an authenticated user. Nothing is changed.

#### Request

`<invitation>` with one `<validate key="..."/>` child holding the invitation key.

#### Response attributes of `<invite>`

| Attribute | Description |
|---|---|
| `inviterUserId` | User id of the inviter |
| `inviterGroupId` | Group id of the inviter |
| `email` | Invited email address |
| `invitationKey` | The invitation key |
| `invitedUserId` | User id of the invited user; only present when the invitee already has an account |
| `invitedGroupId` | Group the user is invited to |
| `inviterType` | `group` or `user` |
| `invitedRole` | Role type of the invitation: `community`, `admin`, `custom`, `owner`, `contact`, `contact_role`, `customer` or `sales` |
| `paymentResponsibleId` | Id of the party that pays for the invited user |
| `coupon` | Coupon code; only present when the invitation carries one |
| `productId` | Product (account type) id, `0` if none |
| `inviteDate` | When the invitation was sent |
| `expireDate` | When the invitation expires |
| `productDescription`, `productSize` | Product details; only present when `productId` is not `0` |

### Request

`POST https://api.cloudbackend.com/v1/invitationValidation`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<invitation>`

```xml
<invitation>
  <validate key="92d71e8c4c74602dbbcf26bf5bd05eba"/>
</invitation>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The invitation. |
| `400` | Bad Request — malformed XML (`Malformed XML at line L, column C: …` or `Invalid or incomplete XML in the request.`). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — `Invitation not found`, no invitation with that key. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<invite>`

```xml
<invite inviterUserId='{user_id}' inviterGroupId='{group_id}' email='invitee@example.com' invitationKey='92d71e8c4c74602dbbcf26bf5bd05eba' invitedGroupId='{group_id}' inviterType='group' invitedRole='customer' paymentResponsibleId='{group_id}' productId='0' inviteDate='2025-01-15T09:30:00Z' expireDate='2025-02-14T09:30:00Z'></invite>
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
curl -X POST "https://api.cloudbackend.com/v1/invitationValidation" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<invitation>
  <validate key="92d71e8c4c74602dbbcf26bf5bd05eba"/>
</invitation>'
```

---

## GET /organizations/{group_id} <a id="getv1organizationsid"></a>

**Get organization details**

Returns one organization: a group that has a Customer role and in which the logged-in
identity holds the Owner, Administrator or a custom role.

The `<organization>` element has the same layout as in `GET /organizations`, but only
`id`, `parentGroupId`, `name`, `signupSourceId` and `signupSource` are filled in; the
`<subscription>` and `<limits>` children carry empty or zero values. For a group that
is not a tenant group, `signupSourceId` is `0` and `signupSource` is left out.

### Request

`GET https://api.cloudbackend.com/v1/organizations/{group_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Organization (group) id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The organization |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — no such organization for this caller. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<organization>`

```xml
<organization id="{group_id}" parentGroupId="{parent_group_id}" name='mytenant' signupSourceId="{tenant_id}" signupSource='mytenant'><subscription product='' productId='0' description='' price='0' vat='0' paymentMethod='' nextCharge='0' period='0'/><limits api='0' storage='0' user='0' groups='0'/></organization>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
Group not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/organizations/{group_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /organizations/{group_id}/member/{user_id} <a id="deletev1organizationsmember"></a>

**Delete a tenant user's account**

**Deletes the identity's account**, not just its membership. This is the tenant
owner's or an administrator's way to delete one of the tenant's users. It:

- cancels the user's active subscription, if any;
- marks the user deleted in every group it belongs to and removes its lifestream
  entries;
- deletes the account (the user can no longer log in) and its user database entry;
- sends the tenant's `user.deleted` webhook (`{"user_id":…}`).

The deleted user's data is soft-deleted; it is removed for good by
`DELETE /objects/purge` (`users=true`).
This cannot be undone through the API.

`{group_id}` is ignored: the caller must be the owner or an administrator of the
**user's** tenant. The tenant owner can't be deleted this way (delete the tenant
instead). For a user deleting its own account, see
`GET /users/{user_id}/delete`.

If the subscription can't be cancelled, nothing is deleted but the response is still
`SUCCESS`.

### Request

`DELETE https://api.cloudbackend.com/v1/organizations/{group_id}/member/{user_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Ignored. |
| `user_id` | path | yes | integer | User id of the identity to delete. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Account deleted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden (X-Error-Code 7001) — `Forbidden` (the caller is not owner or administrator of the user's tenant), `Tenant owner user cannot be deleted. Delete the tenant instead.`, or `A tenant owner can't be deleted.` (the user owns a tenant). |
| `404` | Not Found — `User not found` (`{user_id}` is `0`). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
SUCCESS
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
curl -X DELETE "https://api.cloudbackend.com/v1/organizations/{group_id}/member/{user_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /organizations/{group_id}/member/{user_id} <a id="getv1organizationsmember"></a>

**Get organization member**

Lets the tenant owner or an administrator read a user of the tenant: the same
`<userInfo>` as `GET /users/{user_id}`, with the
user's entry (Atom, or `<db:user>` with `?datasrc=datamodel`) and `<logins>` in
`<user>`, then `<locale>` and `<billing>`.

The caller must be owner or administrator of `{group_id}`, which must be a tenant
group, and the user must belong to that tenant; otherwise `403 Forbidden` (also for a
user that does not exist).

### Request

`GET https://api.cloudbackend.com/v1/organizations/{group_id}/member/{user_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `datasrc` | query | no | string · one of `datamodel` | `datamodel` returns the embedded user entry in its data-model form (`<db:user>`) instead of an Atom entry. Lowercase only. |
| `group_id` | path | yes | integer | The tenant group. |
| `user_id` | path | yes | integer | User id of the tenant user. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The user's info |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden` (X-Error-Code 7001). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<userInfo>`

```xml
<userInfo><user><atom:entry xmlns:atom='http://www.w3.org/2005/Atom' xmlns:os='http://a9.com/-/spec/opensearch/1.1/' xmlns:dc='http://xcerion.com/directory.xsd' xmlns:ni='http://xcerion.com/noindex.xsd'>
<atom:title>cbeu1</atom:title>
<atom:published>2024-02-27T05:25:43Z</atom:published>
<atom:updated>1970-01-01T00:00:00Z</atom:updated>
<atom:link rel='alternate' type='application/octet-stream' href='urn:x-i-o-s:users/17179869184/12884901981/1' length='0'/>
<atom:id>mid:12884901981@xios.xcerion.com</atom:id>
<dc:group>17179869184</dc:group>
<dc:user>12884901981</dc:user>
<dc:unique>12884901981</dc:unique>
<atom:author>
<atom:name>John Doe</atom:name>
</atom:author>
<dc:gender></dc:gender>
<dc:country></dc:country>
<ni:profile></ni:profile>
<dc:email>john.doe@example.com</dc:email>
<dc:client>Mobile Web FileExplorer</dc:client>
<dc:display>John</dc:display>
<dc:social>mycloudme</dc:social>
</atom:entry>
<logins last="1970-01-01 00:00:00" number="0"/></user><locale>en_US</locale><billing><vat></vat><name></name><reference></reference><reference2></reference2><email>john.doe@example.com</email><phone></phone><address></address><city></city><zipCode></zipCode><country>US</country><countryFull>United States</countryFull></billing></userInfo>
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
curl -X GET "https://api.cloudbackend.com/v1/organizations/{group_id}/member/{user_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /organizations/{group_id}/member/{user_id} <a id="putv1organizationsmember"></a>

**Change an organization member's email**

Lets the tenant owner or an administrator change the email address of a user
(sub-user) of the tenant.

The body is `<organization username="…" email="…"/>`. Both attributes are
required: `email` is the new address, and `username` must be the current username
of `{user_id}` — it guards against changing the wrong user's email. Only the email
is changed; the username stays the same. The address is stored as given (it is not
verified and no mail is sent).

`{group_id}` is ignored: the caller must be owner or administrator of the **user's**
tenant. The tenant owner's address can't be changed here. Returns the bare text
`SUCCESS`.

### Request

`PUT https://api.cloudbackend.com/v1/organizations/{group_id}/member/{user_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Ignored; the user's own tenant is checked. |
| `user_id` | path | yes | integer | Id of the user whose email is changed. |

#### Body

`application/xml` (required), root element `<organization>`

```xml
<organization username="{username}" email="new.address@example.com" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Email changed |
| `400` | Bad Request — `Invalid email address format`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden (X-Error-Code 7001) — `Forbidden` (not owner or administrator of the user's tenant) or `The tenant owner's email cannot be changed here.` |
| `404` | Not Found — `username required`, `email required`, or `User not found` (no user with that id and username) |
| `409` | Conflict — `Email is already used by another user in this tenant.` |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
SUCCESS
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

*username attribute missing*

```text
username required
```

*email attribute missing*

```text
email required
```

*user id and username do not match a user*

```text
User not found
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
curl -X PUT "https://api.cloudbackend.com/v1/organizations/{group_id}/member/{user_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<organization username="{username}" email="new.address@example.com" />'
```

---

## GET /organizations/{group_id}/organizations <a id="getv1organizationsorganizations"></a>

**List suborganizations**

Lists the suborganizations of an organization: direct subgroups of `{group_id}` that
have a Customer role and in which the logged-in identity holds the Owner,
Administrator or a custom role.

Each `<organization>` has the same layout as in `GET /organizations/{group_id}`
(`<subscription>` and `<limits>` carry empty or zero values). A trailing slash is
optional — `/organizations/{group_id}/organizations` and
`/organizations/{group_id}/organizations/` address the same resource.

### Request

`GET https://api.cloudbackend.com/v1/organizations/{group_id}/organizations`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Parent organization (group) id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Suborganizations |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<organizations>`

```xml
<organizations><organization id="{group_id}" parentGroupId="{parent_group_id}" name='new-sub-org' signupSourceId="{tenant_id}" signupSource='new-sub-org'><subscription product='' productId='0' description='' price='0' vat='0' paymentMethod='' nextCharge='0' period='0'/><limits api='0' storage='0' user='0' groups='0'/></organization></organizations>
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
curl -X GET "https://api.cloudbackend.com/v1/organizations/{group_id}/organizations" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /organizations/{group_id}/organizations <a id="postv1organizationsorganizations"></a>

**Create a suborganization**

Not available: creating suborganizations is disabled in the server, and every call
returns `403 Forbidden` without reading the request body.

### Request

`POST https://api.cloudbackend.com/v1/organizations/{group_id}/organizations`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Parent organization (group) id. |

### Responses

| Status | Meaning |
| --- | --- |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the operation is disabled. |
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
curl -X POST "https://api.cloudbackend.com/v1/organizations/{group_id}/organizations" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /organizations/{group_id}/taggedusers <a id="getv1organizationstaggedusers"></a>

**List the tenant's users with their plan**

Lists the users of the caller's tenant with user name, e-mail, creation time and the
product of their next (upcoming) purchase: `account` is the product description and
`productId` its id (`''` and `0` when there is none). Suspended users are not listed.

`{group_id}` is ignored: the tenant is the one the caller owns or administers
(`400 Not owner or admin of tenant` otherwise).

Sorting: the list is sorted by creation time, newest first. `order` is currently not
applied, and `desc=true` gives the **oldest** first.

### Request

`GET https://api.cloudbackend.com/v1/organizations/{group_id}/taggedusers`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Ignored; the caller's tenant is used. |
| `offset` | query | no | integer · default `0` | Index of the first entry to return (number of entries to skip). |
| `count` | query | no | integer · default `100` | Maximum number of users to return; more than 1000 gives `400 'count' must be less than 1000`. |
| `deleted` | query | no | string · one of `false`, `true`, `include`, `only` | `true` or `include` also lists deleted users, `only` lists only deleted users; anything else (default) leaves them out. |
| `from` | query | no | string | Only users created at or after this time (HTTP date, for example `Wed, 30 Aug 2023 11:04:51 GMT`). |
| `until` | query | no | string | Only users created before this time (HTTP date). |
| `order` | query | no | string · one of `created`, `email`, `username`, `id` | Meant to choose the sort key; currently not applied (always `created`). |
| `desc` | query | no | boolean · default `False` | Currently inverted. Default (`false`) is newest first; `true` gives oldest first. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The tenant's users |
| `400` | Bad Request — `Not owner or admin of tenant` or `'count' must be less than 1000`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<users>`

```xml
<users><user id="12884902029" username='testtenantcbebuyer' email='testtenantcbebuyer@cloudbackend.com' account='' productId="0" created="2026-11-19T09:26:34Z"/></users>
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
curl -X GET "https://api.cloudbackend.com/v1/organizations/{group_id}/taggedusers" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /organizations/{group_id}/users <a id="deletev1organizationsusers"></a>

**Delete user invitation**

Withdraws the pending invitation of an e-mail address to the organization. The body is
an `<invite>` element whose `email` attribute names the invited address.

The caller needs `delete` on the group's invitations ACL
(`/groups/{group_id}/invitations;acl`). The response has an empty body, also when
there was no invitation for that address. Needs `Content-Type: text/xml` or
`application/xml`.

### Request

`DELETE https://api.cloudbackend.com/v1/organizations/{group_id}/users`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Organization (group) id. |

#### Body

`application/xml` (required), root element `<invite>`

```xml
<invite email="invited@example.com" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Invitation deleted (empty body) |
| `400` | Bad Request — `Invalid or incomplete XML in the request.`, `Missing email` or `Missing group id`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not delete invitations. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `403` · text/plain

```text
You are not allowed to delete invitations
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
curl -X DELETE "https://api.cloudbackend.com/v1/organizations/{group_id}/users" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<invite email="invited@example.com" />'
```

---

## GET /organizations/{group_id}/users <a id="getv1organizationsusers"></a>

**List organization users**

Lists the members and pending invitations of an organization. Only owners and
administrators of the group may call it.

The `<users>` element contains:

- one `<invite>` per pending invitation (inviter, invited e-mail, invitation key, role,
  product and dates);
- one `<user>` per member, with `id`, `name`, `email`, `groupId`, `accountTypeId` and a
  `<role>` element per role it holds; members whose only role is Customer are written
  as `<customer>` instead of `<user>`.

### Request

`GET https://api.cloudbackend.com/v1/organizations/{group_id}/users`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Organization (group) id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Members and invitations |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden` (X-Error-Code 7001), the caller is not an owner or administrator of the group. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<users>`

```xml
<users>
  <invite inviterUserId='{user_id}' inviterGroupId='{group_id}' email='invited@example.com' invitationKey='818863b6140353913b676b2d292b16cc' invitedGroupId='{invited_group_id}' inviterType='group' invitedRole='customer' paymentResponsibleId='{group_id}' productId='23' inviteDate='2017-03-28T06:58:28Z' expireDate='1970-01-01T00:00:00Z' productDescription='' productSize='18446744073709551360'></invite>
  <user id="{user_id}" name='dj001' email='admin@example.com' groupId="{group_id}" accountTypeId="2">
    <role>admin</role>
    <role>owner</role>
  </user>
  <customer id="{customer_user_id}" name='dj002' email='customer@example.com' groupId="{group_id}" accountTypeId="11">
    <role>customer</role>
  </customer>
</users>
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
curl -X GET "https://api.cloudbackend.com/v1/organizations/{group_id}/users" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /organizations/{group_id}/users <a id="postv1organizationsusers"></a>

**Invite users to organization**

Invites one or more e-mail addresses to the organization and sends each an invitation
e-mail (the tenant's `inviteUser` template). The body is a `<users>` element with one
child per invitation; the element name selects the role:

- `<customer email="..." productId="..."/>` — invite as customer.
- `<admin email="..." productId="..."/>` — invite as administrator.
- `<user email="..." productId="..."><role>...</role></user>` — the first `<role>`
  decides: `customer`, `admin`, or any other text with an `id` attribute naming a
  custom role (`<role id="{role_id}">custom</role>`).

`email` is required; `productId` (optional) attaches a product (price plan) to the
invitation. The caller needs `write` on the group's invitations ACL.

A caller who is not the owner or an administrator of the group may only invite
to a role they hold themselves: `customer`, or a custom role they are a member
of. They cannot invite with a `productId`. Inviting as `admin` (by `<admin>` or
`<role>admin</role>`), to a role the caller does not hold, or with a product gives
`403` ("You can only invite to a role you have." or "Only the owner or an admin
can invite with a product.").

The response lists an `<invite>` for every invitation created and a `<failed>` element
(with `status` and `reason`) for every address that already belongs to the
organization. Entries are processed in order: when an entry fails with an error, the
call answers with that error, but invitations created (and e-mailed) for earlier
entries remain. Needs `Content-Type: text/xml` or `application/xml`.

### Request

`POST https://api.cloudbackend.com/v1/organizations/{group_id}/users`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Organization (group) id. |

#### Body

`application/xml` (required), root element `<users>`

```xml
<users>
  <customer email="customer@example.com" productId="23" />
  <admin email="admin@example.com" />
  <user email="member@example.com">
    <role id="{role_id}">custom</role>
  </user>
</users>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Created invitations and failures |
| `400` | Bad Request — `Invalid or incomplete XML in the request.`, `Missing group id`, `Missing email`, `Role invalid` (a `<user>` without a valid `<role>`) or `Incorrect user type` (unknown element name). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not invite users to this group, "You can only invite to a role you have." or "Only the owner or an admin can invite with a product." |
| `404` | Not Found — the group or a referenced identity does not exist. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<invites>`

```xml
<invites>
  <invite inviterUserId='{user_id}' inviterGroupId='{group_id}' email='customer@example.com' invitationKey='92d71e8c4c74602dbbcf26bf5bd05eba' invitedGroupId='{invited_group_id}' inviterType='group' invitedRole='customer' paymentResponsibleId='{group_id}' productId='23' inviteDate='2017-03-21T15:18:25Z' expireDate='1970-01-01T00:00:00Z' productDescription='Business Plan' productSize='536870912000'></invite>
  <failed email='admin@example.com' status='409' reason='Already a user'/>
</invites>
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
curl -X POST "https://api.cloudbackend.com/v1/organizations/{group_id}/users" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<users>
  <customer email="customer@example.com" productId="23" />
  <admin email="admin@example.com" />
  <user email="member@example.com">
    <role id="{role_id}">custom</role>
  </user>
</users>'
```

---

## PUT /organizations/{group_id}/users <a id="putv1organizationsusers"></a>

**Invite users to organization**

Same as `POST /organizations/{group_id}/users`: invites the e-mail addresses listed in
the `<users>` body and returns the `<invites>` result.

### Request

`PUT https://api.cloudbackend.com/v1/organizations/{group_id}/users`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | Organization (group) id. |

#### Body

`application/xml` (required), root element `<users>`

```xml
<users>
  <customer email="customer@example.com" productId="23" />
</users>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Created invitations and failures |
| `400` | Bad Request — `Invalid or incomplete XML in the request.`, `Missing group id`, `Missing email`, `Role invalid` (a `<user>` without a valid `<role>`) or `Incorrect user type` (unknown element name). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not invite users to this group, "You can only invite to a role you have." or "Only the owner or an admin can invite with a product." |
| `404` | Not Found — the group or a referenced identity does not exist. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<invites>`

```xml
<invites>
  <invite inviterUserId='{user_id}' inviterGroupId='{group_id}' email='customer@example.com' invitationKey='92d71e8c4c74602dbbcf26bf5bd05eba' invitedGroupId='{invited_group_id}' inviterType='group' invitedRole='customer' paymentResponsibleId='{group_id}' productId='23' inviteDate='2017-03-21T15:18:25Z' expireDate='1970-01-01T00:00:00Z' productDescription='Business Plan' productSize='536870912000'></invite>
</invites>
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
curl -X PUT "https://api.cloudbackend.com/v1/organizations/{group_id}/users" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<users>
  <customer email="customer@example.com" productId="23" />
</users>'
```

---

## GET /organizations/{group_id}/users/{user} <a id="getv1organizationsuser"></a>

**Get organization user**

Gets a member of the organization with its roles. The caller must be an owner or
administrator of the group.

For this operation `{user}` is a numeric user id (a non-numeric value selects the
e-mail invitation resource, which answers `GET` with `405`).

**The root element is either `<user>` or `<customer>`** — a client must accept
both. `<role>` may appear zero or more times, with values `community`, `admin`,
`custom`, `owner`, `contact`, `contact_role`, `customer` or `sales`.

### Request

`GET https://api.cloudbackend.com/v1/organizations/{group_id}/users/{user}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer |  |
| `user` | path | yes | integer | Numeric user id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Successful response |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden`, the caller is not an owner or administrator of the group. |
| `404` | Not Found — `User not found in organization`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<user>`

*Root element is user*

```xml
<user id="12884901977" name='testTenantCBE' email='testtenantcbe@cloudbackend.com' groupId="17179869480" accountTypeId="15"><role>admin</role><role>owner</role><role>customer</role></user>
```

*Root element is customer*

```xml
<customer id="{user_id}" name="{username}" email="{email}" groupId="{group_id}" accountTypeId="{id}">
  <role>customer</role>
</customer>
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
curl -X GET "https://api.cloudbackend.com/v1/organizations/{group_id}/users/{user}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## DELETE /organizations/{group_id}/users/{user} <a id="deletev1organizationsuserinvite"></a>

**Delete invitation by email**

Deletes a pending e-mail invitation to the organization, like
`DELETE /organizations/{group_id}/users`.
Needs `delete` on the group's invitations ACL. Answers `200` with an empty body, also
when there was no invitation for that address.

For this operation `{user}` is the invitee's e-mail address, not a user id. The
service selects the operation by whether the segment is numeric (a numeric value
answers `DELETE` with `405`).

### Request

`DELETE https://api.cloudbackend.com/v1/organizations/{group_id}/users/{user}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer |  |
| `user` | path | yes | string | Email address the invitation was sent to. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Invitation deleted (empty body) |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to delete invitations`. |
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
curl -X DELETE "https://api.cloudbackend.com/v1/organizations/{group_id}/users/{user}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /organizations/{group_id}/usersearch <a id="getv1organizationsusersearch"></a>

**Search organization users**

Lets the tenant owner or an administrator search the users of the tenant by user name
and/or e-mail prefix. `{group_id}` must be a tenant group the caller owns or
administers (`403 Forbidden`, X-Error-Code 7001, otherwise). The result has OpenSearch
paging elements followed by one `<user>` per match. E-mail addresses are included.

### Request

`GET https://api.cloudbackend.com/v1/organizations/{group_id}/usersearch`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | The tenant group. |
| `q` | query | no | string | Prefix the user name or e-mail must start with (`jo` matches `john…`). Empty or `*` lists all users. |
| `type` | query | no | string · one of `email`, `username`, `all` · default `all` | Search the e-mail, the user name, or both. |
| `offset` | query | no | integer · default `0` | Index of the first entry to return (number of entries to skip). |
| `count` | query | no | integer · default `100` | Maximum number of users to return. |
| `deleted` | query | no | string · one of `include`, `only` | `include` also lists deleted users, `only` lists only deleted users; anything else (default) leaves them out. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Matching users |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Forbidden` (X-Error-Code 7001). |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<users>`

```xml
<users xmlns:os="http://a9.com/-/spec/opensearch/1.1/"><os:totalResults>1</os:totalResults><os:startIndex>0</os:startIndex><os:itemsPerPage>100</os:itemsPerPage><os:results>1</os:results><user username="testtenantcbebuyer" userId="12884902029" firstname="Test" lastname="Buyer" email="testtenantcbebuyer@cloudbackend.com"/></users>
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
curl -X GET "https://api.cloudbackend.com/v1/organizations/{group_id}/usersearch" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /users/{user_id}/accounts/invites <a id="postv1usersaccountsinvites"></a>

**Send association invite**

Invites an e-mail address to become an associated account, using one of the user's
prepaid plans of the given account type. An invitation key is generated, one plan of
that type is reserved, and an invitation e-mail with a link containing the key is
sent. The invited person accepts with `POST /users/{user_id}/accounts`.

Body elements:

- `account/email` (required): address to invite.
- `account/type` (required in practice): account type name (1-4 characters) of the
  prepaid plan to use; missing or unknown gives `400 No account type exists with that
  id`.
- `account/accessControl`: exactly `true` lets the inviting account later delete the
  associated account (see `DELETE /users/{user_id}/accounts/{association_id}`).
- `message` (optional): personal message included in the e-mail.

Only the user itself may call it. The invitation e-mail uses the tenant's
`inviteAssociate` template; the invited person can check the key without logging in
with `POST /associatedinvite`.

### Request

`POST https://api.cloudbackend.com/v1/users/{user_id}/accounts/invites`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the inviting user. Must be the logged-in user. |

#### Body

`application/xml` (required), root element `<invite>`

```xml
<invite>
  <account>
    <email>{email}</email>
    <type>{account_type_name}</type>
    <accessControl>true</accessControl>
  </account>
  <message>Optional message</message>
</invite>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Invitation created and e-mailed |
| `400` | Bad Request — `Missing email`, `No account type exists with that id`, `Email address already has a pending invitation` or `No prepaid plans available of that type`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Access denied.` (X-Error-Code 7001), not the logged-in user. |
| `500` | Internal Server Error — `User has no signup source`. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/users/{user_id}/accounts/invites" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<invite>
  <account>
    <email>{email}</email>
    <type>{account_type_name}</type>
    <accessControl>true</accessControl>
  </account>
  <message>Optional message</message>
</invite>'
```

---

## DELETE /users/{user_id}/accounts/invites/{invite_id} <a id="deletev1usersaccountsinvites"></a>

**Delete association invite**

Deletes a pending association invitation and returns its reserved prepaid plan to
the inviting user. Only the inviting user may call it.

### Request

`DELETE https://api.cloudbackend.com/v1/users/{user_id}/accounts/invites/{invite_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the inviting user. Must be the logged-in user. |
| `invite_id` | path | yes | integer | Id of the invitation (the `<id>` of a pending `<association>` in `GET /users/{user_id}/accounts`). |

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Invitation deleted |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden (not the logged-in user) |
| `404` | Not Found — `Invite not found`. |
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
curl -X DELETE "https://api.cloudbackend.com/v1/users/{user_id}/accounts/invites/{invite_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## PUT /users/{user_id}/accounts/invites/{invite_id} <a id="putv1usersaccountsinvites"></a>

**Resend association invite**

Generates a new invitation key for the pending invitation `invite_id` and e-mails it
again; the link in the earlier e-mail stops working. The body's content is ignored
(a `<message>` in it is not used), but the request must still be sent as XML
(`Content-Type: text/xml` or `application/xml`, else `415`; send `<invite/>`).

Only the inviting user may call it.

### Request

`PUT https://api.cloudbackend.com/v1/users/{user_id}/accounts/invites/{invite_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `user_id` | path | yes | integer | Id of the inviting user. Must be the logged-in user. |
| `invite_id` | path | yes | integer | Id of the pending invitation. |

#### Body

`application/xml` (optional), root element `<invite>`

```xml
<invite/>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Invitation re-sent |
| `400` | Bad Request — `Sign-up source not found for user` or malformed XML. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — not the logged-in user. |
| `404` | Not Found — `Invite not found` or `Invalid account type`. |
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
curl -X PUT "https://api.cloudbackend.com/v1/users/{user_id}/accounts/invites/{invite_id}" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<invite/>'
```

---

## POST /changegroupalias <a id="postv1changegroupalias"></a>

**Change group alias**

Changes the caller's own alias in a group. The alias follows the alias rules (see
Member ids and aliases) and must be unique in the group. Aliases can't be
changed in the tenant group.

### Request

`POST https://api.cloudbackend.com/v1/changegroupalias`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<changeGroupAlias>`

```xml
<changeGroupAlias>
  <group id="{group_id}" />
  <newAlias>{new_alias}</newAlias>
</changeGroupAlias>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Alias changed |
| `400` | Bad Request — `Failed to get new alias.` or an invalid alias (X-Error-Code 7017). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `User not member of specified group.` or `Can't change alias in main tenant group`. |
| `404` | Not Found — `User not found` (X-Error-Code 7025). |
| `409` | Conflict — `Alias taken` (X-Error-Code 7034). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<changeGroupAliasResponse>`

```xml
<changeGroupAliasResponse>OK</changeGroupAliasResponse>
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
curl -X POST "https://api.cloudbackend.com/v1/changegroupalias" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<changeGroupAlias>
  <group id="{group_id}" />
  <newAlias>{new_alias}</newAlias>
</changeGroupAlias>'
```

---

## GET /groupmemberships <a id="getv1groupmemberships"></a>

**List group memberships**

Lists the groups (not roles) an identity is a member of. For yourself all memberships
are listed; for another identity only its `public` memberships, plus its `friends`
memberships when you are in its contacts (see
`PUT /membershipvisibility`). Any
authenticated caller may ask.

Needs `Content-Type: text/xml` or `application/xml`, also on this `GET`.

### Request

`GET https://api.cloudbackend.com/v1/groupmemberships`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `userid` | query | yes | integer | User id (or a member id) of the identity. Missing or `0` gives `400 Bad user id.` |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Group memberships |
| `400` | Bad Request — `Bad user id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listGroupMembershipsResponse>`

```xml
<listGroupMembershipsResponse><groups><group id='17179869480'/><group id='17186674102'/></groups></listGroupMembershipsResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/groupmemberships?userid={userid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /rolemember <a id="getv1rolemember"></a>

**List role members**

Lists the members holding a role: `id` is the member id, `name` the alias. Members with
a `private` membership are only listed to the owner and administrators. See
`GET /role` for the roles themselves.

Who may list: for the `Owner` role, any member of the group, invited or accepted
identities and those with `write` on the group's `users` access list; for other roles,
identities with `read` on that role's access list (`/groups/{group_id}/roles/{role_id};acl`).

Needs `Content-Type: text/xml` or `application/xml`, also on this `GET`.

### Request

`GET https://api.cloudbackend.com/v1/rolemember`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupid` | query | yes | integer | Group the role belongs to. Missing or `0` gives `400 Bad group id.` |
| `roleid` | query | yes | integer | Role whose members are listed. Missing or `0` gives `400 Bad role id.` |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Members holding the role |
| `400` | Bad Request — `Bad group id.` or `Bad role id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to list members of this role.` |
| `404` | Not Found — `Role not found` (X-Error-Code 7024). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listRoleUsersResponse>`

```xml
<listRoleUsersResponse><users><user id='12884901979' name='testTenantCBE'/></users></listRoleUsersResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/rolemember?groupid={groupid}&roleid={roleid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /rolemember <a id="postv1rolemember"></a>

**Add role member**

Gives a group member a role. Name the member by member id (`<user id="…"/>`) or by
alias (`<user>alias</user>`); it must already be a member of the group. Needs `write`
on the role's access list (`/groups/{group_id}/roles/{role_id};acl`). To make someone
the owner, use
`PUT /changegroupowner` instead.

### Request

`POST https://api.cloudbackend.com/v1/rolemember`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<addRoleMember>`

```xml
<addRoleMember>
  <group id="{group_id}"/>
  <role id="{role_id}"/>
  <user>{alias}</user>
</addRoleMember>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Role member added |
| `400` | Bad Request — `Failed to get role id.`, `Bad role id.` or `Failed to get member user id or member alias.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to add members to this role.` |
| `404` | Not Found — `Role not found` (X-Error-Code 7024; also for the Owner role), `Group not found.` (the role is not in the group), `User not found.` (7023, not a member) or `Member user not found.` (unknown alias). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<addRoleMemberResponse>`

```xml
<addRoleMemberResponse>OK</addRoleMemberResponse>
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
curl -X POST "https://api.cloudbackend.com/v1/rolemember" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<addRoleMember>
  <group id="{group_id}"/>
  <role id="{role_id}"/>
  <user>{alias}</user>
</addRoleMember>'
```

---

## DELETE /rolemember <a id="deletev1rolemember"></a>

**Remove role member**

Takes a role away from a member. Name the member by member id (`<user id="…"/>`) or
by alias (`<user>alias</user>`). Removing someone who does not hold the role also
answers `OK`. Needs `delete` on the role's access list.

### Request

`DELETE https://api.cloudbackend.com/v1/rolemember`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<removeRoleMember>`

*Identify the member by member id*

```xml
<removeRoleMember>
  <group id="{group_id}" />
  <role id="{role_id}" />
  <user id="{member_id}" />
</removeRoleMember>
```

*Identify the member by alias*

```xml
<removeRoleMember>
  <group id="{group_id}" />
  <role id="{role_id}" />
  <user>{alias}</user>
</removeRoleMember>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Role member removed |
| `400` | Bad Request — `Failed to get role id.`, `Bad role id.` or `Failed to get member user id or member alias.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `You are not allowed to remove members of this role.` |
| `404` | Not Found — `User not found.` (unknown member id) or `Member user not found.` (unknown alias). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<removeRoleMemberResponse>`

```xml
<removeRoleMemberResponse>OK</removeRoleMemberResponse>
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
curl -X DELETE "https://api.cloudbackend.com/v1/rolemember" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<removeRoleMember>
  <group id="{group_id}" />
  <role id="{role_id}" />
  <user id="{member_id}" />
</removeRoleMember>'
```

---

## GET /contact <a id="getv1contact"></a>

**List contacts**

Returns the caller's contact list. `groupid` must be the caller's own contacts group
(the `<contacts>` id in the login response); see Contacts group.

The response has three parts: `<users>` with one `<user memberId groupId visibility
created/>` per contact, the contact roles as `<group role='Contact'>` elements (built
in: `Uncategorized`, `%Pending`, `%Blocked`), and `<members>` with one
`<member id roleId created/>` per contact-role membership.

Needs `Content-Type: text/xml` or `application/xml`, also on this `GET`.

### Request

`GET https://api.cloudbackend.com/v1/contact`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupid` | query | yes | integer | The caller's contacts group. Missing or `0` gives `400 Bad group id.` |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Contact list |
| `400` | Bad Request — `Bad group id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Contact group access denied` (not the caller's contacts group). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<getContactListResponse>`

```xml
<getContactListResponse><contacts><users></users><group id='17179869476'><group id='17179869477' role='Contact' name='Uncategorized'/><group id='17179869478' role='Contact' name='%Pending'/><group id='17179869479' role='Contact' name='%Blocked'/></group><members></members></contacts></getContactListResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/contact?groupid={groupid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /contact <a id="postv1contact"></a>

**Add a contact**

Adds a user to a contact group, the REST form of the SOAP action `addContact`.

| Element | Description |
|---|---|
| `<group id="…"/>` | Contact group. Required; without it the call fails with "Failed to get group id." |
| `<role id="…"/>` | Optional contact role inside the group. |
| `<user id="…"/>` | Identity to add, by user id or member id. Required. |
| `<visibility>` | Optional: `public` (default), `friends`, `private` or `invited`. |

The caller must be the owner of the contact group.

### Request

`POST https://api.cloudbackend.com/v1/contact`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<addContact>`

```xml
<addContact>
  <group id="{group_id}" />
  <user id="{user_id}" />
  <visibility>public</visibility>
</addContact>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Contact added |
| `400` | Bad Request — `Failed to get group id.`, `Missing user id.` or `Bad user id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Contact group access denied` or `Invalid user id`. |
| `409` | Conflict — `Contact is already added to contact list.` or `Contact is already added to role.` |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<addContactResponse>`

```xml
<addContactResponse>OK</addContactResponse>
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
curl -X POST "https://api.cloudbackend.com/v1/contact" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<addContact>
  <group id="{group_id}" />
  <user id="{user_id}" />
  <visibility>public</visibility>
</addContact>'
```

---

## PUT /contact <a id="putv1contact"></a>

**Set contact visibility**

Changes the visibility of an existing contact, the REST form of the SOAP action
`setContactVisibility`. `<group id>`, `<user id>` and `<visibility>` (`public`,
`friends`, `private` or `invited`) are all required.

### Request

`PUT https://api.cloudbackend.com/v1/contact`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<setContactVisibility>`

```xml
<setContactVisibility>
  <group id="{group_id}" />
  <user id="{user_id}" />
  <visibility>private</visibility>
</setContactVisibility>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Visibility updated |
| `400` | Bad Request — `Missing visibility value`, `Missing user id.` or `Bad user id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Contact group access denied`. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<setContactVisibilityResponse>`

```xml
<setContactVisibilityResponse>OK</setContactVisibilityResponse>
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
curl -X PUT "https://api.cloudbackend.com/v1/contact" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<setContactVisibility>
  <group id="{group_id}" />
  <user id="{user_id}" />
  <visibility>private</visibility>
</setContactVisibility>'
```

---

## DELETE /contact <a id="deletev1contact"></a>

**Remove a contact**

Removes a user from a contact group, or from one contact role in it. This is the
REST form of the SOAP action `removeContact`, and unlike most DELETE calls it
reads an XML request body.

| Element | Description |
|---|---|
| `<group id="…"/>` | Contact group. Required. |
| `<role id="…"/>` | Optional. When given, the user is removed from this contact role only; when left out, the user is removed from the contact group. |
| `<user id="…"/>` | User to remove. Required. |

Removing from the group fails with `404` while the user is still in one of the
group's contact roles; remove the role memberships first.

The caller must be the owner of the contact group.

### Request

`DELETE https://api.cloudbackend.com/v1/contact`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<removeContact>`

```xml
<removeContact>
  <group id="{group_id}" />
  <user id="{user_id}" />
</removeContact>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Contact removed |
| `400` | Bad Request — `<group id>` or `<user id>` missing or `0`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not the owner of the contact group. |
| `404` | Not Found — "Contact is not present in contact list, or is still part of a contact role", or "Contact is not present in role." when `<role>` is given. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<removeContactResponse>`

```xml
<removeContactResponse>OK</removeContactResponse>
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
curl -X DELETE "https://api.cloudbackend.com/v1/contact" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<removeContact>
  <group id="{group_id}" />
  <user id="{user_id}" />
</removeContact>'
```

---

## GET /contactrole <a id="getv1contactrole"></a>

**List contact roles**

Lists the contact roles defined in a contact group. The roles are returned as
`<group>` elements with `role="Contact"` inside a `<group>` element for the
contact group. Every contacts group has the built-in roles `Uncategorized`,
`%Pending` and `%Blocked`. Only the owner of the contacts group may list them.

Needs `Content-Type: text/xml` or `application/xml`, also on this `GET`.

### Request

`GET https://api.cloudbackend.com/v1/contactrole`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupid` | query | yes | integer | The caller's contacts group. Missing or `0` gives `400 Bad group id.` |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Contact role list |
| `400` | Bad Request — `Bad group id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Contact group access denied`. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listContactRolesResponse>`

```xml
<listContactRolesResponse><group id='17179869476'><group id='17179869477' role='Contact' name='Uncategorized'/><group id='17179869478' role='Contact' name='%Pending'/><group id='17179869479' role='Contact' name='%Blocked'/></group></listContactRolesResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/contactrole?groupid={groupid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /contactrole <a id="postv1contactrole"></a>

**Create a contact role**

Creates a contact role in a contact group, the REST form of the SOAP action
`createContactRole`. `<group id>` (the contact group) and `<name>` are required.

The response lists the new role as a `<group>` element with `role="Contact"`;
its `id` is the id of the new role.

The caller must be the owner of the contact group. A role with the same name in
the group gives `409 Conflict`.

### Request

`POST https://api.cloudbackend.com/v1/contactrole`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<createContactRole>`

```xml
<createContactRole>
  <group id="{group_id}" />
  <name>{role_name}</name>
</createContactRole>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Contact role created |
| `400` | Bad Request — `<group id>` or `<name>` missing ("Failed to get name parameter."). |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not the owner of the contact group. |
| `409` | Conflict — "A contact role with the same name already exists". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<createContactRoleResponse>`

```xml
<createContactRoleResponse>
  <group id="{group_id}">
    <group id="{role_id}" role="Contact" name="{role_name}" />
  </group>
</createContactRoleResponse>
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
curl -X POST "https://api.cloudbackend.com/v1/contactrole" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<createContactRole>
  <group id="{group_id}" />
  <name>{role_name}</name>
</createContactRole>'
```

---

## DELETE /contactrole <a id="deletev1contactrole"></a>

**Delete a contact role**

Deletes a contact role from a contact group, the REST form of the SOAP action
`deleteContactRole`. Unlike most DELETE calls it reads an XML request body with
`<group id>` (the contact group) and `<role id>` (the role), both required.

All contacts in the role are removed from it.

The caller must be the owner of the contact group.

### Request

`DELETE https://api.cloudbackend.com/v1/contactrole`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<deleteContactRole>`

```xml
<deleteContactRole>
  <group id="{group_id}" />
  <role id="{role_id}" />
</deleteContactRole>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Contact role deleted |
| `400` | Bad Request — `<group id>` or `<role id>` missing or `0`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller is not the owner of the contact group. |
| `404` | Not Found — "Contact role not found". |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<deleteContactRoleResponse>`

```xml
<deleteContactRoleResponse>OK</deleteContactRoleResponse>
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
curl -X DELETE "https://api.cloudbackend.com/v1/contactrole" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<deleteContactRole>
  <group id="{group_id}" />
  <role id="{role_id}" />
</deleteContactRole>'
```

---

## GET /friendlist <a id="getv1friendlist"></a>

**List friends**

Lists an identity's friends (its contacts) who are members of `groupid`, usually the
tenant group (the root group means the identity's tenant). If the caller is one of
the identity's friends, all friends that are not `private` are listed; otherwise only
`public` ones. Any authenticated caller may ask. Each friend is a
`<user memberId groupId visibility created/>` element.

Needs `Content-Type: text/xml` or `application/xml`, also on this `GET`.

### Request

`GET https://api.cloudbackend.com/v1/friendlist`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupid` | query | yes | integer | Group in which the friends are members (usually the tenant group). Missing or `0` gives `400 Bad group id.` |
| `userid` | query | yes | integer | User id of the identity whose friends are listed. Missing or `0` gives `400 Bad user id.` |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Friend list |
| `400` | Bad Request — `Bad group id.` or `Bad user id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<getFriendListResponse>`

*One friend*

```xml
<getFriendListResponse><friends><users><user memberId='12884902030' groupId='17179869480' visibility='public' created='2026-11-27T13:40:20Z'/></users></friends></getFriendListResponse>
```

*No friends*

```xml
<getFriendListResponse><friends><users></users></friends></getFriendListResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/friendlist?groupid={groupid}&userid={userid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /memberroles <a id="getv1memberroles"></a>

**List a member's roles**

Lists the roles a member holds in a group, as `<group>` elements inside the group's
`<group>` (custom and `Customer` roles also carry a `name`). Your own roles can always
be listed; another member's roles need `read` on the group's `roles` access list.

Needs `Content-Type: text/xml` or `application/xml`, also on this `GET`.

### Request

`GET https://api.cloudbackend.com/v1/memberroles`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `groupid` | query | yes | integer | Group to look the member up in. Missing or `0` gives `400 Bad group id.` |
| `userid` | query | yes | integer | **Member id** (not user id) whose roles are listed; see `memberId` in `GET /mygroups`. Missing or `0` gives `400 Bad user id.` |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The member's roles |
| `400` | Bad Request — `Bad group id.` or `Bad user id.` |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Invalid member id` (not a member of the group) or `You are not allowed to list member roles.` |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<listMemberRolesResponse>`

```xml
<listMemberRolesResponse><group id='17179869480'><group id='17179869481' role='Owner'/><group id='17179869482' role='Administrator'/><group id='17179869483' role='Customer' name='customers'/></group></listMemberRolesResponse>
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
curl -X GET "https://api.cloudbackend.com/v1/memberroles?groupid={groupid}&userid={userid}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /querygroup <a id="postv1querygroup"></a>

**Query the group database**

Searches the group database: the entries of the subgroups of one or more parent
groups, with paging and sorting. Omit `<query>` to list all subgroups of the parents
(like `GET /groupdb`, which returns the first 100).

The body `<queryGroupDB>` takes:

- one or more `<group id="…"/>`, the parent groups (required; none gives
  `400 Missing parent id(s).`);
- optionally `<query>` (search syntax as in
  `POST /query`, for example
  `group:{group_id}` or a custom `dc:` key set with `PUT /groupdb`), `<filter>`,
  `<offset>` (default 0), `<count>` (default 100, less than 1000), `<order>`,
  `<ascending>`, `<numeric>`, `<include_deleted>` and `<locale>`.

Needs `read` on each parent's `subgroups` access list. Entries flagged `hidden` are
only returned when the caller is owner or administrator of all parents; custom keys
appear as plain child elements and `<flag>hidden</flag>` marks hidden groups. This
replaces the deprecated `listGroups` call.

Needs `Content-Type: text/xml` or `application/xml`.

**Response format.** Always the data-model format (`db:` namespace). Nothing needs to be passed to get it; a `<datasrc>` element in the body is ignored.

### Request

`POST https://api.cloudbackend.com/v1/querygroup`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<queryGroupDB>`

```xml
<queryGroupDB>
  <group id="{tenant_group_id}" />
  <query>group:{group_id}</query>
</queryGroupDB>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Group query results |
| `400` | Bad Request — `Missing parent id(s).`, `'count' must be less than 1000.`, or malformed XML. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — `Group information listing access denied.` or `Invalid group id` (the root group). |
| `404` | Not Found — `Group not found` (X-Error-Code 7024). |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<queryGroupDBResponse>`

```xml
<queryGroupDBResponse><db:result xmlns:db="https://cloudbackend.com/db.xsd" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:atom="http://www.w3.org/2005/Atom" xlink:actuate="onRequest" xlink:href="home://"><db:paging start="0" size="100" total="1"/><db:group name="New rest-group" id="17179869620" parentid="17179869480" published="2026-11-27T13:40:20Z" updated="2026-11-27T13:40:21Z"><author>Jane Doe</author><sometag1>somedata1</sometag1><sometag3>somedata3</sometag3><flag>hidden</flag></db:group></db:result></queryGroupDBResponse>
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
curl -X POST "https://api.cloudbackend.com/v1/querygroup" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<queryGroupDB>
  <group id="{tenant_group_id}" />
  <query>group:{group_id}</query>
</queryGroupDB>'
```

---

## POST /sendemail <a id="postv1sendemail"></a>

**Send batch emails**

Sends a batch of emails, or sends a single test email, on behalf of the caller's
current group.

Requirements:

- The caller must be the owner or an administrator of the tenant
  (`400 Not owner or admin of tenant` otherwise).
- The tenant must have added e-mail credentials
  (`POST /emailcredentials`).
- Every id in `<userIds>` must be a member of the tenant.
- `Content-Type: application/xml` is required.

`type` names the email type and must match an email rule whose `<event type="…"/>`
has the same value — see
`POST /emailrules/{organization_id}`.

In batch mode `<userIds>` and `<emailAddresses>` each accept a list separated by
commas, tabs or spaces, so a call can target members, arbitrary addresses, or both
(at least one recipient is required). The response is `200` with `OK` or `FAILED`.

Setting `test="true"` sends a single test email to exactly one user id (no e-mail
addresses) and answers `204`. Where the template needs data that is only available
in a real send, example data is substituted.

The optional `project` attribute names one of the tenant's projects (its group id).
The project's email rules for `type` are then used, falling back to the tenant's
rules when the project has none, and the mail can use the `{$project}` and
`{$projectid}` variables. It must be a project of the caller's tenant.

### Request

`POST https://api.cloudbackend.com/v1/sendemail`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<email>`

```xml
<email type="{email_type}">
  <userIds>123123123 345345345 567567567</userIds>
  <emailAddresses>email1@example.com email2@example.com etc@etc.com</emailAddresses>
</email>
```

*Send to members and arbitrary addresses*

```xml
<email type="{email_type}">
  <!-- optional: user ids, separated by commas or spaces -->
  <userIds>123123123 345345345 567567567</userIds>
  <!-- optional: email addresses, separated by commas or spaces -->
  <emailAddresses>email1@example.com email2@example.com etc@etc.com</emailAddresses>
</email>
```

*Send a single test email*

```xml
<email type="{email_type}" test="true">
  <userIds>{user_id}</userIds>
</email>
```

*Send with a project's email rules*

```xml
<email type="{email_type}" project="{project_id}">
  <userIds>{user_id}</userIds>
</email>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Batch processed. The body is `OK` when every e-mail was sent, `FAILED` otherwise. |
| `204` | Test e-mail sent (`test="true"`). No body. |
| `400` | Bad Request — `Not owner or admin of tenant`, `Missing email type`, `Invalid project`, `Not a project of this tenant`, `Tenant hasn't added email credentials yet`, `Invalid user id`, `User id not part of tenant`, `User not found`; in batch mode `Missing user ids and/or email addresses` or `The event type requires extra data that this API can't guess` (for `mfa_login`, `mfa_change`, `invoice…`, `share`, `cancelSubscription`, `deleteTenant`, `deleteUser`, `paypal_missed_ipn`); in test mode `Exactly one user id must be provided` or `Email addresses not supported, use a user id`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · text/plain

```text
OK
```

#### `400` · text/plain

*project is not a number*

```text
Invalid project
```

*project is not a project of the caller's tenant*

```text
Not a project of this tenant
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
curl -X POST "https://api.cloudbackend.com/v1/sendemail" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<email type="{email_type}">
  <userIds>123123123 345345345 567567567</userIds>
  <emailAddresses>email1@example.com email2@example.com etc@etc.com</emailAddresses>
</email>'
```

---

## GET /emailgroup <a id="getv1emailgroup"></a>

**List email groups**

Lists the e-mail groups (mailing categories users can opt in to or out of) of the caller's tenant. Only the tenant owner or an administrator may call it (`400 Not owner or admin of tenant`). Also reachable as `/groups/{group_id}/emailgroup`; `{group_id}` is ignored.

### Request

`GET https://api.cloudbackend.com/v1/emailgroup`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | List of email groups |
| `400` | Bad Request — `Not owner or admin of tenant`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<email_groups>`

```xml
<email_groups>
  <email_group id="123" name="feedback" label="Feedback" receive="false">Help us get better by giving us your feedback.</email_group>
  <email_group id="124" name="groupname1" label="Updated label" receive="false">Updated description</email_group>
  <email_group id="130" name="info" label="Info" receive="false">Get information on news and issues.</email_group>
  <email_group id="456" name="sharing" label="Sharing" receive="true">Receive email when someone has shared something with you.</email_group>
  <email_group id="457" name="tips" label="Tips" receive="false">Get tips on how to use the service.</email_group>
</email_groups>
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
curl -X GET "https://api.cloudbackend.com/v1/emailgroup" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /emailgroup <a id="postv1emailgroup"></a>

**Add an email group**

Adds an e-mail group to the caller's tenant, or updates it when a group with the same `name` exists (it keeps its id). Only the tenant owner or an administrator may call it. Needs `Content-Type: text/xml` or `application/xml`. Also reachable as `/groups/{group_id}/emailgroup`; `{group_id}` is ignored.

| Field | Description |
|---|---|
| `name` | Required (`400 Missing @name attribute`). The unique group name. Use the special name **`must-email`** when the mail is important enough that the user must not be able to ignore it — password recovery, MFA, and similar. |
| `label` | Optional display label. |
| element text | Optional description. |
| `receive` | Optional, default `false`. Controls the default. **`true`** — the user receives the mail and may opt out. **`false`** — the mail is not sent unless the user opts in. |

### Request

`POST https://api.cloudbackend.com/v1/emailgroup`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<email_group>`

```xml
<email_group name="{name}" label="{label}" receive="true|false">{description}</email_group>
```

*On by default, user may opt out*

```xml
<email_group name="sharing" label="Sharing" receive="true">Receive email when someone has shared something with you.</email_group>
```

*Off by default, user must opt in*

```xml
<email_group name="tips" label="Tips" receive="false">Get tips on how to use the service.</email_group>
```

*Mail the user cannot opt out of*

```xml
<email_group name="must-email" label="Account security" receive="true">Password recovery and multi-factor authentication messages.</email_group>
```

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Email group added |
| `400` | Bad Request — `Not owner or admin of tenant`, `Missing @name attribute` or malformed XML. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `415` | Unsupported Media Type — the request has no `Content-Type` of `text/xml` or `application/xml`. Many XML calls need it even on a `GET` without a body. Depending on the call, the message is `Content-Type must be text/xml or appliction/xml` (sic) or `Content-Type must be application/xml or text/xml`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<email_group>`

```xml
<email_group id="{id}" name="feedback" label="Feedback" receive="false">Help us get better by giving us your feedback.</email_group>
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
curl -X POST "https://api.cloudbackend.com/v1/emailgroup" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<email_group name="{name}" label="{label}" receive="true|false">{description}</email_group>'
```

---

## DELETE /emailgroup <a id="deletev1emailgroup"></a>

**Delete an email group**

Deletes an e-mail group of the caller's tenant, identified by `name`. Answers `204` also when no group has that name. Only the tenant owner or an administrator may call it. Also reachable as `/groups/{group_id}/emailgroup`; `{group_id}` is ignored.

### Request

`DELETE https://api.cloudbackend.com/v1/emailgroup`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Body

`application/xml` (required), root element `<email_group>`

```xml
<email_group name="{name}" />
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | Email group deleted. Empty body. |
| `400` | Bad Request — `Not owner or admin of tenant`, `Missing @name attribute` or malformed XML. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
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
curl -X DELETE "https://api.cloudbackend.com/v1/emailgroup" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<email_group name="{name}" />'
```

---

## GET /diskusage <a id="getv1diskusage"></a>

**Get disk usage**

Gets the database and object storage usage of the caller's tenant.

The caller must be the tenant owner or an administrator (`400 Not owner or admin of
tenant` otherwise), and the tenant must be partitioned (`400 Must be a partitioned
tenant` otherwise).

Also reachable as `/groups/{group_id}/diskusage`; `{group_id}` is ignored.

| Attribute | Description |
|---|---|
| `db` | Size of the tenant's database, in bytes |
| `objects` | Total size of the tenant's object files on disk, in bytes |

Partitioned tenants are tenants with their own database.

### Request

`GET https://api.cloudbackend.com/v1/diskusage`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Usage figures |
| `400` | Bad Request — `Not owner or admin of tenant` or `Must be a partitioned tenant`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — `Couldn't get database usage` or `Couldn't get object usage`. |

#### `200` · application/xml · `<usage>`

```xml
<usage db="7733248" objects="110"/>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/diskusage" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /groups/{group_id}/projects <a id="getv1groupsprojects"></a>

**List a tenant's projects**

Lists the projects of a tenant. A project is a group directly under the tenant group
whose type is `project`; it is created with
`POST /groups/{group_id}/subgroups` and
`type=project`, or an existing group is made one with
`PUT /groups/{group_id}`. Deleted projects are not
listed.

`{group_id}` must be a tenant group; any other group returns
`400 Not a tenant group`. The caller needs `read` on the tenant's projects ACL
(`GET /groups/{group_id}/projects;acl`),
which by default the tenant's Owner and Administrator roles and a custom role named
`Developer` have.

Each `<project>` has the project's group `id`, `name`, `driveId`, `folderId` (the
project's root container; this response keeps the internal attribute name) and
`creatorUserId`; `frozen="true"` marks a frozen project. Projects are listed in the
order they were created. No request body.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/projects`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | The tenant group id. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The tenant's projects (zero or more) |
| `400` | Bad Request — "Not a tenant group" |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "You are not allowed to list projects" |
| `500` | Internal Server Error — currently also returned for a group id that does not exist (`Server Error #we`) instead of a 4xx. |

#### `200` · application/xml · `<projects>`

```xml
<projects>
  <project id='{group_id}' name='{project_name}' driveId='{drive_id}' folderId='{container_id}' creatorUserId='{user_id}'/>
  <project id='{group_id}' name='{project_name}' driveId='{drive_id}' folderId='{container_id}' creatorUserId='{user_id}' frozen='true'/>
</projects>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/projects" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /groups/{group_id}/projects;acl <a id="getv1groupsprojectsacl"></a>

**Get projects ACL**

Returns the access control list (ACL) of a tenant's projects. `read` on this ACL is
required to list projects
(`GET /groups/{group_id}/projects`) and
`write` to create projects or to make a group a project.

The ACL exists only on tenant groups; any other `{group_id}` returns
`400 Not a tenant group`. It is created on first use with all rights for the tenant's
Owner and Administrator roles and `read` and `write` for a custom role named
`Developer`, if the tenant has one at that moment.

The caller needs `read` on this ACL itself (`403 Access denied.` otherwise).

The ACL is an `<acl>` element with one `<user id>` entry per identity and one
`<group id>` entry per group or role, each with the flags `read`, `write`, `delete` and
`changeACL` (`1` or `0`). The `tag` attribute is the ACL's ETag.

The same tag is returned in the `ETag` response header. Send it in `If-None-Match` to get `304 Not Modified` (no body) when the ACL is unchanged, and in `If-Match` when changing the ACL with PUT.

### Request

`GET https://api.cloudbackend.com/v1/groups/{group_id}/projects;acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | The tenant group id. |
| `If-None-Match` | header | no | string | ETag from an earlier GET; if it still matches, the server answers `304 Not Modified`. |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The ACL |
| `304` | Not Modified — `If-None-Match` equals the current ETag. |
| `400` | Bad Request — "Not a tenant group" |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — "Access denied." (the caller has no `read` on this ACL) |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<acl>`

```xml
<acl tag='{etag}'>
  <group id='{owner_role_id}' read='1' write='1' delete='1' changeACL='1'/>
  <group id='{admin_role_id}' read='1' write='1' delete='1' changeACL='1'/>
  <group id='{developer_role_id}' read='1' write='1' delete='0' changeACL='0'/>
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
curl -X GET "https://api.cloudbackend.com/v1/groups/{group_id}/projects;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-None-Match: {if-none-match}"
```

---

## PUT /groups/{group_id}/projects;acl <a id="putv1groupsprojectsacl"></a>

**Modify projects ACL**

Replaces the access control list (ACL) of a tenant's projects. `read` on this ACL is
required to list projects and `write` to create projects or to make a group a project.
Only tenant groups have this ACL; any other `{group_id}` returns `400 Not a tenant group`.

Send the complete new ACL as an `<acl>` document (same format as GET returns) and the current ETag in the `If-Match` header. Entries left out lose all rights; flags left out are `0`. At least one entry must have `changeACL="1"`. If the body carries a `tag` attribute it must equal `If-Match`.

Only identities that have `changeACL` in the current ACL, or that are in the tenant group's Owner role, may change it (otherwise `403 Forbidden`). After a change, a `groupprojectsaclchanged` notification is sent to all members of the tenant group.

If the ACL changed since the ETag was read, the call fails with `412 Precondition Failed`. On success the response is `204 No Content` and the `ETag` header carries the tag of the new ACL.

### Request

`PUT https://api.cloudbackend.com/v1/groups/{group_id}/projects;acl`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `group_id` | path | yes | integer | The tenant group id. |
| `If-Match` | header | yes | string | Current ETag of the ACL, from the `tag` attribute or `ETag` header of GET. |

#### Body

`application/xml` (required), root element `<acl>`

```xml
<acl tag="{etag}">
  <group id="{owner_role_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{admin_role_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{developer_role_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>
```

### Responses

| Status | Meaning |
| --- | --- |
| `204` | ACL replaced |
| `400` | Bad Request — "Not a tenant group", `If-Match` header missing ("Missing If-Match Header"), `tag` attribute differs from `If-Match`, an entry without a valid `id`, an invalid flag value, or no entry with `changeACL="1"`. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `403` | Forbidden — the caller may not change this ACL. |
| `404` | Not Found — "Group not found" |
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
curl -X PUT "https://api.cloudbackend.com/v1/groups/{group_id}/projects;acl" \
  -H "Authorization: WRAP access_token=<session_token>" \
  -H "If-Match: {if-match}" \
  -H "Content-Type: application/xml; charset=utf-8" \
  -d '<acl tag="{etag}">
  <group id="{owner_role_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{admin_role_id}" read="1" write="1" delete="1" changeACL="1" />
  <group id="{developer_role_id}" read="1" write="0" delete="0" changeACL="0" />
</acl>'
```

---
