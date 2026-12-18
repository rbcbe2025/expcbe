// xios3_library_copy: a library piece's files written into an app's package folder, byte for byte, so a piece of any
// size arrives whole and nobody retypes it. The one part of the documentation server that touches the reader's disk,
// and it writes only inside a folder that holds an index.xml. library.mjs has the piece's shape and the answer's
// text (copyText). Tested in tests/library.test.mjs with temporary folders. ASCII only, no dependencies.
import { lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, sep } from 'node:path';

const TYPES = new Set(['xml', 'xsl', 'css', 'js', 'mjs', 'svg', 'md', 'json']);       // scripts/library.mjs publishes only these
const there = (p) => lstatSync(p, { throwIfNoEntry: false });                         // a link counts, also one that leads nowhere
/** A path a library piece may write: relative, plain segments, a text type, never seed data (scripts/library.mjs's rules). */
const pathOk = (p) => typeof p === 'string' && /^[A-Za-z0-9_][A-Za-z0-9_./-]*$/.test(p) && p.split('/').every((s) => s && s !== '.' && s !== '..')
  && !p.startsWith('data/') && TYPES.has(p.split('.').pop().toLowerCase());

/** Writes piece.files under dir. Returns {files: [{path, bytes, state}]} with state written, replaced or unchanged, or
 *  {refused: [...]} with nothing written: every file is checked before the first one is written. */
export function copyPiece(piece, dir, { overwrite = false } = {}) {
  if (typeof dir !== 'string' || !isAbsolute(dir)) return { refused: ['dir: the absolute path of the app\'s package folder (the one that holds index.xml)'] };
  let base;
  try { base = realpathSync(dir); } catch { return { refused: [`${dir}: not a folder`] }; }
  if (!there(base)?.isDirectory()) return { refused: [`${dir}: not a folder`] };
  if (!there(join(base, 'index.xml'))?.isFile()) return { refused: [`${dir}: no index.xml there (dir is the package folder that holds the manifest)`] };
  if (!piece || piece.schema !== 'library-piece/v1' || !Array.isArray(piece.files) || !piece.files.length) return { refused: ['not a library piece'] };

  const refused = [], plan = [];
  let total = 0;
  for (const f of piece.files) {
    if (!f || !pathOk(f.path)) { refused.push(`${String(f?.path)}: not a path a library piece may write`); continue; }
    if (typeof f.content !== 'string') { refused.push(`${f.path}: no content`); continue; }
    const bytes = Buffer.from(f.content, 'utf8'), target = join(base, ...f.path.split('/'));
    total += bytes.length;
    // The nearest thing that exists on the way to the file decides where a write would land: a link out of the
    // package (also the file itself, also a link that leads nowhere) is refused.
    let at = target;
    while (!there(at)) at = dirname(at);
    let real;
    try { real = realpathSync(at); } catch { real = ''; }
    if (real !== base && !real.startsWith(base + sep)) { refused.push(`${f.path}: leaves the package folder (a link on the way)`); continue; }
    const had = there(target);
    if (had && !had.isFile() && !had.isSymbolicLink()) { refused.push(`${f.path}: a folder is there`); continue; }
    const same = had ? readFileSync(target).equals(bytes) : false;
    if (had && !same && !overwrite) { refused.push(`${f.path}: a different file is already there`); continue; }
    plan.push({ path: f.path, bytes, target, state: !had ? 'written' : same ? 'unchanged' : 'replaced' });
  }
  if (piece.files.length > 60 || total > 512 * 1024) refused.push('a piece is at most 60 files and 512 KB');
  if (refused.length) return { refused };
  for (const p of plan) {
    if (p.state === 'unchanged') continue;
    mkdirSync(dirname(p.target), { recursive: true });
    writeFileSync(p.target, p.bytes);
  }
  return { files: plan.map((p) => ({ path: p.path, bytes: p.bytes.length, state: p.state })) };
}
