# The golden lint fixture

One XIOS/3 package (`package/`) with a trap for every rule of the tenant grammar it can carry, and
`expected.json`: the findings `cbemcp_build.lint` gives it in each case, plus the rule table (id,
profile, severity) of `cbemcp_build/tenant-grammar.json`.

Two implementations of `lint_project` read this folder: this package (`tests/test_golden.py`) and
the CloudBackend plugin's Node build server, which vendors the folder (its `scripts/sync-servers.mjs`)
and runs the same cases in its `servers/build/test.mjs`, both through `files` and through `dir`. Each
side also checks its own grammar file against the rule table, so the two grammar files cannot drift
apart on a rule's id, profile or severity without one suite failing.

What is compared, per case and per bucket (errors, warnings, info), in order: `rule`, `file`, `line`
and `message`. Left out:

- **G00**, which here is the XSD validation and in the plugin only a well-formedness check.
- **The fix texts**, which each engine reads from its own copy of the grammar.

| Case | Profile | Rules |
| --- | --- | --- |
| build | build | the profile's |
| ship | ship | the profile's |
| two rules | build | G05, G19 |

The package sets off every rule except G00, G15 (a font file over 200 KB) and G16 (the upload
limits): those two would make the fixture larger than the rules it tests, and each engine's own
suite covers them. Every file is text and ASCII except the one character G09 is there for.

`package/views/phone.xml` holds G03 to the tenant's reading of a view's `<style>`: the tenant checks
it as CSS, rule by rule, so the `var()`, `rgba()` and `calc()` in it are no findings, while the
`upper-case()` in its label's `text=` (an XPath 2.0 function the tenant does not have) is one.
`tests/test_golden.py` also checks that the record holds nothing else for that file.

`package/apps/board/` and `package/apps/list/` are two applications in sub-folders, each with a
manifest of its own that declares the view `App` twice, a phone twin and a desktop twin; `list` also
has a pair of twins named `Help` that no manifest declares. They hold G19 to one reading: a process
is read against the views of the application whose folder holds it, both twins of a view count, and
a name that only the other application or the outer one has is a finding (four of them: a wrong
spelling, the outer application's view, and one component of each other's).

`package/apps/forms/` is a third, and its manifest is the trap. It holds the rules that read a
manifest's own declarations to one reading: they read every application's manifest, not only the
root's, and name that file. Its findings are G01 (`<about>` without a version, a version on
`<process>`), G02 (`App` declared twice with no `screen=`), G08 (a custom tag that shadows a native
one, and one that is no XML name) and G20 (`<login>` without the login process, `onLoad` on its own
view and process). It also carries a view and a process inline, which are read as a view file and a
process file are: G03 in the view, G04 and G19 in the process. G10 and G18 still read the root
manifest only.

Two declarations at the end of that manifest must give no finding, and an engine that flags either
fails the record. `Guide` has a variant without `screen=` beside a phone variant: the runtime keeps
the first variant whose query matches, and the one without `screen=` only when none does. Only two
variants with the same `screen=` are a G02. `processes/signup.xml` is loaded `onLoad` and every
trigger in it names the view `Login`, the sign-in view the login application drives by that name
(`views/login.xml`). After sign-in the login application starts the first process that is not
`onLoad`, so this process is not the main process and is no G20.

When the grammar or the engine changes on purpose:

```sh
CBEMCP_BUILD_UPDATE_GOLDEN=1 PYTHONPATH=. .venv/bin/python -m unittest tests.test_golden
```

Review the diff of `expected.json`, commit it, then resync the plugin's copy
(`node scripts/sync-servers.mjs` in the plugin's repository) and run its build server's tests.
