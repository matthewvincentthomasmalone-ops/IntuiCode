// Measures how completely each language is translated into plain language. See docs/translation-audit.md.
//   node docs/translation-audit/measure.mjs            the tables, the reasons, and results.json beside this file
//   node docs/translation-audit/measure.mjs --show     every translated line, marked plain / half / RAW
//   node docs/translation-audit/measure.mjs --probes   what each small example in probes.mjs says today (--table: as the report's tables)
//   add a language (css, tsx …) to look at one only (results.json is then left alone)
import path from 'node:path';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { loadEngine, loadConverter, roundTrip, toSentences, compareMany, PYTHON, ROOT } from '../../tests/helpers/engine.mjs';
import { classify, cssParts, rawCssPart, RAW } from './plain.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const LANGS = ['python', 'html', 'css', 'js', 'ts', 'tsx', 'cpp', 'arduino'];
const only = args.filter(a => LANGS.includes(a));
const langs = only.length ? only : LANGS;
const EXT = { '.py': 'python', '.html': 'html', '.css': 'css', '.js': 'js', '.jsx': 'js', '.ts': 'ts', '.tsx': 'tsx', '.cpp': 'cpp', '.ino': 'arduino' };
const walk = (d) => readdirSync(d).flatMap(n => { const f = path.join(d, n); return statSync(f).isDirectory() ? (/^(?:detect|node_modules|__pycache__)$/.test(n) ? [] : walk(f)) : EXT[path.extname(n)] && statSync(f).size ? [f] : []; });
const rel = (f) => path.relative(ROOT, f).replace(/\\/g, '/');
const read = (f) => readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const SETS = {
  audit: walk(path.join(HERE, 'samples')),
  fresh: walk(path.join(HERE, 'fresh')),   // written after the React and TypeScript fix, and measured before anything was changed for them
  repo: ['samples', 'tests/corpus', 'tests/heldout', 'tests/corpus_web', 'tests/heldout_web', 'tests/corpus_react', 'tests/heldout_react', 'tests/corpus_langs'].flatMap(d => walk(path.join(ROOT, d))),
};

const { L } = loadEngine();
const { convert, WEB, TS, CPP } = await loadConverter();

/* The page a style sheet or script belongs to gives the converter its ids and classes, as in the app. The repo's have
 * a page beside them; an audit sample is given every id and class its own code names. */
function names(file, src) {
  const page = readdirSync(path.dirname(file)).filter(n => n.endsWith('.html')).map(n => read(path.join(path.dirname(file), n))).join('\n');
  const ids = {}, groups = new Set();
  for (const m of page.matchAll(/<([a-z][\w-]*)\b[^>]*>/gi)) {
    const id = m[0].match(/\sid="([^"]+)"/), cl = m[0].match(/\sclass="([^"]+)"/);
    if (id) ids[id[1]] = m[1].toLowerCase();
    if (cl) cl[1].split(/\s+/).forEach(c => groups.add(c));
  }
  if (!page) for (const m of src.replace(/\{[^}]*\}/g, '{}').matchAll(/\.([a-z][\w-]*)/gi)) groups.add(m[1]);
  return { ids, groups: [...groups] };
}
const extraFor = (lang, file, src) => (lang === 'css' ? names(file, src)
  : lang === 'js' && /document\./.test(src) ? (({ ids, groups }) => ({ ids, groups }))(readdirSync(path.dirname(file)).some(n => n.endsWith('.html')) ? names(file, src) : { ids: {}, groups: [] })
    : lang === 'html' ? { pulled: [...src.matchAll(/(?:href|src)="([^":]+\.(?:css|js))"/g)].map(m => m[1]) }
      : lang === 'cpp' ? { path: file } : {});

/* The code the sentences make, for a second check that doesn't use the app's own comparison. */
function codeFrom(lang, text, extra) {
  const sec = { id: 'x', file: 'x', text };
  const shared = () => ({ ids: Object.fromEntries(Object.entries(extra.ids || {}).map(([k, t]) => [k, { tag: t, line: -1 }])), groups: Object.fromEntries((extra.groups || []).map(g => [g, true])), cssGroups: {}, addGroups: {} });
  if (lang === 'css') return WEB.compileCss(sec, shared()).text;
  if (lang === 'js' || lang === 'ts' || lang === 'tsx') return TS.compileTs({ ...sec, file: 'typescript' }, shared(), { lang }).text;
  return null;
}
let esbuild = null;
try { esbuild = createRequire(import.meta.url)('esbuild-wasm'); } catch (_) { /* reported as not run */ }
const squash = (lang, code) => esbuild.transformSync(code, { loader: lang === 'js' ? 'jsx' : lang, minifySyntax: true, minifyWhitespace: true, jsx: 'preserve', logLevel: 'silent', tsconfigRaw: { compilerOptions: { verbatimModuleSyntax: true } } }).code;
const PY_SAME = 'import ast,json,sys\nprint(json.dumps([ast.dump(ast.parse(a))==ast.dump(ast.parse(b)) for a,b in json.loads(sys.stdin.buffer.read())]))';

function translate(files, sources) {
  const out = [];
  const py = files.filter(f => EXT[path.extname(f)] === 'python' && langs.includes('python'));
  if (py.length) {
    const rs = roundTrip(L, py);
    const made = rs.map(r => L.compileProject({ sections: [{ id: 'main', file: 'main', text: r.sentences }] }).results.main.text);
    const p = spawnSync(PYTHON, ['-c', PY_SAME], { input: JSON.stringify(py.map((f, i) => [sources[files.indexOf(f)], made[i]])), encoding: 'utf8' });
    const second = p.status === 0 ? JSON.parse(p.stdout) : [];
    rs.forEach((r, i) => out.push({ file: py[i], lang: 'python', text: r.sentences, exact: r.same && !r.errors.length, second: second[i] ?? null }));
  }
  files.forEach((f, i) => {
    const lang = EXT[path.extname(f)], src = sources[i];
    if (lang === 'python' || !langs.includes(lang)) return;
    const extra = extraFor(lang, f, src), r = convert(lang, src, extra);
    // a file it refuses stays code in the app: every line of it counts as raw
    if (!r.ok) { out.push({ file: f, lang, refused: r.error, exact: null, second: null, text: src.split('\n').filter(l => !/^\s*(?:#include|\/\/|$)/.test(l)).map(l => 'raw: ' + l).join('\n') }); return; }
    let second = null;
    if (esbuild && /^(?:css|js|ts|tsx)$/.test(lang)) { try { second = squash(lang, src) === squash(lang, codeFrom(lang, r.text, extra)); } catch (e) { second = 'failed: ' + e.message.split('\n')[0]; } }
    out.push({ file: f, lang, text: r.text, exact: r.exact, reason: r.reason, second });
  });
  return out;
}

const pct = (n, d) => (d ? Math.round(100 * n / d) : 0);
const zero = () => ({ files: 0, lines: 0, plain: 0, half: 0, raw: 0, codeName: 0, oldWords: 0, exact: 0, notExact: [], refused: [], secondRun: 0, secondSame: 0, secondDiffers: [], why: {}, css: { plain: 0, half: 0, raw: 0 } });

const probes = args.includes('--probes');
if (probes) {
  const { PROBES } = await import('./probes.mjs');
  const everything = [...SETS.audit, ...SETS.repo].map(f => ({ lang: EXT[path.extname(f)], src: read(f) }));
  const pyP = PROBES.filter(p => p.lang === 'python');
  const pyText = pyP.length ? toSentences(pyP.map(p => p.code)) : [];
  const rows = PROBES.filter(p => langs.includes(p.lang)).map(p => {
    let text, exact;
    if (p.lang === 'python') {
      text = pyText[pyP.indexOf(p)];
      exact = compareMany([[p.code, L.compileProject({ sections: [{ id: 'main', file: 'main', text }] }).results.main.text]])[0].same;
    } else { const r = convert(p.lang, p.code, p.extra || {}); text = r.ok ? r.text : `(refused) ${r.error}`; exact = r.ok ? r.exact : null; }
    const cs = classify(p.lang, text), kind = /^\(refused/.test(text) || cs.some(c => c.kind === 'raw') ? 'raw' : cs.some(c => c.kind === 'half') ? 'half' : 'plain';
    let uses = 0, files = 0;
    for (const f of everything) if (f.lang === p.lang) { const n = (f.src.match(new RegExp(p.uses, 'gm')) || []).length; uses += n; files += n ? 1 : 0; }
    return { ...p, uses, files, kind, exact, text: text.split('\n').filter(l => l.trim() && !/^\s*(?:note:|(?:no (?:doctype|page language|title)|leave out the (?:character set|viewport setting))$)/.test(l)).join('\n') };
  });
  rows.sort((a, b) => LANGS.indexOf(a.lang) - LANGS.indexOf(b.lang) || b.uses - a.uses);
  if (args.includes('--table')) {
    const cell = (t) => t.trimEnd().split('\n').map(l => '`` ' + l.replace(/\|/g, '\\|') + ' ``').join('<br>');
    for (const l of langs) {
      console.log(`\n#### ${l}\n\n| Seen | Gap | Code | Today | Could say |\n|---|---|---|---|---|`);
      for (const r of rows.filter(x => x.lang === l && x.kind !== 'plain')) console.log(`| ${r.uses} in ${r.files} | ${r.name.replace(/\|/g, '\\|')} (${r.kind}) | ${cell(r.code)} | ${cell(r.text)} | ${r.say.replace(/\|/g, '\\|')} |`);
    }
    process.exit(0);
  }
  for (const r of rows) console.log(`\n[${r.lang}] ${r.name}: ${r.kind}${r.exact === false ? ', NOT EXACT' : ''}, seen ${r.uses} times in ${r.files} files\n${r.code.trimEnd().replace(/^/gm, '    < ')}\n${r.text.replace(/^/gm, '    > ')}`);
  process.exit(0);
}

const results = {}, detail = [];
for (const [set, files] of Object.entries(SETS)) {
  results[set] = {};
  for (const r of translate(files, files.map(read))) {
    const t = results[set][r.lang] ||= zero();
    const cs = classify(r.lang, r.text);
    if (args.includes('--show')) console.log(`\n=== ${rel(r.file)} (${r.refused ? 'REFUSED: ' + r.refused : r.exact ? 'exact' : 'NOT EXACT: ' + r.reason})\n` + cs.map(c => `${c.kind === 'raw' ? 'RAW  ' : c.kind + ' '.repeat(5 - c.kind.length)} ${c.line}${c.why.length ? '      <- ' + c.why.join('; ') : ''}`).join('\n'));
    t.files++; t.lines += cs.length;
    for (const c of cs) {
      t[c.kind]++;
      if (c.kind === 'plain' && c.codeName) t.codeName++;
      for (const w of c.why) t.why[w] = (t.why[w] || 0) + 1;
      if (r.lang === 'css') {
        if (c.kind === 'raw') t.css.raw += (c.line.replace(RAW, '').match(/[\w-]+\s*:\s*[^;{}]+;/g) || []).length;
        else for (const p of cssParts(c.line).parts) t.css[rawCssPart(p) ? 'half' : 'plain']++;
      }
    }
    if (r.refused) t.refused.push(`${rel(r.file)}: ${r.refused}`);
    else if (r.exact) t.exact++; else t.notExact.push(`${rel(r.file)}: ${r.reason || 'differs'}`);
    if (r.second !== null) { t.secondRun++; if (r.second === true) t.secondSame++; else t.secondDiffers.push(`${rel(r.file)}${typeof r.second === 'string' ? ' (' + r.second + ')' : ''}`); }
    detail.push({ set, file: rel(r.file), lang: r.lang, lines: cs.length, plain: pct(cs.filter(c => c.kind === 'plain').length, cs.length), half: pct(cs.filter(c => c.kind === 'half').length, cs.length), raw: pct(cs.filter(c => c.kind === 'raw').length, cs.length), exact: r.refused ? 'refused' : !!r.exact });
  }
}
for (const [set, by] of Object.entries(results)) {
  console.log(`\n${set === 'audit' ? 'AUDIT SAMPLES (written for this audit)' : set === 'fresh' ? 'FRESH FILES (written after the React and TypeScript fix)' : 'REPO CORPORA (samples/, tests/corpus*, tests/heldout*)'}`);
  console.log('language  files lines  plain  half   raw   not-raw  code-name  exact    second check');
  for (const l of langs) {
    const t = by[l]; if (!t) continue;
    console.log(`${l.padEnd(9)} ${String(t.files).padStart(5)} ${String(t.lines).padStart(5)}  ${String(pct(t.plain, t.lines)).padStart(4)}% ${String(pct(t.half, t.lines)).padStart(4)}% ${String(pct(t.raw, t.lines)).padStart(4)}%  ${String(pct(t.plain + t.half, t.lines)).padStart(5)}%  ${String(pct(t.codeName, t.lines)).padStart(7)}%  ${`${t.exact}/${t.files}`.padStart(6)}   ${t.secondRun ? `${t.secondSame}/${t.secondRun}` : 'not run'}`);
  }
  for (const l of langs) {
    const t = by[l]; if (!t) continue;
    console.log(`\n${l}: ${Object.entries(t.why).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') || 'no half-plain lines'}`);
    if (l === 'css') console.log(`  by property: ${t.css.plain} in words, ${t.css.half} as "property: value" or a function inside a sentence, ${t.css.raw} on raw lines`);
    for (const x of [...t.refused.map(s => 'refused ' + s), ...t.notExact.map(s => 'not exact ' + s), ...t.secondDiffers.map(s => 'second check differs ' + s)]) console.log('  ' + x);
  }
}
if (!only.length) writeFileSync(path.join(HERE, 'results.json'), JSON.stringify({ results, files: detail }, null, 1) + '\n');
