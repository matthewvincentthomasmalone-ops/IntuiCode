// CSS in plain words: every style, selector and @rule in the vocabulary, both ways (the CSS as sentences, and those
// sentences back as exactly that CSS), and none of it left looking like CSS.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { loadConverter, ROOT } from './helpers/engine.mjs';

const { WEB, convert } = await loadConverter();
const clean = () => ({ notes: [], warns: [], errs: [] });
/* What's left of a line that isn't plain: an exact line, "prop: value", brackets, the raw functions. */
const cssy = (l) => /^\s*css:/.test(l) || /[{}>]|\bwhat matches\b|(?:var|rgba?|calc|clamp|translate\w*|scale|rotate|repeat|minmax)\(/.test(l) || /(?:^\s*|[:,] )[a-z]+(?:-[a-z]+)*: \S/.test(l.replace(/^\s*(?:style|when|before|after|on|in|at|if|load|define)\b[^:]*:/, ''));
const say = (css) => { const r = convert('css', css, { ids: {}, groups: [] }); assert.ok(r.ok && r.exact, `${css}\n${r.reason || ''}`); return r.text.trim(); };

test('css words: every value in the vocabulary is said in words, and the words give back that value', () => {
  let n = 0;
  for (const [prop, values] of Object.entries(WEB.CSS_SAY)) for (const [value, words] of Object.entries(values)) {
    const inf = clean(), got = WEB.cssPropsFor(words, inf);
    assert.deepEqual([JSON.parse(JSON.stringify(got)), [...inf.errs]], [[[prop, value]], []], `"${words}"`);
    const said = say(`.a { ${prop}: ${value}; }`);
    assert.ok(!cssy(said), `${prop}: ${value} → ${said}`);
    n++;
  }
  assert.ok(n > 150, `only ${n}`);
});

test('css words: every property with a plain name is said by it, with numbers, colours and shared values', () => {
  const eg = { size: ['12px', '1.5rem', '50%', 'var(--gap)', 'calc(100% - 20px)'], sizes: ['4px 8px', '0'], colour: ['#ff0000', 'var(--main)', 'rgba(0, 0, 0, 0.5)'], tracks: ['1fr 2fr', '200px auto'], as: ['2'] };
  for (const { prop, kind } of WEB.CSS_NAMES) for (const v of prop === 'background-image' ? ['url("a.png")'] : eg[kind] || []) {
    const said = say(`.a { ${prop}: ${v}; }`);
    assert.ok(!cssy(said), `${prop}: ${v} → ${said}`);
  }
});

test('css words: selectors, states, pieces and @rules', () => {
  const words = {
    '.card h2 { color: red; }': 'style medium headings inside group card: text colour red',
    'nav a:hover { color: red; }': 'when links inside navigation bar are hovered: text colour red',
    'ul > li:last-child { color: red; }': 'style list items that are last directly inside bulleted lists: text colour red',
    '.a.b { color: red; }': null, 'h2 + p { color: red; }': null, 'input:disabled { color: red; }': null, '.a::before { content: "x"; }': 'before group a: showing "x"',
    'input::placeholder { color: red; }': null, 'tr:nth-child(odd) { color: red; }': null, 'a[target="_blank"] { color: red; }': null,
    '@media (min-width: 640px) and (max-width: 1024px) { .a { color: red; } }': null, '@media print { .a { display: none; } }': 'when printed:\n    style group a: hidden',
    '@media (prefers-color-scheme: dark) { .a { color: red; } }': 'in dark mode:\n    style group a: text colour red',
    '@media (prefers-reduced-motion: reduce) { .a { animation: none; } }': null,
    '@font-face { font-family: "B"; src: url("b.woff2") format("woff2"); }': 'load a font:\n    fonts "B"\n    loaded from url("b.woff2") format("woff2")',
    '@keyframes spin { from { opacity: 0; } to { opacity: 1; } }': null,
  };
  for (const [css, want] of Object.entries(words)) {
    const said = say(css);
    assert.ok(!cssy(said), `${css} → ${said}`);
    if (want) assert.equal(said, want);
  }
});

test('css words: a rule with three styles or more has each on its own line; one or two stay beside it', () => {
  assert.equal(say('.a { color: red; margin: 0; }'), 'style group a: text colour red, space around 0');
  assert.equal(say('.a { color: red; margin: 0; padding: 4px; }'), 'style group a:\n    text colour red\n    space around 0\n    space inside 4');
});

test('css words: only what has no words stays CSS, on a line of its own, and the rest of its rule is still said', () => {
  const said = say('.a { color: red; caret-shape: block; padding: 4px; }');
  assert.equal(said, 'style group a:\n    text colour red\n    css: caret-shape: block;\n    space inside 4');
});

test('css words: IntuaCode\'s own style sheets come back exact, almost all of them in words', () => {
  for (const f of ['app.css', 'site/home.css']) {
    const lines = say(readFileSync(path.join(ROOT, f), 'utf8')).split('\n').filter(l => l.trim()), left = lines.filter(cssy);
    assert.ok(left.length / lines.length < 0.05, `${f}: ${left.length} of ${lines.length}`);
  }
});

test('CSS with a } missing is read as browsers read it, with its blocks closed at the end, and the block is named', () => {
  const styles = '.a {\n  color: red;\n}\n', groups = { groups: ['a', 'b', 'top'] };
  const media = convert('css', styles + '@media (max-width: 600px) {\n  .top {\n    color: red;\n  }\n.b {\n  color: blue;\n}\n', groups);
  assert.equal(media.text, 'style group a: text colour red\non screens narrower than 600px:\n    style group top: text colour red\n    style group b: text colour blue\n');
  assert.deepEqual([media.exact, media.unclosed], [true, 4]);
  const rule = convert('css', styles + '.b {\n  color: blue;', groups);
  assert.deepEqual([rule.text, rule.unclosed], ['style group a: text colour red\nstyle group b: text colour blue\n', 4]);
  // braces in quotes, comments and addresses aren't blocks
  for (const css of ['.a::before {\n  content: "{";\n}\n', '/* { */\n.a {\n  color: red;\n}\n', '.a {\n  background: url(a{b.png);\n}\n']) assert.equal(convert('css', css, groups).unclosed, undefined, css);
});
