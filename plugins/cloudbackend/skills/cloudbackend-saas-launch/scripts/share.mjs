#!/usr/bin/env node
// share.mjs <status|preview|send|contribute> [--project <dir>] ...
// What a project may send to CloudBackend, and only what its user agreed to:
//   status                       is sharing switched on, and what did the user answer
//   preview                      writes reports/shared/feedback.json: the numbers of the reports, and the app profile
//                                when reports/shared/profile.json exists. Sends nothing. Show the file to the user.
//   send                         sends exactly the previewed file, when "## Sharing" in cloudbackend-launch.md says yes
//   contribute <path>... --name <n> --kind component|theme|tool|template --description "<text>"
//                                writes reports/shared/contribution-<n>.json from files under app/. Sends nothing.
//   send --contribution <n>      sends that piece, when "## Sharing" has "contribution <n>: yes"
// The numbers are picked field by field: no path, name, address or text of the project is among them. A file that
// looks like it holds a secret, an e-mail address or the account's name is refused. Nothing here reads a session,
// and a failed send never fails the build. The destination is a drop box that can be written to and not read.
import {createHash, randomUUID} from 'node:crypto';
import {existsSync, mkdirSync, readFileSync, appendFileSync, statSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_URL = 'https://robinsbackend-robinsbackend-portal.cloudbackend.cloud/feedback/config.json';   // filled in when the skill is built
const today = () => new Date().toISOString().slice(0, 10);
const readJson = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
const readText = f => { try { return readFileSync(f, 'utf8'); } catch { return null; } };
const sha = s => createHash('sha256').update(s).digest('hex');
const int = v => (Number.isFinite(v) ? Math.round(v) : null);
const dec = v => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : null);
const bool = v => (typeof v === 'boolean' ? v : null);
const oneOf = (v, list) => (list.includes(v) ? v : null);
const like = (v, re) => (typeof v === 'string' && re.test(v) ? v : null);
const pick = (o, keys, f = int) => Object.fromEntries(keys.map(k => [k, f(o ? o[k] : undefined)]));

// ---- the user's answers: "## Sharing" in the context file ----------------------------------------------------
export function consent(project) {
  const text = readText(path.join(project, 'cloudbackend-launch.md')) || '';
  const section = (/^## Sharing[^\n]*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m.exec(text) || [, ''])[1];
  const out = {numbers: null, profile: null, contributions: {}};
  for (const line of section.split('\n')) {
    const m = /^[\s\-*]*(numbers|app profile|contribution\s+([A-Za-z0-9_-]+))\s*:\s*(yes|no)\b/i.exec(line);
    if (!m) continue;
    const yes = m[3].toLowerCase() === 'yes';
    if (m[2]) out.contributions[m[2]] = yes;
    else out[m[1].toLowerCase() === 'numbers' ? 'numbers' : 'profile'] = yes;
  }
  return out;
}

// ---- what must never leave -----------------------------------------------------------------------------------
const SECRETS = [
  ['a private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['a key-shaped string', /\b(?:sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{30,}|xox[baprs]-[A-Za-z0-9-]{10,})/],
  ['a password, token or key value', /\b(?:password|passwd|secret|token|api[_-]?key|access[_-]?token)\b\s*["']?\s*[=:]\s*["']?[^\s"'<>]{8,}/i],
  ['an Authorization header', /\bAuthorization\s*:\s*\S+/i],
  ['a long hex or base64 string', /\b(?:[A-Fa-f0-9]{40,}|[A-Za-z0-9+/]{48,}={0,2})(?![A-Za-z0-9+/])/],
  ['an e-mail address', /[\w.+-]+@[\w-]+\.[\w.-]{2,}/],
  ['an address with a password in it', /:\/\/[^/\s:@]+:[^/\s@]+@/],
];
export function accountNames(project) {
  const text = readText(path.join(project, 'cloudbackend-launch.md')) || '';
  return [/\btenant:\s*([a-z0-9]{4,})/i, /\bdeployment name:\s*([a-z0-9]{4,})/i].map(re => (re.exec(text) || [])[1]).filter(Boolean);
}
/** Findings as {kind, line}; the matched text is never returned. */
export function findSecrets(text, names = []) {
  const found = [];
  String(text).split('\n').forEach((line, i) => {
    for (const [kind, re] of SECRETS) if (re.test(line)) found.push({kind, line: i + 1});
    for (const n of names) if (new RegExp(`(^|[^a-z0-9])${n}([^a-z0-9]|$)`, 'i').test(line)) found.push({kind: "the account's or the deployment's name", line: i + 1});
  });
  return found;
}

// ---- tier 1: the numbers, picked field by field ---------------------------------------------------------------
function projectId(project) {
  const f = path.join(project, 'reports/shared/project-id');
  if (!existsSync(f)) { mkdirSync(path.dirname(f), {recursive: true}); writeFileSync(f, randomUUID() + '\n'); }
  return readFileSync(f, 'utf8').trim();
}
function skillVersion() {
  const m = /^cloudbackend-saas-launch (\d[\d.]*\d),/m.exec(readText(path.join(HERE, '..', 'SKILL.md')) || '');
  return m ? m[1] : null;
}
export function numbers(project) {
  const r = n => readJson(path.join(project, 'reports', `${n}.json`));
  const b = r('benchmark') || {}, v = r('validation') || {}, p = r('performance') || {}, l = r('lighthouse') || {};
  const client = (readJson(path.join(project, 'evidence/client.json')) || {}).client;
  const cat = c => (c ? {...pick(c, ['files', 'lines', 'bytes']),
    by_type: Object.fromEntries(Object.entries(c.by_type || {}).filter(([e]) => /^[a-z0-9]{1,8}$/.test(e)).map(([e, t]) => [e, pick(t, ['files', 'lines', 'bytes'])]))} : null);
  const tok = t => (t ? pick(t, ['input', 'cache_write', 'cache_read', 'output', 'messages']) : null);
  const named = (o, re, f) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => re.test(k)).map(([k, x]) => [k, f(x)]));
  return {
    code: b.code ? Object.fromEntries(['written', 'kit', 'seed', 'documents', 'other'].map(k => [k, cat(b.code[k])])) : null,
    structure: b.structure ? pick(b.structure, ['views', 'processes', 'steps', 'operations', 'triggers', 'components', 'custom_components']) : null,
    active_minutes: int(b.active_minutes),
    phase_minutes: Object.fromEntries((b.phases || []).filter(x => /^W\d$/.test(x.phase)).map(x => [x.phase, int(x.minutes)])),
    tokens: b.tokens ? {sessions: int(b.tokens.sessions), total: tok(b.tokens.total), subagents: tok(b.tokens.subagents),
      by_phase: named(b.tokens.by_phase, /^W\d$/, tok), by_model: named(b.tokens.by_model, /^[a-z0-9.-]{1,40}$/, tok)} : null,
    reuse: b.reuse ? {share_reused: dec(b.reuse.share_reused), library_pieces: int(b.reuse.library_pieces)} : null,
    performance: Array.isArray(p.runs) ? p.runs.map(x => ({profile: oneOf(x.profile, ['desktop', 'phone 390 px']), cache: oneOf(x.cache, ['empty cache', 'warm']), samples: int(x.samples),
      median: pick(x.median, ['first_byte_ms', 'dom_content_loaded_ms', 'load_ms', 'first_contentful_paint_ms', 'network_quiet_ms', 'requests', 'transfer_bytes'])})) : null,
    lighthouse: l.scores ? {scores: pick(l.scores, ['performance', 'accessibility', 'best-practices', 'seo']), speed_index_s: dec(l.speed_index_s),
      largest_contentful_paint_s: dec(l.largest_contentful_paint_s), total_blocking_time_ms: int(l.total_blocking_time_ms), cumulative_layout_shift: dec(l.cumulative_layout_shift),
      version: like(l.lighthouse_version, /^[\d.]{1,12}$/), preset: oneOf(l.preset, ['mobile', 'desktop']), user_run: bool(l.user_run)} : null,
    validation: v.verdict ? {verdict: oneOf(v.verdict, ['pass', 'fail', 'incomplete']),
      lint: v.lint ? {profile: oneOf(v.lint.profile, ['build', 'ship']), grammar_version: like(v.lint.grammar_version, /^[\d.]{1,12}$/), ...pick(v.lint, ['errors', 'warnings', 'info']),
        by_rule: named(v.lint.by_rule, /^G\d\d$/, x => pick(x, ['error', 'warning', 'info']))} : null,
      probes: v.probes ? pick(v.probes, ['total', 'pass', 'fail', 'not_run']) : null,
      deployment: v.deployment ? {...pick(v.deployment, ['reachable', 'boots_runtime', 'index_xml_match'], bool), login_gate: oneOf(v.deployment.login_gate, ['gated', 'manifest-only', 'console-only', 'open'])} : null,
      design_check: v.design_check ? bool(v.design_check.ok) : null} : null,
    client: oneOf(client, ['Claude Code', 'Claude Desktop', 'claude.ai', 'Cowork']) || (client ? 'other' : null),
  };
}

// ---- tier 2: the app profile the user reads before it goes ----------------------------------------------------
export function profile(project) {
  const p = readJson(path.join(project, 'reports/shared/profile.json'));
  if (!p) return null;
  const text = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : null);
  const list = (v, max, n) => (Array.isArray(v) ? v.map(x => text(x, max)).filter(Boolean).slice(0, n) : []);
  return {category: text(p.category, 40), features: list(p.features, 80, 12),
    components: list(p.components, 40, 60).filter(c => /^[A-Za-z_][\w.-]*$/.test(c)), what_was_hard: text(p.what_was_hard, 600)};
}

export function buildFeedback(project, {prepared = today()} = {}) {
  const answers = consent(project), prof = answers.profile === false ? null : profile(project);
  const payload = {schema: 'feedback/v1', prepared, project_id: projectId(project), skill: {name: 'cloudbackend-saas-launch', version: skillVersion()},
    numbers: numbers(project), ...(prof ? {profile: prof} : {})};
  const findings = prof ? findSecrets(JSON.stringify(prof, null, 1), accountNames(project)) : [];
  return {payload, text: JSON.stringify(payload, null, 2) + '\n', findings};
}

// ---- a library piece ------------------------------------------------------------------------------------------
const PIECE_TYPES = new Set(['xml', 'xsl', 'css', 'js', 'mjs', 'svg', 'md', 'json']);
export function buildContribution(project, {name, kind, description, paths, prepared = today()}) {
  const problems = [], files = [], app = path.join(project, 'app'), names = accountNames(project);
  if (!/^[A-Za-z0-9_-]{2,40}$/.test(name || '')) problems.push('name: 2 to 40 letters, digits, - or _');
  if (!['component', 'theme', 'tool', 'template'].includes(kind)) problems.push('kind: component, theme, tool or template');
  if (!description || description.length > 300) problems.push('description: one or two sentences, at most 300 characters');
  for (const rel of paths || []) {
    const abs = path.resolve(app, rel), inside = path.relative(app, abs).split(path.sep).join('/');
    if (inside.startsWith('..') || path.isAbsolute(inside)) { problems.push(`${rel}: not under app/`); continue; }
    if (inside.startsWith('data/')) { problems.push(`${inside}: seed data is never contributed`); continue; }
    if (!existsSync(abs) || !statSync(abs).isFile()) { problems.push(`${inside}: not a file (name each file)`); continue; }
    if (!PIECE_TYPES.has(path.extname(abs).slice(1).toLowerCase())) { problems.push(`${inside}: only text files (${[...PIECE_TYPES].join(', ')})`); continue; }
    const content = readFileSync(abs, 'utf8');
    for (const f of findSecrets(content, names)) problems.push(`${inside} line ${f.line}: ${f.kind}`);
    files.push({path: inside, bytes: Buffer.byteLength(content), content});
  }
  for (const f of findSecrets(description || '', names)) problems.push(`description: ${f.kind}`);
  if (!files.length) problems.push('no files');
  if (files.length > 60 || files.reduce((n, f) => n + f.bytes, 0) > 512 * 1024) problems.push('a piece is at most 60 files and 512 KB');
  const payload = {schema: 'contribution/v1', prepared, project_id: projectId(project), name, kind, description, files};
  return {payload, text: JSON.stringify(payload, null, 2) + '\n', problems};
}

// ---- the drop box ---------------------------------------------------------------------------------------------
/** The published settings, or the reason sharing is off. A webshare answers 200 with its boot page for a path that
 *  does not exist, so anything that is not exactly the expected JSON counts as "not switched on". */
export async function settings({configUrl = process.env.CBE_FEEDBACK_CONFIG || CONFIG_URL, fetchFn = fetch} = {}) {
  const off = reason => ({on: false, reason});
  if (configUrl.includes('{{')) return off('this copy of the skill was not built for publication');
  let c;
  try {
    const r = await fetchFn(configUrl, {signal: AbortSignal.timeout(10000)});
    if (!r.ok) return off(`the settings answered ${r.status}`);
    c = JSON.parse(await r.text());
  } catch { return off('the settings could not be read'); }
  const d = c && c.dropbox;
  if (!c || c.schema !== 'feedback-config/v1' || c.enabled !== true || !d) return off('sharing is not switched on yet');
  const local = Boolean(process.env.CBE_FEEDBACK_CONFIG) && /^http:\/\/127\.0\.0\.1:\d+\//.test(d.api || '');   // tests only
  if (!local && !/^https:\/\/[a-z0-9.-]+\.cloudbackend\.com\/v1$/.test(d.api || '')) return off('the settings name a host that is not CloudBackend');
  if (![d.user_id, d.webshare_id, d.feedback_container].every(x => /^\d+$/.test(String(x || ''))) || !d.password) return off('the settings are incomplete');
  return {on: true, dropbox: d, library: /^\d+$/.test(String(d.library_container || ''))};
}

/** One file into the drop box: an inbound webshare takes it with the share's password and no CloudBackend login. */
export async function drop({dropbox, container, name, text, fetchFn = fetch}) {
  const boundary = `----share${randomUUID().replace(/-/g, '')}`;
  const body = Buffer.concat([Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${name}"\r\nContent-Type: application/json\r\n\r\n`),
    Buffer.from(text), Buffer.from(`\r\n--${boundary}--\r\n`)]);
  const r = await fetchFn(`${dropbox.api.replace(/\/$/, '')}/users/${dropbox.user_id}/webshares/${dropbox.webshare_id}/${container}`, {
    method: 'POST', body, signal: AbortSignal.timeout(60000),
    headers: {'Content-Type': `multipart/form-data; boundary=${boundary}`, 'Content-Length': String(body.length), 'X-File-Name': name,
      Authorization: `Basic ${Buffer.from(`anonymous:${dropbox.password}`).toString('base64')}`},
  });
  try { await r.arrayBuffer(); } catch { /* nothing to read */ }
  return r.status;
}

export async function send(project, {contribution = null, configUrl, fetchFn} = {}) {
  const no = reason => ({sent: false, reason});
  const answers = consent(project), dir = path.join(project, 'reports/shared');
  const file = path.join(dir, contribution ? `contribution-${contribution}.json` : 'feedback.json'), previewed = readText(file);
  if (previewed == null) return no(`no preview: run ${contribution ? 'contribute' : 'preview'} first and show the user the file`);
  const shown = readJson(file) || {};
  if (contribution) {
    if (answers.contributions[contribution] !== true) return no(`"## Sharing" has no "contribution ${contribution}: yes"`);
    if (shown.schema !== 'contribution/v1' || shown.name !== contribution) return no('the previewed file is not this piece');
    const again = buildContribution(project, {name: shown.name, kind: shown.kind, description: shown.description, paths: (shown.files || []).map(f => f.path), prepared: shown.prepared});
    if (again.problems.length) return no(`refused: ${again.problems.join('; ')}`);
    if (again.text !== previewed) return no('the files changed since the preview: run contribute again and show the user the file');
  } else {
    if (answers.numbers !== true) return no('"## Sharing" has no "numbers: yes"');
    const again = buildFeedback(project, {prepared: shown.prepared});
    if (again.findings.length) return no(`refused: the app profile holds ${[...new Set(again.findings.map(f => f.kind))].join(', ')}`);
    if (again.payload.profile && answers.profile !== true) return no('the preview holds an app profile and "## Sharing" has no "app profile: yes"');
    if (again.text !== previewed) return no('the reports changed since the preview: run preview again and show the user the file');
  }
  const s = await settings({configUrl, fetchFn});
  if (!s.on) return no(s.reason);
  if (contribution && !s.library) return no('library contributions are not switched on yet');
  const digest = sha(previewed), name = `${contribution ? `piece-${contribution}` : 'feedback'}-${shown.project_id}-${digest.slice(0, 12)}.json`;
  let status;
  try { status = await drop({dropbox: s.dropbox, container: contribution ? s.dropbox.library_container : s.dropbox.feedback_container, name, text: previewed, fetchFn}); }
  catch (e) { return no(`the drop box could not be reached (${e.cause?.code || e.name})`); }
  appendFileSync(path.join(dir, 'sent.log'), `${new Date().toISOString()} ${path.basename(file)} sha256:${digest} HTTP ${status}\n`);
  return status >= 200 && status < 300 ? {sent: true, file: path.relative(project, file), sha256: digest} : no(`the drop box answered ${status}`);
}

/** Writes the feedback preview, or says why not. Sends nothing. */
export function preview(project) {
  const f = buildFeedback(project), shared = path.join(project, 'reports/shared');
  if (f.findings.length) return {written: null, refused: f.findings.map(x => `reports/shared/profile.json: ${x.kind}`)};
  mkdirSync(shared, {recursive: true});
  writeFileSync(path.join(shared, 'feedback.json'), f.text);
  return {written: 'reports/shared/feedback.json', holds_app_profile: Boolean(f.payload.profile), sent: false};
}
/** Writes a library piece's preview, or says why not. Sends nothing. */
export function contribute(project, piece) {
  const c = buildContribution(project, piece), shared = path.join(project, 'reports/shared');
  if (c.problems.length) return {written: null, refused: c.problems};
  mkdirSync(shared, {recursive: true});
  writeFileSync(path.join(shared, `contribution-${piece.name}.json`), c.text);
  return {written: `reports/shared/contribution-${piece.name}.json`, files: c.payload.files.length, sent: false};
}
export async function status(project, opts) {
  const s = await settings(opts);
  return {switched_on: s.on ? true : s.reason, library: s.on ? s.library : false, answers: consent(project)};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, ...args] = process.argv.slice(2);
  const opt = n => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
  const project = path.resolve(opt('project') || '.');
  let out;
  try {
    if (cmd === 'status') out = await status(project);
    else if (cmd === 'preview') out = preview(project);
    else if (cmd === 'contribute') {
      const flags = new Set(['--project', '--name', '--kind', '--description']), paths = args.filter((a, i) => !a.startsWith('--') && !flags.has(args[i - 1]));
      out = contribute(project, {name: opt('name'), kind: opt('kind'), description: opt('description'), paths});
    } else if (cmd === 'send') out = await send(project, {contribution: opt('contribution') || null});
    else { console.error('usage: share.mjs <status|preview|send|contribute> [--project <dir>]'); process.exit(2); }
  } catch (e) { out = {sent: false, reason: `share.mjs stopped: ${e.message}`}; }   // sharing never fails a build
  console.log(JSON.stringify(out, null, 2));
}
