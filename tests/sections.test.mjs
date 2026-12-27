// Insert Section (lang/sections.js, lang/sections/*.js): every language has a list, every section in it makes code its
// language can read, and each goes where the cursor is without breaking what's there.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { loadEngine, loadTreeSitter, LIBRARY_PACKS, ROOT } from './helpers/engine.mjs';

const E = loadEngine();
const w = { console }; w.window = w; vm.createContext(w);
const PACKS = readdirSync(path.join(ROOT, 'lang/sections')).map(f => 'lang/sections/' + f);
for (const f of ['lang/languages.js', ...LIBRARY_PACKS, 'lang/library.js', ...PACKS, 'lang/sections.js']) vm.runInContext(readFileSync(path.join(ROOT, f), 'utf8'), w, { filename: f });
const S = w.IntuiSections, LANGS = w.IntuiLanguages, plain = (x) => JSON.parse(JSON.stringify(x));
const own = (lang) => S.list(lang).filter(g => !g.project).flatMap(g => g.items);
const filled = (t) => t.replace(/‹([^›]*)›/g, '$1');
const indent = (t) => t.replace(/^(?=.)/gm, '    ');

const PAGE = ['button', 'big text box', 'box', 'list', 'text box', 'form'].map((k, i) => `add a ${k} called ${['button', 'message', 'menu', 'items', 'box', 'form'][i]}${k === 'button' ? ' saying "Go"' : ''}`).join('\n') + '\nadd a drawing area called game 480 by 270';
const web = (role, text) => E.WEB.compileWebsite({ sections: ['structure', 'styling', 'mechanics'].map(id => ({ id, file: id, text: id === role ? text : id === 'structure' ? PAGE : '' })) }).results[role];
const compile = {
  html: (t) => web('structure', t), css: (t) => web('styling', t), js: (t) => web('mechanics', t),
  python: (t) => E.L.compileProject({ sections: [{ id: 'main', file: 'main', text: t }] }).results.main,
  cpp: (t) => E.CPP.compileCppProject({ kind: 'cpp', sections: [{ id: 'program', file: 'program', text: t }] }).results.program,
  arduino: (t) => E.CPP.compileCppProject({ kind: 'arduino', sections: [{ id: 'sketch', file: 'sketch', text: t }] }).results.sketch,
  ts: (t) => E.TS.compileTs({ id: 'x', file: 'typescript', text: t }, null, { lang: 'ts' }),
  tsx: (t) => E.TS.compileTs({ id: 'x', file: 'typescript', text: t }, null, { lang: 'tsx' }),
};
const GRAMMAR = { js: 'javascript', ts: 'typescript', tsx: 'tsx', cpp: 'cpp', arduino: 'cpp' };
const errorsOf = (r) => plain(r.info.flatMap(i => i.errs));
const firstError = (n) => (n.type === 'ERROR' || n.isMissing() ? n : n.children.map(firstError).find(Boolean) || null);
/* A piece on its own, in what it needs round it to be a whole file. */
const whole = {
  tsx: (t) => (/^(?:keep|when|whenever)\b/.test(t) ? `define component Card using query:\n${indent(t)}\n    show:\n        a paragraph saying "x"` : t),
  zig: (t) => (/^(?:fn|const|pub|test)\b/.test(t) ? t : `fn f() void {\n${t}\n}`),
  scala: (t) => (/^(?:def|case class|val)\b/.test(t) ? t : `def f(): Unit = {\n${t}\n}`),
  solidity: (t) => (/^contract\b/.test(t) ? t : `contract C {\n${/^require/.test(t) ? `function f() public {\n${t}\n}` : t}\n}`),
  php: (t) => '<?php\n' + t,
};

test('sections: every language a file can be in has a list, in groups, with no two things of the same name', () => {
  for (const l of LANGS.LANGUAGES) {
    const items = own(l.id);
    assert.ok(items.length >= 2, `${l.id} has ${items.length}`);
    assert.equal(new Set(items.map(i => i.title)).size, items.length, `${l.id}: ${items.map(i => i.title)}`);
    for (const i of items) { assert.ok(i.about && i.about.length <= 64, `${l.id} ${i.title}: ${i.about}`); assert.ok(i.text.split('\n').length <= 20, `${l.id} ${i.title} is small`); }
  }
  for (const l of S.languages()) assert.ok(LANGS.byId(l), `${l} is a language`);
  // general languages: the kinds of project they're used for, and things under each
  for (const l of ['python', 'cpp', 'js']) assert.ok(S.list(l).filter(g => g.project).length >= 8, l);
});

for (const lang of S.languages()) {
  test(`sections: ${lang}: every one makes code that reads`, async () => {
    const T = await loadTreeSitter();   // (one for each language: a grammar can upset the next)
    const grammar = GRAMMAR[lang] || LANGS.byId(lang).grammar;
    for (const it of own(lang)) {
      let code = (whole[lang] || ((t) => t))(filled(it.text));
      if (compile[lang]) {
        // a sketch's steps are put in one of its two parts, as the button does
        if (lang === 'arduino') code = filled(S.place(it, { lang, lines: [''], line: 0, sentence: () => true }).lines.join('\n'));
        const r = compile[lang](code);
        assert.deepEqual(errorsOf(r), [], `${it.title}\n${code}`);
        code = r.text;
      }
      if (lang === 'json') { JSON.parse(code); continue; }
      if (!grammar) continue;
      let tree;
      try { tree = await T.parse(grammar, code + '\n'); } catch (e) { if (/Incompatible language version/.test(String(e))) return; throw e; }
      const bad = tree.rootNode.hasError() && firstError(tree.rootNode);
      assert.ok(!bad, `${it.title}: can't read line ${bad && bad.startPosition.row + 1}\n${code}`);
    }
  });
}

/* ---- where they go ---- */
const find = (lang, title) => own(lang).find(i => i.title === title);
/* Put in at the line with ▮ (taken out first): the text after, with what's selected in [ ]. */
function put(lang, title, text, isSay = () => true) {
  const lines = text.split('\n'), line = lines.findIndex(l => l.includes('▮'));
  lines[line] = lines[line].replace('▮', '');
  const r = S.place(find(lang, title), { lang, lines, line, sentence: (n) => isSay(lines[n]), cssOf: (s) => E.WEB.cssPropsFor(s, { notes: [], warns: [], errs: [] }) });
  const out = lines.slice(); out.splice(r.from, r.to - r.from, ...r.lines);
  if (r.select) { const s = r.select; out[s.line] = out[s.line].slice(0, s.start) + '[' + out[s.line].slice(s.start, s.end) + ']' + out[s.line].slice(s.end); }
  return out.join('\n');
}
const code = () => false;

test('sections: goes in at the cursor, in the block it is in, with the first blank selected', () => {
  assert.equal(put('html', 'Text box', '▮'), 'add a text box called [‹name›] with hint "Type here"');
  assert.equal(put('html', 'Text box', 'add a form called f▮\n    add a paragraph "x"\nadd a footer'), 'add a form called f\n    add a text box called [‹name›] with hint "Type here"\n    add a paragraph "x"\nadd a footer');
  assert.equal(put('python', 'Wait', 'if a is 1:▮\nshow a'), 'if a is 1:\n    wait [‹1›] seconds\nshow a');
  assert.equal(put('html', 'Button', '<main>▮\n  <p>x</p>\n</main>', code), '<main>\n  add a button called [‹go›] saying "Go"\n  <p>x</p>\n</main>');
});

test('sections: a CSS style goes in the rule the cursor is in, or makes one; an animation goes between rules', () => {
  assert.match(put('css', 'Shadow', '▮'), /^style group \[‹card›\]:\n {4}shadow 0 across/);
  assert.equal(put('css', 'Rounded corners', 'style group a:\n    text colour red▮\n\nstyle group b: bold'), 'style group a:\n    text colour red\n    rounded corners 12\n\nstyle group b: bold');
  assert.equal(put('css', 'Rounded corners', '.a {\n  color: red;▮\n}', code), '.a {\n  color: red;\n  border-radius: 12px;\n}');
  assert.match(put('css', 'Fades in', 'style group a:\n    text colour red▮\n    bold\n\nstyle group b: bold'), /^style group a:\n {4}text colour red\n {4}bold\n\ndefine animation fade-in:/);
  assert.match(put('css', 'Fades in', '.a {\n  color: red;▮\n  margin: 0;\n}\n.b { }', code), /^\.a \{\n {2}color: red;\n {2}margin: 0;\n\}\n\ndefine animation fade-in:[^]*\n\n\.b \{ \}$/);
  assert.match(put('css', 'Rounded corners', '.a { color: red; }▮', code), /^\.a \{ color: red; \}\n\nstyle group \[‹card›\]:\n {4}rounded corners 12$/);
});

test('sections: a sketch\'s steps go in "over and over", and what is done once in "when the board starts"', () => {
  const sketch = 'set led to 13▮\n\nwhen the board starts:\n    make pin 13 an output\n\nover and over:\n    turn pin 13 on';
  assert.equal(put('arduino', 'Beep', sketch), sketch.replace('▮', '') + '\n    play a tone of [‹440›] on pin 8 for 200 milliseconds');
  assert.match(put('arduino', 'Start the messages', sketch), /make pin 13 an output\n {4}start the serial monitor at \[‹9600›\]\n\nover/);
  assert.match(put('arduino', 'Beep', '▮'), /^over and over:\n {4}play a tone/);
  assert.equal(put('arduino', 'Beep', 'void loop() {\n  digitalWrite(13, HIGH);▮\n}', code), 'void loop() {\n  digitalWrite(13, HIGH);\n  play a tone of [‹440›] on pin 8 for 200 milliseconds\n}');
});

test('sections: a whole sketch put in a sketch joins its two parts: it never makes a second of either', () => {
  let lines = 'when the board starts:\n    make pin 13 an output\n\nover and over:\n    turn pin 13 on'.split('\n');
  const lib = S.list('arduino').flatMap(g => g.items).filter((i, k, a) => a.findIndex(x => x.id === i.id) === k && /^(?:when the board starts|over and over)/m.test(i.text));
  assert.ok(lib.length >= 5);
  for (const item of lib) {
    let now = lines.slice();
    for (const p of S.pieces(item, 'arduino', now)) { const r = S.place(p, { lang: 'arduino', lines: now, line: 0, sentence: () => true }); now.splice(r.from, r.to - r.from, ...r.lines); }
    const errs = errorsOf(compile.arduino(filled(now.join('\n'))));
    assert.deepEqual(errs, [], `${item.title}\n${now.join('\n')}`);
  }
});

test('sections: code never goes in the middle of a call; a function goes outside the one the cursor is in, a method in its class', () => {
  assert.equal(put('js', 'Hide it', 'run(\n  1,▮\n  2\n);\nend();', code), 'run(\n  1,\n  2\n);\nhide [‹box›]\nend();');
  assert.match(put('go', 'Function', 'func main() {\n\tx := 1▮\n\tprintln(x)\n}\n', code), /println\(x\)\n\}\n\nfunc \[add\]\(a, b int\) int \{/);
  assert.match(put('java', 'Method', 'class A {\n    void b() {\n        c();▮\n    }\n}', code), /c\(\);\n {4}\}\n\n {4}static int \[add\]\(int a, int b\) \{\n {8}return a \+ b;\n {4}\}\n\n\}$/);
  assert.equal(put('rust', 'If, otherwise', 'fn main() {▮\n    x();\n}', code).split('\n')[1], '    if [score] > 10 {');
});

/* The brackets in code still open at its end, or closed without being open: text in quotes and comments left out. */
function unbalanced(code) {
  const open = [], pair = { ')': '(', ']': '[', '}': '{' };
  const bare = code.replace(/\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|`(?:[^`\\]|\\.)*`/g, '');
  for (const c of bare) { if ('([{'.includes(c)) open.push(c); else if (pair[c]) { if (open.pop() !== pair[c]) return `a ${c} too many`; } }
  return open.length ? `${open.join(' ')} never closed` : null;
}

test('Unity: a part turned back into code brings every bracket its sentences open and close, whatever follows it, in every language', () => {
  vm.runInContext(readFileSync(path.join(ROOT, 'lang/unity.js'), 'utf8'), w, { filename: 'lang/unity.js' });
  const U = w.IntuiUnity, W = { compile: (lang, text) => (compile[lang] ? compile[lang](text) : null) };
  const templates = { css: [E.WEB, 'styling'], js: [E.WEB, 'mechanics'], ts: [E.TS, 'typescript'], tsx: [E.TS, 'typescript'], cpp: [E.CPP, 'program'], arduino: [E.CPP, 'sketch'], python: [E.L, 'main'] };
  // CSS blocks around other styles, in full (their sentences are headings on their own)
  const more = { css: ['on screens narrower than 600px:\n    style group a: bold', 'on screens wider than 900px:\n    style group a: bold\n    style group b:\n        text colour red\n        background navy', 'define animation spin:\n    from: see-through\n    to: solid', 'on screens narrower than 600px:\n    css: .a {\n    css:   color: red;\n    css: }'] };
  const wrong = [], tried = {};
  for (const [lang, [writer, folder]] of Object.entries(templates)) {
    const texts = own(lang).map(i => filled(i.text)).concat(more[lang] || [], plain(writer.TEMPLATES).filter(t => t.sections.includes(folder) && !/^otherwise\b/.test(t.pattern)).map(t => filled(t.pattern)));
    const after = own(lang).map(i => filled(i.text)).find(t => !/\n/.test(t)) || filled(own(lang)[0].text);
    for (const text of texts) for (const next of ['', after]) {
      const lines = (next ? text + '\n' + next : text).split('\n');
      const regions = [{ from: 0, to: lines.length - 1, original: null, words: lines.slice(), base: '' }];
      const r = U.reRegex(lang, lines, regions, 0, W);
      if (!r.ok) continue;
      tried[lang] = (tried[lang] || 0) + 1;
      const bad = unbalanced(plain(r.lines).join('\n'));
      if (bad && !unbalanced(compile[lang](lines.join('\n')).text)) wrong.push(`${lang}: ${bad}\n${lines.join('\n')}\n→\n${r.lines.join('\n')}`);
    }
  }
  assert.deepEqual(wrong.slice(0, 5), [], `${wrong.length} parts lose or gain a bracket`);
  for (const lang of Object.keys(templates)) assert.ok(tried[lang] >= 15, `${lang}: only ${tried[lang] || 0} parts tried`);
});
