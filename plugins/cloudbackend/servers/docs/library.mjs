// The shared library, as the documentation server reads it: the portal publishes library/index.json (one row per
// piece) and one JSON file per piece version with its files. Pure functions over those two shapes, so the search and
// the card are tested without a portal (tests/library.test.mjs). ASCII only, no dependencies.
//
//   index:  {schema: "library/v1", generated, pieces: [{name, kind, version, description, keywords, files, bytes, path, added}]}
//   piece:  {schema: "library-piece/v1", name, kind, version, description, keywords, usage, origin, files: [{path, content}]}

export const KINDS = ['component', 'theme', 'tool', 'template'];
const words = (s) => String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 1);

/** The index's pieces, or [] when the answer is not a library index (a webshare answers a missing path with its boot page). */
export function piecesOf(index) {
  if (!index || index.schema !== 'library/v1' || !Array.isArray(index.pieces)) return [];
  return index.pieces.filter((p) => p && /^[A-Za-z0-9_-]{2,40}$/.test(p.name || '') && KINDS.includes(p.kind) && /^[a-z]+\/[A-Za-z0-9_-]+\/\d+\.json$/.test(p.path || ''));
}

/** Pieces matching every word of the query in their name, kind, keywords or description, best first; all of a kind
 *  when the query is a kind's name; every piece when it is empty. */
export function searchLibrary(index, query) {
  const all = piecesOf(index), q = words(query);
  if (!q.length) return all;
  const kind = q.length === 1 ? KINDS.find((k) => k === q[0] || k + 's' === q[0]) : null;
  if (kind) return all.filter((p) => p.kind === kind);
  const scored = [];
  for (const p of all) {
    const name = words(p.name.replace(/([a-z])([A-Z])/g, '$1 $2')).concat(p.name.toLowerCase()), keys = (p.keywords || []).flatMap(words), text = words(p.description);
    let score = 0;
    for (const w of q) {
      const s = name.includes(w) ? 5 : keys.includes(w) ? 3 : p.kind === w ? 2 : text.includes(w) ? 1 : name.some((n) => n.startsWith(w)) || keys.some((k) => k.startsWith(w)) ? 1 : 0;
      if (!s) { score = 0; break; }
      score += s;
    }
    if (score) scored.push([score, p]);
  }
  return scored.sort((a, b) => b[0] - a[0] || a[1].name.localeCompare(b[1].name)).map(([, p]) => p);
}

export function listText(found, query, total) {
  if (!total) return 'The shared library has no pieces yet. Build the piece in the app; when it would serve another app, the launch skill says how to offer it (references/sharing.md).';
  if (!found.length) return `No library piece matches "${query}" (${total} pieces; kinds: ${KINDS.join(', ')}). Build it in the app.`;
  return [`${found.length} library piece${found.length === 1 ? '' : 's'}${query ? ` for "${query}"` : ''}. xios3_library with name returns one with its files.`, '',
    ...found.map((p) => `- ${p.name} [${p.kind}, version ${p.version}, ${p.files} file${p.files === 1 ? '' : 's'}]: ${p.description}`)].join('\n');
}

const fence = (path) => ({ xml: 'xml', xsl: 'xml', svg: 'xml', css: 'css', js: 'javascript', mjs: 'javascript', json: 'json', md: 'markdown' })[path.split('.').pop()] || '';
/** One piece as a card: what it is, how to use it, then every file under the path it takes inside app/. */
export function pieceText(piece) {
  if (!piece || piece.schema !== 'library-piece/v1' || !Array.isArray(piece.files)) throw new Error('the portal did not answer with a library piece');
  const out = [`## ${piece.name} (${piece.kind}, version ${piece.version})`, '', piece.description, ''];
  if (piece.usage) out.push('### How to use it', '', piece.usage, '');
  out.push(`### Files (${piece.files.length}): copy each to the same path under app/`, '');
  for (const f of piece.files) {
    const ticks = '`'.repeat(Math.max(3, ...(String(f.content).match(/`+/g) || []).map((t) => t.length + 1)));
    out.push(`#### ${f.path}`, '', ticks + fence(f.path), String(f.content).replace(/\n$/, ''), ticks, '');
  }
  out.push(reuseLine(piece));
  return out.join('\n');
}

const reuseLine = (piece) => `Record the reuse in reports/reuse.json: {"used": [{"name": "${piece.name}", "version": ${piece.version}, "files": [${piece.files.map((f) => JSON.stringify(f.path)).join(', ')}]}]}`;
const head = (piece) => `## ${piece.name} (${piece.kind}, version ${piece.version})`;
const bytesOf = (f) => Buffer.byteLength(String(f.content ?? ''));

/** The card a reader gets: the whole piece when it fits in max characters, else what it is, how to use it and its
 *  file list, with the tool that writes the files. A file is never cut: half a component is worse than none. */
export function pieceCard(piece, max) {
  const whole = pieceText(piece);
  if (whole.length <= max) return whole;
  const out = [head(piece), '', piece.description, ''];
  if (piece.usage) out.push('### How to use it', '', piece.usage, '');
  out.push(`### Files (${piece.files.length}): too large for one card`, '', ...piece.files.map((f) => `- ${f.path} (${bytesOf(f)} bytes)`), '',
    `xios3_library_copy with name "${piece.name}" and dir (the absolute path of the app's package folder, the one that holds index.xml) writes them there, byte for byte. Without a file system this piece cannot be taken from here.`, '',
    reuseLine(piece));
  return out.join('\n');
}

/** What xios3_library_copy answers: what was written (library-copy.mjs's result), how to use the piece, and the
 *  line to record. Never a file's content: the files are on disk. */
export function copyText(piece, dir, result) {
  if (result.refused) {
    const out = ['Nothing was written.', '', ...result.refused.map((r) => `- ${r}`)];
    if (result.refused.some((r) => /a different file is already there/.test(r))) out.push('', 'With overwrite: true the piece replaces a file that differs, and what the app changed in it is lost. Read the difference first.');
    return out.join('\n');
  }
  const changed = result.files.filter((f) => f.state !== 'unchanged').length, n = result.files.length, files = (k) => `${k} file${k === 1 ? '' : 's'}`;
  const out = [`${head(piece)}: ${changed ? `${files(changed)} written` : `all ${files(n)} already in place`} under ${dir}`, '',
    ...result.files.map((f) => `- ${f.path} (${f.bytes} bytes): ${f.state}`), '',
    'These are the library\'s files, byte for byte. Wire the piece as its usage says and leave the files as they are: a changed copy is the app\'s own code again.', ''];
  if (piece.usage) out.push('### How to use it', '', piece.usage, '');
  out.push(reuseLine(piece));
  return out.join('\n');
}
