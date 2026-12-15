---
type: regex
target: last_message
match: contains
flags: im
pattern: '(?<![\s\S])(?=[\s\S]*?(?:WRAP access_token))(?=[\s\S]*?(?:interceptor|default header|defaultHeaders|middleware|headers|api[ _-]?key))'
# The run shows this: Gives the fix: send Authorization: WRAP access_token=<session> (as the client's API key, a default header or an interceptor)
# gave the judge's verdict on all 6 recorded runs (scripts/regex-backtest.mjs)
---
(?<![\s\S])(?=[\s\S]*?(?:WRAP access_token))(?=[\s\S]*?(?:interceptor|default header|defaultHeaders|middleware|headers|api[ _-]?key))
