// Tests for the build server: node --test servers/build/test.mjs (zero dependencies, no network).
// The seeded project carries the traps the workflow exists to catch before an upload: a view file named view.xml,
// a <select> in a view, a call operation with step=, version on <process>, and a hex colour in a stylesheet. The
// expectations mirror the Python reference implementation's tests, rule by rule. golden/ is that implementation's
// golden fixture (vendored by scripts/sync-servers.mjs): its findings and rule table must come out the same here.
// The package-folder group reads the eval fixture tasktrack from this repository; the last group drives the server
// over stdio as Claude Code does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GRAMMAR_PATH, Package, ToolError, TOOLS, XmlSyntaxError, benchmark, checkRelativePath, lint, loadGrammar, measure, parseXml } from './index.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const PLUGIN = join(HERE, '..', '..');
const REPO = join(PLUGIN, '..', '..');
const GOLDEN = join(HERE, 'golden');
const TASKTRACK = join(REPO, 'evals', 'fixtures', 'tasktrack');
// cbemcp-build, when its checkout sits next to this repository (or CBEMCP_BUILD names it): its own grammar file.
const CBEMCP_BUILD = process.env.CBEMCP_BUILD || join(REPO, '..', 'mcp-cloudbackend', 'cbemcp-build');
const UPSTREAM_GRAMMAR = join(CBEMCP_BUILD, 'cbemcp_build', 'tenant-grammar.json');

const MANIFEST = `<?xml version="1.0" encoding="UTF-8"?>
<application xmlns:xlink="http://www.w3.org/1999/xlink" name="notes" icon="icon://note" instances="1">
  <settings/>
  <about version="1.0"><description>Notes</description></about>
  <theme name="notes" tokens="true">
    <tokens>
      <font-sans>system-ui, sans-serif</font-sans>
      <text-md>14px</text-md>
    </tokens>
    <colors>
      <color name="primary">#1e3a8a</color>
      <color name="on-primary">#ffffff</color>
    </colors>
  </theme>
  <view name="Notes" xlink:actuate="onLoad" xlink:href="views/notes.xml"/>
  <process xlink:actuate="onLoad" xlink:href="processes/notes.xml"/>
</application>
`;
const VIEW = `<?xml version="1.0" encoding="UTF-8"?>
<view xmlns:xlink="http://www.w3.org/1999/xlink" name="Notes" mode="main" title="Notes">
  <panel name="root" type="rows" width="100%" height="100%">
    <input name="search" width="100%" placeholder="Search"/>
    <iconlist name="items" layout="vertical" width="100%" height="fill">
      <rule match="db:object">
        <item text="{substring-before(@name, '.xml')}"/>
      </rule>
    </iconlist>
    <button name="save" text="Save"/>
  </panel>
</view>
`;
const PROCESS = `<?xml version="1.0" encoding="UTF-8"?>
<process xmlns:xlink="http://www.w3.org/1999/xlink" name="notesProcess">
  <trigger view="Notes" event="Loaded" step="init"/>
  <trigger view="Notes" component="save" event="Select" step="saveNote"/>
  <step id="init">
    <alias name="itemsUrl" value="home://Notes/Items" model="value"/>
    <operation name="bind" value="{$itemsUrl}">
      <component view="Notes" name="items" select="/db:result"/>
    </operation>
  </step>
  <step id="saveNote">
    <alias name="stamp" value="{format-date('now', 'yyyy-MM-dd')}" model="value"/>
    <operation name="call" value="init"/>
  </step>
</process>
`;
const CSS = `.notes { padding: 8px; color: var(--xios-color-on-surface); }\n`;

const f = (path, content) => ({ path, content });
const good = () => [f('index.xml', MANIFEST), f('views/notes.xml', VIEW), f('processes/notes.xml', PROCESS), f('layout/app.css', CSS)];
/** The seeded traps: view.xml, a <select>, call step=, version on <process>, a hex colour in the stylesheet. */
const trap = () => [
  f('index.xml', MANIFEST.replace('xlink:href="views/notes.xml"', 'xlink:href="views/view.xml"').replace('xlink:href="processes/notes.xml"', 'xlink:href="processes/process.xml"')),
  f('views/view.xml', VIEW.replace('<button name="save" text="Save"/>', '<button name="save" text="Save"/>\n    <select name="kind"><option>a</option></select>')),
  f('processes/process.xml', PROCESS.replace('<process xmlns:xlink', '<process version="1" xmlns:xlink').replace('<operation name="call" value="init"/>', '<operation name="call" step="init"/>')),
  f('layout/app.css', '.notes { color: #336699; }\n'),
];
const rulesOf = (findings) => new Set(findings.map((x) => x.rule));
const withView = (view) => [f('index.xml', MANIFEST), f('views/notes.xml', view), f('processes/notes.xml', PROCESS)];
const withProcess = (process) => [f('index.xml', MANIFEST), f('views/notes.xml', VIEW), f('processes/notes.xml', process)];
const withManifest = (manifest) => [f('index.xml', manifest), f('views/notes.xml', VIEW), f('processes/notes.xml', PROCESS)];

// ---- the grammar file --------------------------------------------------------------------------------------------

test('the grammar is read from the plugin\'s own skill reference and has the twenty-one rules', () => {
  const rel = relative(PLUGIN, GRAMMAR_PATH).split(/[\\/]/);
  assert.deepEqual([rel[0], ...rel.slice(2)], ['skills', 'references', 'tenant-grammar.json'], GRAMMAR_PATH);
  assert.ok(existsSync(GRAMMAR_PATH), `${GRAMMAR_PATH} is missing: the skill moved? GRAMMAR_PATH in index.mjs is the one place it is named`);
  const data = JSON.parse(readFileSync(GRAMMAR_PATH, 'utf8'));
  assert.deepEqual(data.rules.map((r) => r.id), Array.from({ length: 21 }, (_, n) => `G${String(n).padStart(2, '0')}`));
  const g = loadGrammar();
  assert.equal(g.rules.size, 21);
  for (const r of g.rules.values()) for (const k of ['title', 'profile', 'severity', 'message', 'fix']) assert.ok(r[k], `${r.id} lacks ${k}`);
  assert.ok(g.allowedFunctions.has('format-date') && g.allowedFunctions.has('substring-before'));
  assert.equal(typeof g.functionsStatus, 'string');
  assert.equal(g.limits.max_files, 500);
});

test('the server source is ASCII only', () => {
  assert.match(readFileSync(join(HERE, 'index.mjs'), 'utf8'), /^[\x00-\x7f]*$/);
});

// ---- the seeded traps ------------------------------------------------------------------------------------------------

test('the good project is clean in both profiles', () => {
  for (const profile of ['build', 'ship']) {
    const r = lint(good(), profile);
    assert.deepEqual(r.errors, [], profile);
    assert.equal(r.ok, true);
    assert.equal(r.grammar_version, loadGrammar().version);
  }
});

test('the seeded traps yield exactly G01, G02, G04, G05 under build and G10 as well under ship', () => {
  const build = lint(trap(), 'build');
  assert.equal(build.ok, false);
  assert.deepEqual([...rulesOf(build.errors)].sort(), ['G01', 'G02', 'G04', 'G05']);
  const byRule = Object.fromEntries(build.errors.map((e) => [e.rule, e]));
  assert.equal(byRule.G02.file, 'views/view.xml');
  assert.equal(byRule.G04.file, 'processes/process.xml');
  assert.equal(byRule.G05.file, 'views/view.xml');
  assert.match(byRule.G01.message, /version/);
  for (const e of build.errors) { assert.ok(e.fix, e.rule); assert.ok(e.line >= 0); }
  const ship = lint(trap(), 'ship');
  assert.deepEqual([...rulesOf(ship.errors)].sort(), ['G01', 'G02', 'G04', 'G05', 'G10']);
  assert.equal(ship.errors.find((e) => e.rule === 'G10').file, 'layout/app.css');
});

test('each trap alone names its rule with its line', () => {
  const t = Object.fromEntries(trap().map((x) => [x.path, x.content]));
  let r = lint([f('index.xml', MANIFEST.replace('views/notes.xml', 'views/view.xml')), f('views/view.xml', VIEW), f('processes/notes.xml', PROCESS)], 'build', ['G02']);
  assert.deepEqual(r.errors.map((e) => e.rule), ['G02']);
  // the <select> and the <option> inside it are two findings on the same line
  r = lint([f('index.xml', MANIFEST), f('views/notes.xml', t['views/view.xml']), f('processes/notes.xml', PROCESS)], 'build', ['G05']);
  assert.deepEqual(r.errors.map((e) => [e.line, e.message.split(': ')[1].slice(0, 8)]), [[11, '<select>'], [11, '<option>']]);
  r = lint([f('index.xml', MANIFEST), f('views/notes.xml', VIEW), f('processes/notes.xml', t['processes/process.xml'])], 'build', ['G04']);
  assert.deepEqual(r.errors.map((e) => [e.rule, e.line]), [['G04', 13]]);
});

// ---- the rules one by one --------------------------------------------------------------------------------------------

test('G01: a missing manifest and a wrong root', () => {
  assert.deepEqual([...rulesOf(lint([f('views/notes.xml', VIEW)], 'build', ['G01']).errors)], ['G01']);
  assert.match(lint([f('index.xml', "<view name='x'/>")], 'build', ['G01']).errors[0].message, /not <application>/);
});

test('G02: the same view name with distinct screens is allowed', () => {
  const one = '<view name="Notes" xlink:actuate="onLoad" xlink:href="views/notes.xml"/>';
  const screens = MANIFEST.replace(one, '<view name="Notes" screen="phone" xlink:actuate="onLoad" xlink:href="views/notes.xml"/>\n  <view name="Notes" screen="(min-width: 601px)" xlink:actuate="onLoad" xlink:href="views/notes.xml"/>');
  assert.deepEqual(lint(withManifest(screens), 'build', ['G02']).errors, []);
  const twice = MANIFEST.replace(one, `${one}\n  ${one}`);
  assert.deepEqual([...rulesOf(lint(withManifest(twice), 'build', ['G02']).errors)], ['G02']);
});

test('G02: one variant without screen= is the one kept when no query matches; two with the same screen= are a finding', () => {
  const one = '<view name="Notes" xlink:actuate="onLoad" xlink:href="views/notes.xml"/>';
  const phone = '<view name="Notes" screen="phone" xlink:actuate="onLoad" xlink:href="views/notes.xml"/>';
  const g02 = (views) => lint(withManifest(MANIFEST.replace(one, views)), 'build', ['G02']).errors;
  // the default first and a phone variant after it, as the runtime documents (and workshop is built)
  assert.deepEqual(g02(`${one}\n  ${phone}`), []);
  assert.deepEqual(g02(`${phone}\n  ${one}`), []);
  // two defaults, or two variants with one query: the finding is on the declaration that repeats it
  assert.deepEqual(g02(`${one}\n  ${phone}\n  ${phone}`).map((e) => e.line), [17]);
  assert.deepEqual(g02(`${one}\n  ${phone}\n  ${one}`).map((e) => e.line), [17]);
  assert.match(g02(`${one}\n  ${phone}\n  ${phone}`)[0].message, /'Notes' is declared 3 times without a distinct screen= on each/);
});

test('G03: unknown functions are named, methods and quoted text are not', () => {
  const r = lint(withProcess(PROCESS.replace("{format-date('now', 'yyyy-MM-dd')}", "{formatDate('now')} {#Notes#search.getValue()}")), 'build', ['G03']);
  assert.deepEqual(r.errors.map((e) => e.rule), ['G03']);
  assert.match(r.errors[0].message, /formatDate\(\)/);
  assert.equal(r.xpath_functions_status, 'to be measured on a tenant');
  assert.deepEqual(lint(withProcess(PROCESS.replace("{format-date('now', 'yyyy-MM-dd')}", "{translate($x, 'a(b', '')}")), 'build', ['G03']).errors, []);
});

test('G03: operators, node tests and the measured login-data and url-param are not flagged', () => {
  const expr = "{'{$a}' = '1' and ('{$b}' = '1' or 1 = 1)} {6 div(2)} {7 mod(3)} {home://x.xml#/a/text()} {/a/node()} {login-data(username)} {url-param(lang)}";
  assert.deepEqual(lint(withProcess(PROCESS.replace("{format-date('now', 'yyyy-MM-dd')}", expr)), 'build', ['G03']).errors, []);
  const [error] = lint(withProcess(PROCESS.replace("{format-date('now', 'yyyy-MM-dd')}", `${expr} {bogus-fn(1)}`)), 'build', ['G03']).errors;
  assert.match(error.message, /bogus-fn\(\)/);
});

test('G03: no CSS in a view\'s <style> is read as XPath', () => {
  // the tenant checks a view's <style> as CSS, rule by rule: a brace there opens a rule, never an expression
  const cdata = '  <style><![CDATA[\n    .xios-root { --gap: calc(var(--xios-space-2) * 2); }\n    .xios-button { background: rgba(0, 0, 0, 0.08); }\n  ]]></style>\n';
  const plain = '  <style>\n    .xios-label { width: calc(100% - var(--gap)); }\n  </style>\n';
  for (const style of [cdata, plain]) {
    const view = VIEW.replace('  <panel name="root"', `${style}  <panel name="root"`);
    assert.deepEqual(lint(withView(view), 'build', ['G03']).errors, []);
    const still = view.replace('<button name="save" text="Save"/>', '<button name="save" text="{upper-case(@name)}"/>');
    const [error, ...more] = lint(withView(still), 'build', ['G03']).errors;
    assert.deepEqual(more, []);
    assert.match(error.message, /upper-case\(\)/);
  }
});

test('G06: a script needs a start step', () => {
  const process = PROCESS.replace('<trigger view="Notes" event="Loaded" step="init"/>', '<script href="notes.v1.js"/>\n  <trigger view="Notes" event="Loaded" step="init"/>');
  const files = [...withProcess(process), f('processes/notes.v1.js', 'export function init() {}\n')];
  assert.deepEqual([...rulesOf(lint(files, 'build', ['G06']).errors)], ['G06']);
  const fixed = process.replace('<step id="init">', '<step id="start"><alias name="p" value="started"/></step>\n  <step id="init">');
  assert.deepEqual(lint([...withProcess(fixed), files[3]], 'build', ['G06']).errors, []);
});

test('G07: links resolve inside the package', () => {
  const view = VIEW.replace('<panel name="root"', '<style href="../styles/app.css"/>\n  <panel name="root"');
  assert.deepEqual([...rulesOf(lint(withView(view), 'build', ['G07']).errors)], ['G07']);
  assert.deepEqual(lint([...withView(view), f('styles/app.css', '.x{}')], 'build', ['G07']).errors, []);
  const escaping = VIEW.replace('<panel name="root"', '<style href="../../outside.css"/>\n  <panel name="root"');
  const [error] = lint([...withView(escaping), f('outside.css', '')], 'build', ['G07']).errors;
  assert.match(error.message, /escapes/);
});

test('G07: a binary file in the package resolves, by binaries and by dir', () => {
  const view = VIEW.replace('<panel name="root"', '<image name="logo" href="../media/logo.png"/>\n  <panel name="root"');
  assert.deepEqual([...rulesOf(lint(withView(view), 'build', ['G07']).errors)], ['G07']);
  assert.deepEqual(lint(withView(view), 'build', ['G07'], { binaries: ['media/logo.png'] }).errors, []);
  const root = mkdtempSync(join(tmpdir(), 'cbe-build-bin-'));
  try {
    for (const [rel, content] of [['index.xml', MANIFEST], ['views/notes.xml', view], ['processes/notes.xml', PROCESS], ['media/logo.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1])]]) {
      mkdirSync(dirname(join(root, rel)), { recursive: true }); writeFileSync(join(root, rel), content);
    }
    const r = TOOLS.lint_project.run({ dir: root, rules: ['G07'] });
    assert.deepEqual(r.binary_not_read, ['media/logo.png']);
    assert.deepEqual(r.errors, []);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('G05: a schema name the hosted runtime registers no component for is a warning, under a panel only', () => {
  const bar = '<progressbar name="done" width="200" height="20"/>';
  const view = VIEW.replace('<input name="search"', `${bar}\n    <slider name="level" width="200"/>\n    <input name="search"`);
  assert.notEqual(view, VIEW);
  let r = lint(withView(view), 'build', ['G05']);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings.map((w) => [w.rule, w.file, w.line]), [['G05', 'views/notes.xml', 4]]);
  assert.match(r.warnings[0].message, /^views\/notes\.xml line 4: <progressbar> is a schema name the hosted runtime registers no component for/);
  assert.equal(lint(withView(view), 'ship').warnings.filter((w) => w.rule === 'G05').length, 1);
  // every measured name, and none of them once the package declares its own component for the tag
  const all = ['action', 'audiocontroller', 'browser', 'canvas', 'chart', 'chatrender', 'desktop', 'editor', 'expander', 'filepicker', 'icongrid',
    'info', 'launchpad', 'layout', 'media', 'movie', 'pipeline', 'player', 'plotly', 'progressbar', 'rating', 'react', 'shape', 'spinner',
    'texteditor', 'xmleditor', 'xycontrol', 'xylist', 'xymenu'];
  // music (drawn by 2026.11.0) and an empty row are schema names too, and are not flagged
  const quiet = ['music', 'row'];
  const many = VIEW.replace('<input name="search"', `${[...all, ...quiet].map((t) => `<${t} name="p_${t}"/>`).join('')}\n    <input name="search"`);
  assert.deepEqual(lint(withView(many), 'build', ['G05']).warnings.map((w) => w.message.match(/<(\w+)>/)[1]), all);
  const manifest = MANIFEST.replace('<settings/>', '<settings/>\n  <components><component name="Bar" tag="progressbar" class="CA_Bar" href="ui/bar.js"/></components>');
  assert.notEqual(manifest, MANIFEST);
  r = lint([f('index.xml', manifest), f('views/notes.xml', view), f('processes/notes.xml', PROCESS), f('ui/bar.js', '')], 'build', ['G05']);
  assert.deepEqual(r.warnings, []);
  // under a component the name may be that component's own child element: not flagged
  const inside = VIEW.replace('<item text=', '<info text="x"/><item text=');
  assert.notEqual(inside, VIEW);
  assert.deepEqual(lint(withView(inside), 'build', ['G05']).warnings, []);
  // the raw HTML finding keeps its words
  r = lint(withView(VIEW.replace('<input name="search"', '<select name="k"/>\n    <input name="search"')), 'build', ['G05']);
  assert.match(r.errors[0].message, /<select> is not a XIOS\/3 component$/);
});

test('G05: a row with components belongs in a table or form panel', () => {
  const row = '<row><label label="Name" text="Ada"/></row>';
  const at = (panel) => lint(withView(VIEW.replace('<input name="search"', `<panel name="p" ${panel}>${row}</panel>\n    <input name="search"`)), 'build', ['G05']);
  for (const ok of ['type="table"', 'type="form" cols="2"', 'type="{$kind}"']) assert.deepEqual(at(ok).warnings, [], ok);
  for (const [panel, type] of [['type="rows"', 'rows'], ['type="columns"', 'columns'], ['type="flow"', 'flow'], ['', 'flow']]) {
    const r = at(panel);
    assert.deepEqual(r.errors, []);
    assert.equal(r.warnings.length, 1, panel);
    assert.match(r.warnings[0].message, new RegExp(`line 4: <row> belongs in a panel of type table or form: in a ${type} panel`));
  }
});

test('G08: custom tags', () => {
  const manifest = MANIFEST.replace('<settings/>', '<settings/>\n  <components><component name="S" tag="status" class="CA_Status" href="ui/s.js"/><component name="T" tag="good-tag" class="CA_T" href="ui/t.js"/></components>');
  const r = lint([...withManifest(manifest), f('ui/s.js', ''), f('ui/t.js', '')], 'build', ['G08']);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings.map((w) => w.rule), ['G08']);
  assert.match(r.warnings[0].message, /shadows/);
});

test('G09: non-ASCII is a ship error only, with its line', () => {
  const view = VIEW.replace('text="Save"', 'text="Spara ändringar"');
  assert.deepEqual(lint(withView(view), 'build').errors, []);
  const [error] = lint(withView(view), 'ship', ['G09']).errors;
  assert.deepEqual([error.file, error.line], ['views/notes.xml', 10]);
});

test('G10: a hex outside the theme, a var() fallback, no theme, no font', () => {
  assert.deepEqual([...rulesOf(lint(withView(VIEW.replace('<button name="save" text="Save"/>', '<button name="save" text="Save" style="color:#ff0000"/>')), 'ship', ['G10']).errors)], ['G10']);
  assert.deepEqual(lint(withView(VIEW.replace('<button name="save" text="Save"/>', '<button name="save" text="Save" style="color:var(--xios-color-primary,#fff)"/>')), 'ship', ['G10']).errors, []);
  assert.match(lint(withManifest(MANIFEST.replace('tokens="true"', '')), 'ship', ['G10']).errors[0].message, /token block/);
  assert.match(lint(withManifest(MANIFEST.replace('<font-sans>system-ui, sans-serif</font-sans>', '')), 'ship', ['G10']).errors[0].message, /font/);
});

test('G10: a hex in a CSS comment or string is no colour, and the line still counts', () => {
  const css = '/* the seed was #0a84ff,\n   now a token */\nsvg[stroke="#ffffff"] { stroke: currentColor }\n'
    + ".x { background: url('#a1b') no-repeat }\n.y::after { content: \"#123\" }\n";
  assert.deepEqual(lint([...withView(VIEW), f('styles/app.css', css)], 'ship', ['G10']).errors, []);
  const [error] = lint([...withView(VIEW), f('styles/app.css', `${css}.z { color: #123456 }\n`)], 'ship', ['G10']).errors;
  assert.deepEqual([error.file, error.line], ['styles/app.css', 6]);
});

test('G11: an external fetch in JavaScript; the platform hosts are fine', () => {
  const [error] = lint([...good(), f('processes/notes.v1.js', 'export async function load() { return fetch("https://api.example.com/v1"); }\n')], 'build', ['G11']).errors;
  assert.match(error.message, /api\.example\.com/);
  assert.deepEqual(lint([...good(), f('processes/notes.v1.js', 'fetch("https://api.cloudbackend.com/v1/login")\n')], 'build', ['G11']).errors, []);
});

test('G12: secrets are reported by kind, never by value', () => {
  const token = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijklmnopqrstuvwxyz0123456789';
  const r = lint([...good(), f('processes/config.js', `const key = "${token}";\n`)], 'build', ['G12']);
  assert.equal(r.errors.length, 1);
  assert.match(r.errors[0].message, /JSON Web Token/);
  assert.ok(!JSON.stringify(r).includes(token));
});

test('G12: a password taken from an expression is no secret, a literal one is', () => {
  const bound = [...good(), f('processes/signup.xml', '<step><createUser password="{#Login#regPassword}" username="{$u}"/></step>\n')];
  assert.deepEqual(lint(bound, 'build', ['G12']).errors, []);
  const literal = [...good(), f('processes/signup.xml', '<step><createUser password="hunter2hunter2" username="{$u}"/></step>\n')];
  assert.deepEqual([...rulesOf(lint(literal, 'build', ['G12']).errors)], ['G12']);
});

test('G13: an unguarded home:// write on a tenant package is a warning', () => {
  const write = '<operation name="database" value="home://Notes"><create type="container" name="Items"/></operation>';
  const process = PROCESS.replace('<alias name="itemsUrl" value="home://Notes/Items" model="value"/>', write);
  const tenant = MANIFEST.replace('<settings/>', '<settings><path>tenant://</path></settings>');
  assert.deepEqual(lint([f('index.xml', tenant), f('views/notes.xml', VIEW), f('processes/notes.xml', process)], 'build', ['G13']).warnings.map((w) => w.rule), ['G13']);
  assert.deepEqual(lint(withProcess(process), 'build', ['G13']).warnings, []);
  const guarded = process.replace(write, `<operation name="decision" value="home://Notes/Items"><when exists="false">${write}</when></operation>`);
  assert.deepEqual(lint([f('index.xml', tenant), f('views/notes.xml', VIEW), f('processes/notes.xml', guarded)], 'build', ['G13']).warnings, []);
});

test('G14: render stylesheets', () => {
  const xsl = '<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform"><xsl:template match="/"><div><xsl:apply-templates select="item"/><br/></div></xsl:template></xsl:stylesheet>';
  const r = lint([...good(), f('xsl/detail.xsl', xsl)], 'ship', ['G14']);
  assert.deepEqual(r.errors.map((e) => e.message.split(': ').slice(1).join(': ').slice(0, 20)).sort(), ['a <br/>, which rende', 'xsl:apply-templates ']);
  const ok = '<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform"><xsl:template match="/"><xsl:for-each select="item"><p><xsl:value-of select="."/></p></xsl:for-each></xsl:template></xsl:stylesheet>';
  assert.deepEqual(lint([...good(), f('xsl/detail.xsl', ok)], 'ship', ['G14']).errors, []);
});

test('G15 and G16: sizes and binaries', () => {
  assert.deepEqual(lint([...good(), f('fonts/icons.woff2', 'x'.repeat(300000))], 'build', ['G15']).warnings.map((w) => w.rule), ['G15']);
  const [error] = lint([...good(), f('images/logo.png', '\x89PNG\x00\x00\x01\x02')], 'build', ['G16']).errors;
  assert.match(error.message, /not a text file/);
  const many = [...good(), ...Array.from({ length: 500 }, (_, i) => f(`data/${i}.xml`, '<x/>'))];
  assert.match(lint(many, 'build', ['G16']).errors[0].message, /files, the limit/);
});

test('G17: a proxy channel is information, not an error', () => {
  const process = PROCESS.replace('<alias name="itemsUrl" value="home://Notes/Items" model="value"/>',
    '<operation name="channel" value=""><name>llm</name><proxy>myProxy</proxy><protocol>PROXY</protocol></operation>\n    <alias name="itemsUrl" value="home://Notes/Items" model="value"/>');
  const r = lint(withProcess(process), 'build');
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.info.map((i) => [i.rule, i.file]), [['G17', 'processes/notes.xml']]);
  assert.match(r.info[0].message, /Deploy Anyway/);
});

test('G18: names and prefixes', () => {
  assert.deepEqual(lint(good(), 'ship', ['G18']).errors, []);
  assert.match(lint(withManifest(MANIFEST.replace('name="notes"', 'name="xiosnotes"')), 'ship', ['G18']).errors[0].message, /begins with xios/);
  assert.match(lint(withManifest(MANIFEST.replace('name="notes"', 'name="My Notes"')), 'ship', ['G18']).errors[0].message, /\[a-z0-9\]\+/);
  assert.match(lint(good(), 'ship', ['G18'], { deploymentName: 'Xios-App' }).errors[0].message, /deployment name/);
  assert.match(lint([...good(), f('xios-docs/a.txt', '')], 'ship', ['G18']).errors[0].message, /folder/);
});

test('G19: triggers and references resolve', () => {
  const r = lint(withProcess(PROCESS.replace('component="save"', 'component="svae"').replace('name="items" select', 'name="itmes" select')), 'build', ['G19']);
  assert.equal(r.errors.length, 2);
  assert.ok(r.errors.some((e) => e.message.includes('svae')) && r.errors.some((e) => e.message.includes('itmes')));
  assert.match(lint(withProcess(PROCESS.replace('<trigger view="Notes" event="Loaded"', '<trigger view="Main" event="Loaded"')), 'build', ['G19']).errors[0].message, /no view declares/);
  assert.match(lint(withProcess(PROCESS.replace("{format-date('now', 'yyyy-MM-dd')}", '{#Notes#serach}')), 'build', ['G19']).errors[0].message, /serach/);
  assert.deepEqual(lint(withProcess(PROCESS.replace("{format-date('now', 'yyyy-MM-dd')}", '{#Notes#m{$n}} {#Notes#mx{$n}}')), 'build', ['G19']).errors, []);
});

// An application in a sub-folder of another package (a desktop that carries its apps): an index.xml below the root
// whose root element is <application>. Its manifest declares the view App twice, a phone twin and a desktop twin, and
// its process names one component in each of the four forms G19 reads.
const NESTED_MANIFEST = `<?xml version="1.0" encoding="UTF-8"?>
<application xmlns:xlink="http://www.w3.org/1999/xlink" name="nested" instances="1">
  <about version="1.0"><description>Nested</description></about>
  <view name="App" screen="phone" xlink:actuate="onRequest" xlink:href="views/app-phone.xml"/>
  <view name="App" screen="(min-width: 601px)" xlink:actuate="onRequest" xlink:href="views/app.xml"/>
  <process xlink:actuate="onRequest" xlink:href="processes/app.xml"/>
</application>
`;
const twin = (name, components) => `<view name="${name}">\n  <panel name="root" type="rows">\n${components.map((c) => `    <button name="${c}" text="${c}"/>`).join('\n')}\n  </panel>\n</view>\n`;
const usesComponent = (view, component) => `<process name="app">
  <trigger view="${view}" component="${component}" event="Select" step="go"/>
  <step id="go">
    <alias name="v" value="{#${view}#${component}}" model="value"/>
    <operation name="bind" value="home://Nested/Items">
      <component view="${view}" name="${component}" select="/db:result"/>
    </operation>
    <operation name="action" value="#${view}">
      <component name="${component}" action="focus"/>
    </operation>
  </step>
</process>
`;
/** The app apps/<id>/: the components of its phone twin, of its desktop twin, and the one its process names. */
const nested = (id, phone, desktop, used) => [
  f(`apps/${id}/index.xml`, NESTED_MANIFEST),
  f(`apps/${id}/views/app-phone.xml`, twin('App', phone)),
  f(`apps/${id}/views/app.xml`, twin('App', desktop)),
  f(`apps/${id}/processes/app.xml`, usesComponent('App', used)),
];
const g19 = (files) => lint(files, 'build', ['G19']).errors;

test('G19: an application in a sub-folder is read against its own manifest, both twins of a view', () => {
  // the phone twin comes first in the folder and lacks redo: the manifest's two declarations are one view
  assert.deepEqual(g19([...good(), ...nested('board', ['menu'], ['menu', 'redo'], 'redo')]), []);
  assert.deepEqual(g19([...good(), ...nested('board', ['menu', 'more'], ['menu'], 'more')]), []);
  const typo = g19([...good(), ...nested('board', ['menu'], ['menu', 'redo'], 'rdeo')]);
  assert.deepEqual(typo.map((e) => [e.file, e.line]), [['apps/board/processes/app.xml', 2], ['apps/board/processes/app.xml', 4], ['apps/board/processes/app.xml', 6], ['apps/board/processes/app.xml', 9]]);
  for (const e of typo) assert.match(e.message, /'rdeo'/);
});

test('G19: two applications in sub-folders with the same view name are each read against their own views', () => {
  const board = nested('board', ['menu'], ['menu', 'redo'], 'redo');
  assert.deepEqual(g19([...good(), ...board, ...nested('list', ['rows'], ['rows', 'sort'], 'sort')]), []);
  // menu is board's: in list it is a wrong name, whichever app comes first in the folder
  for (const files of [[...good(), ...board, ...nested('list', ['rows'], ['rows', 'sort'], 'menu')], [...good(), ...nested('aaa', ['rows'], ['rows', 'sort'], 'menu'), ...board]]) {
    const errors = g19(files), wrong = files.find((x) => x.content.includes('component="menu"')).path;
    assert.equal(errors.length, 4, JSON.stringify(errors));
    for (const e of errors) { assert.equal(e.file, wrong); assert.match(e.message, /'menu'/); }
  }
});

test('G19: the views of an application in a sub-folder are not the outer application\'s', () => {
  const outer = withProcess(PROCESS.replace('<trigger view="Notes" event="Loaded"', '<trigger view="App" event="Loaded"'));
  const errors = g19([...outer, ...nested('board', ['menu'], ['menu'], 'menu')]);
  assert.deepEqual(errors.map((e) => [e.file, e.message.includes('no view declares')]), [['processes/notes.xml', true]]);
  // and the outer application's views are not the nested one's
  const inner = nested('board', ['menu'], ['menu'], 'menu').map((x) => (x.path.endsWith('processes/app.xml') ? f(x.path, usesComponent('Notes', 'save')) : x));
  assert.equal(g19([...good(), ...inner]).length, 4);
  // a view the outer manifest declares by a path into the sub-folder is the outer application's too
  const declared = MANIFEST.replace('<process xlink:actuate', '<view name="App" xlink:actuate="onRequest" xlink:href="apps/board/views/app.xml"/>\n  <process xlink:actuate');
  assert.deepEqual(g19([f('index.xml', declared), ...outer.slice(1), ...nested('board', ['menu'], ['menu'], 'menu')]), []);
});

test('G19: view files no manifest declares that share a name are one view', () => {
  const files = [...withProcess(PROCESS.replace("{format-date('now', 'yyyy-MM-dd')}", '{#Extra#wide}')), f('views/extra-phone.xml', twin('Extra', ['narrow'])), f('views/extra.xml', twin('Extra', ['narrow', 'wide']))];
  assert.deepEqual(g19(files), []);
  // a file that repeats a declared view's name adds nothing to it: the manifest says which files are that view
  const stale = [...withProcess(PROCESS.replace("{format-date('now', 'yyyy-MM-dd')}", '{#Notes#legacy}')), f('views/old.xml', twin('Notes', ['legacy']))];
  assert.match(g19(stale)[0].message, /'legacy' is not in view 'Notes'/);
});

test('G20: the login order and actuate', () => {
  const login = MANIFEST.replace('<settings/>', '<settings/>\n  <login><title>Notes</title></login>');
  assert.ok(lint(withManifest(login), 'build', ['G20']).errors.some((e) => e.message.includes('no <process')));
  const fixed = login.replace('<view name="Notes" xlink:actuate="onLoad" xlink:href="views/notes.xml"/>\n  <process xlink:actuate="onLoad" xlink:href="processes/notes.xml"/>',
    '<process xlink:actuate="onLoad" xlink:href="xios://apps/login.xml"/>\n  <view name="Notes" xlink:actuate="onRequest" xlink:href="views/notes.xml"/>\n  <process xlink:actuate="onRequest" xlink:href="processes/notes.xml"/>');
  assert.deepEqual(lint(withManifest(fixed), 'build', ['G20']).errors, []);
  const wrongOrder = fixed.replace('<process xlink:actuate="onLoad" xlink:href="xios://apps/login.xml"/>\n  ', '')
    .replace('<process xlink:actuate="onRequest" xlink:href="processes/notes.xml"/>', '<process xlink:actuate="onRequest" xlink:href="processes/notes.xml"/>\n  <process xlink:actuate="onLoad" xlink:href="xios://apps/login.xml"/>');
  assert.ok(lint(withManifest(wrongOrder), 'build', ['G20']).errors.some((e) => e.message.includes('precedes')));
});

// A process an app loads before sign-in to drive its own sign-in view: the login application opens that view and drives
// it by the name Login, and after sign-in starts the first process that is not onLoad.
const SIGNIN = `<?xml version="1.0" encoding="UTF-8"?>
<process name="signup">
  <trigger view="Login" component="signupLink" event="Select" step="show"/>
  <step id="show"/>
</process>
`;

test('G20: a process loaded before sign-in that only drives the sign-in view (Login) is allowed, nothing else', () => {
  const manifest = (order) => MANIFEST.replace('<settings/>', '<settings/>\n  <login><title>Notes</title></login>').replace(
    '<view name="Notes" xlink:actuate="onLoad" xlink:href="views/notes.xml"/>\n  <process xlink:actuate="onLoad" xlink:href="processes/notes.xml"/>',
    `${order}\n  <view name="Notes" xlink:actuate="onRequest" xlink:href="views/notes.xml"/>\n  <process xlink:actuate="onRequest" xlink:href="processes/notes.xml"/>`);
  const login = '<process xlink:actuate="onLoad" xlink:href="xios://apps/login.xml"/>';
  const signup = '<process xlink:actuate="onLoad" xlink:href="processes/signup.xml"/>';
  const g20 = (process, order = `${login}\n  ${signup}`) => lint([...withManifest(manifest(order)), f('processes/signup.xml', process)], 'build', ['G20']).errors;
  assert.deepEqual(g20(SIGNIN), []);
  assert.deepEqual(g20(SIGNIN, `${signup}\n  ${login}`), []); // before the login process too: it is not the main process
  // the line of the sign-up process (17): one that also listens to the app's own view, or to nothing, is still a finding
  const also = SIGNIN.replace('<step id="show"/>', '<trigger view="Notes" component="save" event="Select" step="show"/>\n  <step id="show"/>');
  assert.deepEqual(g20(also).map((e) => [e.line, e.message.includes('must have xlink:actuate="onRequest"')]), [[17, true]]);
  assert.deepEqual(g20('<process name="signup"><step id="show"/></process>').map((e) => e.line), [17]);
  // written inline in the manifest, the same reading
  const inline = `<process xlink:actuate="onLoad">\n    <trigger view="Login" component="signupLink" event="Select" step="show"/>\n    <step id="show"/>\n  </process>`;
  assert.deepEqual(g20(SIGNIN, `${login}\n  ${inline}`), []);
});

// The manifest of an application in a sub-folder with a trap for each manifest rule: <about> without a version and
// version on <process> (G01), App declared twice without screen= (G02), a custom tag that shadows a native one and one
// that is no XML name (G08), <login> without the login process and onLoad on its own view and process (G20).
const NESTED_TRAPS = `<?xml version="1.0" encoding="UTF-8"?>
<application xmlns:xlink="http://www.w3.org/1999/xlink" name="nested" instances="1">
  <about><description>Nested</description></about>
  <login><title>Nested</title></login>
  <components>
    <component name="Meter" tag="status" class="CA_Meter"/>
    <component name="Tag" tag="9tag" class="CA_Tag"/>
  </components>
  <view name="App" xlink:actuate="onLoad" xlink:href="views/app-phone.xml"/>
  <view name="App" xlink:actuate="onRequest" xlink:href="views/app.xml"/>
  <process version="1" xlink:actuate="onLoad" xlink:href="processes/app.xml"/>
</application>
`;

test('G01, G02, G08, G20: the manifest of an application in a sub-folder is read as the root manifest is', () => {
  const app = nested('board', ['menu'], ['menu'], 'menu'), at = 'apps/board/index.xml';
  const trapped = [...good(), f(at, NESTED_TRAPS), ...app.slice(1)];
  const found = (files, rule) => { const r = lint(files, 'build', [rule]); return [...r.errors.map((e) => ['error', e.file, e.line]), ...r.warnings.map((e) => ['warning', e.file, e.line])]; };
  assert.deepEqual(found(trapped, 'G01'), [['error', at, 3], ['error', at, 11]]);
  assert.deepEqual(lint(trapped, 'build', ['G01']).errors.map((e) => /<about> has no version|<process> carries a version/.test(e.message)), [true, true]);
  assert.deepEqual(found(trapped, 'G02'), [['error', at, 10]]);
  assert.match(lint(trapped, 'build', ['G02']).errors[0].message, /'App' is declared 2 times/);
  assert.deepEqual(found(trapped, 'G08'), [['error', at, 7], ['warning', at, 6]]);
  assert.deepEqual(found(trapped, 'G20'), [['error', at, 4], ['error', at, 9], ['error', at, 11]]);
  assert.match(lint(trapped, 'build', ['G20']).errors[0].message, /^apps\/board\/index\.xml line 4: <login> is declared but no <process/);
  // an application in a sub-folder that is in order adds nothing, and the root manifest's findings keep their file
  for (const rule of ['G01', 'G02', 'G08', 'G20']) assert.deepEqual(found([...good(), ...app], rule), [], rule);
  const rootToo = [f('index.xml', MANIFEST.replace('<about version="1.0">', '<about>')), ...trapped.slice(1)];
  assert.deepEqual(found(rootToo, 'G01'), [['error', at, 3], ['error', at, 11], ['error', 'index.xml', 4]]);
});

// The manifest of an application in a sub-folder that carries its view and its process inline.
const NESTED_INLINE = `<?xml version="1.0" encoding="UTF-8"?>
<application xmlns:xlink="http://www.w3.org/1999/xlink" name="nested" instances="1">
  <about version="1.0"><description>Nested</description></about>
  <view name="App" xlink:actuate="onLoad">
    <panel name="root" type="rows">
      <label name="when" text="{bogus-fn(1)}"/>
    </panel>
  </view>
  <process name="nestedProcess" xlink:actuate="onLoad">
    <trigger view="App" component="when" event="Select" step="go"/>
    <trigger view="App" component="gone" event="Select" step="go"/>
    <step id="go">
      <operation name="call" step="go"/>
    </step>
  </process>
</application>
`;

test('an inline view and an inline process in the manifest of an application in a sub-folder are read', () => {
  const at = 'apps/board/index.xml', files = [...good(), f(at, NESTED_INLINE)];
  const errors = (rule) => lint(files, 'build', [rule]).errors.map((e) => [e.file, e.line]);
  assert.deepEqual(errors('G03'), [[at, 6]]); // the inline view
  assert.deepEqual(errors('G04'), [[at, 13]]); // the inline process
  assert.deepEqual(errors('G19'), [[at, 11]]); // read against the inline view: 'when' is in it, 'gone' is not
});

// ---- inputs, the parser, the package -----------------------------------------------------------------------------------

test('an unknown rule, profile, empty input and an escaping path are refused', () => {
  assert.throws(() => lint(good(), 'build', ['G99']), ToolError);
  assert.throws(() => lint(good(), 'release'), ToolError);
  assert.throws(() => lint([], 'build'), ToolError);
  assert.throws(() => lint([f('../index.xml', '')], 'build'), ToolError);
});

test('ship runs the build rules too, the schema note is carried, and stats are by type', () => {
  const r = lint(good(), 'ship');
  assert.ok(r.rules_run.includes('G04') && r.rules_run.includes('G09'));
  assert.equal(r.stats.files, 4);
  assert.equal(r.stats.by_type.xml.files, 3);
  assert.match(r.schema_validation, /upload_project/);
});

test('XML that is not well-formed is a G00 error with its line', () => {
  const [error] = lint([f('index.xml', MANIFEST), f('views/notes.xml', "<view name='x'>\n<panel>\n</view>")], 'build', ['G00']).errors;
  assert.equal(error.rule, 'G00');
  assert.equal(error.line, 3);
});

test('the tokenizer: namespaces, entities, comments, CDATA, a doctype, and the error shapes', () => {
  const root = parseXml('<?xml version="1.0"?>\n<!DOCTYPE x [<!ENTITY y "z">]>\n<!-- c -->\n<a xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="h" t="&lt;&amp;&#65;&#x42;">\n  t1<b n="1"/><![CDATA[<raw>]]></a>');
  assert.equal(root.tag, 'a');
  assert.equal(root.attrib['{http://www.w3.org/1999/xlink}href'], 'h');
  assert.equal(root.attrib.t, '<&AB');
  assert.equal(root.text, '\n  t1');
  assert.equal(root.children[0].line, 5);
  assert.equal(parseXml('<x xmlns="urn:u"><y/></x>').children[0].tag, '{urn:u}y');
  for (const [bad, re] of [['<a><b></a>', /mismatched/], ['<a>', /not closed/], ['<a/><b/>', /junk/], ['<a x="1" x="2"/>', /duplicate/], ['<p:a/>', /unbound/], ['', /no root/]]) {
    assert.throws(() => parseXml(bad), (e) => e instanceof XmlSyntaxError && re.test(e.message), bad);
  }
});

test('paths and references', () => {
  for (const p of ['../index.xml', 'views/../../x.xml', '..', 'a/..', '..\\x.xml', '', '/', './', ' ', 'views/main\nView.xml']) assert.throws(() => checkRelativePath(p), ToolError, p);
  assert.deepEqual(checkRelativePath('./views/./mainView.xml'), ['views', 'mainView.xml']);
  assert.deepEqual(checkRelativePath('views\\mainView.xml'), ['views', 'mainView.xml']);
  const pkg = new Package([f('index.xml', "<application name='x'/>"), f('views/a.xml', "<view name='A'/>")]);
  assert.equal(pkg.resolve('views/a.xml', '../styles/app.css'), 'styles/app.css');
  assert.equal(pkg.resolve('views/a.xml', 'b.xml'), 'views/b.xml');
  assert.equal(pkg.resolve('index.xml', '../outside.xml'), null);
  assert.equal(pkg.resolve('index.xml', '/etc/passwd'), null);
  for (const ext of ['https://example.com/x', 'xios://apps/login.xml', 'icon://note', '{$dynamic}', '#anchor', '']) assert.equal(pkg.resolve('index.xml', ext), '', ext);
  assert.throws(() => new Package([f('index.xml', ''), f('./index.xml', '')]), ToolError);
});

// ---- benchmark -------------------------------------------------------------------------------------------------------

test('benchmark counts the package and labels every row with its source', () => {
  const m = measure(good());
  assert.deepEqual([m.files, m.views, m.view_files, m.processes, m.steps, m.operations, m.triggers, m.components, m.custom_components, m.has_manifest, m.build_step],
    [4, 1, 1, 1, 2, 2, 2, 4, 0, true, 'none']);
  assert.equal(m.lines, [MANIFEST, VIEW, PROCESS, CSS].reduce((n, t) => n + t.split('\n').length - 1, 0));
  assert.deepEqual(Object.keys(m.bytes_by_type), ['css', 'xml']);
  const r = benchmark(good(), { client: 'Claude Code', tokens_in: 1200, lighthouse: { performance: 92, route: '/' } });
  assert.equal(r.sources.tokens_in, 'client-supplied');
  assert.equal(r.sources.cost_usd, 'not-available');
  assert.equal(r.sources.files, 'measured');
  assert.match(r.block_markdown, /\| Tokens in \| 1200 \| client-supplied \|/);
  assert.match(r.block_markdown, /\| Cost \(USD\) \| not available on this client \| not-available \|/);
  assert.match(r.block_markdown, /\| Lighthouse \| performance 92; route \/ \| client-supplied \|/);
  assert.equal(r.block_json.client.client, 'Claude Code');
  assert.throws(() => benchmark([], null), ToolError);
});

// ---- the package as a folder (dir) -------------------------------------------------------------------------------------

/** A folder's files as {path, content}, read here without the server's folder reader: sorted per folder, depth first. */
function readTree(root, rel = '') {
  return readdirSync(join(root, rel)).sort().flatMap((name) => {
    if (name.startsWith('.')) return [];
    const child = rel ? `${rel}/${name}` : name;
    return statSync(join(root, child)).isDirectory() ? readTree(root, child) : [f(child, readFileSync(join(root, child), 'utf8'))];
  });
}
const lintTool = (args) => TOOLS.lint_project.run(args);
const withoutDir = ({ dir, binary_not_read, ...rest }) => rest;

test('lint_project by dir on the eval fixture tasktrack gives exactly what it gives by files', () => {
  assert.ok(existsSync(join(TASKTRACK, 'index.xml')), `the eval fixture is not at ${TASKTRACK}: it moved? TASKTRACK above names it`);
  for (const profile of ['build', 'ship']) {
    const byDir = lintTool({ dir: TASKTRACK, profile });
    assert.equal(byDir.dir, TASKTRACK);
    assert.equal(byDir.binary_not_read, undefined);
    assert.deepEqual(withoutDir(byDir), lintTool({ files: readTree(TASKTRACK), profile }), profile);
  }
});

test('benchmark_project by dir measures what it measures by files', () => {
  const byDir = TOOLS.benchmark_project.run({ dir: TASKTRACK, client_fields: { client: 'test' } });
  assert.deepEqual(withoutDir(byDir), TOOLS.benchmark_project.run({ files: readTree(TASKTRACK), client_fields: { client: 'test' } }));
  assert.ok(byDir.measured.views >= 1 && byDir.measured.files >= 10);
});

test('dir: binary files are listed, not read; a relative path, a file, a missing path, a folder without index.xml and both inputs are refused', () => {
  const root = mkdtempSync(join(tmpdir(), 'cbe-build-dir-'));
  try {
    const put = (rel, content) => { mkdirSync(dirname(join(root, rel)), { recursive: true }); writeFileSync(join(root, rel), content); };
    put('index.xml', MANIFEST); put('views/notes.xml', VIEW); put('processes/notes.xml', PROCESS);
    put('images/logo.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0x01]));
    put('.cache/x.xml', '<x'); put('node_modules/m/index.js', 'fetch("https://example.com/")');
    const r = lintTool({ dir: root });
    assert.deepEqual([r.errors, r.binary_not_read, r.stats.files], [[], ['images/logo.png'], 3]);
    const refused = (args, re) => assert.throws(() => lintTool(args), (e) => e instanceof ToolError && re.test(e.message), JSON.stringify(args));
    refused({ dir: 'app' }, /absolute path/);
    refused({ dir: join(root, 'index.xml') }, /is not a folder: dir should be/);
    refused({ dir: join(root, 'nothere') }, /is not a folder/);
    refused({ dir: join(root, 'views') }, /holds no index\.xml: dir should be/);
    refused({ dir: root, files: good() }, /not both/);
    refused({}, /dir \(a local package folder\) or files/);
    assert.throws(() => TOOLS.benchmark_project.run({ files: [] }), ToolError);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// ---- the golden fixture: the reference implementation's findings and rule table ----------------------------------------
// G00 is left out (there the XSD validation, here well-formedness only), and so are the fix texts (each engine reads its
// own grammar file). golden/README.md has the rest.

const golden = JSON.parse(readFileSync(join(GOLDEN, 'expected.json'), 'utf8'));
const BUCKETS = ['errors', 'warnings', 'info'];
const ruleTable = (rules) => rules.map((r) => ({ id: r.id, profile: r.profile, severity: r.severity }));
const tableOf = (file) => ruleTable(JSON.parse(readFileSync(file, 'utf8')).rules);
/** Where two rule tables disagree, one line per rule. */
function tableDiff(a, b, aName, bName) {
  const A = new Map(a.map((r) => [r.id, r])), B = new Map(b.map((r) => [r.id, r])), out = [];
  for (const id of [...new Set([...A.keys(), ...B.keys()])].sort()) {
    if (!A.has(id) || !B.has(id)) { out.push(`${id}: only in ${A.has(id) ? aName : bName}`); continue; }
    for (const k of ['profile', 'severity']) if (A.get(id)[k] !== B.get(id)[k]) out.push(`${id}: ${k} ${A.get(id)[k]} in ${aName}, ${B.get(id)[k]} in ${bName}`);
  }
  return out;
}
const goldenFindings = (result) => Object.fromEntries(BUCKETS.map((b) => [b, result[b].filter((x) => x.rule !== 'G00').map(({ rule, file, line, message }) => ({ rule, file, line, message }))]));

test('golden: the plugin\'s grammar has the reference\'s rule table (ids, profiles, severities)', () => {
  const plugin = tableOf(GRAMMAR_PATH);
  assert.deepEqual(tableDiff(golden.grammar, plugin, 'cbemcp-build', 'the plugin\'s copy'), []);
  assert.deepEqual(plugin.map((r) => r.id), golden.grammar.map((r) => r.id));
});

test('golden: each case gives the reference\'s findings, by files and by dir', () => {
  const pkg = join(GOLDEN, 'package'), files = readTree(pkg);
  assert.deepEqual(golden.cases.map((c) => c.name), ['build', 'ship', 'two rules']);
  for (const c of golden.cases) {
    const want = Object.fromEntries(BUCKETS.map((b) => [b, c[b]]));
    assert.deepEqual(goldenFindings(lint(files, c.profile, c.rules || null)), want, `${c.name} by files`);
    assert.deepEqual(goldenFindings(lintTool({ dir: pkg, profile: c.profile, rules: c.rules })), want, `${c.name} by dir`);
  }
});

test('golden: cbemcp-build\'s own grammar file agrees with the plugin\'s', { skip: !existsSync(UPSTREAM_GRAMMAR) && 'no cbemcp-build checkout next to this repository (CBEMCP_BUILD)' }, () => {
  assert.deepEqual(tableDiff(tableOf(UPSTREAM_GRAMMAR), tableOf(GRAMMAR_PATH), 'cbemcp-build', 'the plugin\'s copy'), []);
});

// ---- the server over stdio ---------------------------------------------------------------------------------------------

test('the tool table: two tools, titled, the package as dir or files, descriptions short', () => {
  assert.deepEqual(Object.keys(TOOLS), ['lint_project', 'benchmark_project']);
  for (const t of Object.values(TOOLS)) {
    assert.ok(t.title);
    assert.ok(t.description.length > 80 && t.description.length <= 400, `${t.title}: ${t.description.length} chars`);
    assert.ok(t.inputSchema.properties.dir && t.inputSchema.properties.files);
    assert.equal(t.inputSchema.required, undefined);            // either one: checked when the tool runs
    const size = JSON.stringify({ title: t.title, description: t.description, inputSchema: t.inputSchema }).length;
    assert.ok(size <= 1500, `${t.title}: the definition is ${size} chars`);   // 1,594 and 2,006 before dir (2026-11-07)
  }
});

test('over stdio: initialize, tools/list, lint_project and benchmark_project', async () => {
  const child = spawn(process.execPath, [join(HERE, 'index.mjs')], { stdio: ['pipe', 'pipe', 'pipe'] });
  const answers = new Map();
  let buffer = '';
  const waiting = new Map();
  child.stdout.on('data', (d) => {
    buffer += d.toString();
    let nl;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl); buffer = buffer.slice(nl + 1);
      if (!line.trim()) continue;
      const m = JSON.parse(line);
      answers.set(m.id, m);
      if (waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); }
    }
  });
  const ask = (id, method, params) => new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`${method}: no answer`)), 10000);
    waiting.set(id, (m) => { clearTimeout(t); resolve(m); });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
  try {
    const init = await ask(1, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } });
    assert.equal(init.result.serverInfo.name, 'cloudbackend-build');
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
    const list = await ask(2, 'tools/list', {});
    assert.deepEqual(list.result.tools.map((t) => t.name), ['lint_project', 'benchmark_project']);
    for (const t of list.result.tools) { assert.ok(t.title); assert.equal(t.annotations.readOnlyHint, true); }
    const call = await ask(3, 'tools/call', { name: 'lint_project', arguments: { files: trap(), profile: 'build' } });
    const result = JSON.parse(call.result.content[0].text);
    assert.equal(result.ok, false);
    assert.deepEqual([...new Set(result.errors.map((e) => e.rule))].sort(), ['G01', 'G02', 'G04', 'G05']);
    const bench = await ask(4, 'tools/call', { name: 'benchmark_project', arguments: { files: good(), client_fields: { client: 'test' } } });
    assert.equal(JSON.parse(bench.result.content[0].text).measured.views, 1);
    const bad = await ask(5, 'tools/call', { name: 'lint_project', arguments: { files: [] } });
    assert.equal(bad.result.isError, true);
    const unknown = await ask(6, 'tools/call', { name: 'nope', arguments: {} });
    assert.equal(unknown.error.code, -32602);
    const ping = await ask(7, 'ping', {});
    assert.deepEqual(ping.result, {});
    const byDir = JSON.parse((await ask(8, 'tools/call', { name: 'lint_project', arguments: { dir: join(GOLDEN, 'package'), profile: 'ship' } })).result.content[0].text);
    assert.equal(byDir.dir, join(GOLDEN, 'package'));
    assert.deepEqual(goldenFindings(byDir), Object.fromEntries(BUCKETS.map((b) => [b, golden.cases.find((c) => c.name === 'ship')[b]])));
  } finally {
    child.stdin.end(); child.kill();
  }
});
