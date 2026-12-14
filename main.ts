import fs from 'node:fs';
import path from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const names = fs.readdirSync(inDir).filter((n) => n.endsWith('.in'));
if (names.length === 0) process.exit(0);
const fileName = names[0];
const id = fileName.slice(0, -3);
const buf = fs.readFileSync(path.join(inDir, fileName));
const n = buf.length;

let cap = 8192;
while (cap < n / 4 && cap < 4194304) cap <<= 1;
let mask = cap - 1;
let starts = new Int32Array(cap);
let lens = new Int32Array(cap);
let counts = new Int32Array(cap);
let hashA = new Int32Array(cap);
let hashB = new Int32Array(cap);
let size = 0;

function grow() {
  const oldStarts = starts, oldLens = lens, oldCounts = counts;
  const oldA = hashA, oldB = hashB, oldCap = cap;
  cap <<= 1;
  mask = cap - 1;
  starts = new Int32Array(cap);
  lens = new Int32Array(cap);
  counts = new Int32Array(cap);
  hashA = new Int32Array(cap);
  hashB = new Int32Array(cap);
  for (let i = 0; i < oldCap; i++) {
    const l = oldLens[i];
    if (l === 0) continue;
    const a = oldA[i], b = oldB[i];
    let idx = (a ^ Math.imul(b, 0x9e3779b1)) & mask;
    while (lens[idx] !== 0) idx = (idx + 1) & mask;
    starts[idx] = oldStarts[i];
    lens[idx] = l;
    counts[idx] = oldCounts[i];
    hashA[idx] = a;
    hashB[idx] = b;
  }
}

let i = 0;
while (i < n) {
  while (i < n && buf[i] < 97) i++;
  if (i >= n) break;
  const start = i;
  let a = 0x811c9dc5 | 0;
  let b = 5381;
  while (i < n) {
    const c = buf[i];
    if (c < 97) break;
    a = Math.imul(a ^ c, 16777619);
    b = Math.imul(b, 33) ^ c;
    i++;
  }
  const len = i - start;
  let idx = (a ^ Math.imul(b, 0x9e3779b1)) & mask;
  for (;;) {
    const l = lens[idx];
    if (l === 0) {
      if ((size + 1) * 10 > cap * 7) {
        grow();
        idx = (a ^ Math.imul(b, 0x9e3779b1)) & mask;
        continue;
      }
      starts[idx] = start;
      lens[idx] = len;
      counts[idx] = 1;
      hashA[idx] = a;
      hashB[idx] = b;
      size++;
      break;
    }
    if (l === len && hashA[idx] === a && hashB[idx] === b) {
      const s = starts[idx];
      let same = true;
      for (let k = 0; k < len; k++) {
        if (buf[s + k] !== buf[start + k]) { same = false; break; }
      }
      if (same) {
        counts[idx]++;
        break;
      }
    }
    idx = (idx + 1) & mask;
  }
}

function lexCmp(s1, l1, s2, l2) {
  const m = l1 < l2 ? l1 : l2;
  for (let k = 0; k < m; k++) {
    const d = buf[s1 + k] - buf[s2 + k];
    if (d !== 0) return d;
  }
  return l1 - l2;
}

const top = [];
for (let idx = 0; idx < cap; idx++) {
  const l = lens[idx];
  if (l === 0) continue;
  const cnt = counts[idx];
  if (top.length === 10) {
    const last = top[9];
    const lc = counts[last];
    if (cnt < lc) continue;
    if (cnt === lc && lexCmp(starts[idx], l, starts[last], lens[last]) > 0) continue;
  }
  let pos = top.length;
  while (pos > 0) {
    const other = top[pos - 1];
    const oc = counts[other];
    if (cnt > oc) { pos--; continue; }
    if (cnt === oc && lexCmp(starts[idx], l, starts[other], lens[other]) < 0) { pos--; continue; }
    break;
  }
  top.splice(pos, 0, idx);
  if (top.length > 10) top.length = 10;
}

let out = '';
for (let t = 0; t < top.length; t++) {
  const idx = top[t];
  out += buf.toString('ascii', starts[idx], starts[idx] + lens[idx]) + ' ' + counts[idx] + '\n';
}

if (top.length > 10) throw new Error('top-10 overflow');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, id + '.out');
fs.writeFileSync(outPath, out);
const back = fs.readFileSync(outPath, 'ascii');
const lineCount = back === '' ? 0 : back.split('\n').length - 1;
if (lineCount !== top.length) throw new Error('output line count mismatch');
