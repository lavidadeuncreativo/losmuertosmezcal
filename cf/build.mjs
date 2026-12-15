// Arma la carpeta dist/ para Cloudflare Pages a partir de site/ (la misma página que en Vercel).
// - Copia todo lo público, SIN el código del servidor (site/api), ni archivos internos.
// - Convierte las redirecciones y cabeceras de vercel.json a _redirects y _headers.
import { cpSync, rmSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const SKIP = new Set(['api', 'vercel.json', 'README.md', 'package.json', '_render.html', '.vercelignore']);
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist');
cpSync('site', 'dist', { recursive: true, filter: (src) => { const rel = src.replace(/^site\/?/, ''); return !rel || !SKIP.has(rel.split('/')[0]); } });
const v = JSON.parse(readFileSync('site/vercel.json', 'utf8'));
const conv = (s) => s.replace(/:([a-z]+)\*$/i, '*').replace(/:([a-z]+)\*/gi, '*');
const lines = []; const seen = new Set();
const key = (x) => { try { return decodeURIComponent(x); } catch (e) { return x; } };
const rules = [];
for (const r of v.redirects || []) {
  const src = conv(r.source), k = key(src); if (seen.has(k)) continue; seen.add(k);
  rules.push({ src: src === k ? src : encodeURI(k), line: `${encodeURI(k).replace(/%25/g, '%')} ${r.destination} ${r.permanent ? 301 : 302}`, splat: src.includes('*') });
}
// primero las exactas, al final las que usan comodín
for (const r of rules.filter((x) => !x.splat).concat(rules.filter((x) => x.splat))) lines.push(r.line);
// .html → sin extensión (Pages ya lo hace solo; se deja explícito para index)
lines.push('/index.html / 301');
writeFileSync('dist/_redirects', lines.join('\n') + '\n');
const h = [];
for (const blk of v.headers || []) {
  const src = blk.source.replace('(.*)', '*').replace('/(llms.txt|llms-full.txt)', '/llms.txt');
  const paths = blk.source === '/(llms.txt|llms-full.txt)' ? ['/llms.txt', '/llms-full.txt'] : [src];
  for (const p of paths) { h.push(p); for (const kv of blk.headers) h.push(`  ${kv.key}: ${kv.value}`); h.push(''); }
}
writeFileSync('dist/_headers', h.join('\n'));
console.log('dist listo:', lines.length, 'redirecciones');
