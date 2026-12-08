#!/usr/bin/env node
// tokens.mjs [--project <dir>] [--json]: the tokens this project's Claude Code sessions used, read from the
// session transcripts on this computer. Reads numbers, times and model names only, never a message's text.
// Another client keeps no transcripts here: the answer is then {available: false} and the report says
// "not available on this client". Cost is never estimated from these numbers.
import {existsSync, readdirSync, readFileSync, realpathSync, statSync} from 'node:fs';
import {homedir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const slug = p => p.replace(/[^A-Za-z0-9]/g, '-');
const real = p => { try { return realpathSync(p); } catch { return path.resolve(p); } };

function transcripts(configDir, roots) {
  const base = path.join(configDir, 'projects');
  if (!existsSync(base)) return [];
  const slugs = roots.map(slug), out = [];
  for (const dir of readdirSync(base)) {
    if (!slugs.some(s => dir === s || dir.startsWith(s + '-'))) continue;
    const walk = d => {
      for (const name of readdirSync(d)) {
        const f = path.join(d, name);
        if (statSync(f).isDirectory()) walk(f);
        else if (name.endsWith('.jsonl')) out.push(f);
      }
    };
    walk(path.join(base, dir));
  }
  return out;
}

// phases: [{phase: 'W4', end: Date}] in order; a message belongs to the first phase whose end is not before it.
export function sumTokens({project = '.', configDir, phases = []} = {}) {
  configDir ||= process.env.CLAUDE_CONFIG_DIR || path.join(homedir(), '.claude');
  const roots = [...new Set([path.resolve(project), real(project)])];
  const files = transcripts(configDir, roots);
  if (!files.length) return {available: false, reason: 'no Claude Code transcripts for this project on this computer'};
  const inside = cwd => roots.some(r => cwd === r || cwd.startsWith(r + path.sep));
  const messages = new Map(), sessions = new Set();
  for (const file of files) {
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      if (!line.includes('"usage"')) continue;
      let row;
      try { row = JSON.parse(line); } catch { continue; }
      const u = row.type === 'assistant' && row.message && row.message.usage;
      if (!u || (row.cwd && !inside(row.cwd))) continue;
      sessions.add(row.sessionId);
      // a streamed message is written more than once with the same id; the last line carries the full count
      messages.set(row.message.id || row.uuid, {
        at: row.timestamp, model: row.message.model || 'unknown', subagent: file.includes(`${path.sep}subagents${path.sep}`),
        input: u.input_tokens || 0, cache_write: u.cache_creation_input_tokens || 0,
        cache_read: u.cache_read_input_tokens || 0, output: u.output_tokens || 0,
      });
    }
  }
  if (!messages.size) return {available: false, reason: 'the transcripts hold no usage for this project'};
  const zero = () => ({input: 0, cache_write: 0, cache_read: 0, output: 0, messages: 0});
  const add = (t, m) => { for (const k of ['input', 'cache_write', 'cache_read', 'output']) t[k] += m[k]; t.messages++; };
  const total = zero(), subagents = zero(), byModel = {}, byPhase = {};
  let first = null, last = null;
  for (const m of messages.values()) {
    add(total, m);
    if (m.subagent) add(subagents, m);
    add(byModel[m.model] ||= zero(), m);
    if (m.at) {
      if (!first || m.at < first) first = m.at;
      if (!last || m.at > last) last = m.at;
      const t = new Date(m.at), p = phases.find(x => t <= x.end);
      add(byPhase[p ? p.phase : 'after the last recorded phase'] ||= zero(), m);
    }
  }
  return {
    available: true, source: 'Claude Code session transcripts', sessions: sessions.size, first, last,
    total, subagents, by_model: byModel, by_phase: phases.length ? byPhase : null,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), at = args.indexOf('--project');
  console.log(JSON.stringify(sumTokens({project: at >= 0 ? args[at + 1] : '.'}), null, 2));
}
