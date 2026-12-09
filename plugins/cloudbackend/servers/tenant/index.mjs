#!/usr/bin/env node
// cloudbackend-tenant: the plugin's own route to a CloudBackend PaaS account. It needs no sign-in realm on the account
// and nothing installed beyond Claude Code.
//
// Sign-in. tenant_signin serves a page on 127.0.0.1. The user types their CloudBackend e-mail or username and password
// there; the browser sends them straight to the CloudBackend API (POST /login answers cross-origin), and only the session
// token the API returns is posted back to this server. The token is kept in a file only the user can read
// (CBE_SESSION_DIR, the plugin's data folder) and never appears in a tool result. Claude never sees the password.
//
// With the session: list_projects, create_project (a console Project: a group with a drive of its own, where the
// Deployments board's Project, Test and Live lanes start), upload_project (a local package folder, linted first, to the
// user's home or into a Project's Development), deploy (a Private Preview:
// boot page, datatypes, webshare and the console's pipeline record, the steps of the deploy connector's tool over the
// REST calls the developer portal's own deploys use), verify_deployment (served bytes, never a
// bare 200) and enable_deploy_connector (the owner creates the account's sign-in realm, after which the deploy connector
// signs in too). send_feedback needs no session: it is the named front of the launch skill's sharing script, which
// sends what the user agreed to into a drop box. Node's built-ins only.

import { createHash, randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import { dirname, join, posix, resolve as resolvePath } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { lint } from '../build/index.mjs';
import { ToolError, extOf, isText, packageAt, textFiles } from '../shared/package-folder.mjs';

export { ToolError };

const VERSION = '2026.11.4';
const SERVER_NAME = 'cloudbackend-tenant';
const HERE = dirname(fileURLToPath(import.meta.url));
/** An environment setting, or '' when it is missing or still holds an unexpanded ${...} placeholder. */
const setting = (name) => { const v = process.env[name]; return v && !v.includes('${') ? v : ''; };
export const API = (setting('CBE_API') || 'https://api.cloudbackend.com/v1').replace(/\/$/, '');
export const AUTH = (setting('CBE_AUTH') || 'https://auth.cloudbackend.com').replace(/\/$/, '');
const SHARE_URL = setting('CBE_SHARE_URL') || 'https://{host}.cloudbackend.cloud';
export const SESSION_DIR = setting('CBE_SESSION_DIR') || join(homedir(), '.cloudbackend', 'sessions');
const SIGNIN_TTL_MS = 15 * 60 * 1000;
const TENANT = /^[a-z0-9]+$/;
const SLUG = /^[a-z0-9]+$/;
const WRITTEN_BY_DEPLOY = new Set(['index.html', '.types.xml']);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const escXml = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const unescXml = (v) => String(v).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const escRe = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const attrOf = (tag, name) => { const m = String(tag).match(new RegExp(`\\s${name}=(['"])(.*?)\\1`)); return m ? unescXml(m[2]) : undefined; };
const MIME = {
  '.html': 'text/html', '.htm': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.txt': 'text/plain', '.md': 'text/plain', '.csv': 'text/csv', '.xml': 'text/xml', '.xsl': 'text/xml',
  '.xslt': 'text/xml', '.xsd': 'text/xml', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
};
const contentTypeFor = (name) => MIME[extOf(name)] || 'application/octet-stream';

// ---- the session ------------------------------------------------------------------------------------------------------

/** The identity and the account a login answer describes, and its session token. A login answer lists every account the
 *  identity belongs to; the one whose tenant group is named after `tenant` is taken. */
export function parseLogin(xml, tenant) {
  xml = String(xml || '');
  const one = (tag) => { const m = xml.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([^<]*)</${tag}>`)); return m ? unescXml(m[1]).trim() : ''; };
  const token = one('session');
  if (!/^[A-Za-z0-9._-]{8,}$/.test(token)) throw new ToolError('The sign-in answer carries no session token.');
  const groups = [];
  const re = /<group\b([^>]*?)(\/?)>/g;
  let m;
  while ((m = re.exec(xml))) {
    if (attrOf(m[1], 'tenantgroup') !== 'true') continue;
    const g = { id: attrOf(m[1], 'id') || '', folderId: attrOf(m[1], 'folderId') || '', name: attrOf(m[1], 'name') || '', owner: attrOf(m[1], 'owner') === 'true', roles: [] };
    if (!m[2]) {
      const end = xml.indexOf('</group>', re.lastIndex);
      const inner = xml.slice(re.lastIndex, end < 0 ? undefined : end);
      g.roles = [...inner.matchAll(/<group\b[^>]*\srole=(['"])(.*?)\1/g)].map((r) => unescXml(r[2]));
    }
    groups.push(g);
  }
  const t = String(tenant || '').toLowerCase();
  const g = groups.find((x) => x.name.toLowerCase() === t) || (groups.length === 1 ? groups[0] : undefined);
  if (!g) throw new ToolError(groups.length ? `This identity signed in, but not to the account ${tenant}: it belongs to ${groups.map((x) => x.name).join(', ')}.` : 'The sign-in answer names no account.');
  const userId = one('userid'), username = one('username'), homeId = one('home');
  if (!userId || !homeId || !username) throw new ToolError('The sign-in answer carries no identity or home drive.');
  return {
    token,
    record: { tenant: t, userId, username, name: `${one('firstname')} ${one('lastname')}`.trim() || username, homeId,
      tenantGroupId: g.id, tenantFolderId: g.folderId, tenantName: g.name || t, owner: g.owner, roles: g.roles },
  };
}

const sessionPath = (tenant) => join(SESSION_DIR, `${tenant}.json`);
/** Keeps a session where only the user can read it. */
export function storeSession(record, token) {
  mkdirSync(SESSION_DIR, { recursive: true, mode: 0o700 });
  const file = sessionPath(record.tenant);
  writeFileSync(file, JSON.stringify({ ...record, token, signedInAt: new Date().toISOString() }, null, 2) + '\n', { mode: 0o600 });
  chmodSync(file, 0o600);
  return file;
}
function storedTenants() {
  try { return readdirSync(SESSION_DIR).filter((f) => /^[a-z0-9]+\.json$/.test(f)).map((f) => f.slice(0, -5)).sort(); } catch { return []; }
}
function checkTenant(tenant) {
  if (tenant !== undefined && tenant !== null && tenant !== '' && !TENANT.test(tenant)) {
    throw new ToolError('tenant is the account name: lowercase letters and digits, as in the console address https://<tenant>.db.cloudbackend.com/.');
  }
}
function readSession(tenant, { quiet = false } = {}) {
  checkTenant(tenant);
  let t = tenant;
  if (!t) {
    const all = storedTenants();
    if (all.length === 1) t = all[0];
    else if (!all.length) { if (quiet) return null; throw new ToolError('Not signed in to any CloudBackend account. tenant_signin opens the sign-in page; the user signs in there.'); }
    else throw new ToolError(`Signed in to several accounts (${all.join(', ')}): pass tenant.`);
  }
  const file = sessionPath(t);
  if (!existsSync(file)) { if (quiet) return null; throw new ToolError(`Not signed in to ${t}. tenant_signin opens the sign-in page; the user signs in there.`); }
  const s = JSON.parse(readFileSync(file, 'utf8'));
  if (!s.token) { if (quiet) return null; throw new ToolError(`The stored session for ${t} is unreadable. tenant_signin starts a new one.`); }
  s.roles = s.roles || [];
  return s;
}
function dropSession(tenant) { try { rmSync(sessionPath(tenant)); } catch { /* already gone */ } }
const isAdmin = (s) => s.owner || s.roles.some((r) => /^(owner|administrator)$/i.test(r));

// ---- the REST calls ---------------------------------------------------------------------------------------------------

const drain = async (r) => { try { await r.arrayBuffer(); } catch { /* nothing to drain */ } };
/** One authenticated request. GETs and uploads (the same file name overwrites the same document) are retried on a
 *  transient answer; a 401 ends the stored session. */
async function call(s, method, path, { body, headers = {}, idempotent = method === 'GET' } = {}) {
  const url = /^https?:/.test(path) ? path : `${API}${path}`;
  const label = `${method} ${url.startsWith(API) ? url.slice(API.length) : url}`;
  for (let attempt = 1; ; attempt++) {
    let r;
    try {
      r = await fetch(url, { method, headers: { Authorization: `WRAP access_token=${s.token}`, tenant: s.tenant, ...headers },
        body: typeof body === 'function' ? body() : body, signal: AbortSignal.timeout(120000) });
    } catch (e) {
      if (!idempotent || attempt >= 4) throw new ToolError(`${label}: ${e.cause?.code || e.message}`);
      await sleep(1000 * 2 ** (attempt - 1));
      continue;
    }
    if (r.status === 401) {
      await drain(r);
      dropSession(s.tenant);
      throw new ToolError(`The session for ${s.tenant} has ended (401 on ${label}). tenant_signin starts a new one.`);
    }
    if (idempotent && (r.status === 408 || r.status === 429 || r.status >= 500) && attempt < 4) { await drain(r); await sleep(1000 * 2 ** (attempt - 1)); continue; }
    return r;
  }
}
async function need(r, what) {
  if (r.ok) return r.text();
  const t = (await r.text().catch(() => '')).trim();
  throw new ToolError(`${what}: HTTP ${r.status}${t ? ` (${t.slice(0, 160)})` : ''}`);
}
const folderIdIn = (text, name) => {
  const s = String(text || ''), esc = escRe(name);
  const m = s.match(new RegExp(`<fs:folder\\s+id=['"](\\d+)['"][^>]*\\bname=['"]${esc}['"]`, 'i'))
    || s.match(new RegExp(`<fs:folder[^>]*\\bname=['"]${esc}['"][^>]*\\bid=['"](\\d+)['"]`, 'i'));
  return m ? m[1] : '';
};
const newFolderIdIn = (text) => (String(text || '').match(/<\s*new(?:Folder|Container)Id\s*>\s*([0-9]+)\s*<\//i) || [])[1] || '';
/** A child folder's id, '' when the API says there is none, an error for any answer that proves neither (creating on it
 *  could leave two folders of the same name). */
async function lookupFolder(s, parentId, name) {
  const r = await call(s, 'GET', `/folderpath/${parentId}/${encodeURIComponent(name)}`);
  if (r.ok) {
    const body = await r.text(), id = folderIdIn(body, name);
    if (!id && new RegExp(`\\bname=['"]${escRe(name)}['"]`, 'i').test(body)) throw new ToolError(`folder ${name}: named in the answer but with no readable id; not creating it blind`);
    return id;
  }
  await drain(r);
  if (r.status === 404) return '';
  throw new ToolError(`looking up folder ${name}: HTTP ${r.status}; not creating it blind`);
}
async function ensureFolder(s, parentId, name) {
  let id = await lookupFolder(s, parentId, name);
  if (id) return id;
  const r = await call(s, 'POST', `/container/${parentId}`, { body: `<newFolder><folder id="${parentId}"/><childFolder>${escXml(name)}</childFolder></newFolder>`, headers: { 'Content-Type': 'application/xml' } });
  const text = await r.text().catch(() => '');
  id = newFolderIdIn(text) || await lookupFolder(s, parentId, name).catch(() => '');
  if (!id) throw new ToolError(`could not create folder ${name} (HTTP ${r.status})${text ? `: ${text.slice(0, 160)}` : ''}`);
  return id;
}
/** A folder's files. The feed is paged at 100; `complete` says whether this is all of them. */
async function listDocuments(s, id) {
  const xml = await need(await call(s, 'GET', `/documents/${id}/`), `listing folder ${id}`);
  const items = [...xml.matchAll(/<atom:entry>([\s\S]*?)<\/atom:entry>/g)].map(([, e]) => ({
    name: unescXml((e.match(/<atom:title>([^<]*)<\/atom:title>/) || [])[1] || ''),
    href: unescXml((e.match(/\bhref=['"]([^'"]+)['"]/) || [])[1] || ''),
  }));
  const total = Number((xml.match(/<os:totalResults>\s*(\d+)\s*</) || [])[1] ?? items.length);
  return { items, complete: !(total > items.length) };
}
async function listSubfolders(s, id) {
  const xml = await need(await call(s, 'GET', `/containers/${id}`), `listing the subfolders of ${id}`);
  return [...xml.matchAll(/<fs:container\b([^>]*)>/g)].map(([, a]) => ({ id: attrOf(a, 'id'), name: attrOf(a, 'name') }))
    .filter((c) => c.name !== undefined && c.id !== String(id));
}
async function putDocument(s, folderId, name, bytes, type = contentTypeFor(name)) {
  const r = await call(s, 'POST', `/documents/${folderId}/?datasrc=datamodel`, {
    body: () => new Blob([bytes]), idempotent: true,
    headers: { 'Content-Type': 'application/octet-stream', 'X-Content-Type': type, 'X-File-Name': name },
  });
  const text = await r.text().catch(() => '');
  if (!r.ok) throw new ToolError(`uploading ${name}: HTTP ${r.status}${text ? ` (${text.slice(0, 160)})` : ''}`);
}
// A webshare's description is where a share says which project it serves, and the tenant keeps only its first 255
// characters: the rest is dropped without an error. Measured 2026-11-30 on a live account: two shares written longer
// both read back at exactly 255, one of them ending "ProjectHref: home://Applications/sho" for the project shopping.
// Both were ASCII, so characters were not told from bytes, and whether XML escapes count was not measured: the budget is
// counted in the strictest reading (UTF-8 bytes of the escaped attribute) and stops one short of the limit, so a
// description that reads back at the limit is known to have been cut and is not parsed.
export const SHARE_DESCRIPTION_LIMIT = 255;
const storedSize = (text) => Buffer.byteLength(escXml(text), 'utf8');
/** The description deploy gives a webshare, in the field order the console and the deploy connector write. Only the
 *  manifest's free text is shortened: Project and ProjectHref come last and are what listShares reads. */
export function shareDescription({ userId, description, projectName, href }) {
  const head = `Stage: Development, Deploy: ${userId} [[]] `, tail = `, Project: ${projectName}, ProjectHref: ${href}`;
  const room = SHARE_DESCRIPTION_LIMIT - 1 - storedSize(head + tail);
  if (room < 0) {
    throw new ToolError(`project_name ${JSON.stringify(projectName)} is too long to deploy: a webshare's description holds ${SHARE_DESCRIPTION_LIMIT} characters and names the project twice. Use a name at least ${Math.ceil(-room / 2)} characters shorter. Nothing was written.`);
  }
  const whole = String(description || '').replace(/,/g, ' ');
  if (storedSize(whole) <= room) return { text: head + whole + tail, shortened: false };
  const kept = [...whole].slice(0, room);
  while (kept.length && storedSize(`${kept.join('').trimEnd()}...`) > room) kept.pop();
  return { text: head + (kept.length ? `${kept.join('').trimEnd()}...` : '') + tail, shortened: true };
}
/** The identity's webshares: name, id, what each serves (its description's last ProjectHref) and its stage. A
 *  description at the tenant's limit has lost its end, and what is left of its ProjectHref may be the start of the real
 *  one (another project's name), so `cut` is set and `serves` left empty: bindByFolder reads the share's folder instead.
 *  The list is paged; a partial list cannot prove an address free, so it is refused. */
async function listShares(s) {
  const xml = await need(await call(s, 'GET', `/users/${s.userId}/webshares/`), 'listing the webshares');
  const list = [...xml.matchAll(/<webshare\s[^>]*>/g)].map(([tag]) => {
    const raw = (String(tag).match(/\sdescription=(['"])(.*?)\1/) || [])[2] || '', description = unescXml(raw);
    const cut = Buffer.byteLength(raw, 'utf8') >= SHARE_DESCRIPTION_LIMIT, at = description.lastIndexOf('ProjectHref:');
    return { name: attrOf(tag, 'name'), id: attrOf(tag, 'id'), cut,
      serves: cut || at < 0 ? '' : description.slice(at + 'ProjectHref:'.length).split(',')[0].trim(),
      stage: (description.match(/Stage:\s*([A-Za-z]+)/) || [])[1] || '' };
  });
  const total = Number((xml.match(/<os:totalResults>\s*(\d+)\s*</) || [])[1]);
  if (total > list.length) throw new ToolError(`the webshare list has ${total} entries but only ${list.length} came back; cannot prove an address is free`);
  return list;
}
/** The folder a webshare shares, from the share's own record: the list leaves the folder out (measured 2026-11-30). */
async function shareFolderId(s, id) {
  const xml = await need(await call(s, 'GET', `/users/${s.userId}/webshares/${encodeURIComponent(id)}`), `reading the webshare ${id}`);
  return attrOf((xml.match(/<folder\s[^>]*>/) || [''])[0], 'id') || '';
}
/** Fills in what the shares whose description does not say it serve, by their folder: `known` maps a folder id to its
 *  href. One read per such share. With `lenient`, a share whose record cannot be read stays as it is. */
async function bindByFolder(s, shares, known, { lenient = false } = {}) {
  for (const x of shares) {
    if (x.serves || !x.id) continue;
    let folderId = '';
    try { folderId = await shareFolderId(s, x.id); } catch (e) { if (!lenient) throw e; }
    if (known.has(folderId)) { x.serves = known.get(folderId); x.boundBy = 'folder'; }
  }
  return shares;
}
const shareUrl = (s, slug) => SHARE_URL.replace('{host}', `${s.tenantName}-${s.username}-${slug}`.toLowerCase()).replace(/\/$/, '');
async function realmExists(tenant) {
  try {
    const r = await fetch(`${AUTH}/realms/${tenant}/.well-known/openid-configuration`, { signal: AbortSignal.timeout(15000) });
    await drain(r);
    return r.ok;
  } catch { return null; }
}
async function sessionAlive(s) {
  try {
    const r = await fetch(`${API}/sessions`, { headers: { Authorization: `WRAP access_token=${s.token}`, tenant: s.tenant }, signal: AbortSignal.timeout(15000) });
    await drain(r);
    return r.status;
  } catch { return 0; }
}

// ---- the local package (read by ../shared/package-folder.mjs) ------------------------------------------------------

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) await fn(items[i++]); }));
}
function checkProjectName(name) {
  if (!name || typeof name !== 'string' || /[\/\\:*?"<>|]/.test(name) || name.startsWith('.') || !/^[\x20-\x7e]+$/.test(name)) {
    throw new ToolError('project_name is the folder name under home://Applications/: ASCII, no slashes.');
  }
}
function slugFor(project_name, deployment_name) {
  const slug = deployment_name || project_name;
  if (!SLUG.test(slug || '')) {
    throw new ToolError(deployment_name ? 'deployment_name is lowercase letters and digits.'
      : `project_name ${JSON.stringify(project_name)} cannot be an address: pass deployment_name, lowercase letters and digits.`);
  }
  if (slug.startsWith('xios')) throw new ToolError('A deployment name must not begin with xios (rule G18).');
  return slug;
}

// ---- console Projects -------------------------------------------------------------------------------------------------

// What the console calls a Project is a group of type project directly under the tenant group, with a drive of its own,
// p<group id>:// (GET /groups/{tenant}/projects, POST /groups/{tenant}/subgroups with type=project). Read from the
// console's own code and a live account on 2026-12-02: the project's code is its drive's Development folder, each app in
// a folder of its own (Development/<app>/index.xml); its pipeline is Deployments/pipeline.xml, made only when the
// project has none, with a Project card (the record's <shared> lane) on Development at version 1.1; the console writes
// Resources/Settings/project.xml itself and records the app there when the project is opened. A user's copies of a
// project's code are private: each has a record home://Settings/Copies/p<id>__<copy folder>.xml, shaped like a pipeline
// record, and the board draws that project's My Code and Private Preview cards from those records.
const PROJECT_NAME = /^[A-Za-z0-9 -]+$/;
const APP_IN_PROJECT = /^[A-Za-z0-9 _.-]+$/;
const two = (n) => String(n).padStart(2, '0');
/** This computer's local time, as the console writes dates in a project's pipeline and in a copy's record. */
const localStamp = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}T${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`;

/** The account's Projects: the group's id, its name and its drive's root folder. */
async function consoleProjects(s) {
  const xml = await need(await call(s, 'GET', `/groups/${s.tenantGroupId}/projects`), 'listing the Projects');
  return [...xml.matchAll(/<project\s[^>]*>/g)].map(([tag]) => ({ id: attrOf(tag, 'id') || '', name: attrOf(tag, 'name') || '', folderId: attrOf(tag, 'folderId') || '' }))
    .filter((p) => /^\d+$/.test(p.id) && p.folderId);
}
/** The Project a name or an id means. */
async function findProject(s, ref) {
  const want = String(ref ?? '').trim(), all = await consoleProjects(s);
  const hit = all.find((p) => p.id === want) || all.find((p) => p.name === want) || all.find((p) => p.name.toLowerCase() === want.toLowerCase());
  if (!hit) throw new ToolError(`${s.tenant} has no Project ${JSON.stringify(want)}${all.length ? ` (it has ${all.map((p) => p.name).join(', ')})` : ''}. create_project makes one: an account change, so ask the user first.`);
  return hit;
}
/** A new project's pipeline as the console makes it (its PO_projectPipeline.js, read 2026-12-02): one Project card, on
 *  the drive's Development folder, version 1.1. */
export function projectPipelineText({ id, name, user, userName, date }) {
  const code = `p${id}://Development`, who = `user="${escXml(user)}" user-name="${escXml(userName)}"`;
  return `<pipelines name="${escXml(name)}" project="${id}" origin="${code}"><pipeline name="Web"><development/><shared>`
    + `<deploy version="1.1" href="" ${who} visibility="public" date="${date}" test="" container="${code}" depContainer="${code}" origin-container="${code}" active="true" status="" promoted="${date.replace(/\D/g, '')}">`
    + `<history date="${date}" ${who} action="Deploy"><message text="made the project's pipeline" ${who}/></history>`
    + '</deploy></shared><staging/><production/></pipeline></pipelines>';
}
/** The apps a project's Development holds: the folders with an index.xml, and whether an app sits at its top (which the
 *  console starts instead of one in a folder of its own: its PO_findApp.js). */
async function developmentApps(s, devId) {
  const top = (await listDocuments(s, devId)).items.map((d) => d.name).filter((n) => n === 'index.xml' || n === 'index.html');
  const apps = [];
  for (const c of (await listSubfolders(s, devId)).filter((x) => !String(x.name).startsWith('.') && x.name !== 'external').slice(0, 20)) {
    if ((await listDocuments(s, c.id)).items.some((d) => d.name === 'index.xml')) apps.push(c.name);
  }
  return { top, apps: apps.sort() };
}

async function createProject({ name, tenant }) {
  const wanted = typeof name === 'string' ? name.trim() : '';
  if (!wanted || !PROJECT_NAME.test(wanted)) throw new ToolError('name is the Project\'s name as the console takes it: the letters a-z and A-Z, digits, spaces and hyphens. It cannot be changed later.');
  const s = readSession(tenant);
  if (wanted.toLowerCase() === String(s.tenantName).toLowerCase()) throw new ToolError('A Project cannot have the same name as the account.');
  let p = (await consoleProjects(s)).find((x) => x.name.toLowerCase() === wanted.toLowerCase()), created = false;
  if (!p) {
    const body = new URLSearchParams({ name: wanted, alias: s.username, application: 'open', visibility: 'private', type: 'project' }).toString();
    const r = await call(s, 'POST', `/groups/${s.tenantGroupId}/subgroups`, { body, headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=utf-8' } });
    const text = (await r.text().catch(() => '')).trim();
    if (r.status === 403) throw new ToolError(`${s.username} may not create Projects in ${s.tenant}: the owner, an administrator or the Developer role can. Nothing was created.`);
    if (r.status === 409) throw new ToolError(`${s.tenant} already has a group named ${JSON.stringify(wanted)} that is not a Project: pick another name. Nothing was created.`);
    if (!r.ok) throw new ToolError(`CloudBackend did not create the Project: HTTP ${r.status}${text ? ` (${text.slice(0, 160)})` : ''}. Nothing was created.`);
    const tag = (text.match(/<group\s[^>]*>/) || [''])[0];
    p = { id: attrOf(tag, 'id') || '', name: wanted, folderId: attrOf(tag, 'folderId') || '' };
    if (!/^\d+$/.test(p.id) || !p.folderId) p = (await consoleProjects(s)).find((x) => x.name === wanted);
    if (!p) throw new ToolError('CloudBackend answered that the Project was created, but neither its answer nor the list names it. list_projects shows what the account has: do not create it again blind.');
    created = true;
  }
  const where = `p${p.id}://Deployments/pipeline.xml`;
  await ensureFolder(s, p.folderId, 'Development');
  const dep = await ensureFolder(s, p.folderId, 'Deployments'), listing = await listDocuments(s, dep);
  let pipeline = `left as it is: ${where} is there`;
  if (!listing.items.some((d) => d.name === 'pipeline.xml')) {
    if (!listing.complete) throw new ToolError(`the listing of p${p.id}://Deployments is incomplete; cannot prove pipeline.xml is absent`);
    const sent = Buffer.from(projectPipelineText({ id: p.id, name: p.name, user: s.name, userName: s.username, date: localStamp() }), 'utf8');
    await putDocument(s, dep, 'pipeline.xml', sent, 'text/xml');
    const back = (await listDocuments(s, dep)).items.find((d) => d.name === 'pipeline.xml');
    const got = back ? await readBytes(s, back.href, `reading ${where} back`) : Buffer.alloc(0);
    if (!got.equals(sent)) throw new ToolError(`${where} did not read back as written. The Project ${p.name} exists; open its Deployments tab in the console, which makes the pipeline when it has none it can read.`);
    const typeProblem = await ensureXmlType(s, dep, 'pipeline.xml');
    pipeline = `wrote ${where} as the console makes it: a Project card on Development, version 1.1${typeProblem ? `. Stored type NOT fixed: ${typeProblem}` : ''}`;
  }
  return {
    tenant: s.tenant, project: p.name, project_id: p.id, drive: `p${p.id}://`,
    status: created ? 'created: a group of type project under the account, private, with a drive of its own; it counts toward the account\'s group limit' : 'already there: the group was left as it is',
    code: `p${p.id}://Development, each app in a folder of its own`, pipeline,
    console: `https://${s.tenant}.db.cloudbackend.com/ shows it under Projects; the console adds Resources/Settings/project.xml itself when the Project is opened`,
    next: `upload_project without project puts the user's own copy in home://Applications, and deploy with project "${p.name}" publishes that copy as the Private Preview on this Project's row. `
      + `Once verify_deployment passes, upload_project with project "${p.name}" puts the app in Development, which the Deployments board's Project card reads.`,
  };
}

// ---- the tools --------------------------------------------------------------------------------------------------------

async function uploadProject({ path, project_name, project, tenant, lint: runLint = true }) {
  checkProjectName(project_name);
  const toProject = project !== undefined && project !== null && project !== '';
  if (toProject && !APP_IN_PROJECT.test(project_name)) throw new ToolError('In a Project the app\'s folder name (project_name) may only have letters, digits, spaces and _ . -');
  const { root, files } = packageAt(path);
  let linted = 'skipped (lint: false)';
  if (runLint) {
    // as lint_project reads a folder: the files not read as text (an image, a PDF) are in the package too, so a link to one resolves (G07)
    const res = lint(textFiles(files), 'build', null, { binaries: files.filter((f) => !isText(f.rel)).map((f) => f.rel) });
    if (!res.ok) {
      const lines = res.errors.slice(0, 30).map((e) => `${e.rule} ${e.file}${e.line ? `:${e.line}` : ''} ${e.message}${e.fix ? ` (fix: ${e.fix})` : ''}`);
      throw new ToolError(`Nothing was uploaded: lint_project (profile build) found ${res.errors.length} error(s) in ${root}.\n${lines.join('\n')}`);
    }
    linted = `profile build: 0 errors, ${res.warnings.length} warning(s)`;
  }
  const s = readSession(tenant);
  let parent, href, p = null;
  if (toProject) {
    // A Project's code: p<id>://Development/<app>/, where the console's New app and its own uploads put an app.
    p = await findProject(s, project);
    parent = await ensureFolder(s, p.folderId, 'Development');
    const holds = await developmentApps(s, parent), others = holds.apps.filter((n) => n !== project_name);
    if (holds.top.length) {
      throw new ToolError(`Nothing was uploaded: p${p.id}://Development holds ${holds.top.join(' and ')} at its top, and the console starts that app, not one in a folder of its own. `
        + `A console Replace Project from a copy leaves it so. Ask the user which code is the Project's, and clear the other in the console (Projects > ${p.name} > Development).`);
    }
    if (others.length) {
      throw new ToolError(`Nothing was uploaded: the Project ${p.name} already holds the app ${others.join(', ')} (p${p.id}://Development/${others[0]}). One Project, one app: `
        + `pass project_name ${JSON.stringify(others[0])} to update that app, or create_project another Project for this one.`);
    }
    href = `p${p.id}://Development/${project_name}`;
  } else {
    parent = await ensureFolder(s, s.homeId, 'Applications');
    href = `home://Applications/${project_name}`;
  }
  const projectId = await ensureFolder(s, parent, project_name);
  const dirs = new Set();
  for (const f of files) for (let d = posix.dirname(f.rel); d !== '.'; d = posix.dirname(d)) dirs.add(d);
  const ids = new Map([['.', projectId]]);
  for (const d of [...dirs].sort((a, b) => a.split('/').length - b.split('/').length || (a < b ? -1 : 1))) {
    ids.set(d, await ensureFolder(s, ids.get(posix.dirname(d)), posix.basename(d)));
  }
  let uploaded = 0, bytes = 0;
  await pool(files, 4, async (f) => {
    const buf = readFileSync(f.abs);
    await putDocument(s, ids.get(posix.dirname(f.rel)), posix.basename(f.rel), buf);
    uploaded++; bytes += buf.length;
  });
  const local = new Set(files.map((f) => f.rel));
  const remoteOnly = [];
  let partial = false;
  for (const [dir, id] of ids) {
    const { items, complete } = await listDocuments(s, id);
    if (!complete) partial = true;
    for (const it of items) {
      const rel = dir === '.' ? it.name : `${dir}/${it.name}`;
      if (!local.has(rel) && !WRITTEN_BY_DEPLOY.has(rel)) remoteOnly.push(rel);
    }
  }
  return {
    tenant: s.tenant, project_href: href, ...(p ? { project: p.name, project_id: p.id } : {}), from: root, uploaded, bytes, folders: ids.size, lint: linted,
    on_the_tenant_not_in_the_folder: remoteOnly.sort(),
    ...(remoteOnly.length ? { note: 'Files on the tenant that are not in the local folder were left in place; nothing is ever deleted.' } : {}),
    ...(partial ? { listing: 'a folder holds more than 100 files: the comparison covers the first 100' } : {}),
    next: p ? `This is the Project's code now: the Deployments board at https://${s.tenant}.db.cloudbackend.com/ shows it as the Project card of ${p.name}, and Test as, Mark as Verified and Make Live are console steps there (the user signs in). `
      + 'Nothing is published by this upload, and it has no address until Test.'
      : 'deploy (a Private Preview). Test and Live start from a console Project: create_project, then upload_project with project.',
  };
}

function bootPage(s) {
  return readFileSync(join(HERE, 'files', 'index.html'), 'utf8')
    .replace('$TENANTNAME$', JSON.stringify(s.tenantName).slice(1, -1))
    .replace('$TENANTID$', String(s.tenantGroupId));
}

/** The console's pipeline record, tenant://Settings/Pipelines/<project>/<project>_pipeline: the folder and the file the
 *  console reads and writes (the folder measured 2026-10-25; the file name on transcriber's console-made record,
 *  2026-11-11, and in cbe_release.py's reading of the console's deployments process). Three writers share it: the
 *  console's Deployments board, which saves its cached copy whenever it draws; release scripts; and this tool. So the
 *  record is never replaced. deploy adds or updates its own Development card and appends one history line, leaving every
 *  other byte as it was. It refuses a record it cannot read, and a record that changed while it worked. It keeps a local
 *  backup, reads its write back byte for byte (putting the backup back when it differs), and keeps the stored type
 *  text/xml: the tenant types an upload by its name and stores <project>_pipeline as ISO-8859-1 text, which the console
 *  cannot open, and the console's next save wrote an empty record over it (the workshop, 2026-10-12). The record keeps
 *  the earlier board's lane names: on the board measured 2026-11-27 <development> is Private Preview, <shared> Project,
 *  <staging> Test and <production> Live. Those other lanes with their frozen copies, loginConfig and domains stay the
 *  console's: nothing here writes them. */
const pipelineKey = (projectName) => String(projectName).toLowerCase().replace(/[^a-z0-9]/g, '');
const recordName = (projectName) => `${pipelineKey(projectName)}_pipeline`;
const PIPELINE_BACKUPS = setting('CBE_PIPELINE_BACKUPS') || join(SESSION_DIR, 'pipeline-backups');
const START_TAG = String.raw`(?:[^>"']|"[^"]*"|'[^']*')*>`;

async function pipelinesFolder(s) {
  const settings = s.tenantFolderId ? await lookupFolder(s, s.tenantFolderId, 'Settings') : '';
  return settings ? await lookupFolder(s, settings, 'Pipelines') : '';
}

/** Why a stored record is not one this tool may edit, '' when it is. Without an XML parser this is a shape check:
 *  UTF-8 text, a <pipelines> root, a closing </pipelines>. */
export function recordProblem(buf) {
  const text = buf.toString('utf8');
  if (!text.trim()) return 'it is empty';
  if (!Buffer.from(text, 'utf8').equals(buf)) return 'it is not UTF-8 text';
  if (!/^﻿?\s*(<\?xml[^>]*\?>\s*)?(<!--[\s\S]*?-->\s*)*<pipelines\b/.test(text)) return 'its root is not <pipelines>';
  if (!/<\/pipelines>\s*$/.test(text)) return 'it does not end with </pipelines>';
  return '';
}

/** One attribute set on a start tag, in place when it is there, appended when it is not. */
function setAttr(tag, name, value) {
  const v = escXml(value), re = new RegExp(`(\\s${escRe(name)}=)(["'])[\\s\\S]*?\\2`);
  return re.test(tag) ? tag.replace(re, (_, a) => `${a}"${v}"`) : tag.replace(/\s*(\/?)>$/, (_, sl) => ` ${name}="${v}"${sl}>`);
}

/** The record with this deployment's Development card added, or brought up to date with one history line; every other
 *  byte as it was. Throws when the record has no <development> stage. */
export function mergeDevelopment(xml, { slug, url, container, user, userName, now }) {
  const dev = /<development\s*\/>|<development\b[^>]*>([\s\S]*?)<\/development>/.exec(xml);
  if (!dev) throw new ToolError('it has no <development> stage');
  const who = `user="${escXml(user)}" user-name="${escXml(userName)}"`;
  const history = (text) => `<history date="${now}" ${who} action="Deploy">\n        <message text="${text}" ${who}/>\n      </history>`;
  let out;
  if (dev[1] === undefined) {
    out = `<development>${freshCard()}</development>`;
  } else {
    const open = dev[0].slice(0, dev[0].length - dev[1].length - '</development>'.length), body = dev[1];
    let card = null;
    for (const m of body.matchAll(new RegExp(`<deploy\\b${START_TAG}`, 'g'))) {
      const tag = m[0], selfClosing = /\/>$/.test(tag);
      const end = selfClosing ? m.index + tag.length : body.indexOf('</deploy>', m.index + tag.length) + '</deploy>'.length;
      if (!selfClosing && end < '</deploy>'.length) throw new ToolError('a Development card has no </deploy>');
      if (attrOf(tag, 'internal-version') === slug) { card = { start: m.index, end, tag, selfClosing }; break; }
    }
    let next;
    if (!card) {
      next = body + freshCard();
    } else {
      let tag = card.tag;
      for (const [k, v] of [['href', url], ['depContainer', container], ['container', container], ['origin-container', container]]) tag = setAttr(tag, k, v);
      const line = history('pushed to development');
      // The new line goes before the whitespace that closes the card, so </deploy> keeps its own line and indent
      // (live 2026-11-12: appended after it, the line sat at four spaces with </deploy> beside it). A card written
      // without whitespace, as the console writes its later lines, gets the line the same way.
      const inner = card.selfClosing ? '' : body.slice(card.start + card.tag.length, card.end - '</deploy>'.length);
      const tail = /\s*$/.exec(inner)[0], kept = inner.slice(0, inner.length - tail.length);
      const updated = card.selfClosing
        ? `${tag.replace(/\s*\/>$/, '>')}\n      ${line}\n    </deploy>`
        : `${tag}${kept}${tail ? `\n      ${line}` : line}${tail}</deploy>`;
      next = body.slice(0, card.start) + updated + body.slice(card.end);
    }
    out = `${open}${next}</development>`;
  }
  return xml.slice(0, dev.index) + out + xml.slice(dev.index + dev[0].length);

  function freshCard() {
    return `<deploy version="1.0" internal-version="${escXml(slug)}" href="${escXml(url)}" ${who} visibility="private" date="${now}" `
      + `test="unchecked" depContainer="${escXml(container)}" container="${escXml(container)}" origin-container="${escXml(container)}" active="true" status="">\n`
      + `      ${history('created deployment')}\n    </deploy>`;
  }
}

async function readBytes(s, href, what) {
  const r = await call(s, 'GET', href);
  if (!r.ok) { await drain(r); throw new ToolError(`${what}: HTTP ${r.status}`); }
  return Buffer.from(await r.arrayBuffer());
}

/** The stored type and keys, as GET /metadata answers them (cbe_release.py's stored_meta); null when it does not. */
async function storedMeta(s, folderId, name) {
  const r = await call(s, 'GET', `/metadata?containerid=${folderId}&objectname=${encodeURIComponent(name)}`, { headers: { 'Content-Type': 'application/xml' } });
  if (!r.ok) { await drain(r); return null; }
  const xml = await r.text();
  // The answer nests the object in another (measured 2026-11-11: <loadMetadataResponse><db:object><db:object name=..
  // mime=..><db:streams .../><root>pipelines</root></db:object></db:object>), so find the start tag that names it.
  const open = [...xml.matchAll(new RegExp(`<(?:\\w+:)?object\\b${START_TAG}`, 'g'))].find((m) => attrOf(m[0], 'name') === name);
  if (!open) return null;
  const rest = xml.slice(open.index + open[0].length), close = rest.search(/<\/(?:\w+:)?object>/);
  const inner = (close < 0 ? rest : rest.slice(0, close)).replace(/<(\w+:)?streams\b[^>]*\/>|<(\w+:)?streams\b[\s\S]*?<\/(\w+:)?streams>/g, '');
  const keys = {};
  for (const [, k, v] of inner.matchAll(/<(?:\w+:)?(\w+)>([^<]*)<\/(?:\w+:)?\1>/g)) keys[k] = unescXml(v);
  return { mime: attrOf(open[0], 'mime') || '', keys };
}

/** Sets the stored type to text/xml, carrying the keys over (PUT /metadata replaces them; `root` is how the console
 *  lists pipelines). '' when done, else what could not be done. */
async function ensureXmlType(s, folderId, name) {
  const have = await storedMeta(s, folderId, name);
  if (!have) return 'its stored type could not be read (GET /metadata)';
  if (have.mime === 'text/xml') return '';
  const keys = { ...have.keys }; if (!keys.root) keys.root = 'pipelines';
  const dc = Object.entries(keys).map(([k, v]) => `<dc:${k}>${escXml(v)}</dc:${k}>`).join('');
  const body = `<saveMetadata><folder id='${folderId}'/><document>${escXml(name)}</document><content>`
    + `<atom:entry xmlns:atom='http://www.w3.org/2005/Atom' xmlns:dc='http://xcerion.com/directory.xsd'>`
    + `<atom:title>${escXml(name)}</atom:title><atom:link rel='alternate' type='text/xml'/>${dc}</atom:entry></content></saveMetadata>`;
  const r = await call(s, 'PUT', '/metadata', { body, headers: { 'Content-Type': 'application/xml' } });
  await drain(r);
  if (!r.ok) return `setting its stored type failed (PUT /metadata: HTTP ${r.status})`;
  const after = await storedMeta(s, folderId, name);
  if (!after || after.mime !== 'text/xml') return `it is stored as ${after ? after.mime : 'an unreadable type'}, not text/xml`;
  const lost = Object.keys(keys).filter((k) => after.keys[k] !== keys[k]);
  return lost.length ? `PUT /metadata lost the key(s) ${lost.join(', ')}` : '';
}

function backupRecord(tenant, name, bytes) {
  const dir = join(PIPELINE_BACKUPS, tenant);
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\..*/, '');
  let file = join(dir, `${name}-${stamp}.xml`);
  for (let n = 2; existsSync(file); n++) file = join(dir, `${name}-${stamp}-${n}.xml`);
  writeFileSync(file, bytes, { mode: 0o600 });
  return file;
}

async function writePipeline(s, { projectName, slug, url, project = null }) {
  // Local time, as the console stamps every card and history line (its format-date('yyyy-MM-ddTHH:mm:ss')): a UTC stamp
  // put this card an hour before the Project card of the same minute (measured 2026-12-09), and the board sorts by it.
  const now = localStamp(), container = `home://Applications/${projectName}`;
  const card = { slug, url, container, user: s.name, userName: s.username, now };
  let pipes, key, name, dir, fresh;
  if (project) {
    // The copy's record in the user's home: the board draws a Project's My Code and Private Preview cards from it, and
    // the console writes the same record (empty prints) when a Private Preview starts on a copy that has none.
    pipes = await ensureFolder(s, s.homeId, 'Settings'); key = 'Copies'; name = `p${project.id}__${projectName}.xml`; dir = 'home://Settings/Copies';
    fresh = `<pipelines name="${escXml(project.name)}"><copy pipeline="p${project.id}://Deployments/pipeline.xml" client="Web" folder="${escXml(container)}" `
      + `from-version="" from-print="" copy-print="" made="${localStamp()}"/><pipeline name="Web"><development/></pipeline></pipelines>`;
  } else {
    pipes = await pipelinesFolder(s);
    if (!pipes) return 'not written: tenant://Settings/Pipelines was not found. The address works; the console\'s Deployments view will not list it.';
    key = pipelineKey(projectName); name = recordName(projectName); dir = `tenant://Settings/Pipelines/${key}`;
    fresh = `<pipelines name="${escXml(projectName)}" git="" origin="home" shared="">\n  <pipeline name="Web">\n    <development/>\n`
      + '    <shared/>\n    <staging/>\n    <production/>\n  </pipeline>\n</pipelines>\n';
  }
  const where = `${dir}/${name}`;
  const folder = await lookupFolder(s, pipes, key);
  let entry = null;
  if (folder) {
    const listing = await listDocuments(s, folder);
    entry = listing.items.find((d) => d.name === name) || null;
    if (!entry && !listing.complete) throw new ToolError(`the listing of ${dir} is incomplete; cannot prove ${name} is absent`);
  }
  const target = folder || await ensureFolder(s, pipes, key);

  let before = null, sent, verb;
  if (entry) {
    before = await readBytes(s, entry.href, `reading ${where}`);
    const problem = recordProblem(before);
    if (problem) return `left as it is: ${where} exists but ${problem}. Open it in the console before anything writes it.`;
    let merged;
    try { merged = mergeDevelopment(before.toString('utf8'), card); }
    catch (e) { return `left as it is: ${where} exists but ${e.message}. Open it in the console before anything writes it.`; }
    sent = Buffer.from(merged, 'utf8');
    const backup = backupRecord(s.tenant, name, before);
    const again = await readBytes(s, entry.href, `reading ${where} again`);
    if (!again.equals(before)) return `left as it is: ${where} changed while deploy worked (a console Deployments board saves its copy whenever it draws). Close the boards, reload the console and deploy again. Backup: ${backup}.`;
    verb = `updated ${where} (the Private Preview card ${slug}, one history line; backup ${backup})`;
  } else {
    sent = Buffer.from(mergeDevelopment(fresh, card), 'utf8');
    verb = `wrote ${where}`;
  }

  await putDocument(s, target, name, sent, 'text/xml');
  const back = (await listDocuments(s, target)).items.find((d) => d.name === name);
  const got = back ? await readBytes(s, back.href, `reading ${where} back`) : Buffer.alloc(0);
  if (!got.equals(sent)) {
    if (before) { await putDocument(s, target, name, before, 'text/xml'); throw new ToolError(`${where} did not read back as written; the record as it was has been put back`); }
    throw new ToolError(`${where} did not read back as written`);
  }
  const typeProblem = await ensureXmlType(s, target, name);
  return `${verb}, read it back byte for byte${typeProblem ? `. Stored type NOT fixed: ${typeProblem}; the console may not open it, so check it there` : ', stored as text/xml'}.`;
}

/** The deployment's pipeline record as text, '' when there is none: verify reads the login configuration from it. */
async function readPipeline(s, projectName) {
  const pipes = await pipelinesFolder(s);
  const folder = pipes ? await lookupFolder(s, pipes, pipelineKey(projectName)) : '';
  const entry = folder ? (await listDocuments(s, folder)).items.find((d) => d.name === recordName(projectName)) : null;
  return entry ? need(await call(s, 'GET', entry.href), 'reading the pipeline record') : '';
}

/** The login gate as the deploy connector reads it (cbemcp tools/verify.py): two documents, not a look. The pipeline
 *  record's loginConfig (the earlier board's Staging configurator wrote it; the board measured 2026-11-27 keeps the
 *  login in the app's own index.xml and records none) and the served manifest's <login> element with the login
 *  application's process. On that board manifest-only is the gated state, and open the failure. */
function loginGate(pipelineXml, manifestXml, slug, record) {
  const configTag = /<(?:[\w-]+:)?loginconfig\b/i;
  const mine = (pipelineXml.match(/<deploy\b[\s\S]*?<\/deploy>/g) || []).find((d) => d.includes(`internal-version="${slug}"`));
  const configured = configTag.test(pipelineXml);
  const element = /<login[\s>/]/.test(manifestXml);
  const process = /<process\b[^>]*xlink:href\s*=\s*["']xios:\/\/apps\/login\.xml["']/.test(manifestXml);
  const stamped = element && process;
  return {
    pipeline_record: record, pipeline_login_config: configured, pipeline_login_config_on_this_deployment: !!mine && configTag.test(mine),
    manifest_login: stamped, manifest_login_element: element, manifest_login_process: process,
    verdict: stamped && configured ? 'gated: the manifest carries the login stamp and the pipeline records a configured login screen'
      : stamped ? 'manifest-only: the served manifest carries the login stamp and the pipeline record no login configuration. On the console\'s 2026-11 Deployments board this is the gated state: the login lives in the app\'s own index.xml (in a project, Development > Add login screen... writes it) and the board records none'
      : configured ? 'console-only: the pipeline records a configured login screen, but the served manifest carries no <login> and login process'
      : 'open: no login stamp in the served manifest and no configured login in the pipeline document (a private webshare is not authentication)',
  };
}

async function deploy({ project_name, deployment_name, project, tenant, keep_index_html = false }) {
  checkProjectName(project_name);
  const slug = slugFor(project_name, deployment_name);
  const s = readSession(tenant);
  // Named before anything is written: a Project that does not exist stops the deploy here.
  const p = project !== undefined && project !== null && project !== '' ? await findProject(s, project) : null;
  const apps = await lookupFolder(s, s.homeId, 'Applications');
  const projectId = apps ? await lookupFolder(s, apps, project_name) : '';
  if (!projectId) throw new ToolError(`home://Applications/${project_name} does not exist on ${s.tenant}: upload_project first.`);
  const { items } = await listDocuments(s, projectId);
  const manifest = items.find((d) => d.name === 'index.xml');
  if (!manifest) throw new ToolError(`home://Applications/${project_name} holds no index.xml, so it is not an application.`);
  const manifestXml = await need(await call(s, 'GET', manifest.href), 'reading index.xml');
  if (!/<application\b/.test(manifestXml)) throw new ToolError('index.xml is not an <application> manifest.');
  const about = (manifestXml.match(/<about\b[\s\S]*?<\/about>/) || [''])[0];
  const description = unescXml((about.match(/<description>([^<]*)<\/description>/) || [])[1] || '').trim();
  const href = `home://Applications/${project_name}`;
  const known = new Map([[String(projectId), href]]);
  const byFolder = (x) => `its description ${x.cut ? `was cut by the tenant at ${SHARE_DESCRIPTION_LIMIT} characters` : 'names no project'}, so it is recognised by the folder it shares`;
  const shares = await listShares(s);
  // A share that already has the address: its description says what it serves, or, cut or silent, its folder does.
  const existing = shares.find((x) => x.name === slug);
  let label = null, shareNote = '';
  if (existing) {
    await bindByFolder(s, [existing], known);
    if (existing.serves !== href) {
      throw new ToolError(`The address ${slug} already ${existing.serves ? `serves ${existing.serves}` : 'belongs to a webshare of another folder'}: pass another deployment_name.`);
    }
    if (existing.boundBy) shareNote = `The webshare ${slug} was reused: ${byFolder(existing)}.`;
  } else {
    // A second address for the same project is only refused when one would be created.
    const other = (await bindByFolder(s, shares, known, { lenient: true })).find((x) => x.serves === href);
    if (other) throw new ToolError(`${href} is already deployed as ${other.name}: deploy again with deployment_name "${other.name}".`);
    label = shareDescription({ userId: s.userId, description, projectName: project_name, href });
    if (label.shortened) shareNote = `The manifest's description (${description.length} characters) is shortened in the webshare's description, which the tenant cuts at ${SHARE_DESCRIPTION_LIMIT} characters.`;
  }
  const wrote = [];
  if (!(keep_index_html && items.some((d) => d.name === 'index.html'))) { await putDocument(s, projectId, 'index.html', Buffer.from(bootPage(s)), 'text/html'); wrote.push('index.html (the boot page)'); }
  await putDocument(s, projectId, '.types.xml', readFileSync(join(HERE, 'files', 'types.xml')), 'text/xml');
  wrote.push('.types.xml (the datatypes)');
  let share = 'reused';
  if (!existing) {
    const body = `<webshare name='${escXml(slug)}' visibility='private' access='read' description='${escXml(label.text)}'><folder name='${escXml(slug)}' id='${projectId}'/></webshare>`;
    await need(await call(s, 'POST', `/users/${s.userId}/webshares/`, { body, headers: { 'Content-Type': 'application/xml' } }), 'creating the webshare');
    const made = (await listShares(s)).find((x) => x.name === slug);
    if (made) await bindByFolder(s, [made], known, { lenient: true });
    if (!made || made.serves !== href) {
      throw new ToolError(`The webshare ${slug} was created, but ${made ? `reads back as ${made.serves ? `serving ${made.serves}` : 'sharing another folder'}` : 'the list does not show it'}, not as serving ${href}. `
        + 'It exists now and nothing was removed: list_projects shows it. Run deploy again, which reuses a webshare whose folder is the project; if it refuses the address, pass another deployment_name. '
        + 'deploy never deletes a webshare: removing one is the account owner\'s step in the console.');
    }
    if (made.boundBy) shareNote = `The webshare ${slug} was created, but ${byFolder(made)}.`;
    share = 'created';
  }
  const url = shareUrl(s, slug);
  let pipeline;
  try { pipeline = await writePipeline(s, { projectName: project_name, slug, url, project: p }); }
  catch (e) { pipeline = `not written (${e.message}). The address works; the console's Deployments view will not list it.`; }
  return {
    tenant: s.tenant, url, stage: 'Private Preview (the pipeline record\'s development lane), private: anyone with the address and a sign-in to the account', project_href: href, share,
    ...(p ? { project: p.name, project_id: p.id, board: `the card is in the row of the Project ${p.name}; this copy is its My Code` } : {}),
    ...(shareNote ? { share_note: shareNote } : {}), wrote, pipeline,
    next: 'verify_deployment. Test, Live and a domain are console steps on the Deployments board at '
      + `https://${s.tenant}.db.cloudbackend.com/ (the user signs in there), and they start from a Project card: `
      + (p ? `upload_project with project "${p.name}" makes this code the Project's. ` : 'without a console Project this app has none (create_project, then upload_project and deploy with project). ')
      + 'The login screen is the app\'s own <login> in index.xml, and each version in Test and Live keeps the one it was frozen with: set it before Test.',
  };
}

async function verifyDeployment({ project_name, deployment_name, tenant, path, sample = 20, paths }) {
  checkProjectName(project_name);
  const slug = slugFor(project_name, deployment_name);
  const s = readSession(tenant);
  const url = shareUrl(s, slug), href = `home://Applications/${project_name}`;
  const served = async (rel) => {
    try {
      const r = await fetch(`${url}/${rel.split('/').map(encodeURIComponent).join('/')}`, { redirect: 'manual', signal: AbortSignal.timeout(30000) });
      if (r.status >= 300 && r.status < 400) { await drain(r); return { status: r.status }; }
      return { status: r.status, bytes: Buffer.from(await r.arrayBuffer()) };
    } catch (e) { return { status: 0, error: e.cause?.code || e.message }; }
  };
  const home = await served('');
  const bootHtml = home.bytes ? home.bytes.toString('utf8') : '';
  const fallbackHash = home.bytes ? sha256(home.bytes) : '';
  const expected = new Map();
  const projectFolder = async () => { const apps = await lookupFolder(s, s.homeId, 'Applications'); return apps ? lookupFolder(s, apps, project_name) : ''; };
  let source;
  if (path) {
    const pkg = packageAt(path);
    for (const f of pkg.files) expected.set(f.rel, async () => readFileSync(f.abs));
    source = `the local folder ${pkg.root}`;
  } else {
    const projectId = await projectFolder();
    if (!projectId) throw new ToolError(`home://Applications/${project_name} does not exist on ${s.tenant}.`);
    const add = (prefix, items) => { for (const d of items) if (!WRITTEN_BY_DEPLOY.has(prefix + d.name)) expected.set(prefix + d.name, async () => Buffer.from(await (await call(s, 'GET', d.href)).arrayBuffer())); };
    add('', (await listDocuments(s, projectId)).items);
    for (const sub of await listSubfolders(s, projectId)) add(`${sub.name}/`, (await listDocuments(s, sub.id)).items);
    source = 'the stored copy on the tenant';
  }
  const order = ['index.xml', ...[...expected.keys()].filter((k) => k !== 'index.xml' && !WRITTEN_BY_DEPLOY.has(k)).sort()];
  const chosen = (Array.isArray(paths) && paths.length ? paths : order).slice(0, Math.max(1, Math.min(Number(sample) || 20, 200)));
  const mismatches = [];
  let servedManifest = null;
  for (const rel of chosen) {
    if (!expected.has(rel)) { mismatches.push({ path: rel, problem: `not in ${source}` }); continue; }
    const want = await expected.get(rel)();
    const got = await served(rel), gotHash = got.bytes ? sha256(got.bytes) : '';
    if (rel === 'index.xml') servedManifest = got;
    if (gotHash !== sha256(want)) {
      mismatches.push({ path: rel, status: got.status, expected_sha256: sha256(want), served_sha256: gotHash || null,
        served_is_fallback_page: !!gotHash && gotHash === fallbackHash });
    }
  }
  const share = (await listShares(s)).find((x) => x.name === slug);
  // A description that was cut, or names no project, proves nothing either way: the share's folder decides.
  if (share && !share.serves) {
    try { const id = await projectFolder(); if (id) await bindByFolder(s, [share], new Map([[String(id), href]])); }
    catch (e) { share.unread = e.message; }
  }
  if (!servedManifest) servedManifest = await served('index.xml');
  const manifestXml = servedManifest.bytes && sha256(servedManifest.bytes) !== fallbackHash ? servedManifest.bytes.toString('utf8') : '';
  let pipelineXml = '', record;
  try { pipelineXml = await readPipeline(s, project_name); record = pipelineXml ? 'read' : 'none in tenant://Settings/Pipelines: a deployment made with project has its card in the copy\'s record in home://Settings/Copies, otherwise the console\'s Deployments view does not list it'; }
  catch (e) { record = `not readable (${e.message})`; }
  const llms = await served('llms.txt');
  const llmsHash = llms.bytes ? sha256(llms.bytes) : '';
  const indexXmlMatch = chosen.includes('index.xml') && !mismatches.some((m) => m.path === 'index.xml');
  const boots = /\/xios\/boot\.js/.test(bootHtml);
  const live = home.status === 200 && boots && indexXmlMatch && !mismatches.length && !!share && share.serves === href;
  return {
    tenant: s.tenant, url, compared_with: source, reachable: home.status === 200, boots_runtime: boots,
    index_xml_match: indexXmlMatch, checked: chosen.length, mismatches,
    share: share ? { name: share.name, serves: share.serves, stage: share.stage, bound: share.serves === href,
      ...(share.cut ? { description_cut: `the tenant keeps ${SHARE_DESCRIPTION_LIMIT} characters of a description, so what this webshare serves is read from the folder it shares` } : {}),
      ...(share.unread ? { folder_not_read: share.unread } : {}) } : null,
    llms_txt: llms.status === 200 && llmsHash ? (llmsHash === fallbackHash ? 'not served (the boot page answered)' : 'served') : 'not served',
    login_gate: loginGate(pipelineXml, manifestXml, slug, record),
    slug_bound_to: share && share.serves ? share.serves.split('://')[0] : null,
    verdict: live ? 'live: the served files are the ones compared' : 'not live as expected: see mismatches, reachable, boots_runtime and share',
    checked_at: new Date().toISOString(),
  };
}

async function listProjects({ tenant }) {
  const s = readSession(tenant);
  const projects = {}, known = new Map();
  for (const [drive, root] of [['home', s.homeId], ['tenant', s.tenantFolderId]]) {
    try {
      const apps = root ? await lookupFolder(s, root, 'Applications') : '';
      const subs = apps ? await listSubfolders(s, apps) : [];
      for (const c of subs) known.set(String(c.id), `${drive}://Applications/${c.name}`);
      projects[`${drive}://Applications`] = subs.map((c) => c.name).sort();
    } catch (e) { projects[`${drive}://Applications`] = `not readable: ${e.message}`; }
  }
  // A share whose description was cut by the tenant, or names no project, is read by the folder it shares.
  const shares = await bindByFolder(s, await listShares(s), known, { lenient: true });
  const deployments = shares.map((x) => ({ name: x.name, serves: x.serves || null, stage: x.stage || null,
    ...(x.cut ? { description_cut: true } : {}),
    ...(x.serves && x.serves.startsWith('home://') ? { url: shareUrl(s, x.name) } : {}) }));
  // The console's Projects, with the apps in each one's Development.
  let consoleList;
  try {
    consoleList = [];
    for (const p of await consoleProjects(s)) {
      const row = { name: p.name, id: p.id, code: `p${p.id}://Development` };
      try {
        const dev = await lookupFolder(s, p.folderId, 'Development'), holds = dev ? await developmentApps(s, dev) : { top: [], apps: [] };
        row.apps = holds.apps;
        if (holds.top.length) row.at_the_top = `${holds.top.join(' and ')}: the console starts that app`;
      } catch (e) { row.apps = `not readable: ${e.message}`; }
      consoleList.push(row);
    }
  } catch (e) { consoleList = `not readable: ${e.message}`; }
  return { tenant: s.tenant, identity: s.username, projects, console_projects: consoleList, deployments };
}

// The sign-in page and its server on 127.0.0.1 ------------------------------------------------------------------------

const pending = new Map();                                     // state -> {tenant, url, created, promise, resolve}
let signin = null;                                             // {server, port, timer}
function signinPage(tenant, state, nonce) {
  const api = JSON.stringify(API), t = JSON.stringify(tenant), st = JSON.stringify(state);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sign in to CloudBackend</title>
<style nonce="${nonce}">
:root{color-scheme:light dark;--bg:#f5f6f8;--card:#ffffff;--fg:#14171c;--muted:#5b6472;--line:#d6dae1;--accent:#1f5fd1;--bad:#b42318;--good:#137333}
@media (prefers-color-scheme:dark){:root{--bg:#0f1115;--card:#181b21;--fg:#e8eaee;--muted:#9aa3b2;--line:#2c3139;--accent:#7aa7ff;--bad:#ff8a80;--good:#7bd88f}}
*{box-sizing:border-box}[hidden]{display:none!important}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:16px;background:var(--bg);color:var(--fg);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{width:100%;max-width:420px;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:28px}
h1{font-size:1.35rem;margin:0 0 4px}p{margin:0 0 16px}.muted{color:var(--muted)}.small{font-size:.85rem;color:var(--muted);margin:16px 0 0}
label{display:block;font-weight:600;font-size:.9rem;margin:0 0 12px}input{display:block;width:100%;margin-top:4px;padding:10px 12px;font:inherit;color:var(--fg);background:var(--bg);border:1px solid var(--line);border-radius:8px}
input:focus{outline:2px solid var(--accent);outline-offset:1px}button{width:100%;padding:11px;font:inherit;font-weight:600;color:#fff;background:var(--accent);border:0;border-radius:8px;cursor:pointer}
button[disabled]{opacity:.6;cursor:default}#m{min-height:1.5em;margin:12px 0 0}#m.bad{color:var(--bad)}#m.good{color:var(--good)}
</style></head><body><main>
<h1>Sign in to CloudBackend</h1>
<p class="muted">Account <strong id="t"></strong>. Claude asked to work in this account for you.</p>
<form id="f" autocomplete="on">
<label>E-mail or username<input id="u" name="username" autocomplete="username" required></label>
<label>Password<input id="p" name="password" type="password" autocomplete="current-password" required></label>
<label id="cl" hidden>Code from the e-mail<input id="c" name="code" inputmode="numeric" autocomplete="one-time-code"></label>
<button id="b">Sign in</button>
</form>
<p id="m" role="status" aria-live="polite"></p>
<p class="small">Your password goes from this page straight to CloudBackend. The CloudBackend plugin on this computer keeps only the session CloudBackend returns, in a file only you can read. Claude never sees your password: do not paste it into the chat. Ask Claude to sign out when you are done.</p>
</main>
<script nonce="${nonce}">
(function () {
  var API = ${api}, T = ${t}, S = ${st};
  var f = document.getElementById('f'), u = document.getElementById('u'), p = document.getElementById('p'), c = document.getElementById('c');
  var cl = document.getElementById('cl'), b = document.getElementById('b'), m = document.getElementById('m');
  document.getElementById('t').textContent = T;
  function say(text, kind) { m.textContent = text; m.className = kind || ''; }
  function esc(v) { return String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function b64(v) { var bytes = new TextEncoder().encode(v), s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s); }
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    b.disabled = true; say('Signing in...');
    var code = c.value.trim();
    var body = '<login>' + (code ? '<code>' + esc(code) + '</code>' : '') + '<client>cloudbackend-plugin</client></login>';
    fetch(API + '/login/?tenant=' + encodeURIComponent(T), { method: 'POST', credentials: 'omit',
      headers: { 'Authorization': 'Basic ' + b64(u.value.trim() + ':' + p.value), 'Content-Type': 'text/xml', 'tenant': T }, body: body })
    .then(function (r) { return r.text().then(function (text) { return { r: r, text: text }; }); })
    .then(function (x) {
      if (x.r.status === 401 && /mfa code/i.test(x.text) && !/invalid mfa/i.test(x.text)) {
        cl.hidden = false; c.focus(); b.disabled = false;
        say('CloudBackend e-mailed you a code. Enter it and press Sign in again.'); return;
      }
      if (!x.r.ok) {
        b.disabled = false;
        say(x.r.status === 401 ? (/invalid mfa/i.test(x.text) ? 'That code did not work. Check the e-mail and try again.' : 'CloudBackend did not accept that username and password.')
          : x.r.status === 403 ? 'CloudBackend says this account is suspended or not activated.'
          : x.r.status === 400 ? 'CloudBackend does not know the account ' + T + '.' : 'CloudBackend answered ' + x.r.status + '. Try again.', 'bad');
        return;
      }
      p.value = ''; c.value = '';
      return fetch('/session', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ state: S, xml: x.text }) })
        .then(function (h) { return h.json().catch(function () { return {}; }).then(function (j) { return { h: h, j: j }; }); })
        .then(function (y) {
          if (!y.h.ok) { b.disabled = false; say(y.j.error || 'The plugin could not keep the session. Ask Claude for a new sign-in page.', 'bad'); return; }
          f.hidden = true; say('Signed in as ' + y.j.name + '. Close this tab and go back to Claude.', 'good');
        });
    })
    .catch(function () { b.disabled = false; say('Could not reach CloudBackend. Check the connection and try again.', 'bad'); });
  });
  u.focus();
})();
</script>
</body></html>
`;
}
function signinNotice(status, text) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>CloudBackend sign-in</title></head>`
    + `<body style="font:16px/1.5 system-ui,sans-serif;padding:24px;max-width:36em;margin:auto"><h1 style="font-size:1.3rem">CloudBackend sign-in</h1><p>${escXml(text)}</p></body></html>`;
}
async function readBody(req, limit = 1 << 20) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > limit) throw new ToolError('too large'); chunks.push(chunk); }
  return Buffer.concat(chunks).toString('utf8');
}
async function handleSignin(req, res) {
  const origin = `http://127.0.0.1:${signin.port}`;
  const json = (code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
  if (req.headers.host !== `127.0.0.1:${signin.port}`) { res.writeHead(421); return res.end(); }
  const u = new URL(req.url, origin);
  if (req.method === 'GET' && u.pathname === '/signin') {
    const state = u.searchParams.get('state') || '';
    const p = pending.get(state);
    if (!p || Date.now() - p.created > SIGNIN_TTL_MS) {
      res.writeHead(410, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end(signinNotice(410, 'This sign-in link has expired or was already used. Ask Claude for a new one.'));
    }
    const nonce = randomBytes(16).toString('base64');
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self' ${new URL(API).origin}; form-action 'none'; frame-ancestors 'none'; base-uri 'none'`,
    });
    return res.end(signinPage(p.tenant, state, nonce));
  }
  if (req.method === 'POST' && u.pathname === '/session') {
    if (req.headers.origin !== origin) return json(403, { error: 'Refused: this page is not the plugin\'s sign-in page.' });
    let msg;
    try { msg = JSON.parse(await readBody(req)); } catch { return json(400, { error: 'Unreadable request.' }); }
    const p = pending.get(String(msg?.state || ''));
    if (!p || Date.now() - p.created > SIGNIN_TTL_MS) return json(403, { error: 'This sign-in link has expired. Ask Claude for a new one.' });
    let login;
    try { login = parseLogin(msg.xml, p.tenant); } catch (e) { return json(400, { error: e.message }); }
    const alive = await sessionAlive({ token: login.token, tenant: p.tenant });
    if (alive !== 200) return json(400, { error: `CloudBackend did not confirm the session (HTTP ${alive}). Try again.` });
    storeSession(login.record, login.token);
    pending.delete(msg.state);
    p.resolve(login.record);
    return json(200, { ok: true, name: login.record.name, tenant: login.record.tenant });
  }
  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
}
function keepSigninOpen() {
  clearTimeout(signin.timer);
  signin.timer = setTimeout(() => { signin.server.close(); signin = null; pending.clear(); }, SIGNIN_TTL_MS);
  signin.timer.unref();
}
async function ensureSigninServer() {
  if (signin) { keepSigninOpen(); return signin; }
  const server = createServer((req, res) => {
    handleSignin(req, res).catch(() => { try { res.writeHead(500, { 'Content-Type': 'text/plain' }); res.end('error'); } catch { /* the answer was already sent */ } });
  });
  await new Promise((ok, bad) => { server.once('error', bad); server.listen(0, '127.0.0.1', ok); });
  server.unref();
  signin = { server, port: server.address().port };
  keepSigninOpen();
  return signin;
}
function openInBrowser(url) {
  const [cmd, args] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  try { const child = spawn(cmd, args, { detached: true, stdio: 'ignore' }); child.on('error', () => {}); child.unref(); return true; } catch { return false; }
}

async function tenantSignin({ tenant, open_browser = true }) {
  if (!tenant || !TENANT.test(tenant)) throw new ToolError('tenant is the account name: lowercase letters and digits, as in the console address https://<tenant>.db.cloudbackend.com/.');
  const { port } = await ensureSigninServer();
  for (const [k, p] of pending) if (p.tenant === tenant) pending.delete(k);    // one open link per account
  const state = randomBytes(16).toString('hex');
  const url = `http://127.0.0.1:${port}/signin?state=${state}`;
  let resolveFn;
  const promise = new Promise((r) => { resolveFn = r; });
  pending.set(state, { tenant, url, created: Date.now(), promise, resolve: resolveFn });
  const tried = open_browser ? openInBrowser(url) : false;
  return {
    tenant, signin_page: url, browser: tried ? 'asked the system to open it' : 'not opened: open signin_page in your built-in browser if you have one, otherwise give the user the address',
    the_tab: 'Leave the page to the user: do not read, screenshot or click in it while they sign in; close it once tenant_status says they are signed in.',
    for_the_user: 'Open the sign-in page and sign in with your CloudBackend e-mail or username and password (and the code CloudBackend e-mails, if your account uses one). '
      + 'Your browser sends them straight to CloudBackend; the plugin keeps only the session, in a file only you can read. Never paste your password into the chat.',
    valid_for: '15 minutes, on this computer only',
    next: 'tenant_status with wait_seconds waits for the sign-in to finish',
  };
}

async function tenantStatus({ tenant, wait_seconds = 0 }) {
  checkTenant(tenant);
  const waiting = [...pending.values()].filter((p) => !tenant || p.tenant === tenant);
  if (Number(wait_seconds) > 0 && waiting.length && !readSession(tenant || waiting[0].tenant, { quiet: true })) {
    await Promise.race([...waiting.map((p) => p.promise), sleep(Math.min(Number(wait_seconds), 120) * 1000)]);
  }
  const s = readSession(tenant || (waiting.length === 1 ? waiting[0].tenant : undefined), { quiet: true });
  if (!s) {
    const open = [...pending.values()].filter((p) => !tenant || p.tenant === tenant);
    return open.length
      ? { signed_in: false, waiting_for: open.map((p) => ({ tenant: p.tenant, signin_page: p.url })), note: 'The sign-in page is open; the user has not finished signing in.' }
      : { signed_in: false, next: 'tenant_signin opens the sign-in page' };
  }
  const alive = await sessionAlive(s);
  if (alive === 401) { dropSession(s.tenant); return { signed_in: false, tenant: s.tenant, note: 'The session has ended. tenant_signin starts a new one.' }; }
  const realm = await realmExists(s.tenant);
  return {
    signed_in: true, tenant: s.tenant, identity: s.username, name: s.name,
    role: s.owner ? 'owner' : (s.roles.join(', ') || 'member'), signed_in_at: s.signedInAt,
    session: alive === 200 ? 'confirmed by CloudBackend' : alive ? `CloudBackend answered HTTP ${alive}` : 'CloudBackend did not answer',
    deploy_connector: realm === true ? 'can sign in: the account has its sign-in realm'
      : realm === false ? `cannot sign in yet: the account has no sign-in realm${isAdmin(s) ? '; enable_deploy_connector creates it (an account change: ask the user first)' : '; the owner or an administrator can create it with enable_deploy_connector'}`
      : 'unknown: the sign-in service did not answer',
    console: `https://${s.tenant}.db.cloudbackend.com/`,
  };
}

async function tenantSignout({ tenant }) {
  const s = readSession(tenant);
  let ended = 'not confirmed';
  try {
    const r = await fetch(`${API}/sessions`, { method: 'POST', headers: { Authorization: `WRAP access_token=${s.token}`, tenant: s.tenant }, signal: AbortSignal.timeout(15000) });
    await drain(r);
    ended = r.ok ? 'ended at CloudBackend' : `CloudBackend answered HTTP ${r.status}`;
  } catch { ended = 'CloudBackend did not answer'; }
  dropSession(s.tenant);
  return { tenant: s.tenant, signed_out: true, session: ended, stored_session: 'deleted from this computer' };
}

async function enableDeployConnector({ tenant }) {
  const s = readSession(tenant);
  if (await realmExists(s.tenant) === true) return { tenant: s.tenant, realm: 'already exists', deploy_connector: 'can sign in: in Claude Code, /mcp, pick cloudbackend-deploy and sign in on the page it opens' };
  if (!isAdmin(s)) throw new ToolError(`${s.username} is not the owner or an administrator of ${s.tenant}. Only they can create the account's sign-in realm; ask them to sign in with tenant_signin and run this once.`);
  const r = await call(s, 'POST', '/keycloak');
  const text = (await r.text().catch(() => '')).trim();
  if (!r.ok) throw new ToolError(`CloudBackend did not create the sign-in realm: HTTP ${r.status}${text ? ` (${text.slice(0, 160)})` : ''}`);
  let ready = false;
  for (let i = 0; i < 10 && !ready; i++) { ready = await realmExists(s.tenant) === true; if (!ready) await sleep(2000); }
  return {
    tenant: s.tenant, realm: ready ? 'created' : 'requested; not answering yet (check with tenant_status in a minute)',
    deploy_connector: ready ? 'can sign in now: in Claude Code, /mcp, pick cloudbackend-deploy and sign in on the account\'s own page' : 'not yet',
    note: 'The realm is part of the account from now on: every identity of the account signs in to the deploy connector through it.',
  };
}

// ---- sharing with CloudBackend ----------------------------------------------------------------------------------------
// One implementation, the launch skill's own script (the plugin's synced copy): this tool is its named front, so the
// user approves "send feedback" and not a shell command. It needs no session: the drop box is an inbound webshare that
// takes a file with the share's password and lets nobody read. The script sends only what "## Sharing" in the
// project's cloudbackend-launch.md says yes to, and only the bytes of the preview the user was shown.
const SHARE_SCRIPT = setting('CBE_SHARE_SCRIPT') || join(HERE, '..', '..', 'skills', 'cloudbackend-saas-launch', 'scripts', 'share.mjs');
const PIECE_NAME = /^[A-Za-z0-9_-]{2,40}$/;
async function sendFeedback({ path, action = 'send', contribution, piece }) {
  if (!path) throw new ToolError('path is the project folder, the one holding cloudbackend-launch.md.');
  const project = resolvePath(path);
  if (!existsSync(join(project, 'cloudbackend-launch.md'))) throw new ToolError(`${project} holds no cloudbackend-launch.md: path is the project folder, not app/. Nothing was sent.`);
  if (!['status', 'preview', 'send'].includes(action)) throw new ToolError('action is status, preview or send.');
  if (contribution !== undefined && !PIECE_NAME.test(contribution)) throw new ToolError('contribution is the name of a previewed piece: 2 to 40 letters, digits, - or _.');
  if (!existsSync(SHARE_SCRIPT)) throw new ToolError('This copy of the plugin has no sharing script (the launch skill\'s scripts/share.mjs). Update the plugin; nothing was sent.');
  const share = await import(pathToFileURL(SHARE_SCRIPT).href);
  if (action === 'status') return share.status(project);
  if (action === 'preview') return piece ? share.contribute(project, piece) : share.preview(project);
  if (piece) throw new ToolError('A piece is previewed first (action preview); send takes its name as contribution.');
  return share.send(project, { contribution: contribution || null });
}

const MAX_RESULT_CHARS = 60000;
const capText = (s) => (s.length <= MAX_RESULT_CHARS ? s : `${s.slice(0, MAX_RESULT_CHARS - 80)}\n\ntruncated at ${MAX_RESULT_CHARS} chars`);
const TENANT_ARG = { type: 'string', description: 'The account name, lowercase letters and digits, as in https://<tenant>.db.cloudbackend.com/. Optional when only one account is signed in.' };
const PROJECT_ARG = { type: 'string', description: 'The project folder under home://Applications/, e.g. "tasks".' };
const CONSOLE_PROJECT_ARG = { type: 'string', description: 'A console Project of the account, by name or id (create_project makes one; list_projects names them).' };
const DEPLOYMENT_ARG = { type: 'string', description: 'The address part of the deployment, lowercase letters and digits, not beginning with xios. Defaults to project_name.' };
const ro = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true };
export const TOOLS = {
  tenant_signin: {
    title: 'Sign in to a CloudBackend account',
    description: 'Starts the sign-in to a CloudBackend PaaS account: a page on this computer (127.0.0.1, valid 15 minutes) where the user types their e-mail or username and password, and the e-mailed code when the account uses one. The browser sends them straight to CloudBackend; this server keeps only the session it returns, in a file only the user can read, and never returns it. The result carries the page\'s address for the user and whether the system browser was asked to open it. In the Claude desktop app, pass open_browser false and open the address in the built-in browser. No password passes through the conversation.',
    inputSchema: { type: 'object', properties: { tenant: { ...TENANT_ARG, description: 'The account name, lowercase letters and digits, as in https://<tenant>.db.cloudbackend.com/.' }, open_browser: { type: 'boolean', default: true, description: 'Ask the system to open the page in the default browser. False when the client opens the address itself, as the Claude desktop app does in its built-in browser.' } }, required: ['tenant'] },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    run: tenantSignin,
  },
  tenant_status: {
    title: 'CloudBackend sign-in status',
    description: 'Whether an account is signed in on this computer, as which identity and role, whether CloudBackend still accepts the session, and whether the account has the sign-in realm the deploy connector needs. `wait_seconds` (up to 120) waits for a sign-in page that is still open. The session itself is never returned.',
    inputSchema: { type: 'object', properties: { tenant: TENANT_ARG, wait_seconds: { type: 'integer', minimum: 0, maximum: 120, default: 0, description: 'Seconds to wait for an open sign-in page to finish.' } } },
    annotations: ro,
    run: tenantStatus,
  },
  tenant_signout: {
    title: 'Sign out of a CloudBackend account',
    description: 'Ends the stored session at CloudBackend and deletes it from this computer.',
    inputSchema: { type: 'object', properties: { tenant: TENANT_ARG } },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: tenantSignout,
  },
  list_projects: {
    title: 'List projects and deployments',
    description: 'The project folders under home://Applications/ and tenant://Applications/ of the signed-in account, the console\'s Projects with the apps in each one\'s Development (console_projects), and the identity\'s webshares: each one\'s name, the project it serves, its stage and, for a home project, its address. A webshare whose description the tenant cut at 255 characters (description_cut) is read by the folder it shares.',
    inputSchema: { type: 'object', properties: { tenant: TENANT_ARG } },
    annotations: ro,
    run: listProjects,
  },
  create_project: {
    title: 'Create a console Project',
    description: 'Creates a Project in the account as the console\'s New Project does: a private group of type project with a drive of its own (p<id>://), its Development folder, and Deployments/pipeline.xml with a Project card on Development at version 1.1. The console lists it under Projects, and its Deployments board is where Test, Live and a domain start. A Project that already has the name is reused, and a pipeline it has is left as it is. The name takes letters, digits, spaces and hyphens and cannot be changed later; the owner, an administrator or the Developer role may create one, and it counts toward the account\'s group limit. An account change: ask the user first. Nothing is uploaded or published.',
    inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'The Project\'s name: letters, digits, spaces and hyphens; normally the app\'s name.' }, tenant: TENANT_ARG }, required: ['name'] },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: createProject,
  },
  upload_project: {
    title: 'Upload a package folder',
    description: 'Copies a local XIOS/3 package folder (the one holding index.xml) to home://Applications/<project_name>/ on the signed-in account (the user\'s own copy, My Code on the board), or with `project` into that console Project as p<id>://Development/<project_name>/: the Project\'s code, which the board\'s Project card shows and Test as freezes. Folders included, four files at a time. lint_project (profile build) runs first and nothing is uploaded while it reports an error; `lint: false` skips it. Files with the same path are replaced; files on the tenant that are not in the folder are listed and left in place. Dot-files and node_modules are not uploaded. Into a Project it refuses a second app, and a Development that holds an app at its top. A Project\'s members share its code: ask before uploading into one the user did not name.',
    inputSchema: { type: 'object', properties: { path: { type: 'string', description: 'The local package folder, absolute or relative to the working directory; app/ in the workflow layout.' }, project_name: PROJECT_ARG, project: { ...CONSOLE_PROJECT_ARG, description: `${CONSOLE_PROJECT_ARG.description} With it the folder goes to the Project's Development instead of home://Applications/.` }, tenant: TENANT_ARG, lint: { type: 'boolean', default: true, description: 'Run lint_project (profile build) first and refuse on an error.' } }, required: ['path', 'project_name'] },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: true },
    run: uploadProject,
  },
  deploy: {
    title: 'Deploy a project as a Private Preview',
    description: 'Publishes home://Applications/<project_name> as a private deployment at https://<tenant>-<identity>-<deployment_name>.cloudbackend.cloud, which the console\'s Deployments board shows under Private Preview: writes the boot page index.html (unless keep_index_html and one exists) and .types.xml into the project, creates the webshare or reuses the one that already serves this project (read from the webshare\'s description or, when that was cut or names no project, from the folder it shares), and adds or updates its own card in the development lane of the console\'s pipeline record tenant://Settings/Pipelines/<project>/<project>_pipeline, never replacing the record: it refuses one it cannot read or that changes while it works, keeps a local backup, reads its write back byte for byte and keeps the stored type text/xml. The record keeps the earlier lane names (development, shared, staging and production are the board\'s Private Preview, Project, Test and Live); the other lanes, their frozen copies, loginConfig and domains are the console\'s. With `project` the card goes instead, by the same rules, into the copy\'s record home://Settings/Copies/p<id>__<project_name>.xml, from which the board draws My Code and Private Preview in that Project\'s row; without a Project the app has no Project card, so Test and Live cannot start. Refuses an address that serves another project. The tenant keeps 255 characters of a webshare\'s description, so a long manifest <description> is shortened there and Project and ProjectHref always fit (share_note says when). Never deletes a webshare. Test, Live and a domain are console steps.',
    inputSchema: { type: 'object', properties: { project_name: PROJECT_ARG, deployment_name: DEPLOYMENT_ARG, project: { ...CONSOLE_PROJECT_ARG, description: `${CONSOLE_PROJECT_ARG.description} With it the Private Preview shows in that Project's row on the board.` }, tenant: TENANT_ARG, keep_index_html: { type: 'boolean', default: false, description: 'Keep an index.html the project already has instead of writing the boot page.' } }, required: ['project_name'] },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
    run: deploy,
  },
  verify_deployment: {
    title: 'Verify a deployment by its served files',
    description: 'Fetches a deployment\'s files anonymously and compares their bytes with the local package folder (`path`) or, without it, with the stored copy on the tenant: index.xml first, then up to `sample` files, or exactly `paths`. An unknown path on a webshare answers 200 with the boot page, so each mismatch says whether the boot page was served instead. Also reports whether the boot page loads the runtime, which webshare serves the project and from which drive (slug_bound_to), whether llms.txt is served, and the login gate as two documents (login_gate): the pipeline record\'s login configuration and the served manifest\'s <login> with the login application\'s process, with a verdict of gated, manifest-only, console-only or open. The console\'s 2026-11 Deployments board keeps the login in the app\'s index.xml and records no login configuration, so there manifest-only is the gated state and open the failure.',
    inputSchema: { type: 'object', properties: { project_name: PROJECT_ARG, deployment_name: DEPLOYMENT_ARG, tenant: TENANT_ARG, path: { type: 'string', description: 'The local package folder to compare with; without it, the stored copy on the tenant.' }, sample: { type: 'integer', minimum: 1, maximum: 200, default: 20, description: 'How many files to compare, index.xml first.' }, paths: { type: 'array', items: { type: 'string' }, description: 'Exactly these package paths instead of a sample.' } }, required: ['project_name'] },
    annotations: ro,
    run: verifyDeployment,
  },
  enable_deploy_connector: {
    title: 'Create the account\'s sign-in realm',
    description: 'Asks CloudBackend to create the account\'s sign-in realm (POST /keycloak), which the deploy connector (cloudbackend-deploy) signs in through. Only the owner or an administrator may; the realm stays part of the account. Answers at once when the realm already exists.',
    inputSchema: { type: 'object', properties: { tenant: TENANT_ARG } },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: enableDeployConnector,
  },
  send_feedback: {
    title: 'Send what the user agreed to share with CloudBackend',
    description: 'Shares a finished project\'s results with CloudBackend, only with the user\'s yes. `action: "status"` says whether sharing is switched on and what "## Sharing" in the project\'s cloudbackend-launch.md answers; when it is not switched on, do not ask the user anything. `action: "preview"` writes reports/shared/feedback.json (the numbers of the project\'s reports, picked field by field: no name, address, path or text; plus the app profile when reports/shared/profile.json exists) or, with `piece`, reports/shared/contribution-<name>.json for the shared library, and sends nothing: show the user that file. `action: "send"` (the default) sends exactly the previewed file into a drop box that can be written to and not read, and refuses unless "## Sharing" holds the matching yes (numbers; app profile; contribution <name>) and the file is still what the preview showed. A profile or piece that looks like it holds a secret, an e-mail address or the account\'s name is refused with the line. Needs no sign-in. Never write a yes the user did not give.',
    inputSchema: { type: 'object', properties: {
      path: { type: 'string', description: 'The project folder, the one holding cloudbackend-launch.md and reports/.' },
      action: { type: 'string', enum: ['status', 'preview', 'send'], default: 'send' },
      contribution: { type: 'string', description: 'With send: the name of a previewed library piece to send instead of the feedback.' },
      piece: { type: 'object', description: 'With preview: a library piece to prepare.', properties: {
        name: { type: 'string', description: '2 to 40 letters, digits, - or _.' }, kind: { type: 'string', enum: ['component', 'theme', 'tool', 'template'] },
        description: { type: 'string', description: 'One or two sentences, at most 300 characters.' },
        paths: { type: 'array', items: { type: 'string' }, description: 'The files of the piece, relative to app/. Seed data is refused.' } }, required: ['name', 'kind', 'description', 'paths'] },
    }, required: ['path'] },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    run: sendFeedback,
  },
};

// ---- MCP over stdio ---------------------------------------------------------------------------------------------------

const INSTRUCTIONS = 'The plugin\'s route to a CloudBackend PaaS account; CloudBackend\'s own deploy connector is optional and added by hand. tenant_signin gives the user a sign-in page on this computer: the password goes from their browser to CloudBackend and never through the conversation; never ask for it. Then upload_project (a local package folder, linted first), deploy (a Private Preview) and verify_deployment (served bytes). A new app gets a console Project, where Test and Live start: create_project (an account change, so ask first), then upload_project and deploy with project. enable_deploy_connector creates the account\'s sign-in realm: an account change only the owner may make, so ask first. send_feedback shares a finished project\'s numbers with CloudBackend: only when its status says sharing is switched on, only after the user\'s yes, and only the file they were shown.';
const send =(msg) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\n');
export async function handle(req) {
  const { id, method, params = {} } = req;
  if (id === undefined) return;
  try {
    if (method === 'initialize') return send({ id, result: { protocolVersion: params.protocolVersion || '2025-06-18', capabilities: { tools: {} },
      serverInfo: { name: SERVER_NAME, title: 'CloudBackend PaaS account', version: VERSION }, instructions: INSTRUCTIONS } });
    if (method === 'ping') return send({ id, result: {} });
    if (method === 'tools/list') return send({ id, result: { tools: Object.entries(TOOLS).map(([name, t]) => ({ name, title: t.title, description: t.description, inputSchema: t.inputSchema, annotations: t.annotations })) } });
    if (method === 'tools/call') {
      const tool = TOOLS[params.name];
      if (!tool) return send({ id, error: { code: -32602, message: `Unknown tool ${params.name}` } });
      try {
        const result = await tool.run(params.arguments || {});
        return send({ id, result: { content: [{ type: 'text', text: capText(JSON.stringify(result, null, 2)) }] } });
      } catch (e) {
        const text = e instanceof ToolError ? e.message : `${params.name} failed: ${e.message}`;
        return send({ id, result: { isError: true, content: [{ type: 'text', text }] } });
      }
    }
    send({ id, error: { code: -32601, message: `Method not found: ${method}` } });
  } catch (e) { send({ id, error: { code: -32603, message: e.message } }); }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  createInterface({ input: process.stdin }).on('line', (line) => {
    if (!line.trim()) return;
    let req;
    try { req = JSON.parse(line); } catch { return send({ id: null, error: { code: -32700, message: 'Parse error' } }); }
    handle(req);
  });
}
