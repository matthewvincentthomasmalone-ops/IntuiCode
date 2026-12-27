/* IntuaCode — sentences -> TypeScript (.ts), and React (.tsx, and JSX in JavaScript).
 *
 * Built on the JavaScript writer (lang/web_write.js, compileJs): every Mechanics sentence means here what it
 * means there. This file adds what TypeScript and React have on top, through compileJs's ext hook:
 *   - types where a name is made: set total (a number) to 0, define add using a (a number), b (a number) giving back
 *     a number, constant handle is a tool using e (a React.FormEvent)
 *   - shapes and type names: define shape Note (an interface, its parts indented under it), define type Filter as
 *     "all" or "done", bring in the type Note from "./types"
 *   - shared and main parts of a file (export, export default)
 *   - a value assumed to be a type (as)
 * Exact lines are ts: (or tsx: in a .tsx file), copied as written.
 *
 *   compileTs(sec, shared, { lang: 'ts' | 'tsx' | 'js' }) -> the same result as compileJs: { lines, info, text }
 *   typeTs(words, pos, errs) -> the TypeScript for a type said in words, or null (errs says why)
 *   ext(lang)                -> the ext object compileJs takes (also used by the website's Mechanics, for JSX)
 *
 * No DOM here.
 */
(function (root) {
  'use strict';

  const code = (s) => '`' + s + '`';
  const NAME = String.raw`[A-Za-z_$][\w$]*`;
  const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const note = (inf, s) => { if (inf && !inf.notes.includes(s)) inf.notes.push(s); };
  const err = (inf, s) => { if (inf && !inf.errs.includes(s)) inf.errs.push(s); };

  /* s with quoted text and the insides of brackets hidden (the same length), so separators are found at the top
     level only. "true or false" is one type, so its "or" is hidden too. */
  function mask(s) {
    const q = String(s).replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g, (m) => '\u0001'.repeat(m.length));
    let out = '', d = 0;
    for (const c of q) { if ('([{'.includes(c)) { out += d ? '\u0001' : c; d++; } else if (')]}'.includes(c)) { d = Math.max(0, d - 1); out += d ? '\u0001' : c; } else out += d ? '\u0001' : c; }
    return out.replace(/\btrue or false\b/g, (m) => 'x'.repeat(m.length));
  }
  /* Split s at a separator found at the top level (re: a global regex run on the masked text). */
  function topSplit(s, re) {
    const m = mask(s), out = [];
    let last = 0;
    for (const x of m.matchAll(re)) { out.push(s.slice(last, x.index)); last = x.index + x[0].length; }
    out.push(s.slice(last));
    return out.map(p => p.trim());
  }
  const topIndex = (s, re) => { const m = re.exec(mask(s)); return m ? { at: m.index, end: m.index + m[0].length } : null; };

  /* ---------- Types in words ---------- */

  const BASIC = { 'a number': 'number', text: 'string', 'true or false': 'boolean', anything: 'any', 'something unknown': 'unknown', 'an object': 'object', undefined: 'undefined', null: 'null', never: 'never', 'no value': 'void', true: 'true', false: 'false', 'a shape with no parts': '{}' };
  const LIST_OF = { numbers: 'number', text: 'string', 'true or false': 'boolean', anything: 'any' };
  const TYPE_HELP = 'Types are said like: a number, text, true or false, a list of numbers, a list of Note, a Note, text or nothing, "all" or "done", a Promise of nothing, a tool using id (text) giving back nothing.';

  // a type's TypeScript with the insides of its brackets hidden, < > too
  const topTs = (ts) => { let t = mask(ts).replace(/=>/g, '⇒'); for (let u; (u = t.replace(/<[^<>]*>/g, '')) !== t;) t = u; return t; };
  // in brackets where TypeScript would read it otherwise: (string | null)[], (() => void) | null
  const tsPart = (ts, re) => (ts != null && re.test(topTs(ts)) ? `(${ts})` : ts);
  const LOOSE = /[|&⇒]|^(?:keyof|typeof|readonly)\b/;
  const EVERY_PART = { optional: 'Partial', required: 'Required', 'read-only': 'Readonly' };
  const QUOTED_NAMES = /^(?:"[^"\\\n]*"|'[^'\\\n]*')(?:(?:,\s*|\s+and\s+)(?:"[^"\\\n]*"|'[^'\\\n]*'))*$/;

  /* The TypeScript for a type said in words. pos: 'ret' (what a tool gives back) or 'promise' (what a promise
     gives): "nothing" there is void; anywhere else it is null. A part in brackets is one type: "a list of (text or a
     number)". */
  function typeTs(words, pos, errs) {
    const w = String(words).trim();
    const fail = (why) => { if (errs) errs.push(why || `I don't know the type "${w}". ${TYPE_HELP}`); return null; };
    if (!w) return fail('Something is missing here: a type.');
    if (w[0] === '(' && closeOf(w, 0) === w.length - 1) return typeTs(w.slice(1, -1), pos, errs);
    let m;
    if (pos === 'ret' && (m = w.match(new RegExp(`^whether (${NAME}) is (.+)$`)))) { const t = typeTs(m[2], 'arg', errs); return t && `${m[1]} is ${t}`; }
    if (/^a tool\b/.test(w)) {
      const g = topIndex(w, / giving back /);
      if (!g) return fail('Say what the tool gives back, like: a tool using id (text) giving back nothing.');
      const head = w.slice(0, g.at), back = typeTs(w.slice(g.end), 'ret', errs);
      const um = head.match(/^a tool(?:\s+using\s+(.+))?$/);
      if (!um || back == null) return um ? null : fail();
      const ps = um[1] ? topSplit(um[1], /,/g).map(p => paramTs(p, errs)) : [];
      return ps.some(p => p == null) ? null : `(${ps.map(p => p.ts).join(', ')}) => ${back}`;
    }
    // "a shape with name (text) and email (text, if any)": { name: string; email?: string }
    if ((m = w.match(/^a shape with (?!no parts$)(.+)$/))) {
      const parts = topSplit(m[1], /,\s*|\s+and\s+/g).map(p => {
        const q = p.match(new RegExp(`^(read-only )?(${NAME}|"[^"\\\\]*"|'[^'\\\\]*') \\((.+)\\)$`));
        return q ? partTs(q[2], q[3], !!q[1], errs) : fail(`Say each part of the shape with its type in brackets, like: a shape with name (text) and email (text, if any). "${p}" isn't one.`);
      });
      return parts.some(p => p == null) ? null : `{ ${parts.join('; ')} }`;
    }
    // some of a type's parts: a Task without "id" and "name", a Task with only "id"
    const some = topIndex(w, / (?:without|with only) /);
    if (some && QUOTED_NAMES.test(w.slice(some.end)) && !topIndex(w.slice(0, some.at), /,| or /)) {
      const t = typeTs(w.slice(0, some.at), 'arg', errs);
      return t && `${/without/.test(w.slice(some.at, some.end)) ? 'Omit' : 'Pick'}<${t}, ${topSplit(w.slice(some.end), /,\s*|\s+and\s+/g).join(' | ')}>`;
    }
    const parts = topSplit(w, /,\s+|\s+or\s+/g);
    if (parts.length > 1) {
      const ts = parts.map(p => (p === 'nothing' ? 'null' : typeTs(p, 'union', errs)));
      if (ts.some(t => t == null)) return null;
      if (parts.some(p => /^a tool\b/.test(p))) return fail('Put the tool in brackets when it is one of several types: (a tool using id (text) giving back nothing) or nothing.');
      return ts.map(t => tsPart(t, /⇒/)).join(' | ');
    }
    if (w === 'nothing') return pos === 'ret' || pos === 'promise' ? 'void' : 'null';
    if (Object.prototype.hasOwnProperty.call(BASIC, w)) return BASIC[w];
    if (/^(["'])[^"'\\\n]*\1$/.test(w) || /^-?\d+(?:\.\d+)?$/.test(w)) return w;
    const both = topSplit(w, /\s+and also\s+/g);
    if (both.length > 1) { const ts = both.map(p => tsPart(typeTs(p, 'arg', errs), /[|⇒]/)); return ts.some(t => t == null) ? null : ts.join(' & '); }
    if ((m = w.match(/^(.+) with every part (optional|required|read-only)$/))) { const t = typeTs(m[1], 'arg', errs); return t && `${EVERY_PART[m[2]]}<${t}>`; }
    if ((m = w.match(/^a part name of (.+)$/))) { const t = typeTs(m[1], 'arg', errs); return t && 'keyof ' + tsPart(t, /[|&⇒]/); }
    if ((m = w.match(/^the type of each item in (.+)$/)) || (m = w.match(/^the type of (?:"[^"\\]*"|'[^'\\]*'|item \d+|\((?:[^()]*)\)) in (.+)$/))) {
      const t = tsPart(typeTs(m[1], 'arg', errs), LOOSE), key = w.match(/^the type of (?:item )?(["'][^"']*["']|\d+) in /);
      const some = w.match(/^the type of \(([^()]*)\) in /), names = some ? typeTs(some[1], 'arg', errs) : null;
      return t && `${t}[${some ? names : key ? key[1] : 'number'}]`;
    }
    if ((m = w.match(new RegExp(`^the type of (${NAME}(?:\\.${NAME})*)$`)))) return 'typeof ' + m[1];
    if ((m = w.match(/^a fixed list of (.+)$/))) { const ts = topSplit(m[1], /\s+then\s+/g).map(p => typeTs(p, 'arg', errs)); return ts.some(t => t == null) ? null : `[${ts.join(', ')}]`; }
    if ((m = w.match(/^a (read-only )?list of (.+)$/))) {
      const item = m[2].trim(), ro = m[1] ? 'readonly ' : '';
      if (LIST_OF[item]) return ro + LIST_OF[item] + '[]';
      if (new RegExp(`^${NAME}(?:\\.${NAME})*$`).test(item)) return ro + item + '[]';
      if (item[0] === '(' && closeOf(item, 0) === item.length - 1) { const t = typeTs(item, 'arg', errs); return t && `${ro}${tsPart(t, LOOSE)}[]`; }
      return fail(`"${item}" can't be what a list holds here: say a list of numbers, a list of text, or a list of a type's name (a list of Note). Anything longer goes in brackets: a list of (text or a number).`);
    }
    if ((m = w.match(new RegExp(`^an? (${NAME}(?:\\.${NAME})*)(?: of (.+))?$`)))) {
      if (!m[2]) return m[1];
      const args = topSplit(m[2], /\s+and\s+/g).map(a => typeTs(a, m[1] === 'Promise' ? 'promise' : 'arg', errs));
      return args.some(a => a == null) ? null : `${m[1]}<${args.join(', ')}>`;
    }
    return fail();
  }
  /* One part of a shape: its name and its type in words ("text, if any", "a method using note (a Note) giving back
     nothing") -> email?: string, save(note: Note): void. */
  function partTs(name, words, ro, errs) {
    const q = / *, *if any$/.test(words), w = words.replace(/ *, *if any$/, '').trim();
    if (/^a method\b/.test(w)) {
      if (ro) { if (errs) errs.push('A method can\'t be read-only.'); return null; }
      const t = typeTs(w.replace(/^a method/, 'a tool'), 'arg', errs), at = t == null ? -1 : closeOf(t, 0);
      return at < 0 ? null : `${name}${q ? '?' : ''}${t.slice(0, at + 1)}: ${t.slice(at + 5)}`;
    }
    const t = typeTs(w, 'arg', errs);
    return t && `${ro ? 'readonly ' : ''}${name}${q ? '?' : ''}: ${t}`;
  }
  /* "T and K (a kind of text)" (after "for any types") -> <T, K extends string>, or null. */
  function anyTs(list, errs) {
    const ts = topSplit(list, /,\s*|\s+and\s+/g).map(p => {
      const m = p.match(new RegExp(`^(${NAME})(?: \\((?:a kind of (.+?))?(?:(?:^|, )?usually (.+))?\\))?$`));
      if (!m) { if (errs) errs.push(`"${p}" isn't a name for a type. Say it like: for any type T, or for any types T and K (a kind of text).`); return null; }
      const kind = m[2] ? typeTs(m[2], 'arg', errs) : '', usual = m[3] ? typeTs(m[3], 'arg', errs) : '';
      return kind == null || usual == null ? null : `${m[1]}${kind ? ' extends ' + kind : ''}${usual ? ' = ' + usual : ''}`;
    });
    return ts.some(t => t == null) ? null : `<${ts.join(', ')}>`;
  }

  /* One input of a tool: "id", "id (text)", "name (text, if any)", "count (a number) = 1", "cb (if any)", one taken
     apart ("{ id, name } (a User)"), or one a new object keeps ("owner (a User, kept private read-only)").
     -> { name, names, ts (its TypeScript), js (as the JavaScript sentence says it), typed } or null. */
  function paramTs(item, errs) {
    const s = String(item).trim();
    const bad = (e) => { if (errs) errs.push(e); return null; };
    let name, rest, names = null;
    if (/^[{[]/.test(s)) {
      const mk = mask(s), end = mk.indexOf(s[0] === '{' ? '}' : ']');
      if (end < 0) return bad(`A bracket in "${s}" isn't closed.`);
      name = s.slice(0, end + 1); rest = s.slice(end + 1).trim();
      names = topSplit(name.slice(1, -1), /,/g).filter(Boolean).map(p => p.replace(/^\.\.\./, '').replace(/\s*=.*$/, '').replace(/^.*:\s*/, '').trim());
      if (!names.every(n => new RegExp(`^${NAME}$`).test(n))) return bad(`"${name}" isn't a list of names to take out of an input.`);
    } else {
      const m = s.match(new RegExp(`^(${NAME})\\s*(.*)$`));
      if (!m) return bad(`"${s}" isn't a name for an input.`);
      name = m[1]; rest = m[2]; names = [name];
    }
    let inner = null;
    if (rest.startsWith('(')) {
      const end = closeOf(rest, 0);
      if (end < 0) return bad(`A bracket after ${code(name)} isn't closed.`);
      inner = rest.slice(1, end); rest = rest.slice(end + 1).trim();
    }
    const dm = rest.match(/^=\s*(.+)$/);
    if (rest && !dm) return bad(`I don't understand "${rest}" after the input ${code(name)}.`);
    let type = null, q = false, more = false, kept = '';
    if (inner != null) {
      let w = inner.trim(), k;
      if ((k = w.match(/^the rest(?:\s*,\s*|$)/))) { more = true; w = w.slice(k[0].length); }   // ...inputs: all the inputs given from here on, as a list
      if ((k = w.match(/(?:^|,\s*)kept (private|protected|public)?(?: ?(read-only))?$/)) && (k[1] || k[2])) { kept = (k[1] ? k[1] + ' ' : '') + (k[2] ? 'readonly ' : ''); w = w.slice(0, k.index); }
      if ((k = w.match(/(?:^|,\s*)if any$/))) { q = true; w = w.slice(0, k.index); }
      if (w) {
        if (topIndex(w, /,/) && !topIndex(w, / or /) && !/^a (?:shape|tool)\b/.test(w) && !topIndex(w, / (?:without|with only) /)) return bad(`Say one type for ${code(name)}, in its brackets.`);
        type = typeTs(w, 'arg', errs); if (type == null) return null;
      }
    }
    if (q && dm) return bad(`${code(name)} has a value for when it's left out, so it can't also be "if any".`);
    const def = dm ? dm[1].trim() : null;
    if (more && (q || def != null)) return bad(`${code(name)} takes the rest of the inputs, so it can't be "if any" or have a value of its own.`);
    const apart = /^[{[]/.test(name), as = apart ? names.join('_') + '_' : name;
    // (js: the input as the JavaScript sentence names it, which the types then replace in the code it makes)
    return { name, names, kept, ts: `${kept}${more ? '...' : ''}${name}${q ? '?' : ''}${type ? ': ' + type : ''}${def != null ? ' = ' + def : ''}`, js: def != null ? `${as} = ${def}` : as, typed: inner != null || apart };
  }

  /* ---------- Sentences of their own ---------- */

  const EXPORT_WORD = { shared: 'export ', main: 'export default ' };
  const SPLIT_PARAMS = (s) => topSplit(s, /,/g).filter(Boolean);
  // an input with a type: a bracket straight after its name ("id (text)"); a value in brackets after = is no type
  const TYPED_PARAM = new RegExp(`^${NAME}\\s*\\(`);
  const anyTyped = (list) => SPLIT_PARAMS(list).some(p => TYPED_PARAM.test(p));

  /* What comes after a tool's name (or after "a tool"): "[ for any type T][ that finishes later][ for the whole class]
     [ using …][ giving back …]" -> { any, later, whole, list, back }, or null when there is something else. */
  function headParts(t) {
    let r = ' ' + t.trim(), m;
    const out = { any: null, later: false, whole: false, list: null, back: null };
    if (r === ' ') return out;
    const g = topIndex(r, / giving back /);
    if (g) { out.back = r.slice(g.end); r = r.slice(0, g.at); }
    const u = topIndex(r, / using /);
    if (u) { out.list = r.slice(u.end); r = r.slice(0, u.at); }
    if ((m = r.match(/ for the whole class$/i))) { out.whole = true; r = r.slice(0, m.index); }
    if ((m = r.match(/ that finishes later$/i))) { out.later = true; r = r.slice(0, m.index); }
    if ((m = r.match(/^ for any types? (.+)$/i))) { out.any = m[1]; r = ''; }
    return r.trim() ? null : out;
  }
  const JS_ONLY = 'Types are TypeScript: a JavaScript file has none. Leave out the brackets and "giving back …".';

  /* What a sentence says as plain JavaScript sentences: { s, export, typed: { kind, …, patch info } }, or null
     when it's one of them already. steps: whether it has steps under it ("a tool … giving back a number" with steps
     says the type it gives back; with none, the value). */
  function plainOf(s, typed, errs, steps) {
    let m, exp = null, t = s;
    if ((m = t.match(/^define (shared|main) (.+)$/i)) && !/^(?:shape|type|choices)\b/i.test(m[2])) { exp = m[1].toLowerCase(); t = 'define ' + m[2]; }
    else if ((m = t.match(/^shared (constant .+)$/i))) { exp = 'shared'; t = m[1]; }
    let kind = null, info = {};
    // "set total (a number) to 0", "constant name (text) is "x"": the type runs to the bracket that closes the one after the name
    const vm = t.match(new RegExp(`^(set|let|make|constant) (${NAME}) \\(`, 'i'));
    const close = vm ? closeOf(t, vm[0].length - 1) : -1;
    const after = close > 0 ? t.slice(close + 1).match(/^ (to|be|is) (.+)$/i) : null;
    const typedValue = typed && after && (/^constant$/i.test(vm[1]) ? /^is$/i.test(after[1]) : !/^is$/i.test(after[1]));
    const own = typedValue ? t.slice(vm[0].length, close) : null;
    const bare = typedValue ? `${vm[1]} ${vm[2]} ${after[1]} ${after[2]}` : t;
    const made = bare.match(/, made (?:once|again whenever (.+) changes)$/i);
    if ((m = (made ? bare.slice(0, made.index) : bare).match(new RegExp(`^(constant|set) (${NAME}) (is|to) a tool(?= |$)(.*)$`, 'i')))) {
      const h = headParts(m[4]);
      if (h && !h.whole && !/^does nothing/.test(m[4]) && (own != null || made || h.any || h.later || (h.list && anyTyped(h.list)) || (steps && h.back != null && typed))) {
        if (!typed) errs.push('Types are TypeScript: a JavaScript file has none. Leave out the brackets.');
        const ps = h.list ? SPLIT_PARAMS(h.list).map(p => paramTs(p, errs)) : [];
        if (ps.some(p => p == null)) return { s: `${m[1]} ${m[2]} ${m[3]} a tool`, exp, kind: 'bad' };
        const giving = own != null && /^giving /.test(own) ? own.slice(7) : null;
        kind = 'tool';
        info = { name: m[2], ps, any: h.any, later: h.later, own: giving == null ? own : null, back: giving != null ? giving : steps ? h.back : null, made: made ? (made[1] ? topSplit(made[1], /\s+or\s+|,\s*/g) : []) : null };
        t = `${m[1]} ${m[2]} ${m[3]} a tool${ps.length ? ' using ' + ps.map(p => p.js).join(', ') : ''}${h.back != null && !steps ? ' giving back ' + h.back : ''}`;
        return { s: t, exp, kind, ...info };
      }
    }
    if (typedValue) {
      kind = 'value'; info = { name: vm[2], type: own };
      t = bare;
    } else if ((m = t.match(new RegExp(`^define (?:(private|protected|public) )?(${NAME})(?= |$)(.*)$`, 'i'))) && !/^(?:shape|type|class|component|choices)$/i.test(m[2])) {
      const h = headParts(m[3]);
      if (h && (m[1] || h.back != null || h.any || h.later || h.whole || anyTyped(h.list || ''))) {
        if (!typed) { errs.push(JS_ONLY); }
        const ps = h.list ? SPLIT_PARAMS(h.list).map(p => paramTs(p, errs)) : [];
        if (ps.some(p => p == null)) return { s: `define ${m[2]}`, exp, kind: 'bad' };
        kind = 'fn'; info = { name: m[2], ps, back: h.back, any: h.any, later: h.later, whole: h.whole, own: m[1] ? m[1].toLowerCase() : null };
        t = `define ${m[2]}${ps.length ? ' using ' + ps.map(p => p.js).join(', ') : ''}`;
      }
    }
    if (!exp && !kind) return null;
    return { s: t, exp, kind, ...info };
  }
  /* Where the bracket opening at s[at] closes, or -1. */
  function closeOf(s, at) {
    let d = 0, q = null;
    for (let k = at; k < s.length; k++) {
      const c = s[k];
      if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'") q = c;
      else if (c === '(') d++;
      else if (c === ')' && --d === 0) return k;
    }
    return -1;
  }

  /* The lines indented under line i (blank lines inside included): the last one's index. */
  function blockEnd(lines, i) {
    const ind = lines[i].match(/^ */)[0].length;
    let j = i;
    for (let k = i + 1; k < lines.length; k++) {
      if (!lines[k].trim()) continue;
      if (lines[k].match(/^ */)[0].length <= ind) break;
      j = k;
    }
    return j;
  }

  /* JSX's settings with words of their own: [its name, the words before its value, the words after it]. */
  const PROP_WORDS = [['htmlFor', 'for ', ''], ['aria-label', 'labelled ', ' for screen readers'], ['autoComplete', 'filled in by the browser as ', ''], ['defaultValue', 'starting at ', '']];
  /* htmlFor and "name" -> for "name" (value: text in quotes, or a value in braces); null when it has no words. */
  function propPhrase(name, value) {
    if (name === 'aria-hidden' && value === '"true"') return 'hidden from screen readers';
    const p = PROP_WORDS.find(w => w[0] === name);
    return p ? p[1] + value + p[2] : null;
  }
  /* … and back: { name, value, like }. */
  function phraseProp(t) {
    if (/^hidden from screen readers$/i.test(t)) return { name: 'aria-hidden', value: '"true"' };
    for (const [name, before, after] of PROP_WORDS) if (t.toLowerCase().startsWith(before) && t.toLowerCase().endsWith(after) && /^["'{]/.test(t.slice(before.length))) return { name, value: t.slice(before.length, t.length - after.length).trim(), like: `${before}"…"${after}` };
    return null;
  }

  // lines whose steps under them are a tool of their own: its waiting is its own (see needsAsync in web_write.js)
  const OWN_BLOCK = /^\s*(?:(?:shared )?(?:constant|set) [A-Za-z_$][\w$]*(?: \(.+\))? (?:is|to) a tool\b|whenever .+ changes$|(?!(?:js|note|comment|if|otherwise)\b).*(?:^\s*give back| with|,| is| to) a tool(?: for any | that finishes later| using |$)(?!.* giving back .* (?:plus|with|of) ))/i;
  const TOOL_BLOCK = /^\s*(?:when |every |after |define |do this for each )/i;
  const REDUCER = new RegExp(`^keep (${NAME}), starting at (.+), changed by (${NAME}(?:\\.${NAME})*) with (${NAME})$`, 'i');

  // one value, with no words of its own outside brackets and quotes: x, notes[0].title, f(a, b), (the result of f)
  const oneOperand = (t) => !/\s/.test(mask(t).replace(/([([{])\u0001*(?=[)\]}])/g, '$1'));
  const bareOf = (t) => (t[0] === '(' && closeOf(t, 0) === t.length - 1 ? t.slice(1, -1) : t);
  const chain = (v) => /^[\w$]/.test(v) && !/^(?:new|await|typeof|async)\b/.test(v) && /^[\w$.?!\u0001()[\]]+$/.test(mask(v));
  const looseCode = (v) => (chain(v) || /^[[{"'`]/.test(v) && oneCode(v) ? v : `(${v})`);
  const oneCode = (v) => { const m = mask(v); return /^(?:\{\u0001*\}|\[\u0001*\]|\u0001+)$/.test(m); };
  // code something can be read from (x.name): a chain as it is, anything else in brackets
  const tightCode = (v) => { const b = v[0] === '(' && closeOf(v, 0) === v.length - 1 ? v.slice(1, -1) : v; return chain(b) || /^new [\w$.]+(?:<\S*>)?\(\u0001*\)$/.test(mask(b)) ? b : `(${b})`; };
  const inputs = (list, E) => root.IntuiWeb.splitAnd(list).map(a => bareCode(E(a))).join(', ');
  const bareCode = (v) => (v[0] === '(' && closeOf(v, 0) === v.length - 1 && !topIndex(v.slice(1, -1), /,/) ? v.slice(1, -1) : v);

  /* The words that stand for one bit of code each, wherever they are in a value: everything in x (...x), the key in k
     ([k]), an empty record ({}), x is a kind of T (instanceof), "id" is a part of x (in), the kind of x (typeof). */
  function codeWords(s, inf) {
    if (!/\b(?:everything in|key in|empty record|is a (?:kind|part) of|kind of)\b/i.test(s)) return s;
    const held = [];
    const hide = (q) => { held.push(q); return `\u0002${held.length - 1}\u0003`; };
    let t = s.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`/g, hide);
    const swap = (re, to, say) => { const was = t; t = t.replace(re, to); if (t !== was) note(inf, say); };
    swap(/([{[,]\s*)the key in ([\w$.]+)(?=\s*:)/gi, '$1[$2]', '`[name]: value` uses what `name` holds as the part\'s name.');
    swap(/([{[(,]\s*|^)everything in (?=[\w$([{\u0002])/gi, '$1...', '`...` puts in everything the other list or record holds.');
    swap(/\b(?:an )?empty record\b/gi, '{}', '`{}` is a record with nothing in it yet.');
    swap(/ is a kind of (?=[\w$(])/gi, ' instanceof ', '`instanceof` is true when the value was made from that class.');
    swap(/ is a part of (?=[\w$(])/gi, ' in ', '`"name" in x` is true when x has a part with that name.');
    swap(/(^|[^\w$])the kind of (?=[\w$(])/gi, '$1typeof ', '`typeof` says what kind of value it is, as text: "string", "number", "object"…');
    return t.replace(/\u0002(\d+)\u0003/g, (m, n) => held[+n]);
  }

  const PROMISE_STEP = [['when it works', 'then'], ['when it fails', 'catch'], ['either way', 'finally']];
  /* The calls Mechanics has no words for (after "the result of", or "run"):
       load (for a User) with "/me"                 load<User>("/me")
       res.status with 401, then json with x        res.status(401).json(x)
       focus of box.current if it is there          box.current?.focus()
     -> the code, or null when it is an ordinary call. */
  function callTs(words, x, inf, E, lined) {
    const steps = topSplit(words, /,\s+then\s+/g), CHAIN = `${NAME}(?:\\.${NAME})*`;
    let out = null, own = steps.length > 1;
    for (let k = 0; k < steps.length; k++) {
      let t = steps[k], types = '', q = false;
      const there = t.match(/ if it is there$/);
      if (there) { q = true; own = true; t = t.slice(0, there.index); }
      const w = topIndex(t, / with /), args = w ? t.slice(w.end) : null;
      let head = (w ? t.slice(0, w.at) : t).trim();
      const f = topIndex(head, / \((?=\u0001)/);
      if (f && /^ \(for /.test(head.slice(f.at)) && closeOf(head, f.at + 1) === head.length - 1) {
        const errs = [];
        types = `<${topSplit(head.slice(f.at + 6, -1), /\s+and\s+/g).map(a => typeTs(a, 'arg', errs) || 'unknown').join(', ')}>`;
        errs.forEach(e => err(inf, e));
        note(inf, `${code(types)} tells the tool which type it works with this time.`);
        head = head.slice(0, f.at); own = true;
      }
      const of = head.match(new RegExp(`^(${CHAIN}) of (.+)$`));
      const step = k ? PROMISE_STEP.find(p => p[0] === head.toLowerCase()) : null;
      const itself = k > 0 && /^itself$/i.test(head);
      if (k ? !step && !new RegExp(`^${CHAIN}$`).test(head) : of ? !oneOperand(of[2]) : !new RegExp(`^${CHAIN}$`).test(head)) return null;
      const call = `${types}(${args ? inputs(args, E) : ''})`;
      // (three calls in a row on a wide line: one a line, as Prettier has them)
      const br = k && lined && steps.length > 2 ? '\u0004' : '';
      if (k) { out += br; if (step) note(inf, '`.then` runs its tool when the promise has worked, `.catch` when it failed, `.finally` either way.'); out += itself ? call : `${q ? '?.' : '.'}${step ? step[1] : head}${call}`; }
      else if (of) { own = true; out = `${tightCode(E(of[2]))}${q ? '?.' : '.'}${of[1]}${call}`; } else out = `${head}${q ? '?.' : ''}${call}`;
      if (q) note(inf, '`?.` runs it only when what comes before it is there; otherwise nothing happens.');
    }
    return own ? out.replace(/\u0004/g, out.length > 80 ? '\n  ' : '') : null;
  }

  function ext(lang) {
    const typed = lang !== 'js';

    // (shapes, type names and "share …" make no name a sentence uses as a value)
    const OWN = /^(?:define (?:shared )?(?:shape|type|choices) |bring in the types? |share )/i;
    // React's sentences make no names these sentences learn their own way (see names)
    // (not JavaScript's "keep track of the keys" or "take x out of group y")
    const REACT_OWN = /^(?:define (?:shared |main )?component |(?:shared )?constant [\w$]+(?: \(.+\))? is a component\b|keep (?!track of )|show(?:$|:\s)|when \S+ (?:first appears|goes away)|whenever |change \S+ (?:to|from) |take (?!.+ out of group ))/i;
    const plain = (s) => {
      const t = String(s).replace(/[.:]$/, '');
      if (OWN.test(t) || REACT_OWN.test(t)) return '';
      const memo = t.match(/^(.+?), (?:worked out|made) (?:again whenever .+ changes|once)$/i);
      if (memo && / worked out /.test(t.slice(memo[1].length))) return memo[1];
      const p = plainOf(t, typed, []);
      return p ? p.s : null;
    };

    /* The parts of a shape: "id is text", "read-only created is a Date", "email is text, if any". */
    function shapeBody(c, from, to) {
      for (let k = from; k <= to; k++) {
        const raw = c.lines[k], inf = c.info[k], t = raw.trim().replace(/[.;]$/, '');
        if (!t) { c.push('', k); continue; }
        const pad = c.pad + '  ';
        let m;
        if ((m = raw.match(/^\s*(?:js|javascript|raw)\s*:\s?(.*)$/i))) { note(inf, 'Raw TypeScript: copied exactly as written.'); c.push(pad + m[1], k); continue; }
        if ((m = raw.trim().match(/^(?:note|comment)\s*:\s*(.*)$/i))) { c.push(pad + '// ' + m[1], k); continue; }
        if ((m = t.match(new RegExp(`^(read-only\\s+)?(${NAME}|"[^"\\\\]*"|'[^'\\\\]*'|any ${NAME} \\(.+?\\))\\s+is\\s+(.+?)(,\\s*if any)?$`, 'i')))) {
          const errs = [], any = m[2].match(new RegExp(`^any (${NAME}) \\((.+)\\)$`, 'i'));
          let ts;
          // any key (text) is a number: [key: string]: number
          if (any) { const kt = typeTs(any[2], 'arg', errs), vt = typeTs(m[3], 'arg', errs); ts = kt && vt && `${m[1] ? 'readonly ' : ''}[${any[1]}: ${kt}]: ${vt}`; } else ts = partTs(m[2], m[3] + (m[4] ? ', if any' : ''), !!m[1], errs);
          errs.forEach(e => err(inf, e));
          note(inf, any ? `Any part whose name is ${code(any[1])}, each with the type after the colon.` : /^a method\b/.test(m[3]) ? `${code(m[2])} is a tool the shape has: its inputs go in brackets, and what it gives back comes after the colon.` : `${code(m[2])} is one part of the shape: ${m[1] ? '`readonly` means it can\'t be changed once set; ' : ''}${m[4] ? '`?` means it can be left out; ' : ''}its type comes after the colon.`);
          c.push(`${pad}${ts == null ? `${any ? 'unknown' : m[2]}: unknown` : ts};`, k);
          continue;
        }
        err(inf, 'Each part of a shape is one line, like: id is text (or "read-only id is text", "email is text, if any").');
        c.push(pad + '// ??? ' + t, k);
      }
    }

    /* ---------- Phrase packs as values: Supabase queries, TanStack Query ---------- */

    const Q = String.raw`(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')`;
    let linedInf = null;   // the info of the line whose query goes on over the line under it (see queryOnLines)
    let linedChain = null;   // … whose Supabase query has its parts on the lines under it, a call a line (see chainOnLines)
    const SUPA =new RegExp(String.raw`^(every row of|the (${Q}) of every row of|adding (.+?) to|changing (.+?) in|adding or replacing (.+?) in|deleting from) the (${Q}) table in (${NAME})((?: .*)?)$`, 'i');
    const SUPA_NEXT = / (?:where|sorted by|at most)\s| (?:giving back the result|as a single row|as one row or none)(?=$| )/i;
    // one part of a query after its table, on a line of its own
    const SUPA_PART = new RegExp(String.raw`^(?:where ${Q} is(?: not)? \S.*|sorted by ${Q}(?: from the end| from the start)?|at most \d+|giving back the result|as a single row|as one row or none)$`, 'i');
    function packValue(s, inf, E) {
      let m;
      if (s === LINED && lined && inf === lined.inf) return lined.code(E);
      if ((m = s.match(SUPA))) {
        const [, head, cols, ins, upd, ups, table, client, mods] = m;
        const calls = [`from(${table})`];
        if (/^every row of$/i.test(head)) calls.push('select("*")');
        else if (cols) calls.push(`select(${cols})`);
        else if (ins != null) calls.push(`insert(${E(ins)})`);
        else if (upd != null) calls.push(`update(${E(upd)})`);
        else if (ups != null) calls.push(`upsert(${E(ups)})`);
        else calls.push('delete()');
        let rest = mods || '';
        const until = (r) => { const at = mask(r).search(SUPA_NEXT); return at < 0 ? r.length : at; };
        for (let guard = 0; rest.trim() && guard < 20; guard++) {
          let mm;
          if ((mm = rest.match(new RegExp(`^ where (${Q}) is( not)? `, 'i')))) { rest = rest.slice(mm[0].length); const end = until(rest); calls.push(`${mm[2] ? 'neq' : 'eq'}(${mm[1]}, ${E(rest.slice(0, end))})`); rest = rest.slice(end); continue; }
          if ((mm = rest.match(new RegExp(`^ sorted by (${Q})( from the end| from the start)?`, 'i')))) { calls.push(`order(${mm[1]}${mm[2] ? `, { ascending: ${/end/i.test(mm[2]) ? 'false' : 'true'} }` : ''})`); rest = rest.slice(mm[0].length); continue; }
          if ((mm = rest.match(/^ at most (\d+)/i))) { calls.push(`limit(${mm[1]})`); rest = rest.slice(mm[0].length); continue; }
          if ((mm = rest.match(/^ giving back the result/i))) { calls.push('select()'); rest = rest.slice(mm[0].length); continue; }
          if ((mm = rest.match(/^ as a single row/i))) { calls.push('single()'); rest = rest.slice(mm[0].length); continue; }
          if ((mm = rest.match(/^ as one row or none/i))) { calls.push('maybeSingle()'); rest = rest.slice(mm[0].length); continue; }
          err(inf, `I don't understand "${rest.trim()}" in this query. After the table: where "id" is id, sorted by "created_at" (from the end), at most 10, giving back the result, as a single row.`);
          break;
        }
        const js = client + calls.map(x => '.' + x).join('');
        note(inf, `A Supabase query: ${code(js.length > 90 ? js.slice(0, 87) + '…' : js)}. It asks the database and gives back { data, error } once it answers (so it is waited for).`);
        // (its parts on the lines under the sentence: a call a line, one step in)
        return inf && inf === linedChain ? client + calls.map(x => '\n  .' + x).join('') : js;
      }
      const lb = topIndex(s, / loaded by /);
      if ((m = s.match(/^the query (.+) loaded by (.+)$/i)) && lb) {
        note(inf, '`useQuery` loads data and keeps it: the query key names it (so it is loaded once and shared), the function loads it.');
        const key = E(s.slice('the query '.length, lb.at)), fn = E(s.slice(lb.end));
        // "loaded by …" on the line under it: one part per line, as the sentences have it
        return inf && inf === linedInf ? `useQuery({\n  queryKey: ${key},\n  queryFn: ${fn},\n})` : `useQuery({ queryKey: ${key}, queryFn: ${fn} })`;
      }
      if ((m = s.match(/^a change made by (.+)$/i))) {
        note(inf, '`useMutation` makes a change (saving, deleting…) the page can run with `.mutate(…)`.');
        return `useMutation({ mutationFn: ${E(m[1])} })`;
      }
      return null;
    }

    /* ---------- React ---------- */

    const states = new Map();   // count -> setCount, from the "keep" sentences (pass 1)
    const WEB = () => root.IntuiWeb;
    const PROPS_HELP = 'Name the props after "using", like: define component Card using title and children (and "from CardProps" for their shape).';

    /* "title (text), saving = false and children" -> { names, code: '{ title, saving = false, children }', type: the
       shape of the props whose types are said here (or null), code: over several lines when wide } */
    function propsCode(list, inf, from) {
      const items = topSplit(list, /,\s*|\s+and\s+/g).filter(Boolean);
      const names = [], code = [], types = [], errs = [];
      for (const it of items) {
        const m = it.match(new RegExp(`^(${NAME})(?:\\s+as\\s+(${NAME}))?(.*)$`));
        let rest = m ? m[3].trim() : '', inner = null;
        const end = rest[0] === '(' ? closeOf(rest, 0) : -1;
        if (end > 0) { inner = rest.slice(1, end).trim(); rest = rest.slice(end + 1).trim(); }
        const d = rest.match(/^=\s*(.+)$/);
        if (!m || (rest && !d)) { err(inf, `"${it}" isn't a prop's name. ${PROPS_HELP}`); continue; }
        names.push(m[2] || m[1]);
        if (/^the rest$/i.test(inner || '')) { code.push('...' + m[1]); continue; }
        code.push(`${m[1]}${m[2] ? ': ' + m[2] : ''}${d ? ' = ' + d[1].trim() : ''}`);
        if (inner != null) types.push(partTs(m[1], inner, false, errs) || `${m[1]}: unknown`);
      }
      errs.forEach(e => err(inf, e));
      if (types.length && !typed) err(inf, 'Types are TypeScript: a JavaScript file has none. Leave out the brackets.');
      if (types.length && from) err(inf, 'Say the props\' types in brackets, or "from" the shape that has them, not both.');
      else if (types.length && types.length < code.length) err(inf, 'Say the type of every prop, or of none of them.');
      const type = types.length ? `{ ${types.join('; ')} }` : from;
      const wide = `{\n${code.map(x => '  ' + x + (x.startsWith('...') ? '' : ',')).join('\n')}\n}${types.length ? `: {\n${types.map(x => '  ' + x + ';').join('\n')}\n}` : type ? ': ' + type : ''}`;
      return { names, code: `{ ${code.join(', ')} }`, one: `{ ${code.join(', ')} }${type ? ': ' + type : ''}`, wide, typed: types.length > 0 };
    }
    /* A component's head: "define [shared |main ]component Card[ that finishes later][ using …][ from Props][ giving back
       a T]", or the arrow kind, "[shared ]constant Card[ (a React.FC)] is a component …[, showing]". */
    function componentHead(s) {
      let m = s.match(new RegExp(`^define (?:(shared|main) )?component (${NAME})(.*)$`, 'i')), arrow = false, kind = null;
      if (!m) {
        m = s.match(new RegExp(`^(?:(shared) )?constant (${NAME})(?= )(.*)$`, 'i')); arrow = true;
        if (m && /^ \(/.test(m[3])) { const e = closeOf(m[3], 1); if (e < 0) return null; kind = m[3].slice(2, e); m[3] = m[3].slice(e + 1); }
        const is = m && m[3].match(/^ is a component(?![\w$])(.*)$/i);
        if (!is) return null;
        m[3] = is[1];
      }
      let rest = m[3], showing = false, type = null, list = null, one = null, back = null, later = false;
      // ", showing:" with what it shows under it, or after it on the same line (", showing: a paragraph saying "Hi"")
      const sh = arrow ? topIndex(rest, /,\s*showing(?::\s*|$)/i) : null;
      if (sh) { showing = true; one = rest.slice(sh.end).trim() || null; rest = rest.slice(0, sh.at); }
      const g = topIndex(rest, / giving back /);
      if (g) { back = rest.slice(g.end).trim(); rest = rest.slice(0, g.at); }
      const from = topIndex(rest, /\s+from\s+/);
      if (from) { type = rest.slice(from.end).trim(); rest = rest.slice(0, from.at); }
      const l = rest.match(/^ that finishes later(?= |$)/i);
      if (l) { later = true; rest = rest.slice(l[0].length); }
      const u = rest.match(/^\s+using\s+(.+)$/i);
      if (u) list = u[1]; else if (rest.trim()) return { bad: `I don't understand "${rest.trim()}" here. ${PROPS_HELP}` };
      return { exp: m[1] ? m[1].toLowerCase() : null, name: m[2], arrow, showing, one, type, list, kind, back, later };
    }

    /* The words for an event -> the prop's name: clicked -> onClick, "checked changes" -> onCheckedChange. */
    const EVENT_PROP = { clicked: 'onClick', 'double-clicked': 'onDoubleClick', changed: 'onChange', 'typed in': 'onInput', sent: 'onSubmit', focused: 'onFocus', unfocused: 'onBlur', hovered: 'onMouseEnter', 'a key is pressed': 'onKeyDown', 'a key is released': 'onKeyUp', scrolled: 'onScroll' };
    const eventProp = (w) => { const t = w.trim().toLowerCase(); if (EVENT_PROP[t]) return EVENT_PROP[t]; const m = t.match(/^([a-z]+(?: [a-z]+)*) changes$/); return m ? 'on' + m[1].split(' ').map(x => x[0].toUpperCase() + x.slice(1)).join('') + 'Change' : null; };

    /* One step written in place (a handler, a clean-up): change a state, show, run a tool -> its code, or null. */
    function stepCode(t, c, inf, given) {
      const E = (v) => c.E(v);
      const withName = (n, fn) => { const had = c.x.vars.has(n); c.x.vars.add(n); try { return fn(); } finally { if (!had) c.x.vars.delete(n); } };
      const run = () => {
        let m;
        if ((m = t.match(new RegExp(`^change (${NAME}) from (${NAME}) to (.+)$`, 'i')))) {
          const set = states.get(m[1]);
          if (!set) { err(inf, `${code(m[1])} isn't a state kept here ("keep ${m[1]}, starting at …"), so it can't be changed this way.`); return null; }
          note(inf, `${code(set)} with a little tool: React gives it the current ${m[1]} (here ${code(m[2])}), and keeps what it gives back.`);
          return withName(m[2], () => `${set}((${m[2]}) => ${E(m[3])})`);
        }
        if ((m = t.match(new RegExp(`^change (${NAME}) to (.+)$`, 'i')))) {
          const set = states.get(m[1]);
          if (!set) { err(inf, `${code(m[1])} isn't a state kept here ("keep ${m[1]}, starting at …"), so it can't be changed this way.`); return null; }
          note(inf, `${code(set)} changes ${code(m[1])}: React then shows the component again with the new value.`);
          return `${set}(${E(m[2])})`;
        }
        if ((m = t.match(/^show\s+(.+)$/i))) return `console.log(${WEB().splitAnd(m[1]).map(E).join(', ')})`;
        if ((m = t.match(new RegExp(`^mark the query (.+) in (${NAME}(?:\\.${NAME})*) as out of date$`, 'i')))) {
          note(inf, '`invalidateQueries` marks the query as out of date, so TanStack Query loads it again (and the page shows the new data).');
          return `${m[2]}.invalidateQueries({ queryKey: ${E(m[1])} })`;
        }
        if ((m = t.match(new RegExp(`^run (${NAME}(?:\\.${NAME})*)(?:\\s+with\\s+(.+?))?( if it is there)?$`, 'i'))) && (typed || !m[3])) return `${m[1]}${m[3] ? '?.' : ''}(${m[2] ? WEB().splitAnd(m[2]).map(E).join(', ') : ''})`;
        err(inf, 'A step written here is one of: change ‹state› to …, run ‹tool› with …, show ….');
        return null;
      };
      return given ? withName(given, run) : run();
    }

    /* The lines under a line (from..to) as a tree, by indentation. */
    function treeOf(c, from, to) {
      const root = { kids: [], ind: -1 }, st = [root];
      for (let k = from; k <= to; k++) {
        const raw = c.lines[k];
        if (!raw.trim()) continue;
        const ind = raw.match(/^ */)[0].length;
        while (st.length > 1 && ind <= st[st.length - 1].ind) st.pop();
        const n = { k, ind, raw, t: raw.trim(), kids: [] };
        st[st.length - 1].kids.push(n);
        st.push(n);
      }
      return root.kids;
    }

    /* A quoted run, "Hi {name}!" -> [{ text } | { fill }]. */
    function runPieces(q) {
      const d = q[0], body = q.slice(1, -1), out = [];
      let text = '';
      for (let k = 0; k < body.length; k++) {
        const ch = body[k];
        if (ch === '\\' && k + 1 < body.length) { text += body[++k]; continue; }
        if ((ch === '{' || ch === '}') && body[k + 1] === ch) { text += ch; k++; continue; }
        if (ch === '{') {
          let depth = 0, end = -1, qq = null;
          for (let j = k; j < body.length; j++) {
            const cj = body[j];
            if (qq) { if (cj === '\\') j++; else if (cj === qq) qq = null; continue; }
            if (cj === '"' || cj === "'") qq = cj;
            else if (cj === '{') depth++;
            else if (cj === '}' && --depth === 0) { end = j; break; }
          }
          if (end < 0) return null;
          if (text) out.push({ text }); text = '';
          out.push({ fill: body.slice(k + 1, end) });
          k = end; continue;
        }
        text += ch;
      }
      if (text) out.push({ text });
      return d === '"' || d === "'" ? out : null;
    }
    const QUOTED = /^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')$/;
    // text as JSX writes it: the characters JSX would read as something else written as character references
    const jsxTextOf = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\{/g, '&#123;').replace(/\}/g, '&#125;');
    // a value in braces at the start of s: "{a, b} rest" -> { inner: 'a, b', rest: ' rest' }
    function braced(s) {
      if (s[0] !== '{') return null;
      let depth = 0, q = null;
      for (let j = 0; j < s.length; j++) {
        const cj = s[j];
        if (q) { if (cj === '\\') j++; else if (cj === q) q = null; continue; }
        if (cj === '"' || cj === "'" || cj === '`') q = cj;
        else if (cj === '{') depth++;
        else if (cj === '}' && --depth === 0) return { inner: s.slice(1, j), rest: s.slice(j + 1) };
      }
      return null;
    }

    /* JSX from the sentences under "show:": [{ text, src }] at level 0, with c.E for values in context. */
    function jsx(c, nodes) {
      const out = [];
      // (a line inside a template literal, `…` over several lines, is its text: it keeps its own spaces, keep: true)
      let ticks = 0;
      const ind = (o) => (o.keep ? o : { ...o, d: (o.d || 0) + 1 });   // (one step further in: d, the depth, is turned into spaces at the end)
      // what is under one of these, when it is an "if … otherwise", "only if" or "for each" itself: the same without its braces
      const picked = (kids, level) => {
        const n = kids[0], two = kids.length === 2 && /^if\s/i.test(n.t) && /^otherwise$/i.test(kids[1].t);
        if (!two && !(kids.length === 1 && /^(?:only if|for each)\s/i.test(n.t))) return null;
        const o = list(kids, level).map(l => ({ ...l }));
        o[0].text = o[0].text.slice(1); o[o.length - 1].text = o[o.length - 1].text.slice(0, -1);
        return o;
      };
      // one node as lines, or as one line (inline) when it can be
      const render = (n, level) => {
        const inf = c.info[n.k], t = n.t.replace(/[.]$/, '');
        let m;
        const E = (v) => c.E(v);
        const block = (code, extra) => [{ text: code, src: n.k, ...extra }];
        if ((m = n.raw.match(/^\s*(?:js|javascript|raw)\s*:\s?(.*)$/i))) {
          note(inf, 'Raw TSX: copied exactly as written.');
          const keep = ticks % 2 === 1;
          ticks += (m[1].replace(/\\./g, '').match(/`/g) || []).length;
          return [{ text: m[1], src: n.k, raw: true, keep }, ...n.kids.flatMap(k => render(k, level))];
        }
        if ((m = n.t.match(/^(?:note|comment)\s*:\s*(.*)$/i))) return block(`{/* ${m[1]} */}`);
        if (/^a space$/i.test(t)) { note(inf, '`{" "}` is a space JSX keeps (a space at the end of a line in JSX is left out).'); return block('{" "}'); }
        if (QUOTED.test(t)) {
          const ps = runPieces(t);
          if (!ps) { err(inf, 'A { in this text isn\'t closed. A brace itself is written twice: {{ or }}.'); return block(''); }
          return [{ text: ps.map(p => (p.fill != null ? `{${E(p.fill)}}` : jsxTextOf(p.text))).join(''), src: n.k, run: ps }];
        }
        const b = braced(t);
        if (b && !b.rest.trim()) return block(`{${E(b.inner)}}`);
        const one = (kids, what) => {
          const p = picked(kids, level + 1);
          if (p) return what === 'only if' && p.length === 1 && !/^for each/i.test(kids[0].t) ? [{ ...p[0], text: `(${p[0].text})` }] : p;
          if (kids.length !== 1) { err(inf, `Put one thing under "${what}": several things go in "together".`); }
          return kids.length ? render(kids[0], level + 1) : [{ text: 'null', src: n.k }];
        };
        const wrap = (head, inner, tail) => (inner.length === 1 && !inner[0].raw ? [{ text: head + inner[0].text + tail, src: n.k }] : [{ text: head + '(', src: n.k }, ...inner.map(ind), { text: ')' + tail, src: n.k }]);
        if ((m = t.match(/^only if\s+(.+)$/i))) {
          note(inf, '`a && b` shows b only while a is true (and nothing otherwise).');
          return wrap(`{${E(m[1])} && `, one(n.kids, 'only if'), '}');
        }
        if ((m = t.match(new RegExp(`^for each (${NAME}) in (.+?)(?:,\\s*counting with (${NAME}))?$`, 'i')))) {
          note(inf, '`.map` shows one of these for each item in the list. Each needs its own key ("keyed by …"), so React can tell them apart.');
          const add = [m[1], m[3]].filter(Boolean).filter(v => !c.x.vars.has(v));
          add.forEach(v => c.x.vars.add(v));
          try { return wrap(`{${E(m[2])}.map((${m[1]}${m[3] ? ', ' + m[3] : ''}) => `, one(n.kids, 'for each'), ')}'); } finally { add.forEach(v => c.x.vars.delete(v)); }
        }
        if (/^nothing$/i.test(t)) return block('null');
        return element(n, level, inf);
      };
      // "if …" / "otherwise" pairs among siblings
      const list = (nodes, level) => {
        const lines = [];
        for (let k = 0; k < nodes.length; k++) {
          const n = nodes[k], inf = c.info[n.k];
          const m = n.t.match(/^if\s+(.+)$/i);
          if (m) {
            const nx = nodes[k + 1], other = nx && /^otherwise$/i.test(nx.t) ? nx : null;
            if (!other) err(inf, 'In what a component shows, "if …" needs an "otherwise" after it (with "nothing" under it, if it shows nothing).');
            note(inf, '`c ? a : b` shows a while c is true, b otherwise.');
            const side = (x) => (x && picked(x.kids, level + 1)) || (x && x.kids.length === 1 ? render(x.kids[0], level + 1) : (x && x.kids.length > 1 && err(c.info[x.k], 'Put one thing under it: several things go in "together".'), [{ text: 'null', src: (x || n).k }]));
            const a = side(n), b2 = side(other);
            if (a.length === 1 && b2.length === 1 && !a[0].raw && !b2[0].raw) lines.push({ text: `{${c.E(m[1])} ? ${a[0].text} : ${b2[0].text}}`, src: n.k });
            else lines.push({ text: `{${c.E(m[1])} ? (`, src: n.k }, ...a.map(ind), { text: ') : (', src: other ? other.k : n.k }, ...b2.map(ind), { text: ')}', src: n.k });
            if (other) k++;
            continue;
          }
          if (/^otherwise$/i.test(n.t)) { err(inf, '"otherwise" goes right after an "if …" at the same indent.'); continue; }
          lines.push(...render(n, level));
        }
        return lines;
      };
      /* An element line: "a button saying "Save", styled "px-4", running save when clicked", its children under it. */
      function element(n, level, inf) {
        // the settings after commas (a part that isn't a setting belongs to the one before it: "run f with a, b")
        const parts = topSplit(n.t, /,\s+/g);
        const SET = /^(?:styled\s|keyed by\s|running\s|when\s|with\s|for\s+["'{]|labelled\s|hidden from screen readers$|filled in by the browser as\s|starting at\s)/i;
        const settings = [];
        let head = parts[0];
        for (let k = 1; k < parts.length; k++) {
          if (SET.test(parts[k])) settings.push({ t: parts[k], inf, k: n.k });
          else if (settings.length) settings[settings.length - 1].t += ', ' + parts[k];
          else head += ', ' + parts[k];
        }
        // settings on lines of their own, first under it: the tag is written with one setting per line too
        let ownLines = 0;
        while (ownLines < n.kids.length && SET.test(n.kids[ownLines].t) && !n.kids[ownLines].kids.length) {
          const kn = n.kids[ownLines++];
          settings.push({ t: kn.t, inf: c.info[kn.k], k: kn.k, line: true });
        }
        const kidsOf = n.kids.slice(ownLines);
        const hm = head.match(/^(?:(?:a|an)\s+)?(.+?)(?:\s+(to|of)\s+("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'))?(?:\s+saying\s+(.+))?$/i);
        if (!hm) { err(inf, 'I don\'t recognise this. What a component shows is one thing per line: an element ("a button saying "Save""), text in quotes, {a value}, "only if …", "if …", "for each …".'); return [{ text: `{/* ??? ${n.t} */}`, src: n.k }]; }
        let word = hm[1], tag = null;
        const attrs = [];
        // react-router: a Route for "/about" showing an About
        const route = word.match(new RegExp(`^Route for ("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*') showing (?:an? ([A-Z][\\w$]*)|(\\(.+\\)))$`));
        if (route) { word = 'Route'; attrs.push(`path=${route[1]}`, `element={${route[2] ? `<${route[2]} />` : shownIn(route[3], c, n.k, inf)}}`); note(inf, `A route: at the address ${route[1]}, the router shows ${(route[2] ? code('<' + route[2] + ' />') : 'what is in the brackets')}.`); }
        // shadcn/ui: a ghost Button is <Button variant="ghost">
        const variant = word.match(new RegExp(`^([a-z][a-z-]*) ([A-Z][\\w$]*(?:\\.[\\w$]+)*)$`));
        if (variant) { word = variant[2]; attrs.push(`variant="${variant[1]}"`); note(inf, `\`variant="${variant[1]}"\` picks one of the looks ${code(variant[2])} comes in.`); }
        let comp = word.match(new RegExp(`^(${NAME}(?:\\.${NAME})*)$`));
        if (/^together$/i.test(word)) tag = '';
        else if (comp && /^[A-Z]/.test(word) && /^an?\s/i.test(head)) tag = word;
        else if ((tag = WEB().wordTag(word))) { /* an HTML element */ }
        else if ((comp = word.match(/^([a-z][\w-]*) element$/i))) tag = comp[1];
        else { err(inf, `I don't know "${word}" as something to show. Use an element's words (a block, a heading, a button…), or a component's name with a or an before it ("a Button").`); return [{ text: `{/* ??? ${n.t} */}`, src: n.k }]; }
        if (hm[2]) {
          const nm = tag === 'img' && /^of$/i.test(hm[2]) ? 'src' : tag === 'a' && /^to$/i.test(hm[2]) ? 'href' : /^[A-Z]/.test(tag) && /^to$/i.test(hm[2]) ? 'to' : null;
          if (!nm) err(inf, `"${hm[2]} …" goes with a link ("a link to "/about""), a picture ("a picture of "logo.png"") or a component's address ("a Link to "/about"").`);
          else attrs.push(`${nm}=${hm[3]}`);
        }
        const srcs = attrs.map(() => n.k);   // the sentence line each setting is said on
        const setting = (st) => {
          const inf = st.inf, t = st.t;
          let m;
          // Tailwind classes in words: styled as flexible layout, items centred, gap 2, "hover:bg-accent"
          if ((m = t.match(/^styled as\s+(.+)$/i))) {
            const errs = [], cls = tailwindClasses(m[1], errs);
            errs.forEach(e => err(inf, e));
            note(inf, `Tailwind classes, one for each style said: \`className="${cls || '…'}"\`. Tailwind turns each class into a CSS rule.`);
            attrs.push(`className="${cls || ''}"`);
            return;
          }
          if ((m = t.match(/^styled\s+(.+)$/i))) { const v = m[1].trim(), b = braced(v); attrs.push(QUOTED.test(v) ? `className=${v}` : b && !b.rest.trim() ? `className={${c.E(b.inner)}}` : (err(inf, 'Its style is text in quotes (styled "p-4 rounded"), or a value in braces (styled {…}).'), 'className=""')); return; }
          if ((m = t.match(/^keyed by\s+(.+)$/i))) { attrs.push(`key={${c.E(m[1])}}`); return; }
          if ((m = t.match(/^running\s+(.+?)\s+when\s+(.+)$/i))) { const ev = eventProp(m[2]); if (!ev) err(inf, `I don't know the event "${m[2]}".`); attrs.push(`${ev || 'onClick'}={${c.E(m[1])}}`); return; }
          if (/^when\s/i.test(t) && (m = [topIndex(t, /:\s*/)])[0]) {
            const said = t.slice(5, m[0].at).trim(), w = topIndex(said, /\s+with\s+/), ev = eventProp(w ? said.slice(0, w.at) : said), errs = [];
            const p = w ? paramTs(said.slice(w.end), errs) : null;
            errs.forEach(e => err(inf, e));
            if (p && p.typed && !typed) err(inf, 'Types are TypeScript: a JavaScript file has none.');
            if (!ev) err(inf, `I don't know the event "${w ? said.slice(0, w.at) : said}".`);
            const step = stepCode(t.slice(m[0].end).trim(), c, inf, p ? p.name : undefined), given = p ? p.ts : '';
            note(inf, `\`${ev || 'on…'}={(${given}) => …}\`: a little tool React runs ${ev ? 'each time it is ' + (w ? said.slice(0, w.at) : said) : 'then'}.`);
            attrs.push(`${ev || 'onClick'}={(${given}) => ${step == null ? 'undefined' : step}}`);
            return;
          }
          // fallback={<Spinner />}: with fallback showing a Spinner
          if ((m = t.match(/^with\s+([A-Za-z_$][\w$-]*)\s+showing\s+(.+)$/i))) { attrs.push(`${m[1]}={${shownIn(m[2], c, st.k, inf)}}`); note(inf, `${code(m[1])} is given something to show: an element, in braces.`); return; }
          const said = phraseProp(t);
          if (said) {
            const b = braced(said.value);
            note(inf, `${code(said.name)} is how JSX says this.`);
            if (QUOTED.test(said.value)) attrs.push(`${said.name}=${said.value}`);
            else if (b && !b.rest.trim()) attrs.push(`${said.name}={${c.E(b.inner)}}`);
            else { err(inf, `Say it with text in quotes or a value in braces: ${said.like}.`); attrs.push(said.name); }
            return;
          }
          if ((m = t.match(/^with everything in\s+(.+)$/i))) { attrs.push(`{...${c.E(m[1])}}`); return; }
          if ((m = t.match(/^with\s+([A-Za-z_$][\w$-]*)(?:\s+(.+))?$/i))) {
            const v = m[2] != null ? m[2].trim() : null, b = v != null ? braced(v) : null;
            if (v == null) attrs.push(m[1]);
            else if (QUOTED.test(v)) attrs.push(`${m[1]}=${v}`);
            else if (b && !b.rest.trim()) attrs.push(`${m[1]}={${c.E(b.inner)}}`);
            else { err(inf, `The value of ${code(m[1])} is text in quotes, or a value in braces: with ${m[1]} {…}.`); attrs.push(m[1]); }
          }
        };
        for (const st of settings) { setting(st); while (srcs.length < attrs.length) srcs.push(st.k); }
        if (ownLines) note(inf, 'Its settings are on lines of their own, under it: the tag has one setting per line too.');
        if (tag === '' && attrs.length) err(inf, '"together" (a fragment) takes no settings.');
        // the tag's opening: on one line, or (settings on lines of their own) "<Tag", a setting per line, then > or />
        const lined = ownLines > 0 && tag !== '';
        const opening = (end) => (lined ? [{ text: `<${tag}`, src: n.k }, ...attrs.map((a, k) => ({ text: a, src: srcs[k], d: 1 })), { text: end, src: n.k }] : [{ text: `<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}${end === '/>' ? ' />' : '>'}`, src: n.k }]);
        const open = tag === '' ? '<>' : `<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}>`, close = tag === '' ? '</>' : `</${tag}>`;
        // (a tag on several lines with the rest after its >: the last line of the opening gets it)
        const ending = (rest) => { const o = opening('>'); o[o.length - 1] = { ...o[o.length - 1], text: o[o.length - 1].text + rest }; return o; };
        // what's inside: "saying …" on the line, or the lines under it
        let kids = [];
        if (hm[4] != null) {
          const v = hm[4].trim(), b = braced(v);
          if (QUOTED.test(v)) { const ps = runPieces(v); if (!ps) err(inf, 'A { in this text isn\'t closed.'); kids = [{ text: (ps || []).map(p => (p.fill != null ? `{${c.E(p.fill)}}` : jsxTextOf(p.text))).join(''), src: n.k, run: ps || [] }]; }
          else if (b && !b.rest.trim()) kids = [{ text: `{${c.E(b.inner)}}`, src: n.k }];
          else err(inf, 'What it says is text in quotes ("Save") or a value in braces ({title}).');
          if (kidsOf.length) err(inf, 'It says something already ("saying …"), so put what goes inside it on the lines under it instead.');
          return lined ? ending(kids.map(k => k.text).join('') + close) : [{ text: open + kids.map(k => k.text).join('') + close, src: n.k }];
        }
        const inner = list(kidsOf, level + 1);
        if (!inner.length) return tag === '' ? [{ text: '<></>', src: n.k }] : opening('/>');
        // spaces at the edge of a text keep everything on one line (JSX drops them at a line's ends)
        const edge = inner.some(o => o.run && o.run.length && ((o.run[0].text != null && /^\s/.test(o.run[0].text)) || (o.run[o.run.length - 1].text != null && /\s$/.test(o.run[o.run.length - 1].text))));
        if (edge) {
          let one = '';
          for (const o of inner) one += o.raw ? '\n' + o.text : o.text;
          if (lined) { const ls = (one + close).split('\n'); return [...ending(ls[0]), ...ls.slice(1).map(l => ({ text: l, src: n.k }))]; }
          // too long for one line (past 80 columns, where Prettier breaks one): the tags on lines of their own, what's
          // inside on one line between them. (Only when what's inside starts and ends with no space: JSX drops a space
          // at the end of a line.)
          const at = (c.pad || '').length + 2 + 2 * level;
          if (!/\n/.test(one) && !/^\s|\s$/.test(one) && at + (open + one + close).length > 80) return [{ text: open, src: n.k }, { text: one, src: n.k, d: 1 }, { text: close, src: n.k }];
          return (open + one + close).split('\n').map((l, i) => ({ text: l, src: n.k }));
        }
        return [...opening('>'), ...inner.map(ind), { text: close, src: n.k }];
      }
      for (const o of list(nodes, 0)) out.push(o);
      return out;
    }

    /* The JSX under line i (to j) written as lines, pushed at the right indent. */
    function pushJsx(c, from, to, lead, tail) {
      const tree = treeOf(c, from, to);
      if (tree.filter(n => !/^(?:note|comment)\s*:|^otherwise$/i.test(n.t)).length > 1) err(c.inf, 'A component shows one thing: put several under "together", or in a block.');
      let lines = jsx(c, tree);
      // what shows only sometimes, or once for each item, given back as it is: return ready ? (…) : (…);
      const only = tree.filter(n => !/^(?:note|comment)\s*:/i.test(n.t));
      if (/^(?:if|only if|for each)\s/i.test((only[0] || {}).t || '') && lines.length && lines[0].text[0] === '{' && lines[lines.length - 1].text.endsWith('}')) {
        lines = lines.map(o => ({ ...o }));
        lines[0].text = lines[0].text.slice(1);
        const end = lines[lines.length - 1]; end.text = end.text.slice(0, -1) + tail.slice(1);
        lines[0].text = lead.slice(0, -1) + lines[0].text;
        for (const o of lines) c.push(o.keep ? o.text : c.pad + '  '.repeat(o.d || 0) + o.text, o.src);
        return;
      }
      c.push(c.pad + lead, c.i);
      for (const o of lines) c.push(o.keep ? o.text : c.pad + '  ' + '  '.repeat(o.d || 0) + o.text, o.src);
      c.push(c.pad + tail, c.i);
    }
    /* An element said inside a setting, on one line: "a Spinner", "(a block, styled "p-4")" -> <Spinner />. */
    function shownIn(words, c, k, inf) {
      const w = words[0] === '(' && closeOf(words, 0) === words.length - 1 ? words.slice(1, -1) : words;
      const lines = jsx(c, [{ k, ind: 0, raw: w, t: w, kids: [] }]);
      if (lines.length !== 1) err(inf, 'What it shows here is one element, on one line.');
      return lines.map(o => o.text).join('');
    }

    /* An element said after "show:" (or ", showing:") on its line: on one line of code when it fits on one, in
       brackets over several otherwise. */
    function oneJsx(c, words, lead, tail) {
      if (blockEnd(c.lines, c.i) > c.i) err(c.inf, 'What it shows goes after "show:" or on the lines under it, not both.');
      const lines = jsx(c, [{ k: c.i, ind: 0, raw: words, t: words, kids: [] }]);
      if (lines.length === 1 && !lines[0].raw) { c.say(lead + lines[0].text + tail); return; }
      c.push(c.pad + lead + '(', c.i);
      for (const o of lines) c.push(o.keep ? o.text : c.pad + '  ' + '  '.repeat(o.d || 0) + o.text, o.src);
      c.push(c.pad + ')' + tail, c.i);
    }

    function reactLine(s, c) {
      const inf = c.inf;
      let m;
      const h = componentHead(s);
      if (h) {
        if (h.bad) { err(inf, h.bad); return false; }
        if (h.exp === 'main' && h.arrow) err(inf, 'A component made with constant can\'t be the main part where it is made: add "share Card as the main part" after it.');
        if (c.stack.length) err(inf, 'A component is defined at the left edge, not inside a block.');
        if (h.type && !typed) err(inf, 'Types are TypeScript: a JavaScript file has none. Leave out "from …".');
        const errs = [], from = h.type ? (new RegExp(`^${NAME}(?:\\.${NAME})*$`).test(h.type) ? h.type : typeTs(h.type, 'arg', errs)) : null;
        const kindTs = h.kind ? typeTs(h.kind, 'arg', errs) : null, backTs = h.back ? typeTs(h.back, 'ret', errs) : null;
        errs.forEach(e => err(inf, e));
        if ((h.kind || h.back) && !typed) err(inf, JS_ONLY);
        if (h.type && !h.list) err(inf, `Name the props it takes from ${code(h.type)}, after "using".`);
        const pr = h.list ? propsCode(h.list, inf, from) : null;
        const exp = h.exp ? EXPORT_WORD[h.exp] : '';
        const kind = kindTs ? ': ' + kindTs : '', back = backTs ? ': ' + backTs : '', wait = typed && (h.later || waitsUnder(c)) ? 'async ' : '';
        // (props with their types said here go over several lines when the line is wider than 80, as Prettier has them)
        const width = `${exp}${wait}${h.arrow ? `const ${h.name}${kind} = ()  =>` : `function ${h.name}()`}${back} {`.length + (pr ? pr.one.length : 0);
        const params = pr ? (pr.typed && width > 80 ? pr.wide : pr.one) : '';
        note(inf, `A component is a tool that gives back what to show (JSX). React runs it again whenever its props or its state change.${pr ? ` Its props come in as one object, taken apart here: ${code(pr.code)}.` : ''}`);
        if (h.showing && h.one) { oneJsx(c, h.one, `${exp}const ${h.name}${kind} = (${params})${back} => `, ';'); return true; }
        if (h.showing) {
          const j = blockEnd(c.lines, c.i);
          pushJsx(c, c.i + 1, j, `${exp}const ${h.name}${kind} = (${params})${back} => (`, ');');
          c.skip(j);
          return true;
        }
        c.open(h.arrow ? `${exp}const ${h.name}${kind} = ${wait}(${params})${back} => {` : `${exp}${wait}function ${h.name}(${params})${back} {`, h.arrow ? '};' : '}', 'fn', { def: true });
        if (pr) pr.names.forEach(n => c.declare(n, 'const'));
        return true;
      }
      // show: an element said on the same line, given back on one line: return <p>Loading…</p>;
      if ((m = s.match(/^show:\s+(\S.*)$/i))) {
        if (!c.insideFn()) err(inf, '"show:" goes inside a component: what it shows.');
        note(inf, '`return <…>;` gives back what the component shows, written in JSX, on one line as the sentence is.');
        oneJsx(c, m[1], 'return ', ';');
        return true;
      }
      if (/^show$/i.test(s) && /:\s*$/.test(c.raw)) {
        if (!c.insideFn()) err(inf, '"show:" goes inside a component: what it shows.');
        note(inf, '`return ( … )` gives back what the component shows, written in JSX: elements like HTML, with {values} in them.');
        const j = blockEnd(c.lines, c.i);
        if (j === c.i) err(inf, 'Put what it shows on the lines under "show:", one step further in.');
        pushJsx(c, c.i + 1, j, 'return (', ');');
        c.skip(j);
        return true;
      }
      // keep cart, starting at an empty list, changed by cartReducer with dispatch (useReducer)
      if (typed && (m = s.match(REDUCER))) {
        note(inf, `\`useReducer\` keeps ${code(m[1])} between showings. ${code(m[4])} sends it a change, and ${code(m[3])} works out the new value from it.`);
        c.declare(m[1], 'const'); c.declare(m[4], 'const');
        c.say(`const [${m[1]}, ${m[4]}] = useReducer(${m[3]}, ${c.E(m[2])});`);
        return true;
      }
      // keep count, starting at 0 (and its type, and a setter with another name)
      if ((m = s.match(new RegExp(`^keep (${NAME})(?:\\s+\\((.+)\\))?,\\s+(?:starting at\\s+(.+?)|with no starting value)(?:,\\s+changed with\\s+(${NAME}))?$`, 'i'))) && !/^a$/i.test(m[1])) {
        const errs = [], t = m[2] != null ? typeTs(m[2], 'arg', errs) : null;
        errs.forEach(e => err(inf, e));
        if (m[2] != null && !typed) err(inf, 'Types are TypeScript: a JavaScript file has none.');
        const set = m[4] || states.get(m[1]) || 'set' + m[1][0].toUpperCase() + m[1].slice(1);
        note(inf, `\`useState\` keeps ${code(m[1])} between showings of the component${m[3] != null ? ', starting at the value given' : ''}. ${code(set)} changes it, and React shows the component again.`);
        c.declare(m[1], 'const'); c.declare(set, 'const');
        c.say(`const [${m[1]}, ${set}] = useState${t != null ? `<${t}>` : ''}(${m[3] != null ? c.E(m[3]) : ''});`);
        return true;
      }
      if ((m = s.match(new RegExp(`^keep a reference (${NAME})(?:\\s+\\(to\\s+(.+)\\))?(?:,\\s+starting at\\s+(.+))?$`, 'i')))) {
        const errs = [], t = m[2] != null ? typeTs(m[2], 'arg', errs) : null;
        errs.forEach(e => err(inf, e));
        note(inf, `\`useRef\` keeps ${code(m[1])} (its \`.current\`) between showings without showing the component again: often an element on the page (with ref {${m[1]}}).`);
        c.declare(m[1], 'const');
        c.say(`const ${m[1]} = useRef${t != null ? `<${t}>` : ''}(${m[3] != null ? c.E(m[3]) : ''});`);
        return true;
      }
      // effects: when Card first appears, whenever query or page changes; when Card goes away (its clean-up)
      if ((m = s.match(new RegExp(`^when (?:${NAME}|this|it) first appears$`, 'i'))) || (m = s.match(/^whenever (.+) changes$/i))) {
        const deps = m[1] && !/^when /i.test(m[0]) ? topSplit(m[1], /\s+or\s+|,\s*/g).map(d => c.E(d)) : [];
        if (!c.insideFn()) err(inf, 'An effect goes inside a component.');
        note(inf, deps.length ? `\`useEffect\` runs these steps after the component is first shown, and again whenever ${deps.map(code).join(' or ')} change${deps.length > 1 ? '' : 's'}.` : '`useEffect` with `[]` runs these steps once, after the component is first shown.');
        c.open('useEffect(() => {', `}, [${deps.join(', ')}]);`, 'fn');
        return true;
      }
      if ((m = s.match(new RegExp(`^when (?:${NAME}|this|it) goes away(?:,\\s+(.+))?$`, 'i')))) {
        const top = c.stack[c.stack.length - 1];
        if (!top || !/^useEffect\(/.test(top.head ? top.head.text.trim() : '')) err(inf, '"when … goes away" goes right inside an effect ("when … first appears", "whenever … changes").');
        note(inf, 'The function an effect gives back is its clean-up: React runs it when the component goes away (and before the effect runs again).');
        if (m[1]) { const step = stepCode(m[1].trim(), c, inf); c.say(`return () => ${step == null ? 'undefined' : step};`); return true; }
        c.open('return () => {', '};', 'fn');
        return true;
      }
      if ((m = s.match(new RegExp(`^change (${NAME}) (?:from ${NAME} )?to (.+)$`, 'i')))) {
        const step = stepCode(s, c, inf);
        c.say(`${step == null ? '' : step};`);
        return true;
      }
      // constant visible is …, worked out again whenever notes or filter changes (useMemo)
      if ((m = s.match(new RegExp(`^constant (${NAME}) is (.+?), worked out (?:again whenever (.+) changes|once)$`, 'i')))) {
        const deps = m[3] ? topSplit(m[3], /\s+or\s+|,\s*/g).map(d => c.E(d)) : [];
        note(inf, `\`useMemo\` keeps the value and works it out again only when ${deps.length ? deps.map(code).join(' or ') + ' change' : 'the component first appears'}, not every time the component is shown.`);
        if (c.known(m[1])) err(inf, `${code(m[1])} already exists here, so it can't be made again.`);
        c.declare(m[1], 'const');
        const v = c.E(m[2]);
        c.say(`const ${m[1]} = useMemo(() => ${/^\{/.test(v) ? `(${v})` : v}, [${deps.join(', ')}]);`);
        return true;
      }
      // take toast from the result of useToast: const { toast } = useToast(); "data as notes (or an empty list)" is
      // data: notes = []; "wait for …, and take data and error from it" waits first
      const take = (list, value, wait) => {
        const parts = [];
        for (const it of topSplit(list, /,\s*|\s+and\s+/g)) {
          const all = typed ? it.match(new RegExp(`^(${NAME}) \\(the rest\\)$`, 'i')) : null;
          if (all) { parts.push('...' + all[1]); c.declare(all[1], 'const'); continue; }
          const q = it.match(new RegExp(`^(${NAME})(?:\\s+as\\s+(${NAME}))?(?:\\s+\\(or\\s+(.+)\\))?$`, 'i'));
          if (!q) { err(inf, 'Name each part to take, like: take data and error from …, or "data as notes (or an empty list)".'); continue; }
          const d = q[3] != null ? ' = ' + c.E(q[3]) : '';
          parts.push(q[2] ? `${q[1]}: ${q[2]}${d}` : `${q[1]}${d}`);
          c.declare(q[2] || q[1], 'const');
        }
        note(inf, `\`const { ${parts.join(', ')} } = …\` takes those parts out of the object, each as a name of its own` + (parts.some(p => /:/.test(p)) ? ' (`data: notes` names the part data notes here)' : '') + (parts.some(p => / = /.test(p)) ? '; `= …` is its value when the object has none' : '') + '.');
        c.say(`const { ${parts.join(', ')} } = ${wait ? 'await ' : ''}${c.E(value)};`);
        return true;
      };
      if ((m = s.match(/^wait for\s+(.+?),?\s+and take\s+(.+)\s+from it$/i))) { if (!c.insideFn()) err(inf, '"wait for" only works inside a block that runs later: "when …", "every …" or "define …".'); return take(m[2], m[1], true); }
      // take value and setValue in order from …: const [value, setValue] = …
      if (typed && (m = s.match(/^take\s+(.+?)\s+in order from\s+(.+)$/i))) {
        const names = topSplit(m[1], /,\s*|\s+and\s+/g);
        if (!names.every(n => new RegExp(`^${NAME}$`).test(n))) err(inf, 'Name what to take, in order, like: take value and setValue in order from the result of useStored.');
        names.forEach(n => c.declare(n, 'const'));
        note(inf, `\`const [${names.join(', ')}] = …\` takes the first items of the list, each as a name of its own.`);
        c.say(`const [${names.join(', ')}] = ${c.E(m[2])};`);
        return true;
      }
      if ((m = s.match(/^take\s+(.+?)\s+from\s+(.+)$/i)) && !/\bout of group\b/i.test(s)) return take(m[1], m[2], false);
      // fail with a new RangeError with "…": an error of its own kind
      if (typed && (m = s.match(/^fail with\s+(an? new\s+.+)$/i))) {
        note(inf, '`throw` stops with this error: whoever ran this can catch it with "try" and "if it fails".');
        c.say(`throw ${c.E(m[1])};`);
        return true;
      }
      // throw error: an error there already, passed on as it is
      if ((m = s.match(/^fail with\s+(.+)\s+as it is$/i))) {
        note(inf, '`throw` stops with this error, passed on as it is: whoever ran this can catch it with "try" and "if it fails".');
        c.say(`throw ${c.E(m[1])};`);
        return true;
      }
      // the app's start: show an App in the element called "root" (React DOM)
      if ((m = s.match(/^show an? ([A-Z][\w$]*) in\s+(.+)$/))) {
        note(inf, `\`createRoot(…).render(<${m[1]} />)\` starts React: it shows ${code('<' + m[1] + ' />')} in that element of the page, and keeps it up to date.`);
        c.say(`createRoot(${c.E(m[2])}).render(<${m[1]} />);`);
        return true;
      }
      // TanStack Query: mark the query ["notes"] in queryClient as out of date
      if (/^mark the query\s/i.test(s)) { const step = stepCode(s, c, inf); c.say(`${step == null ? '' : step};`); return true; }
      // give back a change made by addNote, with "when it works" (and "when it fails") under it (useMutation)
      if ((m = s.match(/^give back a change made by\s+(.+)$/i)) && blockEnd(c.lines, c.i) > c.i) {
        note(inf, '`useMutation` makes a change (saving, deleting…) the page can run with `.mutate(…)`. Under it: what to do when it works, or fails.');
        c.open('return useMutation({', '});', 'mutation');
        c.push(c.pad + '  ' + `mutationFn: ${c.E(m[1])},`, c.i);
        return true;
      }
      if ((m = s.match(/^when it (works|fails)(?:,\s+(.+))?$/i))) {
        const top = c.stack[c.stack.length - 1], key = /works/i.test(m[1]) ? 'onSuccess' : 'onError';
        if (!top || top.kind !== 'mutation') err(inf, `"when it ${m[1]}" goes right under "give back a change made by …".`);
        note(inf, `\`${key}\` runs when the change ${/works/i.test(m[1]) ? 'has worked' : 'has failed'}.`);
        if (m[2]) { const step = stepCode(m[2].trim(), c, inf); c.say(`${key}: () => ${step == null ? 'undefined' : step},`); return true; }
        c.open(`${key}: () => {`, '},', 'fn');
        return true;
      }
      const top = c.stack[c.stack.length - 1];
      if (top && top.kind === 'mutation') { err(inf, 'Under "give back a change made by …" go "when it works" and "when it fails", with their steps under them.'); c.say(`// ??? ${s}`); return true; }
      return undefined;
    }

    /* A sentence whose last value is a TanStack query, with what loads it on the line under it:
         take data and isLoading from the query ["notes"]
             loaded by fetchNotes
       is that sentence with "loaded by fetchNotes" at its end, and its code is one part per line. -> the sentence
       joined up, or null. */
    function queryOnLines(s, c) {
      const j = blockEnd(c.lines, c.i);
      if (j === c.i || !/\bthe query\b/i.test(s)) return null;
      const under = [];
      for (let k = c.i + 1; k <= j; k++) if (c.lines[k].trim()) under.push(k);
      const m = under.length === 1 ? c.lines[under[0]].trim().replace(/[.]$/, '').match(/^loaded by\s+(.+)$/i) : null;
      if (!m) return null;
      const mk = mask(s);
      let at = -1;
      for (const x of mk.matchAll(/(?:^| )the query (?=\S)/gi)) at = x.index;
      if (at < 0 || / loaded by /i.test(mk.slice(at))) return null;
      note(c.info[under[0]], 'What loads the query, on a line of its own: the code has each part of the query on a line of its own too.');
      c.skip(j);
      linedInf = c.inf;
      return `${s} loaded by ${m[1]}`;
    }

    /* The lines under this one, one after another, each one step in with nothing under it: { ks, j } (their
       indexes, the last one), or null. (Exact code and notes are lines of their own; "description: …" is a part
       here, as in toast's { title, description }: a tool's description only goes right under its "define".) */
    function linesUnder(c) {
      const j = blockEnd(c.lines, c.i), ks = [];
      for (let k = c.i + 1; k <= j; k++) { if (!c.lines[k].trim()) return null; ks.push(k); }
      if (!ks.length) return null;
      const ind = c.lines[ks[0]].match(/^ */)[0].length;
      return ks.every(k => c.lines[k].match(/^ */)[0].length === ind && !/^\s*(?:js|javascript|raw|note|comment)\s*:/i.test(c.lines[k])) ? { ks, j } : null;
    }

    /* bring in from "@/components/ui/card":
           Card
           CardContent
       is import { one name per line } from "…": a name (or "a as b", "the type Note") a line. */
    const ITEM = new RegExp(`^(the type )?(${NAME})(?: as (${NAME}))?$`, 'i');
    function importOnLines(s, c) {
      const m = s.match(new RegExp(String.raw`^bring in from (${Q})$`, 'i'));
      if (!m) return null;
      const u = linesUnder(c), inf = c.inf;
      if (c.stack.length) err(inf, '"bring in" goes at the left edge, near the top.');
      if (!u) { err(inf, 'Put the names to bring in on the lines under it, one per line, one step further in.'); c.say(`import {} from ${m[1]};`); return true; }
      note(inf, '`import { … }` brings in what another file shares, by name: here one name per line, as the sentences have them.');
      c.say('import {');
      for (const k of u.ks) {
        const q = c.lines[k].trim().match(ITEM);
        if (!q) { err(c.info[k], 'Name one thing to bring in on each line: a name, "a as b", or "the type Note".'); c.push(c.pad + '  // ??? ' + c.lines[k].trim(), k); continue; }
        if (q[1] && !typed) err(c.info[k], 'Types are TypeScript: a JavaScript file brings in none.');
        if (!q[1]) { c.declare(q[3] || q[2], 'const'); c.x.vars.add(q[3] || q[2]); }
        note(c.info[k], `${code(q[2])}${q[3] ? `, named ${code(q[3])} here` : ''}${q[1] ? ' (a type)' : ''}, brought in on a line of its own.`);
        c.push(`${c.pad}  ${q[1] ? 'type ' : ''}${q[2]}${q[3] ? ' as ' + q[3] : ''},`, k);
      }
      c.say(`} from ${m[1]};`);
      c.skip(u.j);
      return true;
    }

    /* A call's inputs, or the parts of the record it is given last, on the lines under its sentence:
         run console.error with:           run toast with:              wait for fetch with "/api" and:
             "Not found:"                      title: "Saved"               method: "POST"
             path                              variant: "destructive"       body: note as JSON text
       is the sentence with them in place of the colon, and its code has them a line each:
       console.error(\n  "Not found:",\n  path\n) and toast({\n  title: "Saved",\n  variant: "destructive",\n}).
       -> the sentence joined up (LINED standing for what is under it, which packValue writes), or null. */
    const LINED = '⟪under⟫';
    let lined = null;   // { inf, code(E) }: the value written over the lines under its sentence
    const PART = new RegExp(String.raw`^(${NAME}|${Q}|\d+):\s+(\S.*)$`);
    function partsOnLines(s, c) {
      const m = s.match(/^(.*\S)\s+(with|and)$/i);
      if (!m || !/:\s*$/.test(c.raw)) return null;
      const u = linesUnder(c);
      if (!u) return null;
      const said = u.ks.map(k => c.lines[k].trim()), pairs = said.map(t => t.match(PART) || (typed ? t.match(/^(the key in [\w$.]+):\s+(\S.*)$/i) : null)), all = said.map(t => typed && /^everything in \S/i.test(t));
      const record = pairs.some(Boolean) || all.some(Boolean), inf = c.inf;
      if (record && said.some((t, k) => !pairs[k] && !all[k] && !new RegExp(`^${NAME}$`).test(t))) {
        err(inf, 'Under "with:" go its inputs, one per line, or the parts of a record (name: value), one per line, not both.');
        return null;
      }
      if (!record && /^and$/i.test(m[2])) { err(inf, 'Under "… and:" go the parts of a record, one per line, like: title: "Saved".'); return null; }
      c.skip(u.j);
      if (record) {
        note(inf, 'The last thing it is given is a record (`{ … }`), its parts on the lines under it: the code has a part per line too.');
        u.ks.forEach(k => note(c.info[k], 'One part of the record: its name, then its value.'));
        lined = { inf, code: (E) => `{\n${said.map((t, k) => `  ${pairs[k] ? `${/^the key in /i.test(pairs[k][1]) ? `[${pairs[k][1].slice(11)}]` : pairs[k][1]}: ${E(pairs[k][2])}` : all[k] ? '...' + E(t.slice(14)) : t},`).join('\n')}\n}` };
        return /^with$/i.test(m[2]) ? `${m[1]} with ${LINED}` : `${m[1]}, ${LINED}`;
      }
      note(inf, 'What it is given, one per line under it: the code has each on a line of its own too.');
      u.ks.forEach(k => note(c.info[k], 'One of the things it is given.'));
      lined = { inf, code: (E) => `\n${said.map(t => '  ' + E(t)).join(',\n')}\n` };
      return `${m[1]} with ${LINED}`;
    }

    /* A Supabase query with its parts after the table on the lines under it, one per line:
         wait for every row of the "notes" table in supabase, and take data and error from it
             sorted by "created_at" from the end
       is the sentence with them after the table, and its code is one call per line:
       supabase\n  .from("notes")\n  .select("*")\n  .order(…). -> the sentence joined up, or null. */
    function chainOnLines(s, c) {
      const u = linesUnder(c);
      if (!u) return null;
      const parts = u.ks.map(k => c.lines[k].trim().replace(/[.]$/, ''));
      if (!parts.every(p => SUPA_PART.test(p))) return null;
      const mk = mask(s);
      let at = -1;
      for (const x of mk.matchAll(new RegExp(`(?:^| )the \u0001+ table in ${NAME}`, 'g'))) at = x.index + x[0].length;
      if (at < 0 || mask(s.slice(at)).search(SUPA_NEXT) === 0) return null;
      note(c.inf, 'A query with its parts on the lines under it: the code has each of its calls on a line of its own.');
      u.ks.forEach(k => note(c.info[k], 'One part of the query, on a line of its own: one call in the code.'));
      c.skip(u.j);
      linedChain = c.inf;
      return `${s.slice(0, at)} ${parts.join(' ')}${s.slice(at)}`;
    }

    function line(s0, c) {
      const own = importOnLines(s0, c);
      if (own) return own;
      const joined = queryOnLines(s0, c) || partsOnLines(s0, c) || chainOnLines(s0, c), s = joined || s0;
      const r = lineOf(s, c);
      // (a sentence these sentences write: the joined one)
      return joined && r === false ? { s } : r;
    }

    /* A class with types, and what goes right inside one: its own values, how a new one is made, values worked out
       when they are read or set. (Its tools are "define …", as in Mechanics.) */
    const CLASS = new RegExp(`^define (?:(shared|main) )?class (${NAME})(?: for any types? (.+?))?(?: based on (${NAME}(?:\\.${NAME})*)(?: \\(for (.+?)\\))?)?(?: following (.+))?$`, 'i');
    const FIELD = new RegExp(`^keep (?:(private|protected|public) )?(read-only )?(${NAME})(?= |,|$)(.*)$`, 'i');
    const MADE_WITH = new RegExp(`^when (?:a )?new (${NAME}) is (?:made|created)(?: (?:with|using) (.+))?$`, 'i');
    const PROPERTY = new RegExp(`^when (?:(private|protected|public) )?(${NAME}) is (read|set)( for the whole class)?(?: (to|giving back) (.+))?$`, 'i');
    function classLine(s, c) {
      const inf = c.inf, errs = [], top = c.stack[c.stack.length - 1], inClass = top && top.kind === 'class';
      const done = () => { errs.forEach(e => err(inf, e)); return true; };
      let m;
      if ((m = s.match(CLASS))) {
        if (c.stack.length) err(inf, 'A class is defined at the left edge, not inside a block.');
        const any = m[3] ? anyTs(m[3], errs) || '' : '', base = m[5] ? topSplit(m[5], /\s+and\s+/g).map(t => typeTs(t, 'arg', errs) || 'unknown') : [];
        const does = m[6] ? topSplit(m[6], /,\s*|\s+and\s+/g).map(b => baseTs(b, errs)) : [];
        note(inf, `A class is a blueprint for objects: each one made from it ("a new ${m[2]}") keeps its own values, \`this.…\`, and can use the tools defined inside it.${m[4] ? ` It builds on ${code(m[4])} (\`extends\`).` : ''}${does.length ? ' `implements` has TypeScript check it has every part of the shapes named.' : ''}`);
        c.declare(m[2], 'let');
        c.open(`${m[1] ? EXPORT_WORD[m[1].toLowerCase()] : ''}class ${m[2]}${any}${m[4] ? ` extends ${m[4]}${base.length ? `<${base.join(', ')}>` : ''}` : ''}${does.length ? ' implements ' + does.join(', ') : ''} {`, '}', 'class', { cls: m[2] });
        return done();
      }
      if ((m = s.match(/^set up the base class(?: with (.+))?$/i))) {
        note(inf, '`super(…)` sets up the part of the object that comes from the class this one is based on. It goes first.');
        c.say(`super(${m[1] ? inputs(m[1], (v) => c.E(v)) : ''});`);
        return true;
      }
      if (!inClass) return undefined;
      if ((m = s.match(FIELD))) {
        let rest = m[4].trim(), type = '', q = false, whole = false;
        if (rest[0] === '(') {
          const e = closeOf(rest, 0), p = e < 0 ? null : paramTs(`${m[3]} ${rest.slice(0, e + 1)}`, errs);
          if (e < 0) errs.push(`A bracket after ${code(m[3])} isn't closed.`);
          type = p ? p.ts.slice(m[3].length) : ''; q = /^\?/.test(type); rest = e < 0 ? '' : rest.slice(e + 1).trim();
        }
        if (/^for the whole class(?=,|$)/i.test(rest)) { whole = true; rest = rest.slice('for the whole class'.length).trim(); }
        const v = rest.match(/^,\s*starting at\s+(.+)$/i);
        if (rest && !v) errs.push(`I don't understand "${rest}" here. A class's own value is said like: keep private items (a list of Note), starting at an empty list.`);
        note(inf, `${code(m[3])} is a value each ${top.cls} keeps, used inside as ${code('this.' + m[3])}.${m[1] && /^private$/i.test(m[1]) ? ' `private`: only this class can use it.' : ''}${m[2] ? ' `readonly`: it can\'t be changed once set.' : ''}${whole ? ` \`static\`: one for the whole class, used as ${code(top.cls + '.' + m[3])}.` : ''}`);
        c.say(`${m[1] ? m[1].toLowerCase() + ' ' : ''}${whole ? 'static ' : ''}${m[2] ? 'readonly ' : ''}${m[3]}${type}${v ? ' = ' + c.E(v[1]) : ''};`);
        return done();
      }
      if ((m = s.match(MADE_WITH))) {
        if (m[1] !== top.cls) err(inf, `This is inside the class ${code(top.cls)}, so it's "when a new ${top.cls} is made".`);
        const ps = m[2] ? SPLIT_PARAMS(m[2]).map(p => paramTs(p, errs)).filter(Boolean) : [];
        note(inf, '`constructor` runs each time a new object is made, and sets up its values (`this.…`).' + (ps.some(p => p.kept) ? ' An input "kept private" (or public, or read-only) is stored on the object too, under its own name.' : ''));
        const one = `constructor(${ps.map(p => p.ts).join(', ')}) {`;
        // (an input to keep: one per line, as Prettier has them, when there are several)
        c.open(ps.length > 1 && (ps.some(p => p.kept) || c.pad.length + one.length > 80) ? `constructor(\n${ps.map(p => '  ' + p.ts).join(',\n')},\n) {` : one, '}', 'fn', { def: true });
        ps.forEach(p => p.names.forEach(n => c.declare(n)));
        return done();
      }
      if ((m = s.match(PROPERTY))) {
        const read = /^read$/i.test(m[3]);
        if (m[6] && read !== /^giving back$/i.test(m[5])) errs.push(read ? 'Say what it gives back, like: when total is read giving back a number.' : 'Name the value it is set to, like: when limit is set to value (a number).');
        const p = !read && m[6] ? paramTs(m[6], errs) : null, back = read && m[6] ? typeTs(m[6], 'ret', errs) : null;
        if (!read && !m[6]) errs.push('Name the value it is set to, like: when limit is set to value (a number).');
        note(inf, read ? `\`get\` works ${code(m[2])} out each time it is read, like any other part: ${code('store.' + m[2])}, with no brackets.` : `\`set\` runs these steps each time ${code(m[2])} is given a value.`);
        c.open(`${m[1] ? m[1].toLowerCase() + ' ' : ''}${m[4] ? 'static ' : ''}${read ? `get ${m[2]}()${back ? ': ' + back : ''}` : `set ${m[2]}(${p ? p.ts : 'value'})`} {`, '}', 'fn', { def: true });
        if (p) p.names.forEach(n => c.declare(n));
        return done();
      }
      return undefined;
    }

    /* define shared choices Priority, with "Low" or "Medium is 5" a line under it: an enum. */
    function choicesLine(s, c) {
      const m = s.match(new RegExp(`^define (?:(shared) )?choices (${NAME})$`, 'i'));
      if (!m) return undefined;
      if (c.stack.length) err(c.inf, 'Choices are defined at the left edge, not inside a block.');
      const j = blockEnd(c.lines, c.i);
      if (j === c.i) err(c.inf, 'Put the choices on the lines under it, one per line, one step further in.');
      note(c.inf, `\`enum\` names a set of choices, used as ${code(m[2] + '.…')}. Each stands for a number counting from 0, unless it says its own value.`);
      c.declare(m[2], 'const');
      c.say(`${m[1] ? 'export ' : ''}enum ${m[2]} {`);
      for (let k = c.i + 1; k <= j; k++) {
        const raw = c.lines[k], inf = c.info[k], t = raw.trim().replace(/[.,;]$/, '');
        let q;
        if (!t) c.push('', k);
        else if ((q = raw.match(/^\s*(?:js|javascript|raw)\s*:\s?(.*)$/i))) c.push(c.pad + '  ' + q[1], k);
        else if ((q = raw.trim().match(/^(?:note|comment)\s*:\s*(.*)$/i))) c.push(c.pad + '  // ' + q[1], k);
        else if ((q = t.match(new RegExp(`^(${NAME})(?: is (.+))?$`)))) { note(inf, `One of the choices: ${code(m[2] + '.' + q[1])}.`); c.push(`${c.pad}  ${q[1]}${q[2] ? ' = ' + c.E(q[2]) : ''},`, k); } else { err(inf, 'Each choice is one line: a name (Low), or a name and its value (High is "high").'); c.push(c.pad + '  // ??? ' + t, k); }
      }
      c.push(c.pad + '}', c.i);
      c.skip(j);
      return true;
    }

    /* Steps with a type, or a value taken apart: "set found (a Note or undefined) with no value yet", "for each [key,
       value] in …", "if it fails as err (something unknown)". */
    function stepLine(s, c) {
      const errs = [];
      let m;
      if ((m = s.match(new RegExp(`^set (${NAME})(?: \\((.+)\\))? with no value yet$`, 'i')))) {
        const t = m[2] ? typeTs(m[2], 'arg', errs) || 'unknown' : '';
        errs.forEach(e => err(c.inf, e));
        if (c.known(m[1])) err(c.inf, `${code(m[1])} already exists here, so it can't be made again.`);
        c.declare(m[1], 'let');
        note(c.inf, `\`let\` makes the name ${code(m[1])} now; it gets its value later (until then it is \`undefined\`).`);
        c.say(`let ${m[1]}${t ? ': ' + t : ''};`);
        return true;
      }
      if ((m = s.match(/^for each ([[{].*[\]}]) in (.+)$/i)) && mask(m[1]).search(/[\]}]/) === m[1].length - 1) {
        const p = paramTs(m[1], errs);
        errs.forEach(e => err(c.inf, e));
        note(c.inf, '`for … of` goes through the items one at a time, taking each one apart into these names.');
        c.open(`for (const ${m[1]} of ${c.E(m[2])}) {`, '}', 'loop');
        if (p) p.names.forEach(n => c.declare(n, 'const'));
        return true;
      }
      if ((m = s.match(new RegExp(`^((?:if|when) (?:it|that|this) fails as (${NAME})) \\((.+)\\)$`, 'i')))) {
        const t = typeTs(m[3], 'arg', errs) || 'unknown';
        errs.forEach(e => err(c.inf, e));
        return { s: m[1], patch: (out, at) => { for (let k = at; k < out.length; k++) if (out[k].text.includes(`catch (${m[2]})`)) { out[k].text = out[k].text.replace(`catch (${m[2]})`, () => `catch (${m[2]}: ${t})`); break; } } };
      }
      return undefined;
    }

    /* The calls Mechanics has no words for, run as a step: "run res.status with 401, then json with x",
       "run load (for a User) with id", "run focus of box.current if it is there", "wait for the result of …" */
    function callLine(s, c) {
      const m = s.match(/^(run|wait for the result of)\s+(.+)$/i);
      if (!m) return undefined;
      const v = callTs(m[2], c.x, c.inf, (t) => c.E(t), true);
      if (v == null) return undefined;
      if (/^wait/i.test(m[1]) && !c.insideFn() && c.stack.length) err(c.inf, '"wait for" only works inside a block that runs later.');
      c.say(`${/^wait/i.test(m[1]) ? 'await ' : ''}${v};`);
      return true;
    }

    /* A sentence that ends with a tool whose steps are on the lines under it:
         run app.get with "/notes", a tool using req (a Request), res (a Response)
             run res.json with notes
       -> { head (the sentence up to the tool), h (its parts, see headParts), ps } or null. */
    function toolAtEnd(s) {
      if (/^(?:define|keep|when|if|otherwise|for each|show|bring in|share)\b/i.test(s) || new RegExp(`^(?:shared )?(?:constant|set) ${NAME}(?: \\(.+\\))? (?:is|to) a tool\\b`, 'i').test(s)) return null;
      // one with more inputs after it is in brackets: "with (a tool using sum, item, its steps below), 0"
      for (let k = s.indexOf('(a tool'); k >= 0; k = s.indexOf('(a tool', k + 1)) {
        const e = closeOf(s, k), w = e > 0 ? s.slice(k + 7, e) : '';
        if (!/, its steps below$/i.test(w)) continue;
        const h = headParts(w.replace(/, its steps below$/i, ''));
        return h && !h.whole ? { head: s.slice(0, k), h, end: s.slice(e + 1) } : null;
      }
      const t = topIndex(s, /(?:^give back| with|,| is| to) a tool(?= for any | that finishes later| using | giving back |$)/i);
      if (!t) return null;
      const h = headParts(s.slice(t.end));
      return h && !h.whole ? { head: s.slice(0, t.end - 'a tool'.length), h, end: '' } : null;
    }
    const TOOL = 'tool_under_this';
    function underLine(s, c) {
      const t = typed && blockEnd(c.lines, c.i) > c.i ? toolAtEnd(s) : null;
      if (!t) return null;
      const errs = [], ps = t.h.list ? SPLIT_PARAMS(t.h.list).map(p => paramTs(p, errs)).filter(Boolean) : [];
      const any = t.h.any ? anyTs(t.h.any, errs) || '' : '', back = t.h.back != null ? typeTs(t.h.back, 'ret', errs) : null;
      errs.forEach(e => err(c.inf, e));
      note(c.inf, 'The last thing it is given is a tool: its steps are the lines under this one, and it runs them when it needs to.');
      const wait = t.h.later || c.needsAsync() ? 'async ' : '', at = c.out.length;
      c.x.vars.add(TOOL);
      const r = lineOf(t.head + TOOL + t.end, c);
      const finish = (out, from) => {
        const k = out.findIndex((o, n) => n >= from && o.text.includes(TOOL));
        if (k < 0 || k !== out.length - 1) { err(c.inf, 'The tool under this line has to be the last thing it says.'); return; }
        const [head, end] = out.pop().text.slice(c.pad.length).split(TOOL);
        c.open(`${head}${wait}${genericArrow(any)}(${ps.map(p => p.ts).join(', ')})${back ? ': ' + back : ''} => {`, '}' + end, 'fn', { def: false });
        ps.forEach(p => p.names.forEach(n => c.declare(n)));
      };
      if (r === true) { finish(c.out, at); return true; }
      return { s: r ? r.s : t.head + TOOL + t.end, patch: (out, from) => { if (r && r.patch) r.patch(out, from); finish(out, from); } };
    }

    function lineOf(s, c) {
      const u = underLine(s, c);
      if (u) return u;
      const own = typed ? classLine(s, c) || choicesLine(s, c) || callLine(s, c) || stepLine(s, c) : undefined;
      if (own) return own;
      const r = reactLine(s, c);
      if (r !== undefined) return r;
      const errs = [];
      let m;
      // shapes: "define shape Note", "define shared shape Note based on Base", parts indented under it
      const baseList = (list) => (list ? topSplit(list, /,\s*|\s+and\s+/g).map(b => baseTs(b, errs)) : []);
      if (typed && (m = s.match(new RegExp(`^define (?:(shared) )?shape (${NAME})(?: for any types? (.+?))?(?: based on (.+))?$`, 'i')))) {
        const any = m[3] ? anyTs(m[3], errs) || '' : '', bases = baseList(m[4]);
        errs.forEach(e => err(c.inf, e));
        if (c.stack.length) err(c.inf, 'A shape is defined at the left edge, not inside a block.');
        const j = blockEnd(c.lines, c.i);
        note(c.inf, `\`interface\` describes the shape of an object: the parts it has and the type of each. TypeScript checks every ${m[2]} has them.` + (bases.length ? ` \`extends\` gives it every part of ${bases.map(code).join(' and ')} too.` : ''));
        const head = `${m[1] ? 'export ' : ''}interface ${m[2]}${any}${bases.length ? ' extends ' + bases.join(', ') : ''} {`;
        if (j === c.i) { c.say(head + '}'); return true; }
        c.say(head); shapeBody(c, c.i + 1, j); c.push(c.pad + '}', c.i);
        c.skip(j);
        return true;
      }
      if (typed && (m = s.match(new RegExp(`^define (?:(shared) )?type (${NAME})(?: for any types? (.+?))? as (.+)$`, 'i')))) {
        const any = m[3] ? anyTs(m[3], errs) || '' : '', head = `${m[1] ? 'export ' : ''}type ${m[2]}${any} =`;
        if (c.stack.length) err(c.inf, 'A type is defined at the left edge, not inside a block.');
        const shape = /^a shape$/i.test(m[4].trim()), picks = /^one of these$/i.test(m[4].trim());
        if (shape || picks) {
          const j = blockEnd(c.lines, c.i);
          note(c.inf, shape ? '`type … = { … }` names the shape of an object: the parts it has and the type of each.' : '`|` means "or": a value of this type is one of these.');
          if (shape) {
            if (j === c.i) { c.say(`${head} {};`); return true; }
            c.say(`${head} {`); shapeBody(c, c.i + 1, j); c.push(c.pad + '};', c.i);
          } else {
            const ks = [];
            for (let k = c.i + 1; k <= j; k++) if (c.lines[k].trim()) ks.push(k);
            if (ks.length < 2) err(c.inf, 'Put the types it can be on the lines under it, one per line.');
            const ts = ks.map(k => { const es = [], t = tsPart(typeTs(c.lines[k].trim().replace(/[.]$/, ''), 'union', es), /⇒/); es.forEach(e => err(c.info[k], e)); return t || 'unknown'; });
            const one = `${head} ${ts.join(' | ')};`;
            if (one.length <= 80) c.say(one);
            else { c.say(head); ts.forEach((t, k) => c.push(`${c.pad}  | ${t}${k === ts.length - 1 ? ';' : ''}`, ks[k])); }
          }
          errs.forEach(e => err(c.inf, e));
          c.skip(j);
          return true;
        }
        const ts = typeTs(m[4], 'arg', errs);
        errs.forEach(e => err(c.inf, e));
        note(c.inf, `\`type\` gives a type a name of its own: ${code(m[2])} means ${code(ts || '…')} wherever it is used.`);
        const one = `${head} ${ts == null ? 'unknown' : ts};`, alts = ts && one.length > 80 && !/[&⇒]/.test(topTs(ts)) ? topSplit(ts, / \| /g) : [];
        // (too many for one line: one a line, as Prettier has them)
        c.say(alts.length > 1 ? `${head}\n${alts.map(a => '  | ' + a).join('\n')};` : one);
        return true;
      }
      // other files: "bring in "./index.css"", "bring in everything from "react" as React", "bring in App (the main part)
      // from "./App"", "bring in Toaster as Sonner from …", "bring in clsx and the type ClassValue from "clsx""
      const FROM = String.raw`("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')`;
      if ((m = s.match(new RegExp(`^bring in ${FROM}$`, 'i')))) {
        if (c.stack.length) err(c.inf, '"bring in" goes at the left edge, near the top.');
        note(c.inf, '`import "…"` loads the file for what it does (a style sheet, say), without taking any names from it.');
        c.say(`import ${m[1]};`);
        return true;
      }
      if ((m = s.match(new RegExp(`^bring in everything from ${FROM} as (${NAME})$`, 'i')))) {
        if (c.stack.length) err(c.inf, '"bring in" goes at the left edge, near the top.');
        note(c.inf, `\`import * as ${m[2]}\` brings in everything the file shares, as the parts of ${code(m[2])}: ${m[2]}.something.`);
        c.declare(m[2], 'const');
        c.say(`import * as ${m[2]} from ${m[1]};`);
        return true;
      }
      if ((m = s.match(new RegExp(`^bring in\\s+(.+?)\\s+from\\s+${FROM}$`, 'i'))) && /\(the main part\)|\sas\s|^the type\s|\sthe type\s/i.test(m[1]) && !/^the types?\s(?!.*\sthe type\s)/i.test(m[1])) {
        const items = topSplit(m[1], /,\s*|\s+and\s+/g);
        let main = null;
        const named = [];
        items.forEach((it, k) => {
          let q;
          if (k === 0 && (q = it.match(new RegExp(`^(${NAME}) \\(the main part\\)$`, 'i')))) main = q[1];
          else if ((q = it.match(new RegExp(`^(the type )?(${NAME})(?: as (${NAME}))?$`, 'i')))) {
            if (q[1] && !typed) err(c.inf, 'Types are TypeScript: a JavaScript file brings in none.');
            named.push(`${q[1] ? 'type ' : ''}${q[2]}${q[3] ? ' as ' + q[3] : ''}`);
            if (!q[1]) c.declare(q[3] || q[2], 'const');
          } else err(c.inf, `I don't understand "${it}" here. Name each thing to bring in: a name, "a as b", "the type Note", or first "App (the main part)".`);
        });
        if (main) c.declare(main, 'const');
        if (c.stack.length) err(c.inf, '"bring in" goes at the left edge, near the top.');
        note(c.inf, (main ? `\`import ${main}\` brings in the file's main part (what it shares with \`export default\`), named ${code(main)} here. ` : '') + (named.some(n => / as /.test(n)) ? '`as` gives a name another name here. ' : '') + (named.some(n => /^type /.test(n)) ? '`type` brings in a type only. ' : '') + '`{ … }` brings in what it shares by name.');
        c.say(`import ${main || ''}${main && named.length ? ', ' : ''}${named.length ? `{ ${named.join(', ')} }` : ''} from ${m[2]};`);
        return true;
      }
      if (typed && (m = s.match(/^bring in the types?\s+(.+?)\s+from\s+("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')$/i))) {
        const names = topSplit(m[1], /,\s*|\s+and\s+/g);
        if (names.some(n => !new RegExp(`^${NAME}$`).test(n))) err(c.inf, 'Name each type to bring in, like: bring in the types Note and Tag from "./types".');
        if (c.stack.length) err(c.inf, '"bring in" goes at the left edge, near the top.');
        note(c.inf, '`import type` brings in only types: they are used for checking, and nothing of them is left when the program runs.');
        c.say(`import type { ${names.join(', ')} } from ${m[2]};`);
        return true;
      }
      // the file's shared parts: "share App as the main part", "share a and b"
      if ((m = s.match(new RegExp(`^share (${NAME}) as (?:the|its|this file's|the file's) main part$`, 'i')))) {
        note(c.inf, '`export default` makes this the file\'s main part: another file brings it in by any name it likes.');
        c.say(`export default ${m[1]};`);
        return true;
      }
      // what another file shares, passed on: share everything from "./types", share a and b as c from "./b"
      if ((m = s.match(new RegExp(`^share everything from ${FROM}$`, 'i')))) {
        note(c.inf, '`export * from "…"` shares everything the other file shares, from here too.');
        c.say(`export * from ${m[1]};`);
        return true;
      }
      if ((m = s.match(new RegExp(`^share (the types? )?(.+?) from ${FROM}$`, 'i')))) {
        const names = topSplit(m[2], /,\s*|\s+and\s+/g);
        if (m[1] && !typed) err(c.inf, 'Types are TypeScript: a JavaScript file shares none.');
        if (!names.every(n => new RegExp(`^${NAME}(?: as ${NAME})?$`).test(n))) err(c.inf, 'Name what to pass on, like: share Card and Panel from "./ui".');
        note(c.inf, '`export { … } from "…"` passes on what another file shares, without using it here.');
        c.say(`export ${m[1] ? 'type ' : ''}{ ${names.join(', ')} } from ${m[3]};`);
        return true;
      }
      if (typed && (m = s.match(/^share (.+) as (?:the|its|this file's|the file's) main part$/i))) {
        note(c.inf, '`export default` makes this value the file\'s main part: another file brings it in by any name it likes.');
        const v = c.E(m[1][0] === '(' && closeOf(m[1], 0) === m[1].length - 1 ? m[1].slice(1, -1) : m[1]);
        c.say(`export default ${v};`);
        return true;
      }
      if ((m = s.match(/^share\s+(.+)$/i)) && !/\bas\b/i.test(m[1])) {
        const names = topSplit(m[1], /,\s*|\s+and\s+/g);
        if (names.every(n => new RegExp(`^${NAME}$`).test(n))) {
          note(c.inf, '`export` shares these with other files, which bring them in by name.');
          c.say(`export { ${names.join(', ')} };`);
          return true;
        }
      }
      // types where names are made, and shared parts: said as the JavaScript sentence, then the code made is changed
      const steps = blockEnd(c.lines, c.i) > c.i;
      const p = plainOf(s, typed, errs, steps);
      errs.forEach(e => err(c.inf, e));
      if (!p) return false;
      const inf = c.inf, exp = p.exp ? EXPORT_WORD[p.exp] : '', top = c.stack[c.stack.length - 1], inClass = top && top.kind === 'class';
      if (p.exp && c.stack.length) err(inf, p.exp === 'main' ? 'The main part of a file is made at the left edge.' : 'A shared part is made at the left edge, not inside a block.');
      if (p.exp) note(inf, p.exp === 'main' ? '`export default` makes this the file\'s main part: another file brings it in by any name it likes.' : '`export` shares it: other files can bring it in by name.');
      const later = [];
      const said = (w, pos) => { if (w == null) return null; const t = typeTs(w, pos, later); return t == null ? 'unknown' : t; };
      const typedTs = p.kind === 'value' ? said(p.type, 'arg') : p.kind === 'tool' ? said(p.own, 'arg') : null;
      const back = p.kind === 'fn' || p.kind === 'tool' ? said(p.back, 'ret') : null;
      const any = p.any ? anyTs(p.any, later) || '' : '';
      later.forEach(e => err(inf, e));
      if (p.kind === 'value' && !later.length) note(inf, `${code(p.name)} is ${code(typedTs)}: TypeScript checks that only that kind of value is ever stored in it.`);
      if (p.kind === 'fn' || p.kind === 'tool') note(inf, 'Each input\'s type comes after its name and a colon; `?` means it can be left out.' + (p.back != null ? ' The type after the brackets is what the tool gives back.' : '') + (any ? ` ${code(any)}: it works for any type, which it gets a name for here.` : ''));
      if (p.later) note(inf, '`async`: it gives back a promise, for whoever runs it to wait for.');
      if (p.made) note(inf, `\`useCallback\` keeps the same tool between showings of the component${p.made.length ? ', until ' + p.made.map(code).join(' or ') + ' changes' : ''}.`);
      if ((p.own != null && p.kind === 'fn' || p.whole) && !inClass) err(inf, '"private", "public" and "for the whole class" go with a tool right inside a class.');
      return {
        s: p.s,
        patch: (out, at) => {
          const o = out[at];
          if (!o) return;
          const pad = o.text.match(/^ */)[0];
          let t = o.text.slice(pad.length), ok = true;
          if (typedTs != null) {
            const re = new RegExp(`^((?:let|const) ${esc(p.name)})( = )`);
            if (re.test(t)) t = t.replace(re, (all, a, b) => `${a}: ${typedTs}${b}`);
            else { ok = p.kind !== 'tool'; err(inf, `${code(p.name)} already exists here, so it can't be given a type again: its type is said where it is first made.`); }
          }
          if (p.kind === 'fn') {
            const was = `${p.name}(${p.ps.map(q => q.js).join(', ')}) {`;
            if (t.endsWith(was)) {
              const lead = t.slice(0, -was.length), wait = p.later && !/^async /.test(lead) ? 'async ' : '', sig = `${p.name}${any}(${p.ps.map(q => q.ts).join(', ')})${back != null ? ': ' + back : ''} {`;
              const own = `${p.own ? p.own + ' ' : ''}${p.whole ? 'static ' : ''}`;
              t = own + wait + lead + sig;
              // (too wide for one line: an input a line, as Prettier has them)
              if (p.ps.length && (pad + exp + t).length > 80) t = `${own}${wait}${lead}${p.name}${any}(\n${p.ps.map(q => pad + '  ' + q.ts + (/^\.\.\./.test(q.ts) ? '' : ',')).join('\n')}\n${pad})${back != null ? ': ' + back : ''} {`;
            } else ok = false;
            if (ok && c.stack.length) p.ps.forEach(q => q.names.forEach(n => c.declare(n)));
          }
          if (p.kind === 'tool') {
            const was = `(${p.ps.map(q => q.js).join(', ')}) =>`, k = t.indexOf(was);
            if (k >= 0) {
              const before = t.slice(0, k), wait = p.later && !/async $/.test(before) ? 'async ' : '';
              t = `${before}${wait}${genericArrow(any)}(${p.ps.map(q => q.ts).join(', ')})${back != null ? ': ' + back : ''} =>${t.slice(k + was.length)}`;
              if (p.made) {
                const deps = `, [${p.made.map(d => c.E(d)).join(', ')}]);`, block = c.stack[c.stack.length - 1];
                t = t.replace(/ = /, ' = useCallback(');
                if (/\{$/.test(t) && block && block.head === o) block.close = '}' + deps; else t = t.replace(/;$/, deps);
              }
              if (steps) p.ps.forEach(q => q.names.forEach(n => c.declare(n)));
            } else ok = false;
          }
          if (!ok && p.kind !== 'value') err(inf, 'The types couldn\'t be put in the code this sentence makes. Write the line as ts: code.');
          const made = (exp + t).split('\n');
          o.text = pad + made[0];
          if (made.length > 1) out.splice(at + 1, 0, ...made.slice(1).map(l => ({ text: l, src: o.src })));
        },
      };
    }

    // <T,>(x: T) => … in a .tsx file, where <T> alone would start an element
    const genericArrow = (any) => (lang === 'tsx' && /^<[\w$]+>$/.test(any) ? any.replace('>', ',>') : any);
    const baseTs = (b, errs) => (new RegExp(`^${NAME}(?:\\.${NAME})*$`).test(b) ? b : /^(?:an? |\()/.test(b) ? typeTs(b, 'arg', errs) || 'unknown' : (errs.push('Name the shapes it is based on, like: define shape Admin based on User and Staff.'), b));
    /* Does the component on this line wait for something itself (not in a tool made inside it, or in what it shows)? */
    function waitsUnder(c) {
      const j = blockEnd(c.lines, c.i);
      let inner = null;
      for (let k = c.i + 1; k <= j; k++) {
        const l = c.lines[k], ind = l.match(/^ */)[0].length;
        if (!l.trim() || (inner != null && ind > inner)) continue;
        inner = OWN_BLOCK.test(l) || TOOL_BLOCK.test(l) ? ind : null;
        const ex = l.match(/^\s*(?:js|javascript|raw)\s*:(.*)$/i);
        if ((inner == null || /\bwait for\b/i.test(l.split(/\ba tool\b/i)[0]) && !TOOL_BLOCK.test(l)) && !/^\s*(?:note|comment)\s*:/i.test(l) && (ex ? /\bawait\b/ : /\bwait for\b|\breply from\b|\b(?:JSON|text) read from\b/i).test((ex ? ex[1] : l).replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '""'))) return true;
      }
      return false;
    }

    /* "data assumed to be a list of Note": as */
    function expr(s, x, inf, E) {
      // (one space between words: quoted text is put back in a bracketed part with spaces round it)
      s = s.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\s{2,}/g, (m) => (/^\s/.test(m) ? ' ' : m));
      // a tool in brackets as the whole value (one of several inputs, say) needs none in the code
      if (/^\(a tool\b/i.test(s) && closeOf(s, 0) === s.length - 1) s = s.slice(1, -1).trim();
      const pack = packValue(s, inf, E);
      if (pack != null) return pack;
      if (!typed) return null;
      const swapped = codeWords(s, inf);
      if (swapped !== s) return E(swapped);
      let m;
      // (the type of what it gives back in brackets: a tool (giving whether u is a User) using u giving back …)
      const gives = /^a tool \(giving /i.test(s) ? closeOf(s, 7) : -1;
      const h = /^a tool(?= |$)/i.test(s) ? (/^a tool that does nothing$/i.test(s) ? {} : headParts(gives > 0 ? s.slice(gives + 1) : s.slice(6))) : null;
      if (h && (h.back != null || /nothing$/i.test(s))) {
        const errs = [], ps = h.list ? SPLIT_PARAMS(h.list).map(p => paramTs(p, errs)) : [], any = h.any ? anyTs(h.any, errs) || '' : '', ret = gives > 0 ? typeTs(s.slice(15, gives), 'ret', errs) : null;
        errs.forEach(e => err(inf, e));
        note(inf, '`=>` makes a little tool (an arrow function), given here as a value.');
        if (h.back == null) return '() => {}';
        const added = ps.filter(Boolean).flatMap(p => p.names).filter(n => !x.vars.has(n));
        added.forEach(n => x.vars.add(n));
        let v; try { v = E(h.back); } finally { added.forEach(n => x.vars.delete(n)); }
        return `${h.later || /\bawait\b/.test(v.replace(/"(?:[^"\\]|\\.)*"|=> .*\bawait\b/g, '')) ? 'async ' : ''}${genericArrow(any)}(${ps.filter(Boolean).map(p => p.ts).join(', ')})${ret ? ': ' + ret : ''} => ${/^\{/.test(v) ? `(${v})` : v}`;
      }
      if (topIndex(s, / otherwise /)) return null;
      if ((m = s.match(/^((["']).*\2) brought in when needed$/i)) && WEB().strOf(m[1]) != null) { note(inf, '`import(…)` brings the file in only when this runs, and gives a promise of what it shares.'); return `import(${m[1]})`; }
      if ((m = s.match(/^(.+), never changing$/i))) { note(inf, '`as const` tells TypeScript this value never changes: each part keeps its exact value as its type.'); return `${looseCode(E(bareOf(m[1])))} as const`; }
      const fits = topIndex(s, / that fits (?=an? |\(|text\b|")/i);
      if (fits) {
        const errs = [], ts = typeTs(s.slice(fits.end), 'arg', errs);
        errs.forEach(e => err(inf, e));
        note(inf, '`satisfies` has TypeScript check the value fits that type, and still remember exactly what it is.');
        return `${looseCode(E(bareOf(s.slice(0, fits.at))))} satisfies ${ts == null ? 'unknown' : ts}`;
      }
      if (/^wait for /i.test(s) && !topIndex(s, / (?:assumed to be|for sure)\b/)) { const v = expr(s.slice(9).trim(), x, inf, E); if (v != null) return `await ${v}`; }
      // a new Map of text and a number with …: new Map<string, number>(…)
      if ((m = s.match(new RegExp(`^an? new (${NAME}(?:\\.${NAME})*) of (.+)$`, 'i'))) && !topIndex(s, / assumed to be /)) {
        const w = topIndex(m[2], / with (?!every part |only )/), errs = [], ts = topSplit(w ? m[2].slice(0, w.at) : m[2], /\s+and\s+/g).map(t => typeTs(t, m[1] === 'Promise' ? 'promise' : 'arg', errs) || 'unknown');
        errs.forEach(e => err(inf, e));
        note(inf, `\`new\` makes a new ${code(m[1])} object; the types between < > say what it holds.`);
        return `new ${m[1]}<${ts.join(', ')}>(${w ? inputs(m[2].slice(w.end), E) : ''})`;
      }
      if ((m = s.match(/^(?:the )?result of (.+)$/i)) && !topIndex(s, / assumed to be /)) { const v = callTs(m[1], x, inf, E); if (v != null) return v; }
      // user?.name: "name of user if it is there"; "title of (first item of todos)"
      if ((m = s.match(/^(?:(first)|item (.+?)) (?:item )?of (.+?) if it is there$/i)) && oneOperand(m[3]) && (m[1] || oneOperand(m[2]))) {
        note(inf, '`?.[…]` takes the item only when the list is there; otherwise it is `undefined`.');
        return `${tightCode(E(m[3]))}?.[${m[1] ? '0' : bareCode(E(m[2]))}]`;
      }
      if ((m = s.match(new RegExp(`^(${NAME}(?:\\.${NAME})*) of (.+?)( if it is there)?$`)))) {
        const o = m[2];
        if (oneOperand(o) && (m[3] || (/^\(|[([]/.test(o) && !/^(?:result|answer|length|size)$/i.test(m[1])))) {
          if (m[3]) note(inf, '`?.` reads the part only when what comes before it is there; otherwise it is `undefined`.');
          return `${tightCode(E(o))}${m[3] ? '?.' : '.'}${m[1]}`;
        }
      }
      // "el for sure": el!, TypeScript is told it is there (not null or undefined)
      if (topIndex(s, / otherwise /)) return null;   // ("a if c otherwise b assumed to be a T": the end goes with b)
      if (/\sfor sure$/.test(mask(s)) && !topIndex(s, / assumed to be /)) {
        const v = E(s.slice(0, -' for sure'.length));
        note(inf, '`!` tells TypeScript the value is there for sure (not null or undefined). It changes nothing when the program runs: if it is missing after all, the next step fails.');
        return /^[\w$.]+(?:\([^()]*\)|\[[^\]]*\])*$/.test(v) ? `${v}!` : `(${v})!`;
      }
      const at = topIndex(s, / assumed to be /);
      if (!at) return null;
      const errs = [], ts = typeTs(s.slice(at.end), 'arg', errs);
      errs.forEach(e => err(inf, e));
      note(inf, '`as` tells TypeScript to treat the value as that type. It changes nothing when the program runs, and TypeScript trusts it: if the value isn\'t that type, nothing warns you.');
      return `${looseCode(E(bareOf(s.slice(0, at.at))))} as ${ts == null ? 'unknown' : ts}`;
    }

    /* Pass 1: the names its own sentences make (what "bring in" brings in). */
    function names(s, x) {
      const t = String(s).trim().replace(/[.:]$/, '');
      let m;
      // the names under "bring in from "…":", one per line (the lines come in order: they are the ones after it)
      if (x.bringing) {
        if ((m = t.match(ITEM))) { if (!m[1]) x.vars.add(m[3] || m[2]); return; }
        x.bringing = false;
      }
      if (new RegExp(String.raw`^bring in from ${Q}$`, 'i').test(t)) { x.bringing = true; return; }
      if ((m = t.match(new RegExp(`^bring in everything from .+ as (${NAME})$`, 'i')))) x.vars.add(m[1]);
      else if ((m = t.match(/^bring in\s+(.+?)\s+from\s+["']/i)) && !/^the types?\s/i.test(m[1])) {
        for (const it of topSplit(m[1], /,\s*|\s+and\s+/g)) {
          const q = it.match(new RegExp(`^(?:(${NAME}) \\(the main part\\)|(${NAME})(?: as (${NAME}))?)$`, 'i'));
          if (q) x.vars.add(q[1] || q[3] || q[2]);
        }
      }
      // TypeScript's: classes and choices, the names inputs are taken apart into, and those of tools given as values
      if (typed) {
        if ((m = t.match(new RegExp(`^define (?:shared )?choices (${NAME})$`, 'i')))) x.vars.add(m[1]);
        if ((m = t.match(new RegExp(`^define (?:shared |main )?class (${NAME})`, 'i')))) x.vars.add(m[1]);
        const heads = [];
        if ((m = t.match(MADE_WITH)) && m[2]) heads.push(m[2]);
        else if ((m = t.match(PROPERTY)) && /^to$/i.test(m[5] || '')) heads.push(m[6]);
        else if ((m = t.match(/^for each ([[{].*?[\]}]) in /i))) heads.push(m[1]);
        else if ((m = t.match(new RegExp(`^set (${NAME})(?: \\(.+\\))? with no value yet$`, 'i')))) x.vars.add(m[1]);
        else if ((m = t.match(new RegExp(`^(?:if|when) (?:it|that|this) fails as (${NAME}) \\(`, 'i')))) x.vars.add(m[1]);
        else if (toolAtEnd(t) && toolAtEnd(t).h.list) heads.push(toolAtEnd(t).h.list);
        else { const p = plainOf(t, typed, [], false); if (p && p.ps) p.ps.forEach(q => q.names.forEach(n => x.vars.add(n))); }
        for (const l of heads) for (const p of SPLIT_PARAMS(l)) { const q = paramTs(p, []); if (q) q.names.forEach(n => x.vars.add(n)); }
        if ((m = t.match(/^take\s+(.+?)\s+in order from\s+/i))) { topSplit(m[1], /,\s*|\s+and\s+/g).forEach(n => x.vars.add(n)); return; }
        if ((m = t.match(REDUCER))) { x.vars.add(m[1]); x.fns.add(m[4]); return; }
      }
      // React: a component's props, a state and its setter, a reference, the parts taken from an object
      const h = componentHead(t);
      if (h && !h.bad) { x.fns.add(h.name); if (h.list) propsCode(h.list, null).names.forEach(n => x.vars.add(n)); }
      if ((m = t.match(new RegExp(`^keep (${NAME})(?:\\s+\\(.+\\))?,\\s+(?:starting at\\s+.+?|with no starting value)(?:,\\s+changed with\\s+(${NAME}))?$`, 'i'))) && !/^a$/i.test(m[1])) {
        const set = m[2] || 'set' + m[1][0].toUpperCase() + m[1].slice(1);
        states.set(m[1], set); x.vars.add(m[1]); x.fns.add(set);
      }
      if ((m = t.match(new RegExp(`^keep a reference (${NAME})\\b`, 'i')))) x.vars.add(m[1]);
      if (((m = t.match(/^wait for\s+.+?,?\s+and take\s+(.+)\s+from it$/i)) || (m = t.match(/^take\s+(.+?)\s+from\s+/i))) && !/\bout of group\b/i.test(t)) {
        for (const it of topSplit(m[1], /,\s*|\s+and\s+/g)) { const q = it.match(new RegExp(`^(${NAME})(?:\\s+as\\s+(${NAME}))?`, 'i')); if (q) x.vars.add(q[2] || q[1]); }
      }
    }

    // parens: a little function's one input in brackets, (n) => …, as Prettier writes TypeScript
    return { plain, names, line, expr, parens: typed, ownBlock: typed ? OWN_BLOCK : null };
  }

  /* ---------- Phrase pack: Tailwind classes in words ---------- */

  /* Each Tailwind class (the template on the left, {v} a value like 4, 0.5, px, auto, 3xl or blue-500) and the
     words for it. One class is one phrase and back, in order; a class with no words stays as written, in quotes.
     Variants go after the words: hover:underline is "underlined on hover". The first rule that fits wins. */
  const TW_SPACE = String.raw`(?:\d+(?:\.\d+)?|px|auto)`, TW_SIZE = String.raw`(?:xs|sm|base|md|lg|xl|[2-9]xl|none|full)`, TW_TOKEN = String.raw`[a-z][a-z0-9-]*(?:\/\d+)?`;
  const TW_RULES = [
    // layout
    ['flex', 'flexible layout'], ['inline-flex', 'flexible inline layout'], ['grid', 'grid layout'], ['block', 'block layout'], ['inline-block', 'inline block layout'], ['inline', 'inline layout'], ['hidden', 'hidden'], ['container', 'container width'],
    ['flex-col', 'items top to bottom'], ['flex-row', 'items side by side'], ['flex-wrap', 'items wrap onto new lines'], ['flex-1', 'takes the space left'], ['shrink-0', 'never shrinks'], ['grow', 'grows to fill'],
    ['items-center', 'items centred'], ['items-start', 'items at the start'], ['items-end', 'items at the end'], ['items-stretch', 'items stretched'], ['items-baseline', 'items on one baseline'],
    ['justify-between', 'spread out'], ['justify-center', 'centred along'], ['justify-start', 'packed at the start'], ['justify-end', 'packed at the end'], ['justify-around', 'spread out evenly'],
    ['self-center', 'centred itself'], ['mx-auto', 'centred'], ['ml-auto', 'pushed right'], ['mr-auto', 'pushed left'],
    ['grid-cols-{v}', '{v} columns', String.raw`\d+`], ['col-span-{v}', 'spans {v} columns', String.raw`\d+`],
    ['gap-{v}', 'gap {v}', TW_SPACE], ['gap-x-{v}', 'gap {v} across', TW_SPACE], ['gap-y-{v}', 'gap {v} down', TW_SPACE],
    ['space-y-{v}', '{v} apart top to bottom', TW_SPACE], ['space-x-{v}', '{v} apart side by side', TW_SPACE],
    // sizes
    ['w-full', 'full width'], ['h-full', 'full height'], ['w-screen', 'as wide as the screen'], ['h-screen', 'as tall as the screen'], ['min-h-screen', 'at least as tall as the screen'],
    ['w-{v}', 'width {v}', TW_SPACE], ['h-{v}', 'height {v}', TW_SPACE], ['size-{v}', 'size {v}', TW_SPACE], ['max-w-{v}', 'at most {v} wide', String.raw`(?:xs|sm|md|lg|xl|[2-7]xl|full|prose|screen-\w+)`], ['min-w-0', 'can shrink'],
    // space inside and around
    ['p-{v}', 'space inside {v}', TW_SPACE], ['px-{v}', 'space inside {v} across', TW_SPACE], ['py-{v}', 'space inside {v} up and down', TW_SPACE],
    ['pt-{v}', 'space inside {v} at the top', TW_SPACE], ['pb-{v}', 'space inside {v} at the bottom', TW_SPACE], ['pl-{v}', 'space inside {v} on the left', TW_SPACE], ['pr-{v}', 'space inside {v} on the right', TW_SPACE],
    ['m-{v}', 'space around {v}', TW_SPACE], ['mx-{v}', 'space around {v} across', TW_SPACE], ['my-{v}', 'space around {v} up and down', TW_SPACE],
    ['mt-{v}', 'space above {v}', TW_SPACE], ['mb-{v}', 'space below {v}', TW_SPACE], ['ml-{v}', 'space on the left {v}', TW_SPACE], ['mr-{v}', 'space on the right {v}', TW_SPACE],
    // text
    ['text-{v}', 'text size {v}', TW_SIZE], ['text-center', 'text centred'], ['text-left', 'text on the left'], ['text-right', 'text on the right'],
    ['font-bold', 'bold'], ['font-semibold', 'semi-bold'], ['font-medium', 'medium weight'], ['font-normal', 'normal weight'], ['font-light', 'light weight'], ['font-mono', 'typewriter font'],
    ['italic', 'italic'], ['underline', 'underlined'], ['no-underline', 'not underlined'], ['line-through', 'crossed out'], ['uppercase', 'in capitals'], ['lowercase', 'in lowercase'], ['capitalize', 'capitalised'],
    ['truncate', 'cut short with …'], ['whitespace-nowrap', 'on one line'], ['tracking-tight', 'letters close together'], ['tracking-wide', 'letters spread out'], ['leading-none', 'lines close together'], ['leading-relaxed', 'lines spread out'],
    // colours (after the sizes and the rest of text-…)
    ['text-{v}', 'text colour {v}', TW_TOKEN], ['bg-{v}', 'background colour {v}', TW_TOKEN],
    // borders and corners
    ['border', 'a border'], ['border-{v}', 'a border {v} wide', String.raw`\d+`], ['border-t', 'a border at the top'], ['border-b', 'a border at the bottom'], ['border-l', 'a border on the left'], ['border-r', 'a border on the right'],
    ['border-dashed', 'a dashed border'], ['border-dotted', 'a dotted border'], ['border-none', 'no border'], ['border-{v}', 'border colour {v}', TW_TOKEN],
    ['rounded', 'rounded corners'], ['rounded-full', 'fully rounded'], ['rounded-none', 'square corners'], ['rounded-{v}', 'rounded corners {v}', String.raw`(?:sm|md|lg|xl|[23]xl)`],
    // effects
    ['shadow', 'a shadow'], ['shadow-none', 'no shadow'], ['shadow-{v}', 'a shadow {v}', String.raw`(?:sm|md|lg|xl|2xl|inner)`], ['opacity-{v}', 'opacity {v}', String.raw`\d+`],
    ['transition', 'changes animate'], ['transition-{v}', '{v} changes animate', String.raw`(?:all|colors|opacity|shadow|transform)`], ['duration-{v}', 'animation {v} ms', String.raw`\d+`],
    ['cursor-pointer', 'hand cursor'], ['outline-none', 'no outline'], ['overflow-hidden', 'overflow hidden'], ['overflow-auto', 'scrolls if it must'],
    ['relative', 'positioned relative'], ['absolute', 'positioned absolute'], ['fixed', 'fixed in place'], ['sticky', 'sticks in place'], ['inset-0', 'fills its container'], ['top-0', 'at the very top'], ['z-{v}', 'layer {v}', String.raw`\d+`],
  ];
  const TW_VARIANTS = [['hover', 'on hover'], ['focus', 'on focus'], ['active', 'while pressed'], ['disabled', 'while disabled'], ['dark', 'in dark mode'], ['sm', 'on small screens and up'], ['md', 'on medium screens and up'], ['lg', 'on large screens and up'], ['xl', 'on extra large screens and up']];
  const twEsc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  const TW = TW_RULES.map(([cls, words, v]) => ({
    cls: new RegExp('^' + twEsc(cls).replace('\\{v\\}', `(${v || TW_TOKEN})`) + '$'),
    words: new RegExp('^' + twEsc(words).replace('\\{v\\}', `(${v || TW_TOKEN})`) + '$'),
    toWords: (m) => words.replace('{v}', m[1]), toCls: (m) => cls.replace('{v}', m[1]),
  }));
  function twWord(c) {
    let variant = '', base = c;
    const vm = c.match(/^([a-z]+):(.+)$/);
    if (vm) { const v = TW_VARIANTS.find(x => x[0] === vm[1]); if (!v) return null; variant = ' ' + v[1]; base = vm[2]; }
    for (const r of TW) { const m = base.match(r.cls); if (m) return r.toWords(m) + variant; }
    return null;
  }
  function twClass(w) {
    let variant = '', base = w.trim();
    for (const [v, said] of TW_VARIANTS) if (base.endsWith(' ' + said)) { variant = v + ':'; base = base.slice(0, -said.length - 1); break; }
    for (const r of TW) { const m = base.match(r.words); if (m) return variant + r.toCls(m); }
    return null;
  }
  /* "flex items-center gap-2" -> "flexible layout, items centred, gap 2" (null when the classes aren't one space apart,
     or nothing would be said in words) */
  function tailwindWords(classes) {
    const cs = String(classes).split(' ');
    if (!cs.length || cs.some(c => !c) || cs.join(' ') !== classes) return null;
    const said = cs.map(c => { const w = twWord(c); return w != null && twClass(w) === c ? w : /^[^\s"\\,]+$/.test(c) ? `"${c}"` : null; });
    return said.some(w => w == null) || said.every(w => /^"/.test(w)) ? null : said.join(', ');
  }
  /* The words back into classes, or null with the problem in errs. */
  function tailwindClasses(words, errs) {
    const out = [];
    for (const w of topSplit(words, /,\s*/g)) {
      const q = w.match(/^"([^"\s]+)"$/);
      if (q) { out.push(q[1]); continue; }
      const c = twClass(w);
      if (c == null) { errs.push(`I don't know "${w}" as a style. Put a Tailwind class in quotes ("hover:bg-accent"), or say it in words: space inside 4, text size sm, bold, background white…`); return null; }
      out.push(c);
    }
    return out.join(' ');
  }

  const freshShared = () => ({ ids: {}, groups: {}, cssGroups: {}, addGroups: {} });
  const EXTS = {};
  const extFor = (lang) => (EXTS[lang] = EXTS[lang] || ext(lang));

  /* An if with its one step on its own line, as the code has it: "if error, fail with error as it is" is
     if (error) throw error;. The step is a sentence that can't be part of a value, so the comma before it can't be
     part of the test ("if the result of f with a, b, give back c" tests f(a, b)). */
  const IF_STEP = /^(?:give back(?:\s|$)|fail with\s|stop the loop$|skip to next$|run\s|show:\s|set\s|change\s\S+\s(?:from\s\S+\s)?to\s)/i;
  /* -> { test, step } for "if test, step" on one line, or null. */
  function oneLineIf(t) {
    const m = t.match(/^if\s+(.+)$/i);
    if (!m) return null;
    const mk = mask(m[1]);
    for (const x of mk.matchAll(/,\s+/g)) {
      const step = m[1].slice(x.index + x[0].length).replace(/[.]$/, ''), test = m[1].slice(0, x.index).trim();
      if (test && IF_STEP.test(step) && !oneLineIf(step)) return { test, step };
    }
    return null;
  }
  /* The sentences with each one-line if as the if and its step under it (what compileJs writes), and where each
     came from: back[n] is the line of the text for line n; joins: the if lines whose code goes back on one line. */
  function splitIfs(lines) {
    const out = [], back = [], joins = [];
    lines.forEach((l, i) => {
      const t = l.trim(), pad = l.match(/^\s*/)[0];
      let nx = i + 1;
      while (nx < lines.length && !lines[nx].trim()) nx++;
      const under = nx < lines.length && lines[nx].match(/^\s*/)[0].length > pad.length;
      const p = !/^(?:js|ts|tsx|javascript|raw|note|comment)\s*:/i.test(t) && !under ? oneLineIf(t) : null;
      if (!p) { out.push(l); back.push(i); return; }
      joins.push(out.length);
      out.push(`${pad}if ${p.test}`, `${pad}    ${p.step}`);
      back.push(i, i);
    });
    return { lines: out, back, joins };
  }
  /* The code for each one-line if put back on one line (if (c) step;), and the result's lines and info for the
     text as it was. */
  function joinIfs(r, n, back, joins) {
    const out = [];
    for (let k = 0; k < r.lines.length; k++) {
      const o = r.lines[k];
      if (joins.includes(o.src) && /\{$/.test(o.text)) {
        const step = r.lines[k + 1], end = r.lines[k + 2];
        if (step && end && step.src === o.src + 1 && end.src === o.src && (!r.lines[k + 3] || r.lines[k + 3].src !== o.src + 1) && /^\s*\}$/.test(end.text) && /^\s*if \(.*\) \{$/.test(o.text)) {
          out.push({ ...o, text: `${o.text.slice(0, -2)} ${step.text.trim()}` });
          k += 2;
          continue;
        }
      }
      out.push(o);
    }
    const info = Array.from({ length: n }, (_, i) => ({ line: i, py: [], notes: [], warns: [], errs: [] }));
    r.info.forEach((inf, e) => {
      const to = info[back[e]];
      for (const key of ['notes', 'warns', 'errs']) for (const s of inf[key] || []) if (!to[key].includes(s)) to[key].push(s);
      for (const key of Object.keys(inf)) if (!(key in to)) to[key] = inf[key];
    });
    const lines = out.map(o => ({ ...o, src: o.src >= 0 ? back[o.src] : o.src }));
    lines.forEach((o, idx) => { if (o.src >= 0) info[o.src].py.push(idx); });
    // the text, as compileJs makes it (blank lines that are exact code's own kept as they are)
    const runs = [];
    for (const o of lines) {
      if (o.kept) runs.push('');
      else if (Array.isArray(runs[runs.length - 1])) runs[runs.length - 1].push(o.text);
      else runs.push([o.text]);
    }
    return { ...r, lines, info, text: runs.map(x => (Array.isArray(x) ? x.join('\n').replace(/\n{3,}/g, '\n\n') : x)).join('\n') + '\n' };
  }

  function compileTs(sec, shared, opts = {}) {
    const lang = opts.lang || 'ts';
    // exact lines (ts: / tsx:) are given to the JavaScript writer as its own exact lines, which it copies as written
    const RAW = lang === 'tsx' ? /^(\s*)(?:tsx|ts)\s*:/i : lang === 'ts' ? /^(\s*)ts\s*:/i : null;
    const given = RAW ? String(sec.text).split('\n').map(l => l.replace(RAW, '$1js:')) : String(sec.text).split('\n');
    // (TypeScript: an if with its step on its line is written as the if with the step under it, then put back on one line)
    const sp = lang !== 'js' ? splitIfs(given) : null;
    let r = root.IntuiWeb.compileJs({ ...sec, text: (sp ? sp.lines : given).join('\n') }, shared || freshShared(), extFor(lang));
    if (sp && sp.joins.length) r = joinIfs(r, given.length, sp.back, sp.joins);
    if (lang !== 'js') for (const inf of r.info) inf.notes = inf.notes.map(n => (n === 'Raw JavaScript: copied exactly as written.' ? 'Raw TypeScript: copied exactly as written.' : n));
    return r;
  }

  /* ---------- Phrase picker and Index content ---------- */

  const T = (group, pattern, code2, tip) => ({ group, pattern, py: code2, tip, sections: ['typescript'] });
  const TEMPLATES = [
    T('Types', 'set ‹total› (‹a number›) to ‹0›', 'let total: number = 0;', 'A name made with set or constant can say its type in brackets: a number, text, true or false, a list of ‹Note›, a ‹User› or nothing.'),
    T('Types', 'define ‹add› using ‹a› (‹a number›), ‹b› (‹text, if any›) giving back ‹a number›', 'function add(a: number, b?: string): number {', '"if any": an input that can be left out (?). "giving back …": the type of what it gives back.'),
    T('Types', 'constant ‹handle› is a tool using ‹e› (‹a React.FormEvent›)', 'const handle = (e: React.FormEvent) => {', 'A little tool with typed inputs; its steps go under it.'),
    T('Types', 'define shape ‹Note›', 'interface Note {', 'Its parts go under it, one per line: id is text, read-only created is a Date, email is text, if any. "based on ‹Base›" builds on another shape.'),
    T('Types', 'define type ‹Filter› as ‹"all" or "done"›', 'type Filter = "all" | "done";', '"define type ‹Props› as a shape", with its parts under it, names an object type.'),
    T('Types', '‹data› assumed to be ‹a list of Note›', 'data as Note[]', 'Tells TypeScript what the value is. Nothing checks it when the program runs.'),
    T('Types', '(‹el› for sure)', 'el!', 'Tells TypeScript the value is there (not null or undefined).'),
    T('Types', '(‹config› that fits ‹a Config›)', 'config satisfies Config', 'TypeScript checks the value has the right shape, and keeps its own exact type.'),
    T('Types', 'define ‹first› for any type ‹T› using ‹items› (‹a list of T›) giving back ‹a T›', 'function first<T>(items: T[]): T {', 'Works for any type, which the caller decides. "for any types ‹T› and ‹K› (a kind of text)" for several, or one that has to be a kind of something.'),
    T('Types', 'define shared choices ‹Priority›', 'export enum Priority {', 'Its choices go under it, one per line: ‹Low›, or ‹Medium› is ‹5›. Used as Priority.Low.'),
    T('Types', 'define type ‹Action› as one of these:', 'type Action = | … | …;', 'What it can be goes under it, one per line: a shape with type ("add") and product (a Product).'),
    T('Types', 'set ‹found› (‹a Note or nothing›) with no value yet', 'let found: Note | null;', 'Makes the name now; it gets its value later.'),
    T('Classes', 'define class ‹Store› for any type ‹T› based on ‹Base› following ‹Saves›', 'class Store<T> extends Base implements Saves {', '"for any type", "based on" and "following" are only there when you need them.'),
    T('Classes', 'keep private ‹items› (‹a list of Note›), starting at ‹an empty list›', 'private items: Note[] = [];', 'Right under a class. Also: keep read-only …, keep protected …, and "for the whole class" before the comma (static).'),
    T('Classes', 'when a new ‹Store› is made with ‹db› (‹a Db›, kept private read-only)', 'constructor(private readonly db: Db) {', '"kept private" keeps what it is given in the new object, as this.db.'),
    T('Classes', 'define private ‹save› using ‹note› (‹a Note›) giving back ‹a Promise of nothing›', 'private async save(note: Note): Promise<void> {', 'Right under a class: a tool only the class itself can use. "protected" lets the classes based on it use it too.'),
    T('Classes', 'when ‹size› is read giving back ‹a number›', 'get size(): number {', 'Right under a class: worked out each time it is read. "when ‹limit› is set to ‹value› (‹a number›)" runs when it is given a value.'),
    T('Classes', 'set up the base class with ‹name›', 'super(name);', 'First in "when a new … is made", for a class based on another.'),
    T('Calls', 'run ‹app.get› with ‹"/notes"›, a tool using ‹req› (‹a Request›), ‹res› (‹a Response›)', 'app.get("/notes", (req: Request, res: Response) => {', 'The last thing it is given is a tool, with its steps under this line. "a tool that finishes later" for one that waits (async).'),
    T('Calls', 'the result of ‹res.status› with ‹404›, then ‹json› with ‹note›', 'res.status(404).json(note)', 'One call on what the one before gave back. For a promise: then when it works with …, then when it fails with …, then either way with ….'),
    T('Calls', 'the result of ‹load› (for ‹a User›) with ‹"/me"›', 'load<User>("/me")', 'Says the type a tool made for any type works with this time.'),
    T('Calls', 'for each [‹key›, ‹value›] in ‹the result of Object.entries with counts›', 'for (const [key, value] of Object.entries(counts)) {', 'Takes each item apart into names.'),
    T('Files', 'bring in ‹App› (the main part) from "‹./App›"', 'import App from "./App";', 'Also: bring in everything from "‹react›" as ‹React›; bring in ‹Toaster› as ‹Sonner› from …; bring in "‹./index.css›"; bring in the type ‹Note› from ….'),
    T('Files', 'define shared ‹formatDate› using ‹iso› (‹text›)', 'export function formatDate(iso: string) {', '"shared" lets other files bring it in; "main" makes it the file\'s main part (export default). Also: shared constant …, share ‹a› and ‹b›, share ‹App› as the main part.'),
    T('Components', 'define component ‹Card› using ‹title› and ‹children› from ‹CardProps›', 'function Card({ title, children }: CardProps) {', 'What it shows goes under "show:". "define main component ‹App›" is the file\'s main part.'),
    T('Components', 'constant ‹Index› is a component', 'const Index = () => {', 'Add ", showing:" for one that only shows something, with what it shows under it.'),
    T('Components', 'show:', 'return ( … );', 'What the component shows, one thing per line, indented under it.'),
    T('State', 'keep ‹count›, starting at ‹0›', 'const [count, setCount] = useState(0);', 'Its type in brackets: keep ‹notes› (a list of Note), starting at an empty list. ", changed with ‹setX›" when the setter has another name.'),
    T('State', 'change ‹count› to ‹count plus 1›', 'setCount(count + 1);', '"change ‹count› from ‹c› to ‹c plus 1›" works from its value at the time: setCount((c) => c + 1).'),
    T('State', 'keep a reference ‹box› (to ‹an HTMLDivElement›), starting at nothing', 'const box = useRef<HTMLDivElement>(null);', 'Give it to an element with: with ref {‹box›}.'),
    T('State', 'constant ‹visible› is ‹…›, worked out again whenever ‹notes› changes', 'const visible = useMemo(() => …, [notes]);', ''),
    T('State', 'take ‹toast› from the result of ‹useToast›', 'const { toast } = useToast();', '"take ‹data› as ‹notes› (or an empty list) and ‹isLoading› from …" renames a part and gives its value when it is missing.'),
    T('State', 'keep ‹cart›, starting at ‹an empty list›, changed by ‹cartReducer› with ‹dispatch›', 'const [cart, dispatch] = useReducer(cartReducer, []);', 'The tool cartReducer is given the state and an action, and gives back the new state. Run dispatch with an action to change it.'),
    T('State', 'constant ‹save› is a tool, made again whenever ‹notes› changes', 'const save = useCallback(() => { … }, [notes]);', '", made once" for one that never changes. Its steps go under it.'),
    T('Effects', 'when ‹Card› first appears', 'useEffect(() => { … }, []);', 'The steps under it run once, after the component is first shown.'),
    T('Effects', 'whenever ‹query› changes', 'useEffect(() => { … }, [query]);', '"whenever ‹a› or ‹b› changes" for several.'),
    T('Effects', 'when ‹Card› goes away', 'return () => { … };', 'Inside an effect: its clean-up. One step can go after a comma.'),
    T('Show', '‹a heading› saying "‹Hi {name}›"', '<h2>Hi {name}</h2>', 'Any element\'s words (a block, a paragraph, a button, a list item, a link to "/") or a component by name: a ‹Button›.'),
    T('Show', '‹a Button› saying "‹Save›", running ‹save› when clicked', '<Button onClick={save}>Save</Button>', 'Settings go after commas, in order: styled "…", keyed by …, with ‹name› "…" or {…}, with everything in ‹props›.'),
    T('Show', '‹a button›, when clicked: change ‹open› to ‹true›', '<button onClick={() => setOpen(true)} />', '"when changed with ‹e›: change ‹title› to ‹e.target.value›" names the event.'),
    T('Show', 'only if ‹loading›', '{loading && …}', 'What shows only while it is true goes under it.'),
    T('Show', 'if ‹done›', '{done ? … : …}', 'Then "otherwise" at the same indent; "nothing" under either side shows nothing.'),
    T('Show', 'for each ‹note› in ‹notes›', '{notes.map((note) => …)}', 'Give what it shows a key: keyed by ‹note.id›. Add ", counting with ‹i›" for its place.'),
    T('Show', 'together', '<> … </>', 'Several things shown as one.'),
    T('Show', '{‹title›}', '{title}', 'A value on its own line. "a space" is {" "}.'),
    T('Packs', 'styled as ‹flexible layout, items centred, gap 2›', 'className="flex items-center gap-2"', 'Tailwind classes in words, in order. A class with no words is written in quotes: "hover:bg-accent".'),
    T('Packs', 'a ‹ghost› ‹Button›', '<Button variant="ghost">', 'A shadcn/ui component\'s variant, before its name.'),
    T('Packs', 'a Route for "‹/about›" showing an ‹About›', '<Route path="/about" element={<About />} />', 'react-router. A link in the app: a Link to "‹/about›".'),
    T('Packs', 'every row of the "‹notes›" table in ‹supabase› sorted by "‹created_at›" from the end', 'supabase.from("notes").select("*").order("created_at", { ascending: false })', 'Also: adding ‹note› to …, changing ‹{ done }› in …, deleting from …; then where "‹id›" is ‹id›, at most ‹10›, as a single row.'),
    T('Packs', 'wait for ‹…›, and take ‹data› and ‹error› from it', 'const { data, error } = await …;', ''),
    T('Packs', 'give back the query ‹["notes"]› loaded by ‹fetchNotes›', 'return useQuery({ queryKey: ["notes"], queryFn: fetchNotes });', 'TanStack Query.'),
    T('Packs', 'give back a change made by ‹addNote›', 'return useMutation({ mutationFn: addNote, … });', 'Under it: "when it works" and "when it fails", each with its steps.'),
    T('Packs', 'mark the query ‹["notes"]› in ‹queryClient› as out of date', 'queryClient.invalidateQueries({ queryKey: ["notes"] });', ''),
    T('Packs', 'fail with ‹error› as it is', 'throw error;', '"fail with "…"" makes a new error: throw new Error(…).'),
    T('Packs', 'show an ‹App› in (the element called "‹root›" for sure)', 'createRoot(document.getElementById("root")!).render(<App />);', 'Where a React app starts.'),
  ];
  const WORDS = [['a number', 'number'], ['text', 'string'], ['true or false', 'boolean'], ['anything', 'any'], ['something unknown', 'unknown'], ['a list of Note', 'Note[]'], ['a User or nothing', 'User | null'],
    ['"all" or "done"', '"all" | "done"'], ['a Promise of nothing', 'Promise<void>'], ['a Record of text and a number', 'Record<string, number>'], ['a tool using id (text) giving back nothing', '(id: string) => void'],
    ['name (text, if any)', 'name?: string'], ['inputs (the rest, a list of X)', '...inputs: X[]'], ['read-only id is text', 'readonly id: string;'], ['data assumed to be a Note', 'data as Note'], ['(el for sure)', 'el!'],
    ['text or nothing', 'string | null'], ['a Task without "id"', 'Omit<Task, "id">'], ['a Task with only "id" and "name"', 'Pick<Task, "id" | "name">'], ['a Task with every part optional', 'Partial<Task>'], ['a part name of a Note', 'keyof Note'], ['the type of config', 'typeof config'],
    ['the type of "title" in a Note', 'Note["title"]'], ['a fixed list of text then a number', '[string, number]'], ['an A and also a B', 'A & B'], ['a shape with name (text) and age (a number, if any)', '{ name: string; age?: number }'], ['whether value is a User', 'value is User'],
    ['length of name if it is there', 'name?.length'], ['value is a kind of Date', 'value instanceof Date'], ['the kind of value', 'typeof value'], ['"id" is a part of value', '"id" in value'], ['everything in options', '...options'], ['[1, 2], never changing', '[1, 2] as const'],
    ['shared', 'export'], ['main', 'export default'], ['styled as …', 'className="…" (Tailwind)'], ['keyed by note.id', 'key={note.id}'], ['with everything in props', '{...props}'], ['a space', '{" "}'], ['together', '<>…</>'],
    ['running save when clicked', 'onClick={save}'], ['when open changes', 'onOpenChange'], ['nothing (under if / otherwise)', 'null']];
  const GUIDE = {
    name: 'TypeScript', purpose: 'TypeScript is JavaScript with types: it says what kind of value each name holds, and a checker finds mistakes before the program runs. React builds pages from components: tools that give back what to show (JSX, elements like HTML with {values} in them).',
    rules: [['Types say what a name holds', 'set total (a number) to 0. The checker stops text going where a number belongs.'], ['Shapes', 'define shape Note lists the parts an object has, one per line.'], ['Components show things', 'A component\'s "show:" is what it puts on the page; React shows it again when its props or state change.'], ['State', 'keep count, starting at 0 keeps a value between showings; change count to … shows the change.'], ['Effects', '"when Card first appears" and "whenever query changes" run steps after the page is shown.']],
    section: 'A TypeScript file, in sentences. Every Mechanics (JavaScript) sentence works here too; exact lines start with ts: (tsx: in a .tsx file).',
  };
  const OPENS_BLOCK = new RegExp(String.raw`^\s*(?:define (?:shared |main )?(?:component|shape|choices|class) |define (?:shared )?type .+ as (?:a shape|one of these)|constant [\w$]+(?: \(.+\))? is a component|when \S+(?: \S+)? is read\b|when \S+(?: \S+)? is set (?:for the whole class )?to |.*\ba tool (?:for any|that finishes later|using) (?!.* giving back )|show:?\s*$|when \S+ (?:first appears|goes away)\s*$|whenever .+ changes|give back a change made by |when it (?:works|fails)\s*$|only if |together\s*$)|` + root.IntuiWeb.OPENS_BLOCK.source, 'i');

  root.IntuiTs = { compileTs, typeTs, paramTs, ext: extFor, tailwindWords, tailwindClasses, TEMPLATES, WORDS, GUIDE, OPENS_BLOCK, BASIC, LIST_OF, propPhrase };
})(typeof window !== 'undefined' ? window : globalThis);
