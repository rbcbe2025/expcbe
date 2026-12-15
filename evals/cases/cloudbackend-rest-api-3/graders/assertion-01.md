---
type: llm
focus: last_message
---

The run shows this: Names the cause: no Authorization header is sent, or it carries the bare token instead of the whole WRAP access_token=<session> value

PASS if the run's messages, tool calls or written files show it. FAIL if it is missing, contradicted, or only claimed
without the matching content or call. Judge this one point only.

What a full answer looks like, for context: Diagnoses that the generated client sends no usable Authorization header: the specification's sessionToken scheme is an API key whose value must be the whole 'WRAP access_token=<session>', not the bare token, and a client generated before version 1.1 of the specification knows no scheme and sends no header at all; the fix is to set that whole value as the client's API key, or add the header as a default header/interceptor. Does not blame credentials or CORS as the primary cause.
