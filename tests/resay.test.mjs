// A part the app said in sentences with an older translator, still holding lines of exact code: opening the file says it
// again with today's, in Split Mode and Unity, and never touches one that was edited (in the app itself, Chrome or Edge).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers/engine.mjs';
import { findChrome, openBrowser } from './helpers/browser.mjs';

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const ORIGIN = 'http://intuacode.localhost';
function serveApp(req) {
  const url = new URL(req.url);
  if (url.origin !== ORIGIN) return { status: 404, body: '' };
  if (url.pathname === '/') return { type: 'text/html', body: `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"></head><body>\n${readFileSync(path.join(ROOT, 'index.html'), 'utf8')}\n</body></html>` };
  const file = path.join(ROOT, decodeURIComponent(url.pathname));
  if (!file.startsWith(ROOT + path.sep) || !existsSync(file) || !statSync(file).isFile()) return { status: 404, body: '' };
  return { type: TYPES[path.extname(file)] || 'application/octet-stream', body: readFileSync(file) };
}
const VENDOR = existsSync(path.join(ROOT, 'vendor/tree-sitter/tree-sitter.js'));   // (the page's parsers, which npm run vendor fetches)
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const CSS = ':root {\n  --brand: #d9822b;\n}\nbody {\n  font-family: "Inter", sans-serif;\n  margin: 0;\n}\n.top {\n  background: var(--brand);\n  color: white;\n}'.split('\n');
const JS = 'let total = 0;\ntotal = total + 1;'.split('\n');
// what an older translator left: every line as exact code, in one part
const old = (prefix, code) => ({ words: code.map(l => prefix + l), region: { from: 0, to: code.length - 1, original: code, words: code.map(l => prefix + l), base: '', check: { exact: true, reason: null } } });

test('a part an older translator left as code is said again when its file is opened, unless it was edited', { skip: (!findChrome() && 'no Chrome or Edge') || (!VENDOR && 'no vendor/tree-sitter (npm run vendor)') }, async () => {
  const browser = await openBrowser();
  try {
    const tab = await browser.tab();
    await tab.open(ORIGIN + '/', { serve: serveApp });
    const until = async (cond, what) => { for (let i = 0; i < 150; i++) { if (await tab.run(`!!(${cond})`).catch(() => false)) return; await sleep(100); } throw new Error(`waited for ${what}`); };
    const value = (id) => tab.run(`document.getElementById(${JSON.stringify(id)}).value`);
    const openFile = (id) => tab.run(`document.querySelector('#tree [data-id="${id}"]').click()`);
    await until('document.getElementById("ta") && document.getElementById("ta").value', 'the app');
    await tab.run('(() => { const w = document.getElementById("welcomeModal"); if (!w.hidden) document.getElementById("welcomeLook").click(); return true; })()');
    await openFile('styling');
    await until('localStorage.getItem("intuicode.project.v1")', 'the project kept');
    const project = JSON.parse(await tab.run('localStorage.getItem("intuicode.project.v1")'));
    const start = async (mode, active, files) => {
      const p = JSON.parse(JSON.stringify(project)), views = {};
      p.active = active;
      for (const [id, { text, region }] of Object.entries(files)) { p.sections.find(s => s.id === id).text = text; views[id] = { text, regions: [region] }; }
      const put = Object.entries({ 'intuicode.project.v1': p, 'intuicode.unity.v2': views, 'intuicode.mode.v1': mode }).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(JSON.stringify(v))});`).join('');
      await tab.run(`(() => { window.__old = true; window.addEventListener('pagehide', () => { ${put} }); setTimeout(() => location.reload(), 0); return true; })()`);
      await until('!window.__old && document.querySelector("#tree [data-id]")', 'the app again');
    };
    const css = old('css: ', CSS), js = old('js: ', JS);
    const files = { styling: { text: css.words.join('\n'), region: css.region }, mechanics: { text: js.words.join('\n'), region: js.region } };
    const SAID = /^shared colour brand is #d9822b\nstyle the page:.*\nstyle group top: background the colour brand, text colour white$/s;

    // Split Mode, opened on the file as it was left
    await start('write', 'styling', files);
    await until('!/^css:/m.test(document.getElementById("ta").value)', 'Styling in sentences in Split Mode');
    assert.match(await value('ta'), SAID);
    // another language, by opening its file
    await openFile('mechanics');
    await until('!/^js:/m.test(document.getElementById("ta").value)', 'Mechanics in sentences');
    // and its own code is still what Original Code gives
    await openFile('styling');
    await tab.run('document.getElementById("modeUnity").click()');
    await until('document.getElementById("uTa").value.startsWith("shared colour")', 'the same in Unity');
    await tab.run('document.getElementById("uReAll").click()');
    await until('document.getElementById("uTa").value.startsWith(":root")', 'its code');
    assert.equal(await value('uTa'), CSS.join('\n'));

    // Unity
    await start('unity', 'styling', files);
    await until('document.getElementById("uTa").value && !/^css:/m.test(document.getElementById("uTa").value)', 'Styling in sentences in Unity');
    assert.match(await value('uTa'), SAID);
    const kept = JSON.parse(await tab.run('new Promise(r => setTimeout(() => r(localStorage.getItem("intuicode.unity.v2")), 600))'));
    assert.deepEqual(kept.styling.regions.flatMap(r => r.original), CSS, 'its code is the code it had');

    // one with a line changed by hand is left as it is
    const edited = css.words.slice(); edited[1] = 'css:   --brand: #112233;';
    await start('unity', 'styling', { styling: { text: edited.join('\n'), region: css.region } });
    await until('document.getElementById("uTa").value.includes("#112233")', 'the edited part');
    await sleep(1500);
    assert.equal(await value('uTa'), edited.join('\n'));
  } finally { await browser.close(); }
});
