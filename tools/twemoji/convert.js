const fs = require('fs'), svgpath = require('svgpath');
const SCALE = 600 / 36;
const LIST = JSON.parse(fs.readFileSync('list.json', 'utf8'));
function attrs(tag) { const o = {}; tag.replace(/([a-zA-Z:-]+)="([^"]*)"/g, (m, k, v) => { o[k] = v; }); return o; }
function shapeToD(name, a) {
  const n = (k) => parseFloat(a[k] || 0);
  if (name === 'path') return a.d;
  if (name === 'circle' || name === 'ellipse') { const cx = n('cx'), cy = n('cy'), rx = name === 'circle' ? n('r') : n('rx'), ry = name === 'circle' ? n('r') : n('ry'); return `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`; }
  if (name === 'rect') { const x = n('x'), y = n('y'), w = n('width'), h = n('height'); return `M${x} ${y}h${w}v${h}h${-w}Z`; }
  if (name === 'polygon') return 'M' + a.points.trim().replace(/\s+/g, ' L') + 'Z';
  return null;
}
function normHex(f) { if (!f) return '#000000'; f = f.toLowerCase(); if (/^#[0-9a-f]{3}$/.test(f)) f = '#' + f[1] + f[1] + f[2] + f[2] + f[3] + f[3]; return f; }
function bbox(d) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; svgpath(d).abs().unarc().unshort().iterate((s) => { for (let i = 1; i + 1 < s.length; i += 2) { x0 = Math.min(x0, s[i]); x1 = Math.max(x1, s[i]); y0 = Math.min(y0, s[i + 1]); y1 = Math.max(y1, s[i + 1]); } if (s[0] === 'H') { x0 = Math.min(x0, s[1]); x1 = Math.max(x1, s[1]); } if (s[0] === 'V') { y0 = Math.min(y0, s[1]); y1 = Math.max(y1, s[1]); } }); return [x0, y0, x1, y1]; }
const lum = (h) => (parseInt(h.substr(1, 2), 16) * 299 + parseInt(h.substr(3, 2), 16) * 587 + parseInt(h.substr(5, 2), 16) * 114) / 1000;
let out = '/* Obrazki z Twemoji (CC BY 4.0), przetworzone automatycznie na części do kolorowania. Nie edytuj ręcznie. */\n';
const report = [], counts = {};
for (const item of LIST) {
  const src = fs.readFileSync(`src/${item.code}.svg`, 'utf8');
  const stack = [{ fill: null, tf: '' }]; let els = [];
  src.replace(/<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g, (m, close, name, rest, self) => {
    if (close) { if (name === 'g') stack.pop(); return; }
    const a = attrs(rest), top = stack[stack.length - 1];
    const fill = a.fill || top.fill, tf = (top.tf + ' ' + (a.transform || '')).trim();
    if (name === 'g') { if (!self) stack.push({ fill, tf }); return; }
    const d0 = shapeToD(name, a); if (!d0 || fill === 'none') return;
    let p = svgpath(d0); if (tf) p = p.transform(tf);
    const d = p.scale(SCALE).abs().round(1).toString();
    els.push({ d, fill: normHex(fill) });
  });
  // merge consecutive same-fill
  const merged = [];
  for (const e of els) { const l = merged[merged.length - 1]; if (l && l.fill === e.fill) l.d += ' ' + e.d; else merged.push({ ...e }); }
  const parts = merged.map((e, i) => { const b = bbox(e.d), w = b[2] - b[0], h = b[3] - b[1]; const fixed = (w * h < 3600) || lum(e.fill) > 242; return { k: 'p' + i, d: e.d, fill: e.fill, fixed }; });
  const colors = [...new Set(parts.filter((p) => !p.fixed).map((p) => p.fill))];
  const id = 'tw-' + item.code;
  out += `PICTURES[${JSON.stringify(id)}] = ${JSON.stringify({ name: item.name, topic: item.topic, vb: [600, 600], decor: [], parts: parts.map((p) => p.fixed ? { k: p.k, d: p.d, fixed: true } : { k: p.k, d: p.d }) })};\n`;
  out += `SCHEMES[${JSON.stringify(id)}] = ${JSON.stringify({ pic: id, colors, map: Object.fromEntries(parts.map((p) => [p.k, p.fill])) })};\n`;
  counts[id] = parts.filter((p) => !p.fixed).length;
  report.push(`${item.code} ${item.name}: els=${els.length} parts=${parts.length} interactive=${parts.filter((p) => !p.fixed).length} colors=${colors.length}`);
}
out += 'const IMPORTED = ' + JSON.stringify(LIST.filter((i) => i.levels !== false).map((i) => ({ id: 'tw-' + i.code, topic: i.topic, n: counts['tw-' + i.code] }))) + ';\n';
out += `IMPORTED.forEach((p) => {
  LEVELS.tap.push({ id: 't-' + p.id, scheme: p.id, theme: 'dzungla', topic: p.topic });
  // autobus, traktor i lokomotywa mają więcej części, ale mieszkają w „Moim świecie”, więc też można je malować palcem
  if ((p.n >= 3 && p.n <= 9) || ['tw-1f68c', 'tw-1f69c', 'tw-1f682'].includes(p.id)) LEVELS.paint.push({ id: 'p-' + p.id, scheme: p.id, theme: 'warsztat', topic: p.topic });
  LEVELS.free.push({ id: 'f-' + p.id, scheme: p.id, theme: 'dzungla', topic: p.topic });
});\n`;
fs.writeFileSync('../../js/pictures-twemoji.js', out);
console.log(report.join('\n')); console.log('bytes', out.length);
