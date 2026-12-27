// Drop down and Insert Section in the app itself (Chrome or Edge), in Unity and Split Mode: the boxes under the values in
// green parts and in code, a value nudged and chosen, a section put in at the cursor with its blank selected, and Undo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers/engine.mjs';
import { findChrome, openBrowser } from './helpers/browser.mjs';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const ORIGIN = 'http://intuacode.localhost';
function serveApp(req) {
  const url = new URL(req.url);
  if (url.origin !== ORIGIN) return { status: 404, body: '' };
  if (url.pathname === '/' || url.pathname === '/index.html') {
    return { type: 'text/html', body: `<!doctype html>\n<html lang="en"><head><meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n</head><body>\n${readFileSync(path.join(ROOT, 'index.html'), 'utf8')}\n</body></html>\n` };
  }
  const file = path.join(ROOT, decodeURIComponent(url.pathname));
  if (!file.startsWith(ROOT + path.sep) || !existsSync(file) || !statSync(file).isFile()) return { status: 404, body: '' };
  return { type: TYPES[path.extname(file)] || 'application/octet-stream', body: readFileSync(file) };
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));


test('drop down and Insert Section: in Unity (green parts and code) and in Split Mode', { skip: !findChrome() && 'no Chrome or Edge' }, async () => {
  const browser = await openBrowser();
  try {
    const tab = await browser.tab();
    await tab.open(ORIGIN + '/', { serve: serveApp });
    await tab.send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 860, deviceScaleFactor: 1, mobile: false });
    const until = async (cond, what) => { for (let i = 0; i < 150; i++) { if (await tab.run(`!!(${cond})`)) return; await sleep(100); } throw new Error(`waited for ${what}`); };
    const shot = async (name) => { if (!process.env.SHOTS) return; const r = await tab.send('Page.captureScreenshot', { format: 'png' }); writeFileSync(path.join(process.env.SHOTS, name + '.png'), Buffer.from(r.data, 'base64')); };
    const click = (id) => tab.run(`document.getElementById(${JSON.stringify(id)}).click()`);
    const value = (id) => tab.run(`document.getElementById(${JSON.stringify(id)}).value`);
    const picked = (id) => tab.run(`(() => { const t = document.getElementById(${JSON.stringify(id)}); return t.value.slice(t.selectionStart, t.selectionEnd); })()`);
    const green = () => tab.run('[...document.querySelectorAll("#uHl .u-region")].map(r => [...r.querySelectorAll(".ul")].map(l => l.textContent).join("\\n"))');
    // all of a pane's text, as typing would
    const write = (id, text) => tab.run(`(() => { const t = document.getElementById(${JSON.stringify(id)}); t.focus(); t.select(); document.execCommand('insertText', false, ${JSON.stringify(text)}); return true; })()`);
    const caretAfter = (id, s) => tab.run(`(() => { const t = document.getElementById(${JSON.stringify(id)}), p = t.value.indexOf(${JSON.stringify(s)}) + ${s.length}; t.focus(); t.setSelectionRange(p, p); return p; })()`);
    const choose = async (button, title) => {
      await click(button);
      const r = await tab.run(`(() => { const b = [...document.querySelectorAll('#insMenu [data-ins]')].find(x => x.textContent === ${JSON.stringify(title)}); if (!b) return false; b.click(); return document.getElementById('insMenu').hidden; })()`);
      assert.ok(r, `${title} is in the list, and choosing it closes the list`);
    };
    const press = (layer, i, cls) => tab.run(`(() => { const b = document.querySelectorAll('#${layer} .dd-ctl')[${i}].querySelector('.${cls}'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); document.dispatchEvent(new PointerEvent('pointerup')); return true; })()`);
    const boxes = (layer) => tab.run(`document.querySelectorAll('#${layer} .dd-ctl').length`);
    const undo = () => tab.run('document.execCommand("undo")'), redo = () => tab.run('document.execCommand("redo")');

    await until('document.getElementById("ta") && document.getElementById("ta").value.length > 0', 'the app');
    await tab.run('(() => { const w = document.getElementById("welcomeModal"); if (!w.hidden) document.getElementById("welcomeLook").click(); return true; })()');
    await tab.run('document.querySelector(\'#tree [data-id="styling"]\').click()');

    // Unity, a stylesheet with a rule of real CSS and a green part
    await click('modeWrite');
    await sleep(200);
    await write('ta', 'css: .a {\ncss:   font-size: 16px;\ncss: }\n\nstyle group b: rounded corners 8');
    await sleep(300);
    await click('modeUnity');
    await until('document.getElementById("uTa").value.includes("font-size")', 'the stylesheet in Unity');
    assert.equal(await value('uTa'), '.a {\n  font-size: 16px;\n}\n\nstyle group b: rounded corners 8');
    assert.deepEqual(await green(), ['style group b: rounded corners 8']);
    assert.equal(await boxes('uDdLayer'), 0);
    await click('uDropDown');
    await sleep(200);
    assert.equal(await boxes('uDdLayer'), 2, 'one under the value in the code, one under the green part\'s');
    await shot('unity-dd');
    // each box is under its own value
    const under = await tab.run(`[...document.querySelectorAll('#uDdLayer .dd-val')].map(v => { const b = v.getBoundingClientRect(), rows = [...document.querySelectorAll('#uHl .ul')]; const row = rows.find(r => { const q = r.getBoundingClientRect(); return b.top + b.height / 2 > q.top && b.top + b.height / 2 < q.bottom; }); return row && row.textContent.trim(); })`);
    assert.deepEqual(under, ['font-size: 16px;', 'style group b: rounded corners 8']);
    await press('uDdLayer', 0, 'dd-more');
    assert.match(await value('uTa'), /font-size: 17px;/);
    await press('uDdLayer', 1, 'dd-open');
    assert.match(await tab.run('document.querySelector("#ddMenu .dd-h b").textContent'), /rounded corners/i);
    await shot('unity-dd-menu');
    await tab.run('[...document.querySelectorAll("#ddMenu [data-o]")].find(o => o.textContent.startsWith("12")).click()');
    assert.match(await value('uTa'), /style group b: rounded corners 12$/);
    assert.deepEqual(await green(), ['style group b: rounded corners 12'], 'still a green part');
    await click('uDropDown');

    // Insert Section in Unity: among code, a green part of its own; one Undo takes it out, Redo puts it back green
    const before = await value('uTa');
    await caretAfter('uTa', '}');
    await click('uInsert');
    await shot('unity-insert');
    await tab.run('document.getElementById("insMenu").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))');
    assert.ok(await tab.run('document.getElementById("insMenu").hidden'), 'Esc closes it');
    await choose('uInsert', 'Shadow');
    assert.equal(await picked('uTa'), '‹card›', 'its blank is selected');
    const sent = 'style group ‹card›:\n    shadow 0 across 4 down blurred 12 in black 80% see-through';
    assert.ok((await green()).includes(sent), JSON.stringify(await green()));
    await shot('unity-inserted');
    const after = await value('uTa');
    await undo(); await sleep(100);
    assert.equal(await value('uTa'), before, 'one Undo takes it out');
    assert.equal((await green()).length, 1);
    await redo(); await sleep(100);
    assert.equal(await value('uTa'), after);
    assert.ok((await green()).includes(sent), 'green again after Redo');
    await undo(); await sleep(100);
    // in a rule of real CSS: the style as CSS
    await caretAfter('uTa', 'font-size: 17px;');
    await choose('uInsert', 'Rounded corners');
    assert.match(await value('uTa'), /font-size: 17px;\n {2}border-radius: 12px;\n\}/);

    // Split Mode, a page: in at the cursor, in the form the cursor is in
    await click('modeWrite');
    await sleep(200);
    await tab.run('document.querySelector(\'#tree [data-id="structure"]\').click()');
    await sleep(200);
    await until('document.activeElement !== null && document.getElementById("ta").value.includes("Sunny Bakery")', 'the page in Split Mode');
    await until('!document.getElementById("ta").readOnly', 'its code said in sentences');
    await write('ta', 'add a form called f\n    add a paragraph "x"');
    await caretAfter('ta', 'called f');
    await choose('btnInsert', 'Drop-down menu');
    assert.equal(await value('ta'), 'add a form called f\n    add a drop-down called ‹size› with "Small", "Medium", "Large"\n    add a paragraph "x"');
    assert.equal(await picked('ta'), '‹size›');
    await shot('split-inserted');
    await undo(); await sleep(100);
    assert.equal(await value('ta'), 'add a form called f\n    add a paragraph "x"');
    await click('btnInsert');
    await tab.run('(() => { const f = document.getElementById("insFind"); f.value = "video"; f.dispatchEvent(new Event("input", { bubbles: true })); return true; })()');
    assert.deepEqual(await tab.run('[...document.querySelectorAll("#insMenu [data-ins]")].map(b => b.textContent)'), ['Video', 'Page inside the page'], 'the search looks in what each is for too');
    await shot('split-insert');
    await tab.close();
  } finally { await browser.close(); }
});
