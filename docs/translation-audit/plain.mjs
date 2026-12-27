// Is a translated line plain language, half plain (a sentence with code still in it), or raw code?
// One definition for measure.mjs, so the numbers can be argued with in one place.
//
//   raw    the line has an exact-code prefix (python: html: css: js: ts: tsx: c++: head: above main: body attributes: …)
//   half   a sentence, but code syntax is left once quoted text is taken out: a call "f(x)", an operator, a list or
//          object in brackets, key=value, prop: value, a CSS selector, a template type, a leftover type word, an
//          HTML attribute passed through by its code name
//   plain  neither
//
// Names (total, user.name) are never counted against a sentence: they are the program's own words. A sentence that
// only wraps a library's dotted name ("run ctx.fillRect with …") is plain by this test; `codeName` says so, and
// measure.mjs reports how many there are, because it is the test's most generous point.

export const RAW = /^\s*(?:raw python|python|html|css|js|javascript|raw|tsx?|c\+\+|cpp|above main|outside main|head|in the head|body attributes|html attributes|doctype):/;
const IMPORT = /^\s*(?:bring in\s|include\s*[<"]|use namespace\s|(?:python|js|tsx?):\s*(?:import\s|from\s+\S+\s+import\s)|(?:c\+\+|above main):\s*#include)/;

// HTML attributes that are ordinary words, so "with rows 4" reads as English
const PLAIN_ATTR = new Set('hint tooltip no value controls min max label poster download method role rows start reversed open step span kind title props ref radius rounded autoplay loop muted'.split(' '));

/* Take quoted text out; text with {values} in it (every script language) leaves its values behind to be tested. */
function unquote(line, templates) {
  const found = [];
  const out = line.replace(/"(?:[^"\\]|\\.)*"|(?<![\w)\]])'(?:[^'\\]|\\.)*'/g, (q) => {
    if (templates && q[0] === '"') for (const m of q.matchAll(/\{([^{}"]+)\}/g)) found.push(m[1]);
    return '“”';
  });
  return { out, found };
}

const SYNTAX = [
  ['call f(x)', /[\w\])]\((?!s\))/],
  ['arrow function', /=>/],
  ['condition ? a : b', /\s\?\s|\?\?|\?\./],
  ['operator', /===?|!==?|&&|\|\||\+\+|--(?!\w)|<=|>=|<<|>>|->|::|:=|\*\*|(?:\s|^)[+*/%|^]=?\s|\s-\s|[-+*/%|&^]=|\s[<>]\s|(?:^|[\s({])[!~&*](?=[\w(])|\bif .* else\b/],
  ['spread …', /\.\.\.|(?:^|[\s,{(])\*{1,2}\w/],
  ['object or dictionary { }', /\{\s*(?:\}|[^{}]*[,:]|\s\w+\s\})/],
  ['list or index [ ]', /\[/],
  ['JSX or template type < >', /<\/?[A-Za-z][^>]*>/],
  ['name=value', /[\w\]]\s?=(?![=>])/],
  ['code word', /\b(?:lambda|instanceof|typeof|await|async \(|None|nullptr|NULL|sizeof|void|size_t|uint\d+_t|unsigned|satisfies|keyof|__\w+__)\b/],
];
const BY_KIND = {
  python: [['Python type name', /:\s*(?:\w+\[|str\b|int\b|float\b|bool\b|dict\b|list\b)|\bset [\w.]+ to (?:str|int|float|bool)\b/],
    ['tuple ( , )', /(?:^|\s)\(\s*[\w.“”-]+\s*(?:,\s*[\w.“”-]+\s*)+,?\)|\(\s*[\w.“”]+,\s*\)/]],
  cpp: [['C++ type name', /\b(?:float|(?:set|constant|giving back a) (?:long|double)|const|auto)\b|\w[*&] \w/]],
};
BY_KIND.arduino = BY_KIND.cpp;

function testScript(kind, line) {
  const why = new Set();
  const go = (text, inner) => {
    const { out, found } = unquote(text, !inner);
    for (const [name, re] of [...SYNTAX, ...(BY_KIND[kind] || [])]) if (re.test(out)) why.add(name);
    if (inner && kind === 'python' && /(?::[^:]*[\d.<>^,%]\w*|![rsa])$/.test(out)) why.add('number format in text');
    for (const f of found) go(f, true);
  };
  go(line.replace(/^\s*(?:show:|take .* from)/, (m) => (m.trim() === 'show:' ? '' : m)), false);
  if (kind === 'tsx' && /\bwith (?:aria-|data-|(?:htmlFor|tabIndex|autoComplete|defaultValue|dangerouslySetInnerHTML|srcSet|className)\b)/.test(line)) why.add('attribute by its code name');
  return [...why];
}

function testHtml(line) {
  const why = [], { out } = unquote(line, false);
  for (const m of out.matchAll(/\bwith ([a-z][\w:-]*)/g)) if (!PLAIN_ATTR.has(m[1])) { why.push('attribute by its code name'); break; }
  if (/\badd (?:an?|the) [\w-]+ element\b/.test(out)) why.push('tag by its code name');
  if (/\bwith style “”/.test(out)) why.push('CSS inside style="…"');
  if (/\brunning “”/.test(out)) why.push('JavaScript inside onclick="…"');
  return [...new Set(why)];
}

/* The parts of a Styling sentence: { subject, parts }. Commas inside brackets or quotes don't split. */
export function cssParts(line) {
  const m = line.match(/^\s*((?:style|when|before|after|on|in|the|every)\b.*?):(?:\s+(.*))?$/);
  if (!m) return { subject: line.trim(), parts: [] };
  // a selector may hold a colon of its own (a:hover): the subject ends at the first ": " outside brackets and quotes
  const t = line.trim();
  let depth = 0, q = null, cut = -1;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"') q = c; else if ('(['.includes(c)) depth++; else if (')]'.includes(c)) depth--;
    else if (c === ':' && !depth && (t[i + 1] === ' ' || i === t.length - 1)) { cut = i; break; }
  }
  const body = cut < 0 ? '' : t.slice(cut + 1).trim(), parts = [];
  let cur = '';
  depth = 0; q = null;
  for (const c of body) {
    if (q) { cur += c; if (c === q) q = null; continue; }
    if (c === '"') q = c; else if ('(['.includes(c)) depth++; else if (')]'.includes(c)) depth--;
    if (c === ',' && !depth) { parts.push(cur.trim()); cur = ''; } else cur += c;
  }
  if (cur.trim()) parts.push(cur.trim());
  // a list value ("font-family: a, b") splits too: a piece with no property of its own belongs to the raw one before
  const joined = [];
  for (const p of parts) {
    if (joined.length && /^(?:font-family|transition|grid-template|background|will-change|animation)[\w-]*:/.test(joined[joined.length - 1]) && (/^["“]/.test(p) || /^[\w-]+(?:\s[\d.]+m?s.*)?$/.test(p) && !/^(?:bold|italic|round|hidden|underlined|capitals|centred|normal)$/.test(p))) joined[joined.length - 1] += ', ' + p;
    else joined.push(p);
  }
  return { subject: cut < 0 ? t : t.slice(0, cut), parts: joined };
}
export const rawCssPart = (p) => (/^-?-?[a-z][\w-]*:\s/.test(p) ? 'property: value' : /[\w-]\(/.test(p) ? 'function value' : null);
function testCss(line) {
  const { subject, parts } = cssParts(line), why = new Set();
  if (!/^shared /.test(subject) && /(?:^|\s)[.#][A-Za-z]|[>+~[\]]|:{1,2}[a-z]|\*/.test(subject)) why.add('CSS selector');
  for (const p of parts) { const r = rawCssPart(p); if (r) why.add(r); }
  return [...why];
}

/* The lines that count, each { line, kind: 'plain' | 'half' | 'raw', why, codeName }. Left out: notes, imports (as
 * tools/coverage.mjs does) and raw lines that are only closing brackets, so a block kept as code isn't counted twice. */
export function classify(lang, text) {
  const out = [];
  let importIndent = -1;
  for (const line of text.split('\n')) {
    if (!line.trim() || /^\s*(?:note|description):/.test(line)) continue;
    const ind = line.match(/^\s*/)[0].length;
    if (importIndent >= 0 && ind > importIndent) continue;
    importIndent = -1;
    if (IMPORT.test(line)) { if (/:$/.test(line)) importIndent = ind; continue; }
    if (RAW.test(line)) {
      const code = line.replace(RAW, '').trim();
      if (/^[\])}>;,(]*$/.test(code)) continue;
      out.push({ line, kind: 'raw', why: [] });
      continue;
    }
    const why = lang === 'html' ? testHtml(line) : lang === 'css' ? testCss(line) : testScript(lang, line);
    out.push({ line, kind: why.length ? 'half' : 'plain', why, codeName: /\b(?:run|the result of|a new|a) [A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)+/.test(line) && !/^(?:html|css)$/.test(lang) });
  }
  return out;
}
