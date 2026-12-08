#!/usr/bin/env node
// report.mjs <init|validation|benchmark|wins|all> [--project <dir>]
// Writes the project's documents and reports from what the tools already returned. It measures only what a
// tool does not: lines by category, phase times and tokens. Every row names its source; a missing input is
// written as "not run" or "not available", never guessed. Inputs, all optional, under the project folder:
//   evidence/lint-ship.json   lint_project (profile ship), as returned
//   evidence/verify.json      verify_deployment, as returned
//   evidence/benchmark.json   benchmark_project, as returned
//   evidence/client.json      {client, cost_usd, tokens_in, tokens_out}: what the client's own readout shows
//   evidence/designkit-check.txt  the output of designkit.py check
//   tests/ui-probes.md, cloudbackend-launch.md, reports/performance.json, reports/lighthouse.json, reports/reuse.json
import {existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {sumTokens} from './tokens.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const today = () => new Date().toISOString().slice(0, 10);
const readJson = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
const readText = f => { try { return readFileSync(f, 'utf8'); } catch { return null; } };
const num = n => Number(n).toLocaleString('en-US');
const kb = b => `${(b / 1024).toFixed(1)} KB`;
const table = (head, rows) => [`| ${head.join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`,
  ...rows.map(r => `| ${r.map(c => String(c ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')).join(' | ')} |`)].join('\n');
function write(project, rel, text) {
  const f = path.join(project, rel);
  mkdirSync(path.dirname(f), {recursive: true});
  writeFileSync(f, text.endsWith('\n') ? text : text + '\n');
  return rel;
}

// ---- what is in app/, by who maintains it -------------------------------------------------------------------
const TEXT = new Set(['xml', 'xsl', 'css', 'js', 'mjs', 'json', 'md', 'txt', 'csv', 'svg', 'html', 'xdt']);
const CODE = new Set(['xml', 'xsl', 'css', 'js', 'mjs', 'xdt']);
const DEPLOY_FILES = new Set(['index.html', '.types.xml']);   // written by deploy, not by the author
export function categoryOf(rel, reused = new Set()) {
  const ext = path.extname(rel).slice(1).toLowerCase();
  if (rel.startsWith('ui/DesignKit/') || reused.has(rel)) return 'kit';   // the design kit, and library pieces named in reports/reuse.json
  if (rel.startsWith('data/')) return 'seed';
  if (rel.startsWith('docs/') || ext === 'md' || ext === 'txt') return 'documents';
  return CODE.has(ext) ? 'written' : 'other';
}
export function countApp(appDir, reused = new Set()) {
  const empty = () => ({files: 0, lines: 0, bytes: 0, by_type: {}});
  const out = {written: empty(), kit: empty(), seed: empty(), documents: empty(), other: empty()};
  if (!existsSync(appDir)) return null;
  const walk = dir => {
    for (const name of readdirSync(dir).sort()) {
      const f = path.join(dir, name), rel = path.relative(appDir, f).split(path.sep).join('/');
      if (statSync(f).isDirectory()) { if (!name.startsWith('.')) walk(f); continue; }
      if (DEPLOY_FILES.has(rel) || name === '.DS_Store') continue;
      const ext = path.extname(name).slice(1).toLowerCase() || 'none', c = out[categoryOf(rel, reused)], bytes = statSync(f).size;
      c.files++; c.bytes += bytes;
      const t = c.by_type[ext] ||= {files: 0, lines: 0, bytes: 0};
      t.files++; t.bytes += bytes;
      if (TEXT.has(ext)) {
        const text = readFileSync(f, 'utf8'), lines = text ? text.split('\n').length - (text.endsWith('\n') ? 1 : 0) : 0;
        c.lines += lines; t.lines += lines;
      }
    }
  };
  walk(appDir);
  return out;
}

// ---- the context file's evidence lines: "W4 build — … 2026-12-02T10:12Z" -------------------------------------
const STAMP = /(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2})(?::(\d{2}))?/g;
export function phaseTimes(text) {
  const seen = new Map();
  for (const line of (text || '').split('\n')) {
    const m = /^[\s\-*`]*W(\d)\b/.exec(line), stamps = [...line.matchAll(STAMP)];
    if (!m || !stamps.length) continue;
    const s = stamps.at(-1), end = new Date(`${s[1]}T${s[2]}:${s[3] || '00'}Z`);
    if (!Number.isNaN(end.getTime())) seen.set(`W${m[1]}`, end);   // a phase run again keeps its latest line
  }
  const phases = [...seen].map(([phase, end]) => ({phase, end})).sort((a, b) => a.phase.localeCompare(b.phase));
  phases.forEach((p, i) => {
    const before = phases[i - 1];
    p.minutes = before && p.end > before.end ? Math.round((p.end - before.end) / 60000) : null;
  });
  return phases;
}

// ---- tests/ui-probes.md --------------------------------------------------------------------------------------
export function probes(text) {
  if (text == null) return null;
  const rows = text.split('\n').map(l => l.split('|').map(c => c.trim())).filter(c => c.length >= 6 && /^\d+$/.test(c[1]));
  const result = c => (/^pass/i.test(c[4]) ? 'pass' : /^fail/i.test(c[4]) ? 'fail' : 'not run');
  const head = /^#.*$/m.exec(text);
  return {
    total: rows.length, pass: rows.filter(c => result(c) === 'pass').length, fail: rows.filter(c => result(c) === 'fail').length,
    not_run: rows.filter(c => result(c) === 'not run').length, heading: head ? head[0].replace(/^#+\s*/, '') : '',
    rows: rows.map(c => ({n: Number(c[1]), action: c[2], expected: c[3], result: result(c), evidence: c[5] || ''})),
  };
}

// ---- reports/validation ---------------------------------------------------------------------------------------
export function validation(project) {
  const lint = readJson(path.join(project, 'evidence/lint-ship.json'));
  const verify = readJson(path.join(project, 'evidence/verify.json'));
  const probe = probes(readText(path.join(project, 'tests/ui-probes.md')));
  const design = readText(path.join(project, 'evidence/designkit-check.txt'));
  const notChecked = [];
  const data = {report: 'validation/v1', generated: today(), verdict: 'pass', lint: null, deployment: null, probes: null, design_check: null};

  if (lint) {
    const findings = [...(lint.errors || []).map(f => ({severity: 'error', ...f})),
      ...(lint.warnings || []).map(f => ({severity: 'warning', ...f})), ...(lint.info || []).map(f => ({severity: 'info', ...f}))];
    const byRule = {};
    for (const f of findings) (byRule[f.rule] ||= {error: 0, warning: 0, info: 0})[f.severity]++;
    data.lint = {
      profile: lint.profile, grammar_version: lint.grammar_version, rules_run: lint.rules_run || [],
      errors: (lint.errors || []).length, warnings: (lint.warnings || []).length, info: (lint.info || []).length,
      by_rule: byRule, findings, schema_validation: lint.schema_validation || null,
    };
    if (lint.profile !== 'ship') notChecked.push(`the ship rules: the lint was run with profile ${lint.profile}`);
    if (lint.schema_validation) notChecked.push('the published schemas (G00 here covers well-formed XML only; schema validation happens at upload)');
    if (lint.xpath_functions_status) notChecked.push(`XPath functions: ${lint.xpath_functions_status}`);
  } else notChecked.push('the tenant grammar: evidence/lint-ship.json is missing (lint_project, profile ship)');

  if (verify) {
    const gate = verify.login_gate && typeof verify.login_gate === 'object' ? verify.login_gate.verdict : verify.login_gate;
    data.deployment = {
      reachable: verify.reachable ?? null, boots_runtime: verify.boots_runtime ?? null, index_xml_match: verify.index_xml_match ?? null,
      mismatches: Array.isArray(verify.mismatches) ? verify.mismatches.length : verify.mismatches ?? null,
      login_gate: gate ?? null, verdict: verify.verdict ?? null, checked_at: verify.checked_at ?? null,
    };
  } else notChecked.push('the deployment: evidence/verify.json is missing (verify_deployment)');

  if (probe) {
    const {rows, ...summary} = probe;
    data.probes = {...summary, failed: rows.filter(r => r.result === 'fail')};
    if (probe.not_run) notChecked.push(`${probe.not_run} UI probe(s) have no result`);
  } else notChecked.push('the UI probes: tests/ui-probes.md is missing');

  if (design != null) data.design_check = {ok: !/\b(error|fail|missing)\b/i.test(design), lines: design.trim().split('\n').length};
  else notChecked.push('the design kit check: evidence/designkit-check.txt is missing (designkit.py check)');

  const failed = (data.lint && data.lint.errors > 0) || (data.deployment && data.deployment.index_xml_match === false)
    || (data.probes && data.probes.fail > 0) || (data.design_check && !data.design_check.ok);
  const incomplete = !lint || !verify || !probe || (lint && lint.profile !== 'ship') || (probe && probe.not_run > 0);
  data.verdict = failed ? 'fail' : incomplete ? 'incomplete' : 'pass';
  data.not_checked = notChecked;

  const md = [`# XIOS/3 code validation`, '',
    `Generated ${data.generated} by report.mjs from the tools' own output. Verdict: **${data.verdict}**.`, ''];
  md.push('## Summary', '', table(['Check', 'Result', 'Source'], [
    ['Tenant grammar', data.lint ? `${data.lint.errors} errors, ${data.lint.warnings} warnings, ${data.lint.info} notes; ${data.lint.rules_run.length} rules, profile ${data.lint.profile}` : 'not run',
      data.lint ? `lint_project, grammar ${data.lint.grammar_version}` : 'missing'],
    ['Deployment serves this package', data.deployment ? `index_xml_match ${data.deployment.index_xml_match}; ${data.deployment.mismatches ?? 0} mismatches` : 'not run',
      data.deployment ? `verify_deployment ${data.deployment.checked_at || ''}`.trim() : 'missing'],
    ['Login gate', data.deployment ? data.deployment.login_gate ?? 'not reported' : 'not run', data.deployment ? 'verify_deployment' : 'missing'],
    ['UI probes', data.probes ? `${data.probes.pass} of ${data.probes.total} pass, ${data.probes.fail} fail, ${data.probes.not_run} not run` : 'not run',
      data.probes ? `tests/ui-probes.md (${data.probes.heading})` : 'missing'],
    ['Design kit check', data.design_check ? (data.design_check.ok ? 'clean' : 'findings: see evidence/designkit-check.txt') : 'not run',
      data.design_check ? 'designkit.py check' : 'missing'],
  ]), '');
  if (data.lint) {
    md.push('## Grammar findings by rule', '');
    const ids = Object.keys(data.lint.by_rule).sort();
    md.push(ids.length ? table(['Rule', 'Errors', 'Warnings', 'Notes'], ids.map(id => [id, data.lint.by_rule[id].error, data.lint.by_rule[id].warning, data.lint.by_rule[id].info]))
      : `None. Rules run: ${data.lint.rules_run.join(', ')}.`, '');
    if (data.lint.findings.length) md.push('## Every finding', '',
      table(['Rule', 'Severity', 'File', 'Line', 'Finding', 'Fix'], data.lint.findings.map(f => [f.rule, f.severity, f.file, f.line, f.message, f.fix])), '');
  }
  if (data.probes && data.probes.failed.length) md.push('## Failed probes', '',
    table(['#', 'Action', 'Expected state', 'Evidence'], data.probes.failed.map(r => [r.n, r.action, r.expected, r.evidence])), '');
  md.push('## Not checked', '', notChecked.length ? notChecked.map(n => `- ${n}`).join('\n') : 'Nothing was left out.');
  return {data, files: [write(project, 'reports/validation.md', md.join('\n')), write(project, 'reports/validation.json', JSON.stringify(data, null, 2))]};
}

// ---- reports/benchmark ----------------------------------------------------------------------------------------
export function benchmark(project, {configDir} = {}) {
  const day = today();
  const tool = readJson(path.join(project, 'evidence/benchmark.json'));
  const measured = tool && (tool.measured || (tool.block_json && tool.block_json.measured));
  const client = readJson(path.join(project, 'evidence/client.json')) || {};
  const phases = phaseTimes(readText(path.join(project, 'cloudbackend-launch.md')));
  const tokens = sumTokens({project, configDir, phases});
  const perf = readJson(path.join(project, 'reports/performance.json'));
  const lh = readJson(path.join(project, 'reports/lighthouse.json'));
  const reuse = readJson(path.join(project, 'reports/reuse.json'));
  const code = countApp(path.join(project, 'app'), new Set(((reuse && Array.isArray(reuse.used) && reuse.used) || []).flatMap(u => (u && u.files) || [])));
  const rows = [], NA = 'not available on this client';
  const data = {report: 'benchmark/v1', generated: day, code, structure: measured || null, phases: phases.map(p => ({phase: p.phase, end: p.end.toISOString(), minutes: p.minutes})),
    tokens: tokens.available ? tokens : null, client, performance: perf, lighthouse: lh, reuse: null};

  if (code) {
    const types = c => Object.entries(c.by_type).filter(([, t]) => t.lines).map(([e, t]) => `${e} ${num(t.lines)}`).join(', ');
    const src = `measured: report.mjs ${day}`;
    rows.push(['Code written for this app', `${code.written.files} files, ${num(code.written.lines)} lines, ${kb(code.written.bytes)} (${types(code.written)})`, src]);
    rows.push(['Design kit and library files, used as they are', `${code.kit.files} files, ${num(code.kit.lines)} lines, ${kb(code.kit.bytes)}`, src]);
    rows.push(['Seed data', `${code.seed.files} files, ${num(code.seed.lines)} lines`, src]);
    rows.push(['Documents shipped in the package', `${code.documents.files} files, ${num(code.documents.lines)} lines`, src]);
    if (code.other.files) rows.push(['Images and other files', `${code.other.files} files, ${kb(code.other.bytes)}`, src]);
    const all = code.written.lines + code.kit.lines;
    data.reuse = {kit_lines: code.kit.lines, written_lines: code.written.lines, share_reused: all ? Math.round(1000 * code.kit.lines / all) / 10 : null,
      library_pieces: reuse && Array.isArray(reuse.used) ? reuse.used.length : null};
    if (all) rows.push(['Share of code lines reused, not written', `${data.reuse.share_reused} %${data.reuse.library_pieces != null ? `; ${data.reuse.library_pieces} library pieces` : ''}`, src]);
  } else rows.push(['Code', 'not measured: no app/ folder', 'missing']);

  if (measured) {
    rows.push(['Views, processes, steps', `${measured.views} views, ${measured.processes} processes, ${measured.steps} steps`, 'measured: benchmark_project']);
    rows.push(['Operations, triggers', `${measured.operations} operations, ${measured.triggers} triggers`, 'measured: benchmark_project']);
    rows.push(['Components', `${measured.components} named, ${measured.custom_components} custom`, 'measured: benchmark_project']);
    rows.push(['Build step', 'none: the files are served as uploaded', 'measured: benchmark_project']);
  } else rows.push(['Views, processes, steps, components', 'not run', 'evidence/benchmark.json is missing (benchmark_project)']);

  const w0 = phases.find(p => p.phase === 'W0'), w4 = phases.find(p => p.phase === 'W4');
  if (w0 && w4 && w4.end > w0.end) {
    data.active_minutes = Math.round((w4.end - w0.end) / 60000);
    rows.push(['Time from the plan to the first Development address', `${data.active_minutes} min (W0 to W4)`, 'measured: context file timestamps']);
  } else rows.push(['Time from the plan to the first Development address', 'not recorded', 'the W0 and W4 evidence lines carry no dated time']);
  const timed = phases.filter(p => p.minutes != null);
  if (timed.length) rows.push(['Time per phase', timed.map(p => `${p.phase} ${p.minutes} min`).join(', '), 'measured: context file timestamps']);

  if (tokens.available) {
    const t = tokens.total;
    rows.push(['Tokens', `${num(t.input + t.cache_write + t.cache_read)} in (${num(t.input)} new, ${num(t.cache_write)} cache written, ${num(t.cache_read)} cache read), ${num(t.output)} out; ${tokens.sessions} sessions`,
      'measured: Claude Code session transcripts']);
    if (tokens.subagents.messages) rows.push(['Of which sub-agents', `${num(tokens.subagents.input + tokens.subagents.cache_write + tokens.subagents.cache_read)} in, ${num(tokens.subagents.output)} out`, 'measured: Claude Code session transcripts']);
    if (tokens.by_phase) rows.push(['Output tokens per phase', Object.entries(tokens.by_phase).map(([p, v]) => `${p} ${num(v.output)}`).join(', '), 'measured: transcripts against the context file timestamps']);
  } else if (client.tokens_in != null || client.tokens_out != null) {
    rows.push(['Tokens', `${num(client.tokens_in ?? 0)} in, ${num(client.tokens_out ?? 0)} out`, `client-supplied: ${client.client || 'the client'}'s usage readout`]);
  } else rows.push(['Tokens', NA, 'not available']);
  rows.push(['Cost', client.cost_usd != null ? `${client.cost_usd} USD` : NA, client.cost_usd != null ? `client-supplied: ${client.client || 'the client'}'s usage readout` : 'not available (never estimated)']);

  if (perf && Array.isArray(perf.runs)) {
    for (const r of perf.runs) rows.push([`Load, ${r.profile}, ${r.cache}`,
      `first byte ${r.median.first_byte_ms} ms, DOM ready ${r.median.dom_content_loaded_ms} ms, load ${r.median.load_ms} ms, network quiet ${r.median.network_quiet_ms} ms; ${r.median.requests} requests, ${kb(r.median.transfer_bytes)} (median of ${r.samples})`,
      `measured: perf.mjs ${perf.generated}, ${perf.url}`]);
  } else rows.push(['Load timings', 'not run', perf && perf.reason ? perf.reason : 'reports/performance.json is missing (perf.mjs)']);

  if (lh && lh.scores) {
    const s = lh.scores;
    rows.push([`Lighthouse ${lh.preset || 'mobile'}, ${lh.route || lh.url}`,
      `Performance ${s.performance} · Accessibility ${s.accessibility} · Best practices ${s['best-practices']} · SEO ${s.seo}${lh.speed_index_s != null ? ` · Speed Index ${lh.speed_index_s} s` : ''}`,
      `${lh.user_run ? 'user-run' : 'measured'}: Lighthouse ${lh.lighthouse_version || ''} ${lh.generated || ''}, ${lh.profile || 'fresh profile'}`.replace(/\s+/g, ' ')]);
  } else rows.push(['Lighthouse', 'not run', lh && lh.reason ? lh.reason : 'reports/lighthouse.json is missing (lighthouse.mjs)']);

  rows.push(['Comparison with another framework', 'see the reference table in reports/wins.md', 'reference: benchmark-baseline.md']);
  rows.push(['React twin of this app', 'not built', 'planned (opt-in)']);

  const md = ['# Benchmark', '', `Generated ${day} by report.mjs. Every row names its source; nothing below is an estimate.`, '',
    table(['Measure', 'Value', 'Source'], rows), '',
    'Lines count what a reader maintains: XML, XSL, CSS and JavaScript written for this app. Seed data, shipped documents and the design kit are listed apart; the files a deploy writes are left out.'];
  return {data, rows, files: [write(project, 'reports/benchmark.md', md.join('\n')), write(project, 'reports/benchmark.json', JSON.stringify(data, null, 2))]};
}

// ---- reports/wins: the measured numbers beside the cited reference --------------------------------------------
function referenceTables() {
  const text = readText(path.join(HERE, '..', 'references', 'benchmark-baseline.md'));
  if (!text) return null;
  const cite = /\*reference[\s\S]*?\*/.exec(text);
  const tables = [...text.matchAll(/^## (.+)\n\n((?:\|.*\n)+)/gm)].map(m => `### ${m[1]}\n\n${m[2].trimEnd()}`);
  return {cite: cite ? cite[0].replace(/\n/g, ' ') : '', tables};
}
export function wins(project, opts) {
  const b = benchmark(project, opts), v = readJson(path.join(project, 'reports/validation.json')), ref = referenceTables();
  const keep = /^(Code written|Share of code|Views, processes|Components|Build step|Time from the plan|Tokens|Cost|Load, |Lighthouse)/;
  const rows = b.rows.filter(r => keep.test(r[0]) && !/^not |^not$/.test(r[1]));
  if (v) rows.push(['XIOS/3 code validation', `${v.verdict}${v.lint ? `: ${v.lint.errors} grammar errors over ${v.lint.rules_run.length} rules` : ''}`, 'reports/validation.md']);
  const md = ['# What this build shows', '', `Generated ${today()} by report.mjs.`, '', '## Measured on this app', '', table(['Measure', 'Value', 'Source'], rows), '',
    '## Reference: another app, cited', '',
    'These rows describe the CloudBackend developer portal, built once in React and once in XIOS/3. They are not measurements of this app, and no multiplier from them applies to it. A like-for-like comparison needs a twin of this app built from the same spec.', ''];
  if (ref) md.push(...ref.tables.flatMap(t => [t, '']), ref.cite);
  else md.push('The reference table is in the skill: references/benchmark-baseline.md.');
  return {files: [...b.files, write(project, 'reports/wins.md', md.join('\n'))]};
}

// ---- init: the two documents a project lacked, as skeletons that are never overwritten ------------------------
export function init(project) {
  const made = [], spec = readText(path.join(project, 'docs/spec.md')) || '';
  const title = (/^#\s*(.+?)(?:\s+[—–-]\s.*)?$/m.exec(spec) || [, '<App>'])[1];
  const featureText = ((/^## v1 features[^\n]*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m.exec(spec) || [, ''])[1].split('| v2')[0] || '').trim();
  const features = featureText.split(/(?:^|\s)\d+\.\s+/).map(s => s.trim()).filter(s => s && s !== '…');
  const reqRows = (features.length ? features : ['<requirement>']).map((f, i) => [`R${i + 1}`, f, '<screen>', '<probe #>', 'planned']);
  const once = (rel, text) => { if (!existsSync(path.join(project, rel))) made.push(write(project, rel, text)); };
  once('docs/REQUIREMENTS.md', [`# ${title}: requirements`, '', 'Updated <date>. The spec says what was agreed; this page says what must be true, and which probe proves it.', '',
    '## What the app must do', '', table(['Id', 'Requirement', 'Screen', 'Proved by (tests/ui-probes.md)', 'Status'], reqRows), '',
    '## What it must not do, and limits', '', '- <who may read and write what; what v1 leaves out>', '',
    '## What it needs to run', '', table(['Need', 'Value', 'How to check'], [
      ['CloudBackend PaaS account', '<tenant>; identities <tenant>admin and <tenant>dev', 'sign in to the console'],
      ['Console features', 'CRM: yes or no · Price plans: yes or no', "the console's left menu"],
      ['XIOS/3 runtime', '<release pinned in the context file>', 'the context file, section App'],
      ['Containers and datatypes', '<container> with <Kind>.xdt', 'docs/api.md'],
      ['Roles and groups', '<role or group>: <rights>', 'Database Explorer'],
      ['Channels', 'none, or <provider> through a proxy with a spend limit', 'docs/spec.md, Channels'],
      ['Browsers', 'current Chrome, Edge, Firefox and Safari; phones from 390 px', 'tests/ui-probes.md, the 390 px pass'],
      ['Domain', 'none, or <name> with an A record', 'the address card'],
    ])].join('\n'));
  once('docs/INSTALL.md', [`# ${title}: install notes`, '', 'Updated <date>. How to put this app on a CloudBackend PaaS account from this folder, and how to take it off again.', '',
    '## Before you start', '', '- An account and the two identities (docs/REQUIREMENTS.md, "What it needs to run").', '- The tools: <the plugin and its tenant server, or the console>.', '',
    '## 1. Data', '', '<each container, datatype and ACL to create, as an exact console path; owner-only steps marked>', '',
    '## 2. Seed data', '', '<the files under app/data/ and what a 409 means: kept>', '',
    '## 3. Upload and deploy', '', '<lint, upload, deploy to a Private Preview; the address it returns>', '',
    '## 4. Login', '', '<Development › Add login screen, before Test>', '',
    '## 5. Verify', '', '<verify_deployment; the probes in tests/ui-probes.md; reports/validation.md>', '',
    '## 6. Go live and connect a domain', '', '<Test as, Mark as Verified, Make Live, Connect Domain>', '',
    '## Update', '', '<a new version: what changes address, what is kept>', '',
    '## Remove', '', '<what to delete, in which order, and what data is lost>'].join('\n'));
  mkdirSync(path.join(project, 'reports'), {recursive: true});
  return {files: made};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, ...args] = process.argv.slice(2), at = args.indexOf('--project');
  const project = path.resolve(at >= 0 ? args[at + 1] : '.');
  const run = {init, validation, benchmark, wins, all: p => ({files: [...init(p).files, ...validation(p).files, ...wins(p).files]})}[cmd];
  if (!run) { console.error('usage: report.mjs <init|validation|benchmark|wins|all> [--project <dir>]'); process.exit(2); }
  const out = run(project);
  console.log(JSON.stringify({wrote: out.files, verdict: out.data && out.data.verdict}, null, 2));
}
