#!/usr/bin/env node
// harvest.mjs [--project <dir>]
// What this app took from the shared library, and which of its own parts could go into it. Writes
// reports/reuse.md and keeps reports/reuse.json ("used" is yours to fill when you copy a piece in; "candidates"
// is rewritten here). It proposes, it never sends: a candidate is a part that stands on its own files, and
// whether it would serve another app is for you and the user to judge (references/library.md).
import {existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {accountNames, findSecrets} from './share.mjs';

const TEXT = new Set(['xml', 'xsl', 'css', 'js', 'mjs', 'svg', 'md', 'json']);
const readJson = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
const ext = f => path.extname(f).slice(1).toLowerCase();
function filesUnder(dir, base) {
  const out = [];
  for (const name of existsSync(dir) ? readdirSync(dir).sort() : []) {
    const f = path.join(dir, name);
    if (name.startsWith('.')) continue;
    if (statSync(f).isDirectory()) out.push(...filesUnder(f, base));
    else out.push(path.relative(base, f).split(path.sep).join('/'));
  }
  return out;
}

export function harvest(project) {
  const app = path.join(project, 'app'), names = accountNames(project);
  const reuse = readJson(path.join(project, 'reports/reuse.json')) || {};
  const used = Array.isArray(reuse.used) ? reuse.used.filter(u => u && u.name) : [];
  const taken = new Set(used.flatMap(u => u.files || []));
  const groups = [];
  for (const dir of existsSync(path.join(app, 'ui')) ? readdirSync(path.join(app, 'ui')).sort() : []) {
    if (dir === 'DesignKit' || dir.startsWith('.') || !statSync(path.join(app, 'ui', dir)).isDirectory()) continue;
    groups.push({name: dir, kind: 'component', files: filesUnder(path.join(app, 'ui', dir), app)});
  }
  for (const f of filesUnder(path.join(app, 'scripts'), app)) if (['js', 'mjs'].includes(ext(f))) groups.push({name: path.basename(f).replace(/(\.v\d+)?\.m?js$/, ''), kind: 'tool', files: [f]});
  const theme = filesUnder(path.join(app, 'layout'), app).filter(f => ['css', 'xsl'].includes(ext(f)));
  if (theme.length) groups.push({name: 'theme', kind: 'theme', files: theme});

  const candidates = [];
  for (const g of groups) {
    const files = g.files.filter(f => !taken.has(f));
    if (!files.length) continue;                        // it came from the library
    const settle = new Set();
    let lines = 0;
    for (const f of files) {
      if (!TEXT.has(ext(f))) { settle.add(`${f}: not a text file, leave it out`); continue; }
      const text = readFileSync(path.join(app, f), 'utf8');
      lines += text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
      for (const s of findSecrets(text, names)) settle.add(`${f} line ${s.line}: ${s.kind}`);
      const fixed = (text.match(/\b(?:home|tenant):\/\/[A-Za-z]/g) || []).length;
      if (fixed) settle.add(`${f}: ${fixed} fixed container path${fixed === 1 ? '' : 's'}; a shared piece takes them as settings`);
    }
    const name = g.name.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
    candidates.push({name, kind: g.kind, files: files.filter(f => TEXT.has(ext(f))), lines, to_settle: [...settle]});
  }
  return {used, candidates};
}

export function markdown({used, candidates}) {
  const out = ['# Reuse', '', `Generated ${new Date().toISOString().slice(0, 10)} by harvest.mjs.`, '', '## Taken from the shared library', ''];
  out.push(used.length ? ['| Piece | Version | Files |', '| --- | --- | --- |', ...used.map(u => `| ${u.name} | ${u.version ?? ''} | ${(u.files || []).join(', ')} |`)].join('\n')
    : 'Nothing recorded. A piece copied in from `xios3_library` is recorded in `reports/reuse.json` under `used`.', '');
  out.push('## Parts of this app that could go into it', '');
  if (!candidates.length) out.push('None: the app has no custom component, script module or theme of its own.');
  else {
    out.push('Each stands on its own files. Whether it would serve another app is a judgement, and offering one needs the user\'s yes for that piece (references/sharing.md).', '',
      '| Part | Kind | Files | Lines | To settle before it is offered |', '| --- | --- | ---: | ---: | --- |',
      ...candidates.map(c => `| ${c.name} | ${c.kind} | ${c.files.length} | ${c.lines} | ${c.to_settle.length ? c.to_settle.join('; ').replace(/\|/g, '\\|') : 'nothing found'} |`), '');
    const ready = candidates.filter(c => !c.to_settle.length && c.files.length);
    if (ready.length) out.push('To prepare one for the user to read (nothing is sent):', '', '```sh',
      ...ready.map(c => `node scripts/share.mjs contribute ${c.files.join(' ')} --name ${c.name} --kind ${c.kind} --description "<what it does, in a sentence>"`), '```');
  }
  return out.join('\n') + '\n';
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), at = args.indexOf('--project'), project = path.resolve(at >= 0 ? args[at + 1] : '.');
  const result = harvest(project), reports = path.join(project, 'reports');
  mkdirSync(reports, {recursive: true});
  writeFileSync(path.join(reports, 'reuse.json'), JSON.stringify(result, null, 2) + '\n');
  writeFileSync(path.join(reports, 'reuse.md'), markdown(result));
  console.log(JSON.stringify({wrote: ['reports/reuse.md', 'reports/reuse.json'], used: result.used.length, candidates: result.candidates.map(c => `${c.name} (${c.kind}${c.to_settle.length ? ', to settle' : ''})`)}, null, 2));
}
