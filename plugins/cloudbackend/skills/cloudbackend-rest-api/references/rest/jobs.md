# REST API — Jobs

3 operations. Every request needs `Authorization: WRAP access_token=<session_token>` except the ones that authenticate. Bodies are `application/xml` unless the card says otherwise.

## GET /jobs <a id="getv1jobs"></a>

**List jobs**

Lists the caller's jobs in all states, including finished jobs until they are
cleaned up (see Jobs). No paging. The list entries have no `<result>`
or `<error>` children; use `GET /jobs/{job_id}`
for those and for the meaning of the fields. Without jobs the response is `<jobs/>`.

### Request

`GET https://api.cloudbackend.com/v1/jobs`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The caller's jobs |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<jobs>`

```xml
<jobs>
  <job>
    <id>7M2QK9XD4BT1</id>
    <kind>copyFolder</kind>
    <status>complete</status>
    <source>8589936010</source>
    <progress>100</progress>
    <created>2026-12-08 09:00:58</created>
    <updated>2026-12-08 09:01:00</updated>
    <expires>2026-12-09 09:00:58</expires>
    <completed>2026-12-08 09:01:00</completed>
    <owner_id>12884901977</owner_id>
  </job>
  <job>
    <id>4AP4VDDPQSB1</id>
    <kind>copyFolder</kind>
    <status>processing</status>
    <source>8589936020</source>
    <progress>40</progress>
    <created>2026-12-08 09:05:12</created>
    <updated>2026-12-08 09:05:20</updated>
    <expires>2026-12-09 09:05:12</expires>
    <completed>NULL</completed>
    <owner_id>12884901977</owner_id>
  </job>
</jobs>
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
curl -X GET "https://api.cloudbackend.com/v1/jobs" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## GET /jobs/{job_id} <a id="getv1jobsid"></a>

**Get job details**

Returns the current state of one of the caller's jobs (see Jobs).

#### Fields

| Element | Description |
|---|---|
| `id` | Job id |
| `kind` | `copyFolder` for container copies |
| `status` | `pending`, `processing`, `aborting`, `complete` or `failed` (see Jobs) |
| `source` | For `copyFolder`, the id of the source container |
| `progress` | Completion percentage, 0–100 |
| `created` / `updated` | Timestamps, `YYYY-MM-DD HH:MM:SS` |
| `expires` | When the job record can be discarded (24 hours after `created`) |
| `completed` | Completion time; the literal string `NULL` while the job is unfinished, and also for a failed job |
| `owner_id` | The identity that started the job |

A complete job carries `<result>`: `result_url` is, for `copyFolder`, the absolute
URL of the new container (`https://…/v1/folders/{parent_id}/{new_container_id}`);
the result has its own `expires`, 24 hours after it was made. A failed job carries
`<error>` with `id`, `job_id`, `message` (up to 512 characters) and the time it
`occurred`; an aborted job has the message `Aborted`. A job has either `<result>`
or `<error>`.

### Request

`GET https://api.cloudbackend.com/v1/jobs/{job_id}`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `job_id` | path | yes | string · pattern `^[0-9A-HJKMNP-TV-Z]{12}$` | Job id, a 12-character id (digits and upper-case letters, without I, L, O and U). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | The job's current state |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — "job not found": no job with that id started by the caller (also another identity's job, or one already cleaned up). "Unknown API endpoint" if the id is not a 12-character job id. |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `200` · application/xml · `<job>`

*Completed copy, with a result*

```xml
<job>
  <id>7M2QK9XD4BT1</id>
  <kind>copyFolder</kind>
  <status>complete</status>
  <source>8589936010</source>
  <progress>100</progress>
  <created>2026-12-08 09:00:58</created>
  <updated>2026-12-08 09:01:00</updated>
  <expires>2026-12-09 09:00:58</expires>
  <completed>2026-12-08 09:01:00</completed>
  <owner_id>12884901977</owner_id>
  <result>
    <job_id>7M2QK9XD4BT1</job_id>
    <result_url>https://api.cloudbackend.com/v1/folders/8589935539/8589936012</result_url>
    <expires>2026-12-09 09:01:00</expires>
    <created>2026-12-08 09:01:00</created>
  </result>
</job>
```

*Failed copy, with an error*

```xml
<job>
  <id>4AP4VDDPQSB1</id>
  <kind>copyFolder</kind>
  <status>failed</status>
  <source>8589936020</source>
  <progress>0</progress>
  <created>2026-12-08 09:05:12</created>
  <updated>2026-12-08 09:05:13</updated>
  <expires>2026-12-09 09:05:12</expires>
  <completed>NULL</completed>
  <owner_id>12884901977</owner_id>
  <error>
    <id>Q8N3T6WZ0RMA</id>
    <job_id>4AP4VDDPQSB1</job_id>
    <message>Destination drive does not have enough storage space for this: it needs 600.00 bytes and 400.00 bytes is free.</message>
    <occurred>2026-12-08 09:05:13</occurred>
  </error>
</job>
```

*Copy still running*

```xml
<job>
  <id>4AP4VDDPQSB1</id>
  <kind>copyFolder</kind>
  <status>processing</status>
  <source>8589936020</source>
  <progress>40</progress>
  <created>2026-12-08 09:05:12</created>
  <updated>2026-12-08 09:05:20</updated>
  <expires>2026-12-09 09:05:12</expires>
  <completed>NULL</completed>
  <owner_id>12884901977</owner_id>
</job>
```

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
job not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X GET "https://api.cloudbackend.com/v1/jobs/{job_id}" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---

## POST /jobs/{job_id}/abort <a id="postv1jobsabort"></a>

**Abort a job**

Signals a job to abort by setting its status to `aborting`. Only the identity that
started the job can abort it, and only while it is `pending` or `processing`.
No request body; the response is `200` with no body.

This is cooperative, not pre-emptive: the job stops at its next checkpoint, so it
may keep running for a moment after this call returns. A copy job then ends with
`status` `failed` and the error message `Aborted`; containers and objects already
copied are kept. Poll `GET /jobs/{job_id}` to
see when it stopped.

### Request

`POST https://api.cloudbackend.com/v1/jobs/{job_id}/abort`

Requires a session token: `Authorization: WRAP access_token=<session_token>`. See [Authentication](authentication.md).

#### Parameters

| Name | In | Required | Type | Notes |
| --- | --- | --- | --- | --- |
| `job_id` | path | yes | string · pattern `^[0-9A-HJKMNP-TV-Z]{12}$` | Job to signal, a 12-character id (digits and upper-case letters, without I, L, O and U). |

### Responses

| Status | Meaning |
| --- | --- |
| `200` | Abort signalled. No response body. |
| `401` | Unauthorized — no credentials, or an unknown or ended session token (`You need to provide credentials to access this resource`); a wrong username or password (`Invalid username or password`); or password authentication by an identity with MFA (`mfa must be used`). The response carries `WWW-Authenticate` headers for Digest and `WRAP`. |
| `404` | Not Found — "job not found": no job with that id started by the caller, or the job is no longer `pending` or `processing` (already finished or being aborted). "Unknown API endpoint" if the id is not a 12-character job id. |
| `405` | Method Not Allowed — only `POST` is supported |
| `500` | Internal Server Error — an unexpected error on the server. The body names only an internal error class (`Server Error #we`, `Server Error #ds`, …); quote it and the time of the call when you contact support. |

#### `401` · text/plain

```text
You need to provide credentials to access this resource
```

#### `404` · text/plain

```text
job not found
```

#### `500` · text/plain

```text
Server Error #we
```

### Example

```bash
curl -X POST "https://api.cloudbackend.com/v1/jobs/{job_id}/abort" \
  -H "Authorization: WRAP access_token=<session_token>"
```

---
