#!/usr/bin/env node
// lighthouse.mjs --url <address> [--project <dir>] [--npx] [--from <report.json>]
// Runs Lighthouse (mobile, a fresh headless profile, one route) when it is installed here, or through npx
// when --npx is given: npx downloads Lighthouse, so ask the user first. --from takes a report the user
// exported from their own browser and marks it user-run. Writes reports/lighthouse.md, .json and the raw
// report; when nothing can run it, "not run" and the reason.
import {spawnSync} from 'node:child_process';
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const today = () => new Date().toISOString().slice(0, 10);
const onPath = name => (process.env.PATH || '').split(path.delimiter).map(d => path.join(d, name)).find(f => existsSync(f)) || null;

export function summarize(lhr, {url, userRun = false} = {}) {
  const base = {report: 'lighthouse/v1', generated: (lhr.fetchTime || '').slice(0, 10) || today(), url: url || lhr.requestedUrl || lhr.finalDisplayedUrl};
  if (lhr.runtimeError && lhr.runtimeError.message) return {...base, scores: null, reason: `Lighthouse could not load the page: ${lhr.runtimeError.message}`};
  const score = id => (lhr.categories && lhr.categories[id] && lhr.categories[id].score != null ? Math.round(lhr.categories[id].score * 100) : null);
  const audit = id => (lhr.audits && lhr.audits[id] ? lhr.audits[id].numericValue : null);
  const secs = v => (v == null ? null : Math.round(v / 100) / 10);
  let route = base.url;
  try { route = new URL(lhr.finalDisplayedUrl || base.url).pathname || '/'; } catch {}
  return {...base, route, preset: (lhr.configSettings && lhr.configSettings.formFactor) || 'mobile', lighthouse_version: lhr.lighthouseVersion || null,
    profile: userRun ? "the user's browser" : 'fresh headless profile', user_run: userRun,
    scores: {performance: score('performance'), accessibility: score('accessibility'), 'best-practices': score('best-practices'), seo: score('seo')},
    speed_index_s: secs(audit('speed-index')), largest_contentful_paint_s: secs(audit('largest-contentful-paint')),
    total_blocking_time_ms: audit('total-blocking-time') == null ? null : Math.round(audit('total-blocking-time')),
    cumulative_layout_shift: audit('cumulative-layout-shift') == null ? null : Math.round(audit('cumulative-layout-shift') * 1000) / 1000,
    warnings: lhr.runWarnings || [], raw: 'reports/lighthouse-raw.json'};
}

export function markdown(r) {
  const head = ['# Lighthouse', '', `Generated ${r.generated} by lighthouse.mjs. Address: ${r.url}`, ''];
  if (!r.scores) return [...head, `**Not run:** ${r.reason}.`, ''].join('\n');
  const s = r.scores;
  return [...head, `Lighthouse ${r.lighthouse_version || ''}, ${r.preset}, route ${r.route}, ${r.profile}${r.user_run ? ' (user-run)' : ''}.`, '',
    '| Performance | Accessibility | Best practices | SEO | Speed Index | Largest paint | Blocking time | Layout shift |', '| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
    `| ${s.performance} | ${s.accessibility} | ${s['best-practices']} | ${s.seo} | ${r.speed_index_s} s | ${r.largest_contentful_paint_s} s | ${r.total_blocking_time_ms} ms | ${r.cumulative_layout_shift} |`, '',
    'Two things hold for every XIOS/3 app served from a webshare:', '',
    '- The Performance score flatters the app: the runtime draws inside a frame, so the largest paint measures the boot page. Speed Index is the honest visual number.',
    "- An SEO score of 63 on an address beginning with `xios` is the host's robots rule, not the app.", '',
    r.warnings.length ? `Lighthouse's own warnings: ${r.warnings.join(' ')}` : '', ''].join('\n');
}

export function run({url, project, npx = false, from = null}) {
  const reports = path.join(project, 'reports'), raw = path.join(reports, 'lighthouse-raw.json');
  mkdirSync(reports, {recursive: true});
  let result;
  if (from) {
    const lhr = JSON.parse(readFileSync(from, 'utf8'));
    writeFileSync(raw, JSON.stringify(lhr));
    result = summarize(lhr, {url, userRun: true});
  } else {
    const bin = onPath('lighthouse'), npxBin = npx ? onPath('npx') : null;
    const args = [url, '--output=json', `--output-path=${raw}`, '--quiet', '--chrome-flags=--headless=new'];
    const not = reason => ({report: 'lighthouse/v1', generated: today(), url, scores: null, reason});
    if (!bin && !npxBin) result = not(npx ? 'npx is not on this computer' : 'Lighthouse is not installed on this computer; with the user\'s yes, run again with --npx to download it, or use --from with a report exported from their browser');
    else {
      const p = bin ? spawnSync(bin, args, {encoding: 'utf8', timeout: 240000}) : spawnSync(npxBin, ['--yes', 'lighthouse', ...args], {encoding: 'utf8', timeout: 420000});
      if (p.error || p.status !== 0 || !existsSync(raw)) result = not(`Lighthouse did not finish: ${(p.error && p.error.message) || (p.stderr || '').trim().split('\n').pop() || `exit ${p.status}`}`);
      else result = summarize(JSON.parse(readFileSync(raw, 'utf8')), {url});
    }
  }
  writeFileSync(path.join(reports, 'lighthouse.json'), JSON.stringify(result, null, 2) + '\n');
  writeFileSync(path.join(reports, 'lighthouse.md'), markdown(result));
  return result;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = n => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
  if (!opt('url') && !opt('from')) { console.error('usage: lighthouse.mjs --url <address> [--project <dir>] [--npx] [--from <report.json>]'); process.exit(2); }
  const r = run({url: opt('url'), project: path.resolve(opt('project') || '.'), npx: args.includes('--npx'), from: opt('from')});
  console.log(JSON.stringify({wrote: ['reports/lighthouse.md', 'reports/lighthouse.json'], run: Boolean(r.scores), reason: r.reason, scores: r.scores}, null, 2));
}
