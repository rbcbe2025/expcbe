#!/usr/bin/env node
// perf.mjs --url <address> [--project <dir>] [--samples 5]
// Load timings of a deployed app, measured in a headless Chrome on this computer over the DevTools protocol:
// desktop and a 390 px phone, each with an empty cache and again warm, the median of the samples. Writes
// reports/performance.md and .json. With no Chrome here it writes "not run" and the reason. Needs Node 22.
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const PROFILES = [
  {name: 'desktop', width: 1366, height: 900, deviceScaleFactor: 1, mobile: false},
  {name: 'phone 390 px', width: 390, height: 844, deviceScaleFactor: 3, mobile: true},
];
const METRICS = ['first_byte_ms', 'dom_content_loaded_ms', 'load_ms', 'first_contentful_paint_ms', 'network_quiet_ms', 'requests', 'transfer_bytes'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
export const median = xs => {
  const s = xs.filter(x => x != null).sort((a, b) => a - b);
  return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : Math.round((s[s.length / 2 - 1] + s[s.length / 2]) / 2)) : null;
};

export function findChrome(env = process.env) {
  const named = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'chrome'];
  const fixed = [env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    ...[env.PROGRAMFILES, env['PROGRAMFILES(X86)'], env.LOCALAPPDATA].filter(Boolean).map(d => path.join(d, 'Google', 'Chrome', 'Application', 'chrome.exe')),
    ...(env.PATH || '').split(path.delimiter).flatMap(d => named.map(n => path.join(d, n)))];
  return fixed.find(f => f && existsSync(f)) || null;
}

async function launch(chrome) {
  const profile = mkdtempSync(path.join(tmpdir(), 'perf-profile-'));
  const child = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run',
    '--no-default-browser-check', '--disable-extensions', 'about:blank'], {stdio: ['ignore', 'ignore', 'pipe']});
  const ws = await new Promise((resolve, reject) => {
    let err = '';
    const timer = setTimeout(() => reject(new Error('Chrome did not open its DevTools port in 20 s')), 20000);
    child.stderr.on('data', d => {
      err += d;
      const m = /DevTools listening on (ws:\/\/\S+)/.exec(err);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    child.on('exit', code => { clearTimeout(timer); reject(new Error(`Chrome exited (${code}) before it was ready`)); });
  });
  const socket = new WebSocket(ws);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = () => reject(new Error('could not connect to Chrome')); });
  let id = 0;
  const waiting = new Map(), listeners = new Set();
  socket.onmessage = e => {
    const msg = JSON.parse(e.data);
    if (msg.id && waiting.has(msg.id)) {
      const {resolve, reject} = waiting.get(msg.id);
      waiting.delete(msg.id);
      msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
    } else for (const l of listeners) l(msg);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    waiting.set(++id, {resolve, reject});
    socket.send(JSON.stringify({id, method, params, sessionId}));
  });
  const close = async () => {
    try { socket.close(); } catch {}
    child.kill();
    await sleep(300);
    try { rmSync(profile, {recursive: true, force: true}); } catch {}
  };
  return {send, listeners, close};
}

// one load in an attached page; returns its numbers
async function load(cdp, sessionId, url, timeoutMs) {
  const s = {requests: 0, bytes: 0, inflight: new Set(), start: null, last: null, loaded: false};
  const listen = msg => {
    if (msg.sessionId !== sessionId) return;
    const p = msg.params || {};
    if (msg.method === 'Network.requestWillBeSent') { s.requests++; s.inflight.add(p.requestId); s.start ??= p.timestamp; s.last = p.timestamp; }
    else if (msg.method === 'Network.loadingFinished') { s.inflight.delete(p.requestId); s.bytes += p.encodedDataLength || 0; s.last = p.timestamp; }
    else if (msg.method === 'Network.loadingFailed') { s.inflight.delete(p.requestId); s.last = p.timestamp; }
    else if (msg.method === 'Page.loadEventFired') s.loaded = true;
  };
  cdp.listeners.add(listen);
  try {
    await cdp.send('Page.navigate', {url}, sessionId);
    const deadline = Date.now() + timeoutMs;
    let quietSince = null;
    while (Date.now() < deadline) {
      await sleep(100);
      if (s.loaded && s.inflight.size === 0) { quietSince ??= Date.now(); if (Date.now() - quietSince >= 800) break; }
      else quietSince = null;
    }
    const {result} = await cdp.send('Runtime.evaluate', {returnByValue: true, expression: `(() => {
      const n = performance.getEntriesByType('navigation')[0] || {};
      const fcp = performance.getEntriesByName('first-contentful-paint')[0];
      return {first_byte: n.responseStart, dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd, fcp: fcp ? fcp.startTime : null, url: location.href};
    })()`}, sessionId);
    const v = result.value || {}, r = x => (x == null || !x ? null : Math.round(x));
    return {first_byte_ms: r(v.first_byte), dom_content_loaded_ms: r(v.dcl), load_ms: r(v.load), first_contentful_paint_ms: r(v.fcp),
      network_quiet_ms: s.start != null ? Math.round((s.last - s.start) * 1000) : null, requests: s.requests, transfer_bytes: Math.round(s.bytes),
      final_url: v.url, settled: s.loaded && s.inflight.size === 0};
  } finally { cdp.listeners.delete(listen); }
}

export async function measure({url, samples = 5, chrome = findChrome(), timeoutMs = 30000}) {
  const out = {report: 'performance/v1', generated: new Date().toISOString().slice(0, 10), url, samples, runs: null};
  if (typeof WebSocket === 'undefined') return {...out, reason: 'this Node has no WebSocket (Node 22 or later is needed)'};
  if (!chrome) return {...out, reason: 'no Chrome, Chromium or Edge found on this computer (set CHROME_PATH)'};
  const cdp = await launch(chrome);
  try {
    out.browser = (await cdp.send('Browser.getVersion')).product;
    out.runs = [];
    for (const profile of PROFILES) {
      const cold = [], warm = [];
      for (let i = 0; i < samples; i++) {
        const {browserContextId} = await cdp.send('Target.createBrowserContext');   // a new context: an empty cache
        const {targetId} = await cdp.send('Target.createTarget', {url: 'about:blank', browserContextId});
        const {sessionId} = await cdp.send('Target.attachToTarget', {targetId, flatten: true});
        await cdp.send('Page.enable', {}, sessionId);
        await cdp.send('Network.enable', {}, sessionId);
        await cdp.send('Emulation.setDeviceMetricsOverride', {width: profile.width, height: profile.height, deviceScaleFactor: profile.deviceScaleFactor, mobile: profile.mobile}, sessionId);
        cold.push(await load(cdp, sessionId, url, timeoutMs));
        warm.push(await load(cdp, sessionId, url, timeoutMs));
        await cdp.send('Target.disposeBrowserContext', {browserContextId});
      }
      for (const [cache, all] of [['empty cache', cold], ['warm', warm]]) {
        out.final_url ??= all[0].final_url;
        out.runs.push({profile: profile.name, cache, samples: all.length, unsettled: all.filter(a => !a.settled).length,
          median: Object.fromEntries(METRICS.map(m => [m, median(all.map(a => a[m]))])), all: all.map(a => Object.fromEntries(METRICS.map(m => [m, a[m]])))});
      }
    }
  } finally { await cdp.close(); }
  return out;
}

export function markdown(r) {
  const head = ['# Load timings', '', `Generated ${r.generated} by perf.mjs. Address: ${r.url}`, ''];
  if (!r.runs) return [...head, `**Not run:** ${r.reason}.`, ''].join('\n');
  const cell = v => (v == null ? 'n/a' : v.toLocaleString('en-US'));
  const rows = r.runs.map(x => `| ${x.profile} | ${x.cache} | ${METRICS.map(m => cell(x.median[m])).join(' | ')} |`);
  return [...head, `Measured in ${r.browser}, headless, on this computer and its network. Median of ${r.samples} loads; each "empty cache" load starts in a new browser context, the "warm" load repeats it in the same one.`, '',
    '| Screen | Cache | First byte (ms) | DOM ready (ms) | Load event (ms) | First paint with content (ms) | Network quiet (ms) | Requests | Bytes moved |',
    '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |', ...rows, '',
    `The page measured is what a visitor who is not signed in gets at this address${r.final_url && r.final_url !== r.url ? ` (it ended at ${r.final_url})` : ''}: for an app with a login, the login screen.`,
    '"Network quiet" is the time from the first request to the last response before 0.8 s without traffic: the nearest measure of the app being up, because the runtime draws the app after the load event.',
    r.runs.some(x => x.unsettled) ? 'Some loads still had requests open when the wait ended; their "network quiet" is a lower bound.' : '', ''].join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = n => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
  if (!opt('url')) { console.error('usage: perf.mjs --url <address> [--project <dir>] [--samples 5]'); process.exit(2); }
  const project = path.resolve(opt('project') || '.');
  let result;
  try { result = await measure({url: opt('url'), samples: Number(opt('samples') || 5)}); }
  catch (e) { result = {report: 'performance/v1', generated: new Date().toISOString().slice(0, 10), url: opt('url'), runs: null, reason: e.message}; }
  mkdirSync(path.join(project, 'reports'), {recursive: true});
  writeFileSync(path.join(project, 'reports/performance.json'), JSON.stringify(result, null, 2) + '\n');
  writeFileSync(path.join(project, 'reports/performance.md'), markdown(result));
  console.log(JSON.stringify({wrote: ['reports/performance.md', 'reports/performance.json'], run: Boolean(result.runs), reason: result.reason}, null, 2));
}
