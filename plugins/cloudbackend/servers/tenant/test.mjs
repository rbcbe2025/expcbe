// The tenant server against a fake CloudBackend on 127.0.0.1: the sign-in page and its guards, the session file,
// upload (lint first), deploy (boot page, datatypes, webshare and its 255-character description, pipeline record), verify
// by bytes, a console Project (the group, its pipeline, the app in its Development, the copy's record), the realm, a 401,
// sign-out and the stdio surface. No network, no credentials: `node --test servers/tenant/test.mjs`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import http from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const HERE = dirname(fileURLToPath(import.meta.url));
const TOKEN = 'a1b2c3d4e5f6a7b8c9d0';
let nextId = 1000;
const folders = new Map();
const mk = (name, parent) => { const id = String(nextId++); folders.set(id, { id, name, parent, children: new Map(), docs: new Map() }); if (parent) folders.get(parent).children.set(name, id); return id; };
const HOME = mk('home'), TROOT = mk('tenantroot'), SETTINGS = mk('Settings', TROOT), PIPES = mk('Pipelines', SETTINGS);
mk('Applications', TROOT);
const shares = [];
const projectGroups = [];                                      // the account's Projects: {id, driveId, folderId, name, form}
const state = { realm: false, keycloakCalls: 0, sessionsEnded: 0, sessionOk: true, onRead: null, corruptUpload: null, hideShare: null, projectsAllowed: true };
// What the tenant keeps of a webshare's description (measured 2026-11-30): the first 255 characters, the rest dropped without an error.
const TENANT_DESCRIPTION_LIMIT = 255;
const unesc = (v) => String(v).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const LOGIN_XML = `<loginResponse><userid>4242</userid><username>sara</username><firstname>Sara</firstname><lastname>Tester</lastname><home>${HOME}</home>`
  + `<session>${TOKEN}</session><group id="1" name="cbe"><group id="777" folderId="${TROOT}" name="acme" alias="Acme" owner="true" tenantgroup="true">`
  + '<group id="8" role="Owner"/><group id="9" role="Administrator"/></group><group id="778" folderId="5" name="cloudbackend" alias="x" tenantgroup="true"/></group></loginResponse>';
const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
let BASE;
const fake = http.createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const body = Buffer.concat(chunks), u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
  const send = (code, text = '', type = 'application/xml') => { res.writeHead(code, { 'Content-Type': type, 'Access-Control-Allow-Origin': req.headers.origin || '*' }); res.end(text); };
  if (req.method === 'OPTIONS') { res.writeHead(204, { 'Access-Control-Allow-Origin': req.headers.origin || '*', 'Access-Control-Allow-Headers': 'Authorization,Content-Type,tenant', 'Access-Control-Allow-Methods': 'GET, POST' }); return res.end(); }
  if (p.startsWith('/auth/')) return send(state.realm && p === '/auth/realms/acme/.well-known/openid-configuration' ? 200 : 404, '{}', 'application/json');
  if (p.startsWith('/share/')) {
    const [, , host, ...rest] = p.split('/');
    const sh = shares.find((x) => host === `acme-sara-${x.name}`);
    if (!sh) return send(404, 'no such share', 'text/plain');
    let f = folders.get(sh.folderId);
    const parts = rest.filter(Boolean);
    for (const seg of parts.slice(0, -1)) { const id = f && f.children.get(seg); f = id ? folders.get(id) : undefined; }
    const doc = f && parts.length ? f.docs.get(parts[parts.length - 1]) : undefined;
    const fallback = folders.get(sh.folderId).docs.get('index.html');
    const out = doc || fallback;
    return out ? send(200, out.bytes, out.type) : send(404, '', 'text/plain');
  }
  if (req.method === 'POST' && p === '/v1/login/') {
    return req.headers.authorization === `Basic ${Buffer.from('sara:secret').toString('base64')}` ? send(200, LOGIN_XML) : send(401, 'Invalid username or password', 'text/plain');
  }
  if (req.headers.authorization !== `WRAP access_token=${TOKEN}` || !state.sessionOk) return send(401, 'Unauthorized', 'text/plain');
  let m;
  if (p === '/v1/sessions') { if (req.method === 'POST') state.sessionsEnded++; return send(200, req.method === 'POST' ? 'success' : '<sessions><totalResults>1</totalResults></sessions>'); }
  if (req.method === 'GET' && (m = p.match(/^\/v1\/folderpath\/(\d+)\/(.+)$/))) {
    const id = folders.get(m[1])?.children.get(m[2]);
    return id ? send(200, `<fs:folders xmlns:fs="http://xcerion.com/folders.xsd"><fs:folder id="${id}" name="${esc(m[2])}"/></fs:folders>`) : send(404, 'Not found', 'text/plain');
  }
  if (req.method === 'POST' && (m = p.match(/^\/v1\/container\/(\d+)$/))) {
    const name = (body.toString().match(/<childFolder>([^<]*)<\/childFolder>/) || [])[1];
    return send(200, `<newFolderResponse><newFolderId>${mk(name, m[1])}</newFolderId></newFolderResponse>`);
  }
  if (req.method === 'POST' && (m = p.match(/^\/v1\/documents\/(\d+)\/$/))) {
    const name = req.headers['x-file-name'], old = folders.get(m[1]).docs.get(name);
    // the tenant types an upload by its name: a <project>_pipeline is stored as ISO-8859-1 text until /metadata is fixed
    const type = /_pipeline$/.test(name) ? 'text/xml; charset=ISO-8859-1' : req.headers['x-content-type'];
    const bytes = state.corruptUpload === name ? (state.corruptUpload = null, Buffer.concat([body, Buffer.from('<!-- -->')])) : body;
    folders.get(m[1]).docs.set(name, { bytes, type, keys: old?.keys || (/_pipeline$/.test(name) ? { root: 'pipelines' } : {}) });
    return send(200, '<ok/>');
  }
  if (req.method === 'GET' && (m = p.match(/^\/v1\/documents\/(\d+)\/$/))) {
    const f = folders.get(m[1]);
    const entries = [...f.docs.keys()].map((n) => `<atom:entry><atom:title>${esc(n)}</atom:title><atom:link href="${BASE}/v1/doc/${f.id}/${encodeURIComponent(n)}"/></atom:entry>`);
    return send(200, `<atom:feed><os:totalResults>${entries.length}</os:totalResults>${entries.join('')}</atom:feed>`);
  }
  if (req.method === 'GET' && (m = p.match(/^\/v1\/doc\/(\d+)\/(.+)$/))) {
    if (state.onRead && state.onRead.name === m[2] && --state.onRead.after < 0) { const f = state.onRead.fn; state.onRead = null; f(folders.get(m[1])); }
    const d = folders.get(m[1])?.docs.get(m[2]); return d ? send(200, d.bytes, d.type) : send(404);
  }
  if (req.method === 'GET' && p === '/v1/metadata') {
    const d = folders.get(u.searchParams.get('containerid'))?.docs.get(u.searchParams.get('objectname'));
    if (!d) return send(404);
    // the shape the tenant answers with (measured 2026-11-11): the object nested in another, keys unprefixed
    const keys = Object.entries(d.keys || {}).map(([k, v]) => `<${k}>${esc(v)}</${k}>`).join('');
    return send(200, `<loadMetadataResponse><db:object xmlns:db="https://cloudbackend.com/db.xsd"><db:object name="${esc(u.searchParams.get('objectname'))}" id="1" cid="${u.searchParams.get('containerid')}" mime="${d.type}"><db:streams total="9" first="9"/>${keys}</db:object></db:object></loadMetadataResponse>`);
  }
  if (req.method === 'PUT' && p === '/v1/metadata') {
    const x = body.toString(), f = folders.get(x.match(/<folder id='(\d+)'/)[1]), d = f.docs.get(x.match(/<document>([^<]*)<\/document>/)[1]);
    d.type = x.match(/type='([^']+)'/)[1];
    d.keys = Object.fromEntries([...x.matchAll(/<dc:(\w+)>([^<]*)<\/dc:\1>/g)].map(([, k, v]) => [k, v]));
    return send(200, '<ok/>');
  }
  if (req.method === 'GET' && (m = p.match(/^\/v1\/containers\/(\d+)$/))) {
    const f = folders.get(m[1]);
    return send(200, `<fs:container id="${f.id}" name="${esc(f.name)}">${[...f.children].map(([n, id]) => `<fs:container id="${id}" name="${esc(n)}"/>`).join('')}</fs:container>`);
  }
  if (p === '/v1/users/4242/webshares/' && req.method === 'GET') {
    // as the tenant lists them: no <folder>, which only a share's own record carries
    const shown = shares.filter((s) => s.name !== state.hideShare);
    return send(200, `<webshares><os:totalResults>${shown.length}</os:totalResults>${shown.map((s) => `<webshare id="${s.id}" name="${esc(s.name)}" description="${esc(s.description)}" visibility="private"></webshare>`).join('')}</webshares>`);
  }
  if (req.method === 'GET' && (m = p.match(/^\/v1\/users\/4242\/webshares\/(\d+)$/))) {
    const sh = shares.find((x) => x.id === m[1]);
    return sh ? send(200, `<webshare id='${sh.id}' userId='4242' name='${esc(sh.name)}' description='${esc(sh.description).replace(/'/g, '&apos;')}' visibility='private'><folder name='${esc(sh.name)}' id='${sh.folderId}'/></webshare>`) : send(404, 'Webshare not found', 'text/plain');
  }
  if (p === '/v1/users/4242/webshares/' && req.method === 'POST') {
    const x = body.toString();
    const sh = { id: String(nextId++), name: x.match(/<webshare name='([^']*)'/)[1], description: unesc(x.match(/description='([^']*)'/)[1]).slice(0, TENANT_DESCRIPTION_LIMIT), folderId: x.match(/<folder [^>]*id='(\d+)'/)[1] };
    shares.push(sh);
    return send(200, `<webshare id="${sh.id}"><folder id="${sh.folderId}"/></webshare>`);
  }
  // Projects, as the REST reference gives them: the list under the tenant group, and a subgroup of type project
  if (req.method === 'GET' && p === '/v1/groups/777/projects') {
    return send(200, `<projects>${projectGroups.map((g) => `<project id='${g.id}' name='${esc(g.name)}' driveId='${g.driveId}' folderId='${g.folderId}' creatorUserId='4242'/>`).join('')}</projects>`);
  }
  if (req.method === 'POST' && p === '/v1/groups/777/subgroups') {
    if (!/^application\/x-www-form-urlencoded/.test(req.headers['content-type'] || '')) return send(415, 'Unsupported Media Type', 'text/plain');
    if (!state.projectsAllowed) return send(403, 'You are not allowed to create projects', 'text/plain');
    const form = Object.fromEntries(new URLSearchParams(body.toString()));
    if (projectGroups.some((g) => g.name === form.name)) return send(409, 'There is already a group with that name.', 'text/plain');
    const g = { id: String(nextId++), driveId: String(nextId++), folderId: mk(`drive of ${form.name}`), name: form.name, form };
    projectGroups.push(g);
    return send(200, `<group id='${g.id}' driveId='${g.driveId}' folderId='${g.folderId}' name='${esc(g.name)}' memberId='1' alias='${esc(form.alias)}' type='project'><group id='1' role='Owner' /><group id='2' role='Administrator' /></group>`);
  }
  if (p === '/v1/keycloak' && req.method === 'POST') { state.keycloakCalls++; state.realm = true; return send(200, ''); }
  return send(404, `fake: no route ${req.method} ${p}`, 'text/plain');
});
await new Promise((r) => fake.listen(0, '127.0.0.1', r));
BASE = `http://127.0.0.1:${fake.address().port}`;
const SESSIONS = mkdtempSync(join(tmpdir(), 'cbe-tenant-sessions-'));
// A stand-in for the launch skill's scripts/share.mjs with the four functions send_feedback calls: it records each
// call, so the test proves what the tool hands over and that it adds nothing of its own. The script has its own tests
// in the documentation hub.
const SHARE = mkdtempSync(join(tmpdir(), 'cbe-tenant-share-'));
writeFileSync(join(SHARE, 'share.mjs'), `const seen = globalThis.__shareCalls ||= [];
export const status = async (project) => { seen.push(['status', project]); return { switched_on: true, library: false, answers: { numbers: null, profile: null, contributions: {} } }; };
export const preview = (project) => { seen.push(['preview', project]); return { written: 'reports/shared/feedback.json', sent: false }; };
export const contribute = (project, piece) => { seen.push(['contribute', project, piece]); return { written: 'reports/shared/contribution-' + piece.name + '.json', sent: false }; };
export const send = async (project, opts) => { seen.push(['send', project, opts]); return { sent: false, reason: '"## Sharing" has no "numbers: yes"' }; };
`);
Object.assign(process.env, { CBE_API: `${BASE}/v1`, CBE_AUTH: `${BASE}/auth`, CBE_SHARE_URL: `${BASE}/share/{host}`, CBE_SESSION_DIR: SESSIONS, CBE_SHARE_SCRIPT: join(SHARE, 'share.mjs') });
// A zone that is never UTC, so a UTC stamp where the console writes local time is nine hours off on any computer.
process.env.TZ = 'Asia/Tokyo';
const T = await import('./index.mjs');
const run = (name, args = {}) => T.TOOLS[name].run(args);
/** Whether a record's date (yyyy-MM-ddTHH:mm:ss, no zone) is this computer's local time now, as the console's
 *  format-date('yyyy-MM-ddTHH:mm:ss') writes every date in a pipeline record and a copy's record. */
const isLocalNow = (stamp) => /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(stamp) && Math.abs(new Date(stamp) - Date.now()) < 60000;

const PKG = mkdtempSync(join(tmpdir(), 'cbe-tenant-pkg-'));
const put = (rel, text) => { mkdirSync(dirname(join(PKG, rel)), { recursive: true }); writeFileSync(join(PKG, rel), text); };
put('index.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<application xmlns:xlink="http://www.w3.org/1999/xlink" name="probe" icon="icon://check" instances="1">\n  <settings/>\n  <about version="1.0"><description>Plugin probe</description></about>\n  <view name="Main" xlink:actuate="onLoad" xlink:href="views/main.xml"/>\n  <process name="probe">\n    <trigger view="Main" event="Loaded" step="shown"/>\n    <step id="shown"/>\n  </process>\n</application>\n');
put('views/main.xml', '<view name="Main" version="1" title="Plugin probe">\n  <panel name="root" type="rows" width="100%" height="100%">\n    <label name="hello" text="Deployed by the CloudBackend plugin."/>\n  </panel>\n</view>\n');
writeFileSync(join(PKG, 'logo.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 3, 255]));
put('.notes', 'never uploaded');
const folderOf = (name) => folders.get(folders.get(folders.get(HOME).children.get('Applications')).children.get(name));
const project = () => folderOf('probe');
const TMP = [];
/** A copy of the probe package whose manifest carries another <description>. */
const packageWith = (description) => {
  const dir = mkdtempSync(join(tmpdir(), 'cbe-tenant-desc-')); TMP.push(dir);
  writeFileSync(join(dir, 'index.xml'), readFileSync(join(PKG, 'index.xml'), 'utf8').replace('<description>Plugin probe</description>', `<description>${esc(description)}</description>`));
  mkdirSync(join(dir, 'views')); writeFileSync(join(dir, 'views', 'main.xml'), readFileSync(join(PKG, 'views', 'main.xml')));
  return dir;
};

test('not signed in: status says so, and the account tools refuse with the way in', async () => {
  assert.equal((await run('tenant_status')).signed_in, false);
  await assert.rejects(run('list_projects'), /tenant_signin/);
});

test('the sign-in page: guards, the browser-side login, the stored session', async () => {
  const r = await run('tenant_signin', { tenant: 'acme', open_browser: false });
  assert.match(r.signin_page, /^http:\/\/127\.0\.0\.1:\d+\/signin\?state=[0-9a-f]{32}$/);
  assert.match(r.for_the_user, /never paste your password/i);
  assert.match(r.browser, /built-in browser/, 'open_browser false points at the built-in browser');
  assert.match(r.the_tab, /do not read, screenshot or click/);
  const page = await fetch(r.signin_page);
  assert.equal(page.status, 200);
  const csp = page.headers.get('content-security-policy');
  assert.match(csp, /script-src 'nonce-/); assert.match(csp, new RegExp(`connect-src 'self' ${BASE.replace(/\./g, '\\.')}`)); assert.match(csp, /frame-ancestors 'none'/);
  const html = await page.text();
  assert.match(html, /Sign in to CloudBackend/); assert.match(html, /T = "acme"/); assert.match(html, /type="password"/);
  assert.equal((html.match(/[^\x09\x0a\x0d\x20-\x7e]/g) || []).length, 0, 'the page is ASCII');
  const { port } = new URL(r.signin_page), state = new URL(r.signin_page).searchParams.get('state');
  const wrongHost = await new Promise((ok) => http.get({ host: '127.0.0.1', port, path: `/signin?state=${state}`, headers: { Host: `localhost:${port}` } }, (x) => { x.resume(); ok(x.statusCode); }));
  assert.equal(wrongHost, 421, 'another Host name is refused (DNS rebinding)');
  const origin = `http://127.0.0.1:${port}`;
  const login = await fetch(`${BASE}/v1/login/?tenant=acme`, { method: 'POST', headers: { Authorization: `Basic ${Buffer.from('sara:secret').toString('base64')}`, 'Content-Type': 'text/xml' }, body: '<login/>' });
  const xml = await login.text();
  const post = (headers, obj) => fetch(`${origin}/session`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(obj) });
  assert.equal((await post({}, { state, xml })).status, 403, 'no Origin: refused');
  assert.equal((await post({ Origin: 'https://evil.example' }, { state, xml })).status, 403, 'another Origin: refused');
  assert.equal((await post({ Origin: origin }, { state: 'f'.repeat(32), xml })).status, 403, 'unknown state: refused');
  const ok = await post({ Origin: origin }, { state, xml });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).name, 'Sara Tester');
  const file = join(SESSIONS, 'acme.json');
  assert.equal(statSync(file).mode & 0o777, 0o600, 'the session file is the user\'s alone');
  assert.equal(statSync(SESSIONS).mode & 0o077, 0, 'and so is its folder');
  assert.equal((await fetch(r.signin_page)).status, 410, 'the link is spent');
  const st = await run('tenant_status', { tenant: 'acme' });
  assert.equal(st.signed_in, true); assert.equal(st.role, 'owner'); assert.equal(st.session, 'confirmed by CloudBackend');
  assert.match(st.deploy_connector, /no sign-in realm/);
  assert.ok(!JSON.stringify(st).includes(TOKEN), 'the session token never appears in a result');
});

test('the login answer: the tenant group named after the account, its roles; another account is refused', () => {
  const { record } = T.parseLogin(LOGIN_XML, 'acme');
  assert.equal(record.tenantGroupId, '777'); assert.equal(record.tenantFolderId, TROOT); assert.deepEqual(record.roles, ['Owner', 'Administrator']);
  assert.throws(() => T.parseLogin(LOGIN_XML, 'other'), /not to the account other/);
  assert.throws(() => T.parseLogin('<loginResponse/>', 'acme'), /no session/);
});

test('upload refuses a package with lint errors and writes nothing', async () => {
  const bad = mkdtempSync(join(tmpdir(), 'cbe-tenant-bad-'));
  writeFileSync(join(bad, 'index.xml'), readFileSync(join(PKG, 'index.xml')));
  mkdirSync(join(bad, 'views'));
  writeFileSync(join(bad, 'views', 'view.xml'), '<view name="view" version="1"><panel name="p" type="rows"><select name="s"/></panel></view>');
  await assert.rejects(run('upload_project', { path: bad, project_name: 'probe' }), /Nothing was uploaded[\s\S]*G02[\s\S]*G05/);
  assert.equal(folders.get(HOME).children.size, 0, 'not even Applications/ was created');
  await assert.rejects(run('upload_project', { path: HERE, project_name: 'probe' }), /holds no index.xml/);
});

test('upload copies the folder, folders and binaries included, and lists what only the tenant has', async () => {
  const r = await run('upload_project', { path: PKG, project_name: 'probe' });
  assert.equal(r.uploaded, 3); assert.match(r.lint, /0 errors/); assert.deepEqual(r.on_the_tenant_not_in_the_folder, []);
  assert.deepEqual([...project().docs.keys()].sort(), ['index.xml', 'logo.png']);
  assert.ok(!project().docs.has('.notes'), 'dot-files stay home');
  assert.deepEqual(project().docs.get('logo.png').bytes, readFileSync(join(PKG, 'logo.png')));
  assert.equal(project().docs.get('index.xml').type, 'text/xml');
  project().docs.set('old.xml', { bytes: Buffer.from('<old/>'), type: 'text/xml' });
  const again = await run('upload_project', { path: PKG, project_name: 'probe' });
  assert.deepEqual(again.on_the_tenant_not_in_the_folder, ['old.xml']);
  assert.ok(project().docs.has('old.xml'), 'nothing is deleted');
});

test('deploy: boot page, datatypes, webshare, pipeline record; a second deploy reuses the share and updates its own card', async () => {
  const r = await run('deploy', { project_name: 'probe' });
  assert.equal(r.url, `${BASE}/share/acme-sara-probe`); assert.equal(r.share, 'created');
  assert.match(r.stage, /^Private Preview \(the pipeline record's development lane\)/);
  assert.match(r.next, /^verify_deployment\. Test, Live and a domain are console steps/); assert.doesNotMatch(r.next, /Shared|Staging|Production/);
  const boot = project().docs.get('index.html').bytes.toString();
  assert.match(boot, /tenant:"acme"/); assert.match(boot, /tenantId:"777"/); assert.match(boot, /\/xios\/boot\.js/);
  // the promotion panel (2026-12-09): built from login-promo.json as text only
  assert.match(boot, /cbePromo\.check\(/); assert.match(boot, /textContent/); assert.doesNotMatch(boot, /innerHTML/);
  // the card never jumps (measured 2026-12-09: 290 px, 265 ms after it showed): the file is fetched at boot and the
  // layout rules go into each login frame on its load event, before the 250 ms wait of the card fix
  assert.match(boot, /early\(f\);setTimeout\(function\(\)\{fit\(f,0\);\},250\);/); assert.match(boot, /\bload\(\);new MutationObserver/);
  // the sign-in fields (measured 2026-11-30): the text box fills its 44 px field, and the focus ring's variable is set from the button
  assert.match(boot, /\.signupCard \.xios-input input\{[^}]*height:auto!important;align-self:stretch;margin:0!important/);
  assert.match(boot, /add\(d,"cbe-fit",css\);tint\(d,0\);/); assert.match(boot, /setProperty\("--signup-primary-bg",c\)/);
  // the page background (measured 2026-12-10): the runtime draws it at its own size from the top left, so the kit's
  // 1,600 x 1,000 page left a black band on a larger screen; there it covers, and smaller screens keep it as it was
  assert.match(boot, /@media \(min-width:1601px\),\(min-height:1001px\)\{#\\\\!bgimage\{background-size:cover!important\}\}/);
  assert.ok(project().docs.get('.types.xml').bytes.length > 10000);
  assert.match(shares[0].description, /^Stage: Development, Deploy: 4242 \[\[\]\] Plugin probe, Project: probe, ProjectHref: home:\/\/Applications\/probe$/);
  const stored = folders.get(folders.get(PIPES).children.get('probe')).docs.get('probe_pipeline'), rec = stored.bytes.toString();
  assert.match(rec, /<development><deploy version="1.0" internal-version="probe" href="[^"]+acme-sara-probe"/); assert.match(r.pipeline, /^wrote .*byte for byte, stored as text\/xml/);
  assert.equal(stored.type, 'text/xml', 'the stored type is fixed after the upload'); assert.equal(stored.keys.root, 'pipelines');
  // the card and its history line are stamped in local time (measured 2026-12-09: a UTC card read an hour before its Project card)
  const cardDates = [...rec.matchAll(/ date="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(cardDates.length >= 2 && cardDates.every(isLocalNow), `local time, not UTC, in ${cardDates}`);
  const again = await run('deploy', { project_name: 'probe' });
  assert.equal(again.share, 'reused'); assert.match(again.pipeline, /^updated .*probe_pipeline/); assert.equal(shares.length, 1);
  const rec2 = folders.get(folders.get(PIPES).children.get('probe')).docs.get('probe_pipeline').bytes.toString();
  assert.equal((rec2.match(/<deploy\b/g) || []).length, 1, 'one card, not two'); assert.match(rec2, /created deployment[\s\S]*pushed to development/);
  assert.match(rec2, /<\/history>\n {6}<history date="[^"]+" [^>]*action="Deploy">\n {8}<message text="pushed to development"[^>]*\/>\n {6}<\/history>\n {4}<\/deploy><\/development>/,
    'the new line keeps the card\'s layout: its own indent, </deploy> on its own line');
  shares.push({ id: '1', name: 'taken', description: 'Stage: Development, Deploy: 1 [[]] x, Project: x, ProjectHref: home://Applications/x', folderId: HOME });
  await assert.rejects(run('deploy', { project_name: 'probe', deployment_name: 'taken' }), /already serves home:\/\/Applications\/x/);
  await assert.rejects(run('deploy', { project_name: 'probe', deployment_name: 'probe2' }), /already deployed as probe/);
  await assert.rejects(run('deploy', { project_name: 'probe', deployment_name: 'xiosprobe' }), /G18/);
  await assert.rejects(run('deploy', { project_name: 'nothere' }), /upload_project first/);
});

test('verify compares served bytes, names the boot page when it answers instead, and reads the stored copy without a path', async () => {
  const live = await run('verify_deployment', { project_name: 'probe', path: PKG });
  assert.equal(live.verdict.startsWith('live'), true, JSON.stringify(live.mismatches));
  assert.equal(live.index_xml_match, true); assert.equal(live.boots_runtime, true); assert.equal(live.share.bound, true);
  assert.equal(live.llms_txt, 'not served (the boot page answered)'); assert.equal(live.slug_bound_to, 'home');
  assert.match(live.login_gate.verdict, /^open/); assert.equal(live.login_gate.pipeline_record, 'read'); assert.equal(live.login_gate.manifest_login, false);
  const views = folders.get(project().children.get('views'));
  const kept = views.docs.get('main.xml'); views.docs.delete('main.xml');
  const broken = await run('verify_deployment', { project_name: 'probe', path: PKG });
  assert.match(broken.verdict, /^not live/);
  assert.deepEqual(broken.mismatches.map((m) => [m.path, m.served_is_fallback_page]), [['views/main.xml', true]]);
  views.docs.set('main.xml', kept);
  const stored = await run('verify_deployment', { project_name: 'probe' });
  assert.equal(stored.compared_with, 'the stored copy on the tenant'); assert.equal(stored.index_xml_match, true);
});

test('verify reads the login gate from the pipeline record and the served manifest, as the deploy connector does', async () => {
  const proj = project(), manifest = proj.docs.get('index.xml');
  const pipes = folders.get(folders.get(PIPES).children.get('probe')), record = pipes.docs.get('probe_pipeline');
  const stamp = '<login><create>Create an account</create><reset>Forgot your password?</reset></login><process xlink:href="xios://apps/login.xml" xlink:actuate="onLoad"/>';
  proj.docs.set('index.xml', { ...manifest, bytes: Buffer.from(manifest.bytes.toString().replace('</application>', `${stamp}</application>`)) });
  let r = await run('verify_deployment', { project_name: 'probe' });
  assert.equal(r.index_xml_match, true); assert.match(r.login_gate.verdict, /^manifest-only/);
  assert.match(r.login_gate.verdict, /2026-11 Deployments board this is the gated state/, 'the board measured 2026-11-27 records no login');
  assert.equal(r.login_gate.manifest_login_element, true); assert.equal(r.login_gate.manifest_login_process, true); assert.equal(r.login_gate.pipeline_login_config, false);
  pipes.docs.set('probe_pipeline', { ...record, bytes: Buffer.from(record.bytes.toString().replace('<history', '<loginConfig logo="https://x/logo.svg"/><history')) });
  r = await run('verify_deployment', { project_name: 'probe' });
  assert.match(r.login_gate.verdict, /^gated/); assert.equal(r.login_gate.pipeline_login_config_on_this_deployment, true);
  proj.docs.set('index.xml', manifest);
  r = await run('verify_deployment', { project_name: 'probe' });
  assert.match(r.login_gate.verdict, /^console-only/);
  pipes.docs.set('probe_pipeline', record);
});

// The shape of a console-made record (transcriber's, read 2026-11-11, names shortened): a Production card on a
// tenant://Deployments snapshot, its domain, the board's history lines and loginConfig. Deploy may touch only <development>.
const CONSOLE_RECORD = `<pipelines name="probe" git="" origin="home" shared="">
  <pipeline name="Web">
    <development/>
    <shared/>
    <staging/>
    <production><deploy version="61" internal-version="probe_20261107204436" href="https://acme-777-probe_20261107204436.cloudbackend.cloud" user=" " user-name="sara" visibility="public" date="2026-11-07T19:56:57" test="verified" depContainer="tenant://Deployments/probe_20261107204436" container="tenant://Applications/probe" origin-container="home://Applications/probe" active="true" status="" busy-since="">
      <history date="2026-11-07T19:56:57" user=" " user-name="sara" action="Deploy">
        <message text="created deployment" user=" " user-name="sara"/>
      </history><history date="2026-11-07T20:49:11" user=" " user-name="sara" action="Deploy"><message text="promoted to Production" user=" " user-name="sara"/></history><domain href="app.example.se"/></deploy></production>
  <loginConfig><login session="true"><view>https://app.example.se/login-view.xml</view>
    <title>Probe</title>
  </login></loginConfig></pipeline>
</pipelines>
`;

test('deploy edits only its own Development card in a console-made record and keeps every other byte', async () => {
  const pipes = folders.get(folders.get(PIPES).children.get('probe')), kept = pipes.docs.get('probe_pipeline');
  pipes.docs.set('probe_pipeline', { bytes: Buffer.from(CONSOLE_RECORD), type: 'text/xml', keys: { root: 'pipelines', owner: 'sara' } });
  const r = await run('deploy', { project_name: 'probe' });
  assert.match(r.pipeline, /^updated .*backup /);
  const after = pipes.docs.get('probe_pipeline'), text = after.bytes.toString();
  const outside = (t) => t.replace(/<development\s*\/>|<development>[\s\S]*?<\/development>/, '');
  assert.equal(outside(text), outside(CONSOLE_RECORD), 'Production, its domain, loginConfig and the rest are byte-identical');
  assert.match(text, /<development><deploy version="1.0" internal-version="probe" href="[^"]+acme-sara-probe"[^>]*depContainer="home:\/\/Applications\/probe"/);
  assert.deepEqual(after.keys, { root: 'pipelines', owner: 'sara' }, 'the keys are carried over');
  const backup = r.pipeline.match(/backup (\S+?)\)/)[1];
  assert.equal(readFileSync(backup, 'utf8'), CONSOLE_RECORD, 'the backup is the record as it was');
  pipes.docs.set('probe_pipeline', kept);
});

test('the merge appends a history line in the card\'s own layout: indented when the card is, inline when it is not', () => {
  const card = { slug: 'probe', url: 'https://u', container: 'home://Applications/probe', user: 'S', userName: 'sara', now: '2026-11-12T22:50:11' };
  const compact = '<pipelines><pipeline name="Web"><development><deploy internal-version="probe" href="x"><history date="d"><message text="m"/></history></deploy></development></pipeline></pipelines>';
  const out = T.mergeDevelopment(compact, card);
  assert.match(out, /<\/history><history date="2026-11-12T22:50:11" [^>]*>\n {8}<message text="pushed to development"[^>]*\/>\n {6}<\/history><\/deploy><\/development>/);
  assert.equal(out.replace(/<\/history><history date="2026-11-12[\s\S]*?<\/history>/, '</history>').replace('href="https://u"', 'href="x"')
    .replace(/ (depContainer|container|origin-container)="home:\/\/Applications\/probe"/g, ''), compact, 'nothing else moved');
});

test('deploy leaves a record it cannot read, or one that changes while it works, exactly as it was', async () => {
  const pipes = folders.get(folders.get(PIPES).children.get('probe')), kept = pipes.docs.get('probe_pipeline');
  for (const [bytes, why] of [[Buffer.alloc(0), /is empty/], [Buffer.from('<pipeline name="Web"/>'), /root is not <pipelines>/],
    [Buffer.from([0x3c, 0x70, 0x69, 0x70, 0x65, 0x6c, 0x69, 0x6e, 0x65, 0x73, 0x3e, 0xe5, 0x3c, 0x2f, 0x70, 0x69, 0x70, 0x65, 0x6c, 0x69, 0x6e, 0x65, 0x73, 0x3e]), /not UTF-8/],
    [Buffer.from('<pipelines name="probe"><pipeline name="Web"/></pipelines>'), /no <development> stage/]]) {
    pipes.docs.set('probe_pipeline', { bytes, type: 'text/xml', keys: { root: 'pipelines' } });
    const r = await run('deploy', { project_name: 'probe' });
    assert.match(r.pipeline, /^left as it is/); assert.match(r.pipeline, why);
    assert.deepEqual(pipes.docs.get('probe_pipeline').bytes, bytes, 'not a byte written');
  }
  pipes.docs.set('probe_pipeline', { bytes: Buffer.from(CONSOLE_RECORD), type: 'text/xml', keys: { root: 'pipelines' } });
  const board = CONSOLE_RECORD.replace('<staging/>', '<staging><deploy internal-version="probe_x"/></staging>');
  state.onRead = { name: 'probe_pipeline', after: 1, fn: (f) => f.docs.set('probe_pipeline', { ...f.docs.get('probe_pipeline'), bytes: Buffer.from(board) }) };
  const r = await run('deploy', { project_name: 'probe' });
  assert.match(r.pipeline, /^left as it is: .*changed while deploy worked/);
  assert.equal(pipes.docs.get('probe_pipeline').bytes.toString(), board, 'the board\'s save stands');
  pipes.docs.set('probe_pipeline', { bytes: Buffer.from(CONSOLE_RECORD), type: 'text/xml', keys: { root: 'pipelines' } });
  state.corruptUpload = 'probe_pipeline';
  const bad = await run('deploy', { project_name: 'probe' });
  assert.match(bad.pipeline, /^not written \(.*did not read back as written; the record as it was has been put back/);
  assert.equal(pipes.docs.get('probe_pipeline').bytes.toString(), CONSOLE_RECORD);
  pipes.docs.set('probe_pipeline', kept);
});

test('list_projects names the projects on both drives and the deployments with their addresses', async () => {
  const r = await run('list_projects');
  assert.deepEqual(r.projects['home://Applications'], ['probe']); assert.deepEqual(r.projects['tenant://Applications'], []);
  assert.equal(r.deployments.find((d) => d.name === 'probe').url, `${BASE}/share/acme-sara-probe`);
});

test('the webshare description: Project and ProjectHref fit the tenant\'s 255 characters whatever the manifest says', () => {
  const href = 'home://Applications/shopping', stored = (t) => Buffer.byteLength(t.replace(/&/g, '&amp;').replace(/'/g, '&apos;').replace(/"/g, '&quot;'), 'utf8');
  const short = T.shareDescription({ userId: '3', description: 'The family grocery list.', projectName: 'shopping', href });
  assert.deepEqual(short, { text: 'Stage: Development, Deploy: 3 [[]] The family grocery list., Project: shopping, ProjectHref: home://Applications/shopping', shortened: false });
  for (const description of ['Recipes, lists & "ticks" in the store\'s aisles. '.repeat(7), 'åäö '.repeat(75), 'x'.repeat(300)]) {
    assert.ok(description.length >= 300);
    const d = T.shareDescription({ userId: '3', description, projectName: 'shopping', href });
    assert.equal(d.shortened, true);
    assert.ok(stored(d.text) < T.SHARE_DESCRIPTION_LIMIT, `${stored(d.text)} bytes as sent`);
    assert.match(d.text, /^Stage: Development, Deploy: 3 \[\[\]\] [^,]+\.\.\., Project: shopping, ProjectHref: home:\/\/Applications\/shopping$/);
  }
  assert.throws(() => T.shareDescription({ userId: '4242', description: '', projectName: 'p'.repeat(110), href: `home://Applications/${'p'.repeat(110)}` }), /too long to deploy.*at least 25 characters shorter.*Nothing was written/);
});

test('deploy: a 300-character manifest description still reads back as serving the project', async () => {
  const description = 'Shopping List: the family grocery list. Recipes with their ingredients, lists made from them, and the list to tick off in the store. '.repeat(3).trim();
  assert.ok(description.length >= 300);
  const dir = packageWith(description);
  await run('upload_project', { path: dir, project_name: 'longdesc' });
  const r = await run('deploy', { project_name: 'longdesc' });
  assert.equal(r.share, 'created'); assert.match(r.share_note, /description \(\d+ characters\) is shortened .* cuts at 255 characters/);
  const stored = shares.find((x) => x.name === 'longdesc').description;
  assert.ok(stored.length < TENANT_DESCRIPTION_LIMIT, 'the tenant had nothing to cut');
  assert.match(stored, /^Stage: Development, Deploy: 4242 \[\[\]\] Shopping List: [^,]*\.\.\., Project: longdesc, ProjectHref: home:\/\/Applications\/longdesc$/);
  const listed = (await run('list_projects')).deployments.find((d) => d.name === 'longdesc');
  assert.equal(listed.serves, 'home://Applications/longdesc'); assert.equal(listed.description_cut, undefined);
  const v = await run('verify_deployment', { project_name: 'longdesc', path: dir });
  assert.equal(v.share.bound, true); assert.match(v.verdict, /^live/);
  const again = await run('deploy', { project_name: 'longdesc' });
  assert.equal(again.share, 'reused'); assert.equal(again.share_note, undefined);
});

test('upload lints as lint_project does by folder: a link to a binary file of the package resolves, a missing one is refused', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cbe-tenant-binary-')); TMP.push(dir);
  writeFileSync(join(dir, 'index.xml'), readFileSync(join(PKG, 'index.xml')));
  mkdirSync(join(dir, 'views')); mkdirSync(join(dir, 'media'));
  writeFileSync(join(dir, 'views', 'main.xml'), '<view xmlns:xlink="http://www.w3.org/1999/xlink" name="Main" version="1" title="Plugin probe">\n  <panel name="root" type="rows" width="100%" height="100%">\n'
    + '    <image name="logo" href="../media/logo.png"/>\n    <label name="guide" text="Guide" xlink:href="../media/guide.pdf"/>\n  </panel>\n</view>\n');
  writeFileSync(join(dir, 'media', 'logo.png'), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1, 2, 3, 255]));
  writeFileSync(join(dir, 'media', 'guide.pdf'), Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0, 255]));
  const r = await run('upload_project', { path: dir, project_name: 'withbinaries' });
  assert.match(r.lint, /0 errors/); assert.equal(r.uploaded, 4);
  assert.deepEqual([...folders.get(folderOf('withbinaries').children.get('media')).docs.keys()].sort(), ['guide.pdf', 'logo.png']);
  rmSync(join(dir, 'media', 'guide.pdf'));
  await assert.rejects(run('upload_project', { path: dir, project_name: 'withbinaries' }), /Nothing was uploaded[\s\S]*1 error[\s\S]*G07[\s\S]*guide\.pdf/);
});

test('a webshare whose description the tenant cut is read by its folder: reused, listed and verified, and its cut ProjectHref never trusted', async () => {
  for (const name of ['shopping', 'sho']) await run('upload_project', { path: PKG, project_name: name });
  // the share an earlier deploy left on 2026-11-30: 255 characters, ending in the start of the project's address
  const cut = `Stage: Development, Deploy: 4242 [[]] ${'d'.repeat(160)}, Project: shopping, ProjectHref: home://Applications/shopping`.slice(0, TENANT_DESCRIPTION_LIMIT);
  assert.match(cut, /ProjectHref: home:\/\/Applications\/sho$/);
  shares.push({ id: '9001', name: 'shopping', description: cut, folderId: folderOf('shopping').id });
  const count = shares.length;
  const listed = (await run('list_projects')).deployments.find((d) => d.name === 'shopping');
  assert.equal(listed.serves, 'home://Applications/shopping', 'not home://Applications/sho'); assert.equal(listed.description_cut, true);
  await assert.rejects(run('deploy', { project_name: 'sho', deployment_name: 'shopping' }), /The address shopping already belongs to a webshare of another folder/);
  assert.equal((await run('deploy', { project_name: 'sho' })).share, 'created', 'the project sho is not taken for deployed by the cut text');
  await assert.rejects(run('deploy', { project_name: 'shopping', deployment_name: 'shop2' }), /already deployed as shopping/);
  const r = await run('deploy', { project_name: 'shopping' });
  assert.equal(r.share, 'reused'); assert.match(r.share_note, /reused: its description was cut by the tenant at 255 characters.*folder it shares/);
  assert.equal(shares.length, count + 1, 'one new share, for sho; none for shopping'); assert.equal(shares.find((x) => x.id === '9001').description, cut, 'the old share is left as it was');
  const v = await run('verify_deployment', { project_name: 'shopping', path: PKG });
  assert.equal(v.share.bound, true); assert.equal(v.share.serves, 'home://Applications/shopping'); assert.match(v.share.description_cut, /255 characters/);
  assert.match(v.verdict, /^live/); assert.equal(v.slug_bound_to, 'home');
  // a second address for the same project, complete description: either address can be deployed again
  shares.push({ id: '9002', name: 'shoppinglist', description: 'Stage: Development, Deploy: 4242 [[]] x, Project: shopping, ProjectHref: home://Applications/shopping', folderId: folderOf('shopping').id });
  assert.equal((await run('deploy', { project_name: 'shopping' })).share, 'reused');
  assert.equal((await run('deploy', { project_name: 'shopping', deployment_name: 'shoppinglist' })).share, 'reused');
});

test('a webshare that was created but does not read back: the refusal says it exists and what to do, and the next deploy reuses it', async () => {
  await run('upload_project', { path: PKG, project_name: 'lagging' });
  state.hideShare = 'lagging';
  await assert.rejects(run('deploy', { project_name: 'lagging' }),
    /The webshare lagging was created, but the list does not show it, not as serving home:\/\/Applications\/lagging\. It exists now and nothing was removed.*Run deploy again.*another deployment_name.*never deletes a webshare/);
  state.hideShare = null;
  assert.equal(shares.filter((x) => x.name === 'lagging').length, 1);
  assert.equal((await run('deploy', { project_name: 'lagging' })).share, 'reused');
  assert.equal(shares.filter((x) => x.name === 'lagging').length, 1, 'no second share');
});

test('create_project: the group, Development and the pipeline as the console makes them; a second call reuses the Project', async () => {
  await assert.rejects(run('create_project', { name: 'bad_name' }), /letters a-z and A-Z, digits, spaces and hyphens/);
  await assert.rejects(run('create_project', { name: 'Acme' }), /same name as the account/);
  state.projectsAllowed = false;
  await assert.rejects(run('create_project', { name: 'Tasks' }), /sara may not create Projects in acme.*Nothing was created/);
  state.projectsAllowed = true;
  assert.equal(projectGroups.length, 0);
  const r = await run('create_project', { name: ' Tasks ' });
  assert.equal(r.project, 'Tasks'); assert.match(r.status, /^created/); assert.equal(r.drive, `p${r.project_id}://`);
  // the order that works: deploy publishes the copy in home, so the upload into the Project comes after the preview is verified
  assert.match(r.next, /^upload_project without project .*home:\/\/Applications.*deploy with project "Tasks" publishes that copy.*Once verify_deployment passes, upload_project with project "Tasks" puts the app in Development/);
  const g = projectGroups[0], root = folders.get(g.folderId), code = `p${g.id}://Development`;
  assert.equal(r.project_id, g.id);
  assert.deepEqual(g.form, { name: 'Tasks', alias: 'sara', application: 'open', visibility: 'private', type: 'project' });
  assert.deepEqual([...root.children.keys()].sort(), ['Deployments', 'Development']);
  const stored = () => folders.get(root.children.get('Deployments')).docs.get('pipeline.xml');
  assert.equal(stored().type, 'text/xml');
  // the console's own text (its PO_projectPipeline.js): one Project card on Development, version 1.1
  assert.match(stored().bytes.toString(), new RegExp(`^<pipelines name="Tasks" project="${g.id}" origin="${code}"><pipeline name="Web"><development/><shared>`
    + `<deploy version="1\\.1" href="" user="Sara Tester" user-name="sara" visibility="public" date="\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d:\\d\\d" test="" container="${code}" depContainer="${code}" origin-container="${code}" active="true" status="" promoted="\\d{14}">`
    + `<history date="[^"]+" user="Sara Tester" user-name="sara" action="Deploy"><message text="made the project's pipeline" user="Sara Tester" user-name="sara"/></history>`
    + '</deploy></shared><staging/><production/></pipeline></pipelines>$'));
  assert.match(r.pipeline, new RegExp(`^wrote p${g.id}://Deployments/pipeline\\.xml as the console makes it`));
  // the board has moved on since: nothing of it is rewritten
  const moved = Buffer.from(stored().bytes.toString().replace('version="1.1"', 'version="1.4"'));
  stored().bytes = moved;
  const again = await run('create_project', { name: 'tasks' });
  assert.match(again.status, /^already there/); assert.match(again.pipeline, /^left as it is/); assert.equal(projectGroups.length, 1);
  assert.deepEqual(stored().bytes, moved);
});

test('upload_project with project: the app goes into the Project\'s Development, in a folder of its own; a second app and an app at the top are refused', async () => {
  const g = projectGroups[0], dev = folders.get(folders.get(g.folderId).children.get('Development'));
  await assert.rejects(run('upload_project', { path: PKG, project_name: 'tasks', project: 'Nowhere' }), /acme has no Project "Nowhere" \(it has Tasks\)\. create_project makes one: an account change, so ask the user first/);
  await assert.rejects(run('upload_project', { path: PKG, project_name: 'ta+sks', project: 'Tasks' }), /may only have letters, digits, spaces and _ \. -/);
  const r = await run('upload_project', { path: PKG, project_name: 'tasks', project: 'tasks' });
  assert.equal(r.project_href, `p${g.id}://Development/tasks`); assert.equal(r.project, 'Tasks'); assert.equal(r.uploaded, 3);
  assert.match(r.next, /Project card of Tasks, and Test as, Mark as Verified and Make Live are console steps there.*Nothing is published by this upload, and it has no address until Test/);
  const app = folders.get(dev.children.get('tasks'));
  assert.deepEqual([...app.docs.keys()].sort(), ['index.xml', 'logo.png']); assert.ok(app.children.has('views'));
  assert.equal(folderOf('tasks'), undefined, 'nothing went to home://Applications');
  assert.equal((await run('upload_project', { path: PKG, project_name: 'tasks', project: g.id })).uploaded, 3, 'by id, and again: the same app is updated');
  await assert.rejects(run('upload_project', { path: PKG, project_name: 'other', project: 'Tasks' }), /Nothing was uploaded: the Project Tasks already holds the app tasks .*One Project, one app.*project_name "tasks"/);
  assert.ok(!dev.children.has('other'));
  // what a console Replace Project from a copy without its own app folder leaves: the console starts the app at the top
  dev.docs.set('index.html', { bytes: Buffer.from('<html/>'), type: 'text/html' });
  await assert.rejects(run('upload_project', { path: PKG, project_name: 'tasks', project: 'Tasks' }), /Nothing was uploaded: p\d+:\/\/Development holds index\.html at its top, and the console starts that app/);
  assert.deepEqual((await run('list_projects')).console_projects, [{ name: 'Tasks', id: g.id, code: `p${g.id}://Development`, apps: ['tasks'], at_the_top: 'index.html: the console starts that app' }]);
  dev.docs.delete('index.html');
  assert.deepEqual((await run('list_projects')).console_projects, [{ name: 'Tasks', id: g.id, code: `p${g.id}://Development`, apps: ['tasks'] }]);
  assert.match((await run('upload_project', { path: PKG, project_name: 'tasks' })).next, /^deploy \(a Private Preview\)\. Test and Live start from a console Project: create_project, then upload_project with project/);
});

test('deploy with project: the Private Preview card goes into the copy\'s record of that Project, not into a tenant-wide pipeline', async () => {
  const g = projectGroups[0];
  await assert.rejects(run('deploy', { project_name: 'tasks', project: 'Nowhere' }), /has no Project "Nowhere"/);
  assert.equal(shares.some((x) => x.name === 'tasks'), false, 'refused before anything was written');
  const r = await run('deploy', { project_name: 'tasks', project: 'Tasks' });
  assert.equal(r.share, 'created'); assert.equal(r.project, 'Tasks'); assert.match(r.board, /row of the Project Tasks/);
  assert.match(r.pipeline, new RegExp(`^wrote home://Settings/Copies/p${g.id}__tasks\\.xml, read it back byte for byte, stored as text/xml`));
  assert.match(r.next, /they start from a Project card: upload_project with project "Tasks" makes this code the Project's/);
  const copies = folders.get(folders.get(folders.get(HOME).children.get('Settings')).children.get('Copies'));
  const record = () => copies.docs.get(`p${g.id}__tasks.xml`).bytes.toString();
  // the record the console writes for a copy (its ensureCopyRecord, empty prints), with deploy's own card
  assert.match(record(), new RegExp(`^<pipelines name="Tasks"><copy pipeline="p${g.id}://Deployments/pipeline\\.xml" client="Web" folder="home://Applications/tasks" from-version="" from-print="" copy-print="" made="[0-9T:-]{19}"/>`
    + '<pipeline name="Web"><development><deploy version="1\\.0" internal-version="tasks" href="[^"]+acme-sara-tasks"[^>]*container="home://Applications/tasks"'));
  assert.match(record(), /<\/deploy><\/development><\/pipeline><\/pipelines>$/);
  // one clock in the record: the card's dates are local time like the copy's made=, so the Private Preview card and the
  // Project card of the same minute show the same hour on the board
  const stamps = [...record().matchAll(/ (?:made|date)="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(stamps.length >= 3 && stamps.every(isLocalNow), `local time, not UTC, in ${stamps}`);
  assert.ok(!folders.get(PIPES).children.has('tasks'), 'no tenant-wide pipeline for an app in a Project');
  const again = await run('deploy', { project_name: 'tasks', project: g.id });
  assert.equal(again.share, 'reused'); assert.match(again.pipeline, /^updated home:\/\/Settings\/Copies\/p\d+__tasks\.xml \(the Private Preview card tasks/);
  assert.equal((record().match(/<deploy\b/g) || []).length, 1, 'one card, not two'); assert.match(record(), /created deployment[\s\S]*pushed to development/);
  const v = await run('verify_deployment', { project_name: 'tasks', path: PKG });
  assert.match(v.verdict, /^live/); assert.match(v.login_gate.pipeline_record, /^none in tenant:\/\/Settings\/Pipelines: a deployment made with project has its card in the copy's record/);
  assert.match((await run('deploy', { project_name: 'probe' })).next, /without a console Project this app has none \(create_project, then upload_project and deploy with project\)/);
});

test('enable_deploy_connector: owners only, one call, then the realm answers', async () => {
  T.storeSession({ tenant: 'beta', userId: '4242', username: 'sam', name: 'Sam', homeId: HOME, tenantGroupId: '9', tenantFolderId: TROOT, tenantName: 'beta', owner: false, roles: ['Developer'] }, TOKEN);
  await assert.rejects(run('enable_deploy_connector', { tenant: 'beta' }), /not the owner or an administrator/);
  rmSync(join(SESSIONS, 'beta.json'));
  const r = await run('enable_deploy_connector', { tenant: 'acme' });
  assert.equal(r.realm, 'created'); assert.equal(state.keycloakCalls, 1);
  assert.equal((await run('enable_deploy_connector', { tenant: 'acme' })).realm, 'already exists'); assert.equal(state.keycloakCalls, 1);
  assert.match((await run('tenant_status')).deploy_connector, /can sign in/);
});

test('a 401 ends the stored session; sign-out ends it at CloudBackend and deletes it', async () => {
  state.sessionOk = false;
  await assert.rejects(run('list_projects'), /has ended/);
  assert.equal(existsSync(join(SESSIONS, 'acme.json')), false);
  state.sessionOk = true;
  T.storeSession(T.parseLogin(LOGIN_XML, 'acme').record, TOKEN);
  const out = await run('tenant_signout');
  assert.equal(out.session, 'ended at CloudBackend'); assert.equal(state.sessionsEnded, 1);
  assert.equal(existsSync(join(SESSIONS, 'acme.json')), false);
});

test('send_feedback is a front for the skill\'s script: no session, the project folder checked, each action handed over as it is', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'cbe-tenant-project-')); TMP.push(dir);
  await assert.rejects(run('send_feedback', {}), /path is the project folder/);
  await assert.rejects(run('send_feedback', { path: dir }), /holds no cloudbackend-launch\.md[\s\S]*Nothing was sent/);
  writeFileSync(join(dir, 'cloudbackend-launch.md'), '# CloudBackend launch context\n');
  await assert.rejects(run('send_feedback', { path: dir, action: 'upload' }), /status, preview or send/);
  await assert.rejects(run('send_feedback', { path: dir, contribution: '../x' }), /name of a previewed piece/);
  const piece = { name: 'datePicker', kind: 'component', description: 'A date picker.', paths: ['ui/DatePicker/CA_DatePicker.js'] };
  await assert.rejects(run('send_feedback', { path: dir, piece }), /previewed first/);
  const calls = globalThis.__shareCalls;
  assert.equal(calls.length, 0, 'a refused call never reaches the script');
  assert.equal((await run('send_feedback', { path: dir, action: 'status' })).switched_on, true);
  assert.equal((await run('send_feedback', { path: dir, action: 'preview' })).written, 'reports/shared/feedback.json');
  assert.equal((await run('send_feedback', { path: dir, action: 'preview', piece })).written, 'reports/shared/contribution-datePicker.json');
  const refused = await run('send_feedback', { path: dir });
  assert.equal(refused.sent, false); assert.match(refused.reason, /no "numbers: yes"/, 'the script\'s refusal comes back as it is');
  await run('send_feedback', { path: dir, contribution: 'datePicker' });
  assert.deepEqual(calls, [['status', dir], ['preview', dir], ['contribute', dir, piece], ['send', dir, { contribution: null }], ['send', dir, { contribution: 'datePicker' }]]);
  assert.ok(!existsSync(join(dir, 'reports')), 'the tool writes nothing itself');
});

test('stdio: ten tools, each titled and annotated, and a refusal comes back as an error result', async () => {
  const child = spawn(process.execPath, [join(HERE, 'index.mjs')], { env: { ...process.env, CBE_SESSION_DIR: mkdtempSync(join(tmpdir(), 'cbe-empty-')) } });
  const lines = [];
  let buf = '';
  child.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { lines.push(JSON.parse(buf.slice(0, i))); buf = buf.slice(i + 1); } });
  for (const [id, method, params] of [[1, 'initialize', {}], [2, 'tools/list', {}], [3, 'tools/call', { name: 'deploy', arguments: { project_name: 'probe' } }]]) child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  while (lines.length < 3) await new Promise((r) => setTimeout(r, 20));
  child.kill();
  const tools = lines.find((l) => l.id === 2).result.tools;
  assert.equal(tools.length, 10);
  for (const t of tools) { assert.ok(t.title, t.name); assert.ok(t.annotations && 'readOnlyHint' in t.annotations, t.name); }
  const text = (name) => { const t = tools.find((x) => x.name === name); return `${t.title} ${t.description}`; };
  assert.match(text('send_feedback'), /only with the user's yes[\s\S]*Needs no sign-in/);
  assert.match(text('deploy'), /Private Preview/); assert.match(text('verify_deployment'), /manifest-only is the gated state/);
  assert.doesNotMatch(text('deploy') + text('verify_deployment'), /Staging configurator|Promotion beyond|to Development/, 'the 2026-11 board\'s lanes, not the earlier board\'s');
  assert.match(lines.find((l) => l.id === 1).result.instructions, /deploy \(a Private Preview\)/);
  assert.match(text('create_project'), /An account change: ask the user first\. Nothing is uploaded or published/);
  assert.match(text('upload_project'), /with `project` into that console Project as p<id>:\/\/Development\/<project_name>\//);
  assert.match(text('deploy'), /without a Project the app has no Project card, so Test and Live cannot start/);
  assert.match(lines.find((l) => l.id === 1).result.instructions, /A new app gets a console Project, where Test and Live start: create_project \(an account change, so ask first\)/);
  const refused = lines.find((l) => l.id === 3).result;
  assert.equal(refused.isError, true); assert.match(refused.content[0].text, /Not signed in/);
});

test('boot page: the promotion panel library reads login-promo.json and index.xml, and refuses anything else', () => {
  const page = readFileSync(join(HERE, 'files', 'index.html'), 'utf8');
  const lib = /<script id="cbe-promo-lib">([\s\S]*?)<\/script>/.exec(page);
  assert.ok(lib, 'a side-effect-free <script id="cbe-promo-lib"> in the boot page');
  const ctx = {}; vm.runInNewContext(lib[1], ctx); const { check, info } = ctx.cbePromo;
  const feature = (icon, title) => ({ icon, title, text: 'One line.' });
  const valid = { accent: '#6057d2', headline: "Your team's week, on one board.", text: 'Every request becomes a task.',
    features: [feature('calendar', 'Plan the week'), feature('users', 'Share with your team'), feature('bell', 'Never miss a date')] };
  const with_ = (change) => { const p = JSON.parse(JSON.stringify(valid)); change(p); return JSON.stringify(p); };
  const ok = check(JSON.stringify(valid));
  assert.equal(ok.headline, valid.headline); assert.equal(ok.accent, '#6057d2'); assert.equal(ok.features.length, 3); assert.equal(ok.text, valid.text);
  assert.equal(check('<html><body>the boot page a webshare serves for a missing file</body></html>'), null);
  assert.equal(check(with_((p) => p.features.pop())), null);
  assert.equal(check(with_((p) => { p.features[0].icon = '../x'; })), null);
  assert.equal(check(with_((p) => { p.accent = 'red;background:url(x)'; })), null);
  assert.equal(check(with_((p) => { p.headline = 'x'.repeat(49); })), null);
  assert.notEqual(check(with_((p) => { p.headline = 'å'.repeat(48); })), null);
  assert.equal(check(with_((p) => { p.headline = '<b>bold</b>'; })).headline, '<b>bold</b>', 'markup is kept as text, never parsed');
  const xml = (icon, login) => `<application name="t" icon="${icon}" instances="1"><about version="1.2"><description>T</description></about>${login}</application>`;
  assert.deepEqual({ ...info(xml('icon://clipboard-check?look=lucide&amp;color=4338ca', '<login session="true"><background dark="false">login-bg.svg</background></login>')) },
    { icon: 'clipboard-check', version: '1.2', dark: false });
  assert.equal(info(xml('icon://folder?color=4338ca', '')).icon, null);
  assert.equal(info(xml('icon://folder?look=lucide', '')).dark, true);
  assert.equal(info('<application/>').version, null);
});

test.after(() => { fake.close(); for (const d of [SESSIONS, SHARE, PKG, ...TMP]) rmSync(d, { recursive: true, force: true }); });
