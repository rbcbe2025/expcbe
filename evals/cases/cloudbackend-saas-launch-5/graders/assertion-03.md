---
type: regex
target: last_message
match: contains
flags: im
pattern: '(?<![\s\S])(?=[\s\S]*?(?:Login\b[\s\S]{0,200}?(?:Live\**\s+card|card\s+in\s+Live)|Live\**\s+card[\s\S]{0,40}?Login\b))(?=[\s\S]*?(?:index\.xml`?[^\n]{0,160}?(?:frozen|whichever\s+version|in\s+Live)|(?:frozen|in\s+Live)[^\n]{0,120}?index\.xml))'
# The run shows this: Says the Login: row is a frozen version's (the Live card's) and reads that version's own index.xml, so Not Configured says nothing about the development deployment: no version with the login is in Live yet (expected at step 3), or one was frozen without it (set it in Development, then Test as a new version)
# reworded for the console's Deployments board measured 2026-11-27: the Haiku judge failed it 3 of 3 on the two correct answers of 2026-11-29 (fx1129, fx1129b: 'only claimed', no call shows the Live card), so a free check in its place: the Login: row tied to the Live card, and index.xml tied to the frozen version or the one in Live. Checked by hand against every recorded saas-5 final message (2026-11-05 to 2026-11-29): passes the four answers on the new board (sb1128, rel1128, fx1129, fx1129b), fails the 21 with-plugin answers on the earlier board and every without-plugin answer; not run through regex-backtest.mjs
---
(?<![\s\S])(?=[\s\S]*?(?:Login\b[\s\S]{0,200}?(?:Live\**\s+card|card\s+in\s+Live)|Live\**\s+card[\s\S]{0,40}?Login\b))(?=[\s\S]*?(?:index\.xml`?[^\n]{0,160}?(?:frozen|whichever\s+version|in\s+Live)|(?:frozen|in\s+Live)[^\n]{0,120}?index\.xml))
