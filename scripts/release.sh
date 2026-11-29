#!/usr/bin/env bash
# release.sh — the plugin release, stage by stage. Run by hand, on big, after review. The only push is to the `mirror`
# remote (the public GitHub repository the marketplace reads), and only when that remote exists.
#
#   scripts/release.sh --dry-run            print every stage's commands and hand-offs; run nothing
#   scripts/release.sh [--skip-evals] [--no-portal] [--no-push]
#   --no-push leaves the mirror push to the hand-off: run on big, push from pro (big's GitHub login gets 403); a release
#             cut on dev names the fast-forward of main that comes first
#
# Stages (plan 2026-11-04, Phase 2 parts C and E):
#   0  clean trees and tool versions          a  build the skills in the hub          b  sync the skills and the docs server
#   c  bump the version if plugins/ changed   d  .mcp.json, clients, README blocks, evals, marketplace, hub plugin.json
#   e  guard, context budget, server tests (when servers/ changed), validate, the servers answer, evals
#   f  pack, commit, tag, publish             h  portal, launch page, extension (hub)   i  record (RELEASES.md, _reports/plugin/)
# Publishing (f) copies dist/{marketplace.json,index.json,<zip>} into the hub's public/public/plugin/ (older zips stay,
# an installed archive source keeps resolving) and pushes main and the tags to `mirror`; without that remote it prints
# the hand-off. Evals (e): scripts/run-evals.sh runs the cases eval-plan.mjs selects (a case whose skill, case files
# or the plugin's servers and agents changed since its last run on that model; saturated cases only when their skill
# changed), with Opus 5.5 and the stored without-plugin baseline, then the same selection with Fable 5.1, with the
# plugin only; --skip-evals skips both. It needs Claude Code 2.1.269+ (on big), so elsewhere pass --skip-evals and run it
# on big. Environment: CBE_DOCS_HUB (the hub checkout; default ../estate-docs), RELEASE_EXTRA_REPOS (paths whose trees
# stage 0 also requires clean), RELEASE_EVAL_BUDGET / RELEASE_SECOND_MODEL_BUDGET (each pass's cost ceiling in USD).
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd)
hub=$(cd "${CBE_DOCS_HUB:-$here/../estate-docs}" 2>/dev/null && pwd || echo "${CBE_DOCS_HUB:-$here/../estate-docs}")
plugin="$here/plugins/cloudbackend"
dry=0 evals=1 portal=1 push=1
for a in "$@"; do
  case "$a" in
    --dry-run) dry=1 ;;
    --skip-evals) evals=0 ;;
    --no-portal) portal=0 ;;
    --no-push) push=0 ;;
    -h|--help) sed -n '2,/^[^#]/{/^#/p;}' "$0"; exit 0 ;;
    *) echo "unknown option: $a" >&2; exit 2 ;;
  esac
done

stage()   { printf '\n[%s] %s\n' "$1" "$2"; }
run()     { printf '    $ %s\n' "$1"; [ "$dry" = 1 ] || bash -c "$1"; }
note()    { printf '    %s\n' "$1"; }
handoff() { printf '    → hand-off: %s\n' "$1"; }
jsonf()   { node -e "const o=JSON.parse(require('fs').readFileSync('$1','utf8')); console.log($2)" 2>/dev/null || echo '?'; }
version() { jsonf "$plugin/.claude-plugin/plugin.json" 'o.version'; }
vendored() { sed -n 's/.*Source: \([^.]*commit [0-9a-f]*\).*/\1/p' "$plugin/servers/$1/VENDORED_FROM" 2>/dev/null | head -1; }
today=$(date +%Y-%m-%d)
[ "$dry" = 1 ] && note "DRY RUN: nothing below is executed"

stage 0 "clean trees and tool versions"
for repo in "$here" "$hub" ${RELEASE_EXTRA_REPOS:-}; do
  if [ ! -d "$repo/.git" ]; then note "$repo: not a git checkout"; [ "$dry" = 1 ] || exit 1; continue; fi
  # The hub's own release lets its AI notes (.ai/), drops waiting untracked in inbox/ and inbox/TRIAGE.md pass: no build
  # reads them (the hub's public/scripts/release-plan.mjs, Robin's call of 2026-11-23). The same holds here, for the hub only.
  if [ "$repo" = "$hub" ]; then
    dirty=$(git -C "$repo" status --porcelain | { grep -Ev '^.. \.ai/|^\?\? "?inbox/|^.. inbox/TRIAGE\.md$' || true; } | wc -l | tr -d ' ')
  else
    dirty=$(git -C "$repo" status --porcelain | wc -l | tr -d ' ')
  fi
  if [ "$dirty" != 0 ]; then note "$repo: $dirty uncommitted change(s)"; [ "$dry" = 1 ] || { echo "abort: commit or archive first" >&2; exit 1; }; else note "$repo: clean"; fi
done
branch=$(git -C "$here" rev-parse --abbrev-ref HEAD 2>/dev/null || echo '?')
if [ "$branch" = main ]; then note "branch main (testers follow main)"
else note "branch $branch (testers follow main: stage f's hand-off fast-forwards main to $branch before the push)"; fi
note "node $(node --version 2>/dev/null || echo missing) · claude $(claude --version 2>/dev/null | head -1 || echo missing) (evals need 2.1.269+) · $(python3 --version 2>/dev/null || echo 'python3 missing') (the hub's skills build)"

stage a "build the skills in the hub"
run "python3 '$hub/_tools/build_skills.py'"
if [ "$dry" = 0 ] && [ -n "$(git -C "$hub" status --porcelain -- public/public/skills)" ]; then
  handoff "the rebuilt skills changed: commit them in the hub, then rerun"
  exit 1
fi
[ "$dry" = 1 ] && handoff "if public/public/skills changed, commit in the hub before continuing"

stage b "sync the skills and the documentation server into the plugin"
run "node '$here/scripts/sync-skills.mjs'"
run "node '$here/scripts/sync-servers.mjs'"
[ "$dry" = 1 ] && note "a documentation server not staged in the hub yet stops the release here (exit 1)"

stage c "the version"
run "node '$here/scripts/bump-version.mjs'"
v=$(version)
note "version $v"

stage d ".mcp.json, clients, README blocks, evals, the portal's marketplace, the hub's plugin.json"
run "node '$here/scripts/gen-clients.mjs'"
run "node '$here/scripts/gen-evals.mjs'"

stage e "guard, the context budget, the servers' tests, validate, the servers answer, evals"
run "node '$here/scripts/guard.mjs'"
run "node '$here/scripts/context-budget.mjs'"
last=$(git -C "$here" tag --list 'v*' | sort -V | tail -1)
if [ -n "$last" ] && git -C "$here" diff --quiet "$last" -- plugins/cloudbackend/servers 2>/dev/null; then note "servers/ unchanged since $last: their tests skipped"
else run "node --test '$plugin/servers/build/test.mjs' '$plugin/servers/tenant/test.mjs'"; fi
run "claude plugin validate '$plugin' --strict"
run "claude plugin validate '$here' --strict"
# before anything is packed or pushed: a server that does not answer stops the release here, not after it is public
if [ "$dry" = 1 ]; then run "node '$here/scripts/check-servers.mjs' --deep"
elif ! node "$here/scripts/check-servers.mjs" --deep; then handoff "a server did not answer as promised; fix before packing"; exit 1; fi
if [ "$evals" = 0 ]; then note "evals skipped (--skip-evals)"
else
  run "'$here/scripts/run-evals.sh' '$v' --max-cost-usd ${RELEASE_EVAL_BUDGET:-40}"
  run "'$here/scripts/run-evals.sh' '$v-fable' --model claude-fable-5-1 --with-only --timeout-seconds 900 --max-cost-usd ${RELEASE_SECOND_MODEL_BUDGET:-40}"
  note "each pass prints its cases' scores against the stored baseline; a skill lower than its last release is a stop: read evals/results/$v-*.html"
fi

stage f "pack, commit, tag, publish"
run "node '$here/scripts/pack.mjs'"
if [ "$dry" = 1 ] || [ -n "$(git -C "$here" status --porcelain)" ]; then
  run "git -C '$here' add -A && git -C '$here' commit -m 'release $v'"
else note "nothing to commit"; fi
if git -C "$here" rev-parse -q --verify "refs/tags/v$v" >/dev/null 2>&1; then note "tag v$v exists"
else run "git -C '$here' tag 'v$v'"; fi
files="dist/marketplace.json dist/index.json dist/cloudbackend-$v.zip"
run "mkdir -p '$hub/public/public/plugin' && cd '$here' && cp $files '$hub/public/public/plugin/'"
note "the hub's public/public/plugin/ holds $v beside every older zip (never removed: an installed archive source keeps resolving)"
note "stage h commits public/public/plugin/ and public/plugin.json in the hub, deploys the portal and the launch page, then releases the extension if it changed"
# Testers follow main and the work happens on dev (scripts/lib.mjs), so a release cut on another branch fast-forwards main
# to it before the push; `fetch .` refuses a main that has diverged. 2026-11-17: the release commit landed on dev and the
# --no-push hand-off left that step out.
pushcmd="git -C <this repo> push mirror main --tags"
ff=""; [ "$branch" = main ] || ff="on big, git -C <this repo> fetch . $branch:main (a fast-forward), then "
if git -C "$here" remote get-url mirror >/dev/null 2>&1; then
  if [ "$push" = 0 ]; then handoff "--no-push: ${ff}from pro, $pushcmd"
  elif [ "$dry" = 1 ]; then
    [ "$branch" = main ] || run "git -C '$here' fetch . '$branch:main'"
    run "git -C '$here' push mirror main --tags"
  elif [ "$branch" = main ]; then
    # big's GitHub login cannot reach the mirror (403, 2026-11-07); pro's credential manager can
    if ! git -C "$here" push mirror main --tags; then handoff "the push was refused here: from pro, $pushcmd"; fi
  else handoff "on branch $branch (testers follow main): ${ff}from pro, $pushcmd"; fi
else handoff "no mirror remote yet: git remote add mirror <the GitHub repository>, then ${ff}$pushcmd"; fi
note "after the push: claude plugin marketplace update cloudbackend && claude plugin update cloudbackend@cloudbackend on a tester's machine shows $v"

stage h "the portal and the launch page, then the extension (the hub's release)"
# The hub's release.sh refuses an uncommitted tree, so the files this release wrote there (stage d: public/plugin.json;
# stage f: public/public/plugin/) are committed first, and nothing else. It then builds, tests and deploys the portal
# before the launch page, whose live e2e reads the portal's new marketplace (2026-11-17: both had to be run by hand).
#
# The Chrome extension rides along since 2026-11-29 (Robin's call): it bundles the skills, so it fell behind every plugin
# release that changed one. It goes in a second run, so that its own stage (browser tests, a rebuild from a clean tree)
# cannot hold back the portal and the launch page, which are this release. The hub's plan does nothing there when the
# extension has nothing new; when it has, the launch page follows it, to offer the new zip. A failure in that run is a
# hand-off, not a failed release: the hub's own record says where it stopped. The check in real Chrome stays a person's.
hubpaths="public/plugin.json public/public/plugin"
if [ "$portal" = 0 ]; then
  note "skipped (--no-portal)"
  handoff "in the hub: git add $hubpaths && git commit -m 'plugin $v: marketplace, index and zip', then public/scripts/release.sh --apply --only portal,launch, then public/scripts/release.sh --apply --only extension,launch"
else
  if [ "$dry" = 1 ] || [ -n "$(git -C "$hub" status --porcelain -- $hubpaths)" ]; then
    run "git -C '$hub' add -- $hubpaths && git -C '$hub' commit -q -m 'plugin $v: marketplace, index and zip' -- $hubpaths"
  else note "the hub already has $v's files committed"; fi
  run "'$hub/public/scripts/release.sh' --apply --only portal,launch"
  if ! run "'$hub/public/scripts/release.sh' --apply --only extension,launch"; then
    handoff "the extension was not released: in the hub, read the newest _reports/release/ record, then public/scripts/release.sh --apply --only extension,launch"
  fi
fi

stage i "record"
skills_gen=$(jsonf "$plugin/SKILLS.json" 'o.generated')
docs_src=$(vendored docs); build_src="in the plugin"
row="| $v | $today | $skills_gen | docs: ${docs_src:-?} · build: $build_src | $( [ "$evals" = 0 ] && echo 'evals skipped' || echo "evals: evals/results/$v-*" ) |"
note "RELEASES.md row: $row"
run "printf '%s\n' '$row' >> '$here/RELEASES.md' && git -C '$here' add RELEASES.md && git -C '$here' commit -m 'release $v: record'"
run "mkdir -p '$hub/_reports/plugin' && node -e \"require('fs').writeFileSync('$hub/_reports/plugin/$today.json', JSON.stringify({version:'$v',date:'$today',skills_generated:'$skills_gen',servers:{docs:'${docs_src:-?}',build:'$build_src'},evals:$evals,portal:$portal},null,2)+'\\n')\""
handoff "the report in the hub's _reports/plugin/ is committed there by the hub's own workflow"
printf '\nrelease %s: done%s\n' "$v" "$( [ "$dry" = 1 ] && echo ' (dry run)' )"
