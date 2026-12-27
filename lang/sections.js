/* IntuaCode sections: what the Insert Section button lists for the open file, and where a section goes.
 *   IntuiSections.list(lang)            -> [{ title, items: [{ id, title, about, text, write, top, styles }] }]   (lang/sections/*.js,
 *                                          then the Library's parts written in that language, by kind of project)
 *   IntuiSections.place(item, view)     -> { from, to, lines, select: { line, start, end } | null, code }
 *       view: { lang, lines, line, sentence(n) -> is line n a sentence?, cssOf?(style) -> [[property, value]] }
 *       lines[from..to) are replaced by `lines` (from === to: only put in); `code`: they are the language's own code.
 *   IntuiSections.pieces(item, lang, lines) -> [item], or the pieces it goes in as when its parts are already there (Arduino)
 * No DOM. */
(function (root) {
  'use strict';
  const LANGS = root.IntuiLanguages, LIB = root.IntuiLibrary;
  const SLOT = /‹([^›]*)›/;

  function parse(text) {
    const by = {};
    let langs = [], group = null, item = null;
    const close = () => { if (item) { item.text = item.lines.join('\n').replace(/\s+$/, ''); delete item.lines; item = null; } };
    for (const line of String(text).split('\n')) {
      let m;
      if ((m = line.match(/^@@([a-z ]+)$/))) { close(); langs = m[1].split(' '); group = null; continue; }
      if ((m = line.match(/^== (.+)$/))) { close(); group = { title: m[1], items: [] }; for (const l of langs) (by[l] = by[l] || []).push(group); continue; }
      if (group && (m = line.match(/^--([\^~!]?) ([^|]+?)(?: \| (.+))?$/))) {
        close();
        item = { id: `${langs[0]}:${m[2]}`, title: m[2], about: m[3] || '', lines: [], top: m[1] === '^', styles: m[1] === '~', setup: m[1] === '!' };
        group.items.push(item); continue;
      }
      if (item) item.lines.push(line);
    }
    close();
    return by;
  }
  let packs = null;
  const all = () => packs || (packs = (root.IntuiSectionPacks || []).map(parse).reduce((a, b) => { for (const l of Object.keys(b)) a[l] = (a[l] || []).concat(b[l]); return a; }, {}));

  // a part whose sides are in several files (a page and its script, two programs that talk): the Library adds all of them
  const oneSide = (p) => p.group === 'integration' || p.variants.some(x => x.lang === 'html');
  /* A language's list: its own small sections, then the Library's parts by the kinds of project they're used in. A page
     and its styling only have their own: their Library parts are one side of something with a script to it. */
  function list(lang) {
    const l = LANGS && LANGS.byId(lang), write = l ? l.write : 'text';
    const out = (all()[lang] || []).map(g => ({ title: g.title, items: g.items.map(i => ({ ...i, write })) }));
    if (LIB && write !== 'text' && lang !== 'html' && lang !== 'css') {
      const c = LIB.catalog();
      for (const t of c.types) {
        const items = [];
        for (const id of t.parts) {
          const p = c.partById[id], v = p && !oneSide(p) && p.variants.find(x => x.lang === lang && x.write === write);
          if (v) items.push({ id: `lib:${id}`, title: p.title, about: p.about, text: v.text.replace(/\s+$/, ''), write, top: true, styles: false, library: id });
        }
        if (items.length) out.push({ title: t.title, items, project: true });
      }
    }
    return out;
  }

  const blank = (l) => !/\S/.test(l || '');
  const indentOf = (l) => (l || '').match(/^\s*/)[0];
  const width = (s) => s.replace(/\t/g, '    ').length;
  /* What each line of code leaves open: the lines that opened the brackets still open after it. */
  function openAfter(lines, isCode, hash) {
    const stack = [], out = [];
    let long = false;   // in a comment over several lines
    lines.forEach((l, n) => {
      if (isCode(n)) {
        let t = l;
        if (long) { const e = t.indexOf('*/'); if (e < 0) { out.push(stack.slice()); return; } t = t.slice(e + 2); long = false; }
        t = t.replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\\n]|\\.)+'|`(?:[^`\\]|\\.)*`/g, '').replace(/\/\*.*?\*\//g, '').replace(hash ? /#.*$/ : /(^|[^:])\/\/.*$/, '$1');
        const c = t.indexOf('/*'); if (c >= 0) { t = t.slice(0, c); long = true; }
        for (const ch of t) { if ('([{'.includes(ch)) stack.push({ ch, line: n }); else if (')]}'.includes(ch) && stack.length) stack.pop(); }
      }
      out.push(stack.slice());
    });
    return out;
  }
  const HOLDS = /\b(?:class|interface|enum|struct|namespace|contract|library|object|impl|trait|extension|mixin|module|record|union|actor|protocol)\b/;   // what tools can be written straight inside
  const HASHY = new Set(['python', 'ruby', 'bash', 'elixir', 'yaml', 'toml']);

  function place(item, view) {
    const { lang, lines } = view, isSay = item.write === 'sentences', hash = HASHY.has(lang);
    let n = Math.max(0, Math.min(view.line, lines.length - 1)), body = item.text.split('\n'), top = item.top, code = !isSay;
    const said = (k) => isSay && view.sentence(k);
    const open = lang === 'html' ? lines.map(() => []) : openAfter(lines, (k) => !said(k) && !blank(lines[k]), hash);
    const before = (k) => (k > 0 ? open[k - 1] : []);

    if (lang === 'css') {
      const curly = open[n].filter(o => o.ch === '{'), at = curly.length ? lines[curly[curly.length - 1].line] : '';
      const inRule = curly.length && !/^\s*@/.test(at), first = body[0];
      let head = -1;   // the sentence rule the cursor is in ("style group card:")
      if (said(n) || blank(lines[n])) for (let k = n; k >= 0 && head < 0; k--) {
        if (blank(lines[k])) { if (k === n && indentOf(lines[k])) continue; break; }
        if (!said(k)) break;
        if (/:\s*$/.test(lines[k]) && /^\s*(?:style|when|before|after|on|in|at)\b/i.test(lines[k])) { if (/^\s*(?:on|in|when)\b/i.test(lines[k]) && !/\b(?:is|are) \w+:\s*$/.test(lines[k])) break; head = k; } else if (!indentOf(lines[k])) break;
      }
      if (item.styles && (head >= 0 || inRule)) {
        body = body.slice(1).map(l => l.replace(/^ {4}/, ''));
        if (inRule) {   // among a rule's own CSS: the styles as CSS
          const props = body.flatMap(l => view.cssOf(l));
          body = props.map(([p, v]) => `${p}: ${v};`); code = true;
        }
      } else if (item.styles || /^\S/.test(first)) top = true;
    }

    /* A sketch's steps go in one of its two parts: where the cursor is when it's in one, else at the end of the
       right one ("over and over", or "when the board starts" for what's done once), written round them if it isn't there. */
    if (lang === 'arduino' && !top) {
      const PART = item.setup ? /^(?:when the board starts\b|void\s+setup\b)/i : /^(?:over and over\b|void\s+loop\b)/i, ANY = /^(?:when the board starts|over and over|void\s|define\b)/i;
      let k = n; while (k > 0 && !/^[^\s}]/.test(lines[k])) k--;
      let end = k; while (end + 1 < lines.length && !/^[^\s}]/.test(lines[end + 1])) end++;
      const within = ANY.test(lines[k]) && (n === k || indentOf(lines[n]) || (open[n].length > 0)) && (!item.setup || PART.test(lines[k]));
      if (!within) {
        const at = lines.findIndex(l => PART.test(l));
        if (at < 0) { body = [item.setup ? 'when the board starts:' : 'over and over:', ...body.map(l => (l ? '    ' + l : l))]; top = true; }
        else {
          n = at;
          if (said(at)) for (let j = at + 1; j < lines.length && (blank(lines[j]) || indentOf(lines[j])); j++) { if (!blank(lines[j])) n = j; }
          else while (n + 1 < lines.length && open[n + 1].length) n++;
          if (n > at) { let first = at + 1; while (blank(lines[first])) first++; body = body.map(l => l); const b = indentOf(lines[first]); return finish(n + 1, n + 1, body.map(l => (l ? b + l : l))); }
        }
      }
    }

    if (top) {   // out of whatever the cursor is in
      while (n < lines.length - 1) {
        const inside = open[n].filter((o, i, s) => !(o.ch === '{' && HOLDS.test(lines[o.line]) && s.slice(0, i).every(x => x.ch === '{' && HOLDS.test(lines[x.line]))) && !(lang === 'css' && /^\s*@/.test(lines[o.line])));
        let k = n + 1; while (k < lines.length && blank(lines[k])) k++;
        const next = k < lines.length ? lines[k] : null;
        const deeper = (isSay || hash) && next != null && width(indentOf(next)) > 0 && (said(k) || hash) && !blank(lines[n]);
        if (!inside.length && !deeper) break;
        n++;
      }
    } else while (n < lines.length - 1 && open[n].some(o => o.ch !== '{')) n++;   // not in the middle of a call or a list

    const cur = lines[n], empty = blank(cur);
    let base = indentOf(cur);
    if (top) { const held = open[n].filter(o => o.ch === '{'); base = held.length ? indentOf(lines[held[held.length - 1].line]) + '    ' : ''; }
    else if (!empty) {
      let k = n + 1; while (k < lines.length && blank(lines[k])) k++;
      const next = k < lines.length ? indentOf(lines[k]) : '';
      if (k < lines.length && width(next) > width(base)) base = next;
      else if ((said(n) || hash) && /:\s*$/.test(cur) || (!said(n) && open[n].length > before(n).length)) base += '    ';
    } else if (!base && !hash && !said(n)) {
      let k = n - 1; while (k >= 0 && blank(lines[k])) k--;
      if (k >= 0 && !said(k)) base = indentOf(lines[k]) + (open[k].length > before(k).length || (lang === 'html' && /^\s*<(?!\/|!|(?:img|input|br|hr|meta|link)\b)[^>]*>\s*$/.test(lines[k])) ? '    ' : '');
    }

    let out = body.map(l => (l ? base + l : l));
    const from = empty ? n : n + 1, to = empty ? n + 1 : n + 1;
    // room round what stands on its own
    if (top) {
      if (from > 0 && !blank(lines[from - 1])) out.unshift('');
      if (to < lines.length && !blank(lines[to])) out.push('');
    }
    return finish(from, to, out);

    function finish(from, to, out) {
    let select = null;
    for (let i = 0; i < out.length && !select; i++) { const m = out[i].match(SLOT); if (m) select = { line: from + i, start: m.index, end: m.index + m[0].length }; }
    if (code && select) {   // code can't hold a ‹blank›: the word in it, selected
      const l = select.line - from, m = out[l].match(SLOT);
      select.end = select.start + m[1].length;
      out = out.map(x => x.replace(/‹([^›]*)›/g, '$1'));
    }
    return { from, to, lines: out, select, code };
    }
  }

  /* A sketch has one "when the board starts" and one "over and over": a section with its own of either, put in a sketch
     that has them, goes in as its pieces (what stands on its own, then the steps for each part). */
  function pieces(item, lang, lines) {
    if (lang !== 'arduino' || !lines.some(l => /^(?:when the board starts\b|over and over\b|void\s+(?:setup|loop)\b)/i.test(l))) return [item];
    const rest = [], setup = [], loop = [];
    let to = rest;
    for (const l of item.text.split('\n')) {
      if (/^when the board starts\b/i.test(l)) { to = setup; continue; }
      if (/^over and over\b/i.test(l)) { to = loop; continue; }
      if (/^\S/.test(l)) to = rest;
      to.push(to === rest ? l : l.replace(/^ {4}/, ''));
    }
    if (!setup.length && !loop.length) return [item];
    return [[rest, { top: true }], [setup, { top: false, setup: true }], [loop, { top: false, setup: false }]]
      .map(([ls, how]) => ({ ...item, ...how, text: ls.join('\n').replace(/\n{3,}/g, '\n\n').replace(/^\n+|\s+$/g, '') })).filter(p => p.text);
  }

  root.IntuiSections = { parse, list, pieces, place, languages: () => Object.keys(all()) };
})(typeof window !== 'undefined' ? window : globalThis);
