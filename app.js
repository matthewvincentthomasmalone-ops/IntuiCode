/* IntuaCode — the app.
 *
 * Unity:       one pane of real code; any part said in sentences, in place
 * Split Mode:  sentences on the left, the code they make on the right (from a blueprint, a kit or your own)
 * Import:      code from a file, a folder or a .zip becomes the project's own files
 */
(function () {
  'use strict';

  // IntuaCode never runs inside another page. A page in the preview could load the editor in a frame of its own
  // (in the desktop app it would have the app's commands there), or this file as one of its own scripts (in a
  // browser, the one-page preview's relative addresses are the editor's): either way it does nothing.
  if (window.top !== window.self) return;

  const LANG = window.IntuiLang.python;
  const WEB = window.IntuiWeb;
  const CPP = window.IntuiCpp;
  const BP = window.IntuiBlueprints;
  const Runner = window.IntuiRunner;
  const $ = (id) => document.getElementById(id);
  const escHtml = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const withCode = (s) => escHtml(s).replace(/`([^`]+)`/g, '<code>$1</code>');
  const store = {
    get(key, fallback) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch (_) { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* storage unavailable */ } },
  };

  // Customise (lang/look.js, Menu → Customise): the look chosen last time, put on before anything is drawn
  const LOOK = window.IntuiLook;
  const LOOK_KEY = 'intuicode.look.v1';
  let look = LOOK ? LOOK.checked(store.get(LOOK_KEY, {}), lookEnv()) : null;
  if (LOOK) putLook(false);

  /* ------------------------------------------------------------------ */
  /* Project folders                                                     */
  /* ------------------------------------------------------------------ */

  const SECTION_META = {
    settings: { title: 'Settings', purpose: 'Starting values the whole program shares', icon: 'M3 5h10M3 11h10M6 3v4M10 9v4' },
    tools: { title: 'Tools', purpose: 'Reusable actions you define once and run anywhere', icon: 'M9.5 2.5l4 4-7 7h-4v-4zM8 4l4 4' },
    main: { title: 'Main program', purpose: 'What happens, step by step, when you press Run', icon: 'M4 2.5v11l9-5.5z' },
  };
  SECTION_META.structure = { title: 'Structure', purpose: 'What is on the page (HTML)', icon: 'M2.5 3.5h11v9h-11zM2.5 6.5h11' };
  SECTION_META.styling = { title: 'Styling', purpose: 'How the page looks (CSS)', icon: 'M3 13l3-1 7-7-2-2-7 7zM10 4l2 2' };
  SECTION_META.mechanics = { title: 'Mechanics', purpose: 'What the page does (JavaScript)', icon: 'M8 2.5v2M8 11.5v2M2.5 8h2M11.5 8h2M4.2 4.2l1.4 1.4M10.4 10.4l1.4 1.4M4.2 11.8l1.4-1.4M10.4 5.6l1.4-1.4' };
  SECTION_META.program = { title: 'Program', purpose: 'What the program does, from the top (C++)', icon: 'M5 3.5L2 8l3 4.5M11 3.5l3 4.5-3 4.5' };
  SECTION_META.sketch = { title: 'Sketch', purpose: 'What the board does: settings, then once at the start, then over and over (Arduino)', icon: 'M4 4.5h8v7H4zM6 2.5v2M10 2.5v2M6 11.5v2M10 11.5v2' };
  const LAYOUTS = { structured: ['settings', 'tools', 'main'], script: ['main'], website: ['structure', 'styling', 'mechanics'], cpp: ['program'], arduino: ['sketch'] };
  const FILE_NAME = { settings: 'settings.py', tools: 'tools.py', main: 'main.py', structure: 'index.html', styling: 'style.css', mechanics: 'script.js', program: 'main.cpp', sketch: 'sketch.ino' };
  const SEC_LANG = { structure: 'html', styling: 'css', mechanics: 'js', program: 'cpp', sketch: 'cpp' };
  const LANG_NAME = { python: 'Python', html: 'HTML', css: 'CSS', js: 'JavaScript', ts: 'TypeScript', tsx: 'TypeScript', cpp: 'C++' };
  const KIND_OF_LAYOUT = { website: 'website', cpp: 'cpp', arduino: 'arduino' };
  const isCpp = () => project.kind === 'cpp' || project.kind === 'arduino';

  /* ---------- Files: every file has a path and a language (see lang/project.js) ---------- */
  const LANGS = window.IntuiLanguages;
  const PRJ = window.IntuiProject;
  const { ENGINE, WEB_ROLE, isSentences, writeOf, roleOf, pathProblem } = PRJ;
  const ENGINE_NAME = { python: 'Python', website: 'Website', typescript: 'TypeScript', cpp: 'C++', arduino: 'Arduino' };
  const langName = (id) => (LANGS.byId(id) || { name: id }).name;
  // An Arduino sketch must be named after its folder (blink/blink.ino).
  const sketchName = () => (desk.folder ? baseName(desk.folder) : project.name || 'sketch');
  const fileName = (sec) => (sec.file === 'sketch' && sec.path === 'sketch.ino' ? sketchName() + '.ino' : sec.path);
  const secLang = (sec) => (sec.lang === 'arduino' ? 'cpp' : sec.lang);
  const startSec = () => project.sections.find(s => s.id === project.start) || project.sections[0];
  const webOn = () => project.sections.some(s => WEB_ROLE[s.lang]);
  /* What a file shows as its title: the sections IntuaCode always had keep their names; others show their path. */
  function metaOf(sec) {
    const m = SECTION_META[sec.file];
    if (m && (FILE_NAME[sec.file] === sec.path || (sec.file === 'sketch' && sec.lang === 'arduino'))) return m;
    const l = LANGS.byId(sec.lang) || { name: 'Text', write: 'text' };
    const what = isSentences(sec) ? `${l.name}, written in sentences` : l.write === 'code' ? `${l.name}: you write the code, IntuaCode reads it to you` : `${l.name}: notes or data, kept as written`;
    return { title: sec.path.split('/').pop(), purpose: what, icon: l.write === 'text' ? 'M4 2.5h6l2 2v9H4zM6 7h4M6 9.5h4' : 'M5 3.5L2 8l3 4.5M11 3.5l3 4.5-3 4.5' };
  }
  /* What the phrase picker, Index and auto-indent use for a folder. */
  const NO_PACK = { templates: [], opens: /(?!)/, words: [], howtos: [], filter: () => false, webOnly: true };
  // A Python file of your own takes the sentences Main program takes.
  const tplRole = (sec) => (sec.lang === 'python' && !['settings', 'tools', 'main'].includes(sec.file) ? 'main' : sec.file);
  function packFor(sec) {
    if (!isSentences(sec)) {
      const l = LANGS.byId(sec.lang) || { name: 'Text', write: 'text' };
      return { ...NO_PACK, guide: { name: l.name, purpose: l.write === 'code' ? `${l.name} files are written as code here: IntuaCode has no sentences for ${l.name} yet. The help reads it to you in plain words, part by part.` : `${l.name} files hold notes or data, kept exactly as written.`, section: metaOf(sec).purpose + '.', rules: [] } };
    }
    if (sec.lang === 'python' && tplRole(sec) !== sec.file) return { templates: LANG.TEMPLATES, opens: LANG.OPENS_BLOCK, words: LANG.WORDS, guide: { ...LANG.GUIDE, section: 'A Python file of your own. The Python files listed before it in the project can use what it defines (IntuaCode adds the import); the start file can use them all.' }, howtos: LANG.GUIDE.howtos, filter: (t) => t.sections.includes('main') };
    if (secLang(sec) === 'cpp') { const ino = sec.file === 'sketch'; return { templates: CPP.TEMPLATES, opens: CPP.OPENS_BLOCK, words: ino ? CPP.ARDUINO_WORDS : CPP.WORDS, guide: ino ? CPP.ARDUINO_GUIDE : CPP.GUIDE, howtos: [], filter: (t) => t.sections.includes(sec.file), webOnly: true }; }
    if (secLang(sec) === 'python') return { templates: LANG.TEMPLATES, opens: LANG.OPENS_BLOCK, words: LANG.WORDS, guide: { ...LANG.GUIDE, section: LANG.GUIDE.sections[sec.file] }, howtos: LANG.GUIDE.howtos, filter: (t) => t.sections.includes(sec.file) };
    // TypeScript and React: their own sentences, and every Mechanics (JavaScript) sentence too
    const TSW = window.IntuiTs;
    if ((sec.lang === 'ts' || sec.lang === 'tsx') && TSW) {
      const js = WEB.TEMPLATES.filter(t => t.sections.includes('mechanics')).map(t => ({ ...t, sections: [...t.sections, 'typescript'] }));
      return { templates: [...TSW.TEMPLATES, ...js], opens: TSW.OPENS_BLOCK, words: [...TSW.WORDS, ...WEB.WORDS.mechanics], guide: TSW.GUIDE, howtos: [], filter: (t) => t.sections.includes('typescript') };
    }
    const g = WEB.GUIDES[sec.file];
    return { templates: WEB.TEMPLATES, opens: WEB.OPENS_BLOCK, words: WEB.WORDS[sec.file] || [], guide: g, howtos: [], filter: (t) => t.sections.includes(sec.file), webOnly: true };
  }

  const slug = (s) => String(s).toLowerCase().replace(/\.py$/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-program';

  function projectFromBlueprint(bp, values) {
    const filled = BP.fill(bp, values);
    const nameField = bp.fields.find(f => f.name === 'project name');
    return {
      version: 1, lang: 'python', kind: KIND_OF_LAYOUT[bp.layout] || 'python', name: slug(nameField ? (values[nameField.name] ?? nameField.value) : bp.title),
      sections: LAYOUTS[bp.layout].map(f => ({ id: f, file: f, text: filled[f] || '' })),
      active: 'main',
    };
  }

  /* A project read back from the browser or from a folder's .intuicode/project.json keeps only the
   * parts IntuaCode uses, checked, so a project file from someone else can't put markup into the
   * page or odd values into the commands IntuaCode runs. */
  const KIND_FILES = { python: ['settings', 'tools', 'main'], website: LAYOUTS.website, cpp: LAYOUTS.cpp, arduino: LAYOUTS.arduino };
  // pictures in a project's images/ folder: a plain file name with a picture's ending, nothing more
  const IMAGE_TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', svg: 'image/svg+xml' };
  const IMAGE_NAME = /^[A-Za-z0-9_][\w.-]{0,78}\.(?:png|jpe?g|gif|webp|svg)$/i;
  const IMAGE_MAX = 8e6;
  const BOARD_ID = /^[\w.-]+:[\w.-]+:[\w.-]+(?::[\w.=,-]+)?$/;   // arduino-cli's name for a kind of board, e.g. esp32:esp32:esp32
  function checkedProject(p) {
    const sections = PRJ.checkedSections(p, KIND_FILES);   // each file a safe path and a known language
    if (!sections) return null;
    const out = normalized({ version: 2, lang: 'python', kind: p.kind, name: typeof p.name === 'string' && p.name.trim() ? p.name.slice(0, 80) : 'my-program', sections, active: p.active, start: p.start });
    if (!out) return null;
    if (Array.isArray(p.folders)) out.folders = p.folders.filter(f => typeof f === 'string' && !pathProblem(f)).slice(0, 50);   // folders with nothing in them yet
    if (typeof p.board === 'string' && BOARD_ID.test(p.board)) out.board = p.board;
    // its pictures: names and sizes here; the pictures themselves are kept by content (see Images)
    if (Array.isArray(p.images)) {
      out.images = p.images.slice(0, 60).filter(im => im && typeof im.name === 'string' && IMAGE_NAME.test(im.name) && typeof im.key === 'string' && /^[0-9a-f]{16,64}$/.test(im.key))
        .map(im => ({ name: im.name, type: IMAGE_TYPES[im.name.split('.').pop().toLowerCase()], key: im.key, w: Math.max(0, +im.w || 0), h: Math.max(0, +im.h || 0), size: Math.max(0, +im.size || 0) }));
    }
    // the project builder's map: steps in order, each a name, a depth, plain-language notes, how to check
    // it's done (one line) and whether it's ticked
    if (p.plan && typeof p.plan === 'object' && Array.isArray(p.plan.steps)) {
      const str = (v, n = 3000) => (typeof v === 'string' ? v.slice(0, n) : '');
      out.plan = {
        title: str(p.plan.title, 120),
        path: Array.isArray(p.plan.path) ? p.plan.path.slice(0, 8).map(x => str(x, 80)) : [],
        steps: p.plan.steps.slice(0, 60).filter(s => s && /^[\w-]{1,40}$/.test(s.id) && Number.isInteger(s.n)).map(s => ({
          id: s.id, n: s.n, name: str(s.name, 120), depth: ['walk', 'hallway', 'horizon'].includes(s.depth) ? s.depth : 'horizon',
          summary: str(s.summary), usual: str(s.usual), learn: str(s.learn),
          check: str(s.check, 300).replace(/\s+/g, ' ').trim(), done: s.done === true,
        })),
      };
    }
    // the parts INTENT.md says are yours: each one's code as you last left it, and whether it changed outside IntuaCode
    if (Array.isArray(p.mine)) {
      out.mine = p.mine.slice(0, 40).filter(e => e && typeof e.key === 'string' && e.key.length <= 400 && typeof e.path === 'string' && !pathProblem(e.path) && typeof e.code === 'string' && e.code.length <= 200000)
        .map(e => ({ key: e.key, path: e.path, name: typeof e.name === 'string' ? e.name.slice(0, 120) : '', code: e.code, ...(e.changed && typeof e.changed.at === 'string' ? { changed: { at: e.changed.at.slice(0, 10) } } : {}) }));
    }
    // the change log: each entry checked for its shape (lang/changelog.js)
    if (window.IntuiLog && Array.isArray(p.log)) { const log = window.IntuiLog.checked(p.log); if (log.length) out.log = log; }
    return out;
  }

  const normalized = PRJ.normalized;

  const PROJECT_KEY = 'intuicode.project.v1';
  const WELCOME_KEY = 'intuicode.welcomed.v1';   // the opening screen has been answered
  const FIRST_VISIT = store.get(PROJECT_KEY, null) == null;   // no project kept here yet (read before one is made)
  const PREVIOUS_KEY = 'intuicode.previous.v1';
  // The first time, IntuaCode opens on a small website: a page you can see, use and change.
  const FIRST_BLUEPRINT = BP.BUILT_IN.find(t => /^title: Landing page$/m.test(t)) || BP.BUILT_IN[0];
  function loadProject() {
    return checkedProject(store.get(PROJECT_KEY, null)) || normalized(projectFromBlueprint(BP.parse(FIRST_BLUEPRINT), {}));
  }
  let saveTimer = null;
  const saveDlg = { as: false, parent: null, home: null, named: false, done: null };   // the Save window (below)
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => store.set(PROJECT_KEY, project), 300);
  }

  let project = loadProject();
  let guiMeasure = null, guiOpened = 0;   // an app's measured windows (Measure): { made, at: code -> { view, pictures } }, the code it measured and the code a move carried it to; guiOpened counts projects opened
  let compiled = null;
  // INTENT.md, checked against the code after every compile (checkIntent): each promise's state, each step's checks,
  // and the parts no step covers. Worked out each time from the code as it is, never kept as done.
  const PROMISES = window.IntuiPromises;
  let intent = { results: [], steps: new Map(), outside: [], sec: null };
  let intentSeen = null;   // each promise's state the last time, so a promise that stops being kept is said once
  // The change log (lang/changelog.js): each change to the code, and where it came from (you, IntuaCode, outside).
  // base: the code (path -> code) as of the last entry; what an entry says changed is that against the code now.
  const CHANGES = window.IntuiLog;
  const changes = { base: null, promises: null, hold: false, next: null, timer: null };
  let runtimeMark = null;  // {sec, line, msg}
  let typingLine = -1;     // errors on the line being typed wait until the cursor leaves it
  let mode = store.get('intuicode.mode.v1', 'unity') === 'write' ? 'write' : 'unity';   // Unity, unless Split Mode was used last
  // Which side you're working in: the sentences ('say') or the code ('code', at line codeIdx of the code).
  // The explain strip, the tutor and Ctrl+H all follow it.
  let pane = 'say', codeIdx = -1;

  const activeSec = () => project.sections.find(s => s.id === project.active) || project.sections[project.sections.length - 1];

  /* Swap in another project. In the desktop app it is linked to `folder` (null: not saved anywhere
   * yet), so autosave can never write one project's files into another project's folder. */
  function replaceProject(next, message, folder = null) {
    activeSec().text = ta.value;
    logNow('you');   // the last typing in the project going out goes in its log
    takeBackup();   // the project going out, if it changed since its last backup
    if (desk.on) {
      if (desk.folder && desk.dirty) saveProject('quiet');   // finish saving the old project to its own folder
      clearTimeout(desk.saveTimer);
      desk.folder = folder;
      desk.dirty = !folder;
      stopWatching();   // its folder is watched afresh, from its files as they are
    }
    store.set(PREVIOUS_KEY, project);
    project = normalized(next);
    backups.due = true;
    setUnsaved(!(desk.on && folder));   // only a project opened from its folder is saved as it is
    planToNext = true;   // its map opens at the first step not done
    intentSeen = null;   // its promises are new to this session: nothing has "stopped" being kept yet
    clearTimeout(changes.timer); changes.base = null; changes.next = null;   // its log goes on from its code as it opens
    saveDlg.named = false;   // a browser's Save asks its name once
    codeBase.clear();   // another project: what its lines make is learnt afresh
    runtimeMark = null;
    guiMeasure = null; guiOpened++;   // (measured of another project, or being measured)
    ta.value = activeSec().text;
    Runner.reset();
    setMode(mode === 'unity' ? 'unity' : 'write');
    openSection(project.active);
    $('work').classList.toggle('web', webOn());
    showBottom(project.kind === 'website' || guiOn() ? 'preview' : 'terminal');   // (an app with windows: their estimate)
    updateChip();
    if (webOn()) runWebsite(false); else if (guiOn()) runGui(false);
    if (desk.on) showFolder();
    loadImages();
    if (message) tLine(message + ' (Your previous project is kept: type "restore" in the terminal to swap back.)', 't-sys');
  }

  /* ------------------------------------------------------------------ */
  /* Elements and metrics                                                */
  /* ------------------------------------------------------------------ */

  const ta = $('ta'), hl = $('hl'), gutterInner = $('gutterInner'), codewrap = $('codewrap');
  const bandCur = $('bandCur'), bandLink = $('bandLink'), ac = $('ac'), pycode = $('pycode');
  let LH = 22, PAD_T = 12, PAD_L = 14, CW = 8.7;

  function measure() {
    const cs = getComputedStyle(ta);
    LH = parseFloat(cs.lineHeight) || 22;
    PAD_T = parseFloat(cs.paddingTop) || 12;
    PAD_L = parseFloat(cs.paddingLeft) || 14;
    const probe = document.createElement('span');
    probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${cs.fontSize}/${cs.lineHeight} ${cs.fontFamily}`;
    probe.textContent = 'x'.repeat(100);
    document.body.appendChild(probe);
    CW = probe.getBoundingClientRect().width / 100 || 8.7;
    probe.remove();
  }

  /* ------------------------------------------------------------------ */
  /* Compile + render (Split Mode)                                       */
  /* ------------------------------------------------------------------ */

  const webTriple = PRJ.webTriple;
  const compileAll = (p) => PRJ.compileAll(p, { LANG, WEB, CPP, TS: window.IntuiTs });
  /* The page the preview shows: the HTML file being edited, or the main page, with the main page's CSS
   * and JavaScript. */
  function previewPage() {
    const t = (compiled && compiled.page) || {}, act = activeSec();
    const html = act && act.file === 'structure' ? act : t.structure;
    return { html, styling: t.styling, mechanics: t.mechanics };
  }
  let compileN = 0;   // counts compiles: a fix found is good until the next one
  function compile() {
    compileN++;
    try { compiled = compileAll(project); }
    catch (e) { console.error(e); return; }
    checkDrift();
    try { checkIntent(); } catch (e) { console.error(e); }
    try { logAfterCompile(); } catch (e) { console.error(e); }
    try { webStubs(); } catch (e) { console.error(e); }
  }

  /* ---------- Never silently change code ----------
   * Each sentence line's code is remembered from when the line was written. If it comes out different
   * while the line itself hasn't changed (an edit elsewhere changed what a name holds, or made a tool
   * share a value), the line gets a warning saying what it was, until it's edited or the new code is kept. */
  const codeBase = new Map();   // section id -> Map(line text + its count -> code)
  let lastEdit = null;          // { title, line }: the edit that might have caused it
  const DRIFT = /^Its code changed after an edit elsewhere/;
  // a picture on this computer, outside the project, named in a sentence (see addPictureButton)
  const OUTSIDE_FILE = /^`([^`]+)` is a file on this computer/;
  let picFor = null;   // { sec, line, path, where }: the line the next picture picked goes into
  function lineKeys(sec) {
    const seen = new Map();
    return sec.text.split('\n').map(l => { const t = l.trim(), n = (seen.get(t) || 0) + 1; seen.set(t, n); return t + '\u0001' + n; });
  }
  const lineCode = (r, i) => (r.info[i] ? r.info[i].py.map(k => r.lines[k].text.trim()).filter(Boolean).join('\n') : '');
  /* A Structure line's code without what Styling and Mechanics add to it on purpose: a name for something they
     point at by its text, a group they put it in. Those aren't changes to warn about. */
  function sansAdded(code) {
    const web = compiled && compiled.web;
    if (!web) return code;
    let c = code;
    for (const id of Object.values(web.addIds || {})) c = c.split(` id="${id}"`).join('');
    const groups = new Set(Object.values(web.addGroups || {}).flat());
    if (groups.size) c = c.replace(/ class="([^"]*)"/g, (m, v) => { const left = v.split(' ').filter(g => !groups.has(g)); return left.length ? ` class="${left.join(' ')}"` : ''; });
    return c;
  }
  function checkDrift() {
    for (const s of project.sections) {
      const r = compiled.results[s.id];
      if (!r || !isSentences(s)) continue;
      const base = codeBase.get(s.id) || codeBase.set(s.id, new Map()).get(s.id);
      const keys = lineKeys(s), live = new Set(keys);
      keys.forEach((key, i) => {
        if (!key.split('\u0001')[0] || !r.info[i]) return;
        const now = lineCode(r, i);
        if (!base.has(key)) { base.set(key, now); return; }
        const was = base.get(key);
        if (was === now || sansAdded(was) === sansAdded(now) || (s.id === project.active && i === typingLine)) return;
        r.info[i].drift = { key, was, now };
        r.info[i].warns.push(`Its code changed after an edit elsewhere${lastEdit ? ` (${lastEdit.title}, line ${lastEdit.line + 1})` : ''}, though this line didn't: it was \`${was.replace(/\n/g, ' ⏎ ') || '(nothing)'}\`. Check it still does what you mean, then keep the new code (in the help below), or change the line.`);
      });
      for (const k of [...base.keys()]) if (!live.has(k)) base.delete(k);   // lines that are gone, or were edited
    }
  }
  function keepNewCode(secId, line) {
    const r = secResult(secId), d = r && r.info[line] && r.info[line].drift;
    if (d) codeBase.get(secId).set(d.key, d.now);
    refreshAll();
  }
  const secResult = (id) => compiled && compiled.results[id];
  /* What a file holds on disk: the code its sentences make, or (code, notes, data) its text as written. */
  const codeOf = (sec) => (isSentences(sec) ? (secResult(sec.id) || { text: '' }).text : sec.text);
  const caretLine = () => ta.value.slice(0, ta.selectionStart).split('\n').length - 1;

  const STARTER = /^(if (?:it|that|this|anything|something) fails(?: with)?|if nothing failed|in any case|if this file is run directly|fail with|fail again|check that|open the file|async using|using|define class|define async|make a new|field|decorate with|use the shared|delete|try|otherwise if|else if|otherwise|else|if|when|repeat until|repeat while|repeat forever|repeat|keep going|while|as long as|count down|count|for each|for every|for|define|give back|return|show|print|say|display|ask for an? (?:whole number|number|decimal)|ask for|ask|set|make|let|change|update|create (?:an? )?(?:empty )?(?:list|dictionary)|create|increase|decrease|multiply|divide|add|remove|subtract|sort|reverse|shuffle|wait|run|call|stop the loop|stop the program|skip to next|do nothing|use|remember|forever)(?=\s|$)/i;
  const OPS = new Set(['is', 'not', 'and', 'or', 'than', 'plus', 'minus', 'times', 'divided', 'mod', 'equal', 'contains', 'squared', 'more', 'less', 'greater', 'least', 'most', 'at', 'even', 'odd', 'bigger', 'smaller', 'yes', 'no', 'nothing']);
  const CONN = new Set(['to', 'by', 'with', 'using', 'from', 'in', 'of', 'store', 'into', 'as', 'item', 'first', 'last', 'length', 'random', 'number', 'text', 'decimal', 'each', 'the', 'counting', 'down', 'sum', 'biggest', 'smallest', 'rounded', 'result', 'it', 'places', 'seconds']);
  const NO_NAMES = { all: new Set(), fn: new Set() };
  const FILLER = new Set(LANG.FILLER.words);
  const STEP_WORDS = new Set(LANG.FILLER.steps);

  const EXACT_LINE = /^(\s*)((?:raw python|python|html|head|css|js|javascript|tsx|ts|c\+\+|cpp|above main|raw)\s*:\s?)(.*)$/i;
  function hlLine(line, mark, names) {
    names = names || NO_NAMES;
    if (/^\s*(?:note\s*:|comment\s*:|#)/i.test(line)) return `<span class="s-com">${escHtml(line)}</span>`;
    // a line kept as code (python: …, html: …, c++: …): coloured as that language, and the language's name, which
    // the file needs, drawn as a plain </> mark of the same width, so the code reads as code, not as a label
    const m = line.match(EXACT_LINE);
    let body;
    if (m) {
      const tag = m[2], lang = RAW_LANG[tag.replace(/\s*:\s?$/, '').toLowerCase()] || 'python';
      const mark = tag.length >= 3 ? '</>' + ' '.repeat(tag.length - 3) : ' '.repeat(tag.length);
      body = escHtml(m[1]) + `<span class="s-rawtag">${escHtml(mark)}</span><span class="s-raw">${lang === 'python' ? hlPy(m[3]) : hlCode(lang, m[3])}</span>`;
    }
    else {
      const ind = line.match(/^\s*/)[0];
      let rest = line.slice(ind.length);
      let head = '';
      const lead = rest.match(LANG.FILLER.lead);
      if (lead && lead[0].length < rest.length && !/^(?:next round|then|now|next|first)$/i.test(rest)) {
        head = `<span class="s-fill" title="Filler: fine to write, left out of the Python">${escHtml(lead[0])}</span>`;
        rest = rest.slice(lead[0].length);
      }
      const sm = rest.match(STARTER);
      if (sm) { head += `<span class="s-kw">${escHtml(sm[0])}</span>`; rest = rest.slice(sm[0].length); }
      const toks = rest.replace(/("(?:[^"\\]|\\.)*"?|'(?:[^'\\]|\\.)*'(?=\s|$|,)|‹[^›]*›?|\b\d+(?:\.\d+)?\b|[A-Za-z_]\w*)/g, '\u0000$1\u0000').split('\u0000');
      body = escHtml(ind) + head + toks.map((t, i) => {
        if (!t) return '';
        if (i % 2 === 0) return escHtml(t);
        if (t[0] === '"' || t[0] === "'") return `<span class="s-str">${escHtml(t)}</span>`;
        if (t[0] === '‹') return `<span class="s-slot">${escHtml(t)}</span>`;
        if (/^\d/.test(t)) return `<span class="s-num">${t}</span>`;
        const low = t.toLowerCase();
        if (FILLER.has(low)) return `<span class="s-fill">${escHtml(t)}</span>`;
        if (STEP_WORDS.has(low)) return `<span class="s-step">${escHtml(t)}</span>`;
        if (names.fn.has(low)) return `<span class="s-fn">${escHtml(t)}</span>`;
        if (names.all.has(low)) return `<span class="s-var">${escHtml(t)}</span>`;
        if (OPS.has(low)) return `<span class="s-op">${escHtml(t)}</span>`;
        if (CONN.has(low)) return `<span class="s-conn">${escHtml(t)}</span>`;
        return escHtml(t);
      }).join('');
    }
    return mark ? `<span class="s-${mark}">${body}</span>` : body;
  }

  function nameSets() {
    const all = new Set(), fn = new Set();
    if (compiled) for (const s of compiled.syms.values()) {
      if (s.kind === 'module') continue;
      for (const w of s.display.split(/\s+/)) all.add(w);
      all.add(s.py.toLowerCase());
      if (s.kind === 'function') { fn.add(s.py.toLowerCase()); s.display.split(/\s+/).forEach(w => fn.add(w)); }
    }
    return { all, fn };
  }

  function lineMarks(sec) {
    const r = secResult(sec.id);
    const marks = [];
    if (r) r.info.forEach((inf, i) => { marks[i] = (sec.id === project.active && i === typingLine) ? '' : inf.errs.length ? 'err' : inf.warns.length ? 'warn' : ''; });
    if (runtimeMark && runtimeMark.sec === sec.id) marks[runtimeMark.line] = 'err';
    return marks;
  }

  function renderOverlay() {
    const sec = activeSec();
    const lines = ta.value.split('\n');
    const plain = !isSentences(sec);   // code, notes and data: coloured as what they are
    const marks = plain ? [] : lineMarks(sec);
    const names = plain ? null : nameSets();
    hl.innerHTML = lines.map((l, i) => (plain ? hlFileLine(sec, l) : hlLine(l, marks[i], names))).join('\n') + '\n ';
    const cur = caretLine();
    gutterInner.innerHTML = lines.map((_, i) => `<div class="gl${i === cur ? ' cur' : ''}${marks[i] ? ' ' + marks[i] : ''}">${i + 1}</div>`).join('');
    renderSayMarks();
    syncScroll();
  }

  function syncScroll() {
    hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft;
    gutterInner.style.transform = `translateY(${-ta.scrollTop}px)`;
    $('sayMarks').style.transform = `translateY(${-ta.scrollTop}px)`;
    placeBand(bandCur, caretLine());
    if (!bandLink.hidden) placeBand(bandLink, +bandLink.dataset.line);
    const mask = $('bandMask');
    if (!mask.hidden) placeBand(mask, +mask.dataset.line);
    placeTip();
    renderValues();
  }
  function placeBand(el, line) { el.style.top = (PAD_T + line * LH - ta.scrollTop) + 'px'; }

  const PY_TOKEN = /(#.*$)|([rRbBuUfF]{0,2}"(?:[^"\\]|\\.)*"|[rRbBuUfF]{0,2}'(?:[^'\\]|\\.)*')|\b(\d+(?:\.\d+)?)\b|\b(def|class|return|if|elif|else|for|while|in|not|and|or|break|continue|pass|import|from|as|global|True|False|None|is|lambda|del|try|except|finally|with|raise|async|await|yield)\b|\b(print|input|int|float|str|len|range|sum|max|min|abs|round|sorted|list|dict|open|isinstance|enumerate|zip)\b(?=\()|([A-Za-z_]\w*)(?=\()|(@[\w.]+)/g;
  function hlPy(text) {
    if (/^\s*# \?\?\? /.test(text)) return `<span class="p-bad">${escHtml(text)}</span>`;
    let out = '', last = 0, m;
    PY_TOKEN.lastIndex = 0;
    while ((m = PY_TOKEN.exec(text))) {
      if (!m[0].length) { PY_TOKEN.lastIndex++; continue; }
      out += escHtml(text.slice(last, m.index));
      const cls = m[1] ? 'p-com' : m[2] ? 'p-str' : m[3] ? 'p-num' : m[4] ? 'p-kw' : m[5] ? 'p-bi' : m[6] ? 'p-fn' : 'p-dec';
      out += `<span class="${cls}">${escHtml(m[0])}</span>`;
      last = m.index + m[0].length;
    }
    return out + escHtml(text.slice(last));
  }

  const WEB_TOKEN = {
    html: /(<!--[\s\S]*?-->)|("(?:[^"\\]|\\.)*")|(<\/?[a-zA-Z][\w-]*|\/?>)|\b([a-z-]+)(?==)/g,
    css: /(\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(#[0-9a-fA-F]{3,8}\b|-?\d+(?:\.\d+)?(?:px|em|rem|%|s|vh|vw)?)|([a-z-]+)(?=\s*:)|([.#]?[a-zA-Z][\w-]*(?=[^{}]*\{)|@media)/g,
    js: /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|\b(\d+(?:\.\d+)?)\b|\b(const|let|var|function|return|if|else|for|of|in|while|await|async|new|true|false|null|undefined|break|continue|class|import|from|export|default|try|catch|throw|typeof)\b|([A-Za-z_$][\w$]*)(?=\()/g,
  };
  WEB_TOKEN.ts = WEB_TOKEN.tsx = WEB_TOKEN.js;
  WEB_TOKEN.cpp = /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(\d+(?:\.\d+)?[fFuUlL]?)\b|\b(int|double|float|char|bool|void|auto|const|constexpr|static|struct|class|public|private|protected|virtual|return|if|else|for|while|do|switch|case|break|continue|new|delete|nullptr|true|false|using|namespace|template|typename|include|define|pragma|unsigned|long|short)\b|([A-Za-z_]\w*)(?=\()/g;
  const WEB_CLASS = { html: ['p-com', 'p-str', 'p-kw', 'p-bi'], css: ['p-com', 'p-str', 'p-num', 'p-bi', 'p-kw'], js: ['p-com', 'p-str', 'p-num', 'p-kw', 'p-fn'] };
  function hlCode(lang, text) {
    if (lang === 'python' || !WEB_TOKEN[lang]) return hlPy(text);
    const re = WEB_TOKEN[lang], cls = WEB_CLASS[lang] || WEB_CLASS.js;
    let out = '', last = 0, m;
    re.lastIndex = 0;
    while ((m = re.exec(text))) {
      if (!m[0].length) { re.lastIndex++; continue; }
      out += escHtml(text.slice(last, m.index));
      const k = m.slice(1).findIndex(Boolean);
      out += `<span class="${cls[k] || 'p-kw'}">${escHtml(m[0])}</span>`;
      last = m.index + m[0].length;
    }
    return out + escHtml(text.slice(last));
  }

  /* ---------- Code, notes and data files ----------
   * Written as they are. The editor colours them; the right-hand side shows what they are: a Markdown
   * page, a table, the shape of JSON, or what the code does in plain words (the code reader). */
  const OTHER_KW = new Set('if else elif elsif unless for foreach while loop do return fn func function def fun sub class struct enum union trait impl interface protocol module mod namespace package import use using require include export from let var val const mut static pub public private protected internal final override virtual abstract async await yield try catch except finally throw throws raise match switch case when default break continue goto new delete this self super true false null nil none None True False and or not in is as then end begin local where type typedef extends implements defer go chan select guard extension lambda'.split(' '));
  function hlOther(lang, line) {
    const l = LANGS.byId(lang) || {};
    if (lang === 'markdown') {
      if (/^\s*#{1,6}\s/.test(line)) return `<span class="p-kw">${escHtml(line)}</span>`;
      if (/^\s*(```|~~~)/.test(line)) return `<span class="p-com">${escHtml(line)}</span>`;
      return escHtml(line).replace(/(`[^`]+`)/g, '<span class="p-str">$1</span>').replace(/(\*\*[^*]+\*\*)/g, '<span class="p-fn">$1</span>').replace(/^(\s*(?:[-*+]|\d+\.)\s)/, '<span class="p-num">$1</span>');
    }
    if (lang === 'csv' || lang === 'text') return escHtml(line);
    const com = l.comment ? l.comment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : null;
    const re = new RegExp(`${com ? `(${com}.*$)|` : '()'}("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'|\`[^\`]*\`)|\\b(\\d+(?:\\.\\d+)?)\\b|\\b([A-Za-z_][\\w]*)\\b(?=\\s*[:=]\\s)|([A-Za-z_]\\w*)`, 'g');
    let out = '', last = 0, m;
    while ((m = re.exec(line))) {
      if (!m[0].length) { re.lastIndex++; continue; }
      out += escHtml(line.slice(last, m.index));
      const cls = m[1] ? 'p-com' : m[2] ? 'p-str' : m[3] ? 'p-num' : m[4] && /^(json|yaml|toml)$/.test(lang) ? 'p-bi' : OTHER_KW.has(m[0]) ? 'p-kw' : '';
      out += cls ? `<span class="${cls}">${escHtml(m[0])}</span>` : escHtml(m[0]);
      last = m.index + m[0].length;
    }
    return out + escHtml(line.slice(last));
  }
  const hlFileLine = (sec, line) => (WEB_TOKEN[sec.lang] || sec.lang === 'python' ? hlCode(sec.lang, line) : hlOther(sec.lang, line));

  const { mdToHtml, csvRows, jsonKind } = PRJ;   // notes and data, shown as what they are
  function jsonOutline(v, depth = 0) {
    if (depth > 2 || v === null || typeof v !== 'object') return '';
    const entries = Array.isArray(v) ? v.slice(0, 5).map((x, i) => [i, x]) : Object.entries(v).slice(0, 40);
    return `<ul>${entries.map(([k, x]) => `<li><code>${escHtml(String(k))}</code> ${escHtml(jsonKind(x))}${jsonOutline(x, depth + 1)}</li>`).join('')}${Array.isArray(v) && v.length > 5 ? `<li class="dim">… and ${v.length - 5} more</li>` : ''}</ul>`;
  }

  /* The code reader on a code file of the project (when it's loaded): its sections, for the side and the strip. */
  const fileReads = new Map();   // sec.id -> { text, analysis }
  function readOf(sec) {
    const got = fileReads.get(sec.id);
    if (got && got.text === sec.text) return got.analysis;
    if (got && got.pending) return null;
    fileReads.set(sec.id, { text: sec.text, pending: true });
    analyseFile(sec).then(a => { fileReads.set(sec.id, { text: sec.text, analysis: a }); if (activeSec() === sec) { renderPython(); renderExplain(); } }).catch(() => fileReads.set(sec.id, { text: sec.text, analysis: null }));
    return null;
  }
  async function analyseFile(sec) {
    const CR = window.IntuiCodeReader;
    if (!CR) return null;
    await Runner.webReader(() => {});   // (the grammars come through the web reader's tree-sitter)
    await CR.load(sec.lang);
    return CR.analyze(sec.lang, sec.path, sec.text);
  }
  function renderSide(sec) {
    const l = LANGS.byId(sec.lang) || { name: 'Text', write: 'text' };
    $('pyFile').textContent = fileName(sec);
    $('codeTitle').textContent = l.name;
    let body = '';
    if (isIntent(sec)) { $('codeTitle').textContent = 'Intent'; $('codeSub').textContent = 'Each promise, checked against the code just now.'; body = intentSideHtml(); }
    else if (sec.lang === 'markdown') { $('codeSub').textContent = 'How it reads, as a page.'; body = `<div class="md-page">${mdToHtml(sec.text) || '<p class="dim">Nothing written yet.</p>'}</div>`; }
    else if (sec.lang === 'csv') {
      const rows = csvRows(sec.text);
      $('codeSub').textContent = rows.length ? `A table: ${Math.max(0, rows.length - 1)}${rows.length >= 200 ? '+' : ''} rows under a header row.` : 'A table, one row per line, cells separated by commas.';
      body = rows.length ? `<table class="md-table"><thead><tr>${rows[0].map(c => `<th>${escHtml(c)}</th>`).join('')}</tr></thead><tbody>${rows.slice(1).map(r => `<tr>${r.map(c => `<td>${escHtml(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : '';
    } else if (sec.lang === 'json') {
      try { const v = JSON.parse(sec.text || 'null'); $('codeSub').textContent = `Reads as JSON: ${jsonKind(v)}.`; body = `<div class="md-page">${jsonOutline(v) || `<p>${escHtml(jsonKind(v))}</p>`}</div>`; }
      catch (e) { $('codeSub').textContent = 'This isn\'t JSON yet.'; body = `<p class="sum-empty">${escHtml(e.message)}</p>`; }
    } else if (l.write === 'code') {
      $('codeSub').textContent = 'You write the code; this is what it does, in plain words.';
      const a = readOf(sec);
      body = a && a.sections ? `<div class="md-page">${a.overview ? `<p>${rich(a.overview)}</p>` : ''}${a.sections.map(s => `<div class="side-sec" data-line="${(s.start || 1) - 1}"><b>${escHtml(s.title)}</b> <span class="dim">lines ${s.start}–${s.end}</span><p>${rich(s.headline || '')}</p>${(s.facts || []).slice(0, 4).map(f => `<p class="dim">${rich(f)}</p>`).join('')}</div>`).join('')}</div>`
        : `<p class="sum-empty">${window.IntuiCodeReader || /^(ts|tsx)$/.test(sec.lang) ? 'Reading it…' : `IntuaCode keeps ${escHtml(l.name)} exactly as you write it.`}</p>`;
    } else { $('codeSub').textContent = 'Kept exactly as written.'; body = `<pre class="md-code">${escHtml(sec.text)}</pre>`; }
    pycode.innerHTML = `<div class="side-file">${body}</div>`;
  }
  /* The strip under the windows, for a code or notes file: where the cursor is, and (code) what that part does. */
  function renderExplainFile(sec) {
    if (isIntent(sec)) { $('explain').innerHTML = intentLineHtml(caretLine()); return; }
    const li = caretLine(), l = LANGS.byId(sec.lang) || { name: 'Text', write: 'text' };
    const a = l.write === 'code' ? readOf(sec) : null;
    const part = a && a.sections && a.sections.find(s => li + 1 >= s.start && li + 1 <= s.end);
    $('explain').innerHTML = `<p class="ex-guide">${withCode(metaOf(sec).purpose)}.${l.write === 'code' ? ' Changing its language (⋯ beside it in Project) keeps the text as it is.' : ''}</p>`
      + `<p class="ex-guide">${mineButton(sec, li)}</p>`
      + (part ? `<div class="ex-map"><div class="ex-cell"><span class="ex-lbl">Line ${li + 1} is in</span><div class="ex-say">${escHtml(part.title)}</div></div><div class="ex-cell"><span class="ex-lbl">What it does</span><div>${rich(part.headline || '')}</div></div></div>` : '');
  }

  function renderPython() {
    const sec = activeSec();
    if (!isSentences(sec)) return renderSide(sec);
    const r = secResult(sec.id);
    $('pyFile').textContent = fileName(sec);
    $('codeTitle').textContent = sec.file === 'sketch' ? 'Arduino C++' : LANG_NAME[secLang(sec)];
    $('codeSub').textContent = `Generated from your sentences. Read it here, change it there.`;
    if (!r) { pycode.innerHTML = ''; return; }
    const looks = lineLooks(sec, ta.value.split('\n').length), linked = linkedLines(sec.id);
    pycode.innerHTML = r.lines.map((o, i) => {
      const hasNote = o.note || (o.src >= 0 && r.info[o.src] && r.info[o.src].notes.length);
      const look = o.src >= 0 ? looks[o.src] : groupFilter ? 'ctx' : '';
      return `<div class="pl${o.src < 0 ? ' hdr' : ''}${hasNote ? ' note' : ''}${look ? ' ' + look : ''}${o.src >= 0 && linked.has(o.src) ? ' lk' : ''}" data-i="${i}" data-src="${o.src}"><span class="ln">${i + 1}</span><span class="pc">${hlCode(secLang(sec), o.text) || ' '}</span></div>`;
    }).join('');
    if (pane === 'code' && codeIdx >= 0) {   // the picked line stays picked as the code changes
      codeIdx = Math.min(codeIdx, r.lines.length - 1);
      const el = pycode.children[codeIdx];
      if (el) el.classList.add('picked');
    }
    linkPython();
  }

  function linkPython(scroll) {
    const r = secResult(activeSec().id);
    pycode.querySelectorAll('.pl.linked').forEach(el => el.classList.remove('linked'));
    if (!r) return;
    const inf = r.info[caretLine()];
    if (!inf) return;
    let first = null;
    for (const idx of inf.py) {
      const el = pycode.children[idx];
      if (el && r.lines[idx].text.trim()) { el.classList.add('linked'); first = first || el; }
    }
    if (first && scroll) {
      const top = first.offsetTop, h = pycode.clientHeight;
      if (top < pycode.scrollTop + 20 || top > pycode.scrollTop + h - 50) pycode.scrollTop = top - h / 3;
    }
  }

  /* The explain strip follows the side you're working in: in the sentences it's about how the sentence is
   * said (its shape, its words, how to talk to the program); in the code it's about the code (what each
   * term is, your names, why it's written that way). */
  function renderExplain() {
    if (mode === 'unity') return renderExplainUnity();
    if (!isSentences(activeSec())) return renderExplainFile(activeSec());
    if (pane === 'code' && mode === 'write' && codeIdx >= 0) return renderExplainCode();
    const sec = activeSec();
    const r = secResult(sec.id);
    const li = caretLine();
    const text = ta.value.split('\n')[li] || '';
    const box = $('explain');
    if (!r || !text.trim()) {
      box.innerHTML = `${planBanner(li)}${r ? nextHtml(sec, li, 'say') : ''}<p class="ex-guide">${withCode(packFor(sec).guide.section || '')}</p>
        <div class="ex-hint"><span>Start from an idea: open <b>Project Templates</b>.</span><span><kbd>Tab</kbd> jumps to the next ‹blank›</span><span><kbd>Ctrl</kbd>+<kbd>Enter</kbd> runs the program</span><span><kbd>Ctrl</kbd>+<kbd>H</kbd> explains the words in a line or a selection</span><span>Click a line of ${escHtml(tutorSays(sec))} on the right to learn about the code itself.</span></div>`;
      return;
    }
    const inf = r.info[li] || { py: [], notes: [], warns: [], errs: [] };
    const py = inf.py.map(i => r.lines[i].text).filter(t => t.trim()).join('\n');
    const items = [], fill = fillHtml(text);
    if (runtimeMark && runtimeMark.sec === sec.id && runtimeMark.line === li) items.push(`<li class="err">${withCode(runtimeMark.msg)}</li>`);
    const typing = li === typingLine && inf.errs.length, fixes = fixKnown(sec, li, text);
    if (typing) items.push('<li>Keep typing, or pick a suggestion. Problems on this line show once you move to another line.</li>');
    else inf.errs.forEach(e => { if (!(fill && /^Fill in the ‹[^›]*› slot\.$/.test(e))) items.push(`<li class="err">${withCode(tidyMsg(e, fixes))}</li>`); });
    inf.warns.forEach(w => items.push(`<li class="warn">${withCode(w)}${DRIFT.test(w) ? ` <button type="button" class="btn small" data-keep-code="${li}">Keep the new code</button>` : ''}${addPictureButton(w, sec.id, li, 'say')}</li>`));
    const pyLines = inf.py.filter(i => r.lines[i].text.trim());
    const why = inf.notes.length && pyLines.length ? `<button type="button" class="linklike ex-why" data-pick="${pyLines[0]}">${inf.notes.length === 1 ? 'A note' : inf.notes.length + ' notes'} on the ${escHtml(tutorSays(sec))}: click its line on the right</button>` : '';
    box.innerHTML = `${planBanner(li)}${fill}<div class="ex-map">
        <div class="ex-cell"><span class="ex-lbl">You wrote · line ${li + 1}</span><div class="ex-say">${escHtml(text.trim())}</div></div>
        <div class="ex-arrow" aria-hidden="true">→</div>
        <div class="ex-cell"><span class="ex-lbl">${escHtml(tutorSays(sec))} · ${escHtml(fileName(sec))} ${pyLines.length ? 'line ' + pyLines.map(i => i + 1).join(', ') : ''}</span><div class="ex-py">${hlCode(secLang(sec), py.split('\n').map(l => l.trimStart()).join('\n'))}</div></div>
      </div>
      ${items.length ? `<ul class="ex-notes">${items.join('')}</ul>` : ''}${!typing && inf.errs.length && !fill ? fixHtml(sec, li, text, inf.errs) : ''}${inf.errs.some(e => UNKNOWN_LINE.test(e)) ? closeMatchesHtml(sec, text, li) : ''}${li !== typingLine ? nextHtml(sec, li, 'say') : ''}
      ${shapeHtml(sec, text)}${sayTutorHtml(sec, li)}
      <p class="ex-foot">${why}${mineButton(sec, li)}<span><kbd>Ctrl</kbd>+<kbd>H</kbd> the words here, explained</span></p>`;
  }
  /* A line the writer doesn't recognise: the known sentences closest to what it says, each one click away. */
  const UNKNOWN_LINE = /don't recognise|don't understand|isn't a sentence|no sentence/i;
  function closeMatchesHtml(sec, text, li, where = 'say') {
    const found = closeMatches(sec, text, 4);
    if (!found.length) return '';
    return `<div class="ex-close"><span class="ex-lbl">Closest sentences IntuaCode knows</span><ul>${found.map(x => {
      const role = x.other ? (x.t.role || (x.t.sections || [])[0]) : '';
      return `<li><button type="button" class="btn small" data-use-sentence="${escHtml(x.pattern)}" data-use-role="${escHtml(role || '')}" data-use-line="${li}" data-use-where="${where}">${x.other ? `Add to ${escHtml(x.other.replace(/ \(.*\)$/, ''))}` : 'Use'}</button><span class="ex-say">${escHtml(x.pattern).replace(/‹([^›]*)›/g, '<span class="s-slot">‹$1›</span>')}</span></li>`;
    }).join('')}</ul></div>`;
  }

  /* ---------- What comes next ----------
   * The line just written (the cursor's, or the one above when the cursor's is empty: Enter was just pressed)
   * and what usually comes after it (lang/predict.js next, from what the line makes): advice when it likely
   * won't work as said, such as a site that refuses to be shown in an embedded page, always; the step people
   * usually take next, such as a button for a text box, while Predictive Mode is on (Predictive Mode guesses
   * the same lines first as you type them). One click writes it in its place as one change; Not now puts it
   * away. In the help strip, and beside Problems while the strip is minimised. */
  const nextNot = new Set();
  const nextKey = (sec, text, s) => sec.id + '\u0001' + text.trim() + '\u0001' + s.ask;
  function nextCtx(sec, li, text) {
    const r = secResult(sec.id), inf = r && r.info[li];
    const lang = WEB_ROLE[sec.lang] === 'structure' ? 'html' : sec.lang === 'python' ? 'python' : null;
    if (!lang || !inf || inf.errs.length || !String(text).trim() || /^\s*(?:note|comment|description)\s*:/i.test(text)) return null;
    if (lineOfSec(sec, li) !== text) return null;   // (Unity's line, not compiled yet)
    const lines = (sec.id === project.active ? ta.value : sec.text).split('\n');
    const web = compiled.web || {}, page = compiled.page || {}, els = web.elements || [];
    const after = lines.slice(li + 1).find(l => l.trim()) || '';
    return { lang, code: inf.py.map(k => r.lines[k].text).join('\n'), line: text, indent: text.match(/^\s*/)[0],
      last: !after, nextIndent: after.match(/^\s*/)[0], ids: new Set(Object.keys(web.ids || {})),
      has: { button: els.some(e => e.tag === 'button'), form: els.some(e => e.tag === 'form') },
      says: (role, word) => !!(page[role] && new RegExp(`(^|[^\\w-])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\w-]|$)`, 'im').test(page[role].text)),
      secure: !window.__TAURI__ && location.protocol === 'https:' };
  }
  function nextSteps(sec, li, text) {
    const ctx = PRED && PRED.next && nextCtx(sec, li, text);
    if (!ctx) return [];
    let steps = [];
    try { steps = PRED.next(ctx); } catch (e) { console.error(e); }
    return steps.filter(s => (s.kind !== 'next' || predictOn()) && !nextNot.has(nextKey(sec, text, s)));
  }
  /* What Predictive Mode guesses first on the line after li: what usually goes under it. */
  function followsFor(sec, li, text) {
    const ctx = li >= 0 && PRED && PRED.follows && nextCtx(sec, li, text);
    if (!ctx) return [];
    try { return PRED.follows(ctx); } catch (e) { console.error(e); return []; }
  }
  function nextHtml(sec, li, where) {
    const lines = where === 'unity' ? uLines() : (sec.id === project.active ? ta.value : sec.text).split('\n');
    const f = (lines[li] || '').trim() ? li : li - 1;
    if (f < 0 || (where === 'unity' && uRegionAt(f) < 0)) return '';
    const text = lines[f] || '', steps = nextSteps(sec, f, text);
    if (!steps.length) return '';
    return `<div class="ex-next"><span class="ex-lbl">${steps.some(s => s.kind === 'next') ? 'What next' : 'Help'} · line ${f + 1}</span><ul>${steps.map(s => `<li class="nx-${s.kind}"><span class="nx-ask">${withCode(s.ask)}</span><span class="nx-acts">${s.label && s.text
      ? `<button type="button" class="btn small" data-next-how="${s.how}" data-next-text="${escHtml(s.text)}" data-next-role="${escHtml(s.role || '')}" data-next-line="${f}" data-next-into="${f !== li ? li : ''}" data-next-sec="${escHtml(sec.id)}" data-next-where="${where}"${s.how === 'file' ? ` title="Adds it at the end of ${escHtml(s.role || '')}"` : ''}>${escHtml(s.label)}</button>` : ''}<button type="button" class="linklike nx-not" data-next-not="${escHtml(nextKey(sec, text, s))}">Not now</button></span></li>`).join('')}</ul></div>`;
  }
  /* A next step's button: the line becomes it, or it goes under the line (on the empty line Enter just made,
     when that's where the cursor was), or at the end of its file. Its first ‹blank› is selected. */
  function useNext(d) {
    let li = +d.nextLine;
    const where = d.nextWhere, text = d.nextText;
    if (d.nextHow === 'file') {
      if (where === 'unity') { uCommit(); setMode('write'); }
      useSentence(text, d.nextRole || null, -1);
      const at = ta.value.indexOf('‹', ta.value.length - text.length - 1), end = at >= 0 ? ta.value.indexOf('›', at) : -1;
      if (at >= 0 && end > at) { ta.setSelectionRange(at, end + 1); afterCaretMove(); }
      return;
    }
    const sec = project.sections.find(s => s.id === d.nextSec) || activeSec();
    const lineAt = (n) => (where === 'unity' ? uLines()[n] : lineOfSec(sec, n));
    const cur = lineAt(li);
    if (cur == null) return;
    let full = d.nextHow === 'after' ? cur + '\n' + text : text;
    const into = d.nextInto === '' || d.nextInto == null ? -1 : +d.nextInto;
    if (d.nextHow === 'after' && into === li + 1 && lineAt(into) != null && !lineAt(into).trim()) { li = into; full = text; }
    const what = `Used IntuaCode's suggestion for line ${li + 1} of ${sec.path}: ${text.trim().split('\n')[0]}`;
    const blank = (el, from, to) => { const at = el.value.indexOf('‹', from), end = at >= 0 ? el.value.indexOf('›', at) : -1; return at >= 0 && end > at && at < to ? [at, end + 1] : null; };
    if (where === 'unity') {
      uApplyFix(li, full, what);
      const b = blank(uTa, uPosOf(li), uPosOf(li) + full.length);
      if (b) { uTa.setSelectionRange(b[0], b[1]); uTools(); }
      return;
    }
    applyFix(sec.id, li, full, what);
    const b = blank(ta, lineStartOf(li), lineStartOf(li) + full.length);
    if (b) { ta.focus(); ta.setSelectionRange(b[0], b[1]); afterCaretMove(); }
  }

  /* ---------- Fixes that work ----------
   * For a line with a problem: changes to the line itself (a word spelled as the sentences spell it, a name the
   * project has, what the problem suggests, the second half of "when …, …" on its own line, the closest sentence
   * with the line's own values), each translated in place first (lang/fixes.js). Only the ones that come out with
   * no problems are offered, in the help strip and in Problems, one click to use. */
  const FIX = window.IntuiFixes;
  const fixCache = new Map(), fixWordCache = new Map();
  const fixKey = (sec, li, text) => sec.id + '\u0001' + li + '\u0001' + text;
  const lineOfSec = (sec, li) => ((sec.id === project.active ? ta.value : sec.text).split('\n')[li] || '');
  function fixWords(sec) {
    const key = WEB_ROLE[sec.lang] ? 'web' : sec.lang;
    if (fixWordCache.has(key)) return fixWordCache.get(key);
    const pk = packFor(sec), pats = (pk.webOnly ? WEB.TEMPLATES : pk.templates || []).map(t => t.pattern).concat(intentExtras(sec).map(t => t.pattern));
    if (WEB_ROLE[sec.lang]) for (const list of Object.values(WEB.WORDS || {})) for (const w of list) pats.push(Array.isArray(w) ? w[0] : (w && w.pattern) || String(w));
    const words = [...new Set(pats.flatMap(p => String(p).replace(/‹[^›]*›/g, ' ').toLowerCase().match(/[a-z][a-z'-]*/g) || []))];
    fixWordCache.set(key, words);
    return words;
  }
  function fixNames() {
    if (!compiled) return [];
    const out = [];
    for (const [k, v] of compiled.syms || []) out.push((v && v.display) || k);
    const web = compiled.web, keys = (x) => (!x ? [] : x instanceof Map || x instanceof Set ? [...x.keys()] : Array.isArray(x) ? x : Object.keys(x));
    if (web) out.push(...keys(web.ids), ...keys(web.groups));
    return out;
  }
  /* The line's problems with t in its place: the file compiled with the others its engine reads (a website's
     pages, styles and scripts; all the Python files). t can be two lines. */
  function fixCheck(sec, li) {
    const eng = ENGINE[sec.lang], lines = (sec.id === project.active ? ta.value : sec.text).split('\n');
    const sections = project.sections.filter(s => s.id === sec.id || !ENGINE[s.lang] || ENGINE[s.lang] === eng);
    return (t) => {
      const add = String(t).split('\n'), copy = lines.slice();
      copy.splice(li, 1, ...add);
      const r = compileAll({ ...project, sections: sections.map(s => (s.id === sec.id ? { ...s, text: copy.join('\n') } : s)) }).results[sec.id];
      if (!r) return null;
      const infs = r.info.slice(li, li + add.length);
      return { errs: infs.flatMap(i => i.errs), warns: infs.flatMap(i => i.warns) };
    };
  }
  function fixesFor(sec, li, text, errs, budget = 250) {
    const key = fixKey(sec, li, text), hit = fixCache.get(key);
    if (hit && hit.n === compileN) return hit.fixes;
    let fixes = [];
    if (FIX && isSentences(sec) && text.trim()) {
      try {
        fixes = FIX.suggest(text, { errs, words: fixWords(sec), values: WEB_ROLE[sec.lang] ? WEB.COLOURS || [] : [], names: fixNames(),
          patterns: closeMatches(sec, text, 6).filter(x => !x.other).map(x => x.pattern), check: fixCheck(sec, li), budget });
      } catch (e) { console.error(e); }
    }
    if (fixCache.size > 300) for (const [k, v] of fixCache) if (v.n !== compileN) fixCache.delete(k);
    fixCache.set(key, { n: compileN, fixes });
    return fixes;
  }
  const fixKnown = (sec, li, text) => { const h = fixCache.get(fixKey(sec, li, text)); return h && h.n === compileN ? h.fixes : null; };
  const fixMarked = (before, after) => (FIX ? FIX.marks(before, after.trim()) : [[after.trim(), false]]).map(([s, isNew]) => (isNew ? `<mark>${escHtml(s)}</mark>` : escHtml(s))).join('');
  /* A problem's "Did you mean "x"?" that no checked fix bears out is left out: the help gives only advice that works. */
  function tidyMsg(msg, fixes) {
    const m = String(msg).match(/ Did you mean "([^"]+)"\?/);
    return !m || !fixes || fixes.some(f => new RegExp('\\b' + m[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i').test(f.text)) ? msg : msg.replace(m[0], '');
  }
  /* In the help strip: the line's fixes, worked out just after the strip shows (so moving the cursor stays quick). */
  let fixWait = '';
  function fixHtml(sec, li, text, errs) {
    if (!FIX) return '';
    const fixes = fixKnown(sec, li, text);
    if (!fixes) {
      const key = fixKey(sec, li, text);
      if (fixWait !== key) {
        fixWait = key;
        setTimeout(() => {
          if (fixWait === key) fixWait = '';
          if (project.active !== sec.id || caretLine() !== li || lineOfSec(sec, li) !== text || mode === 'unity') return;   // moved on
          fixesFor(sec, li, text, errs);
          renderExplain(); renderProblems();
        }, 60);
      }
      return FIX_WAIT_HTML;
    }
    return fixListHtml(li, text, fixes, 'say');
  }
  const FIX_WAIT_HTML = '<div class="ex-fix wait"><span class="ex-lbl">Looking for a fix that works…</span></div>';
  /* The fixes, each with Use this (where: 'say' in Split Mode, 'unity' in Unity), its changed words marked. */
  function fixListHtml(li, text, fixes, where) {
    if (!fixes || !fixes.length) return '';
    return `<div class="ex-fix"><span class="ex-lbl">${fixes.length === 1 ? 'A fix that works' : 'Fixes that work'} · checked: the line translates with no errors</span><ul>${fixes.map((f, k) =>
      `<li><button type="button" class="btn small${k ? '' : ' primary'}" data-fix-line="${li}" data-fix-where="${where}" data-fix-text="${escHtml(f.text)}">Use this</button><span class="ex-say">${fixMarked(text, f.text)}</span><span class="ex-why">${escHtml(f.why)}${(f.warns || []).length ? ` · a warning stays: ${withCode(f.warns[0])}` : ''}</span></li>`).join('')}</ul></div>`;
  }

  /* Unity: the same fixes for a line in a green part, each checked the way Unity writes the part back as code
     (UNITY.toCode, with the rest of the file as it is). Worked out a moment after the strip shows. */
  const uFixCache = new Map();
  let uFixWait = '';
  const uFixKey = (li) => 'unity\u0001' + unity.id + '\u0001' + li + '\u0001' + compileN + '\u0001' + uTa.value;
  function uFixCheck(li, at) {
    const lines = uLines(), regions = unity.regions, lang = unity.lang;
    return (t) => {
      const add = String(t).split('\n'), extra = add.length - 1, ls = lines.slice();
      ls.splice(li, 1, ...add);
      // a fix of two lines makes its green part a line longer, and moves the parts after it down
      const rs = regions.map((r, k) => (k === at ? { ...r, to: r.to + extra } : r.from > li ? { ...r, from: r.from + extra, to: r.to + extra } : r));
      const out = UNITY.toCode(lang, ls, rs, at, uW());
      const ps = out.problems.filter(p => p.line >= li && p.line < li + add.length);
      return { errs: ps.flatMap(p => p.errs), warns: ps.flatMap(p => p.warns) };
    };
  }
  function uFixesFor(li, at, text, errs) {
    const key = uFixKey(li);
    if (uFixCache.has(key)) return uFixCache.get(key);
    const sec = uSec() || activeSec();
    let fixes = [];
    if (FIX && unity.lang && text.trim()) {
      try {
        fixes = FIX.suggest(text, { errs, words: fixWords(sec), values: WEB_ROLE[sec.lang] ? WEB.COLOURS || [] : [], names: fixNames(),
          patterns: isSentences(sec) ? closeMatches(sec, text, 6).filter(x => !x.other).map(x => x.pattern) : [], check: uFixCheck(li, at), budget: 250 });
      } catch (e) { console.error(e); }
    }
    if (uFixCache.size > 40) uFixCache.clear();
    uFixCache.set(key, fixes);
    return fixes;
  }
  function uFixHtml(li, at, text, errs) {
    if (!FIX || !UNITY) return '';
    const key = uFixKey(li);
    if (uFixCache.has(key)) return fixListHtml(li, text, uFixCache.get(key), 'unity');
    if (uFixWait !== key) {
      uFixWait = key;
      setTimeout(() => {
        if (uFixWait === key) uFixWait = '';
        if (mode !== 'unity' || uLineOf(uTa.selectionStart) !== li || uFixKey(li) !== key) return;   // moved on
        uFixesFor(li, at, text, errs);
        renderExplainUnity(); renderProblems();
      }, 60);
    }
    return FIX_WAIT_HTML;
  }
  /* Use a fix in Unity: the line becomes it, as one edit (the green part grows with it), as Use does for a close match. */
  function uApplyFix(li, text, what) {
    const start = uPosOf(li), line = uLines()[li];
    if (line == null) return;
    const sec = uSec();
    logAs('intuacode', what || `Used IntuaCode's fix for line ${li + 1}${sec ? ` of ${sec.path}` : ''}: ${String(text).trim()}`, () => {
      uTa.focus();
      uTa.setSelectionRange(start, start + line.length);
      uCaret = uRegionAt(li);   // (execCommand fires no beforeinput: lines it adds at a green part's end join it)
      document.execCommand('insertText', false, text);
      uTa.setSelectionRange(start + text.length, start + text.length);
      uTools();
    });
  }
  /* Use a fix: it replaces the line (two lines for a block), as one edit that Undo takes back. */
  function applyFix(secId, li, text, what) {
    const sec = project.sections.find(s => s.id === (secId || project.active));
    logAs('intuacode', what || `Used IntuaCode's fix for line ${li + 1}${sec ? ` of ${sec.path}` : ''}: ${String(text).trim()}`, () => {
      if (secId && secId !== project.active) openSection(secId, li);
      const lines = ta.value.split('\n');
      if (li < 0 || li >= lines.length) return;
      const start = lineStartOf(li);
      insertText(text, start, start + lines[li].length);
      ta.setSelectionRange(start + text.length, start + text.length);
      typingLine = -1;
      refreshAll();
    });
  }
  /* In Problems: the fixes for lines that have problems, worked out once typing stops: one line at a time with a
     pause between (so typing never waits), up to 8, and given up as soon as anything is typed. */
  let fixTimer = null, fixRuns = 0;
  function fixSoon() { clearTimeout(fixTimer); fixRuns = 0; if (FIX) fixTimer = setTimeout(fixIdle, 700); }
  function fixIdle() {
    if (!compiled || fixRuns >= 8) return;
    const n = compileN;
    const again = () => { fixRuns++; renderProblems(); fixTimer = setTimeout(() => { if (compileN === n) fixIdle(); }, 40); };
    if (mode === 'unity') {
      // Unity shows one file, line for line as it's saved: its green parts' lines with problems, checked as Unity writes them
      const r = UNITY && unity.lang && secResult(unity.id), lines = uLines();
      if (!r) return;
      for (let i = 0; i < r.info.length; i++) {
        const at = uRegionAt(i);
        if (at < 0 || !r.info[i].errs.length || uFixCache.has(uFixKey(i))) continue;
        uFixesFor(i, at, lines[i] || '', r.info[i].errs);
        return again();
      }
      return;
    }
    for (const s of project.sections) {
      const r = secResult(s.id);
      if (!r || !isSentences(s)) continue;
      const lines = (s.id === project.active ? ta.value : s.text).split('\n');
      for (let i = 0; i < r.info.length; i++) {
        const inf = r.info[i], text = lines[i] || '';
        if (!inf.errs.length || (s.id === project.active && i === typingLine) || fixKnown(s, i, text)) continue;
        fixesFor(s, i, text, inf.errs, 120);
        fixRuns++;
        renderProblems();
        fixTimer = setTimeout(() => { if (compileN === n) fixIdle(); }, 40);
        return;
      }
    }
  }

  /* ‹Blanks›: what goes in one, from its step's "blank:" line in the templates (your own kits' too): what
   * kind of thing it is, how to work it out, and an example that works, shown only when asked for. */
  let blankIndex = null, blankLib = null;
  function blankInfo(slot) {
    const lib = bldLibrary();
    if (lib !== blankLib) {
      blankLib = lib; blankIndex = new Map();
      for (const c of Object.values(lib.components)) for (const b of c.blanks || []) if (b.slot) blankIndex.set(b.slot, b);
    }
    return blankIndex.get(slot) || null;
  }
  const KIND_GLOSS = {
    'a number': 'like 3, or 0.5',
    'a calculation': 'a value worked out from others with plus, minus, times and divided by, or + - * /',
    'a test (true or false)': 'something that is either true or false, like `lives is 0`; join tests with and / or',
    'text in quotes': 'words in quotes, like "Game over"',
    'a name': 'one of the names the program already has',
    'a list': 'several values kept together',
    'a colour': 'a name like navy, or a code like #1a2b3c',
    'a css value': 'what comes after a style\'s name, like 12px or bold',
    'a line of code': 'written in the language itself, as it will be in the code',
  };
  const shownExamples = new Set();
  /* What the project has, for a ‹blank›'s choices: its names, its files and pictures, and the grid of the
     drawing the line is in (a shape's numbers count on it). */
  function blankHave(sec, li, lines) {
    const names = [];
    if (compiled && compiled.syms) for (const s of compiled.syms.values()) if (s && s.display && s.kind !== 'module') names.push({ name: s.display.replace(/^group /, ''), kind: s.kind });
    const files = [...(project.images || []).map(im => 'images/' + im.name), ...project.sections.map(s => s.path)];
    let grid = null;
    const ind = (l) => l.match(/^\s*/)[0].length;
    for (let i = li - 1, top = ind(lines[li] || ''); i >= 0 && top > 0; i--) {
      if (!lines[i].trim() || ind(lines[i]) >= top) continue;
      top = ind(lines[i]);
      if (!/^\s*add\s+(?:a\s+)?drawing\b/i.test(lines[i])) continue;
      const g = lines[i].match(/\bdrawn on a\s+([\d.]+)\s+by\s+([\d.]+)\s+grid/i) || lines[i].match(/\bsized\s+([\d.]+)\s+by\s+([\d.]+)/i);   // no grid: it counts in pixels
      if (g) grid = [+g[1], +g[2]];
      break;
    }
    return { names, files, grid };
  }
  /* A ‹blank› in a sentence: what goes there (its kit step's "blank:" line when it has one, or what the words
     around it and in it say: lang/values.js blank), and choices that fit, one click each. One at a time: the one
     at the cursor (or the line's first), with the line's others named under it. */
  function fillHtml(text, sec = activeSec(), li = caretLine(), where = 'say', lines = null) {
    if (/^\s*(?:note|comment|teach)\s*:/i.test(text)) return '';
    const found = [...text.matchAll(/‹[^›]*›/g)];
    if (!found.length) return '';
    let col = 0;
    try { col = where === 'unity' ? uTa.selectionStart - uPosOf(li) : ta.selectionStart - lineStartOf(li); } catch (_) { /* not shown yet */ }
    const here = found.find(m => col >= m.index && col <= m.index + m[0].length) || found.find(m => m.index >= col) || found[0];
    const others = [...new Set(found.map(m => m[0]))].filter(s => s !== here[0]);
    const more = others.length ? `<p class="ex-fill-more">Also to fill in on this line: ${others.map(s => `<span class="ex-slot">${escHtml(s)}</span>`).join(' ')}</p>` : '';
    return [here[0]].map(slot => {
      const b = blankInfo(slot), gloss = b && KIND_GLOSS[b.kind.toLowerCase()];
      if (!b && window.IntuiValues && window.IntuiValues.blank) return blankHelpHtml(text, slot, sec, li, where, lines, more);
      const ex = !b || !b.example ? '' : shownExamples.has(slot)
        ? `<p class="ex-fill-ex"><b>One answer that works:</b> <code>${escHtml(b.example)}</code><button type="button" class="btn small" data-put-ex="${escHtml(slot)}">Put it in</button></p>`
        : `<p class="ex-fill-ex"><button type="button" class="btn small" data-show-ex="${escHtml(slot)}">Show an example</button><span class="dim">Have a go first: it's there if you're stuck, or to check yours.</span></p>`;
      return `<div class="ex-fill"><span class="ex-lbl">Fill in · <span class="ex-slot">${escHtml(slot)}</span></span>`
        + (b && b.kind ? `<p><b>What goes here:</b> ${escHtml(b.kind)}${gloss ? ` <span class="dim">(${withCode(gloss)})</span>` : ''}.</p>` : '<p>Replace it with what it describes.</p>')
        + (b && b.hint ? `<p><b>How to work it out:</b> ${withCode(b.hint)}</p>` : '')
        + ex + more + '<p class="ex-fill-tip dim"><kbd>Tab</kbd> selects the next ‹blank›, and what you type replaces it, marks and all.</p></div>';
    }).join('');
  }
  function blankOf(text, slot, sec, li, lines) {
    const all = lines || (sec.id === project.active && mode !== 'unity' ? ta.value : mode === 'unity' && UNITY && sec.id === unity.id ? uTa.value : sec.text).split('\n');
    try { return window.IntuiValues.blank(text, slot, glossLang(sec), blankHave(sec, li, all)); } catch (e) { console.error(e); return null; }
  }
  function blankHelpHtml(text, slot, sec, li, where, lines, more = '') {
    const s = blankOf(text, slot, sec, li, lines);
    if (!s) return '';
    const data = (o) => `data-fill-slot="${escHtml(slot)}" data-fill-text="${escHtml(o.text)}" data-fill-line="${li}" data-fill-where="${where}" data-fill-sec="${escHtml(sec.id)}"`;
    const opts = s.options.slice(0, s.colour ? 16 : 8);
    const choices = !opts.length ? '' : s.colour
      ? `<div class="ex-fill-sw">${opts.map(o => `<button type="button" class="ex-fill-swatch" ${data(o)} title="${escHtml(o.text + (o.label ? ' · ' + o.label : ''))}"><span style="background:${escHtml(o.swatch || o.text)}"></span>${escHtml(o.text)}</button>`).join('')}</div>`
      : `<ul class="ex-fill-opts">${opts.map(o => `<li><button type="button" class="ex-fill-pick" ${data(o)} title="Put this in place of ${escHtml(slot)}"><code>${escHtml(o.text)}</code>${o.label ? `<span>${escHtml(o.label)}</span>` : ''}</button></li>`).join('')}</ul>`;
    return `<div class="ex-fill"><span class="ex-lbl">Fill in · <span class="ex-slot">${escHtml(slot)}</span></span>`
      + `<p><b>What goes here:</b> ${escHtml(s.title.charAt(0).toLowerCase() + s.title.slice(1))}. <span class="dim">${withCode(s.about)}</span></p>${choices}${more}`
      + `<p class="ex-fill-tip dim">${opts.length ? 'Pick one to put it in, or type your own. ' : ''}<kbd>Tab</kbd> selects the next ‹blank›, and what you type replaces it, marks and all.</p></div>`;
  }
  /* A choice for a ‹blank›, put in its place as one change (Ctrl+Z takes it back); then the line's next ‹blank›. */
  function useFill(d) {
    const li = +d.fillLine, unityLine = d.fillWhere === 'unity';
    const sec = project.sections.find(s => s.id === d.fillSec) || activeSec();
    const cur = unityLine ? uLines()[li] : lineOfSec(sec, li);
    if (cur == null || !cur.includes(d.fillSlot)) return;
    const next = cur.replace(d.fillSlot, () => d.fillText), what = `Filled in ${d.fillSlot} on line ${li + 1} of ${sec.path}: ${d.fillText}`;
    const blank = (el, from, to) => { const at = el.value.indexOf('‹', from), end = at >= 0 ? el.value.indexOf('›', at) : -1; return at >= 0 && end > at && end < to ? [at, end + 1] : null; };
    if (unityLine) {
      uApplyFix(li, next, what);
      const b = blank(uTa, uPosOf(li), uPosOf(li) + next.length);
      if (b) { uTa.setSelectionRange(b[0], b[1]); uTools(); }
      return;
    }
    applyFix(sec.id, li, next, what);
    const b = blank(ta, lineStartOf(li), lineStartOf(li) + next.length);
    if (b) { ta.focus(); ta.setSelectionRange(b[0], b[1]); afterCaretMove(); }
  }
  /* In Problems: "Fill in ‹ticks to wait›: a calculation." when its step says what goes there, or what the
     words around it say ("Fill in ‹M 0 0 L 100 50›: the shape the line follows."). */
  function blankSaid(msg, sec, li, text) {
    const m = msg.match(/^Fill in the (‹[^›]*›) slot\.$/), b = m && blankInfo(m[1]);
    if (b && b.kind) return `Fill in ${m[1]}: ${b.kind}. Click for how to work it out.`;
    const s = m && sec && text != null && window.IntuiValues && window.IntuiValues.blank ? blankOf(text, m[1], sec, li) : null;
    return s ? `Fill in ${m[1]}: ${s.title.charAt(0).toLowerCase() + s.title.slice(1)}. Click for ${s.options.length ? 'choices' : 'what goes there'}.` : msg;
  }
  function putExample(slot) {
    const b = blankInfo(slot), li = caretLine(), text = ta.value.split('\n')[li] || '', at = text.indexOf(slot);
    if (!b || at < 0) return;
    const start = lineStartOf(li) + at;
    insertText(b.example, start, start + slot.length);
    typingLine = -1;
    afterCaretMove(true);
  }

  /* In the code: one line of it, what's in it, and where it came from. */
  function renderExplainCode() {
    const sec = activeSec(), r = secResult(sec.id), o = r && r.lines[codeIdx];
    if (!o) { setPane('say'); return renderExplain(); }
    const lang = secLang(sec), src = o.src, sentence = src >= 0 ? (ta.value.split('\n')[src] || '').trim() : '';
    const inf = src >= 0 && r.info[src] ? r.info[src] : { notes: [], warns: [], errs: [] };
    const items = [];
    inf.errs.forEach(e => items.push(`<li class="err">${withCode(e)}</li>`));
    inf.warns.forEach(w => items.push(`<li class="warn">${withCode(w)}${DRIFT.test(w) ? ` <button type="button" class="btn small" data-keep-code="${src}">Keep the new code</button>` : ''}${src >= 0 ? addPictureButton(w, sec.id, src, 'say') : ''}</li>`));
    const notes = (o.note ? [o.note] : []).concat(inf.notes);
    $('explain').innerHTML = `${src >= 0 ? planBanner(src) : ''}<div class="ex-map">
        <div class="ex-cell"><span class="ex-lbl">${escHtml(tutorSays(sec))} · ${escHtml(fileName(sec))} line ${codeIdx + 1}</span><div class="ex-py">${hlCode(lang, o.text.trim()) || '<span class="dim">(an empty line)</span>'}</div></div>
        <div class="ex-arrow" aria-hidden="true">←</div>
        <div class="ex-cell"><span class="ex-lbl">${src >= 0 ? `From your sentence · <button type="button" class="linklike" data-go-say="${src}">line ${src + 1}</button>` : 'Added for you'}</span><div class="ex-say">${src >= 0 ? escHtml(sentence) : '<span class="dim">IntuaCode adds this so the program is complete: it has no sentence of its own.</span>'}</div></div>
      </div>
      ${partsHtml(sec, o.text)}
      ${notes.length ? `<div class="ex-why-box"><span class="ex-lbl">Why it's written this way</span><ul class="ex-notes">${notes.map(n => `<li>${withCode(n)}</li>`).join('')}</ul></div>` : ''}
      ${items.length ? `<ul class="ex-notes">${items.join('')}</ul>` : ''}${codeTutorHtml(sec, codeIdx)}
      <p class="ex-foot"><span><kbd>↑</kbd><kbd>↓</kbd> other lines · <kbd>Enter</kbd> its sentence</span><span><kbd>Ctrl</kbd>+<kbd>H</kbd> the terms here, explained</span></p>`;
  }

  /* What's in a line of code: its terms from the glossary, and the names you made. */
  const GLOSS = window.IntuiGlossary;
  const glossLang = (sec) => (sec.file === 'sketch' ? 'arduino' : secLang(sec));
  const firstSentence = (s) => (String(s).match(/^.*?[.!?](?=\s|$)/) || [s])[0];
  function yourNames(text) {
    const syms = compiled && compiled.syms;
    if (!syms || !syms.values) return [];
    const byPy = new Map();
    for (const v of syms.values()) if (v && v.py) byPy.set(v.py, v);
    const out = [];
    for (const m of String(text).replace(/"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/g, '').matchAll(/[A-Za-z_][\w-]*/g)) {
      const v = byPy.get(m[0]);
      if (v && !out.includes(v)) out.push(v);
    }
    return out;
  }
  const NAME_KIND = { function: 'a tool you defined', class: 'a class you defined', element: 'a part of the page you named', group: 'a group (CSS class) you made', number: 'a number you set', text: 'text you set', list: 'a list you made', value: 'a value you set', dict: 'a dictionary you made' };
  function partsHtml(sec, text) {
    const terms = GLOSS ? GLOSS.find(glossLang(sec), text) : [];
    const names = yourNames(text).filter(v => !terms.some(e => (e.m || [e.t]).includes(v.py)));
    if (!terms.length && !names.length) return '';
    return `<div class="ex-parts"><span class="ex-lbl">What's here</span><ul>
      ${terms.slice(0, 8).map(e => `<li><button type="button" class="ex-term" data-term="${escHtml(e.t)}" title="More about ${escHtml(e.t)}">${escHtml(e.t)}</button><span>${withCode(firstSentence(e.s))}</span></li>`).join('')}
      ${names.slice(0, 6).map(v => `<li><code class="ex-name">${escHtml(v.py)}</code><span>Your name: ${escHtml(NAME_KIND[v.kind] || 'a name you made')}.</span></li>`).join('')}
    </ul></div>`;
  }

  /* The shape a sentence follows: the template it fits, with your words in its ‹parts›. Lines that fit none
   * get their words sorted into what IntuaCode knows and what you named. */
  const shapeCache = new Map();
  function shapesFor(sec) {
    const key = secLang(sec) + ':' + sec.file;
    if (shapeCache.has(key)) return shapeCache.get(key);
    const PK = packFor(sec);
    const list = PK.templates.filter(PK.filter).map(t => {
      const parts = t.pattern.split(/(‹[^›]*›|…)/);
      const slots = parts.filter(p => /^‹|^…$/.test(p));
      const re = new RegExp('^' + parts.map(p => (/^‹|^…$/.test(p) ? '(.+?)' : p.trim() ? p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+') : p.replace(/\s+/g, '\\s*'))).join('') + '$', 'i');
      return { t, re, slots, lit: t.pattern.replace(/‹[^›]*›|…/g, '').replace(/\s+/g, '').length };
    }).sort((a, b) => b.lit - a.lit);
    shapeCache.set(key, list);
    return list;
  }
  function matchShape(sec, line) {
    let s = String(line).trim();
    const lead = s.match(LANG.FILLER.lead);
    if (lead && lead[0].length < s.length) s = s.slice(lead[0].length);
    for (const x of shapesFor(sec)) { const m = s.match(x.re); if (m && x.lit) return { ...x, values: m.slice(1) }; }
    return null;
  }
  function shapeHtml(sec, line) {
    if (/^\s*(?:note|comment)\s*:/i.test(line)) return '';
    const m = matchShape(sec, line);
    if (m) {
      const shape = escHtml(m.t.pattern).replace(/‹[^›]*›|…/g, (p) => `<span class="ex-slot">${p}</span>`);
      const filled = m.slots.map((p, i) => [p, m.values[i]]).filter(([p, v]) => v && p !== '…' && v.trim() !== p.slice(1, -1));
      return `<div class="ex-shape"><span class="ex-lbl">How it's said · ${escHtml(m.t.group)}</span><div class="ex-shape-row"><code class="ex-shape-pat">${shape}</code>${filled.length ? `<span class="ex-shape-fill">${filled.map(([p, v]) => `<span class="ex-slot">${escHtml(p)}</span> is <b>${escHtml(v.trim())}</b>`).join(' · ')}</span>` : ''}</div>${m.t.tip ? `<p class="ex-shape-tip">${withCode(m.t.tip)}</p>` : ''}</div>`;
    }
    // no template: sort the words
    const box = document.createElement('div');
    box.innerHTML = hlLine(line.trim(), '', nameSets());
    const roles = { known: [], names: [], values: [] };
    for (const el of box.querySelectorAll('span')) {
      const w = el.textContent.trim();
      if (!w) continue;
      if (/s-kw|s-op|s-conn/.test(el.className)) roles.known.push(w);
      else if (/s-var|s-fn/.test(el.className)) roles.names.push(w);
      else if (/s-str|s-num/.test(el.className)) roles.values.push(w);
    }
    const list = (a) => [...new Set(a)].slice(0, 8).map(w => `<code>${escHtml(w)}</code>`).join(' ');
    if (!roles.known.length && !roles.names.length) return '';
    return `<div class="ex-shape"><span class="ex-lbl">How it's said</span><div class="ex-shape-row ex-roles">${roles.known.length ? `<span>Words IntuaCode knows: ${list(roles.known)}</span>` : ''}${roles.names.length ? `<span>Your names: ${list(roles.names)}</span>` : ''}${roles.values.length ? `<span>Values: ${list(roles.values)}</span>` : ''}</div></div>`;
  }

  function iconSvg(path) {
    return `<svg class="ti-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  const FOLDER_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 4.5v8h13v-7h-7l-1.5-1.5h-4.5z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/></svg>';

  /* How many problems ('errs') or warnings ('warns') a folder's sentences have; `waitForTyping`
   * leaves out the line being typed, whose problems show once the cursor leaves it. */
  function issues(s, kind, waitForTyping) {
    if (intent.sec && s.id === intent.sec.id) return intent.results.filter(r => (kind === 'errs' ? r.ok === false : r.ok === null)).length;
    const r = secResult(s.id);
    return r ? r.info.reduce((n, inf, i) => n + (waitForTyping && s.id === project.active && i === typingLine ? 0 : inf[kind].length), 0) : 0;
  }

  /* The project's files, folder by folder (folders first, then files in the project's order). Each has a
   * ⋯ for its name, language and start, and folders one for their name. */
  const FOLDER_ICON = 'M2 4.5h4.5L8 6h6v7H2z';
  function projectFolders() {
    const set = new Set(project.folders || []);
    for (const s of project.sections) { const parts = s.path.split('/'); for (let i = 1; i < parts.length; i++) set.add(parts.slice(0, i).join('/')); }
    return set;
  }
  function renderTree() {
    $('treeRoot').innerHTML = `${FOLDER_SVG}${escHtml(project.name)}/`;
    const folders = projectFolders(), many = project.sections.length > 1, out = [];
    const shown = project.sections.filter(s => secInGroup(s, groupFilter) || s.id === project.active);
    const linkedFile = (s) => linkedLines(s.id).size > 0;
    const fileRow = (s, depth) => {
      const meta = metaOf(s);
      const types = PARTS ? [...secTypes(s)].filter(t => t === 'display' || t === 'mechanics').map(t => `<span class="pdot t-${t}" title="${escHtml(typeName(t))}"></span>`).join('') : '';
      const errs = issues(s, 'errs', true), warns = issues(s, 'warns', true);
      const badge = errs ? `<span class="ti-badge" title="${errs} problem${errs > 1 ? 's' : ''}">${errs}</span>` : warns ? `<span class="ti-badge warn" title="${warns} warning${warns > 1 ? 's' : ''}">${warns}</span>` : '';
      const start = many && s.id === project.start ? ' <span class="ti-start" title="Run starts here">start</span>' : '';
      return `<div class="tree-row" style="--depth:${depth}"><button type="button" class="tree-item${s.id === project.active ? ' active' : ''}${linkedFile(s) ? ' linked' : ''}" data-id="${escHtml(s.id)}" title="${escHtml(meta.purpose)}">${iconSvg(meta.icon)}<span class="ti-title">${escHtml(meta.title)}${start}</span>${types ? `<span class="ti-types">${types}</span>` : ''}${badge}<span class="ti-file">${escHtml(fileName(s))}${isSentences(s) ? '' : ' · ' + escHtml(langName(s.lang))}</span></button><button type="button" class="ti-more" data-file-menu="${escHtml(s.id)}" title="Name, language, start, delete" aria-label="${escHtml(fileName(s))}: name, language, start, delete">⋯</button></div>`;
    };
    const walk = (dir, depth) => {
      const prefix = dir ? dir + '/' : '';
      const subs = [...folders].filter(f => f.startsWith(prefix) && f !== dir && !f.slice(prefix.length).includes('/')).sort();
      for (const f of subs) {
        const inside = shown.filter(s => s.path.startsWith(f + '/'));
        if (groupFilter && !inside.length) continue;
        out.push(`<div class="tree-row folder${inside.some(linkedFile) ? ' linked' : ''}" style="--depth:${depth}"><span class="tree-folder">${iconSvg(FOLDER_ICON)}<span>${escHtml(f.slice(prefix.length))}/</span></span><button type="button" class="ti-more" data-folder-menu="${escHtml(f)}" title="Rename or delete this folder" aria-label="${escHtml(f)}/: rename or delete">⋯</button></div>`);
        walk(f, depth + 1);
      }
      for (const s of shown) if (s.path.startsWith(prefix) && !s.path.slice(prefix.length).includes('/')) out.push(fileRow(s, depth));
    };
    walk('', 0);
    $('tree').innerHTML = out.join('');
  }

  /* ------------------------------------------------------------------ */
  /* Parts: every file's code in parts (lang/parts.js), each one         */
  /* Interface & Display, Backend & Mechanics, Setup & Settings or Data  */
  /* & Notes. The two buttons at the top show one side of the project;   */
  /* Parts lists them all, by type or by language; Project Link marks    */
  /* the ones in use.                                                    */
  /* ------------------------------------------------------------------ */

  const PARTS = window.IntuiParts;
  const partsCache = new Map();   // sec.id -> { text, lang, parts }
  let groupFilter = null;         // 'display' | 'mechanics' | null: the side of the project shown
  const textOf = (sec) => (sec.id === project.active && mode === 'write' ? ta.value : sec.text);
  function partsOf(sec) {
    if (!PARTS || !sec) return [];
    const text = textOf(sec), got = partsCache.get(sec.id);
    if (got && got.text === text && got.lang === sec.lang && got.path === sec.path) return got.parts;
    let parts = [];
    try { parts = PARTS.split(sec.lang, text, sec.path); } catch (e) { console.error(e); }
    partsCache.set(sec.id, { text, lang: sec.lang, path: sec.path, parts });
    return parts;
  }
  const partAt = (sec, li) => partsOf(sec).find(p => li >= p.from && li <= p.to) || null;
  const typeName = (t) => (PARTS ? PARTS.typeOf(t).name : t);
  const typeChip = (t) => (PARTS ? `<span class="tchip t-${t}" title="${escHtml(PARTS.typeOf(t).about)}">${escHtml(PARTS.typeOf(t).short)}</span>` : '');
  const inGroup = (part, g) => !g || PARTS.involves(part).has(g);
  const secInGroup = (sec, g) => !g || partsOf(sec).some(p => inGroup(p, g));
  const secTypes = (sec) => { const set = new Set(); for (const p of partsOf(sec)) for (const t of PARTS.involves(p)) set.add(t); return set; };

  /* How each line looks while one side is shown: '' as usual, 'ctx' a line of a shown part that's about
     something else (the loop around the lines that light an LED), 'off' dimmed. */
  function lineLooks(sec, count) {
    const out = new Array(count).fill('');
    if (!groupFilter || !PARTS) return out;
    out.fill('off');
    for (const p of partsOf(sec)) {
      if (!inGroup(p, groupFilter)) continue;
      for (let i = p.from; i <= p.to && i < count; i++) { const t = p.lines[i - p.from]; out[i] = !t || t === groupFilter ? '' : 'ctx'; }
    }
    return out;
  }
  /* Runs of lines with the same look, as bands for a pane whose text is one block (Split Mode's sentences). */
  function bandsHtml(looks, linked, count) {
    let html = '', i = 0;
    while (i < count) {
      const cls = (looks[i] ? looks[i] : '') + (linked.has(i) ? ' lk' : '');
      let j = i + 1;
      while (j < count && ((looks[j] ? looks[j] : '') + (linked.has(j) ? ' lk' : '')) === cls) j++;
      if (cls.trim()) html += `<div class="mk ${cls.trim()}" style="top:${PAD_T + i * LH}px;height:${(j - i) * LH}px"></div>`;
      i = j;
    }
    return html;
  }
  function renderSayMarks() {
    const sec = activeSec(), n = ta.value.split('\n').length;
    $('sayMarks').innerHTML = bandsHtml(lineLooks(sec, n), linkedLines(sec.id), n);
    $('sayMarks').style.transform = `translateY(${-ta.scrollTop}px)`;
  }

  /* The buttons at the top show one kind of part only: the side panel lists only those (it switches to
     CodeParts, and back when the kind is put away if it switched itself), and the main pane shows only them,
     file by file (the parts view). "Edit whole files" (or a part's Open) goes back to the editor, the
     parts still marked there. */
  let sideAuto = false;    // the side panel switched to CodeParts by itself
  let pvWhole = false;     // a kind is picked, but the editor shows the whole file
  function setGroup(g) {
    groupFilter = groupFilter === g ? null : g;
    for (const b of document.querySelectorAll('.grp-btn')) b.setAttribute('aria-pressed', String(b.dataset.group === groupFilter));
    $('app').dataset.group = groupFilter || '';
    pvWhole = false;
    pvShown = PV_STEP;
    if (groupFilter && sideView() === 'files') { setSideView('parts', false); sideAuto = true; }
    else if (!groupFilter && sideAuto) { setSideView('files', false); sideAuto = false; }
    renderGroupViews();
    $('pvList').scrollTop = 0;
  }
  /* Interface and Mechanics are always at the top. Setup, Data and Tests show only in a project that has parts
     of that kind (or while one is picked), so a project without tests has no Tests button. */
  function renderGroupButtons() {
    if (!PARTS) return;
    const has = new Set();
    for (const s of project.sections) for (const p of partsOf(s)) for (const t of PARTS.involves(p)) has.add(t);
    for (const b of document.querySelectorAll('.grp-btn')) {
      const g = b.dataset.group;
      b.hidden = !(g === 'display' || g === 'mechanics' || g === groupFilter || has.has(g));
    }
  }
  function renderGroupViews() {
    renderGroupButtons();
    applyIsolate();
    renderTree(); renderParts(); renderPartsView();
    if (mode === 'unity') renderUnity(); else { renderOverlay(); renderPython(); }
    if (!$('libModal').hidden) renderLibList();
  }
  for (const b of document.querySelectorAll('.grp-btn')) b.addEventListener('click', () => setGroup(b.dataset.group));

  /* The side panel: the project's files (File View), or its code part by part (CodeParts). */
  let sideNow = null;   // the view this time, when it switched itself (the one picked is kept in layout)
  const sideView = () => sideNow || (layout.sideView === 'parts' ? 'parts' : 'files');
  function setSideView(v, keep = true) {
    sideNow = v;
    if (keep) { layout.sideView = v; store.set(LAYOUT_KEY, layout); }
    sideAuto = false;
    applySideView();
    if (v === 'parts') renderParts();
  }
  function applySideView() {
    const v = PARTS ? sideView() : 'files';
    $('writeSide').dataset.view = v;
    $('filesView').hidden = v !== 'files';
    $('partsWrap').hidden = v !== 'parts';
    $('sideTitle').textContent = v === 'parts' ? 'CodeParts' : 'Project';
    const b = $('btnSideView');
    b.hidden = !PARTS;
    b.textContent = v === 'parts' ? 'File View' : 'CodeParts';
    b.title = v === 'parts' ? 'Back to the project\'s files and folders' : 'The project\'s code, part by part: each function, page section, style rule, block of settings';
  }
  $('btnSideView').addEventListener('click', () => setSideView(sideView() === 'parts' ? 'files' : 'parts'));

  /* Is the main pane showing only the picked kind of part? */
  const isolated = () => !!(PARTS && groupFilter && !pvWhole);
  function applyIsolate() {
    const on = isolated();
    $('partsView').hidden = !on;
    $('work').classList.toggle('isolated', on);
    $('writeView').hidden = on || mode !== 'write';
    $('unityView').hidden = on || mode !== 'unity';
  }

  /* What each language does in a project, for Parts by language. */
  const LANG_ROLE = {
    html: 'the page: what\'s on it', css: 'how it looks', js: 'what it does when it\'s used', ts: 'what it does, with types', tsx: 'screens and components (React)',
    vue: 'screens and components (Vue)', python: 'the program', cpp: 'the program', arduino: 'the board\'s sketch', c: 'the program', json: 'data and settings',
    yaml: 'settings', toml: 'settings', csv: 'a table of data', markdown: 'notes', text: 'notes', sql: 'the database', php: 'the server\'s pages', ruby: 'the program',
  };
  const partsClosed = new Set();   // groups folded away in CodeParts
  const partsMore = new Map();     // group -> how many of its parts are listed (long groups grow on request)
  let partsQuery = '';
  /* The parts to show: only the picked kind (each part by its own type), and only those matching the search
     (its name, its file, or the words in its lines). */
  function shownParts() {
    const q = partsQuery.trim().toLowerCase(), out = [];
    for (const s of project.sections) {
      const file = s.path.toLowerCase();
      for (const p of partsOf(s)) {
        if (groupFilter && p.type !== groupFilter) continue;
        if (q && !p.title.toLowerCase().includes(q) && !file.includes(q) && !textOf(s).split('\n').slice(p.from, p.to + 1).join('\n').toLowerCase().includes(q)) continue;
        out.push({ s, p });
      }
    }
    return out;
  }
  function renderParts() {
    if (!PARTS) { $('partsWrap').hidden = true; return; }
    applySideView();
    if (sideView() !== 'parts') return;
    const box = $('parts');
    const by = ['type', 'file', 'lang'].includes(layout.partsBy) ? layout.partsBy : 'type';
    const grouping = by === 'type' && groupFilter ? 'file' : by;   // one kind picked: its parts file by file
    $('partsByType').setAttribute('aria-selected', String(by === 'type'));
    $('partsByFile').setAttribute('aria-selected', String(by === 'file'));
    $('partsByLang').setAttribute('aria-selected', String(by === 'lang'));
    const all = shownParts();
    $('partsCount').textContent = all.length || '';
    $('partsShowing').innerHTML = groupFilter
      ? `${typeChip(groupFilter)}<span>only</span>${pvWhole ? '<button type="button" class="link-like" id="partsOnly" title="Show only these in the main pane">show only these</button>' : ''}`
      : (partsQuery ? 'Found' : 'All parts');
    const here = activeSec(), li = mode === 'unity' ? uLineOf(uTa.selectionStart) : caretLine();
    const multi = project.sections.length > 1;
    const row = ({ s, p }, inFile) => {
      const linked = [...linkedLines(s.id)].some(n => n >= p.from && n <= p.to);
      const at = s.id === here.id && li >= p.from && li <= p.to;
      // listed under its file: just the line; otherwise its file and line go under its name, so the name has the room
      const two = !inFile && multi;
      const where = two ? `${escHtml(fileName(s).split('/').pop())}:${p.from + 1}` : `${p.from + 1}`;
      return `<li><button type="button" class="part-row${two ? ' two' : ''}${linked ? ' linked' : ''}${at ? ' here' : ''}" data-part-sec="${escHtml(s.id)}" data-part-line="${p.from}" title="${escHtml(p.title)} · ${escHtml(fileName(s))}, lines ${p.from + 1}–${p.to + 1} · ${escHtml(typeName(p.type))}">`
        + `<span class="pdot t-${p.type}" aria-hidden="true"></span><span class="pr-title">${escHtml(p.title)}</span><span class="pr-where">${where}</span></button></li>`;
    };
    const group = (key, head, rows, inFile) => {
      const n = partsMore.get(key) || 80, shown = rows.slice(0, n);
      return `<details class="pg" data-pg="${escHtml(key)}"${partsClosed.has(key) ? '' : ' open'}><summary>${head}<span class="count">${rows.length}</span></summary><ul class="part-list">${shown.map(x => row(x, inFile)).join('')}${rows.length > shown.length ? `<li><button type="button" class="pg-more" data-pg-more="${escHtml(key)}">Show ${Math.min(200, rows.length - shown.length)} more of ${rows.length - shown.length}</button></li>` : ''}</ul></details>`;
    };
    let html = '';
    if (grouping === 'type') {
      for (const t of PARTS.TYPES) {
        const rows = all.filter(x => x.p.type === t.id);
        if (rows.length) html += group('t:' + t.id, `${typeChip(t.id)}<span class="pg-name">${escHtml(t.name)}</span>`, rows);
      }
    } else if (grouping === 'file') {
      const files = new Map();
      for (const x of all) { if (!files.has(x.s.id)) files.set(x.s.id, []); files.get(x.s.id).push(x); }
      for (const [id, rows] of files) {
        const s = rows[0].s, dir = fileName(s).split('/').slice(0, -1).join('/');
        html += group('f:' + id, `<span class="pg-name">${escHtml(fileName(s).split('/').pop())}</span>${dir ? `<span class="pg-role">${escHtml(dir)}/</span>` : ''}`, rows, true);
      }
    } else {
      const langs = new Map();
      for (const x of all) { if (!langs.has(x.s.lang)) langs.set(x.s.lang, []); langs.get(x.s.lang).push(x); }
      for (const [l, rows] of [...langs].sort((a, b) => b[1].length - a[1].length)) {
        const role = LANG_ROLE[l] || ((LANGS.byId(l) || {}).write === 'text' ? 'notes and data' : 'code');
        html += group('l:' + l, `<span class="pg-name">${escHtml(langName(l))}</span><span class="pg-role">${escHtml(role)}</span>`, rows);
      }
    }
    box.innerHTML = html || `<p class="side-note">${partsQuery ? 'No part matches that.' : groupFilter ? `Nothing in this project is ${escHtml(typeName(groupFilter))} yet.` : 'No code yet.'}</p>`;
  }
  $('parts').addEventListener('toggle', (e) => {
    const d = e.target.closest && e.target.closest('details[data-pg]');
    if (d) { if (d.open) partsClosed.delete(d.dataset.pg); else partsClosed.add(d.dataset.pg); }
  }, true);
  $('parts').addEventListener('click', (e) => {
    const more = e.target.closest('[data-pg-more]');
    if (more) { const k = more.dataset.pgMore; partsMore.set(k, (partsMore.get(k) || 80) + 200); renderParts(); return; }
    const b = e.target.closest('[data-part-sec]');
    if (!b) return;
    if (isolated()) pvReveal(b.dataset.partSec, +b.dataset.partLine);
    else openSection(b.dataset.partSec, +b.dataset.partLine);
  });
  $('partsShowing').addEventListener('click', (e) => { if (e.target.id === 'partsOnly') { pvWhole = false; renderGroupViews(); } });
  for (const [id, by] of [['partsByType', 'type'], ['partsByFile', 'file'], ['partsByLang', 'lang']]) {
    $(id).addEventListener('click', () => { layout.partsBy = by; store.set(LAYOUT_KEY, layout); renderParts(); });
  }
  let partsFindTimer = 0;
  $('partsFind').addEventListener('input', () => {
    clearTimeout(partsFindTimer);
    partsFindTimer = setTimeout(() => { partsQuery = $('partsFind').value; partsMore.clear(); pvShown = PV_STEP; renderParts(); renderPartsView(); }, 150);
  });

  /* The parts view: only the picked kind of part, file by file, each with its own lines. A big project's
     parts come a page at a time. Open puts the editor on the part (the whole file, the part marked). */
  const PV_STEP = 60;
  let pvShown = PV_STEP;
  function renderPartsView() {
    if (!isolated()) return;
    const all = shownParts(), t = PARTS.typeOf(groupFilter);
    const files = new Set(all.map(x => x.s.id)).size;
    $('pvTitle').innerHTML = `${typeChip(groupFilter)}<span>${escHtml(t.name)}</span>`;
    $('pvSub').textContent = all.length ? `${all.length} part${all.length === 1 ? '' : 's'} in ${files} file${files === 1 ? '' : 's'}${partsQuery ? ', matching the search' : ''}` : '';
    if (!all.length) { $('pvList').innerHTML = `<p class="pv-none">${partsQuery ? 'No part of this kind matches the search.' : `Nothing in this project is ${escHtml(t.name)} yet.`}</p>`; return; }
    let html = '', lastSec = null;
    for (const { s, p } of all.slice(0, pvShown)) {
      if (s !== lastSec) { if (lastSec) html += '</section>'; html += `<section class="pv-file"><h3 class="pv-fname">${iconSvg(metaOf(s).icon)}<span>${escHtml(fileName(s))}</span><span class="pv-flang">${escHtml(langName(s.lang))}</span></h3>`; lastSec = s; }
      const lines = textOf(s).split('\n').slice(p.from, p.to + 1);
      const shown = lines.slice(0, 80);
      const hl = (l) => (isSentences(s) ? hlLine(l) : hlFileLine(s, l)) || '​';
      html += `<article class="pv-part" data-pv-sec="${escHtml(s.id)}" data-pv-line="${p.from}">`
        + `<header><span class="pdot t-${p.type}" aria-hidden="true"></span><b>${escHtml(p.title)}</b><span class="pv-lines">lines ${p.from + 1}–${p.to + 1}</span><button type="button" class="btn tiny" data-pv-open title="Edit it in the whole file">Open</button></header>`
        + `<div class="pv-code">${shown.map((l, i) => `<div class="pv-ln"><span class="pv-n">${p.from + i + 1}</span><span class="pv-t">${hl(l)}</span></div>`).join('')}${lines.length > shown.length ? `<div class="pv-ln pv-cut"><span class="pv-n"></span><span class="pv-t">… ${lines.length - shown.length} more lines: Open to see them all</span></div>` : ''}</div></article>`;
    }
    if (lastSec) html += '</section>';
    if (all.length > pvShown) html += `<button type="button" class="btn small pv-more" id="pvMore">Show ${Math.min(PV_STEP, all.length - pvShown)} more parts of ${all.length - pvShown}</button>`;
    $('pvList').innerHTML = html;
  }
  /* A part picked in the side panel: shown (and lit) in the parts view, listing more of them if it's further down. */
  function pvReveal(secId, line) {
    const all = shownParts(), at = all.findIndex(x => x.s.id === secId && x.p.from === line);
    if (at >= pvShown) { pvShown = at + 1 + PV_STEP; renderPartsView(); }
    const el = [...$('pvList').querySelectorAll('.pv-part')].find(a => a.dataset.pvSec === secId && +a.dataset.pvLine === line);
    if (!el) return;
    el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    el.classList.remove('lit'); void el.offsetWidth; el.classList.add('lit');
  }
  $('pvList').addEventListener('click', (e) => {
    if (e.target.id === 'pvMore') { pvShown += PV_STEP; renderPartsView(); return; }
    const art = e.target.closest('.pv-part');
    if (art && e.target.closest('[data-pv-open]')) { pvWhole = true; renderGroupViews(); openSection(art.dataset.pvSec, +art.dataset.pvLine); }
  });
  $('pvWhole').addEventListener('click', () => { pvWhole = true; renderGroupViews(); });

  /* ---------- Adding, renaming and removing files and folders ---------- */
  const fileDlg = { kind: 'file', id: null, folder: null, isNew: true, deleting: false, lang: 'python' };
  function langOptions(selected) {
    const fam = LANGS.FAMILIES, groups = {};
    for (const l of LANGS.LANGUAGES) (groups[l.write === 'sentences' ? 'sentences' : l.family] = groups[l.write === 'sentences' ? 'sentences' : l.family] || []).push(l);
    const label = (g) => (g === 'sentences' ? 'Written in sentences' : fam[g] + ' (written as code)');
    return Object.keys(groups).sort((a, b) => (b === 'sentences') - (a === 'sentences') || (a === 'docs' || a === 'data') - (b === 'docs' || b === 'data')).map(g => `<optgroup label="${escHtml(g === 'docs' || g === 'data' ? fam[g] : label(g))}">${groups[g].map(l => `<option value="${l.id}"${l.id === selected ? ' selected' : ''}>${escHtml(l.name)}</option>`).join('')}</optgroup>`).join('');
  }
  function fileHow(lang) {
    const l = LANGS.byId(lang) || { name: lang, write: 'text' };
    if (l.write === 'sentences') return `You write sentences; IntuaCode writes the ${l.name} and shows it on the right.` + (lang === 'arduino' ? ' A project has one sketch that Run puts on the board; more .ino files are more tabs of it.' : '');
    if (l.write === 'code') return `You write ${l.name} itself: IntuaCode has no sentences for it yet. It reads the code to you in plain words, in the help and in Split Mode's right-hand pane.`;
    return { markdown: 'Notes: headings (#), lists (-), **bold**, `code` and tables, shown as a page on the right.', csv: 'A table: one row per line, cells separated by commas. Python files in the project can open it.', json: 'Data (JSON): checked as you type, and its shape is shown on the right. Python files can open it.' }[lang] || `${l.name}, kept exactly as written.`;
  }
  function openFileDialog(opts) {
    activeSec().text = ta.value;
    Object.assign(fileDlg, { kind: 'file', id: null, folder: null, isNew: true, deleting: false }, opts);
    const sec = fileDlg.id && project.sections.find(s => s.id === fileDlg.id);
    const isFolder = fileDlg.kind === 'folder';
    // a new file goes in the folder of the file you're in
    const here = (activeSec().path.includes('/') ? activeSec().path.replace(/\/[^/]*$/, '/') : '');
    fileDlg.lang = sec ? sec.lang : opts.lang || 'markdown';
    $('fileTitle').textContent = isFolder ? (fileDlg.isNew ? 'New folder' : `Folder: ${fileDlg.folder}/`) : (sec ? `File: ${fileName(sec)}` : 'New file');
    $('fileLead').textContent = isFolder ? (fileDlg.isNew ? 'A folder to keep files together. Name it, then add files to it with Menu → New file (as "folder/name").' : 'Rename it (its files move with it), or delete it with everything in it.')
      : sec ? 'Rename or move it (folders are separated with /), change its language, or make it the file Run starts.' : 'Name it with its folder if it goes in one (notes/ideas.md). Its language follows its ending, or choose one.';
    $('filePath').value = isFolder ? (fileDlg.folder || '') : sec ? sec.path : here + 'notes.md';
    $('fileLangRow').hidden = isFolder;
    $('fileStartRow').hidden = isFolder;
    $('fileLang').innerHTML = langOptions(fileDlg.lang);
    $('fileStart').checked = !!sec && sec.id === project.start;
    $('fileGo').textContent = fileDlg.isNew ? 'Create' : 'Save';
    $('fileDelWrap').hidden = fileDlg.isNew;
    $('fileDelWrap').innerHTML = '<button type="button" class="btn ghost" id="fileDelete">Delete…</button>';
    $('fileProblem').textContent = '';
    showFileHow();
    $('fileModal').hidden = false;
    $('filePath').focus();
    const v = $('filePath').value, dot = v.lastIndexOf('.'), slash = v.lastIndexOf('/');
    $('filePath').setSelectionRange(slash + 1, isFolder || dot <= slash ? v.length : dot);   // the name, without its folder or ending
  }
  function showFileHow() {
    const sec = fileDlg.id && project.sections.find(s => s.id === fileDlg.id);
    if (fileDlg.kind === 'folder') { $('fileHow').textContent = ''; return; }
    let how = fileHow($('fileLang').value);
    if (sec && $('fileLang').value !== sec.lang) how += ' Its text stays as it is: ' + (isSentences(sec) && ENGINE[$('fileLang').value] ? 'sentences that fit the new language carry over, and Problems shows any that don\'t.' : 'change it to suit the new language.');
    if (sec && desk.on && desk.folder) how += ' In the project\'s folder, a renamed file is written under its new name, and the old one stays until you delete it there.';
    $('fileHow').textContent = how;
  }
  $('fileLang').addEventListener('change', () => {
    // the ending follows the language (a .md that becomes Python is .py)
    const v = $('filePath').value, ext = LANGS.extOf($('fileLang').value), m = v.match(/^(.*?)(\.[A-Za-z0-9]+)?$/);
    if (m && (!m[2] || LANGS.fromPath(v) !== 'text' || /\.txt$/i.test(v))) $('filePath').value = m[1] + '.' + ext;
    showFileHow();
  });
  $('filePath').addEventListener('input', () => {
    // …and the language follows the ending
    const v = $('filePath').value;
    if (fileDlg.kind === 'file' && /\.[A-Za-z0-9]+$/.test(v)) { const l = LANGS.fromPath(v); if ((l !== 'text' || /\.txt$/i.test(v)) && l !== $('fileLang').value) { $('fileLang').value = l; showFileHow(); } }
    $('fileProblem').textContent = '';
  });
  const newId = () => 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // What a new file starts with.
  const START_TEXT = { markdown: (p) => `# ${p.split('/').pop().replace(/\.[^.]*$/, '').replace(/[-_]+/g, ' ')}\n\n`, html: (p) => `page title is "${p.split('/').pop().replace(/\.[^.]*$/, '').replace(/["\\{}]/g, '')}"`, arduino: () => NEW_START.sketch() };
  /* Swap in a changed copy of the project, if it holds together (no two files in one place). '' or why not. */
  function changeProject(next, openId, message) {
    const before = new Map(project.sections.map(s => [s.id, s.path + '|' + s.lang]));
    const n = normalized(next);
    if (!n) return 'That would put two files in the same place, or give two Python files the same module name. Choose another name.';
    // a file renamed, moved or given another language makes other code on purpose: learn it afresh
    for (const s of n.sections) { const was = before.get(s.id); if (!was || was !== s.path + '|' + s.lang) codeBase.delete(s.id); }
    project = n;
    if (!project.sections.some(s => s.id === project.active)) project.active = project.start;
    fileReads.clear();
    if (openId) project.active = openId;
    ta.value = activeSec().text;
    runtimeMark = null;
    renderSectionHeader();
    refreshAll();
    updateChip();
    $('work').classList.toggle('web', webOn());
    const shows = webOn() || guiOn();
    $('tabPreview').hidden = !shows;
    if (!shows) showBottom('terminal');
    save(); autosave();
    if (mode === 'unity') unityShow(); else splitPlain();
    if (message) tLine(message, 't-sys');
    return '';
  }
  function applyFileDialog() {
    const copy = JSON.parse(JSON.stringify(project));
    const path = $('filePath').value.trim().replace(/\\/g, '/').replace(/\/+$/, '');
    const say = (msg) => { $('fileProblem').textContent = msg; };
    if (fileDlg.kind === 'folder') {
      const why = pathProblem(path);
      if (why) return say(why);
      const taken = (p) => copy.sections.some(s => s.path.toLowerCase() === p.toLowerCase());
      if (taken(path)) return say(`There's already a file called ${path}.`);
      if (fileDlg.isNew) {
        if (projectFolders().has(path)) return say(`There's already a folder called ${path}/.`);
        copy.folders = [...(copy.folders || []), path];
        const err = changeProject(copy, null, `Added the folder ${path}/. Add files to it with Menu → New file.`);
        return err ? say(err) : closeFileDialog();
      }
      const old = fileDlg.folder;
      for (const s of copy.sections) if (s.path.startsWith(old + '/')) { s.path = path + s.path.slice(old.length); const why2 = pathProblem(s.path, s.lang); if (why2) return say(`${s.path}: ${why2}`); }
      copy.folders = (copy.folders || []).map(f => (f === old || f.startsWith(old + '/') ? path + f.slice(old.length) : f));
      const err = changeProject(copy, null, `Renamed the folder ${old}/ to ${path}/.`);
      return err ? say(err) : closeFileDialog();
    }
    const lang = $('fileLang').value;
    const why = pathProblem(path, lang);
    if (why) return say(why);
    if (fileDlg.isNew) {
      const s = { id: newId(), path, lang, text: START_TEXT[lang] ? START_TEXT[lang](path) : '' };
      copy.sections.push(s);
      if ($('fileStart').checked) copy.start = s.id;
      const err = changeProject(copy, null, `Added ${path} (${langName(lang)}).`);
      if (err) return say(err);
      closeFileDialog();
      openSection(s.id);
      return;
    }
    const s = copy.sections.find(x => x.id === fileDlg.id);
    const was = s.path;
    s.path = path; s.lang = lang;
    if ($('fileStart').checked) copy.start = s.id;
    else if (copy.start === s.id) copy.start = null;   // another file becomes the start
    const err = changeProject(copy, null, was !== path ? `Renamed ${was} to ${path}.` : '');
    if (err) return say(err);
    closeFileDialog();
  }
  function deleteFromDialog() {
    const copy = JSON.parse(JSON.stringify(project));
    const isFolder = fileDlg.kind === 'folder';
    const gone = isFolder ? copy.sections.filter(s => s.path.startsWith(fileDlg.folder + '/')) : copy.sections.filter(s => s.id === fileDlg.id);
    if (gone.length === copy.sections.length) { $('fileProblem').textContent = 'A project needs at least one file, so this can\'t be deleted. Add another file first.'; return; }
    if (!fileDlg.deleting) {
      fileDlg.deleting = true;
      $('fileDelWrap').innerHTML = `<span class="file-del-ask">${isFolder ? `Delete ${escHtml(fileDlg.folder)}/ and the ${gone.length} file${gone.length === 1 ? '' : 's'} in it?` : `Delete ${escHtml(gone[0].path)}?`} It can't be undone.</span><button type="button" class="btn danger small" id="fileDeleteYes">Delete</button><button type="button" class="btn small" id="fileDeleteNo">Keep</button>`;
      return;
    }
    copy.sections = copy.sections.filter(s => !gone.includes(s));
    if (isFolder) copy.folders = (copy.folders || []).filter(f => f !== fileDlg.folder && !f.startsWith(fileDlg.folder + '/'));
    const err = changeProject(copy, null, `Deleted ${isFolder ? fileDlg.folder + '/' : gone[0].path}.` + (desk.on && desk.folder ? ' (In the project\'s folder, the file stays until you delete it there.)' : ''));
    if (err) { $('fileProblem').textContent = err; return; }
    closeFileDialog();
  }
  function closeFileDialog() { $('fileModal').hidden = true; }
  $('btnAddFile').addEventListener('click', () => openFileDialog({}));
  $('btnAddFolder').addEventListener('click', () => openFileDialog({ kind: 'folder' }));
  $('fileClose').addEventListener('click', closeFileDialog);
  $('fileGo').addEventListener('click', applyFileDialog);
  $('fileModal').addEventListener('click', (e) => {
    if (e.target.id === 'fileModal') return closeFileDialog();
    if (e.target.id === 'fileDelete' || e.target.id === 'fileDeleteYes') return deleteFromDialog();
    if (e.target.id === 'fileDeleteNo') { fileDlg.deleting = false; $('fileDelWrap').innerHTML = '<button type="button" class="btn ghost" id="fileDelete">Delete…</button>'; }
  });
  $('filePath').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); applyFileDialog(); } });
  $('fileLang').addEventListener('input', showFileHow);

  /* In Problems: Add the picture… under a warning about a picture on this computer (in Unity, for the file it shows). */
  function probPictureHtml(p) {
    const inU = mode === 'unity' && !!UNITY && p.s.id === unity.id;
    if (mode === 'unity' && !inU) return '';
    const b = addPictureButton(p.msg, p.s.id, p.i, inU ? 'unity' : 'say');
    return b ? `<div class="prob-fix">${b.trim()}</div>` : '';
  }
  function renderProblems() {
    const items = intentItems();   // promises not kept come first: they're about what you meant
    let errCount = items.filter(p => p.kind === 'err').length;
    for (const s of project.sections) {
      const r = secResult(s.id);
      if (!r) continue;
      r.info.forEach((inf, i) => {
        if (s.id === project.active && i === typingLine) return;
        inf.errs.forEach(e => { errCount++; items.push({ s, i, msg: e, kind: 'err' }); });
        inf.warns.forEach(w => items.push({ s, i, msg: w, kind: 'warn' }));
      });
    }
    const pc = $('probCount');
    pc.textContent = items.length ? String(items.length) : '';
    pc.className = 'count' + (errCount ? ' bad' : '');
    $('probWrap').hidden = !items.length;   // the Problems list shows only when there's something in it
    const offered = new Set();   // a line's fix shows once, under its first problem
    $('problems').innerHTML = items.length
      ? items.slice(0, 60).map(p => {
        if (p.intent) return intentProblemHtml(p);
        // in Unity: the file it shows, a line in a green part (its fixes checked as Unity writes the part)
        const inU = p.kind === 'err' && mode === 'unity' && !!UNITY && p.s.id === unity.id && uRegionAt(p.i) >= 0;
        const text = p.kind !== 'err' ? null : inU ? uLines()[p.i] || '' : mode !== 'unity' ? lineOfSec(p.s, p.i) : null;
        const fixes = text == null ? null : inU ? uFixCache.get(uFixKey(p.i)) || null : fixKnown(p.s, p.i, text);
        const key = p.s.id + ':' + p.i, fix = fixes && fixes.length && !offered.has(key) ? fixes[0] : null;
        if (fix) offered.add(key);
        return `<li class="${p.kind}"><button type="button" data-sec="${escHtml(p.s.id)}" data-line="${p.i}"><span class="dot"></span><span><span class="where">${metaOf(p.s).title} · line ${p.i + 1}</span>${withCode(blankSaid(tidyMsg(p.msg, fixes), p.s, p.i, text))}</span></button>`
          + (fix ? `<div class="prob-fix"><button type="button" class="btn small" data-fix-sec="${escHtml(p.s.id)}" data-fix-line="${p.i}" data-fix-where="${inU ? 'unity' : 'say'}" data-fix-text="${escHtml(fix.text)}" title="Checked: the line translates with no errors. ${escHtml(fix.why)}">Fix</button><span class="fx-line">${fixMarked(text, fix.text)}</span></div>` : '')
          + (p.kind === 'warn' ? probPictureHtml(p) : '')
          + '</li>';
      }).join('')
      : '<li class="none">No problems. Press Run to try it.</li>';
    return errCount;
  }

  function renderSectionHeader() {
    const sec = activeSec(), meta = metaOf(sec);
    $('secTitle').textContent = meta.title;
    $('secPurpose').textContent = meta.purpose;
    // what the left side holds: sentences, code, or notes and data (which have no values to drop down)
    const tag = document.querySelector('.pane-say .file-tag');
    if (tag) tag.textContent = isSentences(sec) ? 'sentences' : writeOf(sec) === 'code' ? 'code' : sec.lang === 'markdown' || sec.lang === 'text' ? 'notes' : 'data';
    $('btnDropDown').hidden = !isSentences(sec);
  }

  let compileTimer = null;
  function scheduleCompile() { clearTimeout(compileTimer); compileTimer = setTimeout(refreshAll, 140); }
  function refreshAll() {
    clearTimeout(compileTimer);
    compile();
    renderOverlay(); renderPython(); renderExplain(); renderTree(); renderParts(); renderPartsView(); renderPlan(); renderIntent(); renderProblems();
    renderGroupButtons();
    tutorSoon();
    fixSoon();
    schedulePreview();
  }

  function openSection(id, line) {
    activeSec().text = ta.value;
    if (id !== project.active) logNow('you');   // typing in one file is one entry: another file opened ends it
    hideTip();
    setPane('say');
    typingLine = -1;
    project.active = id;
    ta.value = activeSec().text;
    renderSectionHeader();
    closeAc();
    bandLink.hidden = true;
    refreshAll();
    if (mode === 'unity') unityShow(line);   // Unity shows the same file, in one pane
    else if (line != null) goToLine(line); else { ta.setSelectionRange(0, 0); ta.scrollTop = 0; syncScroll(); }
    if (mode === 'write') splitPlain();   // Split Mode's left pane is always sentences
    if (!$('index').hidden) renderIndex();
    save();
  }

  function goToLine(line) {
    const lines = ta.value.split('\n');
    let pos = 0;
    for (let i = 0; i < line && i < lines.length; i++) pos += lines[i].length + 1;
    const end = pos + (lines[line] || '').length;
    ta.focus();
    ta.setSelectionRange(end, end);
    ta.scrollTop = Math.max(0, line * LH - ta.clientHeight / 3);
    afterCaretMove(true);
  }

  function ensureCaretVisible() {
    const top = caretLine() * LH;
    if (top < ta.scrollTop) ta.scrollTop = top;
    else if (top + LH + PAD_T * 2 > ta.scrollTop + ta.clientHeight) ta.scrollTop = top + LH + PAD_T * 2 - ta.clientHeight;
  }

  function afterCaretMove(scrollPy) {
    if (pane !== 'say') setPane('say');
    ensureCaretVisible();
    syncScroll();
    const cur = caretLine();
    if (typingLine >= 0 && cur !== typingLine) { typingLine = -1; renderOverlay(); renderTree(); renderProblems(); fixSoon(); schedulePreview(); }
    [...gutterInner.children].forEach((g, i) => g.classList.toggle('cur', i === cur));
    linkPython(scrollPy);
    renderExplain();
    tutorSoon(900);
  }

  /* ------------------------------------------------------------------ */
  /* Editing: blanks, indentation, phrase picker                         */
  /* ------------------------------------------------------------------ */

  function insertText(str, from, to) {
    ta.focus();
    if (from != null) ta.setSelectionRange(from, to);
    let ok = false;
    try { ok = document.execCommand('insertText', false, str); } catch (_) { ok = false; }
    if (!ok) ta.setRangeText(str, ta.selectionStart, ta.selectionEnd, 'end');
    onEdit();
  }

  function lineBounds(pos) {
    const v = ta.value;
    const start = v.lastIndexOf('\n', pos - 1) + 1;
    let end = v.indexOf('\n', pos); if (end < 0) end = v.length;
    return { start, end, text: v.slice(start, end) };
  }

  function selectNextSlot(fromLineStart) {
    const b = lineBounds(ta.selectionStart);
    const line = b.text;
    const rel = fromLineStart ? 0 : ta.selectionEnd - b.start;
    let i = line.indexOf('‹', rel);
    if (i < 0 && !fromLineStart) i = line.indexOf('‹');
    if (i < 0) return false;
    const j = line.indexOf('›', i);
    if (j < 0) return false;
    ta.setSelectionRange(b.start + i, b.start + j + 1);
    afterCaretMove();
    return true;
  }

  function indentLines(dir) {
    const v = ta.value;
    const s = ta.selectionStart, e = ta.selectionEnd;
    const start = v.lastIndexOf('\n', s - 1) + 1;
    let end = v.indexOf('\n', e > s && v[e - 1] === '\n' ? e - 1 : e); if (end < 0) end = v.length;
    const block = v.slice(start, end);
    const changed = block.split('\n').map(l => dir > 0 ? '    ' + l : l.replace(/^ {1,4}/, '')).join('\n');
    if (changed === block) return;
    insertText(changed, start, end);
    if (e > s) ta.setSelectionRange(start, start + changed.length);
  }

  /* Predictive Mode (the button over the sentences): while it's on, the sentence being typed is predicted the
   * way a terminal predicts a command. The best guess shows after the cursor in dim text (the ghost), and
   * the list under the line shows the others: sentences written before (in this project's files, and lines
   * entered with Enter, most recent first), then the sentence patterns, then names. Off: no predictions. */
  const PRED = window.IntuiPredict;
  const PREDICT_KEY = 'intuicode.predict.v1';
  let predictMem = store.get(PREDICT_KEY, {});
  if (!predictMem || typeof predictMem !== 'object' || Array.isArray(predictMem)) predictMem = {};
  const predictOn = () => !!(PRED && layout.predict);
  let ghostRest = '';   // what the ghost would add, '' when none shows

  /* Sentences to predict from, for the file's language: the ones entered before, then the project's own.
     Never the line just written (the one above): writing it again straight away is rarely what's wanted. */
  function predictLines() {
    const sec = activeSec(), cur = caretLine(), out = (predictMem[sec.lang] || []).slice();
    for (const s of project.sections) {
      if (s.lang !== sec.lang) continue;
      (s.id === sec.id ? ta.value : s.text).split('\n').forEach((l, i) => { if (s.id !== sec.id || i !== cur) out.push(l); });
    }
    const above = (ta.value.split('\n')[cur - 1] || '').trim().toLowerCase();
    return out.concat(librarySentences(sec.lang)).filter(l => !above || l.trim().toLowerCase() !== above);
  }
  /* The Library's sentences in a language, for predictions: what its parts say, line by line. */
  const libSentenceCache = new Map();
  function librarySentences(lang) {
    if (!window.IntuiLibrary) return [];
    if (!libSentenceCache.has(lang)) {
      const out = [];
      try { for (const p of window.IntuiLibrary.catalog().parts) for (const v of p.variants) if (v.lang === lang && (LANGS.byId(lang) || {}).write === 'sentences') out.push(...v.text.split('\n')); } catch (_) { /* the Library didn't load */ }
      libSentenceCache.set(lang, out);
    }
    return libSentenceCache.get(lang);
  }

  /* Sentences made from the page itself, for Predictive Mode in a website's files: Styling offers what
     Structure has (by name, by its text, its groups), Mechanics what can be clicked, typed in or changed,
     and Structure what Styling and Mechanics point at that it doesn't have yet. */
  function webSuggestions(sec) {
    const web = compiled && compiled.web;
    if (!web || !sec || !['structure', 'styling', 'mechanics'].includes(sec.file)) return [];
    const out = [], say = (id) => (/^[a-z][\w-]*$/i.test(id) ? id : `"${id}"`);
    const els = (web.elements || []).filter(e => e.id || (e.text && e.text.length <= 40 && !/["\n‹]/.test(e.text)));
    if (sec.file === 'styling') {
      for (const e of els) {
        const who = e.id ? say(e.id) : `"${e.text}"`;
        out.push(`set ${who} colour to ‹colour›`, `set ${who} background to ‹colour›`, `give ${who} a border`, `style ${who}: ‹styles›`);
      }
      for (const g of Object.keys({ ...web.groups, ...web.cssGroups })) out.push(`style group ${g}: ‹styles›`);
    } else if (sec.file === 'mechanics') {
      for (const e of els.filter(x => x.id)) {
        const n = say(e.id);
        if (e.tag === 'button') out.push(`when ${n} is clicked`);
        if (e.tag === 'form') out.push(`when ${n} is sent`);
        if (/^(?:input|textarea|select)$/.test(e.tag)) out.push(`when ${n} is changed`, `get the text of ${n} and store in ‹value›`);
        else out.push(`set the text of ${n} to ‹value›`);
        out.push(`hide ${n}`);
      }
    } else {
      for (const [id, from] of Object.entries(web.wanted || {})) out.push(from === 'click' ? `add a button called ${say(id)} saying "‹text›"` : `add a box called ${say(id)}`);
    }
    return out;
  }
  /* The page's own sentences that carry on what's typed, best first. */
  const webMatches = (sec, typed, n) => {
    const low = typed.trim().toLowerCase();
    return low.length < 2 ? [] : webSuggestions(sec).filter(s => s.toLowerCase().startsWith(low) && s.toLowerCase() !== low).slice(0, n);
  };

  /* A new named part in Structure gets a place in Styling ("style next:") and, when it does something, in
     Mechanics ("when next is clicked"), ready to fill in: once its line is finished. A place still empty goes
     again if the part is renamed or removed. Works while Structure is the open file. */
  let stubKey = null, stubSeen = new Set();
  const stubMade = new Map();   // name -> [[file, lines]] added, as they were added
  function webStubs() {
    const web = compiled && compiled.web, page = compiled && compiled.page;
    if (!web || !page || !page.structure || !page.styling) return;
    const ids = (web.elements || []).filter(e => e.id);
    if (stubKey !== page.structure.id) { stubKey = page.structure.id; stubSeen = new Set(ids.map(e => e.id)); stubMade.clear(); return; }   // what's there already isn't new
    if (activeSec().id !== page.structure.id) return;
    const info = (compiled.results[page.structure.id] || {}).info || [];
    const u = $('uTa');
    const typing = mode === 'unity' ? (document.activeElement === u ? u.value.slice(0, u.selectionStart).split('\n').length - 1 : -1) : typingLine;
    const auto = new Set(Object.values(web.addIds || {}));
    const edits = {}, textOf = (f) => (edits[f] ?? page[f].text);
    const add = (t, block) => { const s = t.replace(/\s+$/, ''); return (s ? s + '\n\n' : '') + block.join('\n') + '\n'; };
    const cut = (t, block) => {
      const ls = t.split('\n');
      for (let k = 0; k + block.length <= ls.length; k++) {
        if (!block.every((b, j) => ls[k + j].trimEnd() === b)) continue;
        const from = k > 0 && !ls[k - 1].trim() ? k - 1 : k;
        return ls.slice(0, from).concat(ls.slice(k + block.length)).join('\n');
      }
      return null;
    };
    const now = new Set(ids.map(e => e.id)), gone = [], added = [];
    for (const [id, made] of stubMade) {
      if (now.has(id)) continue;
      for (const [f, block] of made) { const t = page[f] && cut(textOf(f), block); if (t != null) edits[f] = t; }
      stubMade.delete(id); stubSeen.delete(id); gone.push(id);
    }
    for (const e of ids) {
      if (stubSeen.has(e.id) || e.line === typing || auto.has(e.id) || (info[e.line] && info[e.line].errs.length)) continue;
      stubSeen.add(e.id);
      const n = /^[a-z][\w-]*$/i.test(e.id) ? e.id : `"${e.id}"`;
      const esc = e.id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const said = (t) => new RegExp(`(^|[^\\w-])${esc}([^\\w-]|$)`, 'im').test(t);
      const made = [];
      if (!said(textOf('styling'))) { const b = [`style ${n}:`]; edits.styling = add(textOf('styling'), b); made.push(['styling', b]); }
      const what = e.tag === 'button' ? 'clicked' : e.tag === 'form' ? 'sent' : null;
      if (what && page.mechanics && !said(textOf('mechanics'))) {
        const b = [`when ${n} is ${what}`, `    note: what happens when ${n} is ${what}`];
        edits.mechanics = add(textOf('mechanics'), b); made.push(['mechanics', b]);
      }
      if (made.length) { stubMade.set(e.id, made); added.push([n, made.map(([f]) => f)]); }
    }
    const changed = Object.keys(edits).filter(f => page[f] && edits[f] !== page[f].text);
    if (!changed.length) return;
    const own = !changes.hold;   // (inside a change IntuaCode is making, the places go in that change's entry)
    if (own) logNow('you', '', false);   // the typing that made the new element is yours; the places added for it are IntuaCode's
    for (const f of changed) page[f].text = edits[f];
    const said = added.length ? `Added a place for ${added.map(([n]) => n).join(', ')} in ${[...new Set(added.flatMap(([, fs]) => fs))].map(f => ({ styling: 'Styling', mechanics: 'Mechanics' }[f])).join(' and ')}, ready to fill in.`
      : gone.length ? `Took out the empty place${gone.length === 1 ? '' : 's'} for ${gone.join(', ')} (no longer in Structure).` : '';
    if (said) tLine(said, 't-sys');
    if (own) changes.next = { origin: 'intuacode', what: said || 'Places for the page\'s elements, in Styling and Mechanics.' };   // logged at the next compile
    save(); autosave(); scheduleCompile();
  }

  /* A line entered with Enter is remembered (whether Predictive Mode is on or not), as a terminal keeps its history. */
  function rememberLine(text) {
    if (!PRED || !isSentences(activeSec())) return;
    const lang = activeSec().lang, before = predictMem[lang] || [];
    const next = PRED.remember(before, text);
    if (next[0] === before[0] && next.length === before.length) return;
    predictMem[lang] = next;
    store.set(PREDICT_KEY, predictMem);
  }

  /* Sentences by meaning (lang/intent.js): what a line probably means when it doesn't start like a known
     sentence ("add a data graph", "add a border"), from the file's language pack and, for a website, the other
     files' sentences (a border is Styling). Each: { pattern, other: where it goes, or null }. */
  const INTENT = window.IntuiIntent, COMPLETE = window.IntuiComplete;
  const CLASSIC_ROLE = { structure: 'html', styling: 'css', mechanics: 'js' };
  function intentExtras(sec) {
    if (WEB_ROLE[sec.lang]) {
      return WEB.WORDS.styling.map(([p]) => ({ pattern: `style ‹name›: ${p}`, group: 'Styles', role: 'styling' }))
        .concat([{ pattern: 'style ‹name›: border ‹2› ‹navy›', group: 'Styles', role: 'styling' }, { pattern: 'style ‹name›: no border', group: 'Styles', role: 'styling' }]);
    }
    if (sec.lang === 'python') {
      return [{ pattern: 'set ‹roll› to a random number from ‹1› to ‹6›', group: 'Numbers', role: null }, { pattern: 'set ‹pick› to a random item from ‹list›', group: 'Lists', role: null },
        { pattern: 'set ‹total› to the length of ‹list›', group: 'Lists', role: null }, { pattern: 'set ‹biggest› to the biggest of ‹list›', group: 'Lists', role: null }];
    }
    return [];
  }
  function closeMatches(sec, typed, limit = 4) {
    if (!INTENT || !isSentences(sec)) return [];
    const pk = packFor(sec), role = WEB_ROLE[sec.lang] ? tplRole(sec) : null;
    const templates = pk.webOnly ? WEB.TEMPLATES : pk.templates.filter(t => !/^(?:python|c\+\+|above main|note|description)\s*:/.test(t.pattern));
    return INTENT.match(typed, templates, { role, extra: intentExtras(sec), limit });
  }
  /* The file a sentence from elsewhere goes in: a website's file for that role (index.html, style.css…). */
  function fileForRole(role) {
    const lang = CLASSIC_ROLE[role];
    return lang && (PRJ.webTriple(project.sections.filter(s => WEB_ROLE[s.lang]))[role] || project.sections.find(s => s.lang === lang));
  }
  /* Put a suggested sentence where it belongs: on this line (replacing it), or at the end of its own file. */
  function useSentence(pattern, role, li) {
    const target = role ? fileForRole(role) : null;
    if (role && !target) { tLine(`That sentence goes in a ${role} file, and this project has none. Add one with Menu → New file.`, 't-sys'); return; }
    if (target && target.id !== activeSec().id) {
      // the line typed here asked for it: it moves to its own file, so it goes from this one
      const here = ta.value.split('\n');
      if (li >= 0 && li < here.length) {
        here.splice(li, 1);
        ta.value = here.join('\n');
        onEdit();
      }
      openSection(target.id);
      const text = ta.value.replace(/\s+$/, '');
      ta.value = (text ? text + '\n' : '') + pattern + '\n';
      onEdit();
      const at = ta.value.length - pattern.length - 1;
      ta.focus(); ta.setSelectionRange(at, at);
      selectNextSlot(true);
      tLine(`Added to ${fileName(target)}: ${pattern.replace(/[‹›]/g, '')}. Fill in its ‹blanks›.`, 't-sys');
      return;
    }
    const start = lineStartOf(li), line = ta.value.split('\n')[li] || '', indent = line.match(/^\s*/)[0];
    insertText(indent + pattern, start, start + line.length);
    ta.setSelectionRange(start, start);
    selectNextSlot(true);
  }
  /* Code being typed: in a code file, or after an exact line's python: / html: / js: … The language and the line
     up to the cursor, as the code completer wants them. */
  const RAW_LANG = { python: 'python', 'raw python': 'python', html: 'html', head: 'html', css: 'css', js: 'js', javascript: 'js', ts: 'ts', tsx: 'tsx', 'c++': 'cpp', cpp: 'cpp', 'above main': 'cpp', raw: null };
  function codeContext(sec, lineBefore) {
    if (!COMPLETE) return null;
    const l = LANGS.byId(sec.lang) || {};
    if (!isSentences(sec)) return l.write === 'text' && !['json', 'yaml', 'toml', 'markdown', 'csv', 'sql'].includes(sec.lang) ? null : { lang: sec.lang, before: lineBefore };
    const m = lineBefore.match(/^\s*(raw python|python|html|head|css|js|javascript|c\+\+|cpp|above main|raw)\s*:\s?(.*)$/i);
    if (!m) return null;
    const lang = RAW_LANG[m[1].toLowerCase()] || secLang(sec);
    return { lang: sec.lang === 'arduino' && lang === 'cpp' ? 'arduino' : lang, before: m[2] };
  }
  let codeRest = '';   // the dim rest of the code word being typed (Split Mode), '' when none

  let acItems = [], acIndex = 0;
  function closeAc() { ac.hidden = true; acItems = []; updateGhost(); }

  function updateAc() {
    codeRest = '';
    if (!predictOn()) return closeAc();
    const pos = ta.selectionStart;
    if (pos !== ta.selectionEnd) return closeAc();
    const b = lineBounds(pos);
    const before = b.text.slice(0, pos - b.start);
    // code (a code file, or an exact line): the rest of the word, from the language and the file's own names
    const code = codeContext(activeSec(), before);
    if (code) {
      closeAc();
      if (!b.text.slice(pos - b.start).trim()) {
        const c = COMPLETE.complete(code.lang, code.before, ta.value, { glossary: window.IntuiGlossaryTerms });
        if (c) { codeRest = c.rest; updateGhost(); }
      }
      return;
    }
    let indent = before.match(/^\s*/)[0];
    const lead = before.slice(indent.length).match(LANG.FILLER.lead);
    if (lead) indent += lead[0];   // "please set…" still suggests "set ‹name› to ‹value›"
    const typed = before.slice(indent.length);
    if (!typed || /^(?:note|python|#)/i.test(typed)) return closeAc();
    if (!isSentences(activeSec())) return closeAc();   // code and notes files are written as they are
    const file = tplRole(activeSec());
    const lower = typed.toLowerCase();
    const whole = { from: b.start + indent.length, to: pos };
    let items = [];

    if (!/‹/.test(b.text)) {
      // what usually goes under the line above first (a button under a text box), then sentences written before
      const li = caretLine(), low = lower.trim();
      items = followsFor(activeSec(), li - 1, ta.value.split('\n')[li - 1] || '').map(s => s.trim()).filter(s => s.toLowerCase().startsWith(low) && s.toLowerCase() !== low)
        .map(s => ({ kind: /‹/.test(s) ? 'template' : 'history', label: s, py: '', tag: 'goes with the line above', ...whole }));
      if (low.length >= 2) for (const s of PRED.history(typed, predictLines(), 3)) if (!items.some(it => it.label.toLowerCase() === s.toLowerCase())) items.push({ kind: 'history', label: s, py: '', tag: 'written before', ...whole });
      // the page's own parts: Styling offers what Structure has, Mechanics what can be clicked, and so on
      for (const s of webMatches(activeSec(), typed, 4)) {
        if (!items.some(it => it.label.toLowerCase() === s.toLowerCase())) items.push({ kind: /‹/.test(s) ? 'template' : 'history', label: s, py: '', tag: 'on this page', ...whole });
      }
      const pk = packFor(activeSec()), have = new Set(items.map(it => it.label.toLowerCase()));
      items = items.concat(pk.templates.filter(t => (!pk.webOnly || pk.filter(t)) && !have.has(t.pattern.toLowerCase()) && (() => {
        const lead = t.pattern.split('‹')[0].toLowerCase();
        return (lead.startsWith(lower) || (lower.startsWith(lead.trim()) && lower.length <= lead.length + 1 && lead.trim().length)) && t.pattern.toLowerCase() !== lower;
      })()).sort((a, b2) => (b2.sections.includes(file) - a.sections.includes(file)))
        .map(t => ({ kind: 'template', label: t.pattern, py: t.py, tag: t.group, t, ...whole }))).slice(0, 7);
      // a sentence with its blanks so far filled in: the rest of it ("add a paragraph called intro" -> saying "…")
      for (const t of pk.templates.slice().sort((a, b2) => (b2.sections.includes(file) - a.sections.includes(file)))) {
        if (items.length >= 7) break;
        const r = (!pk.webOnly || pk.filter(t)) && PRED.after(typed, t.pattern);
        if (r && !items.some(it => it.label.toLowerCase() === (typed + r).toLowerCase())) items.push({ kind: 'template', label: typed + r, py: t.py, tag: t.group, t, ...whole });
      }
      // by meaning: "add a data graph" -> the drawing area; "add a border" -> a style, in Styling
      if (items.length < 4 && (/\s/.test(typed.trim()) || typed.trim().length >= 5)) {
        const have2 = new Set(items.map(it => it.label.toLowerCase()));
        const lineEnd = b.start + b.text.length;
        for (const x of closeMatches(activeSec(), typed, 6)) {
          if (items.length >= 7 || have2.has(x.pattern.toLowerCase())) continue;
          items.push({ kind: 'meaning', label: x.pattern, py: x.t.py || '', tag: x.other ? `goes in ${x.other}` : 'close match', role: x.other ? (x.t.role || (x.t.sections || [])[0]) : null, from: b.start + indent.length, to: lineEnd, li: caretLine() });
        }
      }
    }

    if (!items.length && /\s/.test(typed) && compiled) {
      const words = typed.split(/\s+/);
      for (let k = Math.min(3, words.length - 1); k >= 1 && !items.length; k--) {
        const tail = words.slice(-k).join(' ').toLowerCase();
        if (!tail || /["'‹]/.test(tail)) continue;
        const seen = new Set(), from = pos - words.slice(-k).join(' ').length;
        for (const s of compiled.syms.values()) {
          if (s.kind === 'module' || seen.has(s.display)) continue;
          if (s.display.startsWith(tail) && s.display !== tail) {
            seen.add(s.display);
            items.push({ kind: 'name', label: s.display, py: s.kind === 'function' ? `${s.py}(${(s.params || []).join(', ')})` : s.py, tag: { number: 'number', text: 'text', list: 'list', dict: 'dictionary', function: 'tool', yesno: 'yes/no' }[s.kind] || 'name', from, to: pos });
          }
        }
      }
      items = items.slice(0, 7);
    }

    if (!items.length) return closeAc();
    acItems = items; acIndex = 0;
    ac.innerHTML = items.map((it, i) => `<div class="ac-item${i === 0 ? ' on' : ''}" role="option" data-i="${i}"><span class="ac-say">${escHtml(it.label).replace(/‹([^›]*)›/g, '<span class="s-slot">‹$1›</span>')}</span><span class="ac-kind">${escHtml(it.tag)}</span>${it.py ? `<span class="ac-py">${escHtml(it.py)}</span>` : ''}</div>`).join('')
      + '<div class="ac-foot"><kbd>→</kbd> takes the dim text · <kbd>Ctrl</kbd>+<kbd>→</kbd> one word · <kbd>Tab</kbd> or <kbd>Enter</kbd> to use · <kbd>↑</kbd><kbd>↓</kbd> to choose · <kbd>Esc</kbd> to close</div>';
    ac.hidden = false;
    const line = caretLine();
    const top = PAD_T + (line + 1) * LH - ta.scrollTop + 4;
    const left = Math.max(8, Math.min(PAD_L + before.length * CW - ta.scrollLeft - 12, codewrap.clientWidth - ac.offsetWidth - 8));
    const flip = top + ac.offsetHeight > codewrap.clientHeight - 8 && top - LH - ac.offsetHeight - 8 > 0;
    ac.style.top = (flip ? top - LH - ac.offsetHeight - 8 : top) + 'px';
    ac.style.left = left + 'px';
    updateGhost();
  }

  /* The dim rest of the chosen prediction, after the cursor, when the cursor is at the end of its line. */
  function updateGhost() {
    const g = $('ghost');
    const hide = () => { ghostRest = ''; if (g && !g.hidden) g.hidden = true; };
    if (g && predictOn() && codeRest && ac.hidden) {   // the rest of a code word
      const pos = ta.selectionStart, b = lineBounds(pos);
      ghostRest = codeRest;
      g.textContent = codeRest;
      g.classList.add('code-ghost');
      g.style.top = (PAD_T + caretLine() * LH - ta.scrollTop) + 'px';
      g.style.left = (PAD_L + (pos - b.start) * CW - ta.scrollLeft) + 'px';
      g.hidden = false;
      return;
    }
    if (g) g.classList.remove('code-ghost');
    if (!g || !predictOn() || ac.hidden || !acItems.length) return hide();
    const pos = ta.selectionStart, it = acItems[acIndex];
    if (pos !== ta.selectionEnd || !it || pos !== it.to) return hide();
    const b = lineBounds(pos);
    if (b.text.slice(pos - b.start).trim()) return hide();
    const r = PRED.rest(ta.value.slice(it.from, pos), it.label);
    if (!r) return hide();
    ghostRest = r;
    g.innerHTML = escHtml(r).replace(/‹([^›]*)›/g, '<span class="s-slot">‹$1›</span>');
    g.style.top = (PAD_T + caretLine() * LH - ta.scrollTop) + 'px';
    g.style.left = (PAD_L + (pos - b.start) * CW - ta.scrollLeft) + 'px';
    g.hidden = false;
  }
  /* Ctrl+→: the next word of the ghost only. */
  function acceptWord() {
    if (!ghostRest) return;
    insertText(PRED.nextWord(ghostRest));
    updateAc();
  }

  function applyPredict() {
    for (const b of [$('btnPredict'), $('uPredict')]) {
      b.hidden = !PRED;
      b.setAttribute('aria-pressed', String(predictOn()));
      b.title = b.title.replace(/ Off while Project Link is on\.$/, '') + (layout.link ? ' Off while Project Link is on.' : '');
    }
    if (!predictOn()) { closeAc(); if (UNITY) uUpdateGhost(); }
  }
  function setPredict(on) {
    if (on && layout.link) { setLink(false); tLine('Project Link is off while Predictive Mode is on. Turn it back on over the Preview.', 't-sys'); }
    layout.predict = on; store.set(LAYOUT_KEY, layout); applyPredict();
    if (mode === 'unity') { uTa.focus({ preventScroll: true }); uUpdateGhost(); }
    else { ta.focus({ preventScroll: true }); if (on) updateAc(); }
  }
  $('btnPredict').addEventListener('click', () => setPredict(!layout.predict));
  $('uPredict').addEventListener('click', () => setPredict(!layout.predict));

  function moveAc(d) {
    acIndex = (acIndex + d + acItems.length) % acItems.length;
    [...ac.querySelectorAll('.ac-item')].forEach((el, i) => el.classList.toggle('on', i === acIndex));
    ac.querySelectorAll('.ac-item')[acIndex].scrollIntoView({ block: 'nearest' });
    updateGhost();
  }

  function acceptAc(i = acIndex) {
    const it = acItems[i];
    if (!it) return;
    closeAc();
    if (it.kind === 'meaning') { useSentence(it.label, it.role, it.li); return; }
    insertText(it.label, it.from, it.to);
    if (it.kind === 'template') {
      const b = lineBounds(it.from);
      ta.setSelectionRange(b.start, b.start);
      selectNextSlot(true);
    }
    closeAc();
  }

  function onEdit() {
    runtimeMark = null;
    if (!tip.hidden) hideTip();
    closeDdMenu();
    autosave();
    typingLine = caretLine();
    activeSec().text = ta.value;
    lastEdit = { title: metaOf(activeSec()).title, line: typingLine };
    ensureCaretVisible();
    renderOverlay();
    scheduleCompile();
    save();
  }

  ta.addEventListener('input', () => { onEdit(); updateAc(); });
  ta.addEventListener('input', (e) => undoAfterInput(e));   // (after the editor's own: IntuaCode's Undo, where it keeps one)
  ta.addEventListener('scroll', () => { closeDdMenu(); syncScroll(); if (!ac.hidden) updateAc(); placeTip(); });
  ta.addEventListener('click', (e) => {
    closeAc();
    // a click in a ‹blank› selects all of it, as Tab does, so what's typed replaces it, marks and all
    if (e.detail === 1 && ta.selectionStart === ta.selectionEnd) {
      const b = lineBounds(ta.selectionStart), col = ta.selectionStart - b.start;
      if (!/^\s*(?:note|comment|description|teach)\s*:/i.test(b.text)) {
        const open = b.text.lastIndexOf('‹', col - 1), close = b.text.indexOf('›', open);
        if (open >= 0 && close >= col && !b.text.slice(open + 1, col).includes('›')) ta.setSelectionRange(b.start + open, b.start + close + 1);
      }
    }
    afterCaretMove(true);
  });
  ta.addEventListener('keyup', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'].includes(e.key) && ac.hidden) afterCaretMove(true);
  });
  ta.addEventListener('blur', () => setTimeout(closeAc, 150));

  ta.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); run(); return; }
    if (e.altKey && e.key === 'ArrowDown' && ddOn()) { if (openDdAtCaret()) { e.preventDefault(); return; } }
    if (codeRest && ghostRest && ac.hidden && (e.key === 'ArrowRight' || e.key === 'Tab') && !e.shiftKey && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      const rest = codeRest; codeRest = '';
      insertText(rest);
      const m = rest.match(/=""$/);   // an HTML attribute: the cursor between its quotes
      if (m) { const p = ta.selectionStart - 1; ta.setSelectionRange(p, p); }
      return;
    }
    if (codeRest && e.key === 'Escape') { e.preventDefault(); codeRest = ''; updateGhost(); return; }
    if (!ac.hidden) {
      if (ghostRest && e.key === 'ArrowRight' && !e.shiftKey && !e.altKey) { e.preventDefault(); return e.ctrlKey || e.metaKey ? acceptWord() : acceptAc(); }
      if (e.key === 'ArrowDown') { e.preventDefault(); return moveAc(1); }
      if (e.key === 'ArrowUp') { e.preventDefault(); return moveAc(-1); }
      if (e.key === 'Tab' || e.key === 'Enter') { e.preventDefault(); return acceptAc(); }
      if (e.key === 'Escape') { e.preventDefault(); return closeAc(); }
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) return indentLines(-1);
      if (!ta.value.slice(ta.selectionStart, ta.selectionEnd).includes('\n')) {
        if (selectNextSlot(false)) return;
        return insertText('    ');
      }
      return indentLines(1);
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const b = lineBounds(ta.selectionStart);
      rememberLine(b.text);
      const before = b.text.slice(0, ta.selectionStart - b.start);
      let indent = before.match(/^\s*/)[0];
      if (packFor(activeSec()).opens.test(before) && before.trim()) indent += '    ';
      insertText('\n' + indent);
      afterCaretMove(true);
      return;
    }
    if (e.key === 'Backspace' && ta.selectionStart === ta.selectionEnd) {
      const b = lineBounds(ta.selectionStart);
      const before = b.text.slice(0, ta.selectionStart - b.start);
      if (before.length >= 4 && /^ +$/.test(before) && before.length % 4 === 0) {
        e.preventDefault();
        insertText('', ta.selectionStart - 4, ta.selectionStart);
      }
    }
  });

  ac.addEventListener('mousedown', (e) => {
    const item = e.target.closest('.ac-item');
    if (item) { e.preventDefault(); acceptAc(+item.dataset.i); }
  });
  document.addEventListener('selectionchange', () => {
    if (document.activeElement === ta) { afterCaretMove(false); updateGhost(); }
  });

  /* The two sides. Working in the sentences, everything below them is about how things are said; working in
   * the code (click a line of it), it's about the code. */
  function setPane(p) {
    if (pane === p) return;
    pane = p;
    document.querySelector('.pane-say').classList.toggle('focused', p === 'say');
    document.querySelector('.pane-py').classList.toggle('focused', p === 'code');
    if (p === 'say') { codeIdx = -1; pycode.querySelectorAll('.pl.picked').forEach(el => el.classList.remove('picked')); showLinkBand(); }
    if (!tip.hidden && tip.dataset.pane !== p && tip.dataset.kind !== 'exercise') hideTip();
  }
  /* The sentence line marked on the left: the one a picked line of code came from. */
  function showLinkBand(line) {
    if (line == null && pane === 'code' && codeIdx >= 0) { const r = secResult(activeSec().id); line = r && r.lines[codeIdx] ? r.lines[codeIdx].src : -1; }
    if (line == null || line < 0) { bandLink.hidden = true; return; }
    bandLink.hidden = false; bandLink.dataset.line = line;
    placeBand(bandLink, line);
  }
  function pickCode(i, scroll) {
    const r = secResult(activeSec().id);
    if (!r || i < 0 || i >= r.lines.length) return;
    setPane('code');
    codeIdx = i;
    pycode.querySelectorAll('.pl.picked').forEach(el => el.classList.remove('picked'));
    const el = pycode.children[i];
    if (el) { el.classList.add('picked'); if (scroll) el.scrollIntoView({ block: 'nearest' }); }
    if (document.activeElement !== pycode && !tip.contains(document.activeElement)) pycode.focus({ preventScroll: true });
    showLinkBand();
    renderExplain();
    if (el) el.scrollIntoView({ block: 'nearest' });   // (the strip below may have grown and narrowed the code)
    tutorSoon(900);
  }
  pycode.addEventListener('mouseover', (e) => {
    const pl = e.target.closest('.pl');
    showLinkBand(pl && +pl.dataset.src >= 0 ? +pl.dataset.src : undefined);
  });
  pycode.addEventListener('mouseleave', () => showLinkBand());
  pycode.addEventListener('click', (e) => {
    const pl = e.target.closest('.pl');
    if (pl) pickCode(+pl.dataset.i);
    const part = e.target.closest('.side-sec');   // a part of a code file, in its outline
    if (part) goToLine(+part.dataset.line);
  });
  pycode.addEventListener('dblclick', (e) => {
    const pl = e.target.closest('.pl');
    if (pl && +pl.dataset.src >= 0) goToLine(+pl.dataset.src);
  });
  pycode.addEventListener('focus', () => { if (pane !== 'code') { const first = pycode.querySelector('.pl.linked') || pycode.querySelector('.pl'); if (first) pickCode(+first.dataset.i); } });
  pycode.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pickCode(Math.max(0, codeIdx + (e.key === 'ArrowDown' ? 1 : -1)), true); }
    else if (e.key === 'Enter') { e.preventDefault(); const r = secResult(activeSec().id); const src = r && r.lines[codeIdx] ? r.lines[codeIdx].src : -1; if (src >= 0) goToLine(src); }
  });
  pycode.addEventListener('scroll', placeTip);
  ta.addEventListener('focus', () => { if (pane !== 'say') { setPane('say'); renderExplain(); } });

  $('tree').addEventListener('click', (e) => {
    const more = e.target.closest('.ti-more');
    if (more) return more.dataset.folderMenu ? openFileDialog({ kind: 'folder', folder: more.dataset.folderMenu, isNew: false }) : openFileDialog({ id: more.dataset.fileMenu, isNew: false });
    const b = e.target.closest('.tree-item');
    if (b) openSection(b.dataset.id);
  });
  $('problems').addEventListener('click', (e) => {
    const pic = e.target.closest('[data-add-pic]');
    if (pic) return addPictureFor(pic.dataset);
    const f = e.target.closest('[data-fix-text]');
    if (f) return f.dataset.fixWhere === 'unity' ? uApplyFix(+f.dataset.fixLine, f.dataset.fixText) : applyFix(f.dataset.fixSec, +f.dataset.fixLine, f.dataset.fixText);
    const b = e.target.closest('button[data-sec]');
    if (!b) return;
    // how to fill it in is in the help: the strip if it's open, or beside Problems while it's minimised
    const blank = (b.textContent.replace(/^.*?line \d+/, '').match(/^Fill in (‹[^›]*›)/) || [])[1];
    openSection(b.dataset.sec, +b.dataset.line);
    if (blank) selectSlot(+b.dataset.line, blank);   // selected: what's typed replaces it
  });
  /* Select a ‹blank› on a line (the one named, or the line's first): in Unity's pane in Unity, else the sentences. */
  function selectSlot(li, slot) {
    if (mode === 'unity' && UNITY) {
      const line = uLines()[li] || '', at = line.indexOf(slot) >= 0 ? line.indexOf(slot) : line.indexOf('‹'), end = at >= 0 ? line.indexOf('›', at) : -1;
      if (end > at) { uTa.focus(); uTa.setSelectionRange(uPosOf(li) + at, uPosOf(li) + end + 1); uTools(); renderExplainUnity(); }
      return;
    }
    const line = ta.value.split('\n')[li] || '', at = line.indexOf(slot);
    if (at < 0) return selectNextSlot(true);
    ta.setSelectionRange(lineStartOf(li) + at, lineStartOf(li) + at + slot.length);
    afterCaretMove();
  }

  async function copyText(text, btn, label) {
    try { await navigator.clipboard.writeText(text); btn.textContent = 'Copied'; }
    catch (_) { btn.textContent = 'Copy blocked here'; }
    setTimeout(() => { btn.textContent = label; }, 1800);
  }
  $('btnCopy').addEventListener('click', () => { activeSec().text = ta.value; copyText(codeOf(activeSec()), $('btnCopy'), 'Copy'); });

  /* ------------------------------------------------------------------ */
  /* Tutor: how the language likes things said, and lines to write      */
  /* yourself. Habits are found with a real parser (Python's own, or     */
  /* tree-sitter's C++), and answers are checked exactly.                */
  /* ------------------------------------------------------------------ */

  const TUTOR = window.IntuiTutor;
  const TUTOR_KEY = 'intuicode.tutor.v1';
  const tutor = Object.assign({ on: false, seen: {}, practised: {} }, store.get(TUTOR_KEY, {}));
  const tutorRun = { reader: null, loading: null, cpp: null, cppLoading: null, ts: null, tsLoading: null, styles: {}, timer: null, offered: new Set(), lastOffer: 0, exercise: null };
  const tip = $('tip');
  const saveTutor = () => store.set(TUTOR_KEY, { on: tutor.on, seen: tutor.seen, practised: tutor.practised });
  const known = (card) => (tutor.practised[card] || 0) >= TUTOR.FADE_AFTER;
  // Card ids: Python's are bare (as progress was saved before), other languages' carry their name ("cpp:if").
  const cardOf = (id) => { const [lang, card] = id.includes(':') ? id.split(':') : ['python', id]; return (TUTOR.CARDS[lang] || {})[card]; };
  const cardId = (lang, card) => (lang === 'python' ? card : lang + ':' + card);
  /* The language the tutor teaches in a folder, or null. */
  const tutorLang = (sec) => (TUTOR.CARDS[secLang(sec)] ? secLang(sec) : null);
  const isTs = (lang) => lang === 'ts' || lang === 'tsx';
  const tutorReady = (lang) => (lang === 'python' ? !!tutorRun.reader : lang === 'cpp' ? !!tutorRun.cpp : isTs(lang) ? !!tutorRun.ts : false);
  const tutorSays = (sec) => (sec.file === 'sketch' ? 'Arduino C++' : LANG_NAME[secLang(sec)]);
  const TOUR_LANGS = new Set(['python', 'cpp', 'ts', 'tsx']);   // the languages the tutor's style cards cover
  const RAW_LINE = { python: /^\s*(?:raw python|python|raw|note|comment)\s*:|^\s*#/i, cpp: /^\s*(?:c\+\+|cpp|raw|above main|outside main|at the top|note|comment)\s*:|^\s*include\b/i,
    ts: /^\s*(?:ts|js|javascript|raw|note|comment|description)\s*:|^\s*show\s*:\s*$/i, tsx: /^\s*(?:tsx|ts|js|javascript|raw|note|comment|description)\s*:|^\s*show\s*:\s*$/i };

  function loadTutorReader(lang = 'python') {
    if (isTs(lang)) {
      if (tutorRun.ts || tutorRun.tsLoading) return;
      tutorRun.tsLoading = Runner.webReader((s) => setStatus(s))
        .then(WR => WR.loadLangs(['ts', 'tsx']).then(() => { tutorRun.ts = WR.parse; renderExplain(); tutorSoon(300); }))
        .catch(() => { /* the reader couldn't load: the tutor goes without it */ })
        .finally(() => { tutorRun.tsLoading = null; });
      return;
    }
    if (lang === 'cpp') {
      if (tutorRun.cpp || tutorRun.cppLoading) return;
      tutorRun.cppLoading = Runner.webReader((s) => setStatus(s))
        .then(WR => WR.loadLangs(['cpp']).then(() => { tutorRun.cpp = WR.parse; renderExplain(); tutorSoon(300); }))
        .catch(() => { /* the reader couldn't load: the tutor goes without it */ })
        .finally(() => { tutorRun.cppLoading = null; });
      return;
    }
    if (tutorRun.reader || tutorRun.loading) return;
    tutorRun.loading = Runner.reader((s) => setStatus(s))
      .then(R => { tutorRun.reader = R; renderExplain(); tutorSoon(300); })
      .catch(() => { /* Python couldn't start: the terminal has said so */ })
      .finally(() => { tutorRun.loading = null; });
  }

  function setTutor(on) {
    tutor.on = on;
    saveTutor();
    $('btnTutor').setAttribute('aria-pressed', String(on));
    $('btnIndex').classList.toggle('tutor-on', on);   // Help shows a dot while the Tutor is on
    hideTip();
    if (on) {
      setDock('help', true);   // part of the tutor lives in the help strip
      tLine('Tutor is on. As you write, I\'ll point out how the language likes things said, and now and then ask you to write a line yourself. (It speaks Python, C++, Arduino, TypeScript and React so far.)', 't-sys');
      loadTutorReader(tutorLang(activeSec()) || 'python');
      tutorSoon(600);
    }
    renderExplain();
  }
  $('btnTutor').addEventListener('click', () => setTutor(!tutor.on));

  /* The habits in a folder's code, per code line (worked out once per version of the code). */
  function tutorStyles(sec) {
    const r = secResult(sec.id), lang = tutorLang(sec);
    if (!r || !lang || !tutorReady(lang)) return null;
    const cached = tutorRun.styles[sec.id];
    if (cached && cached.text === r.text) return cached;
    const res = lang === 'cpp' ? TUTOR.cppStylePoints(tutorRun.cpp, r.text, true) : isTs(lang) ? TUTOR.tsStylePoints(tutorRun.ts, r.text, true, lang) : tutorRun.reader.stylePoints(r.text, true);
    const byLine = [];
    for (const p of res.points || []) (byLine[p.line - 1] = byLine[p.line - 1] || []).push(cardId(lang, p.card));
    return (tutorRun.styles[sec.id] = { text: r.text, byLine });
  }
  /* The habits shown by the code a sentence became. */
  function cardsForSentence(sec, li) {
    const st = tutorStyles(sec), r = secResult(sec.id);
    if (!st || !r || !r.info[li]) return [];
    return [...new Set(r.info[li].py.flatMap(i => st.byLine[i] || []))].filter(cardOf);
  }
  /* The habits on one line of the code. */
  function cardsForCode(sec, idx) {
    const st = tutorStyles(sec);
    return st ? [...new Set(st.byLine[idx] || [])].filter(cardOf) : [];
  }
  /* How a sentence talks to the program: its habits, for the sentence side. */
  const packOf = (sec) => (secLang(sec) === 'python' ? 'python' : sec.file === 'sketch' ? 'arduino' : secLang(sec) === 'cpp' ? 'cpp' : 'web');
  const sayCards = (sec, line) => TUTOR.sayPoints(line, { pack: packOf(sec), file: sec.file, opens: packFor(sec).opens, filler: LANG.FILLER.lead }).map(c => 'say:' + c).filter(cardOf);
  /* A sentence to say yourself: one that is a sentence (not exact code, a note or a blank) and makes code. */
  function sayExercise(sec, li) {
    const r = secResult(sec.id), inf = r && r.info[li], text = ta.value.split('\n')[li] || '';
    if (!inf || inf.errs.length || !text.trim() || /‹[^›]*›/.test(text) || /^\s*(?:note|comment|python|raw python|raw|c\+\+|cpp|html|css|js|ts|tsx|head|above main|outside main|at the top)\s*:/i.test(text)) return null;
    const code = inf.py.map(i => r.lines[i].text).filter(t => t.trim());
    return code.length ? { code, sentence: text.trim() } : null;
  }
  /* Your sentence in place of the real one: does the whole project come out exactly the same? */
  function saysTheSame(sec, li, answer) {
    const copy = JSON.parse(JSON.stringify(project));
    const lines = ta.value.split('\n');
    lines[li] = lines[li].match(/^\s*/)[0] + answer.trim();
    copy.sections.find(s => s.id === sec.id).text = lines.join('\n');
    let other;
    try { other = compileAll(copy); } catch (e) { return { same: false, error: 'IntuaCode couldn\'t read that sentence.' }; }
    const mine = other.results[sec.id];
    if (!mine || !mine.info[li] || mine.info[li].errs.length) return { same: false, error: mine && mine.info[li] && mine.info[li].errs[0] };
    return { same: copy.sections.every(s => (other.results[s.id] || {}).text === (compiled.results[s.id] || {}).text) };
  }
  /* The one line of code a sentence became, if it's a sentence (not already code or a note). */
  function exerciseFor(sec, li) {
    const r = secResult(sec.id), lang = tutorLang(sec);
    if (!r || !r.info[li] || !lang || r.info[li].errs.length) return null;
    const text = sec.text.split('\n')[li] || '';
    if (!text.trim() || RAW_LINE[lang].test(text)) return null;
    return TUTOR.exerciseLine(r.info[li].py.map(i => r.lines[i].text));
  }

  /* The tutor's part of the explain strip on the code side: the language's habits on this line, and a line
   * to write yourself. (HTML, CSS and JavaScript have no habit notes yet: "What's here" does the teaching.) */
  function codeTutorHtml(sec, idx) {
    if (!tutor.on) return '';
    const lang = tutorLang(sec), r = secResult(sec.id), src = r && r.lines[idx] ? r.lines[idx].src : -1;
    if (!lang) return '';
    if (!tutorReady(lang)) { loadTutorReader(lang); return `<div class="ex-tutor"><span class="ex-lbl">Tutor</span> Getting ready…</div>`; }
    const cards = cardsForCode(sec, idx);
    const ex = src >= 0 ? exerciseFor(sec, src) : null;
    if (!cards.length && !ex) return '';
    const allKnown = cards.length && cards.every(known);
    const items = cards.map(c => (known(c)
      ? `<li class="known">✓ ${withCode(cardOf(c).title)} <span class="dim">· you know this one</span></li>`
      : `<li><b>${withCode(cardOf(c).title)}.</b> ${withCode(cardOf(c).say)}</li>`));
    const says = tutorSays(sec);
    const canWrite = (lang !== 'cpp' && !isTs(lang)) || !/^\}|\{\s*$/.test(ex || '');   // (a c++: or ts: line can't open or close a block of sentences)
    const act = !ex ? '' : allKnown && canWrite ? `<button type="button" class="btn small" data-tutor="code" title="Replace the sentence with the line of ${escHtml(says)} it stands for">Write this line as ${escHtml(LANG_NAME[lang])}</button>`
      : `<button type="button" class="btn small" data-tutor="turn">✎ Write it yourself</button>`;
    return `<div class="ex-tutor"><div class="ex-tutor-h"><span class="ex-lbl">In ${escHtml(says)}</span>${act}</div>${items.length ? `<ul>${items.join('')}</ul>` : ''}</div>`;
  }
  /* …and on the sentence side: how this sentence talks to the program, and a sentence to say yourself. */
  function sayTutorHtml(sec, li) {
    if (!tutor.on) return '';
    const cards = sayCards(sec, ta.value.split('\n')[li] || '');
    const canSay = !!sayExercise(sec, li);
    if (!cards.length && !canSay) return '';
    const fresh = cards.filter(c => !tutor.seen[c]), seen = cards.filter(c => tutor.seen[c]);
    return `<div class="ex-tutor ex-tutor-say"><div class="ex-tutor-h"><span class="ex-lbl">Talking to the program</span>${canSay ? '<button type="button" class="btn small" data-tutor="say">✎ Say it yourself</button>' : ''}</div>
      ${fresh.length ? `<ul>${fresh.map(c => `<li><b>${withCode(cardOf(c).title)}.</b> ${withCode(cardOf(c).say)}</li>`).join('')}</ul>` : ''}
      ${seen.length ? `<p class="ex-tutor-seen">Also on this line: ${seen.map(c => `<button type="button" class="linklike" data-card="${c}">${withCode(cardOf(c).title)}</button>`).join(' · ')}</p>` : ''}</div>`;
  }
  /* The help strip's buttons, and the same ones beside Problems while the strip is minimised. */
  function onHelpClick(e) {
    const t = (sel) => e.target.closest(sel);
    let b;
    if ((b = t('[data-next-how]'))) return useNext(b.dataset);
    if ((b = t('[data-next-not]'))) { nextNot.add(b.dataset.nextNot); return renderExplain(); }
    if ((b = t('[data-fill-text]'))) return useFill(b.dataset);
    if ((b = t('[data-use-sentence]'))) {
      const { useSentence: pattern, useRole: role, useLine: line, useWhere: where } = b.dataset;
      if (where === 'unity' && !role) return uUseSentence(pattern, +line);
      if (where === 'unity') { uCommit(); setMode('write'); }
      return useSentence(pattern, role || null, +line);
    }
    if ((b = t('[data-fix-text]'))) return b.dataset.fixWhere === 'unity' ? uApplyFix(+b.dataset.fixLine, b.dataset.fixText) : applyFix(project.active, +b.dataset.fixLine, b.dataset.fixText);
    if ((b = t('[data-plan]'))) return openStep(+b.dataset.plan);
    if ((b = t('[data-keep-code]'))) return keepNewCode(project.active, +b.dataset.keepCode);
    if ((b = t('[data-add-pic]'))) return addPictureFor(b.dataset);
    if ((b = t('[data-pick]'))) return pickCode(+b.dataset.pick, true);
    if ((b = t('[data-go-say]'))) return goToLine(+b.dataset.goSay);
    if ((b = t('[data-term]'))) return openGlossary(b.dataset.term);
    if ((b = t('[data-show-ex]'))) { shownExamples.add(b.dataset.showEx); return renderExplain(); }
    if ((b = t('[data-put-ex]'))) return putExample(b.dataset.putEx);
    if ((b = t('[data-card]'))) return showNote(pane === 'code' ? { pane: 'code', line: codeIdx } : { pane: 'say', line: caretLine() }, b.dataset.card);
    if (!(b = t('[data-tutor]'))) return;
    const r = secResult(activeSec().id);
    const src = pane === 'code' && codeIdx >= 0 && r ? r.lines[codeIdx].src : caretLine();
    if (b.dataset.tutor === 'turn') showExercise(src);
    else if (b.dataset.tutor === 'code') writeAsCode(src);
    else if (b.dataset.tutor === 'say') showSayExercise(caretLine());
  }
  $('explain').addEventListener('click', onHelpClick);
  $('helpSide').addEventListener('click', onHelpClick);

  /* Tip balloons, beside the line they're about: a line of the sentences, or a line of the code. */
  document.body.appendChild(tip);   // (fixed to the window, so it can sit by either pane)
  function unmask() {
    $('bandMask').hidden = true;
    pycode.querySelectorAll('.pl.masked').forEach(el => el.classList.remove('masked'));
  }
  function hideTip() { tip.hidden = true; tip.dataset.line = ''; tutorRun.exercise = null; unmask(); }
  function placeTip() {
    if (tip.hidden || tip.dataset.line === '' || mode !== 'write') return;
    const line = +tip.dataset.line;
    let top, bottom, left, box;
    if (tip.dataset.pane === 'code') {
      const el = pycode.children[line];
      if (!el) return;
      const r = el.getBoundingClientRect();
      box = pycode.getBoundingClientRect();
      top = r.top; bottom = r.bottom; left = box.left + 54;
    } else {
      const cw = codewrap.getBoundingClientRect();
      box = $('editor').getBoundingClientRect();
      top = cw.top + PAD_T + line * LH - ta.scrollTop; bottom = top + LH; left = cw.left + PAD_L;
    }
    const h = tip.offsetHeight;
    if (bottom < box.top || top > box.bottom) { tip.style.visibility = 'hidden'; return; }   // its line is scrolled out of sight
    tip.style.visibility = '';
    const flip = bottom + 8 + h > box.bottom - 6 && top - 8 - h > box.top;
    tip.classList.toggle('up', flip);
    tip.style.top = Math.round(flip ? top - 8 - h : bottom + 8) + 'px';
    tip.style.left = Math.round(Math.max(8, Math.min(left, window.innerWidth - tip.offsetWidth - 8))) + 'px';
  }
  function showTip(at, html, kind) {
    tip.innerHTML = html;
    tip.dataset.kind = kind;
    tip.dataset.pane = at.pane;
    tip.dataset.line = at.line;
    tip.hidden = false;
    placeTip();
  }
  function showNote(at, card) {
    const c = cardOf(card);
    if (!c) return;
    tutor.seen[card] = true;
    saveTutor();
    const where = card.startsWith('say:') ? 'In the sentences' : `In ${escHtml(tutorSays(activeSec()))}`;
    showTip(at, `<div class="tip-h"><span class="tip-badge" aria-hidden="true">i</span><span>${where}: ${withCode(c.title)}</span><button type="button" class="tip-x" data-act="close" aria-label="Close">×</button></div>
      <p>${withCode(c.say)}</p><p class="tip-more" hidden>${withCode(c.more)}</p>
      <div class="tip-actions"><button type="button" class="btn small" data-act="more">Why?</button><button type="button" class="btn small primary" data-act="close">Got it</button></div>`, 'note');
  }
  /* Write it yourself: the code a sentence became is covered up, and you write it. */
  function showExercise(li) {
    const sec = activeSec(), lang = tutorLang(sec), r = secResult(sec.id);
    const expected = exerciseFor(sec, li);
    if (!expected || !tutorReady(lang)) return false;
    const lines = r.info[li].py.filter(i => r.lines[i].text.trim());
    tutorRun.exercise = { kind: 'code', expected, lang, cards: cardsForSentence(sec, li) };
    showTip({ pane: 'code', line: lines[0] }, `<div class="tip-h"><span class="tip-badge" aria-hidden="true">✎</span><span>Your turn</span><button type="button" class="tip-x" data-act="close" aria-label="Close">×</button></div>
      <p>Write this sentence as one line of ${escHtml(tutorSays(sec))}:</p>
      <div class="tip-say">${escHtml((sec.text.split('\n')[li] || '').trim())}</div>
      <input class="tip-in" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your line of ${escHtml(LANG_NAME[lang])}">
      <p class="tip-result" hidden></p>
      <div class="tip-actions"><button type="button" class="btn small" data-act="show">Show me</button><button type="button" class="btn small primary" data-act="check">Check</button></div>`, 'exercise');
    lines.forEach(i => pycode.children[i] && pycode.children[i].classList.add('masked'));
    tip.querySelector('.tip-in').focus();
    return true;
  }
  /* Say it yourself: the sentence is covered up, and you say the code in your own words. Any sentence that
   * makes exactly the same program is right, so other ways of saying it count. */
  function showSayExercise(li) {
    const sec = activeSec(), ex = sayExercise(sec, li);
    if (!ex) return false;
    tutorRun.exercise = { kind: 'say', li, sentence: ex.sentence };
    showTip({ pane: 'say', line: li }, `<div class="tip-h"><span class="tip-badge" aria-hidden="true">✎</span><span>Your turn</span><button type="button" class="tip-x" data-act="close" aria-label="Close">×</button></div>
      <p>Say this ${escHtml(tutorSays(sec))} as a sentence:</p>
      <div class="tip-say tip-code">${ex.code.map(l => hlCode(secLang(sec), l.trim())).join('<br>')}</div>
      <input class="tip-in tip-in-say" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your sentence">
      <p class="tip-result" hidden></p>
      <div class="tip-actions"><button type="button" class="btn small" data-act="show">Show me</button><button type="button" class="btn small primary" data-act="check">Check</button></div>`, 'exercise');
    const m = $('bandMask');
    m.hidden = false; m.dataset.line = li; placeBand(m, li);
    tip.querySelector('.tip-in').focus();
    return true;
  }
  function checkExercise() {
    const ex = tutorRun.exercise, input = tip.querySelector('.tip-in'), out = tip.querySelector('.tip-result');
    if (!ex || !input.value.trim()) return;
    out.hidden = false;
    if (ex.kind === 'say') {
      const res = saysTheSame(activeSec(), ex.li, input.value);
      if (res.same) {
        out.className = 'tip-result ok';
        out.innerHTML = input.value.trim().replace(/\s+/g, ' ').toLowerCase() === ex.sentence.replace(/\s+/g, ' ').toLowerCase()
          ? '✓ Exactly right.'
          : `✓ Right: that makes exactly the same ${escHtml(tutorSays(activeSec()))}. The line says <code>${escHtml(ex.sentence)}</code>; both work.`;
      } else {
        out.className = 'tip-result no';
        out.innerHTML = res.error ? `Not yet: ${withCode(res.error)}` : 'Not quite: that makes different code. Try again, or press Show me.';
      }
      placeTip();
      return;
    }
    const cpp = ex.lang === 'cpp' || isTs(ex.lang), name = LANG_NAME[ex.lang];
    const res = isTs(ex.lang) ? TUTOR.tsCompare(tutorRun.ts, ex.expected, input.value, ex.lang) : cpp ? TUTOR.cppCompare(tutorRun.cpp, ex.expected, input.value) : tutorRun.reader.compare(TUTOR.probe(ex.expected), TUTOR.probe(input.value));
    if (res.same) {
      const learned = [];
      for (const c of ex.cards) { const was = known(c); tutor.practised[c] = (tutor.practised[c] || 0) + 1; if (!was && known(c)) learned.push(cardOf(c).title); }
      saveTutor();
      out.className = 'tip-result ok';
      out.innerHTML = `✓ Exactly right: ${name} reads your line the same way.` + (learned.length ? ` You know this one now: ${learned.map(withCode).join(', ')}. Its notes will step back.` : '');
      renderExplain();
    } else {
      out.className = 'tip-result no';
      const why = !cpp && res.error && (res.error.match(/: (.*)\)\.$/) || [])[1];   // "…can't be read (line 1: invalid syntax)."
      out.innerHTML = res.error ? `${name} can't read that yet${why ? ` (${escHtml(why)})` : ''}. Check the brackets, the quotes and ${cpp ? 'the <code>;</code>' : 'any <code>:</code>'} at the end.`
        : `Not quite: ${name} reads your line differently. Try again, or press Show me.`;
    }
    placeTip();
  }
  const refocus = () => (tip.dataset.pane === 'code' ? pycode.focus() : ta.focus());
  tip.addEventListener('click', (e) => {
    const act = (e.target.closest('[data-act]') || {}).dataset;
    if (!act) return;
    if (act.act === 'close') { refocus(); hideTip(); }
    else if (act.act === 'more') { tip.querySelector('.tip-more').hidden = false; e.target.closest('[data-act]').remove(); placeTip(); }
    else if (act.act === 'check') checkExercise();
    else if (act.act === 'show') {
      const ex = tutorRun.exercise, out = tip.querySelector('.tip-result');
      out.hidden = false; out.className = 'tip-result';
      out.innerHTML = ex.kind === 'say' ? `The sentence is: <code class="tip-code">${escHtml(ex.sentence)}</code>` : `The line is: <code class="tip-code">${hlCode(ex.lang, ex.expected)}</code>`;
      placeTip();
    }
  });
  tip.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.classList.contains('tip-in')) { e.preventDefault(); checkExercise(); }
    if (e.key === 'Escape') { e.stopPropagation(); refocus(); hideTip(); }
  });

  /* When writing pauses: a note for a habit met for the first time (a sentence habit in the sentences, the
   * language's own in the code), and in the code, now and then a line to write yourself. */
  function tutorSoon(delay = 1400) {
    clearTimeout(tutorRun.timer);
    if (tutor.on) tutorRun.timer = setTimeout(tutorCheck, delay);
  }
  function tutorCheck() {
    if (!tutor.on || mode !== 'write' || !tip.hidden || document.querySelector('.modal:not([hidden])') || !$('gloss').hidden || !isSentences(activeSec())) return;
    const sec = activeSec();
    if (pane === 'code' && codeIdx >= 0) {
      const lang = tutorLang(sec), r = secResult(sec.id);
      if (!lang || !r || !r.lines[codeIdx]) return;
      if (!tutorReady(lang)) return loadTutorReader(lang);
      const cards = cardsForCode(sec, codeIdx);
      const fresh = cards.find(c => !tutor.seen[c]);
      if (fresh) return showNote({ pane: 'code', line: codeIdx }, fresh);
      const src = r.lines[codeIdx].src, key = sec.id + ':' + (sec.text.split('\n')[src] || '').trim();
      if (src >= 0 && cards.some(c => !known(c)) && !tutorRun.offered.has(key) && Date.now() - tutorRun.lastOffer > 45000 && exerciseFor(sec, src)) {
        tutorRun.offered.add(key);
        tutorRun.lastOffer = Date.now();
        showExercise(src);
      }
      return;
    }
    const lines = ta.value.split('\n');
    let li = caretLine();
    if (!(lines[li] || '').trim() && li > 0) li -= 1;   // just pressed Enter: the line just written
    const fresh = sayCards(sec, lines[li] || '').find(c => !tutor.seen[c]);
    if (fresh) showNote({ pane: 'say', line: li }, fresh);
  }

  /* A known habit, written as the real line: the sentence becomes a python: (or c++:) line, checked to make
   * exactly the same program. */
  function writeAsCode(li) {
    const sec = activeSec(), lang = tutorLang(sec), code = exerciseFor(sec, li), before = secResult(sec.id) && secResult(sec.id).text;
    if (!code || !tutorReady(lang)) return;
    const lines = ta.value.split('\n'), original = lines[li];
    const start = lines.slice(0, li).reduce((n, l) => n + l.length + 1, 0);
    insertText(original.match(/^\s*/)[0] + (lang === 'cpp' ? 'c++: ' : isTs(lang) ? lang + ': ' : 'python: ') + code, start, start + original.length);
    compile();
    const after = secResult(sec.id);
    const same = after && !after.info[li].errs.length && (lang === 'cpp' ? TUTOR.cppSameProgram(tutorRun.cpp, before, after.text) : isTs(lang) ? TUTOR.tsSameProgram(tutorRun.ts, before, after.text, lang) : tutorRun.reader.compare(before, after.text).same);
    if (!same) {   // (it would lose an import or #include the sentence brought in, or the end of a block): put the sentence back
      insertText(original, start, start + ta.value.split('\n')[li].length);
      tLine(`That line needs something the sentence brings along (${lang === 'cpp' ? 'an #include, or the end of its block' : 'an import'}, say), so it stays a sentence for now.`, 't-sys');
      compile();
      return;
    }
    tLine(`Line ${li + 1} is now written in ${LANG_NAME[lang]}, by you: ${code}`, 't-ok');
    refreshAll();
  }

  /* ------------------------------------------------------------------ */
  /* Full screen: the sentences, the code or the terminal fill the work  */
  /* area; the same button, or Esc, brings the others back.              */
  /* ------------------------------------------------------------------ */

  let maxed = '';
  function setMax(which) {
    maxed = maxed === which ? '' : which;
    if (maxed === 'term') setDock('term', true);
    const ws = document.querySelector('.workspace');
    ws.classList.remove('max-say', 'max-code', 'max-term', 'max-unity');
    if (maxed) ws.classList.add('max-' + maxed);
    document.querySelectorAll('.max-btn').forEach(b => {
      const on = b.dataset.max === maxed;
      b.setAttribute('aria-pressed', String(on));
      b.title = (on ? 'Back to all the windows' : 'Full screen: ' + b.getAttribute('aria-label').replace(/^Full screen: /, '')) + ' (Esc)';
    });
    measure(); syncScroll(); placeTip();
    if (maxed === 'term') termIn.focus(); else if (maxed === 'say') ta.focus(); else if (maxed === 'code') pycode.focus(); else if (maxed === 'unity') { $('uTa').focus(); uSync(); }
  }
  document.addEventListener('click', (e) => { const b = e.target.closest('.max-btn'); if (b) setMax(b.dataset.max); });

  /* ------------------------------------------------------------------ */
  /* Room to work: the help strip and the terminal fold away, and the    */
  /* terminal's height can be dragged. Remembered for next time.         */
  /* ------------------------------------------------------------------ */

  const LAYOUT_KEY = 'intuicode.layout.v1';
  const layout = Object.assign({ help: false, term: true, termRow: 0, webRow: 0, unityRow: 0, editCol: 0, dd: false, predict: false, partsBy: 'type', sideView: 'files' }, store.get(LAYOUT_KEY, {}));
  // the help strip starts minimised, its suggestions beside Problems instead: once, for a window that had it open
  if (!layout.helpMin) { layout.help = false; layout.helpMin = 1; store.set(LAYOUT_KEY, layout); }
  // Project Link and Predictive Mode take turns: predictions popping up while you click around a running page get in the way
  if (layout.link === undefined) layout.link = !layout.predict;
  if (layout.link && layout.predict) layout.predict = false;
  const ROW_PROP = { termRow: '--term-row', webRow: '--web-row', unityRow: '--unity-row' };   // the terminal's height in each layout
  function applyLayout() {
    const work = $('work'), hb = $('btnHelpDock'), tb = $('btnTermDock');
    $('explainWrap').classList.toggle('shut', !layout.help);
    hb.setAttribute('aria-expanded', String(layout.help));
    hb.querySelector('span').textContent = layout.help ? 'Hide explanation' : 'Show explanation';
    hb.title = layout.help ? 'Hide the explanation under the windows, for more room (its suggestions show beside Problems)' : 'Show the explanation: what the line you\'re on says, and what it makes';
    work.classList.toggle('term-shut', !layout.term);
    tb.setAttribute('aria-expanded', String(layout.term));
    tb.title = layout.term ? 'Hide the terminal, for more room' : 'Show the terminal';
    tb.setAttribute('aria-label', tb.title);
    for (const [key, prop] of Object.entries(ROW_PROP)) {
      if (layout[key]) work.style.setProperty(prop, layout[key] + 'px'); else work.style.removeProperty(prop);
    }
    if (layout.editCol) work.style.setProperty('--edit-col', layout.editCol + 'px'); else work.style.removeProperty('--edit-col');
    measure(); syncScroll(); placeTip(); renderHelpSide();
  }
  /* The help strip minimised: what it suggests for the line you're on (what comes next, fixes that work, the
     closest sentences, what goes in a ‹blank›, the tutor's tips) shows beside Problems instead, its buttons
     doing the same. Copied from the strip each time the strip changes, so the two never differ. */
  const HELP_BITS = '.ex-next, .ex-fix, .ex-close, .ex-fill, .ex-tutor';
  function renderHelpSide() {
    const bits = layout.help ? [] : [...$('explain').querySelectorAll(HELP_BITS)].filter(el => !el.parentElement.closest(HELP_BITS));
    $('helpSide').replaceChildren(...bits.map(el => el.cloneNode(true)));
    $('helpSideWrap').hidden = !bits.length;
  }
  new MutationObserver(renderHelpSide).observe($('explain'), { childList: true, subtree: true, characterData: true });
  $('btnHelpOpen').addEventListener('click', () => setDock('help', true));
  function setDock(which, open) {
    if (which === 'term' && open) $('tabTerm').classList.remove('unread');
    if (layout[which] === open) return;
    layout[which] = open;
    store.set(LAYOUT_KEY, layout);
    applyLayout();
  }
  $('btnHelpDock').addEventListener('click', () => setDock('help', !layout.help));
  $('btnTermDock').addEventListener('click', () => setDock('term', !layout.term));

  const grip = $('termGrip');
  const rowKey = () => ($('work').classList.contains('web') ? 'webRow' : $('work').classList.contains('unity') ? 'unityRow' : 'termRow');
  function setTermHeight(h) {
    const r = $('work').getBoundingClientRect(), key = rowKey();
    layout[key] = Math.round(Math.min(Math.max(h, 90), Math.max(r.height - 170, 90)));
    $('work').style.setProperty(ROW_PROP[key], layout[key] + 'px');
    placeTip();
  }
  grip.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    grip.setPointerCapture(e.pointerId);
    document.body.classList.add('resizing');   // the preview frame mustn't swallow the drag
    const move = (ev) => setTermHeight($('work').getBoundingClientRect().bottom - ev.clientY);
    const up = () => {
      document.body.classList.remove('resizing');
      grip.removeEventListener('pointermove', move); grip.removeEventListener('pointerup', up); grip.removeEventListener('pointercancel', up);
      store.set(LAYOUT_KEY, layout); measure(); syncScroll();
    };
    grip.addEventListener('pointermove', move); grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
  });
  grip.addEventListener('dblclick', () => { layout[rowKey()] = 0; store.set(LAYOUT_KEY, layout); applyLayout(); });
  grip.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    setTermHeight($('term').getBoundingClientRect().height + (e.key === 'ArrowUp' ? 24 : -24));
    store.set(LAYOUT_KEY, layout);
  });

  /* ------------------------------------------------------------------ */
  /* Drop down: under every value in the sentences (a number, a colour,  */
  /* a CSS word) a small box. − and + nudge it; ▾ lists the values       */
  /* usually chosen in that spot, each said in plain words. The lines    */
  /* grow taller to make room, so nothing covers the text.               */
  /* ------------------------------------------------------------------ */

  const VALUES = window.IntuiValues;
  const ddMenu = $('ddMenu');
  let ddVals = [], ddHold = null, ddOpen = null;
  const ddInfo = new Map();   // "lang|line|start" -> what the value is (cleared when it grows)
  /* The pane the boxes are in: Split Mode's sentences, or Unity, where the green parts are sentences and the rest is
     code. `read(line)` gives a line as VALUES reads it: a line of code goes in as the exact line it is in the
     file ("css: …"), `shift` characters longer than what's on the screen. */
  const lineStartOf = (line) => { const ls = ta.value.split('\n'); let p = 0; for (let i = 0; i < line && i < ls.length; i++) p += ls[i].length + 1; return p; };
  const DD_RAW = { python: 'python: ', html: 'html: ', css: 'css: ', js: 'js: ', ts: 'js: ', tsx: 'js: ', cpp: 'c++: ', arduino: 'c++: ' };
  const DD_SPLIT = {
    ta, hl, wrap: codewrap, layer: $('ddLayer'), line0: () => PAD_T, lineH: () => LH,
    on: () => isSentences(activeSec()), lang: () => glossLang(activeSec()),
    read: (line, lines) => ({ text: lines[line], shift: 0 }),
    masked: () => { const m = $('bandMask'); return m.hidden ? -1 : +m.dataset.line; },   // never give away a tutor exercise
    rects: () => { const at = hlRanges(hl), starts = []; let p = 0; for (const l of ta.value.split('\n')) { starts.push(p); p += l.length + 1; } return (line, a, b) => at(starts[line] + a, starts[line] + b); },
    put: (text, from, to) => { if (ta.readOnly) return; insertText(text, from, to); typingLine = -1; afterCaretMove(true); },   // (not mid-typing: say straight away if the new value is a problem)
  };
  const DD_UNITY = {
    ta: $('uTa'), hl: $('uHl'), wrap: $('uWrap'), layer: $('uDdLayer'),
    line0: () => parseFloat(getComputedStyle($('uTa')).paddingTop) || 12, lineH: () => parseFloat(getComputedStyle($('uTa')).lineHeight) || 22,
    on: () => { const sec = uSec(); return !!sec && !isIntent(sec) && !!ddCodeAs(sec); },
    lang: () => { const sec = uSec(); return unity.lang ? glossLang(sec) : ddCodeAs(sec).lang; },
    read: (line, lines) => {
      const text = lines[line];
      if (text == null || (unity.lang && uRegionAt(line) >= 0)) return { text, shift: 0 };
      const as = ddCodeAs(uSec());
      return as.comment && text.trim().startsWith(as.comment) ? { text: '', shift: 0 } : { text: as.raw + text, shift: as.raw.length };
    },
    masked: () => -1,
    rects: () => { const rows = $('uHl').querySelectorAll('.ul'); return (line, a, b) => (rows[line] ? hlRanges(rows[line])(a, b) : null); },
    put: (text, from, to) => uPut(text, from, to),
  };
  /* How a file's lines of code are read for their values: as its own language, or (one with no sentences) as the
     one whose comments look the same. Words, tables of text and notes have no values to choose. */
  function ddCodeAs(sec) {
    if (DD_RAW[sec.lang]) return { raw: DD_RAW[sec.lang], lang: glossLang(sec) };
    const l = LANGS.byId(sec.lang);
    if (!l || (l.write !== 'code' && !/^(?:json|yaml|toml)$/.test(sec.lang))) return null;
    return l.comment === '#' ? { raw: DD_RAW.python, lang: 'python', comment: '#' } : { raw: DD_RAW.js, lang: 'js', comment: l.comment };
  }
  const ddPane = () => (mode === 'unity' ? DD_UNITY : DD_SPLIT);
  const ddOn = (p = ddPane()) => !!(layout.dd && VALUES && p.on());
  function infoOf(lang, text, v) {
    const k = `${lang}|${text}|${v.start}`;
    if (!ddInfo.has(k)) { if (ddInfo.size > 3000) ddInfo.clear(); try { ddInfo.set(k, VALUES.explain(text, v, lang)); } catch (e) { console.error(e); ddInfo.set(k, null); } }
    return ddInfo.get(k);
  }
  const stepWords = (info) => (info && info.step === 'colour' ? ['Darker', 'Lighter'] : info && info.step === 'cycle' ? ['The one before', 'The next one'] : ['Less', 'More']);

  function applyDropDown() {
    const on = !!layout.dd;
    for (const id of ['btnDropDown', 'uDropDown']) $(id).setAttribute('aria-pressed', String(on));
    for (const id of ['editor', 'uEditor']) $(id).classList.toggle('dd', on);
    closeDdMenu();
    measure(); syncScroll();
    if (mode === 'unity' && UNITY) uSync();
  }
  function setDropDown(on) { layout.dd = on; store.set(LAYOUT_KEY, layout); applyDropDown(); ddPane().ta.focus({ preventScroll: true }); }
  for (const id of ['btnDropDown', 'uDropDown']) $(id).addEventListener('click', () => setDropDown(!layout.dd));

  /* Text offsets in the highlighted copy of the sentences (its text is the same), for exact positions. */
  function hlRanges(el) {
    const nodes = [], walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let pos = 0;
    for (let n; (n = walk.nextNode());) { nodes.push({ pos, n }); pos += n.data.length; }
    const find = (off, atEnd) => {
      let lo = 0, hi = nodes.length - 1;
      while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (nodes[mid].pos < off || (!atEnd && nodes[mid].pos === off)) lo = mid; else hi = mid - 1; }
      return nodes[lo];
    };
    return (from, to) => {
      if (!nodes.length) return null;
      const a = find(from, false), b = find(to, true), r = document.createRange();
      r.setStart(a.n, Math.min(from - a.pos, a.n.data.length)); r.setEnd(b.n, Math.min(to - b.pos, b.n.data.length));
      return r.getBoundingClientRect();
    };
  }

  /* The boxes, for the lines in view. */
  function renderValues() {
    const p = ddPane(), ddLayer = p.layer;
    if (!ddOn(p)) { if (ddLayer.firstChild) ddLayer.textContent = ''; ddVals = []; return; }
    const lang = p.lang(), lines = p.ta.value.split('\n'), base = p.wrap.getBoundingClientRect(), lh = p.lineH();
    const first = Math.max(0, Math.floor((p.ta.scrollTop - p.line0()) / lh) - 1), last = Math.min(lines.length - 1, Math.ceil((p.ta.scrollTop + p.ta.clientHeight) / lh) + 1);
    const masked = p.masked(), rectOf = p.rects();
    const html = [];
    ddVals = [];
    for (let li = first; li <= last; li++) {
      const { text, shift } = p.read(li, lines);
      if (li !== masked && /\d|#|[a-z]/i.test(text)) {
        let right = -Infinity;
        VALUES.scan(text, lang).forEach((v, idx) => {
          const r = v.start < shift ? null : rectOf(li, v.start - shift, v.end - shift);
          if (!r || !r.width) return;
          const info = infoOf(lang, text, v), k = ddVals.push({ line: li, idx }) - 1;
          const x = r.left - base.left, y = r.top - base.top;
          const can = !!(info && info.step != null), colour = info && info.colour && VALUES.toHex(v.text);
          const w = colour ? 54 : 45, left = Math.max(Math.max(x + r.width / 2 - w / 2, right + 3), 2);
          right = left + w;
          const [less, more] = stepWords(info), title = info ? info.title : 'A value';
          html.push(`<div class="dd-val" style="left:${(x - 2).toFixed(1)}px;top:${(y - 1).toFixed(1)}px;width:${(r.width + 4).toFixed(1)}px;height:${(r.height + 2).toFixed(1)}px"></div>`
            + `<div class="dd-ctl" data-k="${k}" style="left:${left.toFixed(1)}px;top:${(y + r.height + 1).toFixed(1)}px">`
            + (colour ? `<span class="dd-chip" style="background:${colour}"></span>` : '')
            + `<button type="button" tabindex="-1" class="dd-less" ${can ? '' : 'disabled '}title="${escHtml(less + ': ' + title)}" aria-label="${escHtml(less)}">−</button>`
            + `<button type="button" tabindex="-1" class="dd-open" title="${escHtml(title + ': the usual values')}" aria-label="${escHtml(title + ': the usual values')}"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`
            + `<button type="button" tabindex="-1" class="dd-more" ${can ? '' : 'disabled '}title="${escHtml(more + ': ' + title)}" aria-label="${escHtml(more)}">+</button></div>`);
        });
      }
    }
    ddLayer.innerHTML = html.join('');
    if (ddOpen) ddLayer.querySelectorAll('.dd-ctl').forEach(c => { const d = ddVals[+c.dataset.k]; c.classList.toggle('open', d.line === ddOpen.line && d.idx === ddOpen.idx); });
  }

  /* The value now at (line, idx), and the sentence it's in. */
  function valueAt(line, idx) {
    const p = ddPane(), lines = p.ta.value.split('\n');
    if (lines[line] == null || !ddOn(p)) return null;
    const { text, shift } = p.read(line, lines), lang = p.lang(), v = VALUES.scan(text, lang)[idx];
    return v ? { text, lang, v, info: infoOf(lang, text, v), at: lines.slice(0, line).reduce((n, l) => n + l.length + 1, 0) + v.start - shift, box: p.rects()(line, v.start - shift, v.end - shift) } : null;
  }
  /* Put a new value in, as typing would (Ctrl+Z takes it back). */
  function putValue(line, idx, next) {
    const cur = valueAt(line, idx);
    if (!cur || next == null || next === cur.v.text) return;
    ddPane().put(String(next), cur.at, cur.at + cur.v.text.length);
  }
  function nudge(line, idx, dir) {
    const cur = valueAt(line, idx);
    if (cur && cur.info && cur.info.step != null) putValue(line, idx, VALUES.step(cur.text, cur.v, dir, cur.info));
  }
  function holdStop() { clearTimeout(ddHold); ddHold = null; }
  for (const el of [DD_SPLIT.layer, DD_UNITY.layer]) el.addEventListener('mousedown', (e) => e.preventDefault());   // the text keeps the keyboard
  for (const el of [DD_SPLIT.layer, DD_UNITY.layer]) el.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button'), c = b && b.closest('.dd-ctl');
    if (!b || b.disabled || !c) return;
    e.preventDefault();
    const { line, idx } = ddVals[+c.dataset.k];
    if (b.classList.contains('dd-open')) return ddOpen && ddOpen.line === line && ddOpen.idx === idx ? closeDdMenu() : openDdMenu(line, idx);
    closeDdMenu();
    const dir = b.classList.contains('dd-more') ? 1 : -1;
    nudge(line, idx, dir);
    holdStop();   // held down: again and again, until it's let go
    ddHold = setTimeout(function again() { nudge(line, idx, dir); ddHold = setTimeout(again, 70); }, 420);
  });
  document.addEventListener('pointerup', holdStop);
  document.addEventListener('pointercancel', holdStop);
  window.addEventListener('blur', holdStop);

  /* ▾: the usual values for this spot. */
  function openDdMenu(line, idx) {
    const cur = valueAt(line, idx);
    if (!cur || !cur.info || !cur.box) return closeDdMenu();
    const { v, info } = cur, opts = info.options || [];
    ddOpen = { line, idx, sel: info.current >= 0 ? info.current : 0, colour: !!info.colour, opts };
    const row = (o, i) => `<li role="option" id="ddo${i}" data-o="${i}" aria-selected="${i === ddOpen.sel}"${i === info.current ? ' class="now"' : ''}><span class="dd-v">${escHtml(o.text)}</span><span class="dd-l">${escHtml(o.label || '')}</span></li>`;
    const sw = (o, i) => `<button type="button" role="option" id="ddo${i}" class="dd-swatch" data-o="${i}" aria-selected="${i === ddOpen.sel}" style="background:${escHtml(o.swatch || VALUES.toHex(o.text) || o.text)}" title="${escHtml(o.text + (o.label ? ' · ' + o.label : ''))}" aria-label="${escHtml(o.text + (o.label ? ', ' + o.label : ''))}"></button>`;
    ddMenu.innerHTML = `<div class="dd-h"><b>${escHtml(info.title)}</b><code>${escHtml(v.text)}</code></div>
      ${info.about ? `<p class="dd-about">${withCode(info.about)}</p>` : ''}
      ${info.colour
        ? `<div class="dd-sw" role="listbox" aria-label="Colours">${opts.map(sw).join('')}</div><p class="dd-swname" id="ddSwName"></p>
           <label class="dd-any">Any colour: <input type="color" id="ddColour" value="${escHtml(VALUES.toHex(v.text) || '#000000')}"></label>`
        : `<ul class="dd-list" role="listbox" aria-label="${escHtml(info.title)}">${opts.map(row).join('')}</ul>`}
      <p class="dd-foot">${info.step != null ? '− and + nudge it. ' : ''}<kbd>↑</kbd> <kbd>↓</kbd> then <kbd>Enter</kbd> to choose, <kbd>Esc</kbd> to close.</p>`;
    ddMenu.hidden = false;
    markDd();
    // under the value (or above it, if there's no room below), kept on screen
    const r = cur.box, m = ddMenu.getBoundingClientRect();
    let top = r.bottom + 18;
    if (top + m.height > innerHeight - 8) top = Math.max(8, r.top - m.height - 6);
    ddMenu.style.left = Math.max(8, Math.min(r.left - 12, innerWidth - m.width - 8)) + 'px';
    ddMenu.style.top = top + 'px';
    ddMenu.focus({ preventScroll: true });
    renderValues();
  }
  function markDd() {
    ddMenu.querySelectorAll('[data-o]').forEach(el => el.setAttribute('aria-selected', String(+el.dataset.o === ddOpen.sel)));
    const el = $('ddo' + ddOpen.sel);
    if (el) { el.scrollIntoView({ block: 'nearest' }); ddMenu.setAttribute('aria-activedescendant', el.id); }
    const o = ddOpen.opts[ddOpen.sel], name = $('ddSwName');
    if (name) name.textContent = o ? o.text + (o.label ? ' · ' + o.label : '') : '';
  }
  function closeDdMenu(back) {
    if (ddMenu.hidden && !ddOpen) return;
    ddMenu.hidden = true; ddOpen = null;
    ddPane().layer.querySelectorAll('.dd-ctl.open').forEach(c => c.classList.remove('open'));
    if (back) ddPane().ta.focus({ preventScroll: true });
  }
  function chooseDd(i) {
    const o = ddOpen && ddOpen.opts[i];
    if (!o) return;
    const { line, idx } = ddOpen;
    closeDdMenu(true);
    putValue(line, idx, o.text);
  }
  ddMenu.addEventListener('click', (e) => { const o = e.target.closest('[data-o]'); if (o) chooseDd(+o.dataset.o); });
  ddMenu.addEventListener('mouseover', (e) => { const o = e.target.closest('[data-o]'); if (o && ddOpen && +o.dataset.o !== ddOpen.sel) { ddOpen.sel = +o.dataset.o; markDd(); } });
  ddMenu.addEventListener('change', (e) => {
    if (e.target.id !== 'ddColour' || !ddOpen) return;
    const { line, idx } = ddOpen, cur = valueAt(line, idx), hex = e.target.value;
    closeDdMenu(true);
    putValue(line, idx, cur && /^#[0-9A-F]+$/.test(cur.v.text) ? hex.toUpperCase() : hex);
  });
  ddMenu.addEventListener('keydown', (e) => {
    if (!ddOpen) return;
    const n = ddOpen.opts.length, across = ddOpen.colour ? 8 : 1;
    const go = { ArrowDown: across, ArrowUp: -across, ArrowRight: ddOpen.colour ? 1 : 0, ArrowLeft: ddOpen.colour ? -1 : 0 }[e.key];
    if (go) { e.preventDefault(); ddOpen.sel = Math.min(n - 1, Math.max(0, ddOpen.sel + go)); markDd(); return; }
    if (e.key === 'Enter' && e.target.id !== 'ddColour') { e.preventDefault(); chooseDd(ddOpen.sel); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeDdMenu(true); return; }
    if (e.key === 'Tab') closeDdMenu(true);
  });
  document.addEventListener('pointerdown', (e) => { if (!ddMenu.hidden && !ddMenu.contains(e.target) && !e.target.closest('.dd-ctl')) closeDdMenu(); });
  /* Alt+↓: the list for the value at the cursor (or the nearest on its line). */
  function openDdAtCaret() {
    const p = ddPane(), lines = p.ta.value.split('\n'), before = p.ta.value.slice(0, p.ta.selectionStart).split('\n'), line = before.length - 1;
    const { text, shift } = p.read(line, lines), col = before[line].length + shift;
    const vals = VALUES.scan(text, p.lang());
    if (!vals.length) return false;
    let idx = vals.findIndex(v => col >= v.start && col <= v.end);
    if (idx < 0) idx = vals.findIndex(v => v.start > col);
    if (idx < 0) idx = vals.length - 1;
    openDdMenu(line, idx);
    return true;
  }

  /* ------------------------------------------------------------------ */
  /* Ctrl+H: the words in a selection (or the section the cursor is in),  */
  /* explained, for the side you're working in. In the code, its terms;  */
  /* in the sentences, only the words that aren't everyday English, and  */
  /* when there are none, the shapes those sentences follow instead.     */
  /* ------------------------------------------------------------------ */

  const gloss = $('gloss');
  const glossState = { lang: '', entries: [], view: null };
  /* A line, and if it opens a block, the lines indented under it. */
  function sectionAround(lines, li) {
    const ind = (l) => l.match(/^\s*/)[0].length;
    const base = ind(lines[li] || '');
    let end = li;
    while (end + 1 < lines.length && (!lines[end + 1].trim() || ind(lines[end + 1]) > base)) end++;
    while (end > li && !lines[end].trim()) end--;
    return lines.slice(li, end + 1).join('\n');
  }
  function openGlossary(term) {
    if (mode !== 'write') return;
    const sec = activeSec(), r = secResult(sec.id);
    const code = pane === 'code' && codeIdx >= 0 && r;
    let text;
    if (code) {
      const sel = window.getSelection();
      const picked = sel && !sel.isCollapsed && pycode.contains(sel.anchorNode) ? sel.toString() : '';
      text = picked.trim() ? picked : sectionAround(r.lines.map(o => o.text), codeIdx);
    } else {
      const picked = ta.value.slice(ta.selectionStart, ta.selectionEnd);
      text = picked.trim() ? picked : sectionAround(ta.value.split('\n'), caretLine());
    }
    glossState.lang = code ? glossLang(sec) : 'say';
    glossState.side = code ? 'code' : 'say';
    glossState.text = text;
    glossState.entries = code ? GLOSS.find(glossState.lang, text) : GLOSS.find('say', text, { pack: packOf(sec) });
    if (term) {
      const e = GLOSS.get(glossState.lang, term) || GLOSS.get(glossLang(sec), term);
      if (e) glossState.entries = [e, ...glossState.entries.filter(x => x !== e)];
    }
    gloss.hidden = false;
    renderGlossary();
    placeGlossary();
    requestAnimationFrame(placeGlossary);
  }
  function closeGlossary() { gloss.hidden = true; (glossState.side === 'code' ? pycode : ta).focus(); }
  const glossEntry = (e) => `<article class="gl-entry" data-t="${escHtml(e.t)}">
      <h4><code>${escHtml(e.t)}</code><span class="gl-kind">${escHtml(e.k || '')}</span></h4>
      <p>${withCode(e.s)}</p>
      ${e.eg ? `<pre class="gl-eg">${e.lang === 'say' ? escHtml(e.eg) : hlCode(e.lang === 'arduino' ? 'cpp' : e.lang, e.eg)}</pre>` : ''}
      ${GLOSS.related(e).length ? `<p class="gl-see"><span class="dim">Related</span> ${GLOSS.related(e).map(x => `<button type="button" class="gl-chip" data-see="${escHtml(x.t)}" data-lang="${escHtml(x.lang)}">${escHtml(x.t)}</button>`).join('')}</p>` : ''}
    </article>`;
  /* The sentence shapes behind some sentences: the templates they fit, and others in the same family. */
  function shapesHtml(sec, text) {
    const PK = packFor(sec);
    const fits = [...new Set(text.split('\n').map(l => matchShape(sec, l)).filter(Boolean).map(m => m.t))];
    const groups = [...new Set(fits.map(t => t.group))];
    const pool = PK.templates.filter(PK.filter);
    const shown = groups.length ? groups : [...new Set(pool.map(t => t.group))].slice(0, 2);
    return shown.map(g => {
      const list = pool.filter(t => t.group === g);
      return `<section class="gl-shapes"><h4>${escHtml(g)}</h4><ul>${list.map(t => `<li class="${fits.includes(t) ? 'here' : ''}"><code class="gl-pat">${escHtml(t.pattern).replace(/‹[^›]*›|…/g, (p) => `<span class="ex-slot">${p}</span>`)}</code><code class="gl-py">${hlCode(secLang(sec), t.py)}</code>${t.tip ? `<span class="gl-tip">${withCode(t.tip)}</span>` : ''}</li>`).join('')}</ul></section>`;
    }).join('');
  }
  function renderGlossary(search) {
    const sec = activeSec(), side = glossState.side;
    const list = search != null
      ? GLOSS.all(glossState.lang).filter(e => (e.t + ' ' + (e.m || []).join(' ')).toLowerCase().includes(search.toLowerCase())).slice(0, 30)
      : glossState.entries;
    const title = side === 'code' ? `Terms · ${tutorSays(sec)}` : 'Words · Sentences';
    $('glossTitle').textContent = title;
    let body;
    if (search != null) body = list.length ? list.map(glossEntry).join('') : `<p class="gl-none">Nothing called "${escHtml(search)}" in the ${side === 'code' ? escHtml(tutorSays(sec)) : 'sentence'} glossary.</p>`;
    else if (side === 'code') body = list.length ? list.map(glossEntry).join('') : '<p class="gl-none">Nothing here needs defining: it\'s your own names and values. Look a term up above.</p>';
    else body = (list.length ? list.map(glossEntry).join('') + `<h3 class="gl-h">The shapes here</h3>` : `<p class="gl-lead">These are everyday words, so here are the shapes the sentences follow, with others in the same family. The marked ones are used here.</p>`) + shapesHtml(sec, glossState.text);
    $('glossBody').innerHTML = body;
    $('glossBody').scrollTop = 0;
  }
  /* Beside the side it's about, near the top. */
  function placeGlossary() {
    const host = (glossState.side === 'code' ? document.querySelector('.pane-py') : document.querySelector('.pane-say')).getBoundingClientRect();
    const w = gloss.offsetWidth || 460;
    const left = glossState.side === 'code' ? host.left - w - 10 : host.right + 10;
    gloss.style.left = Math.round(Math.max(8, Math.min(left, window.innerWidth - w - 8))) + 'px';
    gloss.style.top = Math.round(Math.max(56, host.top + 8)) + 'px';
  }
  gloss.addEventListener('click', (e) => {
    if (e.target.closest('#glossClose')) return closeGlossary();
    const chip = e.target.closest('[data-see]');
    if (chip) {
      const e2 = GLOSS.get(chip.dataset.lang, chip.dataset.see);
      if (!e2) return;
      $('glossSearch').value = '';
      const at = glossState.entries.indexOf(e2);
      if (at < 0) glossState.entries.splice(glossState.entries.indexOf(glossState.entries.find(x => x.t === chip.closest('.gl-entry').dataset.t)) + 1, 0, e2);
      renderGlossary();
      const el = [...$('glossBody').querySelectorAll('.gl-entry')].find(x => x.dataset.t === e2.t);
      if (el) { el.scrollIntoView({ block: 'nearest' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 900); }
    }
  });
  $('glossSearch').addEventListener('input', (e) => renderGlossary(e.target.value.trim() ? e.target.value.trim() : undefined));
  gloss.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeGlossary(); } });
  // the window can be moved by its title
  $('glossHead').addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    const r = gloss.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    const move = (m) => { gloss.style.left = Math.max(0, Math.min(m.clientX - dx, window.innerWidth - 60)) + 'px'; gloss.style.top = Math.max(0, Math.min(m.clientY - dy, window.innerHeight - 40)) + 'px'; };
    const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  });

  /* ------------------------------------------------------------------ */
  /* Terminal and running                                                */
  /* ------------------------------------------------------------------ */

  const termLog = $('termLog'), termIn = $('termIn'), termBody = $('termBody'), termPrompt = $('termPrompt');
  let session = null, asking = false;
  const history = []; let histPos = 0;

  function tWrite(text, cls) {
    if (!text) return;
    const span = document.createElement('span');
    if (cls) span.className = cls;
    span.textContent = text;
    termLog.appendChild(span);
    termBody.scrollTop = termBody.scrollHeight;
    if (!layout.term) $('tabTerm').classList.add('unread');   // folded away: a dot says there's something new
  }
  function tLine(text, cls) {
    const last = termLog.lastChild;
    if (last && !/\n$/.test(last.textContent)) tWrite('\n');
    tWrite((cls === 't-err' || cls === 't-ok' || cls === 't-sys' ? text.replace(/`/g, '') : text) + '\n', cls);
  }
  function tLink(label, sec, line) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 't-link'; b.textContent = label;
    b.addEventListener('click', () => openSection(sec, line));
    termLog.appendChild(b); tWrite('\n');
  }
  /* A problem found while running: a link to its sentence, which is also marked in the editor
   * (`keepFirst`: only if nothing is marked yet, for a list of compiler errors). */
  function pointAt(secId, line, msg, keepFirst) {
    const sec = project.sections.find(s => s.id === secId);
    if (!sec) return;
    if (!keepFirst || !runtimeMark) runtimeMark = { sec: secId, line, msg };
    tLink(`  Go to ${metaOf(sec).title}, line ${line + 1}: ${(sec.text.split('\n')[line] || '').trim()}`, secId, line);
    if (secId === project.active) { renderOverlay(); renderExplain(); }
  }
  function setStatus(text, cls) { const el = $('pyStatus'); el.textContent = text; el.className = 'py-status' + (cls ? ' ' + cls : ''); }
  function setAsking(on) {
    asking = on;
    termPrompt.textContent = on ? 'answer ›' : '❯';
    termPrompt.classList.toggle('asking', on);
    termIn.classList.toggle('asking', on);
    termIn.placeholder = on ? 'type your answer and press Enter' : 'type help, run, or any sentence or Python to try it';
    if (on) { setDock('term', true); termIn.focus({ preventScroll: true }); }
  }

  async function ensurePython() {
    if (Runner.ready) return true;
    setStatus('Loading Python…');
    try {
      const v = await Runner.ensure((s) => setStatus(s));
      setStatus(desk.python ? `Python ${desk.python[1]} (this computer)` : `Python ${v} ready`, 'ready');
      return true;
    } catch (e) {
      setStatus('Python unavailable', 'bad');
      tLine(`Python couldn't start here (${e.message}). Writing sentences still works: copy the code and run it with Python on your computer.`, 't-err');
      return false;
    }
  }

  function friendly(type, msg) {
    if (type === 'NameError') { const m = msg.match(/name '(\w+)'/); return `Python doesn't know ${m ? '`' + m[1] + '`' : 'a name'} at this point. Set it before this line runs, or check the spelling.`; }
    if (type === 'UnboundLocalError') return 'A tool used a name before setting it inside the tool. Pass the value in as an input instead.';
    if (type === 'ModuleNotFoundError') {
      const m = msg.match(/'([\w.]+)'/), pkg = m ? m[1].split('.')[0] : '…';
      // the desktop app running the computer's own Python
      if (desk.on && desk.python) return `This program needs the ${m ? m[1] : ''} toolkit, which isn't installed for this Python. ${desk.linux && !desk.venv ? `On Linux, give the project a Python of its own first: type $ python3 -m venv .venv, then $ pip install ${pkg}. Run uses it after that.` : `Type $ pip install ${pkg} to install it.`}`;
      return `This program needs the ${m ? m[1] : ''} toolkit, which isn't available in the browser. Run it on your computer after installing it (pip install ${pkg}).`;
    }
    if (type === 'TypeError') {
      if (/concatenate str|for \+: '(int|float)' and 'str'|for \+: 'str' and '(int|float)'/.test(msg)) return 'Text and a number were joined with "plus". Show them separated by "and", or turn the number into text with "as text".';
      if (/not supported between instances of '(str|int|float)' and '(str|int|float)'/.test(msg)) return 'Text was compared with a number. Answers from ask are text: use "ask for a number" instead.';
      if (/positional argument|required positional/.test(msg)) return 'A tool was given the wrong number of inputs.';
      if (/not callable/.test(msg)) return 'Something that isn\'t a tool was run like a tool.';
      if (/not subscriptable/.test(msg)) return 'Asked for "item … of" something that isn\'t a list or dictionary.';
      if (/can't multiply sequence/.test(msg)) return 'Text was multiplied by text. One side needs to be a number: try "as number".';
    }
    if (type === 'ValueError' && /invalid literal for int|could not convert string to float/.test(msg)) return 'Text that isn\'t a number was turned into a number. For example, someone typed letters when a number was asked for.';
    if (type === 'ValueError' && /list.remove/.test(msg)) return 'Tried to remove something that isn\'t in the list. Check with "if … is in …" first.';
    if (type === 'ZeroDivisionError') return 'The program divided by zero, which has no answer.';
    if (type === 'IndexError') return 'The program asked for a position the list doesn\'t have. Positions start at 0, so a list of 3 items has positions 0, 1 and 2.';
    if (type === 'KeyError') return 'That key isn\'t in the dictionary yet. Set it first.';
    if (type === 'AttributeError' && /has no attribute '(append|remove|sort)'/.test(msg)) return 'A list action was used on something that isn\'t a list.';
    if (type === 'RecursionError') return 'A tool kept running itself and never stopped.';
    if (type === 'SyntaxError') return 'Python couldn\'t read this line. If it is raw Python, check brackets, colons and quotes.';
    return '';
  }

  function locate(file, pyLine) {
    const sec = project.sections.find(s => s.lang === 'python' && (s.path === file || s.path.split('/').pop() === file));
    if (!sec || !pyLine) return null;
    const o = secResult(sec.id) && secResult(sec.id).lines[pyLine - 1];
    if (!o) return { sec: sec.id, line: null };
    return { sec: sec.id, line: o.src >= 0 ? o.src : null };
  }

  async function run() {
    setDock('term', true);   // Run shows what happens, even when the terminal was folded away
    // Run starts the project's start file, in its own way: a page in the preview, a program, a sketch on a board
    const st = startSec();
    // a Vite app (React) runs on its own dev server, whatever file it starts at
    const devHow = PRJ.devServerOf(project);
    if (devHow) return runDev(devHow);
    // only problems in the files that run stop a run (a half-written note or page doesn't stop the Python)
    const blocking = (langs) => { typingLine = -1; activeSec().text = ta.value; refreshAll(); closeAc(); renderProblems(); return project.sections.filter(s => langs.includes(s.lang)).reduce((n, s) => n + issues(s, 'errs'), 0); };
    if (WEB_ROLE[st.lang]) return runWebsite(true);
    showBottom('terminal');   // (a program runs in the terminal, even when the Preview shows its window's estimate)
    if (!isSentences(st)) {
      tLine(`This project starts at ${st.path} (${langName(st.lang)}), which IntuaCode doesn't run. To run another file, open its ⋯ menu in the Project list and choose "Start here".` + (writeOf(st) === 'code' && desk.on ? ' Its own tools can run it from the terminal, after $.' : ''), 't-sys');
      return;
    }
    if (st.lang === 'cpp' || st.lang === 'arduino') {
      if (blocking([st.lang])) { tLine('Can\'t run yet: fix the problems first (see Problems on the left).', 't-err'); return; }
      if (st.lang === 'arduino') {
        if (desk.on && desk.arduino) return runDesktopArduino();
        tLine(desk.on
          ? (desk.linux
            ? 'To check a sketch and put it on a board, IntuaCode uses arduino-cli, which wasn\'t found. Install arduino-cli itself (its install script puts it in ~/bin), or unpack the Arduino IDE 2 .zip into your home folder (the IDE\'s AppImage keeps its arduino-cli inside, out of reach), then restart IntuaCode. Until then, copy the code on the right into the Arduino IDE.'
            : 'To check a sketch and put it on a board, IntuaCode uses arduino-cli, which wasn\'t found. Install the Arduino IDE 2 (it includes arduino-cli) or arduino-cli itself, then restart IntuaCode. Until then, copy the code on the right into the Arduino IDE.')
          : 'A sketch runs on an Arduino board, not in the browser. In the IntuaCode desktop app (with the Arduino IDE or arduino-cli installed), Run checks the sketch and uploads it to a board plugged in by USB. Or copy the code on the right into the Arduino IDE.', 't-sys');
        return;
      }
      if (desk.on && desk.cpp) return runDesktopCpp();
      tLine(desk.on ? (desk.linux ? 'No C++ compiler was found on this computer. Install g++: type $ sudo apt install g++ (Ubuntu, Debian, Mint), $ sudo dnf install gcc-c++ (Fedora) or $ sudo pacman -S gcc (Arch). Then restart IntuaCode.' : 'No C++ compiler was found on this computer. On Windows, install Visual Studio Build Tools (free, with "Desktop development with C++"); on a Mac, run xcode-select --install; on Linux, install g++. Then restart IntuaCode.') : 'C++ has to be compiled into a program before it runs, and a browser has no C++ compiler. Use the IntuaCode desktop app (on Windows it uses Visual Studio\'s compiler; elsewhere g++ or clang++), or copy main.cpp into your own C++ setup.', 't-sys');
      return;
    }
    const errs = blocking(['python']);
    if (errs) {
      tLine(`Can't run yet: ${errs} problem${errs > 1 ? 's' : ''} to fix first.`, 't-err');
      for (const s of project.sections.filter(x => x.lang === 'python')) {
        secResult(s.id).info.forEach((inf, i) => inf.errs.forEach(e => tLink(`${metaOf(s).title}, line ${i + 1}: ${e.replace(/`/g, '')}`, s.id, i)));
      }
      return;
    }
    if (desk.on && desk.python) return runDesktopPython();
    if (!(await ensurePython())) return;
    // the Python files, and the notes and data beside them (so the program can open data.csv)
    const files = {}, py = project.sections.filter(s => s.lang === 'python');
    for (const s of project.sections) if (s.lang === 'python' || writeOf(s) === 'text') files[s.path] = codeOf(s);
    Runner.writeFiles(files);
    tLine(`▶ Running ${project.name} (${st.path}${py.length > 1 ? ' + ' + py.filter(s => s !== st).map(s => s.path).join(', ') : ''})`, 't-sys');
    session = { answers: [], shown: 0, seed: Math.floor(Math.random() * 1e9), modules: py.map(s => s.file), start: st.path };
    step();
  }

  function step() {
    let r;
    try { r = Runner.run(session.answers, session.seed, session.modules, session.start); }
    catch (e) { tLine('The Python engine hit a problem: ' + e.message, 't-err'); setAsking(false); return; }
    tWrite(r.out.slice(session.shown));
    session.shown = r.out.length;
    if (r.status === 'input') { setAsking(true); return; }
    setAsking(false);
    session.done = true;
    if (r.status === 'done') tLine('✓ Finished. Values from the run are now available here: try typing a name.', 't-ok');
    else if (r.status === 'exit') tLine('■ The program stopped itself.', 't-sys');
    else if (r.status === 'toolong') tLine('■ Stopped after 2 million steps. This is usually a loop that never ends: check that the while condition can become false, or add "stop the loop".', 't-err');
    else if (r.status === 'error') {
      const where = locate(r.file, r.line);
      const f = friendly(r.type, r.msg);
      tLine(`✕ ${f || 'The program stopped with an error.'}`, 't-err');
      tLine(`  Python said: ${r.type}: ${r.msg}`, 't-sys');
      if (where && where.line != null) pointAt(where.sec, where.line, (f || 'The program stopped here.') + ` (Python said: ${r.type}: ${r.msg})`);
    }
  }

  /* ---------- Website preview ---------- */

  // Runs inside the preview: forwards console messages and errors, handles Pick and Project Link, and
  // stands in for the browser's storage. The preview runs in an origin of its own (the desktop app's local
  // address, or a sandbox in a browser), shared by every project, so the page's saved values are kept by
  // the editor (per project) and handed back each time the preview is rebuilt. A page opened in a browser
  // of its own (no editor around it) is left alone.
  const PAGE_STORE_KEY = 'intuicode.pagestorage.v1';
  const previewHelper = () => `(() => {
    if (window.parent === window) return;
    // (each page the Preview loads is a page of its own, and says so with every word: the editor tells a rebuilt page
    // from the one before by it, not by clocks, which two processes don't share exactly)
    const pageId = Math.random().toString(36).slice(2) + '.' + Date.now().toString(36);
    const send = (m) => parent.postMessage(Object.assign({ intuicode: true, page: location.pathname, pid: pageId }, m), '*');
    const saved = ${JSON.stringify(store.get(PAGE_STORE_KEY, {})[project.name] || {}).replace(/</g, '\\u003c')};
    const storage = (data, changed) => {
      const has = (k) => Object.prototype.hasOwnProperty.call(data, k);
      return {
        getItem: (k) => (has(String(k)) ? data[String(k)] : null),
        setItem: (k, v) => { data[String(k)] = String(v); changed(); },
        removeItem: (k) => { delete data[String(k)]; changed(); },
        clear: () => { Object.keys(data).forEach(k => delete data[k]); changed(); },
        key: (i) => (i < Object.keys(data).length ? Object.keys(data)[i] : null),
        get length() { return Object.keys(data).length; },
      };
    };
    try {
      Object.defineProperty(window, 'localStorage', { value: storage(saved, () => send({ type: 'storage', data: saved })), configurable: true });
      Object.defineProperty(window, 'sessionStorage', { value: storage({}, () => {}), configurable: true });
    } catch (e) {}
    const text = (a) => a.map(x => { try { return typeof x === 'string' ? x : JSON.stringify(x); } catch (e) { return String(x); } }).join(' ');
    for (const level of ['log', 'info', 'warn', 'error']) { const orig = console[level]; console[level] = (...a) => { send({ type: 'log', level, text: text(a) }); orig.apply(console, a); }; }
    window.addEventListener('error', (e) => send({ type: 'error', text: e.message, line: e.lineno, file: e.filename || '' }));
    window.addEventListener('unhandledrejection', (e) => send({ type: 'error', text: String(e.reason && e.reason.message || e.reason) }));
    let picking = false, hover = null;
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;pointer-events:none;border:2px solid #e2b034;background:rgba(226,176,52,.15);z-index:2147483647;display:none;border-radius:3px';
    document.addEventListener('DOMContentLoaded', () => document.body.appendChild(box));
    window.addEventListener('message', (e) => { if (e.data && e.data.intuicodePick !== undefined) { picking = e.data.intuicodePick; box.style.display = 'none'; document.body.style.cursor = picking ? 'crosshair' : ''; } });
    document.addEventListener('mousemove', (e) => {
      if (!picking) return;
      const el = e.target.closest('[data-ic-line]'); hover = el;
      if (!el) { box.style.display = 'none'; return; }
      const r = el.getBoundingClientRect();
      Object.assign(box.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    }, true);
    document.addEventListener('click', (e) => {
      if (!picking) return;
      e.preventDefault(); e.stopPropagation();
      const el = e.target.closest('[data-ic-line]');
      send({ type: 'pick', id: el && el.id, tag: el && el.tagName.toLowerCase(), line: el ? +el.dataset.icLine : null, x: Math.round(e.pageX), y: Math.round(e.pageY), alt: e.altKey });
    }, true);
    // Project Link: what's being pointed at, focused, clicked or typed in, and which of the page's own
    // handlers answered, so the editor can light up the code behind it
    let linkOn = ${layout.link ? 'true' : 'false'}, lastLink = '';
    // the style rules an element matches, and the style sheet each is in (its address, or the file an inlined one was)
    const rulesFor = (el) => {
      const sels = [], hrefs = [];
      const walk = (rules, at, depth) => { for (const r of rules) { try {
        if (r.selectorText && el.matches(r.selectorText)) { sels.push(r.selectorText); hrefs.push(at); }
        else if (r.styleSheet && depth < 4) walk(r.styleSheet.cssRules || [], r.styleSheet.href || at, depth + 1);
        else if (r.cssRules && r.cssRules.length) walk(r.cssRules, at, depth);
      } catch (e) {} } };
      for (const sh of Array.from(document.styleSheets)) { try { walk(sh.cssRules || [], sh.href || (sh.ownerNode && sh.ownerNode.getAttribute && sh.ownerNode.getAttribute('data-ic-file')) || '', 0); } catch (e) {} }
      return { sels: sels.slice(0, 40), hrefs: hrefs.slice(0, 40) };
    };
    const report = (target, ev) => {
      if ((!linkOn && !editing) || picking) return;   // (in Editor mode the code always lights up)
      const el = target && target.closest ? target.closest('[data-ic-line]') : null;
      const key = el ? el.dataset.icLine + '|' + (ev === 'hover' ? 'hover' : 'use') : '';
      if (ev === 'hover' && key === lastLink) return;
      lastLink = key;
      if (!el) { send({ type: 'link', none: true }); return; }
      const r = rulesFor(el);
      send({ type: 'link', ev: ev, line: +el.dataset.icLine, tag: el.tagName.toLowerCase(), id: el.id || '', classes: Array.from(el.classList), sels: r.sels, hrefs: r.hrefs });
    };
    document.addEventListener('mouseover', (e) => report(e.target, 'hover'), true);
    document.addEventListener('focusin', (e) => report(e.target, 'focus'), true);
    document.addEventListener('pointerdown', (e) => report(e.target, 'click'), true);
    document.addEventListener('input', (e) => report(e.target, 'type'), true);
    document.documentElement.addEventListener('mouseleave', () => { if (linkOn && lastLink) { lastLink = ''; send({ type: 'link', none: true }); } });
    window.addEventListener('message', (e) => { if (e.data && e.data.intuicodeLink !== undefined) { linkOn = !!e.data.intuicodeLink; if (!linkOn) lastLink = ''; } });
    // Editor mode (its listeners are added before the page's own are watched, so they're never taken for the page's):
    // anything IntuaCode wrote (each has its sentence line) can be dragged. The drag only shows the
    // move; the editor writes it in Styling, the page is rebuilt from that code, and the page is then asked where
    // the element is (edit-at), so a move is only said to be done once the rebuilt page shows it there. The editor
    // says it's in Editor mode each time the page loads (it isn't written into this script: turning it on or off
    // would make the page different, and the next rebuild would reload it, mid-drag).
    let editing = false, drag = null, edHover = null, lastMoved = null;
    const ebox = document.createElement('div'), elab = document.createElement('div'), ehandle = document.createElement('div'), ecur = document.createElement('style');
    // (its bottom right corner is a handle: dragged, it resizes. A page, a picture, a video or a drawing, or a box holding
    // only one, keeps its shape; anything else does with Shift held)
    ehandle.style.cssText = 'all:initial;position:fixed;pointer-events:none;box-sizing:border-box;width:10px;height:10px;border:1.5px solid #fff;background:#5ab0ff;z-index:2147483647;display:none;border-radius:2px;box-shadow:0 0 0 1px #1d6fd1';
    ecur.textContent = '*{cursor:nwse-resize!important}';
    // (an embedded page takes the pointer into its own page: while arranging, the pointer goes through it, and it's
    // found by where the pointer is)
    const eframes = document.createElement('style');
    eframes.textContent = 'iframe,embed,object{pointer-events:none!important}';
    const framedAt = (e) => Array.from(document.querySelectorAll('iframe[data-ic-line],embed[data-ic-line],object[data-ic-line]')).reverse().find(f => {
      const r = f.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom;
    });
    const SHAPED = /^(?:${(window.IntuiArrange && window.IntuiArrange.SHAPED_TAGS) || 'iframe|img|video|canvas|svg|picture|object|embed'})$/;
    ebox.style.cssText = 'all:initial;position:fixed;pointer-events:none;box-sizing:border-box;border:2px solid #5ab0ff;background:rgba(90,176,255,.1);z-index:2147483646;display:none;border-radius:2px';
    elab.style.cssText = 'all:initial;position:fixed;pointer-events:none;z-index:2147483647;display:none;font:600 11px/1.5 system-ui,sans-serif;color:#fff;background:#1d6fd1;padding:1px 6px;border-radius:3px;white-space:nowrap';
    document.addEventListener('DOMContentLoaded', () => { document.body.appendChild(ebox); document.body.appendChild(elab); document.body.appendChild(ehandle); });
    // the element under the pointer that has a sentence of its own; with Alt, the one it's in
    const markedAt = (t, up, e) => {
      let el = t && t.closest ? t.closest('[data-ic-line]') : null;
      // (an embedded page under the pointer, inside what it's over, not covered by something else)
      const f = e && framedAt(e);
      if (f && t && (t === f || (t.contains && t.contains(f)))) el = f;
      const outer = up && el && el.parentElement ? el.parentElement.closest('[data-ic-line]') : null;
      return outer || el;
    };
    const said = (el) => (el.id ? '#' + el.id : '<' + el.tagName.toLowerCase() + '>');
    const ownText = (el) => Array.from(el.childNodes).filter(n => n.nodeType === 3).map(n => n.textContent).join(' ').replace(/\\s+/g, ' ').trim().slice(0, 80);
    const showEdit = (el, text) => {
      if (!el) { ebox.style.display = 'none'; elab.style.display = 'none'; ehandle.style.display = 'none'; return; }
      const r = el.getBoundingClientRect();
      Object.assign(ebox.style, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
      elab.textContent = text;
      Object.assign(elab.style, { display: 'block', left: Math.max(0, r.left) + 'px', top: (r.top >= 20 ? r.top - 19 : r.bottom + 2) + 'px' });
      const big = r.width >= 12 && r.height >= 12 && !(drag && drag.kind === 'move');
      Object.assign(ehandle.style, { display: big ? 'block' : 'none', left: (r.right - 6) + 'px', top: (r.bottom - 6) + 'px' });
    };
    // the handle: the corner of what's pointed at (a little inside it, and just outside)
    const atCorner = (el, e) => {
      if (!el) return false;
      const r = el.getBoundingClientRect(), z = Math.max(6, Math.min(12, r.width / 3, r.height / 3));
      return r.width >= 12 && r.height >= 12 && e.clientX >= r.right - z && e.clientX <= r.right + 5 && e.clientY >= r.bottom - z && e.clientY <= r.bottom + 5;
    };
    const cursorAt = (on) => { if (on && !ecur.isConnected) document.head.appendChild(ecur); else if (!on && ecur.isConnected) ecur.remove(); };
    // what keeps its shape: a page, a picture, a video, a drawing, or a box holding only one (and no words of its own)
    const onlyIn = (el) => { const kids = Array.from(el.children).filter(c => !/^(?:script|style|template)$/i.test(c.tagName)); return kids.length === 1 && !ownText(el) ? kids[0].tagName.toLowerCase() : null; };
    // a resize shown on the page as it's dragged: put back, its own style as it was
    const unsize = (d) => { if (d.css == null) d.el.removeAttribute('style'); else d.el.setAttribute('style', d.css); };
    const setEditing = (on) => {
      if (drag) { if (drag.kind === 'size') unsize(drag); else drag.el.style.translate = drag.was; }
      editing = on; drag = null; edHover = null; showEdit(null); cursorAt(false);
      if (on && !eframes.isConnected) (document.head || document.documentElement).appendChild(eframes); else if (!on && eframes.isConnected) eframes.remove();
      document.documentElement.style.userSelect = document.documentElement.style.webkitUserSelect = on ? 'none' : '';   // (WebKit: its own name)
    };
    const endDrag = (keep) => { const d = drag; drag = null; if (d && !keep) { if (d.kind === 'size') unsize(d); else d.el.style.translate = d.was; } cursorAt(false); return d; };
    // the shape an aspect-ratio the page worked out says ("3 / 2", "auto 16 / 9", "1.5"), or null for none
    const ratioIn = (v) => {
      const m = String(v || '').match(/([\\d.]+)\\s*(?:\\/\\s*([\\d.]+))?\\s*$/);
      if (!m || /^\\s*auto\\s*$/.test(String(v || ''))) return null;
      const r = m[2] ? m[1] / m[2] : +m[1];
      return r > 0 && isFinite(r) ? r : null;
    };
    // a resize so far: the corner's way from where it was taken. Its shape kept: the shape of what's inside its padding
    // and borders when they count apart (as aspect-ratio keeps it), as far as the larger change says
    const sizeTo = (e) => {
      const d = drag, dw = e.clientX - d.cx, dh = e.clientY - d.cy;
      if (!d.moved && Math.abs(dw) + Math.abs(dh) < 3) return;
      d.moved = true;
      d.kept = d.shaped || e.shiftKey;
      const inner = d.boxSizing === 'border-box', px = inner ? 0 : d.padX, py = inner ? 0 : d.padY;
      const cw0 = Math.max(1, d.w0 - px), ch0 = Math.max(1, d.h0 - py);
      let cw = Math.max(4, d.w0 + dw - px), ch = Math.max(4, d.h0 + dh - py);
      if (d.kept) {
        const r = ratioIn(d.ratio) || cw0 / ch0, k = Math.abs(cw / cw0 - 1) >= Math.abs(ch / ch0 - 1) ? cw / cw0 : ch / ch0;
        cw = Math.max(4, cw0 * k); ch = cw / r;
      }
      cw = Math.round(cw); ch = Math.round(ch);
      d.w = cw + Math.round(px); d.h = ch + Math.round(py);
      // (shown as it will be: the content's size, when padding and borders count apart)
      d.el.style.setProperty('width', cw + 'px', 'important');
      d.el.style.setProperty('height', ch + 'px', 'important');
      d.el.style.setProperty('aspect-ratio', 'auto', 'important');
      d.el.style.setProperty('max-width', 'none', 'important');
      showEdit(d.el, said(d.el) + '   ' + d.w + ' × ' + d.h + (d.kept ? '   its shape kept' : ''));
    };
    // the drag so far, from where the pointer is now (the move and the letting go both say)
    const dragTo = (e) => {
      const dx = Math.round(e.clientX - drag.cx + scrollX - drag.sx), dy = Math.round(e.clientY - drag.cy + scrollY - drag.sy);
      if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 3) return;
      drag.moved = true; drag.dx = dx; drag.dy = dy;
      drag.el.style.translate = dx + 'px ' + dy + 'px';
      showEdit(drag.el, said(drag.el) + '   ' + (dx < 0 ? '← ' + -dx : '→ ' + dx) + '   ' + (dy < 0 ? '↑ ' + -dy : '↓ ' + dy));
    };
    document.addEventListener('pointermove', (e) => {
      if (!editing || picking) return;
      if (drag) { if (drag.kind === 'size') sizeTo(e); else dragTo(e); return; }
      // (on the handle of what's pointed at, that stays what's pointed at)
      if (atCorner(edHover, e)) { cursorAt(true); return; }
      cursorAt(false);
      const el = markedAt(e.target, e.altKey, e);
      if (el !== edHover) { edHover = el; showEdit(el, el ? said(el) : ''); }
    }, true);
    document.addEventListener('pointerdown', (e) => {
      if (!editing || picking || e.button !== 0) return;
      e.preventDefault(); e.stopPropagation();
      if (atCorner(edHover, e)) {
        // the handle: a resize. What the page says of it, now, before it changes
        const el = edHover, r = el.getBoundingClientRect(), cs = getComputedStyle(el), n = (v) => parseFloat(v) || 0, only = onlyIn(el);
        drag = { kind: 'size', el, cx: e.clientX, cy: e.clientY, w0: Math.round(r.width), h0: Math.round(r.height), w: Math.round(r.width), h: Math.round(r.height), x: r.left + scrollX, y: r.top + scrollY,
          css: el.getAttribute('style'), moved: false, only, shaped: SHAPED.test(el.tagName.toLowerCase()) || (!!only && SHAPED.test(only)), kept: false,
          padX: n(cs.paddingLeft) + n(cs.paddingRight) + n(cs.borderLeftWidth) + n(cs.borderRightWidth), padY: n(cs.paddingTop) + n(cs.paddingBottom) + n(cs.borderTopWidth) + n(cs.borderBottomWidth),
          boxSizing: cs.boxSizing, display: cs.display, ratio: cs.aspectRatio };
        try { window.focus(); } catch (err) {}
        return;
      }
      const el = markedAt(e.target, e.altKey, e);
      if (!el) return;
      const r = el.getBoundingClientRect();
      drag = { el, kind: 'move', cx: e.clientX, cy: e.clientY, sx: scrollX, sy: scrollY, x: r.left + scrollX, y: r.top + scrollY, was: el.style.translate, moved: false, dx: 0, dy: 0 };
      try { window.focus(); } catch (err) {}   // (the keys come here while dragging: Esc puts it back)
    }, true);
    document.addEventListener('pointerup', (e) => {
      if (!drag) return;
      e.preventDefault(); e.stopPropagation();
      if (drag.kind === 'size') {
        sizeTo(e);   // (where it was let go)
        const d = endDrag(drag.moved);
        if (!d.moved) return;
        lastMoved = d;
        // (it stays at its new size until the page is rebuilt with it)
        send({ type: 'resize', line: +d.el.dataset.icLine, id: d.el.id || '', tag: d.el.tagName.toLowerCase(), text: ownText(d.el), only: d.only, kept: d.kept,
          w0: d.w0, h0: d.h0, w: d.w, h: d.h, x: Math.round(d.x), y: Math.round(d.y), padX: d.padX, padY: d.padY, boxSizing: d.boxSizing, display: d.display, ratio: d.ratio });
        return;
      }
      dragTo(e);   // (where it was let go: the last moves before it can be merged into it)
      const d = endDrag(drag.moved);
      if (!d.moved) return;
      lastMoved = d;
      // where it is now, from the page itself: its position and offsets as the browser worked them out
      // (the drag's translate doesn't change them; it stays until the page is rebuilt with the move)
      const cs = getComputedStyle(d.el), px = (v) => { const n = parseFloat(v); return isFinite(n) ? n : null; };
      send({ type: 'move', line: +d.el.dataset.icLine, id: d.el.id || '', tag: d.el.tagName.toLowerCase(), text: ownText(d.el),
        dx: d.dx, dy: d.dy, x: Math.round(d.x), y: Math.round(d.y), position: cs.position, left: px(cs.left), top: px(cs.top) });
    }, true);
    document.addEventListener('pointercancel', () => { if (drag) { endDrag(false); showEdit(null); } }, true);
    document.addEventListener('keydown', (e) => { if (drag && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endDrag(false); showEdit(null); } }, true);
    // while arranging, the page's own buttons, links and forms don't go off
    for (const t of ['click', 'dblclick', 'auxclick', 'mousedown', 'mouseup', 'dragstart', 'submit']) {
      document.addEventListener(t, (e) => { if (editing && !picking) { e.preventDefault(); e.stopPropagation(); } }, true);
    }
    window.addEventListener('message', (e) => {
      const m = e.data;
      if (!m) return;
      if (m.intuicodeEdit !== undefined) setEditing(!!m.intuicodeEdit);
      if (m.intuicodeEditUndo && lastMoved) { if (lastMoved.kind === 'size') unsize(lastMoved); else lastMoved.el.style.translate = lastMoved.was; lastMoved = null; showEdit(null); }
      if (m.intuicodeWhere !== undefined) {
        const line = +m.intuicodeWhere;
        Promise.resolve(document.fonts && document.fonts.ready).then(() => {   // (its fonts in: they change sizes)
          const el = document.querySelector('[data-ic-line="' + line + '"]'), r = el && el.getBoundingClientRect();
          send({ type: 'edit-at', line, found: !!el, x: r ? Math.round(r.left + scrollX) : null, y: r ? Math.round(r.top + scrollY) : null, w: r ? Math.round(r.width) : null, h: r ? Math.round(r.height) : null, born: performance.timeOrigin || null });
        });
      }
    });
    // (the page says it's loaded, as well as the frame: a move waiting to be checked isn't left waiting if one is missed)
    window.addEventListener('load', () => send({ type: 'loaded' }));
    // the page's own handlers, from here on, say when they answer (and which one) while Project Link is on
    const USED = /^(click|dblclick|input|change|submit|keydown|keyup|keypress|pointerdown|pointerup|mousedown|mouseup|touchstart|touchend)$/;
    const realAdd = EventTarget.prototype.addEventListener, realRemove = EventTarget.prototype.removeEventListener, wraps = new WeakMap();
    EventTarget.prototype.addEventListener = function (type, fn, opts) {
      if (typeof fn !== 'function' || !USED.test(type)) return realAdd.call(this, type, fn, opts);
      let w = wraps.get(fn);
      if (!w) {
        w = function (...args) { if (linkOn) { try { send({ type: 'link-run', ev: type, src: String(fn).slice(0, 4000) }); } catch (e) {} } return fn.apply(this, args); };
        wraps.set(fn, w);
      }
      return realAdd.call(this, type, w, opts);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, opts) { return realRemove.call(this, type, (fn && wraps.get(fn)) || fn, opts); };
  })();`;

  let previewInfo = null, picking = false, previewTimer = null, editing = false;   // editing: Editor mode (further down)
  /* ---------- Project Link: the code behind what's in use in the preview, in pink ---------- */
  /* The page says what's being pointed at, focused, clicked or typed in (the element's sentence line, and the CSS
     rules that style it) and which of its handlers answered. That becomes lines of the project's files, as Unity
     and Split Mode show them: the element and what's inside it, its style rules, the script lines that name it,
     and the handler that ran. Those lines turn pink in the editor; their files, folders and parts in the side. */
  const NO_LINES = new Set();
  let link = { lines: new Map(), el: null, run: null };   // lines: sec.id -> Set of lines
  let previewCode = new Map();   // sec.id -> its script as one text, to find the handler that answered
  const linkedLines = (id) => link.lines.get(id) || NO_LINES;
  const escRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function setLink(on, quiet) {
    layout.link = on;
    if (on && layout.predict) {
      layout.predict = false; applyPredict();
      if (!quiet) tLine('Predictive Mode is off while Project Link is on, so clicking around the page doesn\'t bring up predictions.', 't-sys');
    }
    store.set(LAYOUT_KEY, layout);
    $('btnLink').setAttribute('aria-pressed', String(on));
    const w = $('preview').contentWindow;
    if (w) w.postMessage({ intuicodeLink: on }, '*');
    if (!on) clearLink();
  }
  $('btnLink').addEventListener('click', () => setLink(!layout.link));

  function clearLink() {
    if (!link.lines.size && !link.el && !link.run) return;
    link = { lines: new Map(), el: null, run: null };
    showLink(false);
  }
  /* A sentence and the lines indented under it: an element and what's inside it. */
  function blockFrom(text, line) {
    const lines = text.split('\n'), ind = (s) => s.match(/^\s*/)[0].length, base = ind(lines[line] || '');
    let end = line;
    while (end + 1 < lines.length && (!lines[end + 1].trim() || ind(lines[end + 1]) > base)) end++;
    while (end > line && !lines[end].trim()) end--;
    const out = new Set();
    for (let i = line; i <= end; i++) out.add(i);
    return out;
  }
  const normSel = (s) => s.replace(/\s+/g, ' ').replace(/\s*([>+~,])\s*/g, '$1').trim();
  /* The sentence lines behind the style rules a page element matches. */
  function cssLinesFor(sec, sels) {
    const r = sec && secResult(sec.id), out = new Set();
    if (!r || !sels.length) return out;
    const want = new Set(sels.map(normSel));
    let inRule = false;
    for (const o of r.lines) {
      const t = o.text.trim(), one = t.match(/^([^{}]+)\{.*\}$/), open = t.match(/^([^{}]+)\{\s*$/);
      if (one) { if (want.has(normSel(one[1])) && o.src >= 0) out.add(o.src); continue; }
      if (open) inRule = want.has(normSel(open[1]));
      if (inRule && o.src >= 0) out.add(o.src);
      if (/^\}/.test(t)) inRule = false;
    }
    return out;
  }
  /* The sentence lines of the script that name an element (its id, or a class it has). */
  function jsLinesNaming(sec, el) {
    const r = sec && secResult(sec.id), out = new Set();
    const names = [el.id && '#' + el.id, el.id, ...el.classes.map(c => '.' + c)].filter(Boolean);
    if (!r || !names.length) return out;
    const re = new RegExp(`["'\`](?:${names.map(escRx).join('|')})["'\`]`);
    for (const o of r.lines) if (o.src >= 0 && re.test(o.text)) out.add(o.src);
    return out;
  }
  /* The sentence lines of the handler that answered, found by its own text in the page's script. */
  function jsLinesRan(sec, src) {
    const r = sec && secResult(sec.id), out = new Set();
    if (!r || !src) return out;
    let code = previewCode.get(sec.id);
    if (!code || code.r !== r) previewCode.set(sec.id, code = { r, text: r.lines.map(o => o.text).join('\n') });
    const at = code.text.indexOf(src.slice(0, 200));
    if (at < 0) return out;
    const first = code.text.slice(0, at).split('\n').length - 1, count = src.split('\n').length;
    for (let i = first; i < first + count && i < r.lines.length; i++) if (r.lines[i].src >= 0) out.add(r.lines[i].src);
    return out;
  }
  /* The files behind the page in the preview. Served from the local address, a page is any of the project's
     HTML files (the helper says which: its address's path); its style sheets are found by their addresses, and
     its scripts by its <script src> and their imports. As one page (a browser), it's the page the preview made. */
  const served = () => site.mode === 'site';
  function pageAt(pathname) {
    const pg = previewInfo && previewInfo.page;
    if (!served() || typeof pathname !== 'string') return pg && pg.html;
    let p = '';
    try { p = decodeURIComponent(pathname).replace(/^\/+/, ''); } catch (_) { return pg && pg.html; }
    if (!p || p.endsWith('/')) p += 'index.html';
    return project.sections.find(s => s.file === 'structure' && fileName(s) === p) || null;
  }
  /* A file the page names (a script's src, an import, a style sheet's address), as a project path, or null. */
  function refPath(from, ref) {
    if (typeof ref !== 'string' || !ref) return null;
    let p = ref;
    if (/^[a-z][\w+.-]*:/i.test(ref)) {   // an address: the preview's own only
      let u;
      try { u = new URL(ref); } catch (_) { return null; }
      if (!served() || u.origin !== `http://127.0.0.1:${site.port}`) return null;
      p = u.pathname;
    } else if (!/^(?:\.{1,2}\/|\/)/.test(ref) && /^[@\w-]+(?:\/|$)/.test(ref) && !/\.\w+$/.test(ref.split(/[?#]/)[0])) return null;   // a package name (import "lodash")
    p = p.split(/[?#]/)[0];
    try { p = decodeURIComponent(p); } catch (_) { return null; }
    const parts = p.startsWith('/') ? [] : from.split('/').slice(0, -1);
    for (const seg of p.split('/')) {
      if (seg === '..') parts.pop();
      else if (seg && seg !== '.') parts.push(seg);
    }
    return parts.join('/') || null;
  }
  const secAt = (path, test) => path && project.sections.find(s => fileName(s) === path && (!test || test(s)));
  /* Line n of a file's code (as served), as its place in the writer's lines: the code has a run of empty lines
     as one (the writers' text does that), so the two count differently after one. -1 past the end. */
  function codeLineAt(r, n) {
    let line = 0, empty = 0;
    for (let i = 0; i < r.lines.length; i++) {
      empty = r.lines[i].text === '' ? empty + 1 : 0;
      if (empty > 1) continue;
      if (line === n) return i;
      line++;
    }
    return -1;
  }
  const IMPORTS = /\bimport\s*(?:[\w$*{}\s,]+?\s*from\s*)?["']([^"'\n]+)["']|\bexport\s*[\w$*{}\s,]+?\s*from\s*["']([^"'\n]+)["']|\bimport\s*\(\s*["']([^"'\n]+)["']\s*\)/g;
  function pageScripts(html) {
    const pg = previewInfo && previewInfo.page;
    if (!served()) return pg && pg.mechanics ? [pg.mechanics] : [];
    if (!html) return [];
    const out = [], seen = new Set(), isJs = (s) => s.lang === 'js';
    const visit = (from, ref) => {
      const s = secAt(refPath(from, ref), isJs);
      if (!s || seen.has(s.id)) return;
      seen.add(s.id);
      out.push(s);
      for (const m of codeOf(s).matchAll(IMPORTS)) visit(fileName(s), m[1] || m[2] || m[3]);
    };
    for (const m of ((secResult(html.id) || {}).text || '').matchAll(/<script\b[^>]*?\ssrc\s*=\s*["']?([^"'\s>]+)/gi)) visit(fileName(html), m[1]);
    return out;
  }
  /* The style rules an element matches, by the style sheet they're in: [[CSS file, selectors]]. */
  function sheetsFor(el, html) {
    const pg = previewInfo && previewInfo.page, by = new Map();
    (el.sels || []).forEach((sel, i) => {
      const at = (el.hrefs || [])[i] || '';
      const sec = at ? secAt(/:\/\//.test(at) ? refPath(fileName(html || pg.html || { path: '' }), at) : at) : (!served() && pg.styling);
      if (!sec) return;
      if (!by.has(sec)) by.set(sec, []);
      by.get(sec).push(sel);
    });
    return [...by];
  }
  function onLink(d) {
    if (!(layout.link || editing) || !previewInfo) return;   // Editor mode lights the code up, Project Link on or not
    if (d.type === 'link') {
      if (d.none || !link.el || link.el.line !== d.line || link.el.page !== d.page) link.run = null;   // another element: the last handler's done
      link.el = d.none ? null : d;
    } else link.run = d;
    const lines = new Map();
    const add = (sec, set) => {
      if (!sec || !set.size) return;
      const cur = lines.get(sec.id) || new Set();
      for (const n of set) cur.add(n);
      lines.set(sec.id, cur);
    };
    const el = link.el, html = pageAt((el || link.run || d).page), scripts = pageScripts(html);
    // (in Editor mode its style first: that's where a move goes)
    if (el && html && !editing) add(html, blockFrom(textOf(html), el.line));
    if (el) for (const [sec, sels] of sheetsFor(el, html)) add(sec, cssLinesFor(sec, sels));
    if (el && html && editing) add(html, blockFrom(textOf(html), el.line));
    if (el && !link.run) for (const s of scripts) add(s, jsLinesNaming(s, el));
    if (link.run) for (const s of scripts) add(s, jsLinesRan(s, link.run.src));
    link.lines = lines;
    showLink(d.type === 'link-run' || (d.ev && d.ev !== 'hover'));
  }
  const lineList = (ls) => {
    const out = [];
    for (let i = 0; i < ls.length; i++) {
      let j = i;
      while (j + 1 < ls.length && ls[j + 1] === ls[j] + 1) j++;
      out.push(j > i ? `${ls[i] + 1}–${ls[j] + 1}` : `${ls[i] + 1}`);
      i = j;
    }
    return out.slice(0, 4).join(', ') + (out.length > 4 ? '…' : '');
  };
  const LINK_VERB = { hover: 'Pointing at', focus: 'In', click: 'Clicked', type: 'Typing in' };
  function showLink(scroll) {
    const bar = $('linkBar');
    if (!link.el && !link.run) bar.hidden = true;
    else {
      const el = link.el, what = el ? `<code>&lt;${escHtml(el.tag)}&gt;${el.id ? '#' + escHtml(el.id) : el.classes[0] ? '.' + escHtml(el.classes[0]) : ''}</code>` : 'the page';
      const where = [...link.lines].map(([id, set]) => {
        const s = project.sections.find(x => x.id === id), ls = [...set].sort((a, b) => a - b);
        return s ? `<button type="button" class="linklike" data-link-go="${escHtml(id)}" data-link-line="${ls[0]}">${escHtml(fileName(s))} <span class="dim">${ls.length > 1 ? 'lines' : 'line'} ${lineList(ls)}</span></button>` : '';
      }).filter(Boolean).join('<span class="dim"> · </span>');
      bar.innerHTML = `<span class="link-dot" aria-hidden="true"></span><span class="lb-what">${link.run ? `${escHtml(link.run.ev)} on ${what}: its handler ran` : `${LINK_VERB[el.ev] || 'At'} ${what}`}</span>${where ? `<span class="lb-where">${where}</span>` : '<span class="dim">no code of its own</span>'}`;
      bar.hidden = false;
    }
    renderTree(); renderParts();
    if (mode === 'unity') renderUnity(); else { renderSayMarks(); renderPython(); }
    if (scroll) scrollToLinked();
  }
  /* After a click or a handler, the open file's pink lines come into view (pointing alone never scrolls). */
  function scrollToLinked() {
    let ls = [...linkedLines(activeSec().id)].sort((a, b) => a - b);
    if (!ls.length) return;
    // in Editor mode, the line that says where it is (where a move goes), when it's in the open file
    const at = editing && ARR && link.el && link.el.id && activeSec().file === 'styling' ? ARR.styleLine(activeSec().text, secResult(activeSec().id), link.el.id) : -1;
    if (at >= 0 && ls.includes(at)) ls = [at];
    const box = mode === 'unity' ? uTa : ta, lh = mode === 'unity' ? (parseFloat(getComputedStyle(uTa).lineHeight) || 22) : LH;
    const top = ls[0] * lh, bottom = (ls[ls.length - 1] + 1) * lh;
    if (top < box.scrollTop || bottom > box.scrollTop + box.clientHeight) {
      box.scrollTop = Math.max(0, top - lh * 2);
      if (mode === 'unity') uSync(); else syncScroll();
    }
  }
  $('linkBar').addEventListener('click', (e) => {
    const b = e.target.closest('[data-link-go]');
    if (b) openSection(b.dataset.linkGo, +b.dataset.linkLine);
  });

  function updateChip() {
    const chip = document.querySelector('.lang-chip');
    const engines = [...new Set(project.sections.map(s => ENGINE[s.lang]).filter(Boolean))].map(e => ENGINE_NAME[e]);
    chip.textContent = mode === 'unity' ? langName(activeSec().lang) : engines.length ? engines.join(' + ') : 'Files';
  }
  function showBottom(which) {
    const web = webOn(), gui = !web && guiOn(), shows = web || gui;   // (an app's windows: their estimate)
    $('tabPreview').hidden = !shows;
    const showPreview = shows && which === 'preview';
    $('previewWrap').hidden = !showPreview;
    $('termBody').hidden = showPreview;
    $('tabPreview').setAttribute('aria-selected', String(showPreview));
    $('tabTerm').setAttribute('aria-selected', String(!showPreview));
    $('btnPick').hidden = !showPreview || gui;
    $('btnLink').hidden = !showPreview;
    $('btnEditor').hidden = !shows;
    $('btnMeasure').hidden = !(gui && showPreview && desk.on);
    if (!editing && !(gui && showPreview)) $('editBar').hidden = true;   // (what Measure said)
    if (!shows && editing) setEditor(false);
    $('btnClear').hidden = showPreview;
    if (!showPreview) clearLink();
  }
  function runWebsite(announce) {
    if (devOn() && site.mode === 'dev') return;   // (the dev server shows the app, and each saved change)
    // a Vite app isn't a page IntuaCode writes: its own dev server shows it, once Run starts that
    if (PRJ.devServerOf(project)) {
      if (!desk.on && window.IntuiBundle) return viteInBrowser(!!announce);
      const say = desk.on ? 'Press Run to start its own dev server, and the app shows here.' : 'It runs on its own dev server, which the IntuaCode desktop app starts with Run (or npm run dev on your computer).';
      showPreviewPage(`<!doctype html><meta charset="utf-8"><body style="font:15px/1.5 system-ui,sans-serif;color:#666;padding:24px;max-width:36em">This is a Vite app (React, say). ${say}</body>`, !!announce);
      return;
    }
    if (!compiled) compile();
    guiShown = null;
    const pg = previewPage(), res = (s) => (s ? secResult(s.id) : null);
    // one page: every style sheet it links is inlined; its main script too, unless that's a module (its imports
    // can't load in one page, so it isn't run there)
    const styles = {};
    for (const s of project.sections) if (s.file === 'styling') styles[fileName(s)] = codeOf(s);
    const isModule = pg.mechanics && /^\s*(?:import\s*(?:[\w$*{]|["'])|export\s)/m.test(codeOf(pg.mechanics));
    previewInfo = WEB.previewDocument({ results: { structure: res(pg.html), styling: res(pg.styling), mechanics: isModule ? null : res(pg.mechanics) } }, previewHelper(),
      { page: pg.html ? fileName(pg.html) : 'index.html', styles, styling: pg.styling ? fileName(pg.styling) : '' });
    previewInfo.page = pg;
    previewCode = new Map();
    if (desk.on && site.mode !== 'one') showSite(pg, announce);
    else showPreviewPage(withImages(previewInfo.html), announce);
    setPicking(false);
    if (announce) {
      showBottom('preview');
      const errs = project.sections.reduce((n, s) => n + issues(s, 'errs'), 0);
      tLine(`▶ Preview updated.${errs ? ` ${errs} sentence${errs > 1 ? 's have' : ' has'} a problem, so parts may be missing.` : ''}`, 't-sys');
    }
  }

  /* ---------- The preview's two ways of showing a page ----------
   * Desktop app: every file of the project at a local address, http://127.0.0.1:<port>/, served by the desktop
   *   layer from what's sent here (only files that changed), so a page loads its modules, JSON, pictures and
   *   sounds as from any web server. The frame keeps that address's origin (allow-same-origin): it's not the
   *   editor's, so the page can't reach the editor, and Tauri refuses commands from it; and a real origin can
   *   use Web MIDI and Web Serial where the window has them. HTML pages are served marked (each element has
   *   its sentence line, for Project Link and Pick), with IntuaCode's helper as their first script.
   * Browser: one page, its style sheets and main script inlined, in srcdoc, sandboxed into an origin of its
   *   own. A page in a browser tab can't be given files of its own without sharing the editor's origin (a
   *   service worker doesn't serve a sandboxed page's requests), so modules and fetched files don't load.
   *   The desktop app's fallback, when the local address can't be opened, is the same page at preview://. */
  const site = { mode: null, port: null, sent: new Map(), chain: Promise.resolve(), page: '', reload: false, missing: new Set(), told: new Set(), project: null, timer: null };
  const SITE_TYPES = { html: 'text/html', htm: 'text/html', css: 'text/css', js: 'text/javascript', mjs: 'text/javascript', cjs: 'text/javascript', jsx: 'text/javascript', json: 'application/json', map: 'application/json', webmanifest: 'application/manifest+json', md: 'text/markdown', markdown: 'text/markdown', csv: 'text/csv', xml: 'application/xml', svg: 'image/svg+xml', txt: 'text/plain' };
  const HELPER_PATH = '.intuicode/preview.js';   // (.intuicode/ is IntuaCode's own: no project file can be there)
  /* An HTML page with IntuaCode's helper as its first script (straight after <head>). */
  function withHelper(html) {
    const tag = `<script src="/${HELPER_PATH}"></script>`;
    const at = html.match(/<head\b[^>]*>/i) || html.match(/<html\b[^>]*>/i) || html.match(/<!doctype[^>]*>/i);
    return at ? html.slice(0, at.index + at[0].length) + '\n' + tag + html.slice(at.index + at[0].length) : tag + '\n' + html;
  }
  /* Every file the page can ask for: { path, type, text | data, v } (v: what it holds, to see a change). */
  /* A page IntuaCode wrote, marked, without the links to style.css and script.js the writer adds for Styling and
     Mechanics when the project has no such file (a page imported with styles.css, say): they'd only be 404s. */
  function servedPage(s) {
    const r = secResult(s.id);
    let html = r ? r.previewText || r.text : '';
    if (!secAt(refPath(fileName(s), 'style.css'))) html = html.replace(/^[ \t]*<link rel="stylesheet" href="style\.css">[ \t]*\n/m, '');
    if (!secAt(refPath(fileName(s), 'script.js'))) html = html.replace(/^[ \t]*<script src="script\.js"><\/script>[ \t]*\n/m, '');
    return withHelper(html);
  }
  function siteFiles() {
    const out = [{ path: HELPER_PATH, type: 'text/javascript; charset=utf-8', text: previewHelper() }];
    for (const s of project.sections) {
      const path = fileName(s), ext = ((path.match(/\.([^./]+)$/) || [])[1] || '').toLowerCase();
      const text = s.file === 'structure' ? servedPage(s) : /^html?$/.test(ext) ? withHelper(codeOf(s)) : codeOf(s);
      out.push({ path, type: (SITE_TYPES[ext] || 'text/plain') + '; charset=utf-8', text });
    }
    for (const im of images()) {
      const url = imageUrls.get(im.key);
      if (url) out.push({ path: 'images/' + im.name, type: im.type, data: url.slice(url.indexOf(',') + 1), v: 'picture ' + im.key });
    }
    for (const f of out) if (f.v === undefined) f.v = f.text;
    return out;
  }
  const sitePath = (p) => p.split('/').map(encodeURIComponent).join('/');
  const siteUrl = (p) => `http://127.0.0.1:${site.port}/${sitePath(p)}`;
  /* The frame, for a page at the local address (site) or one page (one). Takes effect when it next loads. */
  function setFrame(kind) {
    const frame = $('preview');
    if (kind === 'site') {
      frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals allow-same-origin');
      frame.setAttribute('allow', 'autoplay; midi; serial; usb; hid; gamepad; fullscreen; clipboard-write');
      frame.removeAttribute('srcdoc');
    } else {
      frame.setAttribute('sandbox', 'allow-scripts allow-forms allow-modals');
      frame.removeAttribute('allow');
    }
  }
  function showSite(pg, reload) {
    const files = siteFiles(), page = pg.html ? fileName(pg.html) : (files.find(f => /\.html?$/i.test(f.path)) || { path: 'index.html' }).path;
    if (site.project !== project) { site.project = project; site.told = new Set(); }
    const seq = ++previewSeq;
    site.reload = site.reload || !!reload;
    site.chain = site.chain.then(async () => {
      const put = [], keep = [];
      for (const f of files) {
        if (site.sent.get(f.path) === f.v) keep.push(f.path);
        else put.push({ path: f.path, kind: f.type, text: f.data ? null : f.text, data: f.data || null });
      }
      let st;
      try { st = await invoke('preview_site', { put, keep }); }
      catch (e) {
        site.sent = new Map();
        if (site.mode === 'one') return;
        site.mode = 'one';
        tLine(`The preview couldn't open its local address (${e}), so it shows one page, with its style sheet and script inlined: other files (modules, JSON, sounds) don't load.`, 't-err');
        previewShown = null;
        showPreviewPage(withImages(previewInfo.html), true);
        return;
      }
      site.sent = new Map(files.map(f => [f.path, f.v]));
      site.port = st.port;
      site.reload = site.reload || st.reload || site.page !== page || site.mode !== 'site';
      if (seq !== previewSeq || !site.reload) return;   // (a newer one is on its way, or nothing the page uses changed)
      site.reload = false;
      site.mode = 'site';
      site.page = page;
      setFrame('site');
      $('preview').src = siteUrl(page);
      showAddress();
    });
  }
  /* Files the page asked for that aren't in the project: they get 404 Not Found, as from any web server. Said once
     per project, a moment after they're asked for (a page with sounds asks for many at once). */
  function noteMissing(path) {
    if (typeof path !== 'string' || site.told.has(path) || site.told.size > 2000) return;
    site.told.add(path);
    site.missing.add(path);
    clearTimeout(site.timer);
    site.timer = setTimeout(() => {
      const list = [...site.missing];
      site.missing = new Set();
      if (!list.length) return;
      // by folder: a folder with many (a page's sounds) is one entry, and many folders are their parent's
      let dirs = new Map();
      const put = (m, d, ps) => m.set(d, (m.get(d) || []).concat(ps));
      for (const p of list) put(dirs, p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '', [p]);
      while (dirs.size > 4) {
        const depth = Math.max(...[...dirs.keys()].map(d => d.split('/').length));
        if (depth < 3) break;
        const next = new Map();
        for (const [d, ps] of dirs) put(next, d.split('/').length === depth ? d.split('/').slice(0, -2).join('/') + '/' : d, ps);
        dirs = next;
      }
      const parts = [...dirs].flatMap(([d, ps]) => (d && ps.length > 3 ? [`${ps.length} files in ${d}`] : ps));
      const shown = parts.slice(0, 4).join(', ') + (parts.length > 4 ? ` and ${parts.length - 4} more` : '');
      tLine(`Not in the project, so not found (404): ${shown}. The page gets what any web server gives for a file that isn't there.`, 't-sys');
    }, 700);
  }
  /* What the preview is: its address (desktop), or one page and what it can't load (browser). */
  function showAddress() {
    const bar = $('pvAddr');
    if (served()) {
      const url = siteUrl(site.page);
      bar.innerHTML = `<span class="pv-tag">Local</span><code class="pv-url">${escHtml(url)}</code><span class="pv-note">only this computer can open it</span>`
        + `<button type="button" class="linklike pv-open" id="pvOpen" title="The same page in your own browser (without Project Link)">Open in your browser</button>`;
      bar.title = 'IntuaCode serves the project\'s files at this address while it\'s open. Project Link works on pages IntuaCode serves, because it marks each element with its sentence line. A site on its own domain has none of those marks, and the browser keeps other sites\' pages apart, so it can\'t be linked.';
      bar.hidden = false;
      return;
    }
    const misses = oneMisses();
    bar.hidden = !misses.length;
    if (!misses.length) return;
    bar.innerHTML = `<span class="pv-tag">One page</span><span class="pv-note">Not loaded here: ${misses.map(m => `<code>${escHtml(m)}</code>`).join(', ')}. ${desk.on ? 'The local address couldn\'t be opened.' : 'The browser preview runs one page, with its style sheets and main script inlined. The desktop app serves every file of the project at a local address.'}</span>`;
    bar.title = '';
  }
  /* In one page: the page's scripts that aren't inlined (modules, others) and the files they import. */
  function oneMisses() {
    const html = previewInfo && previewInfo.page && previewInfo.page.html;
    if (!html) return [];   // (no page of IntuaCode's shown: a Vite app's dev server shows its own)
    const code = (secResult(html.id) || {}).text || '';
    const main = previewInfo.page.mechanics && fileName(previewInfo.page.mechanics), out = [];
    for (const m of code.matchAll(/<script\b([^>]*?)\ssrc\s*=\s*["']?([^"'\s>]+)[^>]*>/gi)) {
      const path = refPath(fileName(html), m[2]);
      if (!path || path === 'script.js' && !secAt(path)) continue;
      if (/\btype\s*=\s*["']?module/i.test(m[0])) out.push(path + ' (a module)');
      else if (path !== main && path !== 'script.js') out.push(path);
    }
    return [...new Set(out)].slice(0, 4);
  }
  /* One page: in the desktop app's fallback it's served from preview:// (the editor's Content-Security-Policy
   * forbids inline scripts, and a srcdoc page would inherit it); in a browser it goes in srcdoc. */
  let previewSeq = 0, previewShown = null;
  async function showPreviewPage(html, reload) {
    // the same page again isn't reloaded (typing that doesn't change it, or a rebuild right after
    // opening a project), unless Run asks for a fresh start
    if (html === previewShown && !reload) return;
    previewShown = html;
    const frame = $('preview'), seq = ++previewSeq;
    setFrame('one');
    showAddress();
    if (desk.on && TAURI.core.convertFileSrc) {
      try {
        await invoke('set_preview', { html });
        if (seq === previewSeq) { frame.removeAttribute('srcdoc'); frame.src = TAURI.core.convertFileSrc(`page-${seq}.html`, 'preview'); }
        return;
      } catch (_) { /* no preview address: use srcdoc */ }
    }
    // (the frame laid out first: a Preview shown a moment ago is known to be shown before its page loads, so the page
    // isn't laid out as in a hidden frame)
    void frame.offsetWidth;
    if (seq === previewSeq) frame.srcdoc = html;
  }
  $('pvAddr').addEventListener('click', async (e) => {
    if (!e.target.closest('#pvOpen')) return;
    try { await invoke('open_preview', { path: site.page }); tLine(`Opened ${siteUrl(site.page)} in your browser. Project Link and Pick work here, in the Preview.`, 't-sys'); }
    catch (err) { tLine('Your browser could not be opened: ' + err, 't-err'); }
  });
  /* The live preview follows the sentences, but not a line still being typed that doesn't work yet
   * (half a condition, a ‹blank› not filled in): it waits until the line works, or the cursor leaves it. */
  function schedulePreview() {
    if ((!webOn() && !guiShown) || $('previewWrap').hidden) return;
    clearTimeout(previewTimer);
    previewTimer = setTimeout(() => {
      if (!webOn()) return runGui(false);   // (an app's estimate, read again)
      const r = secResult(project.active), inf = r && typingLine >= 0 && r.info[typingLine];
      if (inf && (inf.errs.length || (activeSec().file === 'mechanics' && !parses(r.text)))) return;
      runWebsite(false);
    }, 600);
  }
  /* Is it whole JavaScript? (Read, never run: a half-typed "set speed to -" isn't.) */
  function parses(js) {
    try { new Function(js); return true; } catch (e) { return !(e instanceof SyntaxError); }
  }
  function setPicking(on) {
    picking = on;
    $('btnPick').setAttribute('aria-pressed', String(on));
    $('btnPick').textContent = on ? 'Picking… (click the page)' : 'Pick from the page';
    const w = $('preview').contentWindow;
    if (w) w.postMessage({ intuicodePick: on }, '*');
  }
  $('tabTerm').addEventListener('click', () => { setDock('term', true); showBottom('terminal'); });
  $('tabPreview').addEventListener('click', () => { setDock('term', true); showBottom('preview'); runPreview(false); });
  $('btnPick').addEventListener('click', () => setPicking(!picking));

  /* ------------------------------------------------------------------ */
  /* Editor mode: the code and the page side by side, filling the window */
  /* (the side, the help and the explanation put away). Anything on the  */
  /* page can be dragged roughly into place: the move is written in      */
  /* Styling (lang/arrange.js), the page is rebuilt from that code, and  */
  /* the move is only said to be done once the rebuilt page shows the    */
  /* element where it was dropped. Nothing about a move is kept.         */
  /* ------------------------------------------------------------------ */

  const ARR = window.IntuiArrange;
  const EDIT_TITLE = $('btnEditor').title;
  const EDIT_HINT = 'Drag anything on the page to move it roughly into place, or its corner to resize it. <kbd>Alt</kbd> moves the box it\'s in; <kbd>Shift</kbd> keeps a box\'s shape (a page, a picture or a video keeps its own). The code behind what you point at lights up pink; each move is written in Styling, where you fine-tune it.';
  let editCheck = null, editTermWas = null;   // the move waiting for the rebuilt page to say where it is; the terminal, folded or not, before
  function setEditor(on) {
    on = !!on && (webOn() || guiOn()) && !!ARR;
    if (on === editing) return;
    editing = on;
    if (on) {
      if (maxed) setMax(maxed);   // both windows, side by side
      closeIndex();
      setPicking(false);
      editTermWas = layout.term;
      setDock('term', true);
      if ($('previewWrap').hidden) { showBottom('preview'); runPreview(false); }
    } else {
      if (editCheck) { clearTimeout(editCheck.timer); clearInterval(editCheck.poll); }
      editCheck = null;
      if (editTermWas === false) setDock('term', false);
      editTermWas = null;
      if (!layout.link) clearLink();   // (lit up for Editor mode only)
    }
    $('app').classList.toggle('edit-mode', on);
    const b = $('btnEditor');
    b.setAttribute('aria-pressed', String(on));
    b.title = on ? 'Leave Editor mode: the side, the help and the explanation come back' : EDIT_TITLE;
    const w = $('preview').contentWindow;
    if (w) w.postMessage({ intuicodeEdit: on }, '*');
    // (an app's estimate: its parts move in the code, where their numbers are)
    editSay(on ? (webOn() ? EDIT_HINT : 'Drag a part of the window to move it, or its corner to resize it. <kbd>Alt</kbd> moves the group it\'s in, and the code behind what you point at lights up pink. A part whose numbers are in the code (solid outline) moves there, ready to fine-tune; the rest say how they\'re placed.') : '');
    measure(); syncScroll(); placeTip();
    if (mode === 'unity') uSync();
  }
  $('btnEditor').addEventListener('click', () => setEditor(!editing));

  /* Ctrl+Z straight after a move puts the file back, move by move. The move is typed (as a fix is), but an engine's own
     Undo can't be relied on for it: WebKit (Linux, macOS) keeps one Undo for the whole page, frames and all, and the
     Preview rebuilt after a move left it with nothing to take back. Anything typed since, and it's the editor's Undo. */
  let movesBack = [];   // [{ sec, before, after }]: the file before and after each move, the last one last
  function moveMade(sec, before) {
    movesBack.push({ sec: sec.id, before, after: sec.text });
    if (movesBack.length > 50) movesBack.shift();
  }
  function moveBack(e) {
    if (OWN_UNDO) return;   // (IntuaCode's own Undo has the move as a step: see undoGo)
    if (!movesBack.length || !(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || String(e.key).toLowerCase() !== 'z') return;
    const m = movesBack[movesBack.length - 1], sec = activeSec();
    if (m.sec !== sec.id) return;
    syncText();
    if (sec.text !== m.after) { movesBack = []; return; }   // (typed since: the editor's own Undo)
    e.preventDefault(); e.stopPropagation();
    movesBack.pop();
    logAs('you', `Took back a move made in the Preview (Editor mode), in ${fileName(sec)}.`, () => setSecText(sec, m.before));
  }
  ta.addEventListener('keydown', moveBack, true);
  $('uTa').addEventListener('keydown', moveBack, true);

  /* Undo of IntuaCode's own, where the engine's can't be relied on. WebKit (the desktop app on macOS and Linux) keeps one
     Undo for the whole window, frames and all, and the Preview rebuilt (after typing, or a move) leaves it with nothing
     to take back. There, IntuaCode keeps each file's Undo itself: its text, step by step (typing in one step while it
     doesn't pause or turn from adding to taking away; anything else a step of its own, a change from outside the editor
     too), and Ctrl+Z, Ctrl+Shift+Z or Ctrl+Y, and the Edit menu's Undo and Redo, go through it. Elsewhere (Chromium:
     the browser, the desktop app on Windows) the engine's own Undo is per frame, and stays. (intuicode.undo.v1 says
     "own" or "engine" to choose.) */
  const OWN_UNDO = (() => {
    try { const v = localStorage.getItem('intuicode.undo.v1'); if (v === 'own') return true; if (v === 'engine') return false; } catch (_) { /* none */ }
    return /AppleWebKit/.test(navigator.userAgent) && !/Chrome\/|Chromium|Edg\//.test(navigator.userAgent);
  })();
  const undoBook = new Map();   // section id -> { steps: [text], at, last, kind }
  const undoSec = () => (mode === 'unity' ? uSec() : activeSec());
  // its text as it is now, a step of its own when it's changed since the last one (from outside the editor)
  function undoSeen(sec) {
    if (!sec) return null;
    let b = undoBook.get(sec.id);
    if (!b) { b = { steps: [sec.text], at: 0, last: 0, kind: null }; undoBook.set(sec.id, b); }
    else if (b.steps[b.at] !== sec.text) { b.steps.splice(b.at + 1); b.steps.push(sec.text); b.at = b.steps.length - 1; b.kind = null; }
    return b;
  }
  function undoNote(sec, kind) {
    const b = undoBook.get(sec.id);
    if (!b) return undoSeen(sec);
    if (b.steps[b.at] === sec.text) return b;
    const now = Date.now(), goesOn = kind && kind === b.kind && now - b.last < 800 && b.at === b.steps.length - 1 && b.at > 0;
    if (goesOn) b.steps[b.at] = sec.text;
    else { b.steps.splice(b.at + 1); b.steps.push(sec.text); b.at = b.steps.length - 1; if (b.steps.length > 400) { b.steps.shift(); b.at--; } }
    b.last = now; b.kind = kind;
    return b;
  }
  const undoBreak = (sec) => { const b = sec && undoBook.get(sec.id); if (b) { b.kind = null; b.last = 0; } };
  // -> true when there was a step to go to
  function undoGo(dir) {
    syncText();
    const sec = undoSec(), b = undoSeen(sec);
    if (!b) return false;
    const to = b.at + dir;
    if (to < 0 || to >= b.steps.length) return false;
    const was = sec.text, text = b.steps[to];
    b.at = to; b.kind = null; b.last = 0;
    setSecText(sec, text);
    // (the caret where it changed)
    if (mode === 'write' && sec.id === project.active) { let i = 0; while (i < was.length && i < text.length && was[i] === text[i]) i++; try { ta.setSelectionRange(i, i); } catch (_) { /* hidden */ } }
    return true;
  }
  function undoKey(e) {
    if (!OWN_UNDO || e.defaultPrevented || e.altKey || !(e.ctrlKey || e.metaKey)) return;
    const k = String(e.key).toLowerCase(), dir = k === 'z' ? (e.shiftKey ? 1 : -1) : k === 'y' && !e.shiftKey ? 1 : 0;
    if (!dir) return;
    e.preventDefault(); e.stopPropagation();
    undoGo(dir);
  }
  for (const el of [ta, $('uTa')]) {
    el.addEventListener('keydown', undoKey, true);
    el.addEventListener('beforeinput', (e) => {
      if (!OWN_UNDO) return;
      if (e.inputType === 'historyUndo' || e.inputType === 'historyRedo') { e.preventDefault(); undoGo(e.inputType === 'historyUndo' ? -1 : 1); return; }
      syncText(); undoSeen(undoSec());   // (as it was before this change)
    }, true);
  }
  // after the editor's own: the file's text is the new one by then
  function undoAfterInput(e) {
    if (!OWN_UNDO) return;
    syncText();
    const t = e.inputType || '';
    undoNote(undoSec(), /^delete/.test(t) ? 'delete' : /^(?:insertText|insertLineBreak|insertParagraph)$/.test(t) ? 'insert' : null);
  }
  // each page the Preview loads is told it's in Editor mode, and a move waiting to be checked asks the rebuilt page
  // (the frame's load, and the page's own word that it's loaded: either one will do, and a second asks again harmlessly)
  function editPageLoaded() {
    const w = $('preview').contentWindow;
    if (!editing || !w) return;
    w.postMessage({ intuicodeEdit: true }, '*');
    if (editCheck) w.postMessage({ intuicodeWhere: editCheck.line }, '*');
  }
  $('preview').addEventListener('load', editPageLoaded);

  function editSay(html, bad) {
    const bar = $('editBar');
    bar.hidden = !html || !editing;
    if (bar.hidden) return;
    bar.classList.toggle('bad', !!bad);
    bar.innerHTML = `<span class="ed-dot" aria-hidden="true"></span><span>${html}</span>`;
  }
  const editGo = (sec, line) => `<button type="button" class="linklike" data-link-go="${escHtml(sec.id)}" data-link-line="${line}">${escHtml(fileName(sec))} <span class="dim">line ${line + 1}</span></button>`;
  $('editBar').addEventListener('click', (e) => {
    if (e.target.closest('[data-bar-close]')) { $('editBar').hidden = true; return; }
    const b = e.target.closest('[data-link-go]');
    if (b) openSection(b.dataset.linkGo, +b.dataset.linkLine);
  });
  /* The page puts the dragged element back where its code says (a move that couldn't be written). */
  function editUndo() { const w = $('preview').contentWindow; if (w) w.postMessage({ intuicodeEditUndo: true }, '*'); }
  /* The project with some files' text changed, to compile before anything is written. */
  const withTexts = (pairs) => ({ ...project, sections: project.sections.map(s => { const p = pairs.find(([x]) => x === s); return p ? { ...s, text: p[1] } : s; }) });

  /* An element with no name gets one in its sentence, so Styling can point at it. Each way of saying it is
     compiled first, and the one kept makes exactly the same page with only that id added. -> { name, text } or null */
  function nameInStructure(page, d, others) {
    const lines = page.text.split('\n'), line = lines[d.line], r0 = secResult(page.id), before = r0 && r0.previewText;
    if (line == null || !line.trim() || !before) return null;
    const ids = new Set(Object.keys((compiled.web && compiled.web.ids) || {}));
    const taken = (n) => ids.has(n) || new RegExp(`(^|[^\\w-])${n}([^\\w-]|$)`, 'im').test(others);
    const name = ARR.nameFor(d, taken);
    for (const said of ARR.namings(line, name)) {
      const text = lines.map((l, i) => (i === d.line ? said : l)).join('\n');
      const r = compileAll(withTexts([[page, text]])).results[page.id];
      if (r && r.info[d.line] && !r.info[d.line].errs.length && ARR.namedOnly(before, r.previewText || '', name, d.line)) return { name, text };
    }
    return null;
  }

  /* The move written into the open Styling file (it's the one shown) as typing: its sentence replaced, or a new line
     after the one before it, so it's one edit that Undo takes back. In Unity, a new line after a green part joins it;
     one after code is made a green part of its own (Undo takes the line, and the part with it). */
  function typeMove(sty, w) {
    if (OWN_UNDO) { undoSeen(sty); undoBreak(sty); }
    const before = sty.text.split('\n'), after = w.text.split('\n'), line = after[w.line], fresh = after.length > before.length;
    if (mode === 'unity' && unity.id === sty.id) {
      const lines = uLines(), ex = unity.lang && UNITY.EXACT[unity.lang] ? line.match(UNITY.EXACT[unity.lang]) : null, shown = ex ? ex[1] + ex[2] : line;
      if (lines.length !== before.length) { uSetText(w.text); return; }   // (not line for line: written as it is)
      const at = fresh ? Math.max(w.line - 1, 0) : w.line, start = uPosOf(at), end = start + lines[at].length;
      uCaret = uRegionAt(at);
      const lone = fresh && uCaret < 0;
      uTa.focus();
      if (!fresh) uTa.setSelectionRange(start, end);
      else if (w.line === 0) uTa.setSelectionRange(0, 0);
      else uTa.setSelectionRange(end, end);
      document.execCommand('insertText', false, !fresh ? shown : w.line === 0 ? shown + '\n' : '\n' + shown);
      if (lone && !ex && unity.lang) { unity.regions.push({ from: w.line, to: w.line, original: null, words: [line], base: '' }); uCommit(); renderUnity(); }
      uTools();
      return;
    }
    const pos = (n) => before.slice(0, n).reduce((k, l) => k + l.length + 1, 0);
    if (!fresh) insertText(line, pos(w.line), pos(w.line) + before[w.line].length);
    else if (w.line === 0) insertText(line + '\n', 0, 0);
    else { const e = pos(w.line - 1) + before[w.line - 1].length; insertText('\n' + line, e, e); }
    closeAc();
  }

  /* A drop in the Preview: { line, id, tag, text, dx, dy, x, y, position, left, top }, from the page. */
  function moveFromPreview(d) {
    if (!editing || !ARR) return;
    const sizing = d.type === 'resize', act = sizing ? 'resized' : 'moved';
    const pg = previewInfo && previewInfo.page, page = pageAt(d.page), sty = pg && pg.styling;
    const what = `<code>&lt;${escHtml(String(d.tag || ''))}&gt;</code>`;
    const fail = (html) => { editUndo(); editSay(html, true); };
    if (!page || !isSentences(page) || !Number.isInteger(d.line)) return fail(`That ${what} isn't from a page IntuaCode writes, so it can't be ${act} from here.`);
    if (!sty || !isSentences(sty)) return fail(`${escHtml(fileName(page))} has no Styling file to write the ${sizing ? 'size' : 'move'} in.`);
    syncText(); compile();   // (what was just typed counts)
    // (a size: its shape kept for a page, a picture, a video or a drawing, or a box holding only one; or with Shift)
    const off = sizing ? ARR.sizes({ ...d, kept: !!d.kept || ARR.keepsShape(d.tag, d.only) }) : ARR.offsets(d);
    if (off.why) return fail(escHtml(off.why));
    let name = d.id, structure = null;
    if (!name) {
      // (a name Styling or Mechanics already says would suddenly mean this element; Structure's own words, such as
      // "add a header", aren't names, and the names it gives are known from compiling it)
      const named = nameInStructure(page, d, [sty, pg.mechanics].filter(Boolean).map(s => s.text).join('\n'));
      if (!named) {
        openSection(page.id, d.line);
        return fail(`This ${what} has no name, so Styling can't point at it, and it couldn't be given one here. Give it one in its sentence (open now): add "called …".`);
      }
      name = named.name; structure = named.text;
    }
    // checked before anything is written: the sentence compiles, as a rule for that element
    const w = ARR.withMove(sty.text, secResult(sty.id), name, off.props, off.drop);
    const tr = compileAll(withTexts([[sty, w.text], ...(structure != null ? [[page, structure]] : [])])).results[sty.id];
    const inf = tr && tr.info[w.line];
    if (!inf || inf.errs.length || ARR.styleLine(w.text, tr, name) !== w.line) {
      return fail(`The ${sizing ? 'size' : 'move'} couldn't be written as a style for <code>${escHtml(name)}</code>${inf && inf.errs.length ? ': ' + escHtml(inf.errs[0]) : '.'}`);
    }
    const dirs = sizing ? `to ${ARR.sized(off.box.w, off.box.h)}${off.kept ? ', its shape kept' : ''}` : ARR.moved(d.dx, d.dy);
    // typed into Styling, as a fix is, so the editor's own Undo (Ctrl+Z) takes the move back; unless opening Styling
    // would change which page the Preview shows (another page of the site is open), when it's written in place
    const typed = !pg.html || pg.html === (compiled.page && compiled.page.structure), was = sty.text;
    logAs('you', `${sizing ? 'Resized' : 'Moved'} ${name} ${dirs} in the Preview (Editor mode)${structure != null ? `, naming it in ${fileName(page)}` : ''}.`, () => {
      if (structure != null) {
        page.text = structure;
        if (page.id === project.active) { ta.value = structure; if (mode === 'unity') unityShow(); }
      }
      if (typed) { if (project.active !== sty.id) openSection(sty.id, w.line); typeMove(sty, w); }   // (already open: its Undo goes on, move by move)
      else { sty.text = w.text; if (sty.id === project.active) ta.value = sty.text; }
    });
    if (editCheck) { clearTimeout(editCheck.timer); clearInterval(editCheck.poll); }
    editCheck = { line: d.line, x: d.x + (d.dx || 0), y: d.y + (d.dy || 0), size: sizing ? off.box : null, name, sec: sty.id, at: w.line, dirs, typed };
    typingLine = -1;
    refreshAll(); save(); autosave();
    if (typed) moveMade(sty, was);
    editSay(`${sizing ? 'Resizing' : 'Moving'} <code>${escHtml(name)}</code> ${dirs}: written in ${editGo(sty, w.line)}. Checking the page…`);
    // (the time before the rebuild: the rebuilt page's own start is when the frame is given it, inside runWebsite, so
    // a time taken after it, on a busy computer, is later than the very page it's waiting for)
    const since = Date.now();
    clearTimeout(previewTimer);
    runWebsite(false);
    // a page slow to rebuild says so, and its answer still checks the move when it comes; the page is asked again every
    // second meanwhile (its load, or its word that it's loaded, can go missing), and only the rebuilt one's answer counts
    const c = editCheck;
    c.since = since;
    c.pid = d.pid || null;   // (the page the move was made on: its answers aren't the rebuilt page's)
    c.timer = setTimeout(() => {
      if (editCheck !== c) return;
      editSay(`Written in ${editGo(sty, c.at)}. The page hasn't said where <code>${escHtml(name)}</code> is yet, so the ${sizing ? 'size' : 'move'} isn't checked yet.`, true);
    }, 8000);
    c.poll = setInterval(() => {
      if (editCheck !== c) return clearInterval(c.poll);
      const w = $('preview').contentWindow;
      if (w) w.postMessage({ intuicodeWhere: c.line }, '*');
    }, 1000);
  }
  /* The rebuilt page says where the element is: it's where it was dropped, or something else wins. */
  function editChecked(d) {
    const c = editCheck;
    if (!c || d.line !== c.line) return;
    // (the page the move was made on, still showing the drag: only a page rebuilt since counts. By its own id; a page
    // with none, by when it started, against a time taken before the rebuild, 20 ms for two processes' clocks)
    if (c.pid ? d.pid === c.pid : (d.born && c.since && d.born < c.since - 20)) return;
    editCheck = null;
    clearTimeout(c.timer); clearInterval(c.poll);
    const sty = project.sections.find(s => s.id === c.sec), at = sty ? editGo(sty, c.at) : 'Styling';
    if (!d.found) return editSay(`<code>${escHtml(c.name)}</code> isn't on the rebuilt page, so the ${c.size ? 'size' : 'move'} written in ${at} can't be checked.`, true);
    if (c.size) {
      // (within 2px: a shape kept makes the height from the width, a fraction rounded)
      if (Math.abs(d.w - c.size.w) <= 2 && Math.abs(d.h - c.size.h) <= 2) return editSay(`Resized <code>${escHtml(c.name)}</code> ${c.dirs}, and the page shows it so. Written in ${at}, ready to fine-tune${c.typed ? ' (<kbd>Ctrl+Z</kbd> there takes it back)' : ''}.`);
      return editSay(`The page makes <code>${escHtml(c.name)}</code> ${ARR.sized(d.w, d.h)}, not the ${ARR.sized(c.size.w, c.size.h)} it was resized to: another style wins over the one written in ${at} (a max-width, say, or the box it's in). With Project Link on, pointing at it lights up the rules that style it.`, true);
    }
    if (Math.abs(d.x - c.x) <= 1 && Math.abs(d.y - c.y) <= 1) return editSay(`Moved <code>${escHtml(c.name)}</code> ${c.dirs}, and the page shows it there. Written in ${at}, ready to fine-tune${c.typed ? ' (<kbd>Ctrl+Z</kbd> there takes it back)' : ''}.`);
    editSay(`The page puts <code>${escHtml(c.name)}</code> at ${d.x}, ${d.y}, not where it was dropped (${c.x}, ${c.y}): another style wins over the one written in ${at}. With Project Link on, pointing at it lights up the rules that style it.`, true);
  }


  /* ------------------------------------------------------------------ */
  /* The GUI estimate: an app's windows (tkinter, JUCE) drawn in the     */
  /* Preview from its code (lang/gui.js), each part marked exact, laid   */
  /* out by rules, or a sketch. Editor mode works on it as on a page: a  */
  /* drag of a part whose numbers are in the code is typed into the code */
  /* (Undo takes it back), and the estimate is read again to check it.   */
  /* ------------------------------------------------------------------ */

  const GUI = window.IntuiGui;
  const GUI_FILE = /\.(?:pyw?|cpp|cc|cxx|h|hpp|hh)$/i;
  let guiCache = { key: null, est: null, files: null }, guiShown = null;   // guiShown: what the Preview shows, { est, files, list: [{ node, parent, win }] }
  /* The estimate of the project's windows, read from its code as it's written to disk (again only when that changes);
     null for a website (it shows itself) or code with no windows IntuaCode can read. */
  function guiEstimate() {
    if (!GUI || webOn()) return null;
    const files = project.sections.filter(s => GUI_FILE.test(s.path || '')).map(s => ({ path: s.path, code: isSentences(s) ? codeOf(s) : s.text }));
    if (!files.length) return null;
    const key = files.map(f => f.path + '\u0001' + f.code).join('\u0002');
    if (guiCache.key !== key) { try { guiCache = { key, est: GUI.estimate(files), files }; } catch (e) { console.error(e); guiCache = { key, est: { windows: [], notes: [] }, files }; } }
    return guiCache.est.windows.length ? guiCache : null;
  }
  const guiAt = (made) => { const t = made ? new Date(made) : null; return t && !isNaN(t) ? t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'just now'; };
  const guiOn = () => !!guiEstimate();
  document.addEventListener('click', (e) => { if (e.target.closest('#btnMeasure')) measureApp(); });
  const guiList = (est) => { const list = []; for (const w of est.windows) for (const { node, parent } of GUI.flat(w)) list.push({ node, parent, win: w }); return list; };
  const escAttr = (s) => escHtml(s).replace(/'/g, '&#39;');

  /* The page the Preview shows: each window with its parts as boxes, nested as the code nests them (so Alt moves the
     group a part is in), with IntuaCode's helper (pointing, dragging, Project Link). */
  function guiPage(est, list, extra = {}) {
    const at = new Map(list.map((it, i) => [it.node, i]));
    const HOW = { exact: 'exact: the code says these numbers', rules: 'laid out by rules: the arrangement is right, the sizes are estimated', sketch: 'a sketch: the program works this out when it runs', measured: 'measured in the running app', window: '' };
    const box = (n, px, py) => {
      const round = n.kind === 'slider' && Math.abs(n.w - n.h) < 6 ? ' round' : '';
      const tip = [n.type && n.name ? `${n.type} ${n.name}` : n.type || n.name, HOW[n.how], n.why].filter(Boolean).join(' · ');
      return `<div class="n k-${n.kind} h-${n.how}${n.many ? ' many' : ''}${round}" data-ic-line="${at.get(n)}" id="${escAttr(n.id)}" title="${escAttr(tip)}" style="left:${n.x - px}px;top:${n.y - py}px;width:${Math.max(n.w, 2)}px;height:${Math.max(n.h, 2)}px">`
        + `<span class="t">${escHtml(n.label || n.name || n.kind)}${n.many ? ` <b>×${typeof n.many === 'number' ? n.many : 'n'}</b>` : ''}</span>${n.children.map(c => box(c, n.x, n.y)).join('')}</div>`;
    };
    const wins = est.windows.map((w, wi) => {
      const pic = extra.pictures && extra.pictures[wi];
      const r = w.root, bottom = Math.max(w.h, ...GUI.flat(w).map(x => x.node.y + x.node.h)), right = Math.max(w.w, ...GUI.flat(w).map(x => x.node.x + x.node.w));
      return `<section class="win t-${/JUCE|ImGui/.test(w.toolkit) ? 'juce' : 'tk'}"><header>${escHtml(w.title)}<span>${w.w} × ${w.h} · ${escHtml(w.toolkit)}${bottom > w.h || right > w.w ? (est.measured ? ' · parts run past the window' : ' · the sketch runs past the window') : ''}</span></header>`
        + `<div class="client${pic ? ' pic' : ''}" data-ic-line="${at.get(r)}" id="${escAttr(r.id)}" title="${escAttr(r.why || '')}" style="width:${right}px;height:${bottom}px${pic ? `;background-image:url(${pic});background-size:${w.w}px ${w.h}px` : ''}">${r.children.map(c => box(c, 0, 0)).join('')}`
        + `${bottom > w.h ? `<div class="edge" style="top:${w.h}px;width:${right}px"></div>` : ''}${right > w.w ? `<div class="edge v" style="left:${w.w}px;height:${bottom}px"></div>` : ''}</div></section>`;
    }).join('');
    const notes = est.notes.length ? `<ul class="notes">${est.notes.map(n => `<li>${escHtml(n)}</li>`).join('')}</ul>` : '';
    const top = est.measured
      ? `<b>Measured in the running app at ${escHtml(guiAt(est.made))}</b> (${escHtml(est.toolkits.join(' and '))}): every part where the app really put it, linked to its code. It shows until the code changes.`
      : `<b>An estimate of the app's ${est.windows.length > 1 ? 'windows' : 'window'}, read from its code</b> (${escHtml(est.toolkits.join(' and '))}). Fonts and native controls differ when it runs.${extra.stale ? ` The measurement from ${escHtml(guiAt(extra.stale))} is older than the code: Measure again.` : ''}`;
    const key = est.measured ? '<div class="key"><span><i style="border-color:#7fe0a8"></i>measured: where the running app put it</span></div>'
      : '<div class="key"><span><i></i>exact: the code says the numbers</span><span><i style="border-style:dashed"></i>laid out by rules (sizes estimated)</span><span><i style="border-style:dotted"></i>a sketch: worked out when it runs</span></div>';
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><script>${previewHelper()}</script><title>Estimate</title><style>
html,body{margin:0;background:#202227;color:#cfd3da;font:12px/1.45 system-ui,"Segoe UI",sans-serif}
.top{padding:10px 16px 4px;color:#9aa3ad}.top b{color:#e8eaed}.key{display:flex;flex-wrap:wrap;gap:4px 16px;margin-top:4px}
.key i{display:inline-block;width:18px;height:10px;margin-right:6px;vertical-align:-1px;border:1.5px solid #8ab4f8;border-radius:2px}
.win{margin:8px 16px 22px;display:inline-block;vertical-align:top}.win header{background:#33363d;color:#e8eaed;padding:6px 10px;border-radius:7px 7px 0 0;font-weight:600}
.win header span{font-weight:400;color:#9aa3ad;margin-left:10px}.client{position:relative;overflow:visible}
.t-tk .client{background:#ececec;color:#111}.t-juce .client{background:#2a2c31;color:#e6e6e6}
.n{position:absolute;box-sizing:border-box;border:1px solid rgba(0,0,0,.4);border-radius:3px;overflow:visible}.t-juce .n{border-color:rgba(255,255,255,.3)}
.n>.t{position:absolute;left:4px;right:4px;top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px;pointer-events:none}
.n>.t b{font-weight:600;opacity:.7}.h-rules{border-style:dashed}.h-sketch{border-style:dotted;border-width:1.5px}
.k-frame{background:rgba(127,127,127,.07)}.k-button{background:linear-gradient(#fdfdfd,#dadada)}.t-juce .k-button{background:linear-gradient(#545862,#41444c)}
.k-button>.t,.k-check>.t,.k-label>.t{top:50%;transform:translateY(-50%)}.k-button>.t{text-align:center}
.k-label{border-color:rgba(127,127,127,.35);background:transparent}
.k-entry,.k-text,.k-list,.k-canvas,.k-choice{background:#fff}.t-juce .k-entry,.t-juce .k-text,.t-juce .k-list,.t-juce .k-choice{background:#1a1b1f}
.k-slider{background:linear-gradient(transparent 44%,rgba(127,127,127,.55) 44%,rgba(127,127,127,.55) 56%,transparent 56%)}.k-slider.round{border-radius:50%;background:radial-gradient(circle,rgba(127,127,127,.35) 55%,transparent 56%)}
.many{box-shadow:4px 4px 0 -1px rgba(127,127,127,.4),8px 8px 0 -2px rgba(127,127,127,.25)}
.h-measured{border-color:rgba(60,170,110,.85)!important;border-style:solid}.client.pic{background-repeat:no-repeat}
.client.pic .n{background:rgba(127,224,168,.06)!important;color:transparent}.client.pic .n:hover{color:inherit}
.edge{position:absolute;left:0;border-top:2px dashed rgba(240,120,120,.8);pointer-events:none}.edge.v{top:0;border-top:0;border-left:2px dashed rgba(240,120,120,.8)}
.notes{margin:0 16px 20px;padding-left:18px;color:#d9b38c}.notes li{margin:3px 0}
</style></head><body><div class="top">${top}
${key}</div>${wins}${notes}</body></html>`;
  }
  function runGui(announce) {
    const g = guiEstimate();
    if (!g) return;
    const m = guiMeasure && guiMeasure.at.get(g.key), est = m ? m.view : g.est;
    guiShown = { ...g, est, code: g.est, list: guiList(est), measuredView: !!m };   // (code: the estimate, what a move changes)
    previewInfo = null;
    setFrame('one');
    showPreviewPage(guiPage(est, guiShown.list, { pictures: m ? m.pictures : null, stale: guiMeasure && !m ? guiMeasure.made : null }), announce);
    if (guiMeasure && !m && !editing) $('editBar').hidden = true;   // (the page says it's older than the code)
    if (announce) showBottom('preview');
    $('btnMeasure').hidden = !desk.on || $('previewWrap').hidden;
  }

  /* Measure: the running app says where its parts are (a probe), and the Preview draws that, linked to the code, until
     the code changes. tkinter: IntuaCode runs the program for a moment, its window out of sight. JUCE: the app writes
     its report when it runs with INTUACODE_LAYOUT set (IntuaCodeProbe.h), and Measure reads it from the project's
     folder; without one, Measure copies the probe and says how. */
  function measureSay(html, bad) {   // (in the bar over the Preview, Editor mode or not)
    const bar = $('editBar');
    bar.hidden = false;
    bar.classList.toggle('bad', !!bad);
    bar.innerHTML = `<span class="ed-dot" aria-hidden="true"></span><span>${html}</span>${editing ? '' : '<button type="button" class="linklike ed-close" data-bar-close title="Close this">Close</button>'}`;
  }
  async function measureApp() {
    const g = guiEstimate();
    if (!g || !GUI) return;
    if (!desk.on) return measureSay('Measuring runs the app, which the desktop app does. Here, the Preview shows the estimate read from its code.', true);
    // the probe for its toolkit: a Python one IntuaCode runs, or a header the app carries (its report read from the folder)
    const PY = { tkinter: { file: 'probe_tk.py', text: GUI.TK_PROBE, uses: /\btkinter\b/, lib: 'tkinter', inside: /[\\/]tkinter[\\/]/ },
      'PySide/PyQt': { file: 'probe_qt.py', text: GUI.QT_PY_PROBE, uses: /\b(?:PySide[26]|PyQt[56])\b/, lib: 'Qt', inside: /[\\/](?:PySide[26]|PyQt[56])[\\/]/ },
      wxPython: { file: 'probe_wx.py', text: GUI.WX_PROBE, uses: /\bimport\s+wx\b|\bfrom\s+wx\b/, lib: 'wx', inside: /[\\/]wx[\\/]/ } };
    const kit = g.est.toolkits.map(t => PY[t]).find(Boolean), opened = guiOpened;
    const btn = $('btnMeasure');
    btn.disabled = true;
    try {
      if (kit) {
        if (!desk.python) return measureSay(`Measuring a ${kit.lib} app runs it with Python, and no Python was found on this computer.`, true);
        const py = startSec().lang === 'python' && kit.uses.test(codeOf(startSec())) ? startSec() : project.sections.find(s => s.lang === 'python' && kit.uses.test(codeOf(s)));
        if (!py) return measureSay(`No Python file here opens a ${kit.lib} window to measure.`, true);
        measureSay(`Running ${escHtml(fileName(py))} for a moment, its window out of sight, to measure it…`);
        const dir = desk.folder || await invoke('scratch_folder');
        for (const s of project.sections) await invoke('write_text', { path: join(dir, fileName(s)), content: codeOf(s) });
        await invoke('write_text', { path: join(dir, '.intuicode/' + kit.file), content: kit.text });
        const [code, out, err] = await invoke('run_capture', { program: desk.python[0], args: ['-u', join(dir, '.intuicode/' + kit.file), fileName(py)], cwd: dir });
        const report = GUI.reportIn(out);
        // (ended by the probe, which says where it was: the innermost line of the program's own code)
        const timedOut = /^Timeout \(/m.test(err || ''), at = timedOut && String(err).split('\n').map(l => /^\s*File "(.+?)", line (\d+)/.exec(l))
          .find(m => m && !/(^|[\\/])probe_\w+\.py$|^<frozen /.test(m[1]) && !kit.inside.test(m[1]));
        if (!report) return measureSay(timedOut ? `The app didn't open its window within 25 seconds, so it was ended${at ? `; it was at ${escHtml(at[1].split(/[\\/]/).pop())} line ${at[2]}` : ''}.`
          : `The app didn't say where its parts are${err ? `: ${escHtml(String(err).trim().split('\n').pop())}` : '.'}`, true);
        if (!report.windows.length) return measureSay(escHtml(report.note || 'The app ran without opening a window.'), true);
        // (a probe that can, Qt's, sends each window's picture with it)
        return measured(report, g, report.windows.map(w => (w && typeof w.pictureData === 'string' && w.pictureData ? 'data:image/png;base64,' + w.pictureData : null)), opened);
      }
      // a C++ app with its own probe (JUCE, Qt, Dear ImGui): its report in the project's folder
      const HEADER = { Qt: { file: 'IntuaCodeQtProbe.h', text: GUI.QT_PROBE, how: 'add it to the app, call <code>intuacode::probeQtLayoutSoon();</code> after its window is shown' },
        'Dear ImGui': { file: 'IntuaCodeImGuiProbe.h', text: GUI.IMGUI_PROBE, how: 'define <code>IMGUI_ENABLE_TEST_ENGINE</code> in imconfig.h, include it in one .cpp with <code>INTUACODE_IMGUI_PROBE_IMPLEMENTATION</code> defined, call <code>intuacode::imguiProbeFrame();</code> after each <code>ImGui::Render()</code>' } };
      const head = g.est.toolkits.map(t => HEADER[t]).find(Boolean) || { file: 'IntuaCodeProbe.h', text: GUI.JUCE_PROBE, how: 'add it to the app, call <code>intuacode::probeLayoutSoon();</code> after its window is shown' };
      let text = null;
      if (desk.folder) { try { text = await invoke('read_text', { path: join(desk.folder, 'intuacode-layout.json') }); } catch (_) { text = null; } }
      let report = null;
      try { report = text ? JSON.parse(text) : null; } catch (_) { report = null; }
      if (!report || report.intuacode !== 'layout') {
        await copyText(head.text, btn, 'Measure');
        return measureSay(`No measurement yet${desk.folder ? '' : ' (save the project to a folder first: the app writes it there)'}. <b>${head.file}</b> is copied: ${head.how}, run it with <code>INTUACODE_LAYOUT=${escHtml(desk.folder ? join(desk.folder, 'intuacode-layout.json') : '…/intuacode-layout.json')}</code>, then press Measure again.`);
      }
      // each window's picture, beside the report
      const pictures = [];
      for (const w of report.windows || []) {
        let url = null;
        if (w && typeof w.picture === 'string' && /^[\w.-]+\.png$/i.test(w.picture)) { try { url = 'data:image/png;base64,' + await invoke('read_bytes', { path: join(desk.folder, w.picture) }); } catch (_) { url = null; } }
        pictures.push(url);
      }
      return measured(report, g, pictures, opened);
    } catch (e) {
      measureSay(`Measuring didn't work: ${escHtml(String(e))}`, true);
    } finally { btn.disabled = false; }
  }
  function measured(report, g, pictures, opened) {
    if (opened !== guiOpened) return;   // (another project opened while it ran)
    const view = GUI.measured(report, g.est);
    if (!view || !view.windows.length) return measureSay('The report had no windows in it.', true);
    guiMeasure = { made: report.made || new Date().toISOString(), at: new Map([[g.key, { view, pictures }]]) };
    runGui(true);
    const parts = view.windows.reduce((n, w) => n + GUI.flat(w).length - 1, 0);
    // (a part is linked to its code only where that's sure: say how many, when it isn't all of them)
    const linked = view.windows.reduce((n, w) => n + GUI.flat(w).filter(x => x.parent && x.node.eid).length, 0);
    const some = linked < parts ? ` ${linked} of them ${linked === 1 ? 'is' : 'are'} linked to their code; the code read here doesn't say which the others are.` : '';
    measureSay(`Measured in the running app at ${guiAt(guiMeasure.made)}: ${parts} part${parts === 1 ? '' : 's'}, each where the app really puts it.${some} It shows until the code changes.`);
  }
  function runPreview(announce) { if (webOn()) runWebsite(announce); else runGui(announce); }

  /* Project Link and Editor mode on the estimate: a part lights up its code, where it's placed first (where a move
     goes), then where it's made, added and what it does. A press in Editor mode opens the line that places it. */
  function guiLink(d) {
    if (!(layout.link || editing) || !guiShown || d.type !== 'link') return;
    const it = d.none ? null : guiShown.list[d.line];
    link.el = it ? { tag: it.node.type || it.node.kind, id: it.node.name || '', classes: [], line: d.line, ev: d.ev, page: d.page } : null;
    link.run = null;
    const lines = new Map(), ORDER = { placed: 0, made: 1, shown: 2, does: 3 };
    if (it) for (const s of [...it.node.src].sort((a, b) => (ORDER[a.role] ?? 9) - (ORDER[b.role] ?? 9))) {
      const sec = project.sections.find(x => x.path === s.path);
      if (!sec) continue;
      const li = isSentences(sec) ? textLineOf(sec, s.line) : s.line;
      (lines.get(sec.id) || lines.set(sec.id, new Set()).get(sec.id)).add(li);
    }
    link.lines = lines;
    if (it && editing && d.ev === 'click') {
      const p = it.node.src.find(s => s.role === 'placed') || it.node.src[0], sec = p && project.sections.find(x => x.path === p.path);
      if (sec && sec.id !== project.active) openSection(sec.id, isSentences(sec) ? textLineOf(sec, p.line) : p.line);
    }
    showLink(!!(d.ev && d.ev !== 'hover'));
  }

  /* A code line changed in a project file: the file's text with it (in a file of sentences, only an exact line, as
     python: … or c++: …, can take new code). -> { text, line } or { why } */
  function codeEdit(sec, codeLine, was, code) {
    const lines = sec.text.split('\n');
    if (!isSentences(sec)) {
      if (lines[codeLine] == null || lines[codeLine].trim() !== String(was).trim()) return { why: `${fileName(sec)} has changed since the estimate was read: try again.` };
      lines[codeLine] = code;
      return { text: lines.join('\n'), line: codeLine };
    }
    const li = textLineOf(sec, codeLine), L = lines[li], lang = sec.lang === 'arduino' ? 'arduino' : sec.lang;
    const ex = UNITY && UNITY.EXACT[lang] && L != null ? L.match(UNITY.EXACT[lang]) : null;
    if (!ex) return { why: `It's placed by a line said in sentences (${fileName(sec)}, line ${li + 1}): change its numbers there.` };
    if (ex[2].trim() !== String(was).trim()) return { why: `${fileName(sec)}, line ${li + 1} doesn't line up with its code: change its numbers there.` };
    lines[li] = L.slice(0, L.length - ex[2].length) + String(code).trim();
    return { text: lines.join('\n'), line: li };
  }

  /* A drop on the estimate: the part's numbers in the code change (typed, so Undo takes it back), and the estimate is
     read again from the code to check it's where it was dropped (or, in a grid, in the cell). */
  function moveInGui(d) {
    if (!editing || !guiShown || !GUI) return;
    const it = guiShown.list[d.line], fail = (html) => { editUndo(); editSay(html, true); };
    if (!it) return fail('That isn\'t a part of the estimate.');
    syncText();
    // a measured part moves as the code's part it stands for (its numbers, its row and column: the same code); a resize
    // (its corner) is its size in the same line
    const sizing = d.type === 'resize';
    const name = it.node.name || it.node.kind, src = guiShown.measuredView ? it.node.eid != null && guiList(guiShown.code).find(x => x.node.id === it.node.eid) : it;
    if (!src) return fail(`<code>${escHtml(name)}</code>: ${escHtml(it.node.why || 'Nothing in the code places it.')}`);
    const r = sizing ? GUI.resize(guiShown.files, src.node, d.w, d.h) : GUI.move(guiShown.files, src.node, d.dx, d.dy, src.parent);
    if (r.why) return fail(`<code>${escHtml(name)}</code>: ${escHtml(r.why)}`);
    const sec = project.sections.find(s => s.path === r.path), file = guiShown.files.find(f => f.path === r.path);
    if (!sec || !file) return fail(`<code>${escHtml(name)}</code>: its code isn't in the project.`);
    const e = codeEdit(sec, r.line, String(file.code).replace(/\r\n?/g, '\n').split('\n')[r.line], r.text);
    if (e.why) return fail(`<code>${escHtml(name)}</code>: ${escHtml(e.why)}`);
    const dirs = sizing ? `to ${ARR.sized(r.w, r.h)}` : r.row != null ? `to row ${r.row}, column ${r.column}` : ARR.moved(d.dx, d.dy);
    const was = sec.text;
    logAs('you', `${sizing ? 'Resized' : 'Moved'} ${name} ${dirs} in the Preview's estimate (Editor mode).`, () => {
      if (project.active !== sec.id) openSection(sec.id, e.line);
      typeMove(sec, e);
    });
    typingLine = -1;
    refreshAll(); save(); autosave();
    moveMade(sec, was);   // (Ctrl+Z straight after puts it back)
    // read again from the code: is it where it was dropped (or in the cell it was dropped in)? (A measured part: where
    // the code put it before, as read, moved by as much.)
    const was0 = src.node, g = guiEstimate(), now = g && guiList(g.est).find(x => x.node.id === was0.id), at = `${editGo(sec, e.line)}`;
    const there = now && (sizing ? Math.abs(now.node.w - r.w) <= 1 && Math.abs(now.node.h - r.h) <= 1
      : r.row != null ? now.node.cell && now.node.cell.r === r.row && now.node.cell.c === r.column
      : Math.abs(now.node.x - (was0.x + Math.round(d.dx))) <= 1 && Math.abs(now.node.y - (was0.y + Math.round(d.dy))) <= 1);
    // the code places it with numbers, relative to its group, so the running app puts it as far from where it measured:
    // the measurement holds for the code as it is now (less the window's picture, which showed it where it was)
    const cur = there && guiShown.measuredView && guiMeasure && r.row == null && guiMeasure.at.get(guiShown.key);
    if (cur) {
      // (a size: the numbers are its size, so it's that size where it was; a window, its window's size)
      const ddx = sizing ? 0 : now.node.x - was0.x, ddy = sizing ? 0 : now.node.y - was0.y;
      const shift = (n) => ({ ...n, x: n.x + ddx, y: n.y + ddy, children: n.children.map(shift) });
      const carry = (n) => n === it.node ? { ...shift(n), ...(sizing ? { w: r.w, h: r.h } : {}), estimate: { ...n.estimate, x: now.node.x, y: now.node.y, w: now.node.w, h: now.node.h } } : { ...n, children: n.children.map(carry) };
      const wi = cur.view.windows.indexOf(it.win);
      guiMeasure.at.set(g.key, { view: { ...cur.view, windows: cur.view.windows.map(w => w === it.win ? { ...w, ...(sizing && it.node.kind === 'window' ? { w: r.w, h: r.h } : {}), root: carry(w.root) } : w) },
        pictures: cur.pictures && cur.pictures.map((u, i) => i === wi ? null : u) });
      if (guiMeasure.at.size > 60) guiMeasure.at.delete(guiMeasure.at.keys().next().value);
    }
    if (there) editSay(`${sizing ? 'Resized' : 'Moved'} <code>${escHtml(name)}</code> ${dirs}, and the code ${sizing ? 'makes it so' : 'puts it there'}. Written in ${at}, ready to fine-tune (<kbd>Ctrl+Z</kbd> there takes it back).`);
    else if (sizing) editSay(`Written in ${at}, but read again, the code makes <code>${escHtml(name)}</code> ${now ? ARR.sized(now.node.w, now.node.h) : 'nothing it can show'}, not the size it was dragged to.`, true);
    else editSay(`Written in ${at}, but read again, the code puts <code>${escHtml(name)}</code> ${now ? `at ${now.node.x}, ${now.node.y}` : 'nowhere it can show'}, not where it was dropped.`, true);
    clearTimeout(previewTimer);
    runGui(false);
  }

  // the line between the code and the page: drag it to change how wide the page is (remembered)
  const editGrip = $('editGrip');
  function setEditCol(px) {
    const r = $('work').getBoundingClientRect();
    layout.editCol = Math.round(Math.min(Math.max(px, 280), Math.max(r.width - 320, 280)));
    $('work').style.setProperty('--edit-col', layout.editCol + 'px');
  }
  const afterEditCol = () => { store.set(LAYOUT_KEY, layout); syncScroll(); placeTip(); if (mode === 'unity') uSync(); };
  editGrip.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    editGrip.setPointerCapture(e.pointerId);
    document.body.classList.add('resizing', 'cols');   // the preview frame mustn't swallow the drag
    const move = (ev) => setEditCol($('work').getBoundingClientRect().right - ev.clientX);
    const up = () => {
      document.body.classList.remove('resizing', 'cols');
      editGrip.removeEventListener('pointermove', move); editGrip.removeEventListener('pointerup', up); editGrip.removeEventListener('pointercancel', up);
      afterEditCol();
    };
    editGrip.addEventListener('pointermove', move); editGrip.addEventListener('pointerup', up); editGrip.addEventListener('pointercancel', up);
  });
  editGrip.addEventListener('dblclick', () => { layout.editCol = 0; applyLayout(); afterEditCol(); });
  editGrip.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    setEditCol($('term').getBoundingClientRect().width + (e.key === 'ArrowLeft' ? 24 : -24));
    afterEditCol();
  });
  window.addEventListener('message', (e) => {
    if (e.source !== $('preview').contentWindow || !e.data || !e.data.intuicode) return;
    const d = e.data;
    if (d.type === 'storage') {
      const all = store.get(PAGE_STORE_KEY, {});
      if (d.data && typeof d.data === 'object' && JSON.stringify(d.data).length < 1_000_000) { all[project.name] = d.data; store.set(PAGE_STORE_KEY, all); }
      return;
    }
    const est = guiShown && !webOn();   // (the Preview shows an app's estimate)
    if (d.type === 'link' || d.type === 'link-run') { if (est) guiLink(d); else onLink(d); return; }
    if (d.type === 'move') { if (est) moveInGui(d); else moveFromPreview(d); return; }
    if (d.type === 'resize') { if (est) moveInGui(d); else moveFromPreview(d); return; }
    if (d.type === 'edit-at') { editChecked(d); return; }
    if (d.type === 'loaded') { editPageLoaded(); return; }
    if (d.type === 'log') tLine(`page: ${d.text}`, d.level === 'error' ? 't-err' : d.level === 'warn' ? 't-sys' : undefined);
    else if (d.type === 'error') {
      let where = '', mech = previewInfo && previewInfo.page.mechanics, at = '';
      if (served()) {
        // the file it's in, by its address (the page itself, for a script in the page), and its line there
        const path = d.file ? refPath('', d.file) : null, sec = secAt(path);
        mech = sec && sec.lang === 'js' ? sec : null;
        const js = mech && secResult(mech.id), i = js && d.line ? codeLineAt(js, d.line - 1) : -1;
        if (i >= 0 && js.lines[i].src >= 0) where = js.lines[i].src;
        else if (sec && !isSentences(sec) && d.line) { mech = sec; where = d.line - 1; }   // code kept as written: its own lines
        if (path && d.line) at = ` (${path}, line ${d.line})`;
      } else {
        const js = mech && secResult(mech.id);
        if (d.line && previewInfo && js) {
          const o = js.lines[d.line - previewInfo.jsLine];
          if (o && o.src >= 0) where = o.src;
        }
      }
      // an unfilled ‹blank› runs as _ : say that, not "_ is not defined"
      if (/\b_ is not defined/.test(d.text) && mech && /‹[^›]*›/.test(where !== '' ? mech.text.split('\n')[where] || '' : mech.text)) {
        tLine(`■ The page stopped at a ‹blank› that isn't filled in yet${where !== '' ? '' : ': Problems on the left lists them'}. The help says what goes in it.`, 't-sys');
        if (where !== '') pointAt(mech.id, where, 'The page stops here until this ‹blank› is filled in.');
        return;
      }
      tLine(`✕ The page hit an error: ${d.text}${at}`, 't-err');
      if (where !== '' && mech) pointAt(mech.id, where, `The page hit an error: ${d.text}`);
    } else if (d.type === 'pick') {
      setPicking(false);
      const sec = activeSec(), page = pageAt(d.page);
      if (d.alt) { insertText(`${d.x}, ${d.y}`); tLine(`Picked the position ${d.x}, ${d.y}. (Exact positions can break on other screen sizes; "in a row" or a grid adapt better.)`, 't-sys'); return; }
      if (d.id && sec.file !== 'structure') { insertText(d.id); tLine(`Picked ${d.id}.`, 't-sys'); return; }
      if (d.line != null && previewInfo && page) {
        openSection(page.id, d.line);
        tLine(d.id ? `Picked ${d.id}: here is where it is added.` : `Picked a <${d.tag}> with no name. To style it or use it in Mechanics, give it one: add "called …" to this sentence.`, 't-sys');
      }
    }
  });

  const HELP = [
    'Commands:',
    '  run      run the program (same as the Run button, or Ctrl+Enter)',
    '  clear    clear this terminal',
    '  files    list the project folders and the Python file each one makes',
    '  reset    forget values from earlier runs',
    '  restore  swap back to the project you had before the last blueprint or import',
    '  index    open Help (the Index of sentences)',
    '  board …  which board an Arduino sketch is for, e.g. board esp32 (when it can\'t be told from the USB port)',
    ...(window.__TAURI__ ? ['  $ …     run a command in the project folder, e.g. $ git status or $ pip install flask'] : []),
    'Anything else is tried right away. Type a sentence like',
    '  random number from 1 to 6',
    '  show length of "hello"',
    'or plain Python like  2 ** 10  and see the result.',
  ].join('\n');

  async function command(text) {
    const cmd = text.trim();
    if (!cmd) return;
    tLine(cmd, 't-cmd');
    const low = cmd.toLowerCase();
    if (low === 'help' || low === '?') return tLine(HELP, 't-help');
    if (low === 'clear' || low === 'cls') { termLog.textContent = ''; return; }
    if (low === 'run' || low === 'python main.py' || low === 'python3 main.py') return run();
    if (low === 'index') return openIndex();
    if (low === 'restore') {
      const prev = checkedProject(store.get(PREVIOUS_KEY, null));
      if (!prev) return tLine('There is no earlier project to restore.', 't-sys');
      // it isn't linked to the open folder (that holds the project being swapped out)
      return replaceProject(prev, `Restored "${prev.name}".` + (desk.on ? ' It isn\'t saved in a folder: press Save to keep it.' : ''));
    }
    if (low === 'files' || low === 'ls') {
      return tLine(project.name + '/\n' + project.sections.map(s => `  ${fileName(s).padEnd(13)} ${metaOf(s).title}: ${metaOf(s).purpose}${s.id === project.start ? ' (starts here)' : ''}`).join('\n'), 't-help');
    }
    if (low === 'reset') { Runner.reset(); return tLine('Forgot all values from earlier runs.', 't-sys'); }
    if (low === 'board' || low.startsWith('board ')) return chooseBoard(cmd.slice(5).trim());
    if (!compiled) compile();
    if (!project.sections.some(s => s.lang === 'python')) {   // the terminal's sentences are Python's
      if (project.kind === 'cpp') return tLine('In a C++ project, press Run to compile and run the program (desktop app).', 't-sys');
      if (project.kind === 'arduino') return tLine('In an Arduino project, press Run to check the sketch and upload it to a board (desktop app with arduino-cli). What the board shows appears here.', 't-sys');
      if (project.kind === 'website') return tLine('In a website project, the terminal shows messages from the page (from "show …" in Mechanics). Press Run to refresh the preview. Python sentences work in projects with a Python file.', 't-sys');
      return tLine('Sentences typed here are Python\'s. Add a Python file to this project (Menu → New file) to try them.', 't-sys');
    }
    const tr = LANG.translateOne(cmd, compiled.pySyms);
    if (tr.info.errs.length) return tLine(tr.info.errs.join('\n'), 't-err');
    if (tr.open) return tLine('Blocks (if, loops, define) need more than one line. Write them in a folder and press Run.', 't-err');
    if (tr.py.trim() !== cmd) tLine('→ ' + tr.py, 't-py');
    if (!(await ensurePython())) return;
    const r = Runner.repl(tr.imports.map(m => `import ${m}`).concat([tr.py]).join('\n'));
    if (r.out) tWrite(r.out.endsWith('\n') ? r.out : r.out + '\n');
    if (r.error) {
      const f = friendly(r.error.type, r.error.msg);
      tLine((f ? f + '\n  ' : '') + `Python said: ${r.error.type}: ${r.error.msg}`, 't-err');
    }
  }

  /* Which board a sketch is for. arduino-cli recognises official boards by their USB port, but not
   * boards that use a USB-serial chip (CH340, CP2102: many ESP32 and clone boards), so it can be named. */
  const BOARD_NAMES = { uno: 'arduino:avr:uno', nano: 'arduino:avr:nano', mega: 'arduino:avr:mega', leonardo: 'arduino:avr:leonardo', esp32: 'esp32:esp32:esp32' };
  function chooseBoard(name) {
    if (project.kind !== 'arduino') return tLine('Choosing a board is for Arduino projects.', 't-sys');
    const names = Object.keys(BOARD_NAMES).join(', ');
    if (!name) return tLine(`This sketch is for ${project.board || 'a board recognised on its USB port (or an Uno)'}. To choose, type board and one of: ${names}, or arduino-cli's full name for it (list them with $ arduino-cli board listall).`, 't-help');
    const fqbn = BOARD_NAMES[name.toLowerCase()] || name;
    if (!BOARD_ID.test(fqbn)) return tLine(`"${name}" isn't a board name IntuaCode knows. Use one of: ${names}, or arduino-cli's full name, like esp32:esp32:esp32-evb.`, 't-err');
    project.board = fqbn;
    save(); autosave();
    tLine(`This sketch is now for ${fqbn}. Press Run to check it and upload it.`, 't-sys');
  }

  $('termForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = termIn.value;
    termIn.value = '';
    if (desk.proc) {
      tWrite(val + '\n', 't-echo');
      invoke('write_stdin', { id: desk.proc.id, text: val + '\n' }).catch((e) => tLine(String(e), 't-err'));
      return;
    }
    // an answer the program asked for comes first, even one like "$5"
    if (asking && session && !session.done) {
      setAsking(false);
      tWrite(val + '\n', 't-echo');
      session.answers.push(val);
      session.shown += val.length + 1;
      step();
      return;
    }
    if (desk.on && val.trim().startsWith('$')) { history.push(val); histPos = history.length; runShell(val.trim().slice(1).trim()); return; }
    if (val.trim()) { history.push(val); histPos = history.length; }
    command(val);
  });
  termIn.addEventListener('keydown', (e) => {
    if (asking) return;
    if (e.key === 'ArrowUp' && history.length) { e.preventDefault(); histPos = Math.max(0, histPos - 1); termIn.value = history[histPos]; }
    if (e.key === 'ArrowDown' && history.length) { e.preventDefault(); histPos = Math.min(history.length, histPos + 1); termIn.value = history[histPos] || ''; }
  });
  termBody.addEventListener('click', (e) => { if (e.target === termBody || e.target === termLog) termIn.focus(); });
  $('btnClear').addEventListener('click', () => { termLog.textContent = ''; });
  $('btnRun').addEventListener('click', run);

  /* ------------------------------------------------------------------ */
  /* Index                                                               */
  /* ------------------------------------------------------------------ */

  let indexAll = false;

  function renderIndex() {
    $('btnGlossOpen').hidden = mode !== 'write';   // the words explained works in Split Mode
    const q = $('indexSearch').value.trim().toLowerCase();
    const file = tplRole(activeSec());
    const PK = packFor(activeSec());
    const G = PK.guide;
    const match = (...parts) => !q || parts.join(' ').toLowerCase().includes(q);
    let html = '';
    $('indexTitle').textContent = `${G.name} · ${metaOf(activeSec()).title}`;
    if (!G.rules) G.rules = [];
    if (!q) {
      html += `<div class="ix"><h3>What ${G.name} is for</h3><p>${withCode(G.purpose)}</p>
        ${mode === 'write' ? `<h3>This folder</h3><p>${withCode(PK.guide.section || '')}</p>` : `<h3>Reading code</h3><p>Click a section to see what it does. Highlight any lines and press Summarise for just those. Summaries come from rules, not guesses: every sentence points at real lines.</p>`}
        <h3>${G.rules.length === 5 ? 'Five' : G.rules.length} rules that explain most of ${escHtml(G.name)}</h3><ol class="ix-rules">${G.rules.map((r, i) => `<li><span class="n">${i + 1}</span><div><b>${escHtml(r[0])}</b><span>${withCode(r[1])}</span></div></li>`).join('')}</ol></div>`;
    }
    const tpls = PK.templates.filter(t => (PK.webOnly ? (PK.filter(t) || (indexAll && t.sections.some(x => SEC_LANG[x]))) : (indexAll || q || t.sections.includes(file))) && match(t.pattern, t.py, t.tip, t.group));
    const groups = [...new Set(tpls.map(t => t.group))];
    html += `<div class="ix"><h3>Sentences${q ? '' : indexAll ? ' · all folders' : ' · for this folder'}${q ? '' : `<button type="button" class="ix-toggle" id="ixToggle">${indexAll ? 'Show this folder only' : 'Show all'}</button>`}</h3>`;
    html += groups.map(g => `<div class="ix-group">${escHtml(g)}</div>` + tpls.filter(t => t.group === g).map(t => {
      const i = PK.templates.indexOf(t);
      return `<div class="ix-item"><div class="ix-say">${escHtml(t.pattern).replace(/‹([^›]*)›/g, '<span class="s-slot">‹$1›</span>')}</div><button type="button" class="ix-insert" data-tpl="${i}">Insert</button><div class="ix-py">${escHtml(t.py)}</div>${t.tip ? `<div class="ix-tip">${withCode(t.tip)}</div>` : ''}</div>`;
    }).join('')).join('') || '<div class="ix-empty">No sentences match.</div>';
    html += '</div>';
    const words = PK.words.filter(w => match(w[0], w[1]));
    if (words.length) html += `<div class="ix"><h3>Words inside sentences</h3><table class="ix-words"><tbody>${words.map(w => `<tr><td>${escHtml(w[0])}</td><td>${escHtml(w[1])}</td></tr>`).join('')}</tbody></table></div>`;
    const hows = PK.howtos.filter(h => match(h[0], h[1]));
    if (hows.length) html += `<div class="ix"><h3>How to…</h3>${hows.map(h => `<div class="ix-how"><b>${escHtml(h[0])}<button type="button" class="ix-insert" data-how="${PK.howtos.indexOf(h)}">Insert</button></b><pre>${escHtml(h[1])}</pre></div>`).join('')}</div>`;
    $('indexBody').innerHTML = html;
  }

  function insertSnippet(snippet) {
    if (mode !== 'write') setMode('write');
    const pos = ta.selectionStart;
    const b = lineBounds(pos);
    const indent = b.text.match(/^\s*/)[0];
    const body = snippet.replace(/\n+$/, '').split('\n').map((l, i) => (i ? indent : '') + l).join('\n');
    if (!b.text.trim()) insertText(indent + body, b.start, b.end);
    else insertText('\n' + indent + body, b.end, b.end);
    const firstLineStart = b.text.trim() ? b.end + 1 : b.start;
    const endPos = ta.selectionStart;
    ta.setSelectionRange(firstLineStart, firstLineStart);
    if (!selectNextSlot(true)) ta.setSelectionRange(endPos, endPos);
    afterCaretMove(true);
  }

  $('indexBody').addEventListener('click', (e) => {
    if (e.target.id === 'ixToggle') { indexAll = !indexAll; renderIndex(); return; }
    const b = e.target.closest('.ix-insert');
    if (!b) return;
    if (b.dataset.tpl) insertSnippet(packFor(activeSec()).templates[+b.dataset.tpl].pattern);
    if (b.dataset.how) insertSnippet(packFor(activeSec()).howtos[+b.dataset.how][1]);
    if (matchMedia('(max-width: 900px)').matches) closeIndex();
  });
  $('indexSearch').addEventListener('input', renderIndex);
  /* Help (the panel on the right): the Tutor's switch, the words here explained (Ctrl+H, in Split Mode, where
     it works), and the Index of every sentence. */
  function openIndex() { if (editing) setEditor(false); renderIndex(); $('index').hidden = false; $('btnIndex').setAttribute('aria-expanded', 'true'); }
  $('btnGlossOpen').addEventListener('click', () => openGlossary());
  function closeIndex() { $('index').hidden = true; $('btnIndex').setAttribute('aria-expanded', 'false'); }
  $('btnIndex').addEventListener('click', () => ($('index').hidden ? openIndex() : closeIndex()));
  $('btnIndexClose').addEventListener('click', closeIndex);

  /* ------------------------------------------------------------------ */
  /* Blueprints                                                          */
  /* ------------------------------------------------------------------ */

  const MY_BP_KEY = 'intuicode.blueprints.v1';
  let myBlueprints = store.get(MY_BP_KEY, []);   // [{id, source}]
  let bpSel = null;          // {src: 'built'|'mine', i}
  let bpValues = {};
  let bpEditing = null;      // {text, mineIndex|null}

  const bpSource = (sel) => sel.src === 'built' ? BP.BUILT_IN[sel.i] : myBlueprints[sel.i].source;

  /* Project Templates: shelves by what you're making (the project builder's own questions), each holding the
   * builder's kits (a whole kind of project, planned step by step) and blueprints (a story with blanks). */
  const bpOn = (sel) => !!bpSel && bpSel.src === sel.src && (sel.src === 'kit' ? bpSel.id === sel.id : bpSel.i === sel.i);
  let bpPlatform = '';   // the templates' filter: '' (everything), or pc, phone, web, board
  const platTag = (p) => `<em class="bp-plat plat-${escHtml(p)}">${escHtml(BUILDER.PLATFORMS[p] || p)}</em>`;
  function renderBpList() {
    const lib = bldLibrary();
    const scroll = $('bpList').scrollTop;
    const built = BP.BUILT_IN.map((src, i) => ({ bp: BP.parse(src), sel: { src: 'built', i } }));
    const mine = myBlueprints.map((m, i) => ({ bp: BP.parse(m.source), sel: { src: 'mine', i } }));
    const fits = (platform) => !bpPlatform || platform === bpPlatform;
    const item = ({ bp, sel }) => `<button type="button" class="bp-item${bpOn(sel) ? ' on' : ''}" data-src="${sel.src}" data-i="${sel.i}"><b>${escHtml(bp.title || 'Untitled')}</b><span>${bp.kind === 'project' ? platTag(bp.platform) : ''}${escHtml(bp.about || '')}</span></button>`;
    const kitItem = (k) => {
      const depths = k.steps.map(s => lib.components[s.id]).filter(Boolean).map(c => c.depth);
      return `<button type="button" class="bp-item bp-kit${bpOn({ src: 'kit', id: k.id }) ? ' on' : ''}" data-src="kit" data-kit="${escHtml(k.id)}"><b>${escHtml(k.title)}</b><span>${platTag(k.platform)}<em class="bp-tag">Plan</em>${depths.length} steps: ${['walk', 'hallway', 'horizon'].map(d => [depths.filter(x => x === d).length, d]).filter(([n]) => n).map(([n, d]) => n + ' ' + d).join(', ')}</span></button>`;
    };
    const group = (label, list) => list.length ? `<div class="bp-group">${label}</div>` + list.map(item).join('') : '';
    const shelves = BUILDER.SHELVES.map(sh => {
      const kits = Object.values(lib.kits).filter(k => k.shelf === sh.id && fits(k.platform));
      const bps = built.filter(x => x.bp.kind === 'project' && x.bp.shelf === sh.id && fits(x.bp.platform));
      if (!kits.length && !bps.length) return '';
      const plan = sh.path && kits.length ? `<button type="button" class="bp-plan" data-shelf="${sh.id}" title="Plan a ${escHtml(sh.title.toLowerCase())} project, choosing its steps">Plan one ›</button>` : '';
      return `<div class="bp-group bp-shelf"><span>${escHtml(sh.title)}</span>${plan}</div>${kits.map(kitItem).join('')}${bps.map(item).join('')}`;
    }).join('');
    const myKitsOff = Object.values(lib.kits).filter(k => !BUILDER.SHELVES.some(sh => sh.id === k.shelf) && fits(k.platform));
    const chip = (p, label) => `<button type="button" class="bp-filter${bpPlatform === p ? ' on' : ''}" data-platform="${p}" aria-pressed="${bpPlatform === p}">${label}</button>`;
    $('bpList').innerHTML = `<div class="bp-filters" role="group" aria-label="Where it runs">${chip('', 'All')}${Object.entries(BUILDER.PLATFORMS).map(([p, label]) => chip(p, label)).join('')}</div>`
      + (shelves || '<p class="bp-none">Nothing here runs there yet.</p>')
      + (bpPlatform ? '' : group(`Add to ${metaOf(activeSec()).title}`, built.filter(x => x.bp.kind === 'snippet')))
      + `<div class="bp-group">Yours</div>`
      + myKitsOff.map(kitItem).join('')
      + (mine.length ? mine.map(item).join('') : myKitsOff.length ? '' : '<p class="bp-none">None yet. Edit a copy of any blueprint, or turn your current project into one.</p>')
      + `<div class="bp-mk"><button type="button" class="btn small" id="bpFromProject">Make one from this project</button><button type="button" class="btn small" id="bpPaste">Write or paste one</button></div>`;
    $('bpList').scrollTop = scroll;
  }

  /* A kit in Project Templates: its steps in build order, each with its depth, and a way into the builder. */
  function renderKitPage(box) {
    const lib = bldLibrary(), kit = lib.kits[bpSel.id];
    if (!kit) { box.innerHTML = '<p class="bp-none">This kit isn\'t in Project Templates any more.</p>'; return; }
    const shelf = BUILDER.SHELVES.find(sh => sh.id === kit.shelf);
    const steps = kit.steps.map(s => ({ s, c: lib.components[s.id] })).filter(x => x.c);
    const count = (d) => steps.filter(x => x.c.depth === d).length;
    box.innerHTML = `<div class="bp-kind">Project builder kit${shelf ? ' · ' + escHtml(shelf.title) : ''}</div>
      <h3 class="bp-title">${escHtml(kit.title)}</h3>
      <p class="bp-lead">${escHtml(kit.about)}</p>
      <p class="bld-legend">${['walk', 'hallway', 'horizon'].filter(count).map(d => `<span>${depthChip(d)} ${count(d)} ${count(d) === 1 ? 'step' : 'steps'}</span>`).join('')}</p>
      <div class="bp-actions"><button type="button" class="btn primary" id="bpPlan">Choose its steps…</button><button type="button" class="btn" id="bpKitEdit">Change this kit</button></div>
      <p class="bp-note">A kit is a whole kind of project, in the order you'd build it. You choose its steps, and each says how much is done for you: Walk is written in full, Hallway leaves ‹blanks› for you, Horizon points the way.</p>
      <ol class="bp-kit-steps">${steps.map(({ s, c }, i) => `<li><span class="bld-n">${i + 1}</span><span><span class="bld-name"><b>${escHtml(c.name)}</b> ${depthChip(c.depth)}${s.always ? ' <span class="dim">always part of it</span>' : s.ticked ? ' <span class="dim">ticked at first</span>' : ''}</span><span class="bld-sum">${withCode(c.summary)}</span></span></li>`).join('')}</ol>`;
  }

  function madlib(bp) {
    const fields = new Map(bp.fields.map(f => [f.name, f]));
    const shown = new Set();
    const input = (f) => {
      shown.add(f.name);
      const v = bpValues[f.name] ?? f.value;
      if (f.choices) return `<select class="blank" data-f="${escHtml(f.name)}" aria-label="${escHtml(f.name)}">${f.choices.map(c => `<option${c === v ? ' selected' : ''}>${escHtml(c)}</option>`).join('')}</select>`;
      return `<span class="blank-wrap${f.text ? ' is-text' : ''}"><input class="blank" data-f="${escHtml(f.name)}" value="${escHtml(v)}" size="${Math.max(3, String(v).length + 1)}" aria-label="${escHtml(f.name)}" spellcheck="false"><small>${escHtml(f.name)}</small></span>`;
    };
    const story = escHtml(bp.story).replace(/\[(?!if\b|end\b|not\b)([A-Za-z][\w ]*?)(?:\s*:\s*([^\]]*))?\]/g, (m, name) => {
      const f = fields.get(name.trim().toLowerCase());
      if (!f) return m;
      return shown.has(f.name) ? `<b class="blank-ref" data-ref="${escHtml(f.name)}">${escHtml(bpValues[f.name] ?? f.value)}</b>` : input(f);
    }).replace(/\n/g, '<br>');
    const extra = bp.fields.filter(f => !shown.has(f.name));
    return `<div class="madlib">${story}</div>` + (extra.length ? `<div class="bp-extra"><span class="ex-lbl">More blanks</span>${extra.map(f => `<label class="bp-extra-f">${escHtml(f.name)} ${input(f)}</label>`).join('')}</div>` : '');
  }

  function bpPreview(bp) {
    const filled = BP.fill(bp, bpValues);
    return Object.entries(filled).map(([sec, text]) => {
      const label = sec === 'here' ? `Goes into ${metaOf(activeSec()).title} at the cursor` : `${SECTION_META[sec].title} · ${FILE_NAME[sec] || sec + '.py'}`;
      return `<div class="bp-sec"><div class="ex-lbl">${label}</div><pre>${text.replace(/\n$/, '').split('\n').map(l => hlLine(l)).join('\n')}</pre></div>`;
    }).join('');
  }

  function renderBpDetail() {
    const box = $('bpDetail');
    if (bpEditing) {
      const parsed = BP.parse(bpEditing.text);
      box.innerHTML = `<div class="bp-edit">
        <label class="ex-lbl" for="bpSrc">Blueprint text</label>
        <textarea id="bpSrc" spellcheck="false">${escHtml(bpEditing.text)}</textarea>
        <div class="bp-errors" id="bpErrors">${parsed.errors.map(e => `<div>${escHtml(e)}</div>`).join('')}</div>
        <details class="bp-help"><summary>How blueprint text works</summary>
          <ul>
            <li><code>[name: default]</code> a blank with a starting value. <code>[name: a | b]</code> a choice. <code>[name: "text"]</code> a blank for words (quotes are added for you).</li>
            <li><code>[name]</code> uses a blank's value anywhere, including in the sentences.</li>
            <li><code>[if name = value]</code> … <code>[end]</code> includes lines only for that choice. <code>[if name]</code> means "not empty".</li>
            <li>Sections start with <code>== settings</code>, <code>== tools</code>, <code>== main</code>, or <code>== here</code> for a snippet.</li>
            <li><code>kind: project</code> or <code>kind: snippet</code>, and <code>layout: script</code> or <code>layout: structured</code>.</li>
          </ul>
        </details>
        <div class="bp-actions"><button type="button" class="btn primary" id="bpSave"${parsed.errors.length ? ' disabled' : ''}>Save to my blueprints</button><button type="button" class="btn" id="bpCancel">Cancel</button></div>
      </div>`;
      $('bpSrc').addEventListener('input', (e) => {
        bpEditing.text = e.target.value;
        const p = BP.parse(bpEditing.text);
        $('bpErrors').innerHTML = p.errors.map(x => `<div>${escHtml(x)}</div>`).join('');
        $('bpSave').disabled = !!p.errors.length;
      });
      return;
    }
    if (!bpSel) { box.innerHTML = '<p class="bp-none">Pick something on the left.</p>'; return; }
    if (bpSel.src === 'kit') return renderKitPage(box);
    const bp = BP.parse(bpSource(bpSel));
    const isProject = bp.kind === 'project';
    const where = 'Blueprint · ' + (isProject ? ({ structured: 'Settings, Tools and Main program', website: 'a website: Structure, Styling and Mechanics', cpp: 'C++, one Program file', arduino: 'Arduino, one Sketch for a board' }[bp.layout] || 'one Main program file') : `adds lines to ${metaOf(activeSec()).title}`);
    box.innerHTML = `<div class="bp-kind">${escHtml(where)}</div>
      <h3 class="bp-title">${escHtml(bp.title)}</h3>
      ${bp.errors.length ? `<div class="bp-errors">${bp.errors.map(e => `<div>${escHtml(e)}</div>`).join('')}</div>` : ''}
      ${madlib(bp)}
      <div class="bp-out"><div class="bp-out-h">What it will write</div><div id="bpPreview">${bpPreview(bp)}</div></div>
      <div class="bp-actions">
        <button type="button" class="btn primary" id="bpUse">${isProject ? 'Build this project' : 'Insert at the cursor'}</button>
        ${bpSel.src === 'mine' ? '<button type="button" class="btn" id="bpEdit">Edit</button><button type="button" class="btn ghost" id="bpDelete">Delete</button>' : '<button type="button" class="btn" id="bpCopyEdit">Edit a copy</button>'}
        <button type="button" class="btn ghost" id="bpCopyText">Copy as text</button>
      </div>
      ${isProject ? '<p class="bp-note">Building replaces the sentences in the editor. Type "restore" in the terminal to get the previous project back.</p>' : ''}`;
  }

  function openBlueprints() {
    bpEditing = null;
    if (!bpSel) { const k = Object.values(bldLibrary().kits).find(x => x.shelf === BUILDER.SHELVES[0].id); bpSel = k ? { src: 'kit', id: k.id } : { src: 'built', i: 0 }; }
    bpValues = {};
    renderBpList(); renderBpDetail();
    $('bpModal').hidden = false;
    const on = $('bpList').querySelector('.bp-item.on'); if (on) on.focus();
  }
  function closeBlueprints() { $('bpModal').hidden = true; }
  function saveMine() { store.set(MY_BP_KEY, myBlueprints); }

  $('btnBlueprints').addEventListener('click', openBlueprints);
  $('bpClose').addEventListener('click', closeBlueprints);
  $('bpModal').addEventListener('click', (e) => { if (e.target.id === 'bpModal') closeBlueprints(); });
  $('bpList').addEventListener('click', (e) => {
    const it = e.target.closest('.bp-item');
    if (it) { bpSel = it.dataset.src === 'kit' ? { src: 'kit', id: it.dataset.kit } : { src: it.dataset.src, i: +it.dataset.i }; bpValues = {}; bpEditing = null; renderBpList(); renderBpDetail(); return; }
    const pf = e.target.closest('[data-platform]');
    if (pf) { bpPlatform = pf.dataset.platform; renderBpList(); return; }
    const shelf = e.target.closest('[data-shelf]');
    if (shelf) { closeBlueprints(); openBuilderAt(BUILDER.SHELVES.find(sh => sh.id === shelf.dataset.shelf).path); return; }
    if (e.target.id === 'bpFromProject') {
      activeSec().text = ta.value;
      bpEditing = { text: BP.fromProject(project, 'My ' + project.name), mineIndex: null };
      renderBpDetail();
    }
    if (e.target.id === 'bpPaste') {
      bpEditing = { text: 'title: My blueprint\nkind: snippet\nabout: What it does, in one line.\nstory:\nSay [message: "hello"] [times: 3] times.\n== here\nrepeat [times] times\n    show [message]\n', mineIndex: null };
      renderBpDetail();
    }
  });
  $('bpDetail').addEventListener('input', (e) => {
    const f = e.target.closest('.blank');
    if (!f) return;
    bpValues[f.dataset.f] = f.value;
    if (f.tagName === 'INPUT') f.size = Math.max(3, f.value.length + 1);
    $('bpDetail').querySelectorAll(`.blank-ref[data-ref="${CSS.escape(f.dataset.f)}"]`).forEach(r => { r.textContent = f.value; });
    $('bpPreview').innerHTML = bpPreview(BP.parse(bpSource(bpSel)));
  });
  $('bpDetail').addEventListener('click', (e) => {
    const id = e.target.id;
    if (id === 'bpPlan') { closeBlueprints(); openBuilderAtKit(bpSel.id); return; }
    if (id === 'bpKitEdit') { closeBlueprints(); openKitEditorAt('kit', bpSel.id); return; }
    if (id === 'bpUse') {
      const bp = BP.parse(bpSource(bpSel));
      if (bp.errors.length) return;
      closeBlueprints();
      if (bp.kind === 'project') replaceProject(projectFromBlueprint(bp, bpValues), `Built "${bp.title}" from its blueprint. Press Run to try it.` + (desk.on ? ' Press Save to keep it as files.' : ''));
      else { insertSnippet(BP.fill(bp, bpValues).here); tLine(`Added "${bp.title}" to ${metaOf(activeSec()).title}.`, 't-sys'); }
    }
    if (id === 'bpCopyEdit') {
      const src = bpSource(bpSel).replace(/^title:\s*(.*)$/m, (m, t) => `title: ${t} (my version)`);
      bpEditing = { text: src, mineIndex: null }; renderBpDetail();
    }
    if (id === 'bpEdit') { bpEditing = { text: bpSource(bpSel), mineIndex: bpSel.i }; renderBpDetail(); }
    if (id === 'bpDelete') {
      if (e.target.dataset.confirm !== 'yes') { e.target.dataset.confirm = 'yes'; e.target.textContent = 'Click again to delete'; return; }
      myBlueprints.splice(bpSel.i, 1); saveMine(); bpSel = { src: 'built', i: 0 }; renderBpList(); renderBpDetail();
    }
    if (id === 'bpCopyText') copyText(bpSource(bpSel), e.target, 'Copy as text');
    if (id === 'bpCancel') { bpEditing = null; renderBpDetail(); }
    if (id === 'bpSave') {
      if (bpEditing.mineIndex != null) myBlueprints[bpEditing.mineIndex].source = bpEditing.text;
      else myBlueprints.push({ id: Date.now().toString(36), source: bpEditing.text });
      saveMine();
      bpSel = { src: 'mine', i: bpEditing.mineIndex != null ? bpEditing.mineIndex : myBlueprints.length - 1 };
      bpEditing = null; bpValues = {};
      renderBpList(); renderBpDetail();
    }
  });
  // selects fire "change" rather than "input" in some browsers
  $('bpDetail').addEventListener('change', (e) => {
    const f = e.target.closest('select.blank');
    if (!f) return;
    bpValues[f.dataset.f] = f.value;
    $('bpPreview').innerHTML = bpPreview(BP.parse(bpSource(bpSel)));
  });

  /* ------------------------------------------------------------------ */
  /* Library: kinds of project, and the parts to add to one              */
  /* ------------------------------------------------------------------ */
  /* Two ways in: by the kind of project (what it's written in, open-source projects to learn from, the parts
   * it's made of) or by what a part does (lang/library.js; its packs are plain text in lang/library/). A part
   * comes in one or more languages; adding it puts it in the project: sentences for a website, C++ or Arduino
   * join the file of that language that's already there (they're one program), anything else gets its own file
   * (a Python one is a module the others import). Coding integration parts add every side at once. */
  const LIB = window.IntuiLibrary;
  const libState = { view: 'types', sel: null, lang: null, q: '' };   // sel: { kind: 'type' | 'part', id }
  const libOn = (kind, id) => (libState.sel && libState.sel.kind === kind && libState.sel.id === id ? ' on' : '');
  const libPlat = (p) => `<em class="bp-plat plat-${escHtml(p)}">${escHtml(LIB.PLATFORMS[p] || p)}</em>`;
  const libLangTags = (p) => [...new Set(p.variants.map(v => v.name))].map(n => `<em class="bp-tag">${escHtml(n)}</em>`).join('');
  function libFits(e, q) {
    if (!q) return true;
    const hay = [e.title, e.about, e.summary, e.heading, e.learn, ...(e.variants || []).map(v => v.name), ...(e.languages || []).map(l => l.said + ' ' + l.uses.join(' '))].join(' ').toLowerCase();
    return q.split(/\s+/).every(w => hay.includes(w));
  }
  /* What a Library part is for, read as the project's own code is (lang/parts.js): the type most of its
     variants' lines are, for the chip beside it and the side shown at the top. */
  const libTypeCache = new Map();
  function libPartType(p) {
    if (!PARTS) return null;
    if (!libTypeCache.has(p.id)) {
      const tally = {};
      for (const v of p.variants) for (const x of PARTS.split(v.lang, v.text, v.file)) tally[x.type] = (tally[x.type] || 0) + (x.to - x.from + 1);
      libTypeCache.set(p.id, Object.entries(tally).sort((a, b) => b[1] - a[1]).map(([t]) => t)[0] || null);
    }
    return libTypeCache.get(p.id);
  }
  const libInGroup = (p) => !groupFilter || p.variants.some(v => PARTS.split(v.lang, v.text, v.file).some(x => PARTS.involves(x).has(groupFilter)));
  function renderLibList() {
    const c = LIB.catalog(), q = libState.q.trim().toLowerCase(), box = $('libList'), scroll = box.scrollTop;
    const typeItem = (t) => `<button type="button" class="bp-item${libOn('type', t.id)}" data-lib-type="${escHtml(t.id)}"><b>${escHtml(t.title)}</b><span>${t.platforms.map(libPlat).join('')}${escHtml(t.about)}</span></button>`;
    const partItem = (p) => `<button type="button" class="bp-item${libOn('part', p.id)}" data-lib-part="${escHtml(p.id)}"><b>${escHtml(p.title)}${libPartType(p) ? ' ' + typeChip(libPartType(p)) : ''}</b><span>${libLangTags(p)}${escHtml(p.about)}</span></button>`;
    const parts = c.parts.filter(libInGroup);
    const tab = (v, label) => `<button type="button" class="bp-filter${libState.view === v ? ' on' : ''}" data-lib-view="${v}" aria-pressed="${libState.view === v}">${label}</button>`;
    let body;
    if (q) {
      const ts = c.types.filter(t => libFits(t, q)), ps = parts.filter(p => libFits(p, q));
      body = (ts.length ? `<div class="bp-group">Kinds of project</div>${ts.map(typeItem).join('')}` : '')
        + (ps.length ? `<div class="bp-group">Parts</div>${ps.map(partItem).join('')}` : '')
        || '<p class="bp-none">Nothing matches. Try fewer words, or a language\'s name.</p>';
    } else if (libState.view === 'types') {
      body = c.headings.map(h => `<div class="bp-group">${escHtml(h)}</div>${c.types.filter(t => t.heading === h).map(typeItem).join('')}`).join('');
    } else {
      body = (groupFilter ? `<p class="bp-none lib-side">Showing the parts with ${escHtml(typeName(groupFilter))} code (the side picked at the top). Press it again for all of them.</p>` : '')
        + c.groups.map(g => { const ps = parts.filter(p => p.group === g.id); return ps.length ? `<div class="bp-group" title="${escHtml(g.about)}">${escHtml(g.title)}</div>${ps.map(partItem).join('')}` : ''; }).join('');
    }
    box.innerHTML = `<div class="bp-filters" role="group" aria-label="List by">${tab('types', 'Kinds of project')}${tab('parts', 'Parts')}</div>${body}`;
    box.scrollTop = scroll;
  }

  /* A part's text, coloured: sentences as sentences, code and data as what they are. */
  const libHl = (v) => v.text.split('\n').map(l => (v.write === 'sentences' ? hlLine(l) : hlFileLine({ lang: v.lang }, l))).join('\n');
  /* What a sentences variant writes, compiled on its own (as a file of a project of one). */
  function libCompiled(v) {
    const p = normalized({ name: 'library', sections: [{ id: 'lib', path: v.file, lang: v.lang, text: v.text }], start: 'lib', active: 'lib' });
    const r = p && compileAll(p).results[p.sections[0].id];
    return r ? { text: r.text, problems: r.info.reduce((n, i) => n + i.errs.length, 0) } : null;
  }
  /* Where a variant goes in a project: { sec } to add to a file that's there, or { path } for a new one. */
  function libPlace(v, p) {
    const same = p.sections.find(s => s.path.toLowerCase() === v.file.toLowerCase());
    if (same && same.lang === v.lang) return { sec: same };
    if (v.write === 'sentences' && v.lang !== 'python') {
      // one program: the main page's file of that kind, or the start (or first) C++ / Arduino file
      const join = WEB_ROLE[v.lang] ? PRJ.webTriple(p.sections.filter(s => WEB_ROLE[s.lang]))[WEB_ROLE[v.lang]]
        : p.sections.find(s => s.lang === v.lang && s.id === p.start) || p.sections.find(s => s.lang === v.lang);
      if (join) return { sec: join };
      // the first of a website's files: the names its page links to (index.html, style.css, script.js)
      // (in the part's own folder, if it has one: static/index.html links static/script.js)
      const classic = WEB_ROLE[v.lang] && v.file.replace(/[^/]*$/, '') + PRJ.CLASSIC_PATH[WEB_ROLE[v.lang]];
      if (classic && !p.sections.some(s => s.path.toLowerCase() === classic.toLowerCase())) return { path: classic };
    }
    const sep = v.lang === 'python' ? '_' : '-', m = v.file.match(/^(.*?)(\.[^./]+)?$/);
    for (let n = 1, path = v.file; n < 50; n++, path = `${m[1]}${sep}${n}${m[2] || ''}`) {
      if (!p.sections.some(s => s.path.toLowerCase() === path.toLowerCase()) && !pathProblem(path, v.lang)) return { path };
    }
    return null;
  }
  /* The line that marks where a part starts in a file it joins: a note in sentences, a comment in code. */
  function libBanner(v, title) {
    if (v.write === 'sentences') return `note: ── Library: ${title} ──`;
    const l = LANGS.byId(v.lang) || {};
    if (v.lang === 'markdown') return `## ${title}`;
    return l.comment ? `${l.comment} Library: ${title}` : '';
  }
  /* What "Add" adds: every side of a Coding integration part, a website part's HTML, CSS and JavaScript together
   * (one feature in three files), or the one language picked. */
  const libSides = (p, v) => (p.group === 'integration' ? p.variants : WEB_ROLE[v.lang] && v.write === 'sentences' ? p.variants.filter(x => WEB_ROLE[x.lang] && x.write === 'sentences') : [v]);
  function libWhere(v, p, title) {
    const at = libPlace(v, p);
    if (!at) return 'There\'s no free name for it here. Rename a file first.';
    const banner = libBanner(v, title);
    if (at.sec && banner && at.sec.text.includes(banner)) return `It's already in ${escHtml(fileName(at.sec))}: adding it again makes a second copy.`;
    return at.sec ? `Joins ${escHtml(fileName(at.sec))}${at.sec.text.trim() ? ', at the end' : ''}.` : `Adds ${escHtml(at.path)} (${escHtml(v.name)}${v.write === 'sentences' ? ', in sentences' : ''}).`;
  }
  function addFromLibrary(part, vs) {
    activeSec().text = ta.value;
    const copy = JSON.parse(JSON.stringify(project)), done = [];
    let open = null;
    for (const v of vs) {
      const at = libPlace(v, copy);
      if (!at) { tLine(`There's no free name for ${v.file} in this project. Rename a file, then add ${part.title} again.`, 't-err'); return; }
      const banner = libBanner(v, part.title);
      if (at.sec) {
        const s = at.sec, before = s.text.replace(/\s+$/, '');
        s.text = (before ? before + '\n\n' : '') + (banner && !(v.lang === 'markdown' && /^#/.test(v.text)) ? banner + '\n' : '') + v.text + '\n';
        done.push(`${fileName(s)} (added at the end)`);
        open = open || s.id;
      } else {
        const s = { id: newId(), path: at.path, lang: v.lang, text: v.text + '\n' };
        copy.sections.push(s);
        done.push(`${at.path} (new)`);
        open = open || s.id;
      }
    }
    const made = done.some(d => /\(new\)$/.test(d)) && vs.some(v => v.lang === 'python');
    codeBase.clear();   // a part added on purpose: the code it changes elsewhere (imports, ids) is meant
    const err = logAs('intuacode', `Added ${part.title} from the Library.`, () => changeProject(copy, open, `Added ${part.title} from the Library: ${done.join(', ')}.` + (made ? ' The start file can use its tools (it imports every other Python file).' : '')));
    if (err) { tLine(err, 't-err'); return; }
    closeLibrary();
  }

  function renderLibType(box, t) {
    const c = LIB.catalog(), kits = bldLibrary().kits;
    const parts = t.parts.map(id => c.partById[id]).filter(Boolean);
    const byGroup = c.groups.map(g => [g, parts.filter(p => p.group === g.id)]).filter(([, ps]) => ps.length);
    const fits = t.templates.filter(k => kits[k]);
    box.innerHTML = `<div class="bp-kind">Kind of project · ${escHtml(t.heading)}</div>
      <h3 class="bp-title">${escHtml(t.title)}</h3>
      <p class="bp-lead">${t.platforms.map(libPlat).join('')} ${escHtml(t.about)}</p>
      ${fits.length ? `<div class="bp-actions">${fits.map(k => `<button type="button" class="btn${fits[0] === k ? ' primary' : ''}" data-lib-template="${escHtml(k)}">Start from the template: ${escHtml(kits[k].title)}</button>`).join('')}</div>` : ''}
      <div class="lib-sec"><div class="ex-lbl">Languages it's written in</div>
        <table class="lib-langs"><thead><tr><th>Language</th><th>What it does here</th><th>Usual frameworks and libraries</th></tr></thead><tbody>
        ${t.languages.map(l => `<tr><td><b>${escHtml(l.lang ? langName(l.lang) : l.said)}</b>${l.lang && (LANGS.byId(l.lang) || {}).write === 'sentences' ? ' <span class="dim">in sentences</span>' : ''}</td><td>${escHtml(l.why)}</td><td>${escHtml(l.uses.join(', ')) || '<span class="dim">none needed</span>'}</td></tr>`).join('')}
        </tbody></table></div>
      ${t.learnFrom.length ? `<div class="lib-sec"><div class="ex-lbl">Open-source projects to learn from</div><ul class="lib-learn">
        ${t.learnFrom.map(l => `<li><b>${escHtml(l.name)}</b> <span class="dim">${escHtml(l.lang ? langName(l.lang) : l.said)} · ${escHtml(l.licence)}</span><span>${escHtml(l.what)}</span><span class="lib-url"><code>${escHtml(l.url)}</code><button type="button" class="btn tiny" data-lib-copy="${escHtml(l.url)}">Copy address</button></span></li>`).join('')}
        </ul><p class="bp-note">Addresses are shown, not opened: IntuaCode never follows links from inside the editor. Copy one into your browser. Read a project's licence before using its code in yours.</p></div>` : ''}
      <div class="lib-sec"><div class="ex-lbl">Parts it's usually made of</div>
        ${byGroup.map(([g, ps]) => `<div class="lib-group"><span class="dim">${escHtml(g.title)}</span>${ps.map(p => `<button type="button" class="lib-chip" data-lib-part="${escHtml(p.id)}" title="${escHtml(p.about)}">${escHtml(p.title)}</button>`).join('')}</div>`).join('') || '<p class="bp-none">None listed yet.</p>'}
      </div>`;
  }
  function renderLibPart(box, p) {
    const c = LIB.catalog(), group = c.groups.find(g => g.id === p.group);
    const langs = new Set(project.sections.map(s => s.lang));
    let v = p.variants.find(x => x.lang === libState.lang && x.file === libState.file) || p.variants.find(x => x.lang === activeSec().lang) || p.variants.find(x => langs.has(x.lang)) || p.variants[0];
    libState.lang = v.lang; libState.file = v.file;
    const sides = libSides(p, v), both = sides.length > 1;
    const compiled = v.write === 'sentences' ? libCompiled(v) : null;
    box.innerHTML = `<div class="bp-kind">Part · ${escHtml(group ? group.title : p.group)}</div>
      <h3 class="bp-title">${escHtml(p.title)}</h3>
      <p class="bp-lead">${escHtml(p.about)}</p>
      <p>${withCode(p.summary)}</p>
      ${p.learn ? `<p class="bp-note"><b>Learn first:</b> ${withCode(p.learn)}</p>` : ''}
      <div class="lib-tabs" role="tablist" aria-label="Languages">${p.variants.map(x => `<button type="button" role="tab" class="lib-tab${x === v ? ' on' : ''}" aria-selected="${x === v}" data-lib-lang="${escHtml(x.lang)}" data-lib-file="${escHtml(x.file)}"><b>${escHtml(x.name)}</b> <span class="dim">${escHtml(x.file)}</span></button>`).join('')}</div>
      <div class="lib-code-h"><span class="ex-lbl">${v.write === 'sentences' ? `Sentences, written as ${escHtml(v.name)}` : v.write === 'code' ? `${escHtml(v.name)} code` : escHtml(v.name)}</span><button type="button" class="btn tiny" id="libCopyText">Copy</button></div>
      <pre class="lib-code">${libHl(v)}</pre>
      ${compiled ? `<details class="lib-made"><summary>The ${escHtml(v.name)} it writes${compiled.problems ? ` <span class="ti-badge">${compiled.problems}</span>` : ''}</summary><pre class="lib-code">${compiled.text.replace(/\n$/, '').split('\n').map(l => hlFileLine({ lang: secLang({ lang: v.lang }) }, l)).join('\n')}</pre></details>` : ''}
      <p class="lib-where">${both ? `${p.group === 'integration' ? 'Adds every side' : 'Adds its page, styling and script together'}: ${sides.map(x => libWhere(x, project, p.title)).join(' ')}` : libWhere(v, project, p.title)}</p>
      <div class="bp-actions"><button type="button" class="btn primary" id="libAdd">${both ? `Add all ${sides.length} to the project` : 'Add to the project'}</button>${both ? '<button type="button" class="btn" id="libAddOne">Add only this one</button>' : ''}</div>
      ${p.types.length ? `<div class="lib-sec"><div class="ex-lbl">Used in</div><div class="lib-group">${p.types.map(id => c.typeById[id]).map(t => `<button type="button" class="lib-chip" data-lib-type="${escHtml(t.id)}">${escHtml(t.title)}</button>`).join('')}</div></div>` : ''}
      ${p.sources.length ? `<div class="lib-sec"><div class="ex-lbl">Where it comes from</div><ul class="lib-learn">${p.sources.map(s => `<li><b>${escHtml(s.name)}</b><span>${escHtml(s.what)}</span>${s.url ? `<span class="lib-url"><code>${escHtml(s.url)}</code><button type="button" class="btn tiny" data-lib-copy="${escHtml(s.url)}">Copy address</button></span>` : ''}</li>`).join('')}</ul></div>` : ''}`;
  }
  function renderLibDetail() {
    const box = $('libDetail'), c = LIB.catalog(), sel = libState.sel;
    const e = sel && (sel.kind === 'type' ? c.typeById[sel.id] : c.partById[sel.id]);
    if (!e) { box.innerHTML = '<p class="bp-none">Pick a kind of project or a part on the left.</p>'; return; }
    if (sel.kind === 'type') renderLibType(box, e); else renderLibPart(box, e);
    box.scrollTop = 0;
  }
  function openLibrary() {
    activeSec().text = ta.value;
    const c = LIB.catalog();
    if (c.errors.length) console.warn('Library:', c.errors);
    if (!libState.sel && c.types.length) libState.sel = { kind: 'type', id: c.types[0].id };
    renderLibList(); renderLibDetail();
    $('libModal').hidden = false;
    $('libSearch').focus();
  }
  function closeLibrary() { $('libModal').hidden = true; }
  const libPick = (kind, id) => { libState.sel = { kind, id }; if (kind === 'part') { libState.lang = null; libState.file = null; } renderLibList(); renderLibDetail(); };

  $('btnLibrary').hidden = !LIB;
  if (LIB) {
    $('btnLibrary').addEventListener('click', openLibrary);
    $('libClose').addEventListener('click', closeLibrary);
    $('libModal').addEventListener('click', (e) => { if (e.target.id === 'libModal') closeLibrary(); });
    $('libSearch').addEventListener('input', (e) => { libState.q = e.target.value; renderLibList(); });
    $('libList').addEventListener('click', (e) => {
      const view = e.target.closest('[data-lib-view]');
      if (view) { libState.view = view.dataset.libView; libState.q = ''; $('libSearch').value = ''; renderLibList(); return; }
      const t = e.target.closest('[data-lib-type]'), p = e.target.closest('[data-lib-part]');
      if (t) libPick('type', t.dataset.libType);
      else if (p) libPick('part', p.dataset.libPart);
    });
    $('libDetail').addEventListener('click', (e) => {
      const t = e.target.closest('[data-lib-type]'), p = e.target.closest('[data-lib-part]'), tab = e.target.closest('[data-lib-lang]');
      if (t) { libPick('type', t.dataset.libType); return; }
      if (p) { libPick('part', p.dataset.libPart); return; }
      if (tab) { libState.lang = tab.dataset.libLang; libState.file = tab.dataset.libFile; renderLibDetail(); return; }
      const cp = e.target.closest('[data-lib-copy]');
      if (cp) { copyText(cp.dataset.libCopy, cp, 'Copy address'); return; }
      const kit = e.target.closest('[data-lib-template]');
      if (kit) { closeLibrary(); bpSel = { src: 'kit', id: kit.dataset.libTemplate }; openBlueprints(); return; }
      const part = libState.sel && libState.sel.kind === 'part' && LIB.part(libState.sel.id);
      if (!part) return;
      const v = part.variants.find(x => x.lang === libState.lang && x.file === libState.file) || part.variants[0];
      if (e.target.id === 'libCopyText') copyText(v.text, e.target, 'Copy');
      if (e.target.id === 'libAdd') addFromLibrary(part, libSides(part, v));
      if (e.target.id === 'libAddOne') addFromLibrary(part, [v]);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Unity mode: the project's file in one pane; any part in sentences  */
  /* ------------------------------------------------------------------ */
  /* Unity is Split Mode's project in one pane instead of two. It shows the file open in the project, line for
   * line (lang/unity.js fromFile): its exact lines (python: …) as code, its sentences in green. Translate to Plain
   * Language Syntax turns selected code into sentences right where it is; Original Code turns a green part back
   * into code: exactly as it was if nobody changed it, or written in the context of the code around it (and the
   * project's other files) if they did. Every change is the project's file at once (toFile), so Split Mode, Run,
   * Problems and the Library all see the same file. */
  const UNITY = window.IntuiUnity;
  const UNITY_OLD = 'intuicode.unity.v1';   // Unity's own scratch file, from before it worked on the project
  const UNITY_KEY = 'intuicode.unity.v2';   // per file: Unity's view of it, used while the file is still what it made
  // what the scratch file started with (one that holds anything else is kept in the project, once: uMoveOldScratch)
  const UNITY_SAMPLES = [
    'import random\n\ndef roll(sides):\n    n = random.randint(1, sides)\n    if n == sides:\n        print("Top roll!")\n    return n\n\ntotal = 0\nfor i in range(3):\n    total += roll(6)\nprint("Total:", total)\n',
    'function total(prices) {\n  let sum = 0;\n  for (const p of prices) {\n    sum += p;\n  }\n  return sum;\n}\n\nconsole.log(total([3, 4, 5]));\n',
    '<main>\n  <h1>Hello</h1>\n  <div id="box">\n    <p>Some words.</p>\n    <button id="go">Go</button>\n  </div>\n</main>\n',
    '.card {\n  color: #333333;\n  padding: 12px;\n}\n\n.card:hover {\n  color: red;\n}\n',
    '#include <iostream>\n\nint main() {\n    int count = 0;\n    for (int i = 1; i <= 5; i++) {\n        count += i;\n    }\n    std::cout << "Total: " << count << std::endl;\n    return 0;\n}\n',
    'void setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(500);\n  digitalWrite(13, LOW);\n  delay(500);\n}\n',
  ];
  let uViews = store.get(UNITY_KEY, {});
  if (!uViews || typeof uViews !== 'object' || Array.isArray(uViews)) uViews = {};
  // the file Unity shows: id, lang (null for a file with no sentences: notes, data, other code), text, regions
  let unity = { id: null, lang: null, text: '', regions: [] };
  // what Original Code changed, while its button is a pressed Revert (see uOriginal)
  let uBack = null;   // { id, which: 'uRe' | 'uReAll', text, regions, predict, caret, scroll, after }
  const U_RE = { uRe: ['Original Code', $('uRe').title], uReAll: ['Original Code (all)', $('uReAll').title] };
  const uTa = $('uTa');
  const uPlaced = [];   // green parts Insert Section put in: { text, regions }, so Redo brings them back green
  let uBefore = [''], uCaret = -1, uProblems = [], uStripTimer = 0, uFrame = 0, uViewsTimer = 0;   // (uStripTimer: the help, a moment after the cursor stops)
  const uCan = (sec) => !!UNITY && !!sec && UNITY.LANGS.includes(sec.lang);
  const uSec = () => project.sections.find(s => s.id === unity.id);
  const uCodeLang = () => (unity.lang === 'arduino' ? 'cpp' : unity.lang);
  const uLines = () => uTa.value.split('\n');
  const uRegionAt = (n) => unity.regions.findIndex(r => n >= r.from && n <= r.to);
  const uLineOf = (pos) => uTa.value.slice(0, pos).split('\n').length - 1;
  const uPosOf = (line) => uLines().slice(0, line).reduce((n, l) => n + l.length + 1, 0);

  /* The writers, and the project to write in: a file's text compiled with the project's other files, so the
     names they make are known. */
  function uCompileIn(lang, text) {
    const sec = uSec();
    if (!sec || sec.lang !== lang) return null;
    try { return compileAll({ ...project, sections: project.sections.map(s => (s.id === sec.id ? { ...s, text } : s)) }).results[sec.id] || null; }
    catch (e) { console.error(e); return null; }
  }
  const uW = () => ({ LANG, WEB, CPP, compile: uCompileIn });

  /* Unity's view of a file, kept while the file is still what it made (so code turned into sentences here goes
     back exactly as it was); null if the file has changed since. */
  function uKept(sec) {
    const v = uViews[sec.id];
    if (!v || typeof v.text !== 'string' || !Array.isArray(v.regions)) return null;
    try {
      const lines = v.text.split('\n');
      const ok = v.regions.every(r => r && Number.isInteger(r.from) && Number.isInteger(r.to) && r.from >= 0 && r.to >= r.from && r.to < lines.length && Array.isArray(r.words) && typeof r.base === 'string' && (r.original === null || Array.isArray(r.original)));
      return ok && UNITY.toFile(sec.lang, lines, v.regions) === sec.text ? v : null;
    } catch (_) { return null; }
  }
  /* Unity's view of a file whose text changed since (in Split Mode, say): the parts that weren't touched keep
     their place, as code or as green parts; edited green parts keep their code to compare with; new sentences
     are green parts of their own, and exact lines are code. */
  function uViewFor(sec) {
    const kept = uKept(sec);
    if (kept) return { text: kept.text, regions: JSON.parse(JSON.stringify(kept.regions)) };
    const f = UNITY.fromFile(sec.lang, sec.text), v = uViews[sec.id];
    if (!v || typeof v.text !== 'string' || !Array.isArray(v.regions)) return { text: f.lines.join('\n'), regions: f.regions };
    try {
      const was = UNITY.toFile(sec.lang, v.text.split('\n'), v.regions).split('\n'), now = String(sec.text).replace(/\r\n?/g, '\n').split('\n');
      const regions = UNITY.adjust(JSON.parse(JSON.stringify(v.regions)), was, now, -1).filter(r => r.from >= 0 && r.to < now.length && r.to >= r.from);
      const inR = (n) => regions.some(r => n >= r.from && n <= r.to);
      // the rest as a file would be read (a kept part's lines stand in as code, so no new part runs across one)
      const rest = UNITY.fromFile(sec.lang, now.map((l, n) => (inR(n) ? UNITY.RAW[sec.lang] + '…' : l)).join('\n'));
      return { text: now.map((l, n) => (inR(n) ? l : f.lines[n])).join('\n'), regions: regions.concat(rest.regions).sort((a, b) => a.from - b.from) };
    } catch (e) { console.error(e); return { text: f.lines.join('\n'), regions: f.regions }; }
  }
  /* The project's open file, as Unity shows it. */
  function uLoad() {
    activeSec().text = ta.value;
    const sec = activeSec();
    if (!uCan(sec)) unity = { id: sec.id, lang: null, text: sec.text, regions: [] };
    else {
      const v = uViewFor(sec);
      unity = { id: sec.id, lang: sec.lang, text: v.text, regions: v.regions };
      uGiveCode();
    }
    uTa.value = unity.text;
    uBefore = unity.text.split('\n');
    uProblems = [];
  }
  /* Sentences from Split Mode (or the Library) come with no code of their own: each green part gets the code
     its sentences make now, so Original Code on one nobody changes gives exactly that. A part whose sentences
     can't be code yet gets none, and is written when they can. */
  function uGiveCode() {
    const lines = unity.text.split('\n');
    unity.regions.forEach((r, i) => {
      if (r.original || !UNITY.unchanged(r, lines)) return;
      try {
        const out = UNITY.toCode(unity.lang, lines, unity.regions, i, uW());
        if (!out.problems.some(p => p.errs.length)) { r.original = out.code; r.needs = out.needs; }
      } catch (e) { console.error(e); }
    });
  }
  /* Unity's text is the project's file: written back at every change, as Split Mode's typing is. */
  function uCommit() {
    const sec = uSec();
    if (!sec) return;
    unity.text = uTa.value;
    const text = unity.lang ? UNITY.toFile(unity.lang, unity.text.split('\n'), unity.regions) : unity.text;
    if (unity.lang) {
      uViews[sec.id] = { text: unity.text, regions: unity.regions };
      clearTimeout(uViewsTimer);
      uViewsTimer = setTimeout(() => {
        for (const id of Object.keys(uViews)) if (!project.sections.some(s => s.id === id)) delete uViews[id];
        store.set(UNITY_KEY, uViews);
      }, 300);
    }
    if (text === sec.text) return;
    sec.text = text;
    if (sec.id === project.active) ta.value = text;
    lastEdit = { title: metaOf(sec).title, line: uLineOf(uTa.selectionStart) };
    autosave(); save(); scheduleCompile();
  }
  function uSetText(text) { uTa.value = text; unity.text = text; uBefore = text.split('\n'); uCommit(); }
  /* Show the project's open file (after another file is opened, or the project changes). */
  function unityShow(line) {
    uLoad();
    if (uFromSplit()) { uTa.value = unity.text; uBefore = unity.text.split('\n'); uCommit(); }
    renderUnity();
    if (line != null) uGoTo(line);
    fixSoon();   // the fixes for Problems, in Unity's terms
    uResayShown();
  }
  function uGoTo(line) {
    const p = uPosOf(line) + (uLines()[line] || '').length;
    uTa.focus();
    uTa.setSelectionRange(p, p);
    const lh = parseFloat(getComputedStyle(uTa).lineHeight) || 22;
    uTa.scrollTop = Math.max(0, line * lh - 40);
    uTools();
  }

  /* Split Mode's left pane is always sentences. A file shown there with code parts (from Original Code in Unity,
     or typed as exact lines) has them said in sentences; Unity gets them back as code (uFromSplit): exactly as
     they were if nothing changed in Split Mode, or written from the sentences as they are now. Lines no
     sentence can say stay as exact code. */
  const splitBack = {};    // file id -> { before: Unity's view, after: its text once said in sentences }
  const splitTried = {};   // file id -> its text after the last try (so it isn't read again until it changes)
  const splitTold = {};    // file id -> what was said about lines that stay as code (said once)
  let splitBusy = false;
  /* Parts said in sentences before (by an earlier version of IntuaCode, say) with lines left as exact code, and not
     edited since: said again from the code they came from, and kept when more of it has words now. Only what the
     reader wrote (it has a check), never sentences someone typed. In Unity and Split Mode, once for each text. */
  const resaid = {};   // file id -> the text after the last try
  const exactIn = (lines) => lines.filter(l => UNITY.EXACT[unity.lang].test(l)).length;
  const uStale = () => { const lines = unity.text.split('\n'); return unity.regions.filter(r => r.check && r.original && UNITY.unchanged(r, lines) && exactIn(lines.slice(r.from, r.to + 1))); };
  async function uResay() {   // for the view in `unity` -> true when it changed
    if (!UNITY || splitBusy || !unity.lang || resaid[unity.id] === unity.text) return false;
    const stale = uStale();
    if (!stale.length) return false;
    const id = unity.id, was = unity.text, inMode = mode;
    let lines = was.split('\n'), regions = JSON.parse(JSON.stringify(unity.regions)), better = false;
    splitBusy = true;
    if (inMode === 'write') ta.readOnly = true;
    try {
      for (const old of stale.slice().sort((a, b) => b.from - a.from)) {   // from the bottom up, so the parts above stay where they are
        const at = regions.findIndex(r => r.from === old.from), r = regions[at], grew = r.original.length - (r.to - r.from + 1);
        const asCode = lines.slice(0, r.from).concat(r.original, lines.slice(r.to + 1));
        const rest = regions.filter((x, i) => i !== at).map(x => (x.from > r.to ? { ...x, from: x.from + grew, to: x.to + grew, was: true } : { ...x, was: true }));
        const d = await UNITY.deRegex(unity.lang, asCode, rest, r.from, r.from + r.original.length - 1, uConvert, { body: unity.lang === 'cpp' });
        if (!d.done.length || d.failed.length || d.blocked.length || d.done.some(p => p.absorbed || !p.exact) || exactIn(d.lines) >= exactIn(lines)) continue;
        lines = d.lines;
        regions = d.regions.map(({ was: kept, ...x }) => (r.auto && !kept ? { ...x, auto: true } : x));
        better = true;
      }
    } catch (e) { console.error(e); better = false; }
    finally { splitBusy = false; ta.readOnly = false; }
    if (mode !== inMode || unity.id !== id || unity.text !== was || activeSec().id !== id) {   // something else is open by now, or it was edited: that has its turn
      if (mode === 'write') splitPlain(); else if (unity.id !== id) uResayShown();
      return false;
    }
    if (better) { unity.regions = regions; uSetText(lines.join('\n')); }
    resaid[id] = unity.text;
    return better;
  }
  function uResayShown() {
    const top = uTa.scrollTop, caret = uTa.selectionStart;
    uResay().then((changed) => {
      if (!changed || mode !== 'unity') return;
      uTa.setSelectionRange(Math.min(caret, uTa.value.length), Math.min(caret, uTa.value.length));
      renderUnity(); uTa.scrollTop = top; fixSoon();
    });
  }

  async function splitPlain() {
    if (!UNITY || mode !== 'write' || splitBusy) return;
    const sec = activeSec();
    sec.text = ta.value;
    if (uCan(sec) && splitTried[sec.id] !== sec.text && sec.text.split('\n').some(l => UNITY.EXACT[sec.lang].test(l))) {
      const top = ta.scrollTop;
      uLoad();
      if (await uResay()) { ta.setSelectionRange(0, 0); refreshAll(); measure(); ta.scrollTop = top; syncScroll(); }
      if (mode !== 'write' || activeSec().id !== sec.id || splitBusy) return;
      sec.text = ta.value;
    }
    if (!uCan(sec) || splitTried[sec.id] === sec.text || !sec.text.split('\n').some(l => UNITY.EXACT[sec.lang].test(l))) return;
    const id = sec.id, fileText = sec.text;
    uLoad();
    const lines = unity.text.split('\n');
    if (!lines.some((l, n) => l.trim() && uRegionAt(n) < 0)) { splitTried[id] = fileText; return; }   // exact lines only inside green parts
    const before = { text: unity.text, regions: JSON.parse(JSON.stringify(unity.regions)) };
    splitBusy = true;
    ta.readOnly = true;
    const slow = setTimeout(() => tLine(`Saying the code in ${fileName(sec)} in sentences for Split Mode…`, 't-sys'), 600);
    let d = null;
    try {
      for (const r of unity.regions) r.was = true;   // the parts it had: the new ones are the code just said
      d = await UNITY.deRegex(unity.lang, lines, unity.regions, 0, lines.length - 1, uConvert, { body: unity.lang === 'cpp' });
    } catch (e) { console.error(e); }
    finally { clearTimeout(slow); splitBusy = false; ta.readOnly = false; for (const r of unity.regions) delete r.was; }
    const still = mode === 'write' && activeSec().id === id && activeSec().text === fileText && unity.id === id;
    if (d && still) {
      if (d.done.length) {
        const caret = ta.selectionStart, top = ta.scrollTop;
        unity.regions = d.regions.map(r => { const { was, ...x } = r; return was ? x : { ...x, auto: true }; });
        uSetText(d.lines.join('\n'));   // the file, and Split Mode's pane
        splitBack[id] = { before, after: unity.text };
        ta.setSelectionRange(Math.min(caret, ta.value.length), Math.min(caret, ta.value.length));
        refreshAll(); measure(); ta.scrollTop = top; syncScroll();
      }
      const span = (p) => (p.from === p.to ? `line ${p.from + 1}` : `lines ${p.from + 1}–${p.to + 1}`);
      const left = d.failed.map(f => `${span(f)} (${f.reason})`).concat(d.blocked.map(b => `${span(b)} (they hold sentences that can't be code yet)`));
      const told = left.join('; ');
      if (left.length && splitTold[id] !== told) tLine(`${fileName(sec)}: ${told} stay${left.length === 1 && !/^lines/.test(told) ? 's' : ''} as exact code in Split Mode.`, 't-err');
      splitTold[id] = told;
      splitTried[id] = activeSec().text;
    }
    if (mode === 'write' && activeSec().id !== id) splitPlain();   // another file was opened meanwhile
  }
  /* Back in Unity: what Split Mode said in sentences is code again. true if anything changed. */
  function uFromSplit() {
    if (!unity.lang) return false;
    const back = splitBack[unity.id];
    delete splitBack[unity.id];
    if (back && unity.text === back.after) {   // nothing changed in Split Mode: exactly as it was
      unity.text = back.before.text;
      unity.regions = JSON.parse(JSON.stringify(back.before.regions));
      return true;
    }
    if (!unity.regions.some(r => r.auto)) return false;
    let lines = unity.text.split('\n');
    for (let i = unity.regions.length - 1; i >= 0; i--) {
      if (!unity.regions[i].auto) continue;
      let r = null;
      try { r = UNITY.reRegex(unity.lang, lines, unity.regions, i, uW()); } catch (e) { console.error(e); }
      if (r && r.ok) { lines = r.lines; unity.regions = r.regions; }
      else delete unity.regions[i].auto;   // sentences that can't be code yet stay as sentences, with their problems
    }
    unity.text = lines.join('\n');
    return true;
  }

  /* Unity's text from before it worked on the project: if it held anything but its sample, it's kept in the
     project as a note (once), so nothing is lost. */
  function uMoveOldScratch() {
    const old = store.get(UNITY_OLD, null);
    if (!old) return;
    try { localStorage.removeItem(UNITY_OLD); } catch (_) { /* storage unavailable */ }
    if (typeof old.text !== 'string' || !old.text.trim() || UNITY_SAMPLES.includes(old.text)) return;
    let path = 'unity-notes.md';
    for (let n = 2; project.sections.some(s => s.path.toLowerCase() === path) && n < 50; n++) path = `unity-notes-${n}.md`;
    const fence = old.text.includes('```') ? '~~~' : '```';
    const lang = typeof old.lang === 'string' ? old.lang : '';
    const text = `# Unity notes\n\nWhat was in Unity before it worked on the project's files${lang ? ` (${langName(lang)})` : ''}. The parts that were green are the sentences.\n\n${fence}${LANGS.extOf(lang) || ''}\n${old.text.replace(/\n+$/, '')}\n${fence}\n`;
    const copy = JSON.parse(JSON.stringify(project));
    copy.sections.push({ id: newId(), path, lang: 'markdown', text });
    const err = changeProject(copy, null, `Unity now works on the project's files. What it held before is kept in ${path}.`);
    if (err) tLine(err, 't-err');
  }

  /* The readers, for Translate: Python's (checked exact, in the page's Python), and the web and C++ one. */
  async function uConvert(kind, source) {
    if (kind === 'python') {
      if (!(await ensurePython())) return { ok: false, reason: 'Python couldn\'t start in the page, so Python can\'t be read here' };
      const R = await Runner.reader((s) => setStatus(s));
      const out = checkedSentences(R, source);
      if (!out.ok) return { ok: false, reason: out.error };
      return { ok: true, text: out.text, exact: !!out.check.same, reason: out.check.same ? null : 'the check found code that comes back different, so it stays as exact code' };
    }
    const env = await convertEnv(), web = compiled && compiled.web, sec = uSec();
    // a website's Styling and Mechanics are read knowing the page's names, so "Quote" is said as Quote
    if (web && sec && (kind === 'js' || kind === 'css') && (sec.file === 'styling' || sec.file === 'mechanics')) {
      env.ids = Object.fromEntries(Object.entries(web.ids || {}).map(([k, v]) => [k, v.tag]));
      env.groups = Object.keys({ ...web.groups, ...web.cssGroups });
    }
    const r = window.IntuiConvert.toSentences(kind, source, env);
    if (r.unclosed) {
      const head = source.split('\n')[r.unclosed - 1].trim();
      tLine(`${sec ? fileName(sec) + ': t' : 'T'}he block that starts "${head}" is never closed: its } is missing. A browser takes everything after it as part of it, and so do the sentences${/^@media/.test(head) ? ', so those styles only work on the screens it names' : ''}.`, 't-err');
    }
    return r.ok ? r : { ok: false, reason: r.error || r.reason };
  }

  function renderUnity() {
    if (!UNITY) return;
    const sec = uSec() || activeSec();
    if (uTa.value !== unity.text) uTa.value = unity.text;
    const lines = unity.text.split('\n'), code = uCodeLang();
    const bad = new Map(uProblems.map(p => [p.line, p.errs.length ? 'err' : 'warn']));
    const looks = lineLooks(sec, lines.length), linked = linkedLines(sec.id);
    let at = 0;
    const lineHtml = (l, words) => { const i = at++; return `<div class="ul${looks[i] ? ' ' + looks[i] : ''}${linked.has(i) ? ' lk' : ''}${words && EXACT_LINE.test(l) ? ' kept' : ''}">${(words ? hlLine(l) : unity.lang ? hlCode(code, l) : hlFileLine(sec, l)) || '​'}</div>`; };
    const sorted = unity.regions.slice().sort((a, b) => a.from - b.from);
    let html = '', n = 0;
    for (const r of sorted) {
      while (n < r.from) html += lineHtml(lines[n++], false);
      html += `<div class="u-region${UNITY.unchanged(r, lines) ? '' : ' changed'}">${uCheckBadge(r, lines)}${lines.slice(r.from, r.to + 1).map(l => lineHtml(l, true)).join('')}</div>`;
      n = r.to + 1;
    }
    while (n < lines.length) html += lineHtml(lines[n++], false);
    $('uHl').innerHTML = html;
    $('uGutter').innerHTML = lines.map((_, i) => `<div class="gl${uRegionAt(i) >= 0 ? ' u-in' : ''}${bad.has(i) ? ' ' + bad.get(i) : ''}">${i + 1}</div>`).join('');
    $('uTitle').textContent = fileName(sec);
    $('uSub').textContent = unity.lang ? `${langName(sec.lang)}, in one pane. The green parts are sentences.` : `${langName(sec.lang)}, as it is: it has no sentences, so nothing here turns green.`;
    uSync(); uTools();
    if (mode === 'unity') updateChip();
  }
  /* What the check found for a green part Translate made, on the part itself: ✓ exact (its sentences make exactly
     the code they came from), not exact, or edited since (the check was on the sentences as made). A part from a
     project file's sentences wasn't checked here, so it has none. */
  const uCheckOf = (r, lines) => (!r.check ? null : !UNITY.unchanged(r, lines) ? 'edited' : r.check.exact ? 'exact' : 'loose');
  function uCheckBadge(r, lines) {
    const k = uCheckOf(r, lines);
    return k ? `<span class="u-check ${k}" aria-hidden="true">${{ exact: '✓ exact', loose: '≠ not exact', edited: '✎ edited' }[k]}</span>` : '';
  }
  function uCheckSays(r, lines) {
    const k = uCheckOf(r, lines);
    if (k === 'exact') return '✓ Checked exact: these sentences make exactly the same code as the lines they came from.';
    if (k === 'loose') return `≠ Not exact: ${r.check.reason || 'the check found code that comes back different'}.`;
    if (k === 'edited') return '✎ Edited since it was checked: Original Code writes new code from these sentences, and that code isn\'t checked against anything.';
    return '';
  }
  function uSync() {
    $('uHl').scrollTop = uTa.scrollTop; $('uHl').scrollLeft = uTa.scrollLeft;
    $('uGutter').style.transform = `translateY(${-uTa.scrollTop}px)`;
    uFloatPos();
    if (mode === 'unity') renderValues();
  }
  function uSelLines() {
    const a = uTa.selectionStart, b = uTa.selectionEnd;
    let to = uLineOf(b);
    if (b > a && uTa.value[b - 1] === '\n') to--;   // a selection that ends at the start of a line leaves that line out
    const from = uLineOf(a);
    return { from, to: Math.max(from, to) };
  }
  /* Is there code (outside the green parts) in the selection, or on the cursor's line? */
  function uHasCode() {
    if (!unity.lang) return false;
    const { from, to } = uSelLines(), lines = uLines();
    for (let n = from; n <= to; n++) if (uRegionAt(n) < 0 && lines[n].trim()) return true;
    return false;
  }
  function uTools() {
    $('uDropDown').hidden = !DD_UNITY.on();
    const at = uRegionAt(uLineOf(uTa.selectionStart));
    uBackButtons();
    $('uDe').disabled = !uHasCode();
    $('uRe').disabled = at < 0 && uBack?.which !== 'uRe';
    $('uReAll').disabled = !unity.regions.length && uBack?.which !== 'uReAll';
    uFloatPos();
    clearTimeout(uStripTimer); uStripTimer = setTimeout(renderExplain, 120);
  }
  /* A Translate to Plain Language Syntax button just above a selection of code. */
  function uFloatPos() {
    const f = $('uFloat'), a = uTa.selectionStart, b = uTa.selectionEnd;
    const { from } = uSelLines();
    if (mode !== 'unity' || b <= a || !uHasCode() || (document.activeElement !== uTa && document.activeElement !== f)) { f.hidden = true; return; }
    const lh = parseFloat(getComputedStyle(uTa).lineHeight) || 22;
    f.style.top = Math.max(4, 12 + from * lh - uTa.scrollTop - lh - 2) + 'px';
    f.hidden = false;
  }
  /* The help under Unity's pane: Split Mode's help, for the line Unity's cursor is on. In a green part, the
     sentence you wrote and the code Original Code gives for it (with its problems, its shape and its words); on
     a line of code, what's in it and the part it belongs to; with nothing there, how Unity works. */
  function renderExplainUnity() {
    if (!UNITY || mode !== 'unity') return;
    const box = $('explain'), sec = uSec() || activeSec();
    const li = uLineOf(uTa.selectionStart), lines = uLines(), text = lines[li] || '', at = uRegionAt(li), code = uCodeLang();
    if (isIntent(sec)) { box.innerHTML = intentLineHtml(li); return; }
    const part = partAt(sec, li), selected = uTa.selectionEnd > uTa.selectionStart;
    const partCell = part ? `<div class="ex-cell"><span class="ex-lbl">In the part · lines ${part.from + 1}–${part.to + 1}</span><div class="ex-part">${typeChip(part.type)} <b>${escHtml(part.title)}</b> ${mineButton(sec, li)}</div><div class="dim">${escHtml(PARTS.typeOf(part.type).about)}</div></div>` : '';
    if (at >= 0) {
      const r = unity.regions[at], items = [];
      let label, out = null;
      if (r.original && UNITY.unchanged(r, lines)) label = 'Original Code gives back, exactly';
      else {
        try { out = UNITY.toCode(unity.lang, lines, unity.regions, at, uW()); } catch (e) { items.push(`<li class="err">The writer hit a problem: ${escHtml(e.message)}</li>`); }
        if (out) {
          const known = uFixCache.get(uFixKey(li));
          out.problems.forEach(p => { p.errs.forEach(e => items.push(`<li class="err">Line ${p.line + 1}: ${withCode(p.line === li ? tidyMsg(e, known) : e)}</li>`)); p.warns.forEach(w => items.push(`<li class="warn">Line ${p.line + 1}: ${withCode(w)}${addPictureButton(w, sec.id, p.line, 'unity')}</li>`)); });
          label = out.problems.some(p => p.errs.length) ? 'Can\'t go back to code yet' : 'Original Code will write';
        }
      }
      const codeLines = out ? (out.problems.some(p => p.errs.length) ? [] : out.code) : r.original || [];
      const lineErrs = out ? out.problems.filter(p => p.line === li).flatMap(p => p.errs) : [];   // the cursor's line: its fixes
      // the cursor's line's ‹blanks›: what goes in each, with choices (in place of "Fill in the ‹…› slot.")
      const fill = fillHtml(text, sec, li, 'unity', lines);
      if (fill) for (let k = items.length - 1; k >= 0; k--) if (items[k].includes(`Line ${li + 1}: Fill in the ‹`)) items.splice(k, 1);
      box.innerHTML = `${fill}<div class="ex-map">
          <div class="ex-cell"><span class="ex-lbl">You wrote · line ${li + 1}</span><div class="ex-say">${escHtml(text.trim()) || '<span class="dim">(an empty line)</span>'}</div></div>
          <div class="ex-arrow" aria-hidden="true">→</div>
          <div class="ex-cell"><span class="ex-lbl">${escHtml(label || 'Code')} · ${escHtml(langName(sec.lang))}</span><div class="ex-py">${codeLines.map(l => hlCode(code, l)).join('\n') || '<span class="dim">Nothing yet.</span>'}</div></div>
        </div>
        ${items.length ? `<ul class="ex-notes">${items.slice(0, 5).join('')}</ul>` : ''}
        ${lineErrs.length && !(fill && lineErrs.every(e => /^Fill in the ‹[^›]*› slot\.$/.test(e))) ? uFixHtml(li, at, text, lineErrs) : ''}
        ${out && out.problems.some(p => p.line === li && p.errs.some(e => UNKNOWN_LINE.test(e))) ? closeMatchesHtml(sec, text, li, 'unity') : ''}
        ${nextHtml(sec, li, 'unity')}
        ${text.trim() ? shapeHtml(sec, text) : ''}
        ${out && out.needs.length ? `<p class="ex-guide">It adds at the top: ${out.needs.map(x => `<code>${escHtml(x)}</code>`).join(', ')}</p>` : ''}
        ${uCheckOf(r, lines) ? `<p class="ex-guide u-check-says ${uCheckOf(r, lines)}">${escHtml(uCheckSays(r, lines))}</p>` : ''}
        <p class="ex-foot"><span>Green part · lines ${r.from + 1}–${r.to + 1}${part ? ` · ${escHtml(PARTS.typeOf(part.type).name)}` : ''}</span>${mineButton(sec, li)}<span><kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd> Original Code</span></p>`;
      return;
    }
    if (!text.trim() && !selected) {
      box.innerHTML = `${unity.lang ? nextHtml(sec, li, 'unity') : ''}<p class="ex-guide">${withCode(metaOf(sec).purpose)}.</p>
        <div class="ex-hint">${unity.lang ? '<span>Select some code and press <b>Translate to Plain Language Syntax</b> (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>D</kbd>): it\'s said in sentences, right where it is, in green.</span><span><kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd> turns a green part back into code</span>' : `<span>${escHtml(langName(sec.lang))} has no sentences in IntuaCode: change it here as it is, and the help reads it to you.</span>`}<span><kbd>Ctrl</kbd>+<kbd>Enter</kbd> runs the program</span><span>Start from an idea: <b>Project Templates</b>, or add parts from the <b>Library</b>.</span><span><b>Interface</b>, <b>Mechanics</b>, <b>Setup</b>, <b>Data</b> and <b>Tests</b>, at the top, show only that kind of part.</span></div>`;
      return;
    }
    const a = !unity.lang && (LANGS.byId(sec.lang) || {}).write === 'code' ? readOf(sec) : null;
    const said = a && a.sections && a.sections.find(s => li + 1 >= s.start && li + 1 <= s.end);
    box.innerHTML = `<div class="ex-map">
        <div class="ex-cell"><span class="ex-lbl">${escHtml(langName(sec.lang))} · line ${li + 1}</span><div class="ex-py">${(unity.lang ? hlCode(code, text.trim()) : hlFileLine(sec, text.trim())) || '<span class="dim">(an empty line)</span>'}</div></div>
        ${partCell}
      </div>
      ${said ? `<p class="ex-guide"><b>${escHtml(said.title)}:</b> ${rich(said.headline || '')}</p>` : ''}
      ${unity.lang ? partsHtml(sec, text) : ''}
      <p class="ex-foot"><span>${unity.lang ? (selected ? 'Press <b>Translate to Plain Language Syntax</b> to say the selection in sentences' : 'Select code and press <b>Translate to Plain Language Syntax</b> to say it in sentences') : 'Kept exactly as written'}</span></p>`;
  }


  /* Predictive Mode in Unity: in a green part, the rest of the sentence being typed shows dim after the cursor
     (sentences written before, the project's own, the Library's, then the sentence patterns). → takes it all,
     Ctrl+→ one word, Esc puts it away. */
  let uGhostRest = '', uCharW = 0;
  function uPredictFor(typed, li) {
    const sec = uSec();
    if (!sec || !PRED) return '';
    // what usually goes under the line above (a green one) first; never the line above itself again
    const prev = li > 0 && uRegionAt(li - 1) >= 0 ? uLines()[li - 1] : '', above = prev.trim().toLowerCase(), said = typed.toLowerCase();
    const f = prev ? followsFor(sec, li - 1, prev).map(s => s.trim()).find(s => s.toLowerCase().startsWith(said) && s.toLowerCase() !== said) : null;
    if (f) return f;
    const lines = (predictMem[sec.lang] || []).slice();
    for (const s of project.sections) {
      if (s.lang !== sec.lang) continue;
      s.text.split('\n').forEach((l, i) => { if (s.id !== sec.id || i !== li) lines.push(l); });
    }
    lines.push(...librarySentences(sec.lang));
    const h = PRED.history(typed, lines.filter(l => !above || l.trim().toLowerCase() !== above), 1)[0] || webMatches(sec, typed, 1)[0];
    if (h) return h;
    const low = typed.toLowerCase(), t = packFor(sec).templates.find(x => x.pattern.toLowerCase().startsWith(low) && x.pattern.toLowerCase() !== low);
    if (t) return t.pattern;
    for (const x of packFor(sec).templates) { const r = PRED.after(typed, x.pattern); if (r) return typed + r; }   // the rest, once its blanks are filled in
    return '';
  }
  function uUpdateGhost() {
    const g = $('uGhost');
    const hide = () => { uGhostRest = ''; if (!g.hidden) g.hidden = true; };
    if (!predictOn() || mode !== 'unity' || document.activeElement !== uTa) return hide();
    const a = uTa.selectionStart;
    if (a !== uTa.selectionEnd) return hide();
    const li = uLineOf(a), line = uLines()[li] || '';
    if (a - uPosOf(li) !== line.length) return hide();   // at the end of its line
    const sec = uSec() || activeSec();
    let rest = '';
    const inRegion = unity.lang && uRegionAt(li) >= 0;
    const raw = inRegion && codeContext(sec, line);   // an exact line in a green part: html: …, python: …
    if (inRegion && !raw) {
      const typed = line.trim();
      if (typed.length < 2) return hide();
      rest = PRED.rest(typed, uPredictFor(typed, li));
    } else if (COMPLETE) {
      // code: Unity shows a file's code lines as code, so the line is the code itself
      const lang = raw ? raw.lang : unity.lang ? (sec.lang === 'arduino' ? 'arduino' : unity.lang) : sec.lang;
      const c = COMPLETE.complete(lang, raw ? raw.before : line, uTa.value, { glossary: window.IntuiGlossaryTerms });
      rest = c ? c.rest : '';
    }
    if (!rest) return hide();
    const cs = getComputedStyle(uTa);
    if (!uCharW) {
      const probe = document.createElement('span');
      probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${cs.fontSize}/${cs.lineHeight} ${cs.fontFamily}`;
      probe.textContent = 'x'.repeat(100);
      document.body.appendChild(probe); uCharW = probe.getBoundingClientRect().width / 100 || 8.4; probe.remove();
    }
    uGhostRest = rest;
    g.innerHTML = escHtml(rest).replace(/‹([^›]*)›/g, '<span class="s-slot">‹$1›</span>');
    g.style.font = `${cs.fontSize}/${cs.lineHeight} ${cs.fontFamily}`;
    g.style.top = ((parseFloat(cs.paddingTop) || 12) + li * (parseFloat(cs.lineHeight) || 22) - uTa.scrollTop) + 'px';
    g.style.left = ((parseFloat(cs.paddingLeft) || 14) + line.replace(/\t/g, '    ').length * uCharW - uTa.scrollLeft) + 'px';
    g.hidden = false;
  }

  /* Text put in Unity's pane as typing would (Ctrl+Z takes it back). */
  function uPut(text, from, to) {
    uTa.focus({ preventScroll: true });
    uTa.setSelectionRange(from, to);
    let ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (_) { ok = false; }
    if (!ok) { uTa.setRangeText(text, from, to, 'end'); uTa.dispatchEvent(new Event('input', { bubbles: true })); }
    if (uFrame) { clearTimeout(uFrame); uFrame = 0; }
    renderUnity();
  }

  /* Sentences put in among code (`lines`, from line `from`) are green parts. */
  function uGreen(lines, from) {
    const add = UNITY.fromFile(unity.lang, lines.join('\n')).regions.map(r => ({ ...r, from: r.from + from, to: r.to + from }))
      .filter(r => !unity.regions.some(x => x.from <= r.to && x.to >= r.from));
    unity.regions = unity.regions.concat(add).sort((a, b) => a.from - b.from);
    return add.length > 0;
  }
  function uRedoGreen(now) {
    if (!unity.lang) return;
    let p = 0; while (p < uBefore.length && p < now.length && uBefore[p] === now[p]) p++;
    for (const { lines } of uPlaced) for (let at = Math.max(0, p - 1); at <= p; at++) if (lines.every((l, i) => now[at + i] === l)) { uGreen(lines, at); return; }
  }

  /* A close match, used in Unity: the line becomes that sentence (keeping its indentation), its first ‹blank› selected. */
  function uUseSentence(pattern, li) {
    const start = uPosOf(li), line = uLines()[li] || '', indent = line.match(/^\s*/)[0];
    uTa.focus();
    uTa.setSelectionRange(start, start + line.length);
    document.execCommand('insertText', false, indent + pattern);
    const at = uTa.value.indexOf('‹', start);
    const end = at >= 0 ? uTa.value.indexOf('›', at) : -1;
    if (at >= 0 && end > at && at < start + indent.length + pattern.length) uTa.setSelectionRange(at, end + 1);
    uTools();
  }

  /* The code in the selection into sentences. The green parts in it are sentences already and stay as they are,
     so a selection can take in everything. */
  async function uDeRegex() {
    if (!UNITY) return;
    if (!unity.lang) { tLine(`This file is ${langName((uSec() || activeSec()).lang)}, which has no sentences in IntuaCode, so it stays as it is.`, 't-sys'); return; }
    const lines = uLines(), sel = uSelLines(), id = unity.id;
    if (!uHasCode()) {   // all sentences already: nothing to do
      if (!unity.regions.some(r => r.from <= sel.to && r.to >= sel.from)) tLine('Select some code first: Translate to Plain Language Syntax turns it into sentences.', 't-sys');
      return;
    }
    $('uDe').disabled = true;
    let d;
    // a project's C++ file is its program's main (IntuaCode writes the main around it), so its code is read as inside one
    try { d = await UNITY.deRegex(unity.lang, lines, unity.regions, sel.from, sel.to, uConvert, { body: unity.lang === 'cpp' }); }
    catch (e) { tLine('That part couldn\'t be read: ' + e.message, 't-err'); uTools(); return; }
    if (unity.id !== id || uLines().join('\n') !== lines.join('\n')) { tLine('The code changed while it was being read. Try again.', 't-sys'); uTools(); return; }
    const span = (p) => (p.from === p.to ? `${p.from + 1}` : `${p.from + 1}–${p.to + 1}`);
    const lineWord = (ps) => (ps.length === 1 && ps[0].from === ps[0].to ? 'line ' : 'lines ') + ps.map(span).join(', ');
    const cap = (s) => s[0].toUpperCase() + s.slice(1);
    for (const b of d.blocked) tLine(`${cap(lineWord([b]))} stay as code: they're one statement with sentences that have changed or can't be code yet (${lineWord(b.changed)}). Press Original Code on those first.`, 't-err');
    for (const f of d.failed) tLine(`${cap(lineWord([f]))} couldn't be said in sentences: ${f.reason}.`, 't-err');
    if (!d.done.length) { uTools(); return; }
    unity.regions = d.regions;
    uSetText(d.lines.join('\n'));
    uTa.focus();
    const first = unity.regions.find(r => r.from === d.done[0].from);
    const pos = uPosOf(d.done[0].from) + (first ? first.base.length : 0);
    uTa.setSelectionRange(pos, pos);
    uProblems = [];
    renderUnity();
    const grew = d.done.some(p => p.from < sel.from || p.to > sel.to), loose = d.done.find(p => !p.exact);
    tLine(`Translated ${lineWord(d.done)}: they're sentences now${grew ? ' (the selection grew to take in whole statements)' : ''}. Original Code puts code back.`
      + (loose ? ` Some of it stays as exact code: ${loose.reason}.` : ''), loose ? 't-err' : 't-sys');
    // the same program, but not laid out as written once the code is written from the sentences: where, and why
    const laid = d.done.flatMap(p => p.layout || []);
    if (laid.length) {
      const shown = laid.slice(0, 4).map(x => `${x.from === x.to ? 'line' : 'lines'} ${span(x)} (${x.why})`).join('; ');
      tLine(`Same program, different layout when the code is written from these sentences: ${shown}${laid.length > 4 ? `; and ${laid.length - 4} more` : ''}. Original Code on sentences nobody changed still gives the code exactly as it was.`, 't-sys');
    }
  }
  function uReRegex(i, quiet) {
    const r = UNITY.reRegex(unity.lang, uLines(), unity.regions, i, uW());
    if (!r.ok) {
      uProblems = r.problems;
      renderUnity();
      const p = r.problems.find(x => x.errs.length);
      if (!quiet && p) tLine(`Line ${p.line + 1}: ${p.errs[0]}${/stays as sentences/.test(p.errs[0]) ? '' : ' It stays as sentences until that\'s fixed.'}`, 't-err');
      return false;
    }
    const caret = uTa.selectionStart;
    unity.regions = r.regions;
    uSetText(r.lines.join('\n'));
    uTa.setSelectionRange(Math.min(caret, uTa.value.length), Math.min(caret, uTa.value.length));
    uProblems = [];
    renderUnity();
    if (r.needs.length) tLine(`Added ${r.needs.map(x => '`' + x + '`').join(', ')} at the top: the new code needs ${r.needs.length === 1 ? 'it' : 'them'}.`, 't-sys');
    const warn = r.problems.flatMap(p => p.warns.map(w => `line ${p.line + 1}: ${w}`))[0];
    if (warn && !quiet) tLine('Back to code, with a warning on ' + warn, 't-sys');
    return true;
  }
  function uReRegexAll() {
    let ok = 0, left = 0;
    for (let i = unity.regions.length - 1; i >= 0; i--) { if (uReRegex(i, true)) ok++; else left++; }
    if (left) tLine(`${ok ? ok + ' back to code; ' : ''}${left} stay${left === 1 ? 's' : ''} as sentences until ${left === 1 ? 'its' : 'their'} problems are fixed (the red line numbers).`, 't-err');
    else if (ok) tLine('Every green part is code again.', 't-sys');
  }

  /* Original Code, and back. Pressing Original Code (or Original Code (all)) keeps what Unity had (the text,
     the green parts, Predictive Mode), turns Predictive Mode off, and makes that button a pressed Revert.
     Revert puts all of it back. Any change to the text since, and Revert is Original Code again. */
  function uBackButtons() {
    if (uBack && (uBack.id !== unity.id || uTa.value !== uBack.after)) uBack = null;
    for (const id of ['uRe', 'uReAll']) {
      const b = $(id), on = uBack?.which === id;
      b.textContent = on ? 'Revert' : U_RE[id][0];
      b.setAttribute('aria-pressed', String(on));
      b.title = on ? `Put the sentences, and Predictive Mode, back as they were before ${U_RE[id][0]}${id === 'uRe' ? ' (Ctrl+Shift+B)' : ''}` : U_RE[id][1];
    }
  }
  function uOriginal(which) {
    uBackButtons();
    if (uBack?.which === which) { uRevert(); return; }
    // pressed again on the other button: Revert still goes back to before the first press
    const snap = uBack || { id: unity.id, text: uTa.value, regions: JSON.parse(JSON.stringify(unity.regions)), predict: !!layout.predict, caret: uTa.selectionStart, scroll: uTa.scrollTop };
    const before = uTa.value;
    if (which === 'uRe') { const i = uRegionAt(uLineOf(uTa.selectionStart)); if (i >= 0) uReRegex(i); }
    else uReRegexAll();
    if (uTa.value === before) { uTools(); return; }   // nothing became code (each part has a problem)
    uBack = { ...snap, which, after: uTa.value };
    if (layout.predict) { layout.predict = false; store.set(LAYOUT_KEY, layout); applyPredict(); }
    uTools();
  }
  function uRevert() {
    const b = uBack;
    uBack = null;
    unity.regions = JSON.parse(JSON.stringify(b.regions));
    uSetText(b.text);
    uProblems = [];
    const c = Math.min(b.caret, uTa.value.length);
    uTa.setSelectionRange(c, c);
    uTa.scrollTop = b.scroll;
    if (b.predict !== !!layout.predict) setPredict(b.predict);
    renderUnity();
    uTa.focus({ preventScroll: true });
    tLine('Reverted: the sentences are back as they were.', 't-sys');
  }

  if (UNITY) {
    uTa.addEventListener('beforeinput', () => { uCaret = uRegionAt(uLineOf(uTa.selectionStart)); });
    uTa.addEventListener('input', (e) => {
      const now = uTa.value.split('\n');
      unity.regions = UNITY.adjust(unity.regions, uBefore, now, uCaret);
      if (e.inputType === 'historyRedo') uRedoGreen(now);
      uBefore = now;
      uProblems = [];
      uCommit();
      // drawn at most once a frame, however fast the typing (the regions above are already right); a timer,
      // not requestAnimationFrame, so it still draws when the window isn't in front
      if (!uFrame) uFrame = setTimeout(() => { uFrame = 0; renderUnity(); }, 16);
      undoAfterInput(e);
    });
    uTa.addEventListener('scroll', () => { uSync(); uUpdateGhost(); });
    for (const ev of ['select', 'click', 'keyup', 'focus']) uTa.addEventListener(ev, uTools);
    for (const ev of ['input', 'click', 'keyup', 'blur']) uTa.addEventListener(ev, () => setTimeout(uUpdateGhost, 0));
    uTa.addEventListener('blur', () => setTimeout(uFloatPos, 0));
    uTa.addEventListener('keydown', (e) => {
      if (uGhostRest && e.key === 'ArrowRight' && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        document.execCommand('insertText', false, e.ctrlKey || e.metaKey ? PRED.nextWord(uGhostRest) : uGhostRest);
        return;
      }
      if (uGhostRest && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); uGhostRest = ''; $('uGhost').hidden = true; return; }
      if (e.altKey && e.key === 'ArrowDown' && ddOn() && openDdAtCaret()) { e.preventDefault(); return; }
      if (e.key === 'Enter' && PRED && unity.lang && uRegionAt(uLineOf(uTa.selectionStart)) >= 0) {
        // a sentence entered is remembered, as a terminal keeps its history
        const line = (uLines()[uLineOf(uTa.selectionStart)] || '').trim(), lang = unity.lang;
        if (PRED.worth(line)) { predictMem[lang] = PRED.remember(predictMem[lang] || [], line); store.set(PREDICT_KEY, predictMem); }
      }
      if (e.key === 'Tab' && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        const unit = UNITY.unitOf(uLines()), at = uPosOf(uLineOf(uTa.selectionStart));
        if (e.shiftKey) { const cut = uTa.value.slice(at).match(/^(?:\t| {1,4})/); if (cut) { uTa.setSelectionRange(at, at + cut[0].length); document.execCommand('delete'); } }
        else document.execCommand('insertText', false, unity.regions.some(r => r.from <= uLineOf(uTa.selectionStart) && r.to >= uLineOf(uTa.selectionStart)) ? '    ' : unit);
      }
    });
    document.addEventListener('keydown', (e) => {
      if (mode !== 'unity' || !e.ctrlKey || !e.shiftKey || e.altKey) return;
      if (e.key === 'D' || e.key === 'd') { e.preventDefault(); uDeRegex(); }
      if (e.key === 'B' || e.key === 'b') { e.preventDefault(); uOriginal('uRe'); }
    });
    $('uDe').addEventListener('click', uDeRegex);
    $('uFloat').addEventListener('mousedown', (e) => e.preventDefault());   // keeps the selection
    $('uFloat').addEventListener('click', uDeRegex);
    $('uRe').addEventListener('click', () => { uOriginal('uRe'); uTa.focus({ preventScroll: true }); });
    $('uReAll').addEventListener('click', () => uOriginal('uReAll'));
    $('uCopy').addEventListener('click', (e) => {
      const sec = uSec() || activeSec();
      uCommit();
      refreshAll();
      if (isSentences(sec) && issues(sec, 'errs')) { tLine(`${fileName(sec)} has problems (in Problems), so its code wasn't copied. Fix them first.`, 't-err'); return; }
      copyText(codeOf(sec), e.target, 'Copy the code');
    });
  } else $('modeUnity').hidden = true;

  /* ------------------------------------------------------------------ */
  /* Modes: Unity (one pane of code, any part in sentences, where       */
  /* IntuaCode opens) and Split Mode (sentences on the left, the code    */
  /* they make on the right). Both work on the same project's files.     */
  /* ------------------------------------------------------------------ */

  /* ------------------------------------------------------------------ */
  /* Insert Section: small ready-made things for the open file's         */
  /* language (lang/sections.js), put in where the cursor is, in both    */
  /* modes. Sentences where the language has them, with the first blank  */
  /* selected to type over; the language's own code where it hasn't.     */
  /* ------------------------------------------------------------------ */

  const SECTIONS = window.IntuiSections, insMenu = $('insMenu');
  const insBtn = () => $(mode === 'unity' ? 'uInsert' : 'btnInsert');
  const insSec = () => (mode === 'unity' && uSec()) || activeSec();
  let insItems = new Map();
  function renderInsert(q) {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    insItems = new Map();
    const chip = (i) => { const k = String(insItems.size); insItems.set(k, i); return `<button type="button" class="ins-item" data-ins="${k}" title="${escHtml(i.about)}">${escHtml(i.title)}</button>`; };
    const groups = SECTIONS.list(insSec().lang).map(g => ({ ...g, items: g.items.filter(i => { const hay = `${g.title} ${i.title} ${i.about}`.toLowerCase(); return words.every(w => hay.includes(w)); }) })).filter(g => g.items.length);
    let said = false;
    $('insList').innerHTML = groups.map(g => {
      const items = `<div class="ins-items">${g.items.map(chip).join('')}</div>`;
      if (!g.project) return `<div class="ins-g"><h4>${escHtml(g.title)}</h4>${items}</div>`;
      const lead = said ? '' : '<p class="ins-kinds">By the kind of project you\'re making</p>'; said = true;
      return `${lead}<details class="ins-g"${words.length ? ' open' : ''}><summary>${escHtml(g.title)}</summary>${items}</details>`;
    }).join('') || '<p class="bp-none">Nothing here has those words.</p>';
    $('insFoot').textContent = 'Goes in where the cursor is. Undo takes it out.';
  }
  function openInsert() {
    const sec = insSec(), b = insBtn();
    closeDdMenu();
    insMenu.innerHTML = `<div class="dd-h"><b>Insert Section</b><span class="dim">${escHtml(langName(sec.lang))}</span></div>
      <input type="search" class="ins-find" id="insFind" placeholder="Find: ${escHtml(((SECTIONS.list(sec.lang)[0] || { items: [] }).items.slice(0, 2).map(i => i.title.toLowerCase()).join(', ')) || 'a word')}…" aria-label="Find a section" autocomplete="off" spellcheck="false">
      <div id="insList"></div><p class="ins-foot" id="insFoot" aria-live="polite"></p>`;
    renderInsert('');
    insMenu.hidden = false;
    b.setAttribute('aria-expanded', 'true');
    const r = b.getBoundingClientRect(), m = insMenu.getBoundingClientRect();
    insMenu.style.left = Math.max(8, Math.min(r.left, innerWidth - m.width - 8)) + 'px';
    insMenu.style.top = Math.max(8, Math.min(r.bottom + 5, innerHeight - m.height - 8)) + 'px';
    insMenu.scrollTop = 0;
    $('insFind').focus({ preventScroll: true });
  }
  function closeInsert(back) {
    if (insMenu.hidden) return;
    insMenu.hidden = true;
    for (const id of ['btnInsert', 'uInsert']) $(id).setAttribute('aria-expanded', 'false');
    if (back) (mode === 'unity' ? uTa : ta).focus({ preventScroll: true });
  }
  function insertSection(item) {
    closeInsert();
    const el = mode === 'unity' ? uTa : ta, was = mode;
    if (el.readOnly) { setTimeout(() => { if (mode === was) insertSection(item); }, 100); return; }   // Split Mode is still saying the file's code in sentences
    for (const p of SECTIONS.pieces(item, insSec().lang, el.value.split('\n').map(l => l.replace(EXACT_LINE, '$1$3')))) insertPiece(p);
  }
  function insertPiece(item) {
    const inUnity = mode === 'unity', sec = insSec(), el = inUnity ? uTa : ta, raw = UNITY && UNITY.RAW[sec.lang];
    const shown = el.value.split('\n'), line = el.value.slice(0, el.selectionStart).split('\n').length - 1;
    // each line as the code it is, and whether it's a sentence
    const exact = shown.map((l, n) => (raw && (!inUnity || uRegionAt(n) >= 0) ? l.match(EXACT_LINE) : null));
    const say = (n) => !!raw && !exact[n] && (!inUnity || uRegionAt(n) >= 0);
    const r = SECTIONS.place(item, { lang: sec.lang, lines: shown.map((l, n) => (exact[n] ? exact[n][1] + exact[n][3] : l)), line, sentence: say,
      cssOf: (s) => WEB.cssPropsFor(s, { notes: [], warns: [], errs: [] }) });
    const marked = r.code && raw && (!inUnity || uRegionAt(Math.max(0, r.from - 1)) >= 0);   // code among sentences: exact lines
    const lines = marked ? r.lines.map(l => (l.trim() ? l.match(/^\s*/)[0] + raw + l.trimStart() : l)) : r.lines;
    // from the end of the line before, so a green part the cursor is in takes it in
    const at = (n) => shown.slice(0, n).reduce((k, l) => k + l.length + 1, 0), swap = r.to > r.from;
    const from = swap ? at(r.from) : at(r.from) - 1, to = swap ? from + shown[r.from].length : from;
    const text = (swap ? '' : '\n') + lines.join('\n');
    if (inUnity) {
      uCaret = swap ? -1 : uRegionAt(r.from - 1);
      uPut(text, from, to);
      if (!r.code && unity.lang && uGreen(lines, r.from)) { uPlaced.push({ lines }); if (uPlaced.length > 50) uPlaced.shift(); uCommit(); renderUnity(); }
    } else insertText(text, from, to);
    const now = el.value.split('\n'), pos = (n) => now.slice(0, n).reduce((k, l) => k + l.length + 1, 0), s = r.select;
    const pad = marked ? raw.length : 0, last = r.from + lines.length - 1;
    if (s) el.setSelectionRange(pos(s.line) + s.start + pad, pos(s.line) + s.end + pad);
    else el.setSelectionRange(pos(last) + now[last].length, pos(last) + now[last].length);
    // in view, the whole of it if it fits
    const lh = parseFloat(getComputedStyle(el).lineHeight) || 22, top = r.from * lh, end = (last + 2) * lh;
    if (end > el.scrollTop + el.clientHeight) el.scrollTop = Math.min(top, end - el.clientHeight);
    if (top < el.scrollTop) el.scrollTop = top;
    if (inUnity) { uSync(); uTools(); } else afterCaretMove(true);
  }
  for (const id of ['btnInsert', 'uInsert']) {
    $(id).hidden = !SECTIONS;
    $(id).addEventListener('click', () => (insMenu.hidden ? openInsert() : closeInsert(true)));
  }
  insMenu.addEventListener('input', (e) => { if (e.target.id === 'insFind') renderInsert(e.target.value); });
  insMenu.addEventListener('click', (e) => { const b = e.target.closest('[data-ins]'); if (b) insertSection(insItems.get(b.dataset.ins)); });
  const insSay = (e) => { const b = e.target.closest && e.target.closest('[data-ins]'); if (b) $('insFoot').textContent = `${b.textContent}: ${insItems.get(b.dataset.ins).about}`; };
  insMenu.addEventListener('mouseover', insSay);
  insMenu.addEventListener('focusin', insSay);
  insMenu.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeInsert(true); return; }
    const all = [...insMenu.querySelectorAll('[data-ins], summary')].filter(b => b.offsetParent), i = all.indexOf(document.activeElement);
    if (e.key === 'Enter' && e.target.id === 'insFind') { e.preventDefault(); const b = all.find(x => x.dataset.ins); if (b) b.click(); return; }
    const go = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!go || (e.target.id === 'insFind' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    if (i + go < 0) $('insFind').focus(); else if (all[i + go]) all[i + go].focus();
  });
  document.addEventListener('pointerdown', (e) => { if (!insMenu.hidden && !insMenu.contains(e.target) && !e.target.closest('.ins-btn')) closeInsert(); });

  const MODE_KEY = 'intuicode.mode.v1';
  const SKIP_DIRS = new Set(['venv', '.venv', 'env', '.env', 'node_modules', '__pycache__', '.git', 'site-packages', 'build', 'dist', '.tox', '.mypy_cache', '.pytest_cache', '.idea', '.vscode']);
  const EXTRA_FILE = /(^|\/)(readme(\.\w+)?|requirements[\w.-]*\.txt|pyproject\.toml|pipfile|package\.json)$/i;
  const CODE_FILE = /\.(py|jsx?|mjs|cjs|tsx?|html?|css|cpp|cc|cxx|hpp|hh|h|ino)$/i;   // what the Python and web readers read
  /* The language a file's name says (the highlighter's and the converter's: an Arduino sketch is C++ to them). */
  const langOfPath = (p) => { const l = LANGS.fromPath(p); return l === 'arduino' ? 'cpp' : l; };
  let importTop = '';   // the folder an imported project came in, left off the paths it's shown with
  const shortPath = (p) => (importTop && p.startsWith(importTop + '/') ? p.slice(importTop.length + 1) : p);
  /* Reader text: `code` as code, and [[path]] / [[path#name]] as the name of that file or part. */
  const rich = (s) => withCode(s).replace(/\[\[([^\]#]+)(?:#([^\]]+))?\]\]/g, (m, path, name) => `<code>${name || shortPath(path)}</code>`);

  function setMode(next) {
    if (next === 'unity' && !UNITY) next = 'write';
    if (isolated()) pvWhole = true;   // Unity or Split Mode picked while only parts were shown: back to the editor
    if (maxed && next !== mode) setMax(maxed);   // full screen belongs to the mode it was opened in
    if (mode === 'write' && next === 'unity') activeSec().text = ta.value;
    closeDdMenu(); closeInsert();
    mode = next;
    store.set(MODE_KEY, next);
    hideTip();
    closeAc();
    $('modeWrite').setAttribute('aria-selected', String(next === 'write'));
    $('modeUnity').setAttribute('aria-selected', String(next === 'unity'));
    $('unityView').hidden = next !== 'unity';
    $('writeView').hidden = next !== 'write';
    applyIsolate();
    $('writeSide').classList.toggle('in-unity', next === 'unity');
    $('work').classList.toggle('unity', next === 'unity');
    $('work').classList.toggle('web', webOn());
    renderImages();
    showBottom(project.kind === 'website' || (!$('previewWrap').hidden && guiOn()) ? 'preview' : 'terminal');   // (an app's estimate stays open if the Preview was)
    updateChip();
    if (next === 'unity') { uMoveOldScratch(); unityShow(); $('uTa').focus(); }
    else { ta.value = activeSec().text; refreshAll(); measure(); syncScroll(); splitPlain(); }
    if (!$('index').hidden) renderIndex();
  }
  $('modeWrite').addEventListener('click', () => setMode('write'));
  $('modeUnity').addEventListener('click', () => setMode('unity'));

  /* Python -> sentences, checked. Safety net: any statement that doesn't come back exactly is kept
   * as a python: line and the check runs again. */
  function checkedSentences(R, src) {
    let force = [], res, check;
    for (let attempt = 0; attempt < 4; attempt++) {
      res = R.toSentences(src, force);
      if (!res.ok) return { ok: false, error: res.error };
      check = R.compare(src, LANG.compileProject({ sections: [{ id: 'main', file: 'main', text: res.text }] }).results.main.text);
      if (check.same || check.error || !check.differs.length) break;
      force = force.concat(check.differs.map(d => d[0]));
    }
    return { ok: true, text: res.text, check, kept: force.length };
  }

  /* HTML, CSS, JavaScript, TypeScript, C++ and Arduino code -> a Write-mode project, checked exact. */
  async function convertEnv() {
    const WR = await Runner.webReader((st) => setStatus(st));
    await WR.loadLangs(['html', 'css', 'js', 'ts', 'tsx', 'cpp']);
    return { parse: WR.parse, WEB, CPP, TS: window.IntuiTs };
  }
  function reportConversion(parts) {
    for (const [label, r] of parts) {
      if (!r) continue;
      if (r.exact) tLine(`✓ ${label}: checked, the sentences make exactly the same code as the original. ${r.words} of ${r.lines} lines read as sentences${r.kept ? `; ${r.kept} stay as exact code` : ''}.`, 't-ok');
      else tLine(`${label}: ${r.reason} Check it before relying on it.`, 't-err');
    }
  }
  /* Returns { project, results: [[label, result]], exact } or null (with the reason shown). */
  async function codeToProject(file, files, name) {
    const C = window.IntuiConvert;
    const env = await convertEnv();
    const lang = langOfPath(file.name);
    if (lang === 'cpp') {
      const ino = /\.ino$/i.test(file.name);
      const r = C.toSentences(ino ? 'arduino' : 'cpp', file.source, env);
      if (!r.ok) { tLine(`${shortPath(file.name)} can't be turned into sentences: ${r.error}`, 't-err'); return null; }
      const sec = ino ? 'sketch' : 'program';
      const locals = [...r.text.matchAll(/^include "([^"]+)"/gm)].map(m => m[1]);
      if (locals.length) tLine(`Note: this program also uses ${locals.join(', ')} from its own folder. Those files aren't part of the sentences, so keep them next to ${ino ? 'the sketch' : 'main.cpp'} when you save.`, 't-sys');
      return { project: { version: 1, lang: 'python', kind: ino ? 'arduino' : 'cpp', name: slug(name || baseName(file.name).replace(/\.\w+$/, '')), sections: [{ id: sec, file: sec, text: r.text }], active: sec }, results: [[shortPath(file.name), r]], exact: r.exact };
    }
    // a web page with its own styles and script, or a lone style sheet or script
    const htmlFiles = files.filter(f => langOfPath(f.name) === 'html');
    let page = lang === 'html' ? file : null;
    if (!page) page = htmlFiles.find(h => { const i = C.pageInfo(env.parse, h.source); return i.styles.concat(i.scripts.map(x => x.src)).some(ref => C.resolveRef(h.name, ref, files.map(f => f.name)) === file.name); }) || null;
    const sections = { structure: '', styling: '', mechanics: '' };
    const results = [];
    if (page) {
      const w = C.website(page, files, env);
      if (!w.parts.structure.ok) { tLine(`${shortPath(page.name)} can't be turned into sentences: ${w.parts.structure.error}`, 't-err'); return null; }
      sections.structure = w.parts.structure.text;
      results.push([shortPath(page.name), w.parts.structure]);
      if (w.parts.styling) { sections.styling = w.parts.styling.text; results.push([w.cssFiles.map(shortPath).join(' + '), w.parts.styling]); }
      if (w.parts.mechanics) { sections.mechanics = w.parts.mechanics.text; results.push([shortPath(w.jsPath), w.parts.mechanics]); }
      for (const n of w.notes) tLine('Note: ' + n, 't-sys');
    } else {
      const r = C.toSentences(lang === 'css' ? 'css' : 'js', file.source, env);
      if (!r.ok) { tLine(`${shortPath(file.name)} can't be turned into sentences: ${r.error}`, 't-err'); return null; }
      sections[lang === 'css' ? 'styling' : 'mechanics'] = r.text;
      results.push([shortPath(file.name), r]);
    }
    const nm = name || (page ? (page.name.split('/').length > 1 ? page.name.split('/')[0] : baseName(page.name).replace(/\.\w+$/, '')) : baseName(file.name).replace(/\.\w+$/, ''));
    return { project: { version: 1, lang: 'python', kind: 'website', name: slug(nm), sections: ['structure', 'styling', 'mechanics'].map(f => ({ id: f, file: f, text: sections[f] })), active: page ? 'structure' : lang === 'css' ? 'styling' : 'mechanics' }, results, exact: results.every(([, r]) => r.exact) };
  }

  /* ---------- Import: paste, files, a folder, a .zip, or drag and drop ---------- */

  function keepPath(path) {
    const parts = path.replace(/\\/g, '/').split('/');
    if (parts.slice(0, -1).some(p => SKIP_DIRS.has(p) || p.endsWith('.egg-info'))) return null;
    const name = parts[parts.length - 1];
    if (name === '.env' || name.startsWith('.env.')) return 'secret';
    if (name.endsWith('.py')) return 'py';
    if (CODE_FILE.test(name)) return 'web';
    if (EXTRA_FILE.test(path)) return 'extra';
    if (LANGS.fromPath(name) !== 'text') return 'code';   // any other language IntuaCode knows
    return null;
  }

  async function filesToProject(list) {   // list of {path, file}
    const out = [];
    let skipped = 0;
    for (const { path, file } of list) {
      const kind = keepPath(path);
      if (!kind) { skipped++; continue; }
      if (kind === 'secret') { out.push({ name: path, source: '' }); continue; }
      if (file.size > 600000) { skipped++; continue; }
      out.push({ name: path, source: (await file.text()).replace(/\r\n?/g, '\n') });
      if (out.length >= 400) break;
    }
    return { files: out, skipped };
  }

  function openImport() { $('impModal').hidden = false; $('impNote').textContent = ''; $('impText').focus(); }

  /* The opening screen, on a first visit (no project kept here yet): Bring in code, Start something new, or look
     around the Landing page behind it. Whatever is chosen, it doesn't come back. Not under WebDriver (the
     desktop tests), which starts from a first visit every time. */
  function closeWelcome() { $('welcomeModal').hidden = true; store.set(WELCOME_KEY, true); }
  function maybeWelcome() {
    if (!FIRST_VISIT || store.get(WELCOME_KEY, false) || navigator.webdriver) return;
    $('welcomeModal').hidden = false;
    $('welcomeImport').focus();
  }
  $('welcomeImport').addEventListener('click', () => { closeWelcome(); openImport(); });
  $('welcomeNew').addEventListener('click', () => { closeWelcome(); openNewProject(); });
  $('welcomeLook').addEventListener('click', closeWelcome);
  $('welcomeModal').addEventListener('click', (e) => { if (e.target.id === 'welcomeModal') closeWelcome(); });
  $('welcomeModal').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); closeWelcome(); } });
  // the languages IntuaCode knows, for pasted code and for choosing files
  $('impLang').innerHTML = '<option value="">Auto-detect</option>' + LANGS.LANGUAGES.filter(l => l.id !== 'text').map(l => `<option value="${l.id}">${escHtml(l.name)}</option>`).join('');
  $('impFiles').accept = [...new Set(LANGS.LANGUAGES.flatMap(l => l.exts))].map(e => '.' + e).concat('.pyw', 'text/plain').join(',');
  function closeImport() { $('impModal').hidden = true; $('impCard').classList.remove('dropping'); }
  $('btnImport2').addEventListener('click', openImport);
  $('impClose').addEventListener('click', closeImport);
  $('impModal').addEventListener('click', (e) => { if (e.target.id === 'impModal') closeImport(); });

  /* ------------------------------------------------------------------ */
  /* File menu and New project                                           */
  /* ------------------------------------------------------------------ */

  function setFileMenu(open) {
    $('fileList').hidden = !open;
    $('btnFile').setAttribute('aria-expanded', String(open));
    if (open) { const first = [...$('fileList').querySelectorAll('[role="menuitem"]')].find(b => !b.hidden); if (first) first.focus(); }
  }
  $('btnFile').addEventListener('click', () => setFileMenu($('fileList').hidden));
  $('fileList').addEventListener('click', (e) => { if (e.target.closest('[role="menuitem"]')) setFileMenu(false); });
  document.addEventListener('click', (e) => { if (!$('fileList').hidden && !e.target.closest('#fileMenu')) setFileMenu(false); });
  $('fileList').addEventListener('keydown', (e) => {
    const items = [...$('fileList').querySelectorAll('[role="menuitem"]')].filter(b => !b.hidden);
    const at = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); items[(at + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus(); }
    else if (e.key === 'Escape') { e.stopPropagation(); setFileMenu(false); $('btnFile').focus(); }
  });

  // the kinds of empty project, a website first (where most AI-built apps start)
  const NEW_KINDS = [
    { id: 'website', layout: 'website', title: 'Website', about: 'Structure, Styling and Mechanics (HTML, CSS, JavaScript) with a live preview' },
    { id: 'files', layout: 'files', title: 'Your own files', about: 'A README to start; add files in any language, notes and folders with Menu → New file' },
    { id: 'script', layout: 'script', title: 'Python', about: 'One file of steps: main.py' },
    { id: 'structured', layout: 'structured', title: 'Python in parts', about: 'Settings, Tools and a Main program' },
    { id: 'cpp', layout: 'cpp', title: 'C++ program', about: 'main.cpp, compiled on this computer (desktop app)' },
    { id: 'arduino', layout: 'arduino', title: 'Arduino sketch', about: 'For a board plugged in by USB (desktop app)' },
  ];
  // What a folder starts with: a website its title, a sketch its two parts. The rest start empty.
  const NEW_START = {
    structure: (name) => `page title is "${name.replace(/["\\{}]/g, '')}"`,
    sketch: () => 'when the board starts\n    note: runs once, when the board powers on\nover and over\n    note: runs again and again',
  };
  let newKind = 'website';
  function renderNewKinds() {
    $('newKinds').innerHTML = NEW_KINDS.map(k => `<button type="button" role="radio" class="new-kind" data-kind="${k.id}" aria-checked="${k.id === newKind}" tabindex="${k.id === newKind ? 0 : -1}"><b>${escHtml(k.title)}</b><span>${escHtml(k.about)}</span></button>`).join('');
  }
  function chooseNewKind(id) { newKind = id; renderNewKinds(); $('newKinds').querySelector(`[data-kind="${id}"]`).focus(); }
  function openNewProject() {
    setFileMenu(false);
    renderNewKinds();
    $('newSaveRow').hidden = !desk.on;
    $('newModal').hidden = false;
    $('newName').focus(); $('newName').select();
  }
  function closeNewProject() { $('newModal').hidden = true; }
  function createNewProject() {
    const k = NEW_KINDS.find(x => x.id === newKind);
    const name = $('newName').value.trim() || 'My project';
    const sections = k.layout === 'files'
      ? [{ id: 'readme', path: 'README.md', lang: 'markdown', text: `# ${name}\n\nWhat this project is for, and how its files fit together.\n` }]
      : LAYOUTS[k.layout].map(f => ({ id: f, file: f, text: NEW_START[f] ? NEW_START[f](name) : '' }));
    const kind = KIND_OF_LAYOUT[k.layout] || 'python';
    const next = { version: 2, lang: 'python', kind, name: folderNameOf(name, kind) || slug(name), sections, active: k.layout === 'website' ? 'structure' : sections[sections.length - 1].id };   // the name as typed: Save names its folder so
    const askFolder = desk.on && $('newSave').checked;
    closeNewProject();
    replaceProject(next, `New ${k.title} project "${name}".` + (desk.on && !askFolder ? ' Press Save to keep it as files.' : ''));
    ta.focus();
    if (askFolder) saveProject();   // asks where
  }
  $('btnNew').addEventListener('click', openNewProject);
  $('newClose').addEventListener('click', closeNewProject);
  $('newGo').addEventListener('click', createNewProject);
  $('newModal').addEventListener('click', (e) => { if (e.target.id === 'newModal') closeNewProject(); });
  $('newKinds').addEventListener('click', (e) => { const b = e.target.closest('.new-kind'); if (b) chooseNewKind(b.dataset.kind); });
  $('newKinds').addEventListener('keydown', (e) => {   // arrow keys move between the kinds, as in any radio group
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const i = NEW_KINDS.findIndex(k => k.id === newKind);
    chooseNewKind(NEW_KINDS[(i + step + NEW_KINDS.length) % NEW_KINDS.length].id);
  });
  $('newName').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); createNewProject(); } });

  /* ------------------------------------------------------------------ */
  /* Project builder: questions -> a kit of components -> a project     */
  /* with a map of ordered steps (Walk, Hallway, Horizon)                */
  /* ------------------------------------------------------------------ */

  const BUILDER = window.IntuiBuilder;
  const bld = { trail: [], kit: null, ticked: new Set(), edit: null, preview: new Set() };   // trail: the options chosen so far; edit: the templates editor
  const depthChip = (d) => `<span class="depth d-${d}">${BUILDER.DEPTHS[d].label}</span>`;
  // Your own questions, kits and steps, as plain text. They come after the built-in ones, so one with the same id replaces it.
  const MY_KITS_KEY = 'intuicode.kits.v1';
  let myKits = store.get(MY_KITS_KEY, []);   // [{ id, source }]
  let bldLib = null;
  const bldLibrary = () => bldLib || (bldLib = BUILDER.libraryWith(myKits.map(m => m.source)));
  const saveKits = () => { store.set(MY_KITS_KEY, myKits); bldLib = null; };

  function openBuilder() {
    setFileMenu(false);
    closeNewProject();
    bld.trail = []; bld.kit = null; bld.edit = null; bld.preview = new Set();
    $('builderModal').hidden = false;
    renderBuilder();
  }
  function closeBuilder() { $('builderModal').hidden = true; }
  /* Open the builder part-way: with a shelf's answers already given, or at a kit with its usual steps ticked. */
  function openBuilderAt(labels) {
    openBuilder();
    const lib = bldLibrary(), chain = BUILDER.followLabels(lib, labels), last = chain[chain.length - 1];
    bld.trail = chain.map(o => ({ label: o.label, next: o.next }));
    if (last && last.kit) { const kit = lib.kits[last.kit]; bld.kit = last.kit; bld.ticked = new Set(last.ticked || (kit ? kit.steps.filter(s => s.ticked).map(s => s.id) : [])); }
    renderBuilder();
  }
  function openBuilderAtKit(id) {
    openBuilder();
    const lib = bldLibrary(), kit = lib.kits[id];
    bld.trail = (BUILDER.pathToKit(lib, id) || []).map(o => ({ label: o.label, next: o.next }));
    bld.kit = id;
    bld.ticked = new Set(kit ? kit.steps.filter(s => s.ticked).map(s => s.id) : []);
    renderBuilder();
  }
  /* Straight to one entry in the templates editor, in its form (yours if you've changed it, or a copy of the built-in one). */
  function openKitEditorAt(kind, id) {
    openBuilder();
    const { built, mine } = kitEntries();
    const e = mine.find(x => x.kind === kind && x.id === id) || built.find(x => x.kind === kind && x.id === id);
    bld.edit = { sel: e ? { src: e.src, i: e.i } : null, text: null, editing: null, form: null };
    if (e && kind !== 'question') { bld.edit.editing = { src: e.src, i: e.i }; bld.edit.form = formFrom(kitSource(e)); }
    renderBuilder();
  }

  /* The three stages of planning, always in view: what you're making, its steps, its name. */
  function renderStages(stage) {
    const names = ['What you\'re making', 'Its steps', 'Name it and build'];
    $('bldStages').innerHTML = names.map((n, i) => `<li class="${i + 1 < stage ? 'done' : i + 1 === stage ? 'now' : ''}"${i + 1 === stage ? ' aria-current="step"' : ''}><span class="bld-stage-n">${i + 1 < stage ? '✓' : i + 1}</span>${n}</li>`).join('');
  }
  function renderBuilder() {
    $('bldStages').hidden = !!bld.edit;
    if (bld.edit) return renderKitEditor();
    const lib = bldLibrary();
    renderStages(bld.kit ? 2 : 1);
    $('bldPath').innerHTML = [`<button type="button" class="bld-crumb" data-back="0">Start</button>`]
      .concat(bld.trail.map((t, i) => `<span class="bld-sep" aria-hidden="true">›</span><button type="button" class="bld-crumb" data-back="${i + 1}"${i === bld.trail.length - 1 ? ' aria-current="step"' : ''}>${escHtml(t.label)}</button>`)).join('')
      + '<button type="button" class="bld-crumb bld-edit-lib" id="bldEditLib">Change the kits and steps</button>';
    if (bld.kit) return renderKit(lib.kits[bld.kit]);
    const qid = bld.trail.length ? bld.trail[bld.trail.length - 1].next : 'start', q = lib.questions[qid];
    if (!q) { $('bldBody').innerHTML = `<p class="sum-empty">There's no question called "${escHtml(qid)}" in the templates. Go back, or add it with "Change the kits and steps".</p>`; return; }
    const tag = (o) => (o.kit && lib.kits[o.kit] ? platTag(lib.kits[o.kit].platform) : '');
    $('bldBody').innerHTML = `<h3 class="bld-ask">${escHtml(q.ask)}</h3>
      <div class="new-kinds bld-options">${q.options.map((o, i) => `<button type="button" class="new-kind" data-opt="${i}"><b>${escHtml(o.label)}</b><span>${tag(o)}${escHtml(o.means.replace(/^(PC|Phone|Web|Board) · /, ''))}</span></button>`).join('')}</div>
      <p class="bld-alt">Or <button type="button" class="linklike" id="bldToLibrary">browse every kit and blueprint in Project Templates</button>.</p>`;
    const first = $('bldBody').querySelector('.new-kind');
    if (first) first.focus();
  }

  const FOLDER_LABEL = { settings: 'Settings', tools: 'Tools', main: 'Main program', structure: 'Structure', styling: 'Styling', mechanics: 'Mechanics', start: 'when the board starts', loop: 'over and over' };
  const LAYOUT_LABEL = { script: 'Python, one file', structured: 'Python: Settings, Tools and Main program', website: 'A website: Structure, Styling and Mechanics', arduino: 'An Arduino sketch' };
  const LAYOUT_FOLDERS = { script: ['main'], structured: ['settings', 'tools', 'main'], website: ['structure', 'styling', 'mechanics'], arduino: ['settings', 'start', 'loop'] };
  /* A step's sentences, as they'll be written, folder by folder. */
  function stepPreview(c) {
    const parts = Object.entries(c.sections || {}).filter(([, ls]) => ls.some(l => l.trim()));
    if (!parts.length) return '<p class="dim bld-preview-none">No sentences: this step is a direction to aim for, explained in its summary.</p>';
    return parts.map(([f, ls]) => `<div class="bld-preview-f"><span class="ex-lbl">${escHtml(FOLDER_LABEL[f] || f)}</span><pre>${ls.join('\n').replace(/\n+$/, '').split('\n').map(l => hlLine(l)).join('\n')}</pre></div>`).join('');
  }
  function renderKit(kit) {
    const lib = bldLibrary();
    if (!kit) { $('bldBody').innerHTML = '<p class="sum-empty">This part of the templates isn\'t written yet. Go back and choose another path.</p>'; return; }
    const chosen = kit.steps.filter(s => lib.components[s.id] && (s.always || bld.ticked.has(s.id)));
    let n = 0;
    const rows = kit.steps.map(s => {
      const c = lib.components[s.id];
      if (!c) return '';
      const on = s.always || bld.ticked.has(s.id), open = bld.preview.has(s.id);
      return `<div class="bld-step${on ? ' on' : ''}">
        <label><input type="checkbox" data-step="${escHtml(s.id)}"${on ? ' checked' : ''}${s.always ? ' disabled' : ''}>
          <span class="bld-n">${on ? ++n : ''}</span>
          <span class="bld-main"><span class="bld-name"><b>${escHtml(c.name)}</b> ${depthChip(c.depth)}${s.always ? ' <span class="dim">always part of it</span>' : ''}</span>
          <span class="bld-sum">${withCode(c.summary)}</span></span></label>
        <div class="bld-step-tools">
          <button type="button" class="linklike" data-preview="${escHtml(s.id)}" aria-expanded="${open}">${open ? 'Hide its sentences' : c.depth === 'horizon' ? 'What it involves' : 'Preview its sentences'}</button>
          ${c.usual || c.learn ? `<details class="bld-more"><summary>Usually made with, learn first</summary>${c.usual ? `<p><b>Usually made with:</b> ${withCode(c.usual)}</p>` : ''}${c.learn ? `<p><b>Learn first:</b> ${withCode(c.learn)}</p>` : ''}</details>` : ''}
        </div>
        ${open ? `<div class="bld-preview">${stepPreview(c)}</div>` : ''}
      </div>`;
    }).join('');
    const scroll = $('bldBody').querySelector('.bld-steps') ? $('bldBody').querySelector('.bld-steps').scrollTop : 0;
    const name = $('bldName') ? $('bldName').value : kit.title;
    const count = (d) => chosen.filter(s => lib.components[s.id].depth === d).length;
    const preset = (id, label, title) => `<button type="button" class="bld-preset" data-preset="${id}" title="${escHtml(title)}">${label}</button>`;
    $('bldBody').innerHTML = `<div class="bld-kit">
      <div class="bld-kit-main">
        <div class="bld-kit-h"><h3>${escHtml(kit.title)} ${platTag(kit.platform)}</h3><p>${escHtml(kit.about)}</p></div>
        <div class="bld-presets" role="group" aria-label="Start from"><span class="dim">Start from</span>
          ${preset('min', 'The smallest that works', 'Only the steps it can\'t do without')}${preset('usual', 'The usual', 'The steps most projects like this have')}${preset('all', 'Everything', 'Every step, horizons included')}</div>
        <div class="bld-steps">${rows}</div>
      </div>
      <aside class="bld-plan" aria-label="Your plan">
        <h4>Your plan</h4>
        <ol class="bld-plan-list">${chosen.map(s => { const c = lib.components[s.id]; return `<li><span>${escHtml(c.name)}</span>${depthChip(c.depth)}</li>`; }).join('')}</ol>
        <p class="bld-plan-sum">${chosen.length} step${chosen.length === 1 ? '' : 's'}${['walk', 'hallway', 'horizon'].filter(count).map(d => ` · ${count(d)} ${d}`).join('')}</p>
        <ul class="bld-plan-key">${['walk', 'hallway', 'horizon'].map(d => `<li>${depthChip(d)} ${escHtml({ walk: 'written for you, ready to run', hallway: 'the shape is there; you fill in the ‹blanks›', horizon: 'what it is and what to learn: for later' }[d])}</li>`).join('')}</ul>
        <label class="bld-name-l" for="bldName">Name</label>
        <input id="bldName" value="${escHtml(name)}" spellcheck="false" autocomplete="off">
        <button type="button" class="btn primary bld-go" id="bldGo">Build my project</button>
        <p class="imp-note">The project you have now is kept: type "restore" in the terminal to swap back.</p>
        <button type="button" class="linklike bld-change" id="bldChange">Change this kit…</button>
      </aside>
    </div>`;
    $('bldBody').querySelector('.bld-steps').scrollTop = scroll;
  }

  function builderGo() {
    const kit = bldLibrary().kits[bld.kit];
    const name = ($('bldName').value || '').trim() || kit.title;
    const { project: next } = BUILDER.build(bldLibrary(), kit.id, [...bld.ticked], slug(name), bld.trail.map(t => t.label));
    closeBuilder();
    replaceProject(next, `Built "${name}" from its plan: ${next.plan.steps.length} steps, in the order you'd build them. The project map on the left explains each one.`);
    const blanks = project.sections.reduce((k, s) => k + (s.text.match(/‹[^›]*›/g) || []).length, 0);
    if (blanks) tLine(`Hallway steps have ${blanks} ‹blank${blanks === 1 ? '' : 's'}› for you to fill in: Problems on the left lists them.`, 't-sys');
  }

  $('bldClose').addEventListener('click', closeBuilder);
  $('builderModal').addEventListener('click', (e) => { if (e.target.id === 'builderModal') closeBuilder(); });
  $('bldPath').addEventListener('click', (e) => {
    if (e.target.id === 'bldEditLib') { bld.edit = { sel: null, text: null, editing: null, form: null }; return renderBuilder(); }
    if (e.target.id === 'bldEditDone') { const k = bld.edit && bld.edit.fromKit; bld.edit = null; if (k && bldLibrary().kits[k]) { bld.kit = k; } else { bld.trail = []; bld.kit = null; } return renderBuilder(); }
    const b = e.target.closest('[data-back]');
    if (!b) return;
    bld.trail = bld.trail.slice(0, +b.dataset.back); bld.kit = null;
    renderBuilder();
  });

  /* ------------------------------------------------------------------ */
  /* Changing the kits and steps: forms for kits and steps (plain text   */
  /* underneath, and "Edit as text" for anything the forms don't cover). */
  /* A built-in entry is changed as a copy: yours has the same id, so it */
  /* replaces the built-in one; delete yours to put it back.             */
  /* ------------------------------------------------------------------ */
  const ENTRY_GROUP = { kit: 'Kits', component: 'Steps', question: 'Questions' };
  const NEW_ENTRY = {
    component: 'component: my-step\nname: My step\ndepth: walk\nsummary: Its role in the whole project, in plain words.\nusual: What people usually make it with.\nlearn: What to learn first.\ncheck: How to check it\'s done, in one line.\n== main\nshow "Hello from my step"',
    kit: 'kit: my-kit\ntitle: My kind of project\nlayout: website\nshelf: tools\nplatform: web\nabout: One line shown above its list of steps.\nsteps: ',
    question: 'question: my-question\nask: What should it do?\noption: Something | What that means | kit my-kit',
  };
  const kitSource = (sel) => (sel.src === 'built' ? BUILDER.BUILT_IN[sel.i] : myKits[sel.i].source);
  function kitEntries() {
    const mine = myKits.map((m, i) => ({ ...BUILDER.describeEntry(m.source), src: 'mine', i }));
    const yours = new Set(mine.map(m => m.kind + ':' + m.id));
    const built = BUILDER.BUILT_IN.map((s, i) => ({ ...BUILDER.describeEntry(s), src: 'built', i })).map(b => ({ ...b, replaced: yours.has(b.kind + ':' + b.id) }));
    return { built, mine };
  }
  /* What all the templates say about an entry (a kit listing a step that isn't written yet, say), with this text in its place. */
  function kitLinkProblems(text, editing) {
    const d = BUILDER.describeEntry(text);
    if (!d.id) return [];
    return BUILDER.libraryWith(sourcesWith(text, editing)).problems.filter(p => p.includes(`"${d.id}"`));
  }
  /* Your entries, with this text saved in place of the one being edited (or added). */
  function sourcesWith(text, editing) {
    const sources = myKits.map(m => m.source);
    if (editing && editing.src === 'mine') sources[editing.i] = text; else sources.push(text);
    return sources;
  }
  const kitProblemsHtml = (own, link) => own.map(p => `<div>${escHtml(p)}</div>`).join('') + link.map(p => `<div class="kit-link">${escHtml(p)} (Fine while you write it; the builder skips it until then.)</div>`).join('');

  /* An entry's text as a form, and back. Head lines the form doesn't show are kept as they are. */
  function formFrom(text) {
    const { head, sections, blanks } = BUILDER.parseEntry(text);
    if (head.kit != null) return { kind: 'kit', id: head.kit, head, steps: (head.steps || '').split(',').map(x => x.trim()).filter(Boolean).map(x => ({ id: x.replace(/[!*]+$/, ''), always: /!$/.test(x), ticked: /[!*]$/.test(x) })) };
    if (head.component != null) return { kind: 'component', id: head.component, head, sections: Object.fromEntries(Object.entries(sections).map(([f, ls]) => [f, ls.join('\n')])), blanks: blanks.map(b => [b.slot, b.kind, b.hint, b.example].join(' | ')).join('\n') };
    return null;
  }
  const oneLine = (v) => String(v || '').replace(/\s*\n\s*/g, ' ').trim();
  function formText(f) {
    const lines = [`${f.kind}: ${f.id}`];
    const order = f.kind === 'kit' ? ['title', 'layout', 'shelf', 'platform', 'asks', 'about'] : ['name', 'depth', 'summary', 'usual', 'learn', 'check'];
    for (const k of order) if (oneLine(f.head[k])) lines.push(`${k}: ${oneLine(f.head[k])}`);
    for (const [k, v] of Object.entries(f.head)) if (k !== f.kind && k !== 'steps' && !order.includes(k) && oneLine(v)) lines.push(`${k}: ${oneLine(v)}`);
    if (f.kind === 'component') for (const l of String(f.blanks || '').split('\n')) if (l.trim()) lines.push('blank: ' + l.trim().replace(/^blank:\s*/i, ''));
    if (f.kind === 'kit') lines.push('steps: ' + f.steps.map(s => s.id + (s.always ? '!' : s.ticked ? '*' : '')).join(', '));
    else if (f.head.depth !== 'horizon') for (const [folder, t] of Object.entries(f.sections || {})) if (String(t).trim()) lines.push(`== ${folder}`, String(t).replace(/\s+$/, ''));
    return lines.join('\n');
  }
  /* Does the kit build? Its project, made with these entries saved, compiled: problems other than blanks to fill. */
  function buildCheck(sources, kitId, onlySteps) {
    const lib = BUILDER.libraryWith(sources), kit = lib.kits[kitId];
    if (!kit) return null;
    const ids = (onlySteps || kit.steps.map(s => s.id)).filter(id => lib.components[id]);
    let p, res;
    try {
      p = BUILDER.build(lib, kitId, ids, 'check', []).project;
      res = p.kind === 'website' ? WEB.compileWebsite(p) : p.kind === 'arduino' ? CPP.compileCppProject(p) : LANG.compileProject(p);
    } catch (e) { return { problems: ['It couldn\'t be put together: ' + e.message], blanks: 0, steps: ids.length }; }
    const problems = [];
    let blanks = 0;
    for (const s of p.sections) (res.results[s.id] ? res.results[s.id].info : []).forEach((inf, i) => inf.errs.forEach(e => (/^Fill in the ‹/.test(e) ? blanks++ : problems.push(`${FOLDER_LABEL[s.file] || s.file} · line ${i + 1}: ${e}`))));
    return { problems, blanks, steps: ids.length, missing: kit.steps.filter(s => !lib.components[s.id]).map(s => s.id) };
  }
  const checkHtml = (c, what) => (!c ? '' : c.problems.length
    ? `<div class="kf-check bad"><b>${escHtml(what)} has ${c.problems.length} problem${c.problems.length === 1 ? '' : 's'}:</b><ul>${c.problems.slice(0, 6).map(p => `<li>${withCode(p)}</li>`).join('')}</ul></div>`
    : `<div class="kf-check ok">✓ ${escHtml(what)} builds with no problems${c.blanks ? `, leaving ${c.blanks} ‹blank${c.blanks === 1 ? '' : 's'}› to fill in` : ''}.${c.missing && c.missing.length ? ` (Not written yet, so left out: ${c.missing.map(escHtml).join(', ')}.)` : ''}</div>`);

  function renderKitEditor() {
    const ed = bld.edit, { built, mine } = kitEntries();
    const listScroll = $('bldBody').querySelector('.kit-ed .bp-list') ? $('bldBody').querySelector('.kit-ed .bp-list').scrollTop : 0;
    $('bldPath').innerHTML = `<button type="button" class="bld-crumb" id="bldEditDone">← Back to ${ed.fromKit ? 'planning' : 'the questions'}</button><span class="bld-sep" aria-hidden="true">·</span><span class="dim">Kits and their steps. Your changes are kept on this computer.</span>`;
    const isOn = (e) => ed.sel && ed.sel.src === e.src && ed.sel.i === e.i;
    const item = (e) => `<button type="button" class="bp-item${isOn(e) ? ' on' : ''}" data-ent="${e.src}:${e.i}"><b>${escHtml(e.title || 'Untitled')}</b><span>${escHtml(e.id || '?')}${e.src === 'mine' ? ' · yours' : e.replaced ? ' · replaced by yours' : ''}${e.problems.length ? ' · needs fixing' : ''}</span></button>`;
    const group = (kind) => { const list = [...mine.filter(e => e.kind === kind), ...built.filter(e => e.kind === kind)]; return list.length ? `<details class="kit-group"${kind !== 'question' ? ' open' : ''}><summary class="bp-group">${ENTRY_GROUP[kind]} <span class="dim">${list.length}</span></summary>${list.map(item).join('')}</details>` : ''; };
    const unread = mine.filter(e => !e.kind);
    $('bldBody').innerHTML = `<div class="bp-layout kit-ed">
      <nav class="bp-list" aria-label="Kits and steps">
        <div class="bp-mk kit-new"><button type="button" class="btn small" data-new="kit">New kit</button><button type="button" class="btn small" data-new="component">New step</button><button type="button" class="btn small" data-new="question">New question</button></div>
        ${group('kit')}${group('component')}${group('question')}${unread.length ? '<div class="bp-group">Not readable yet</div>' + unread.map(item).join('') : ''}
      </nav>
      <div class="bp-detail" id="kitDetail"></div></div>`;
    $('bldBody').querySelector('.kit-ed .bp-list').scrollTop = listScroll;
    renderKitDetail();
  }

  function renderKitDetail() {
    const ed = bld.edit, box = $('kitDetail');
    if (ed.form && !ed.asText) return ed.form.kind === 'kit' ? renderKitForm(box) : renderStepForm(box);
    if (ed.text != null) {
      const d = BUILDER.describeEntry(ed.text);
      box.innerHTML = `<div class="bp-edit">
        <label class="ex-lbl" for="kitSrc">${ed.editing && ed.editing.src === 'mine' ? 'Your entry, as text' : ed.editing ? 'Your copy, as text (same id, so it replaces the built-in one; change the id on the first line to add a new one instead)' : 'Your new entry, as text'}</label>
        <textarea id="kitSrc" spellcheck="false">${escHtml(ed.text)}</textarea>
        <div class="bp-errors" id="kitErrors">${kitProblemsHtml(d.problems, kitLinkProblems(ed.text, ed.editing))}</div>
        <details class="bp-help"><summary>How the text works</summary>
          <ul>
            <li><code>kit: id</code>, <code>title:</code>, <code>layout:</code> <code>script</code>, <code>structured</code>, <code>website</code> or <code>arduino</code>, <code>shelf:</code> its kind (${BUILDER.SHELVES.filter(s => s.ask).map(s => `<code>${s.id}</code>`).join(', ')}), <code>platform:</code> pc, phone, web or board, <code>about:</code>, and <code>steps:</code> in build order: <code>!</code> after a step means always included, <code>*</code> ticked at first.</li>
            <li><code>component: id</code> (a step), <code>name:</code>, <code>depth:</code> <code>walk</code>, <code>hallway</code> or <code>horizon</code>, <code>summary:</code> its role, <code>usual:</code> what it's usually made with, <code>learn:</code> what to learn first, <code>check:</code> how to check it's done (one line), then its sentences under a folder: <code>== settings</code>, <code>== tools</code>, <code>== main</code> (Python); <code>== structure</code>, <code>== styling</code>, <code>== mechanics</code> (website); <code>== settings</code>, <code>== start</code>, <code>== loop</code> (Arduino).</li>
            <li>A hallway step has one <code>blank: ‹the blank› | what kind | how to work it out | an answer that works</code> per ‹blank›, before its folders. The ‹blank› says what goes there in a few words, never the answer; the help shows the rest when the cursor is on it, and the answer only when asked for.</li>
            <li><code>question: id</code>, <code>ask:</code>, then <code>option: label | what it means | where it leads</code>. The builder makes its own questions from the kinds; a question of your own is for a kit that asks something first (<code>asks: id</code> on the kit).</li>
          </ul>
        </details>
        <div class="bp-actions"><button type="button" class="btn primary" id="kitSave"${d.problems.length ? ' disabled' : ''}>Save</button><button type="button" class="btn" id="kitCancel">Cancel</button>${ed.form ? '<button type="button" class="btn ghost" id="kfForm">Back to the form</button>' : ''}</div>
      </div>`;
      $('kitSrc').addEventListener('input', (e) => {
        ed.text = e.target.value;
        const p = BUILDER.describeEntry(ed.text);
        $('kitErrors').innerHTML = kitProblemsHtml(p.problems, kitLinkProblems(ed.text, ed.editing));
        $('kitSave').disabled = !!p.problems.length;
      });
      return;
    }
    if (!ed.sel) {
      box.innerHTML = `<h3 class="bp-title">Make the planner yours</h3>
        <p>Every kind of project the planner knows is a <b>kit</b>: a title, its kind, where it runs, and its <b>steps</b> in build order. Each step has a depth (Walk, Hallway or Horizon), a summary, and the sentences it writes.</p>
        <p>Pick a kit on the left to change it: reorder its steps, add steps from any other kit, mark them always included or ticked at first, or write new ones. A built-in kit is changed as a copy that replaces it; deleting yours brings the original back. A new kit appears in the planner under its kind as soon as it's saved.</p>`;
      return;
    }
    const src = kitSource(ed.sel), d = BUILDER.describeEntry(src), mine = ed.sel.src === 'mine';
    const replaced = !mine && myKits.some(m => { const x = BUILDER.describeEntry(m.source); return x.kind === d.kind && x.id === d.id; });
    const overrides = mine && BUILDER.BUILT_IN.some(s => { const x = BUILDER.describeEntry(s); return x.kind === d.kind && x.id === d.id; });
    box.innerHTML = `<div class="bp-kind">${escHtml({ question: 'Question', kit: 'Kit', component: 'Step' }[d.kind] || 'Entry')} · ${escHtml(d.id || '?')}${mine ? ' · yours' : ' · built in'}</div>
      <h3 class="bp-title">${escHtml(d.title || 'Untitled')}</h3>
      ${d.problems.length || mine ? `<div class="bp-errors">${kitProblemsHtml(d.problems, mine ? kitLinkProblems(src, ed.sel) : [])}</div>` : ''}
      <pre class="kit-src">${escHtml(src)}</pre>
      <div class="bp-actions">
        ${mine ? `<button type="button" class="btn primary" id="kitEdit">Change it</button><button type="button" class="btn ghost" id="kitDelete">${overrides ? 'Delete mine (the built-in one comes back)' : 'Delete'}</button>`
          : replaced ? '<span class="bp-note">Yours replaces this one: it\'s listed as "yours".</span>' : '<button type="button" class="btn primary" id="kitCopyEdit">Change it (as your copy)</button>'}
        ${d.kind === 'kit' ? '<button type="button" class="btn" id="kitPlan">Plan with it</button>' : ''}
        <button type="button" class="btn ghost" id="kitCopyText">Copy as text</button>
      </div>`;
  }

  /* The kit form */
  function renderKitForm(box) {
    const ed = bld.edit, f = ed.form, lib = BUILDER.libraryWith(myKits.map(m => m.source));
    const opt = (v, label, cur) => `<option value="${escHtml(v)}"${v === cur ? ' selected' : ''}>${escHtml(label)}</option>`;
    const comp = (id) => (ed.newSteps && ed.newSteps[id]) || lib.components[id];
    const check = buildCheck(sourcesWith(formText(f), ed.editing).concat(Object.values(ed.newSteps || {}).map(c => c.text)), f.id);
    box.innerHTML = `<div class="kf">
      <div class="bp-kind">Kit · ${escHtml(f.id)}${ed.editing && ed.editing.src === 'built' ? ' · your copy replaces the built-in one when saved' : ed.editing ? ' · yours' : ' · new'}</div>
      <div class="kf-grid">
        <label class="kf-wide">Title<input data-f="title" value="${escHtml(f.head.title || '')}" spellcheck="false"></label>
        <label>Kind<select data-f="shelf">${BUILDER.SHELVES.filter(s => s.ask).map(s => opt(s.id, s.title, f.head.shelf)).join('')}</select></label>
        <label>Runs on<select data-f="platform">${Object.entries(BUILDER.PLATFORMS).map(([p, l]) => opt(p, l, f.head.platform || ({ website: 'web', arduino: 'board' }[f.head.layout] || 'pc'))).join('')}</select></label>
        <label>Made of<select data-f="layout">${Object.entries(LAYOUT_LABEL).map(([l, t]) => opt(l, t, f.head.layout || 'structured')).join('')}</select></label>
        <label class="kf-wide">About (one line, shown above its steps)<textarea data-f="about" rows="2">${escHtml(f.head.about || '')}</textarea></label>
      </div>
      <h4 class="kf-h">Steps, in the order you'd build them</h4>
      <ol class="kf-steps">${f.steps.map((s, i) => { const c = comp(s.id); return `<li data-i="${i}">
          <span class="bld-n">${i + 1}</span>
          <span class="kf-step-name">${c ? `<b>${escHtml(c.name)}</b> ${depthChip(c.depth)}` : `<b>${escHtml(s.id)}</b> <span class="kit-link">not written yet</span>`}<span class="dim kf-id">${escHtml(s.id)}</span></span>
          <label class="kf-tog" title="Always part of a project made from this kit"><input type="checkbox" data-tog="always"${s.always ? ' checked' : ''}> Always</label>
          <label class="kf-tog" title="Ticked when the planner opens"><input type="checkbox" data-tog="ticked"${s.ticked || s.always ? ' checked' : ''}${s.always ? ' disabled' : ''}> Ticked at first</label>
          <span class="kf-step-btns"><button type="button" class="btn small" data-move="-1" aria-label="Move up"${i ? '' : ' disabled'}>↑</button><button type="button" class="btn small" data-move="1" aria-label="Move down"${i < f.steps.length - 1 ? '' : ' disabled'}>↓</button><button type="button" class="btn small" data-edit-step="${escHtml(s.id)}">Edit</button><button type="button" class="btn small ghost" data-remove aria-label="Remove ${escHtml(c ? c.name : s.id)}">Remove</button></span>
        </li>`; }).join('') || '<li class="dim kf-empty">No steps yet: add one below.</li>'}</ol>
      <div class="kf-add"><button type="button" class="btn small" id="kfAdd" aria-expanded="${!!ed.picking}">+ Add a step from the templates</button><button type="button" class="btn small" id="kfNewStep">+ Write a new step</button></div>
      ${ed.picking ? pickerHtml(lib, f) : ''}
      ${checkHtml(check, 'The kit')}
      <div class="bp-actions"><button type="button" class="btn primary" id="kfSave">Save${ed.editing && ed.editing.src === 'built' ? ' as yours' : ''}</button><button type="button" class="btn" id="kfCancel">Cancel</button><button type="button" class="btn ghost" id="kfText">Edit as text</button></div>
    </div>`;
    if (ed.picking) { const s = $('kfPickSearch'); s.focus(); s.setSelectionRange(s.value.length, s.value.length); }
  }
  /* Every step in the templates, by kit, to add to this one (those whose sentences fit how it's made first). */
  function pickerHtml(lib, f) {
    const q = (bld.edit.pickQuery || '').toLowerCase();
    const folders = new Set(LAYOUT_FOLDERS[f.head.layout || 'structured']);
    const fits = (c) => Object.keys(c.sections || {}).every(k => folders.has(k));
    const have = new Set(f.steps.map(s => s.id));
    const byKit = Object.values(lib.kits).map(k => ({ k, cs: k.steps.map(s => lib.components[s.id]).filter(c => c && !have.has(c.id) && fits(c) && (!q || (c.name + ' ' + c.summary + ' ' + k.title).toLowerCase().includes(q))) })).filter(x => x.cs.length);
    const seen = new Set();
    return `<div class="kf-picker"><input id="kfPickSearch" type="search" placeholder="Find a step: timer, save, score…" value="${escHtml(bld.edit.pickQuery || '')}" spellcheck="false" autocomplete="off">
      <div class="kf-pick-list">${byKit.map(({ k, cs }) => { const fresh = cs.filter(c => !seen.has(c.id) && seen.add(c.id)); return fresh.length ? `<div class="kf-pick-g">${escHtml(k.title)}</div>${fresh.map(c => `<button type="button" class="kf-pick" data-add="${escHtml(c.id)}"><b>${escHtml(c.name)}</b> ${depthChip(c.depth)}<span>${escHtml(firstSentence(c.summary))}</span></button>`).join('')}` : ''; }).join('') || '<p class="dim">No steps that fit how this kit is made match that.</p>'}</div>
      <p class="dim kf-pick-note">Only steps whose sentences fit ${escHtml(LAYOUT_LABEL[f.head.layout || 'structured'])} are listed.</p></div>`;
  }

  /* The step form: its name, depth, role, and its sentences, folder by folder. */
  function renderStepForm(box) {
    const ed = bld.edit, f = ed.form, lib = BUILDER.libraryWith(myKits.map(m => m.source));
    const ctx = ed.back && ed.back.kind === 'kit' ? ed.back : null;
    const layout = ctx ? ctx.head.layout || 'structured' : (Object.values(lib.kits).find(k => k.steps.some(s => s.id === f.id)) || {}).layout || 'structured';
    const folders = [...new Set(LAYOUT_FOLDERS[layout].concat(Object.keys(f.sections || {})))];
    const text = formText(f), d = BUILDER.describeEntry(text);
    let check = null;
    const kitId = ctx ? ctx.id : (Object.values(lib.kits).find(k => k.steps.some(s => s.id === f.id)) || {}).id;
    if (kitId && f.head.depth !== 'horizon') {
      const k = lib.kits[kitId] || { steps: [] };
      const always = (ctx ? ctx.steps : k.steps).filter(s => s.always).map(s => s.id);
      check = buildCheck(sourcesWith(text, ed.editing).concat(ctx ? [formText(ctx)] : []), kitId, [...new Set(always.concat(f.id))]);
    }
    box.innerHTML = `<div class="kf">
      <div class="bp-kind">Step · ${escHtml(f.id)}${ed.editing && ed.editing.src === 'built' ? ' · your copy replaces the built-in one when saved' : ed.editing ? ' · yours' : ' · new'}${ctx ? ` · in ${escHtml(ctx.head.title || ctx.id)}` : ''}</div>
      <div class="kf-grid">
        <label class="kf-wide">Name<input data-f="name" value="${escHtml(f.head.name || '')}" spellcheck="false"></label>
      </div>
      <div class="kf-depth" role="radiogroup" aria-label="Depth">${Object.keys(BUILDER.DEPTHS).map(dp => `<button type="button" role="radio" aria-checked="${f.head.depth === dp}" class="kf-depth-b${f.head.depth === dp ? ' on' : ''}" data-depth="${dp}">${depthChip(dp)}<span>${escHtml(BUILDER.DEPTHS[dp].means)}</span></button>`).join('')}</div>
      <div class="kf-grid">
        <label class="kf-wide">Its role in the whole project<textarea data-f="summary" rows="3">${escHtml(f.head.summary || '')}</textarea></label>
        <label class="kf-wide">Usually made with<input data-f="usual" value="${escHtml(f.head.usual || '')}"></label>
        <label class="kf-wide">Learn first<input data-f="learn" value="${escHtml(f.head.learn || '')}"></label>
        <label class="kf-wide">How to check it's done<input data-f="check" value="${escHtml(f.head.check || '')}" placeholder="${escHtml(BUILDER.DEPTHS[f.head.depth] ? BUILDER.DEPTHS[f.head.depth].check : '')}" maxlength="300"></label>
      </div>
      ${f.head.depth === 'horizon' ? '<p class="dim">A horizon step has no sentences: its summary, what it\'s usually made with and what to learn first are the step.</p>' : `<h4 class="kf-h">Its sentences${f.head.depth === 'hallway' ? ', with ‹blanks› for the parts to fill in' : ''}</h4>
      ${folders.map(fo => `<label class="kf-sec"><span class="ex-lbl">${escHtml(FOLDER_LABEL[fo] || fo)}</span><textarea data-sec="${fo}" rows="${Math.min(14, Math.max(3, String((f.sections || {})[fo] || '').split('\n').length + 1))}" spellcheck="false">${escHtml((f.sections || {})[fo] || '')}</textarea></label>`).join('')}
      ${f.head.depth === 'hallway' ? `<label class="kf-sec"><span class="ex-lbl">What goes in each ‹blank›: one line each</span><textarea data-blanks rows="${Math.min(10, Math.max(3, String(f.blanks || '').split('\n').length + 1))}" spellcheck="false" placeholder="‹ticks to wait› | a calculation | How to work it out, in words. | an answer that works">${escHtml(f.blanks || '')}</textarea><span class="dim">‹the blank, as in the sentences› | what kind of thing (a number, a calculation, a test (true or false), text in quotes, a name…) | how to work it out | an answer that works. The help shows these when the cursor is on the ‹blank›, the answer only when asked for.</span></label>` : ''}`}
      <div class="bp-errors" id="kfErrors">${kitProblemsHtml(d.problems, [])}</div>
      <div id="kfStepCheck">${check ? checkHtml(check, `${ctx ? ctx.head.title || ctx.id : lib.kits[kitId] ? lib.kits[kitId].title : 'Its kit'}, with this step,`) : ''}</div>
      <div class="bp-actions"><button type="button" class="btn primary" id="kfSave"${d.problems.length ? ' disabled' : ''}>Save${ctx ? ' and go back to the kit' : ed.editing && ed.editing.src === 'built' ? ' as yours' : ''}</button><button type="button" class="btn" id="kfCancel">${ctx ? 'Back to the kit' : 'Cancel'}</button><button type="button" class="btn ghost" id="kfText">Edit as text</button></div>
    </div>`;
  }

  /* Save the form (or the text) as yours: replace your copy, or add it (a copy of a built-in entry keeps its id, so it replaces it). */
  function saveEntry(text, editing) {
    if (editing && editing.src === 'mine') { myKits[editing.i].source = text; saveKits(); return { src: 'mine', i: editing.i }; }
    const d = BUILDER.describeEntry(text);
    const at = myKits.findIndex(m => { const x = BUILDER.describeEntry(m.source); return x.kind === d.kind && x.id === d.id; });
    if (at >= 0) { myKits[at].source = text; saveKits(); return { src: 'mine', i: at }; }
    myKits.push({ id: Date.now().toString(36), source: text });
    saveKits();
    return { src: 'mine', i: myKits.length - 1 };
  }
  const uniqueId = (base, taken) => { let id = base, n = 2; while (taken(id)) id = `${base}-${n++}`; return id; };

  $('bldBody').addEventListener('click', (e) => {
    if (!bld.edit) return;
    const ed = bld.edit, lib = () => BUILDER.libraryWith(myKits.map(m => m.source));
    const ent = e.target.closest('[data-ent]');
    if (ent) { const [src, i] = ent.dataset.ent.split(':'); ed.sel = { src, i: +i }; ed.text = null; ed.editing = null; ed.form = null; ed.back = null; ed.asText = false; return renderKitEditor(); }
    const nw = e.target.closest('[data-new]');
    if (nw) {
      ed.sel = null; ed.editing = null; ed.back = null; ed.asText = false;
      const taken = (id) => !!(lib().kits[id] || lib().components[id] || lib().questions[id]);
      const text = NEW_ENTRY[nw.dataset.new].replace(/^(\w+): my-(\w+)/, (m, k, w) => `${k}: ${uniqueId('my-' + w, taken)}`);
      ed.form = formFrom(text); ed.text = ed.form ? null : text;
      renderKitEditor();
      return;
    }
    const f = ed.form;
    // the kit form
    const row = e.target.closest('.kf-steps li[data-i]');
    if (f && f.kind === 'kit' && row) {
      const i = +row.dataset.i;
      const mv = e.target.closest('[data-move]');
      if (mv) { const j = i + +mv.dataset.move; if (j >= 0 && j < f.steps.length) { [f.steps[i], f.steps[j]] = [f.steps[j], f.steps[i]]; renderKitDetail(); } return; }
      if (e.target.closest('[data-remove]')) { f.steps.splice(i, 1); return renderKitDetail(); }
      const es = e.target.closest('[data-edit-step]');
      if (es) {
        const id = es.dataset.editStep, fresh = ed.newSteps && ed.newSteps[id];
        const { built, mine } = kitEntries();
        const entry = mine.find(x => x.kind === 'component' && x.id === id) || built.find(x => x.kind === 'component' && x.id === id);
        ed.back = { ...f, steps: f.steps.map(s => ({ ...s })), _editing: ed.editing, _sel: ed.sel };
        ed.editing = fresh ? null : entry ? { src: entry.src, i: entry.i } : null;
        ed.form = formFrom(fresh ? fresh.text : entry ? kitSource(entry) : NEW_ENTRY.component.replace('my-step', id));
        return renderKitDetail();
      }
    }
    const id = e.target.id;
    if (f && f.kind === 'kit' && id === 'kfAdd') { ed.picking = !ed.picking; ed.pickQuery = ''; return renderKitDetail(); }
    const add = e.target.closest('[data-add]');
    if (f && f.kind === 'kit' && add) { f.steps.push({ id: add.dataset.add, always: false, ticked: true }); ed.picking = false; return renderKitDetail(); }
    if (f && f.kind === 'kit' && id === 'kfNewStep') {
      const taken = (x) => !!(lib().components[x] || (ed.newSteps && ed.newSteps[x]));
      const sid = uniqueId(`${f.id}-step`, taken), folder = LAYOUT_FOLDERS[f.head.layout || 'structured'];
      ed.back = { ...f, steps: f.steps.map(s => ({ ...s })), _editing: ed.editing, _sel: ed.sel };
      ed.editing = null;
      ed.form = { kind: 'component', id: sid, isNew: true, head: { component: sid, name: 'A new step', depth: 'walk', summary: '', usual: '', learn: '' }, sections: { [folder[folder.length - 1]]: '' } };
      return renderKitDetail();
    }
    const dp = e.target.closest('[data-depth]');
    if (f && f.kind === 'component' && dp) { f.head.depth = dp.dataset.depth; return renderKitDetail(); }
    if (id === 'kfText') { ed.asText = true; ed.text = formText(f); return renderKitDetail(); }
    if (id === 'kfForm') { const back = formFrom(ed.text); if (back) { ed.form = back; ed.asText = false; ed.text = null; } return renderKitDetail(); }
    if (id === 'kfCancel') {
      if (f && f.kind === 'component' && ed.back) { const k = ed.back; ed.form = { ...k }; ed.editing = k._editing; ed.sel = k._sel; ed.back = null; return renderKitDetail(); }
      ed.form = null; ed.text = null; ed.editing = null; ed.asText = false;
      return renderKitEditor();
    }
    if (id === 'kfSave') {
      if (f.kind === 'component') {
        const text = formText(f);
        if (BUILDER.describeEntry(text).problems.length) return;
        if (ed.back) {   // back to the kit: a new step is kept with the kit until the kit is saved
          const k = ed.back;
          if (f.isNew) { ed.newSteps = { ...(ed.newSteps || {}), [f.id]: { text, name: f.head.name, depth: f.head.depth } }; if (!k.steps.some(s => s.id === f.id)) k.steps.push({ id: f.id, always: false, ticked: true }); }
          else saveEntry(text, ed.editing);
          ed.form = { ...k }; ed.editing = k._editing; ed.sel = k._sel; ed.back = null;
          return renderKitEditor();
        }
        ed.sel = saveEntry(text, ed.editing); ed.form = null; ed.editing = null;
        return renderKitEditor();
      }
      // the kit, and any new steps written for it
      for (const st of Object.values(ed.newSteps || {})) saveEntry(st.text, null);
      ed.newSteps = null;
      ed.sel = saveEntry(formText(f), ed.editing); ed.form = null; ed.editing = null; ed.picking = false;
      return renderKitEditor();
    }
    // the read-only view and the text editor
    if (id === 'kitCopyEdit' || id === 'kitEdit') {
      ed.editing = { ...ed.sel };
      const form = formFrom(kitSource(ed.sel));
      if (form) { ed.form = form; ed.asText = false; } else ed.text = kitSource(ed.sel);
      return renderKitDetail();
    }
    if (id === 'kitPlan') { const d = BUILDER.describeEntry(kitSource(ed.sel)); return openBuilderAtKit(d.id); }
    if (id === 'kitCancel') { ed.text = null; ed.asText = false; if (!ed.form) ed.editing = null; return ed.form ? renderKitDetail() : renderKitEditor(); }
    if (id === 'kitCopyText') copyText(kitSource(ed.sel), e.target, 'Copy as text');
    if (id === 'kitDelete') {
      if (e.target.dataset.confirm !== 'yes') { e.target.dataset.confirm = 'yes'; e.target.textContent = 'Click again to delete'; return; }
      myKits.splice(ed.sel.i, 1); saveKits(); ed.sel = null; renderKitEditor();
    }
    if (id === 'kitSave') {
      if (BUILDER.describeEntry(ed.text).problems.length) return;
      ed.sel = saveEntry(ed.text, ed.editing); ed.text = null; ed.editing = null; ed.form = null; ed.asText = false;
      renderKitEditor();
    }
  });
  // typing in the forms: fields update the form; the check runs again after a pause
  let kfTimer = null;
  $('bldBody').addEventListener('input', (e) => {
    const ed = bld.edit;
    if (!ed || !ed.form) return;
    if (e.target.id === 'kfPickSearch') { ed.pickQuery = e.target.value; return renderKitDetail(); }
    const fld = e.target.dataset.f, sec = e.target.dataset.sec, blanks = e.target.dataset.blanks != null;
    if (!fld && !sec && !blanks) return;
    if (blanks) ed.form.blanks = e.target.value;
    if (fld) ed.form.head[fld] = e.target.value;
    if (sec) ed.form.sections = { ...(ed.form.sections || {}), [sec]: e.target.value };
    clearTimeout(kfTimer);
    kfTimer = setTimeout(() => {   // re-check without redrawing the field being typed in
      if (ed.form.kind !== 'component') return;
      const p = BUILDER.describeEntry(formText(ed.form));
      if ($('kfErrors')) $('kfErrors').innerHTML = kitProblemsHtml(p.problems, []);
      if ($('kfSave')) $('kfSave').disabled = !!p.problems.length;
    }, 300);
  });
  $('bldBody').addEventListener('change', (e) => {
    const ed = bld.edit;
    if (ed && ed.form && ed.form.kind === 'kit') {
      if (e.target.dataset.f) { ed.form.head[e.target.dataset.f] = e.target.value; return renderKitDetail(); }
      const tog = e.target.dataset.tog, row = e.target.closest('li[data-i]');
      if (tog && row) { const s = ed.form.steps[+row.dataset.i]; s[tog] = e.target.checked; if (tog === 'always' && s.always) s.ticked = true; return renderKitDetail(); }
    }
    if (ed && ed.form && ed.form.kind === 'component' && (e.target.dataset.sec || e.target.dataset.f || e.target.dataset.blanks != null)) return renderKitDetail();   // the build check, once a field is left
  });

  // planning
  $('bldBody').addEventListener('click', (e) => {
    if (bld.edit) return;
    const opt = e.target.closest('[data-opt]');
    if (opt) {
      const lib = bldLibrary();
      const q = lib.questions[bld.trail.length ? bld.trail[bld.trail.length - 1].next : 'start'];
      const o = q.options[+opt.dataset.opt];
      bld.trail.push({ label: o.label, next: o.next });
      if (o.kit) {
        bld.kit = o.kit;
        const kit = lib.kits[o.kit];
        bld.ticked = new Set(o.ticked || (kit ? kit.steps.filter(s => s.ticked).map(s => s.id) : []));
      }
      return renderBuilder();
    }
    const pv = e.target.closest('[data-preview]');
    if (pv) { const id = pv.dataset.preview; if (bld.preview.has(id)) bld.preview.delete(id); else bld.preview.add(id); return renderKit(bldLibrary().kits[bld.kit]); }
    const pr = e.target.closest('[data-preset]');
    if (pr) {
      const kit = bldLibrary().kits[bld.kit];
      bld.ticked = new Set(pr.dataset.preset === 'all' ? kit.steps.map(s => s.id) : pr.dataset.preset === 'usual' ? kit.steps.filter(s => s.ticked).map(s => s.id) : []);
      return renderKit(kit);
    }
    if (e.target.id === 'bldGo') builderGo();
    if (e.target.id === 'bldChange') { const k = bld.kit; openKitEditorAt('kit', k); bld.edit.fromKit = k; renderBuilder(); }
    if (e.target.id === 'bldToLibrary') { closeBuilder(); openBlueprints(); }
  });
  $('bldBody').addEventListener('change', (e) => {
    if (bld.edit) return;
    const box = e.target.closest('[data-step]');
    if (!box) return;
    if (box.checked) bld.ticked.add(box.dataset.step); else bld.ticked.delete(box.dataset.step);
    renderKit(bldLibrary().kits[bld.kit]);
  });
  $('bldBody').addEventListener('focusin', (e) => { if (e.target.id === 'bldName' && !bld.edit) renderStages(3); });
  $('btnBuilder').addEventListener('click', openBuilder);
  $('newFromTemplate').addEventListener('click', () => { closeNewProject(); openBlueprints(); });

  /* The project map: the plan's steps, in order, each with a tick and how to check it's done. Each opens a
   * window about its role in the whole. Ticks are saved with the project. */
  const OPENSPEC = window.IntuiOpenSpec;
  const stepCheck = (s) => s.check || BUILDER.DEPTHS[s.depth].check;
  let planToNext = true;   // the next time the map is drawn, scroll it to the first step not done (a project was opened)
  function renderPlan() {
    const plan = project.plan, steps = plan ? plan.steps : [];
    // no map yet: only its title line, with + Step (Plan a project, in the Menu, makes a project with one)
    $('planWrap').classList.toggle('plan-none', !steps.length);
    if (!steps.length) {
      $('planPath').textContent = '';
      $('planOther').hidden = true;
      $('planDone').hidden = true;
      $('plan').innerHTML = '';
      planToNext = false;
      return;
    }
    const p = OPENSPEC.progress(steps);
    $('planPath').textContent = plan.path.join(' › ');
    $('planDone').hidden = false;
    $('planCount').textContent = `${p.done} of ${p.total} done`;
    $('planBar').style.width = Math.round(100 * p.done / p.total) + '%';
    $('plan').innerHTML = steps.map(s => `<li class="plan-item${s.done ? ' plan-ticked' : ''}${s.n === p.next ? ' plan-next' : ''}" data-step-n="${s.n}">
      <input type="checkbox" class="plan-tick" data-tick="${s.n}"${s.done ? ' checked' : ''} aria-label="Step ${s.n} done: ${escHtml(s.name)}" title="${s.done ? 'Done. Untick if it isn\'t any more.' : 'Tick when it\'s done: ' + escHtml(stepCheck(s))}">
      <button type="button" class="plan-step" data-plan="${s.n}" title="${escHtml(s.name)}: what it's for, how to check it's done"><span class="plan-n">${s.n}</span><span class="plan-name">${escHtml(s.name)}</span>${depthChip(s.depth)}${stepPill(s)}</button>
      ${s.done ? '' : `<span class="plan-check" title="How to check it's done: ${escHtml(stepCheck(s))}">${escHtml(stepCheck(s))}</span>`}</li>`).join('');
    const out = intent.outside.length;
    $('planOther').hidden = !out;
    $('planOther').textContent = out ? `${out} part${out > 1 ? 's' : ''} of the code ${out > 1 ? 'aren\'t' : 'isn\'t'} in any step` : '';
    if (planToNext) {
      planToNext = false;
      const li = p.next != null && $('plan').querySelector(`[data-step-n="${p.next}"]`);
      $('plan').scrollTop = li ? Math.max(0, li.offsetTop - 4) : 0;   // (.plan is the offset parent: position: relative)
    }
  }
  function tickStep(n, done) {
    const s = project.plan && project.plan.steps.find(x => x.n === n);
    if (!s || s.done === done) return;
    s.done = done;
    const focused = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.tick;
    renderPlan(); save(); autosave();
    if (focused) { const box = $('plan').querySelector(`[data-tick="${n}"]`); if (box) box.focus(); }
    if (!$('stepModal').hidden) openStep(n);
    const p = OPENSPEC.progress(project.plan.steps);
    tLine(done ? `Step ${n}, "${s.name}", is done: ${p.done} of ${p.total}.${p.next != null ? ` Next: step ${p.next}.` : ' Every step is done.'}` : `Step ${n}, "${s.name}", is to do again.`, 't-sys');
    const bad = done ? failingChecks(n) : [];
    if (bad.length) tLine(`Ticked, but ${bad.length > 1 ? `${bad.length} of its checks don't` : 'one of its checks doesn\'t'} hold: ${bad.map(c => `"${c.text}" (${plainWhy(c.why)})`).join('; ')}`, 't-err');
  }
  $('plan').addEventListener('change', (e) => { const t = e.target.closest('[data-tick]'); if (t) tickStep(+t.dataset.tick, t.checked); });
  const stepText = (sec) => (sec.id === project.active ? ta.value : sec.text);
  /* The step the cursor is in: the last "── Step n ·" note at or above it, in this folder. */
  function planBanner(li) {
    const plan = project.plan;
    if (!plan) return '';
    const text = ta.value;
    let here = null;
    for (const s of plan.steps) { const at = BUILDER.stepLine(text, s); if (at >= 0 && at <= li && (!here || at > here.at)) here = { s, at }; }
    if (!here) return '';
    const s = here.s;
    return `<div class="ex-step"><span class="ex-lbl">Step ${s.n} of ${plan.steps.length}</span> <b>${escHtml(s.name)}</b> ${depthChip(s.depth)} <button type="button" class="linklike" data-plan="${s.n}">What it's for</button></div>`;
  }
  function openStep(n) {
    const plan = project.plan, step = plan && plan.steps.find(s => s.n === n);
    if (!step) return;
    const places = project.sections.map(sec => ({ sec, line: BUILDER.stepLine(stepText(sec), step) })).filter(p => p.line >= 0);
    $('stepTitle').textContent = `Step ${step.n} of ${plan.steps.length} · ${step.name}`;
    $('stepTitle').dataset.n = step.n;
    $('stepBody').innerHTML = `<p class="step-depth">${depthChip(step.depth)} ${withCode(BUILDER.DEPTHS[step.depth].means)}</p>
      <h4>Its role in the project</h4><p>${withCode(step.summary)}</p>
      ${step.usual ? `<h4>Usually made with</h4><p>${withCode(step.usual)}</p>` : ''}
      ${step.learn ? `<h4>Learn first</h4><p>${withCode(step.learn)}</p>` : ''}
      <h4>How to check it's done</h4>
      <div class="plan-check-edit"><label class="plan-done-tog"><input type="checkbox" data-step-done="${step.n}"${step.done ? ' checked' : ''}> Done</label><input data-step-check="${step.n}" value="${escHtml(step.check || '')}" placeholder="${escHtml(BUILDER.DEPTHS[step.depth].check)}" maxlength="300" spellcheck="true" aria-label="How to check it's done"></div>
      ${PROMISES ? stepChecksHtml(step) : ''}
      ${places.length ? `<div class="step-go">${places.map(p => `<button type="button" class="btn small primary" data-go-sec="${escHtml(p.sec.id)}" data-go-line="${p.line}">Go to its sentences in ${escHtml(metaOf(p.sec).title)}</button>`).join('')}</div>` : ''}
      <div class="bp-actions step-nav">
        <button type="button" class="btn small" data-step-to="${step.n - 1}"${step.n > 1 ? '' : ' disabled'}>← Step ${step.n - 1 || ''}</button>
        <button type="button" class="btn small" data-step-to="${step.n + 1}"${step.n < plan.steps.length ? '' : ' disabled'}>Step ${step.n < plan.steps.length ? step.n + 1 : ''} →</button>
      </div>`;
    $('stepModal').hidden = false;
  }
  function closeStep() { $('stepModal').hidden = true; renderPlan(); }

  /* A step of your own on the map. Its "── Step n ·" note goes at the cursor (in a file of sentences), so
   * the map can take you there, as it does for a kit's steps. */
  function openStepAdd() {
    activeSec().text = ta.value;
    const sec = activeSec();
    $('stepAddWhere').textContent = isSentences(sec) ? `Its note goes in ${fileName(sec)}, above line ${caretLine() + 1}.` : `${fileName(sec)} is ${langName(sec.lang)}, which can't hold a step's note, so this step won't link to a place.`;
    $('stepAddName').value = ''; $('stepAddSum').value = ''; $('stepAddCheck').value = ''; $('stepAddProblem').textContent = '';
    $('stepAddModal').hidden = false;
    $('stepAddName').focus();
  }
  function closeStepAdd() { $('stepAddModal').hidden = true; }
  function addStep() {
    const name = $('stepAddName').value.trim().replace(/\s+/g, ' ').slice(0, 120);
    if (!name) { $('stepAddProblem').textContent = 'Give the step a name.'; return; }
    const depth = $('stepAddDepth').value;
    const plan = project.plan || (project.plan = { title: project.name, path: [], steps: [] });
    const n = plan.steps.reduce((m, s) => Math.max(m, s.n), 0) + 1;
    plan.steps.push({ id: 'mine-' + n + '-' + Math.random().toString(36).slice(2, 6), n, name, depth, summary: $('stepAddSum').value.trim().slice(0, 3000), usual: '', learn: '',
      check: $('stepAddCheck').value.replace(/\s+/g, ' ').trim().slice(0, 300), done: false });
    closeStepAdd();
    if (isSentences(activeSec())) {
      const b = lineBounds(ta.selectionStart), indent = b.text.match(/^\s*/)[0];
      insertText(`${indent}note: ── Step ${n} · ${name} (${BUILDER.DEPTHS[depth].label}) ──\n`, b.start, b.start);
    }
    renderPlan(); save(); autosave();
    tLine(`Added step ${n}, "${name}", to the project map.`, 't-sys');
  }
  $('btnAddStep').addEventListener('click', openStepAdd);
  $('stepAddClose').addEventListener('click', closeStepAdd);
  $('stepAddGo').addEventListener('click', addStep);
  $('stepAddModal').addEventListener('click', (e) => { if (e.target.id === 'stepAddModal') closeStepAdd(); });
  for (const id of ['stepAddName', 'stepAddSum', 'stepAddCheck']) $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); addStep(); } });
  $('plan').addEventListener('click', (e) => { const b = e.target.closest('[data-plan]'); if (b) openStep(+b.dataset.plan); });
  $('stepClose').addEventListener('click', closeStep);
  $('stepModal').addEventListener('click', (e) => {
    if (e.target.id === 'stepModal') return closeStep();
    const to = e.target.closest('[data-step-to]');
    if (to) return openStep(+to.dataset.stepTo);
    const add = e.target.closest('[data-step-promise-go]');
    if (add) return addStepPromise(+add.dataset.stepPromiseGo);
    const go = e.target.closest('[data-go-sec]');
    if (go) {
      closeStep();
      if (mode !== 'unity' || go.dataset.goPlain) return openSection(go.dataset.goSec, +go.dataset.goLine);
      // Unity shows the file's code with its sentences in place: the step's note is found in that text
      const n = +$('stepTitle').dataset.n, step = project.plan && project.plan.steps.find(s => s.n === n);
      openSection(go.dataset.goSec);
      const at = step ? BUILDER.stepLine($('uTa').value, step) : -1;
      if (at >= 0) uGoTo(at);
    }
  });
  // a step's check line, as it's typed (kept even if the window is closed with Esc), and drawn on the map once left
  const checkInput = (e) => {
    const c = e.target.closest('[data-step-check]');
    const s = c && project.plan && project.plan.steps.find(x => x.n === +c.dataset.stepCheck);
    if (s) { s.check = c.value.replace(/\s+/g, ' ').trim().slice(0, 300); save(); autosave(); }
    return s;
  };
  // a check of the step's own, written as a promise under its heading in INTENT.md
  function addStepPromise(n) {
    const step = project.plan && project.plan.steps.find(s => s.n === n), box = $('stepBody').querySelector(`[data-step-promise="${n}"]`);
    if (!step || !box || !box.value.trim()) return;
    const said = PROMISES.parse('## Step 1\n- ' + box.value).items[0];
    if (said && said.error) { box.setCustomValidity(plainWhy(said.error)); box.reportValidity(); return; }
    box.setCustomValidity('');
    if (addPromise(box.value, step)) { tLine(`INTENT.md: step ${n}, "${step.name}", is checked for "${box.value.trim()}" now.`, 't-sys'); openStep(n); }
  }
  $('stepModal').addEventListener('keydown', (e) => { const b = e.target.closest('[data-step-promise]'); if (b && e.key === 'Enter') { e.preventDefault(); addStepPromise(+b.dataset.stepPromise); } });
  $('planOther').addEventListener('click', openOutside);
  $('stepModal').addEventListener('input', checkInput);
  $('stepModal').addEventListener('change', (e) => {
    const d = e.target.closest('[data-step-done]');
    if (d) return tickStep(+d.dataset.stepDone, d.checked);
    if (checkInput(e)) renderPlan();
  });

  /* ---------- INTENT.md: what you meant, checked against the code (lang/promises.js) ----------
   * After every compile each promise in INTENT.md is checked again against the code as it is now (the files as
   * they're written to disk, not the sentences): kept, not kept, or can't be told. That feeds Problems, the project
   * map (each step's checks, and the parts no step covers) and Hand to my AI. Nothing is changed for you: a
   * promise not kept is shown, with where, and what to do is yours.
   *
   * "‹part› is mine" keeps that part's code (project.mine) as you last left it. Changed here, by you, it's still
   * yours as it is now. Changed outside IntuaCode (found when its folder is opened: an AI, another editor, Git),
   * it shows as not kept until you keep the change or put yours back. */
  const INTENT_START = '# Intent\n\nWhat this project must keep doing. Each line that starts with "- " is a promise: IntuaCode checks it against the code every time the project changes.\n\n';
  const intentSec = () => (PROMISES ? project.sections.find(s => PROMISES.isIntentPath(s.path)) : null) || null;
  const isIntent = (sec) => !!(PROMISES && sec && PROMISES.isIntentPath(sec.path));
  const errLines = (s) => { const r = secResult(s.id); return r && isSentences(s) ? r.info.map((inf, i) => (inf.errs.length ? i : -1)).filter(i => i >= 0) : []; };
  const intentFacts = () => ({ files: project.sections.map(s => ({ path: s.path, lang: s.lang, write: isSentences(s) ? 'sentences' : PRJ.writeOf(s), text: s.text, code: codeOf(s), errs: errLines(s) })) });
  const mineKey = (ref) => (ref.path || '').toLowerCase() + '#' + (ref.name || '');
  const sameCode = (a, b) => String(a).replace(/\s+$/, '') === String(b).replace(/\s+$/, '');
  const plainWhy = (s) => String(s || '').replace(/`/g, '');
  const markOf = (ok) => (ok === true ? '✓' : ok === false ? '✗' : '?');

  function checkIntent() {
    if (!PROMISES) return;
    const sec = intentSec(), steps = project.plan && project.plan.steps.length ? project.plan.steps : null;
    if (!sec && !steps) { intent = { results: [], steps: new Map(), outside: [], sec: null }; return; }
    const facts = intentFacts();
    const results = sec ? PROMISES.check(sec.text, facts) : [];
    reconcileMine(results);
    intent = { results, steps: steps ? PROMISES.stepChecks(steps, results, facts) : new Map(), outside: steps ? PROMISES.outsideSteps(facts, steps) : [], sec };
    sayIntentChanges(results);
  }

  function reconcileMine(results) {
    const list = project.mine || [], live = new Set();
    let changed = false;
    for (const r of results) {
      if (r.kind !== 'mine' || !r.ref) continue;
      const key = mineKey(r.ref);
      live.add(key);
      const e = list.find(x => x.key === key);
      if (!r.mine) continue;   // the part isn't there now: the promise isn't kept, and its last code waits for it
      if (!e) { list.push({ key, path: r.mine.path, name: r.mine.name, code: r.mine.code }); changed = true; continue; }
      if (e.changed) {
        if (sameCode(r.mine.code, e.code)) { delete e.changed; changed = true; }   // put back as it was, by hand
        else {
          r.ok = false;
          r.changed = { was: e.code, now: r.mine.code, at: e.changed.at };
          r.why = `It was changed outside IntuaCode${e.changed.at ? ` (found ${e.changed.at})` : ''}: ${r.mine.name ? `lines ${r.mine.from + 1}–${r.mine.to + 1} of ${r.mine.path} aren't` : `${r.mine.path} isn't`} what you left. Keep the change, or put yours back.`;
        }
      } else if (!sameCode(r.mine.code, e.code)) { e.code = r.mine.code; e.path = r.mine.path; changed = true; }   // changed here, by you: still yours
    }
    // a promise taken out here lets its part go; one changed outside is kept, in case its line comes back
    const kept = list.filter(e => live.has(e.key) || e.changed);
    if (kept.length !== list.length) changed = true;
    if (kept.length || project.mine) project.mine = kept;
    if (changed) save();
  }

  /* A promise that was kept and now isn't, said in the terminal (once a minute at most, so typing doesn't chatter). */
  const intentSaid = new Map();
  function sayIntentChanges(results) {
    const now = new Map();
    for (const r of results) if (!r.error) now.set(r.text, r.ok);
    if (intentSeen) {
      for (const r of results) {
        if (r.ok !== false || intentSeen.get(r.text) !== true || Date.now() - (intentSaid.get(r.text) || 0) < 60000) continue;
        intentSaid.set(r.text, Date.now());
        tLine(`INTENT.md, line ${r.li + 1}: "${r.text}" isn't kept any more. ${plainWhy(r.why)}`, 't-err');
      }
    }
    intentSeen = now;
  }
  function sayIntentOnOpen() {
    const told = intent.results.filter(r => !r.error), bad = told.filter(r => r.ok === false);
    if (bad.length) tLine(`INTENT.md: ${bad.length} of ${told.length} promise${told.length > 1 ? 's' : ''} ${bad.length > 1 ? 'aren\'t' : 'isn\'t'} kept: ${bad.slice(0, 3).map(r => `"${r.text}"`).join(', ')}${bad.length > 3 ? '…' : ''}. Problems says where.`, 't-err');
    else if (told.length) tLine(`INTENT.md: all ${told.length} promise${told.length > 1 ? 's are' : ' is'} kept. ✓`, 't-sys');
  }

  /* Opening a saved project's folder found these files changed outside IntuaCode ([[sec, the code on disk]]). Before
     they're read in: the parts INTENT.md says are yours are compared with the code you left, and INTENT.md itself
     with what it said, so a promise taken out by someone else is said, not just gone. */
  function noteOutsideChanges(changed) {
    if (!PROMISES) return;
    intentSeen = null;   // what's found is said once, by sayIntentOnOpen, not again as each promise stops being kept
    for (const [s, onDisk] of changed) {
      if (PROMISES.isIntentPath(s.path)) {
        const now = new Set(PROMISES.parse(onDisk).items.map(i => i.text));
        const gone = PROMISES.parse(s.text).items.map(i => i.text).filter(t => !now.has(t));
        if (gone.length) tLine(`INTENT.md was changed outside IntuaCode, and no longer says: ${gone.join('; ')}. If you didn't take ${gone.length > 1 ? 'them' : 'it'} out, put ${gone.length > 1 ? 'them' : 'it'} back.`, 't-err');
        continue;
      }
      for (const e of project.mine || []) {
        if (e.changed || e.path.toLowerCase() !== s.path.toLowerCase()) continue;
        const at = PROMISES.locate({ files: [{ path: s.path, lang: s.lang, write: 'code', text: onDisk, code: onDisk, errs: [] }] }, s.path, e.name);
        if (!at.error && sameCode(at.code, e.code)) continue;
        e.changed = { at: today() };
        tLine(`${e.name ? `${e.name} in ` : ''}${s.path}, which INTENT.md says is yours, was changed outside IntuaCode. Problems shows it: keep the change, or put yours back.`, 't-err');
      }
    }
    save();
  }

  /* Lines of a file's code and lines of its sentences, both ways (for a file of code they're the same lines). */
  function textLineOf(sec, line) {
    if (!isSentences(sec)) return line;
    const r = secResult(sec.id);
    if (!r) return line;
    let near = 0;
    for (let i = 0; i < r.info.length; i++) {
      const py = (r.info[i] && r.info[i].py) || [];
      if (py.includes(line)) return i;
      if (py.length && Math.min(...py) <= line) near = i;
    }
    return near;
  }
  function codeLineOf(sec, li) {
    if (!isSentences(sec)) return li;
    const r = secResult(sec.id);
    for (let i = li; r && i >= 0; i--) { const py = (r.info[i] && r.info[i].py) || []; if (py.length) return i === li ? Math.min(...py) : Math.max(...py); }
    return li;
  }
  function goToPlace(w) {
    const sec = w && project.sections.find(s => s.path.toLowerCase() === String(w.path).toLowerCase());
    if (sec) openSection(sec.id, w.space === 'code' ? textLineOf(sec, w.line) : w.line);
  }
  const placeBtn = (w, label = 'Show where') => (w ? `<button type="button" class="btn small" data-intent-go="${escHtml(JSON.stringify(w))}" title="${escHtml(w.path)}, line ${w.line + 1}">${escHtml(label)}</button>` : '');

  /* A file's text, changed by IntuaCode for you (a promise added, your part put back). */
  function setSecText(sec, text) {
    sec.text = text;
    if (sec.id === project.active) ta.value = text;
    refreshAll(); save(); autosave();
    if (sec.id === project.active && mode === 'unity') unityShow();
  }

  /* A promise added to INTENT.md (made if there isn't one): under "## Step n" when it's a step's, otherwise above
     the steps. -> INTENT.md's file, or null. In the change log, it's IntuaCode's (added from a button, when you asked). */
  function addPromise(promise, step) {
    const said = String(promise || '').replace(/\s+/g, ' ').trim().replace(/^[-*+]\s+/, '');
    return logAs('intuacode', `Added a promise to INTENT.md${step ? ` (step ${step.n})` : ''}: ${said}`, () => addPromiseNow(promise, step));
  }
  function addPromiseNow(promise, step) {
    promise = String(promise || '').replace(/\s+/g, ' ').trim().replace(/^[-*+]\s+/, '');
    if (!promise || !PROMISES) return null;
    let sec = intentSec();
    if (!sec) {
      const copy = JSON.parse(JSON.stringify(project));
      copy.sections.push({ id: newId(), path: 'INTENT.md', lang: 'markdown', text: INTENT_START });
      const err = changeProject(copy, null, 'Added INTENT.md: what the project must keep doing, checked against the code.');
      if (err) { tLine(err, 't-err'); return null; }
      sec = intentSec();
    }
    const lines = sec.text.replace(/\n+$/, '').split('\n'), item = '- ' + promise;
    if (PROMISES.parse(sec.text).items.some(i => i.text.toLowerCase() === promise.replace(/[.;]$/, '').toLowerCase() && (i.step || null) === (step ? step.n : null))) return sec;   // it says that already
    const isHead = (l) => /^\s{0,3}#{1,6}\s/.test(l);
    const put = (at) => { if (at > 0 && lines[at - 1].trim() && !/^\s*[-*+]\s/.test(lines[at - 1])) lines.splice(at++, 0, ''); lines.splice(at, 0, item); };
    if (step) {
      const head = lines.findIndex(l => new RegExp(`^\\s{0,3}#{1,6}\\s+step\\s+${step.n}\\b`, 'i').test(l));
      if (head < 0) lines.push('', `## Step ${step.n} · ${String(step.name).replace(/\s+/g, ' ')}`, item);
      else { let at = head + 1; while (at < lines.length && !isHead(lines[at])) at++; while (at > head + 1 && !lines[at - 1].trim()) at--; put(at); }
    } else {
      const first = lines.findIndex(l => /^\s{0,3}#{1,6}\s+step\s+\d+/i.test(l));
      if (first < 0) put(lines.length);
      else { let at = first; while (at > 0 && !lines[at - 1].trim()) at--; put(at); lines.splice(at + 1, 0, ''); }
    }
    setSecText(sec, lines.join('\n').replace(/\n{3,}/g, '\n\n') + '\n');
    return sec;
  }

  /* The part around line `li` of a file (its sentences' line, or its code's), named as INTENT.md would say it: the
     smallest part with a name only it has in the file, or the whole file. */
  function mineAt(sec, li) {
    const code = codeOf(sec), cl = codeLineOf(sec, li);
    const defs = PROMISES.definitions(sec.lang, code, sec.path).filter(d => d.kind !== 'el' && d.kind !== 'table');
    const around = defs.filter(d => d.from <= cl && cl <= d.to).sort((a, b) => (a.to - a.from) - (b.to - b.from));
    const d = around.find(x => defs.filter(y => y.name === x.name).length === 1);
    const name = d ? (/\s/.test(d.name) ? '`' + d.name + '`' : d.name) : '';
    return { name, promise: name ? `${name} in ${sec.path} is mine` : `${sec.path} is mine` };
  }
  const isMine = (promise) => intent.results.some(r => r.kind === 'mine' && r.text.toLowerCase() === promise.toLowerCase());
  function mineButton(sec, li) {
    if (!PROMISES || !sec || isIntent(sec)) return '';
    const m = mineAt(sec, li);
    return isMine(m.promise)
      ? `<span class="mine-chip" title="INTENT.md: ${escHtml(m.promise)}">Yours</span>`
      : `<button type="button" class="btn tiny" data-mine-line="${li}" title="Adds &quot;${escHtml(m.promise)}&quot; to INTENT.md: a change made to it outside IntuaCode (an AI, another editor, Git) shows until you keep it or put yours back">${m.name ? 'This part is mine' : 'This file is mine'}</button>`;
  }
  function markMine(sec, li) {
    const m = mineAt(sec, li);
    if (addPromise(m.promise)) tLine(`INTENT.md: "${m.promise}". A change made to it outside IntuaCode (by an AI, another editor or Git) will show in Problems until you keep it or put yours back.`, 't-sys');
  }

  const mineResult = (key) => intent.results.find(r => r.ref && mineKey(r.ref) === key && r.changed);
  function keepMineChange(key) {
    const e = (project.mine || []).find(x => x.key === key), r = mineResult(key);
    if (!e || !r || !r.mine) return;
    e.code = r.mine.code; delete e.changed;
    save(); autosave(); refreshAll();
    tLine(`Kept the change to ${r.ref.name || r.mine.path}: it's yours as it is now.`, 't-sys');
  }
  async function putMineBack(key) {
    const e = (project.mine || []).find(x => x.key === key), r = mineResult(key);
    const sec = r && r.mine && project.sections.find(s => s.path === r.mine.path);
    if (!e || !sec) return;
    const lines = codeOf(sec).split('\n');
    lines.splice(r.mine.from, r.mine.to - r.mine.from + 1, ...e.code.replace(/\n$/, '').split('\n'));
    const code = lines.join('\n'), raw = UNITY && UNITY.RAW[sec.lang];
    const what = `${r.ref.name ? r.ref.name + ' in ' : ''}${sec.path}`;
    const back = (text) => logAs('intuacode', `Put your ${what} back, as you left it (INTENT.md says it's yours).`, () => setSecText(sec, text));
    if (!isSentences(sec)) back(code);
    else if (raw && sec.text.split('\n').every(l => !l.trim() || l.trimStart().startsWith(raw))) back(UNITY.toFile(sec.lang, code.replace(/\n+$/, '').split('\n'), []) + '\n');
    else {
      // sentences are written around it: putting code back in place would rewrite them, so it's yours to paste
      try { await navigator.clipboard.writeText(e.code); } catch (_) { /* no clipboard: the terminal has it */ }
      tLine(`${sec.path} is written in sentences, so IntuaCode can't put your code back in place without rewriting them. Your ${what} is copied: paste it over lines ${r.mine.from + 1}–${r.mine.to + 1} of its code (Unity), then it's kept again.`, 't-sys');
      return;
    }
    tLine(`Put your ${what} back, as you left it.`, 't-sys');
  }

  /* Problems: promises not kept (and ones that can't be told), first, with where and what you can do. */
  function intentItems() {
    return intent.sec ? intent.results.filter(r => r.ok !== true).map(r => ({ s: intent.sec, i: r.li, kind: r.ok === false ? 'err' : 'warn', intent: r, msg: '' })) : [];
  }
  function intentProblemHtml(p) {
    const r = p.intent;
    const head = r.error ? 'IntuaCode doesn\'t know this promise' : r.ok === false ? 'Promise not kept' : 'Can\'t be checked';
    const key = r.changed ? escHtml(mineKey(r.ref)) : '';
    const acts = (r.changed ? `<button type="button" class="btn small" data-mine-keep="${key}" title="It's yours as it is now">Keep the change</button><button type="button" class="btn small" data-mine-back="${key}" title="Your code, as you left it, back in place">Put mine back</button>` : '')
      + (r.where && r.where[0] ? placeBtn(r.where[0]) : '');
    return `<li class="${p.kind} prob-intent"><button type="button" data-sec="${escHtml(p.s.id)}" data-line="${p.i}"><span class="dot"></span><span><span class="where">INTENT.md · line ${p.i + 1}</span><b>${head}:</b> ${escHtml(r.text)}. ${withCode(r.why)}</span></button>${acts ? `<div class="prob-fix">${acts}</div>` : ''}</li>`;
  }

  /* On the project map: a step's checks, held of told (✓ when all hold; ! when it's ticked but they don't). */
  function stepPill(s) {
    const c = intent.steps.get(s.n);
    if (!c || !c.total) return '';
    const claim = s.done && c.state !== 'all';
    const list = c.checks.map(x => `${markOf(x.ok)} ${x.text}`).join('\n');
    return `<span class="plan-checks st-${c.state}${claim ? ' claim-bad' : ''}" title="${escHtml((claim ? 'Ticked, but not every check holds:\n' : 'What IntuaCode checks:\n') + list)}">${claim ? '! ' : c.state === 'all' ? '✓ ' : ''}${c.held}/${c.total}</span>`;
  }
  function stepChecksHtml(step) {
    const c = intent.steps.get(step.n);
    const list = c && c.checks.length
      ? `<ul class="step-checks">${c.checks.map(x => `<li class="sc-${x.ok === true ? 'ok' : x.ok === false ? 'bad' : 'unk'}"><span class="sc-mark" aria-hidden="true">${markOf(x.ok)}</span><span><b>${escHtml(x.text)}</b>${x.auto ? ' <span class="dim">(every step)</span>' : ''}<span class="sc-why">${withCode(x.why)}</span>${x.where && x.where[0] && x.ok === false ? placeBtn(x.where[0]) : ''}</span></li>`).join('')}</ul>`
      : '<p class="dim">Nothing to check yet: add a promise for this step below, and IntuaCode checks it against the code every time it changes.</p>';
    const claim = c && step.done && c.total && c.state !== 'all' ? `<p class="step-claim">Ticked, but ${c.total - c.held} of ${c.total} check${c.total > 1 ? 's don\'t' : ' doesn\'t'} hold.</p>` : '';
    return `<h4>What IntuaCode checks</h4>${claim}${list}
      <div class="step-add-check"><input data-step-promise="${step.n}" placeholder="Add a check, like: there is a button called save" maxlength="300" spellcheck="true" aria-label="A check for this step, in INTENT.md"><button type="button" class="btn small" data-step-promise-go="${step.n}">Add to INTENT.md</button></div>`;
  }
  function failingChecks(n) {
    const c = intent.steps.get(n);
    return c ? c.checks.filter(x => x.ok === false) : [];
  }

  /* The parts no step covers (code the plan doesn't account for), listed in the step window. */
  function openOutside() {
    const list = intent.outside;
    $('stepTitle').textContent = `Not in any step · ${list.length} part${list.length === 1 ? '' : 's'}`;
    $('stepTitle').dataset.n = '';
    const bySec = (p) => project.sections.find(s => s.path === p.path);
    $('stepBody').innerHTML = `<p>These parts of the code are outside every step on the map: nothing in the plan says what they're for. Code an AI added on its own often shows up here. Read them, then add a step for them (<b>+ Step</b>), or take them out.</p>
      <ul class="outside-list">${list.slice(0, 80).map(p => { const s = bySec(p); return s ? `<li><span class="pdot t-${p.type}" aria-hidden="true"></span><b>${escHtml(p.title)}</b> <span class="dim">${escHtml(p.path)}, line ${p.from + 1}</span> <button type="button" class="btn tiny" data-go-sec="${escHtml(s.id)}" data-go-line="${p.from}" data-go-plain="1">Open</button></li>` : ''; }).join('')}</ul>`;
    $('stepModal').hidden = false;
  }

  /* INTENT.md in Split Mode's right pane, and in the help under the pane: each promise, as it stands now. */
  function intentSideHtml() {
    const rs = intent.results;
    if (!rs.length) return `<div class="md-page"><p>No promises yet. Write one per line, starting with <code>- </code>, like:</p><ul>${PROMISES.TEMPLATES.slice(0, 7).map(t => `<li><code>${escHtml(t.example)}</code></li>`).join('')}</ul></div>`;
    const told = rs.filter(r => r.ok !== null), kept = told.filter(r => r.ok).length;
    return `<div class="md-page intent-side"><p class="intent-sum"><b>${kept} of ${told.length}</b> kept${rs.length > told.length ? `, ${rs.length - told.length} can't be checked` : ''}. Checked against the code just now.</p>
      <ul class="step-checks">${rs.map(r => `<li class="sc-${r.ok === true ? 'ok' : r.ok === false ? 'bad' : 'unk'}"><span class="sc-mark" aria-hidden="true">${markOf(r.ok)}</span><span><b>${escHtml(r.text)}</b>${r.step ? ` <span class="dim">(step ${r.step})</span>` : ''}<span class="sc-why">${withCode(r.why)}</span>${r.where && r.where[0] ? placeBtn(r.where[0]) : ''}</span></li>`).join('')}</ul></div>`;
  }
  function intentLineHtml(li) {
    const r = intent.results.find(x => x.li === li);
    if (!r) {
      return `<p class="ex-guide">INTENT.md: what the project must keep doing. Each line that starts with <code>- </code> is a promise, checked against the code every time it changes; other lines are notes. A <code>## Step n</code> heading gives the promises under it to that step of the map.</p>
        <div class="ex-hint">${PROMISES.TEMPLATES.map(t => `<span title="${escHtml(t.about)}"><code>${escHtml(t.pattern)}</code></span>`).join('')}</div>`;
    }
    const state = r.error ? 'IntuaCode doesn\'t know this promise' : r.ok === true ? 'Kept' : r.ok === false ? 'Not kept' : 'Can\'t be checked';
    const changed = r.changed ? `<div class="ex-map"><div class="ex-cell"><span class="ex-lbl">You left</span><div class="ex-py">${escHtml(r.changed.was)}</div></div><div class="ex-arrow" aria-hidden="true">→</div><div class="ex-cell"><span class="ex-lbl">It is now</span><div class="ex-py">${escHtml(r.changed.now)}</div></div></div>
        <div class="prob-fix"><button type="button" class="btn small" data-mine-keep="${escHtml(mineKey(r.ref))}">Keep the change</button><button type="button" class="btn small" data-mine-back="${escHtml(mineKey(r.ref))}">Put mine back</button></div>` : '';
    return `<div class="ex-map"><div class="ex-cell"><span class="ex-lbl">Promise · line ${li + 1}${r.step ? ` · step ${r.step}` : ''}</span><div class="ex-say">${escHtml(r.text)}</div></div><div class="ex-arrow" aria-hidden="true">→</div>
        <div class="ex-cell"><span class="ex-lbl">${markOf(r.ok)} ${state}</span><div>${withCode(r.why)}</div></div></div>
      ${changed}${!r.changed && r.where && r.where[0] ? `<p class="ex-guide">${placeBtn(r.where[0])}</p>` : ''}
      <p class="ex-foot"><span>Checked against the code every time the project changes. Nothing here changes the code.</span></p>`;
  }

  /* The Intent block in the side: how many promises are kept, and a way in. Shown once INTENT.md exists. */
  function renderIntent() {
    const has = !!intent.sec;
    $('intentWrap').hidden = !has;
    if (!has) return;
    const told = intent.results.filter(r => r.ok !== null), kept = told.filter(r => r.ok).length, unk = intent.results.length - told.length;
    $('intentCount').textContent = told.length ? `${kept}/${told.length}` : '';
    $('intentCount').className = 'count' + (kept < told.length ? ' bad' : '');
    $('intentSum').innerHTML = !intent.results.length ? 'No promises yet.'
      : `${kept === told.length && told.length ? '✓ ' : ''}${kept} of ${told.length} kept${unk ? `, ${unk} can't be checked` : ''}${(project.mine || []).length ? ` · ${(project.mine || []).length} part${project.mine.length > 1 ? 's' : ''} yours` : ''}`;
  }
  function openIntent() {
    const sec = intentSec() || addPromise('nothing has problems');
    if (sec) openSection(sec.id);
  }
  $('btnIntent').addEventListener('click', () => { setFileMenu(false); openIntent(); });
  $('intentOpen').addEventListener('click', openIntent);
  // Show where / Keep the change / Put mine back / This part is mine, wherever they're shown
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-intent-go], [data-mine-keep], [data-mine-back], [data-mine-line]');
    if (!t) return;
    e.preventDefault(); e.stopPropagation();
    if (t.dataset.intentGo) { try { closeStep(); closeLog(); goToPlace(JSON.parse(t.dataset.intentGo)); } catch (_) { /* not a place */ } }
    else if (t.dataset.mineKeep) keepMineChange(t.dataset.mineKeep);
    else if (t.dataset.mineBack) putMineBack(t.dataset.mineBack);
    else if (t.dataset.mineLine) { activeSec().text = mode === 'write' ? ta.value : activeSec().text; markMine(activeSec(), +t.dataset.mineLine); }
  }, true);

  /* ---------- The change log (lang/changelog.js): what changed in the code, and where it came from ----------
   * After every compile the code (as it's written to disk) is compared with the code as of the last entry. A
   * difference is a change; where it came from is the way it came in:
   *   you        typing, in either mode: a burst is one entry, ended by a pause, another file or a Save
   *   intuacode  IntuaCode changing code when you asked (logAs): a fix used, a promise added, your part put back, a
   *              Library part, a place for a new element
   *   outside    a saved project's folder opened with code that isn't what IntuaCode last wrote (logOutside)
   * What changed is worked out from the code, never said by whoever changed it. The log is kept in the project
   * (project.log, in .intuicode/project.json), so it goes where the project goes. */
  const LOG_QUIET = 45000;   // a pause this long ends a burst of typing
  const codeMap = () => new Map(project.sections.map(s => [s.path, codeOf(s)]));
  const langMap = () => new Map(project.sections.map(s => [s.path, s.lang]));
  const promiseMap = () => new Map(intent.results.filter(r => !r.error).map(r => [r.text, r.ok]));
  const sameMaps = (a, b) => a.size === b.size && [...a].every(([k, v]) => b.get(k) === v);
  const syncText = () => { if (mode === 'write') activeSec().text = ta.value; };

  function logAfterCompile() {
    if (!CHANGES || !compiled) return;
    if (!changes.base) { changes.base = codeMap(); changes.promises = promiseMap(); return; }   // a project just opened: its code as it is
    if (changes.hold) return;
    if (changes.next) { const n = changes.next; changes.next = null; logNow(n.origin, n.what, false); return; }
    if (!sameMaps(changes.base, codeMap())) { clearTimeout(changes.timer); changes.timer = setTimeout(() => logNow('you'), LOG_QUIET); }
  }

  /* An entry for what changed since the last one, said to be from `origin`. fresh: compile first (not from inside a
     compile). -> the entry, or null when no code changed. */
  function logNow(origin, what = '', fresh = true, extra = null) {
    if (!CHANGES || !changes.base) return null;
    clearTimeout(changes.timer);
    if (fresh) { const h = changes.hold; changes.hold = true; try { syncText(); compile(); } finally { changes.hold = h; } }
    if (!compiled) return null;
    const now = codeMap(), was = changes.promises;
    const e = CHANGES.entry({ before: changes.base, after: now, langs: langMap(), definitions: PROMISES && PROMISES.definitions });
    changes.base = now;
    changes.promises = promiseMap();
    if (!e) return null;
    Object.assign(e, { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: new Date().toISOString(), origin, what: what || '' }, extra || {});
    const broke = [], mended = [];
    if (was) for (const [t, ok] of changes.promises) { const b = was.get(t); if (b === true && ok === false) broke.push(t); else if (b === false && ok === true) mended.push(t); }
    if (broke.length || mended.length) e.promises = { broke, mended };
    for (const f of e.files) if ((project.mine || []).some(m => m.path.toLowerCase() === f.path.toLowerCase() && (!m.name || f.parts.includes(m.name)))) f.mine = true;
    project.log = CHANGES.capped([...(project.log || []), e]);
    save();
    // the folder's project.json takes it too (only project.json: the code was written when it changed)
    if (origin !== 'outside' && desk.on && desk.folder) { clearTimeout(desk.saveTimer); desk.saveTimer = setTimeout(() => saveProject('quiet'), 1500); }
    if (!$('logModal').hidden) renderLog();
    return e;
  }

  /* Run fn, a change IntuaCode makes when you asked, as one entry of its own: typing before it is logged as yours first. */
  function logAs(origin, what, fn) {
    if (!CHANGES || changes.hold || !changes.base) return fn();   // inside another (its entry has this too), or nothing to log against yet
    logNow('you');
    changes.hold = true;
    try {
      const out = fn();
      syncText(); compile();
      logNow(origin, what, false);
      return out;
    } finally { changes.hold = false; }
  }

  /* A saved project's folder opened (or watched) with files that aren't what IntuaCode last wrote ([[sec, the code on
     disk, or null where it was deleted]]; a file that isn't in the project is { path }): one entry, from the code
     IntuaCode wrote to the code on disk, before either is read in. -> the entry, or null. */
  function logOutside(changed, evidence, what = 'Found when the project\'s folder was opened: the code on disk wasn\'t what IntuaCode last wrote.') {
    if (!CHANGES || !changes.base || !changed.length) return null;
    const after = new Map(changes.base);
    for (const [s, onDisk] of changed) { if (onDisk == null) after.delete(s.path); else after.set(s.path, onDisk); }   // null: deleted there
    const e = CHANGES.entry({ before: changes.base, after, langs: langMap(), definitions: PROMISES && PROMISES.definitions });
    if (!e) return null;
    Object.assign(e, { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: new Date().toISOString(), origin: 'outside', what });
    if (evidence && evidence.length) e.evidence = evidence;
    for (const f of e.files) if ((project.mine || []).some(m => m.path.toLowerCase() === f.path.toLowerCase() && (!m.name || f.parts.includes(m.name)))) f.mine = true;
    project.log = CHANGES.capped([...(project.log || []), e]);
    changes.hold = true;   // reading the new code in isn't a change of yours
    return e;
  }
  /* After the outside code is read in: the log goes on from the code as it is now, and the entry gets the promises
     that stopped (or started) being kept with it. */
  function logOutsideDone(e) {
    changes.hold = false;
    clearTimeout(changes.timer);
    const was = changes.promises;
    changes.base = codeMap();
    changes.promises = promiseMap();
    if (!e) return;
    const broke = [], mended = [];
    if (was) for (const [t, ok] of changes.promises) { const b = was.get(t); if (b === true && ok === false) broke.push(t); else if (b === false && ok === true) mended.push(t); }
    if (broke.length || mended.length) e.promises = { broke, mended };
    save();
    // the folder's project.json takes the entry now, and nothing else is written: the code there is as it was found
    if (desk.on && desk.folder) writeKept(desk.folder, '.intuicode/project.json', JSON.stringify({ ...project, folder: undefined }, null, 2)).catch(() => { /* it goes with the next save */ });
    const fs = e.files.length, mine = e.files.filter(f => f.mine).length;
    tLine(`Change log: ${CHANGES.summary(e).replace(/^Outside IntuaCode, someone/, 'Outside IntuaCode, something')}${mine ? ` ${mine > 1 ? `${mine} of the files hold` : 'It holds'} parts INTENT.md says are yours.` : ''}${broke.length ? ` ${broke.length} promise${broke.length > 1 ? 's' : ''} stopped being kept.` : ''} Menu → What changed shows ${fs > 1 ? 'each file\'s' : 'its'} lines.`, broke.length || mine ? 't-err' : 't-sys');
  }

  /* What changed: the log, newest first, each entry's origin, files, parts, promises and lines. */
  let logFilter = 'all';
  const logGo = (path, line) => escHtml(JSON.stringify({ path, line, space: 'code' }));
  function logFileHtml(f) {
    const live = f.status !== 'removed' && project.sections.some(s => s.path.toLowerCase() === f.path.toLowerCase());
    const first = f.blocks[0];
    return `<li><code>${escHtml(f.path)}</code>${f.status !== 'changed' ? ` <span class="lg-status">${f.status}</span>` : ''}${f.parts.length ? ` · ${f.parts.map(p => `<b>${escHtml(p)}</b>`).join(', ')}` : ''}`
      + ` <span class="lg-n"><span class="lg-add">+${f.added}</span> <span class="lg-del">−${f.removed}</span></span>${f.mine ? '<span class="mine-chip" title="INTENT.md says this is yours">Yours</span>' : ''}`
      + `${live && first ? ` <button type="button" class="btn tiny" data-intent-go="${logGo(f.path, first.to)}">Show where</button>` : ''}</li>`;
  }
  function logLinesHtml(f) {
    const rows = [];
    for (const k of f.blocks) {
      rows.push(`<span class="lg-at">${escHtml(f.path)} · line ${k.to + 1}</span>`);
      k.del.forEach((l, i) => rows.push(`<span class="lg-del"><i>${k.at + i + 1}</i>− ${escHtml(l)}</span>`));
      k.add.forEach((l, i) => rows.push(`<span class="lg-add"><i>${k.to + i + 1}</i>+ ${escHtml(l)}</span>`));
    }
    if (f.more) rows.push(`<span class="lg-at">…and ${f.more} more line${f.more > 1 ? 's' : ''} (the counts are whole)</span>`);
    return rows.join('');
  }
  function renderLog() {
    const all = (project.log || []).slice().reverse();
    const n = (o) => all.filter(e => e.origin === o).length;
    $('logFilter').innerHTML = [['all', 'All', all.length], ...Object.entries(CHANGES.ORIGINS).map(([k, o]) => [k, o.name, n(k)])]
      .map(([k, name, c]) => `<button type="button" class="lg-chip lg-${k}" data-log-filter="${k}" aria-pressed="${logFilter === k}" title="${escHtml(k === 'all' ? 'Every entry' : CHANGES.ORIGINS[k].says)}">${escHtml(name)} <small>${c}</small></button>`).join('');
    const shown = all.filter(e => logFilter === 'all' || e.origin === logFilter);
    $('logList').innerHTML = !all.length ? '<li class="bk-none">No changes yet. Each change to the code goes here, with where it came from.</li>'
      : !shown.length ? '<li class="bk-none">None from there.</li>'
      : shown.slice(0, 120).map(e => {
        const p = e.promises || { broke: [], mended: [] };
        return `<li class="lg-item lg-${e.origin}">
          <div class="lg-head"><span class="lg-origin">${escHtml(CHANGES.ORIGINS[e.origin].name)}</span><span class="lg-when" title="${escHtml(new Date(e.at).toLocaleString())}">${escHtml(ago(Date.parse(e.at)))}</span></div>
          <p class="lg-what">${escHtml(e.what || CHANGES.summary(e))}</p>
          <ul class="lg-files">${e.files.map(logFileHtml).join('')}</ul>
          ${p.broke.map(t => `<p class="lg-prom bad">✗ No longer kept: ${escHtml(t)}</p>`).join('')}${p.mended.map(t => `<p class="lg-prom good">✓ Kept again: ${escHtml(t)}</p>`).join('')}
          ${(e.evidence || []).map(t => `<p class="lg-ev">${escHtml(t)}</p>`).join('')}
          <details class="lg-lines"><summary>The lines</summary><pre>${e.files.map(logLinesHtml).join('')}</pre></details>
        </li>`;
      }).join('') + (shown.length > 120 ? `<li class="bk-none">…and ${shown.length - 120} older.</li>` : '');
  }
  function openLog() {
    logNow('you');   // what you've typed so far is in it
    renderLog();
    $('logModal').hidden = false;
    $('logClose').focus();
  }
  const closeLog = () => { $('logModal').hidden = true; };
  $('btnLog').addEventListener('click', () => { setFileMenu(false); openLog(); });
  $('logClose').addEventListener('click', closeLog);
  $('logModal').addEventListener('click', (e) => {
    if (e.target.id === 'logModal') return closeLog();
    const f = e.target.closest('[data-log-filter]');
    if (f) { logFilter = f.dataset.logFilter; renderLog(); return; }
    if (e.target.closest('[data-intent-go]')) closeLog();   // Show where (handled with INTENT.md's): the file opens behind
  });
  $('logModal').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeLog(); } });
  window.addEventListener('pagehide', () => { try { if (logNow('you')) store.set(PROJECT_KEY, project); } catch (_) { /* leaving anyway */ } });

  /* Hand to my AI: the map as an OpenSpec change (lang/openspec.js), for an AI assistant of your own to work
   * from. The desktop app writes it into the saved project's folder, at openspec/changes/<name>/; the browser
   * offers it as a .zip to unzip there. The AI stays outside IntuaCode: it gets these files and nothing else. */
  const hand = { files: [], dir: '', show: 'tasks.md', taken: [], note: '', tasksText: '', newTicks: [] };
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const stepList = (ns) => (ns.length === 1 ? `step ${ns[0]}` : `steps ${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`);

  /* Ticks your AI made in a tasks.md come back to the map (lang/openspec.js finds which steps they're about).
   * Only ticks: a step ticked here stays ticked. -> what happened, in a sentence ('' when quiet and nothing did). */
  function takeTicks(text, from, quiet) {
    const plan = project.plan;
    if (!plan || !plan.steps.length) return '';
    const r = OPENSPEC.ticksFrom(text, plan.steps);
    let said;
    if (!r.tasks) said = `${from} has no tasks to read (lines like "- [x] 1.1 …").`;
    else if (!r.ticked.length) said = `${from} has no ticks the map doesn't have already.`;
    else {
      for (const n of r.ticked) plan.steps.find(s => s.n === n).done = true;
      planToNext = true;   // the map shows the next step still to do
      renderPlan(); save(); autosave();
      said = `Took ${r.ticked.length} tick${r.ticked.length > 1 ? 's' : ''} from ${from}: ${stepList(r.ticked)}. ${OPENSPEC.progress(plan.steps).done} of ${plan.steps.length} done; untick any that aren't.`;
      // a tick is a claim: the steps whose checks don't hold, said
      refreshAll();
      const bad = r.ticked.filter(n => failingChecks(n).length);
      if (bad.length) said += ` But ${stepList(bad)} ${bad.length > 1 ? 'have' : 'has'} checks that don't hold (the map marks ${bad.length > 1 ? 'them' : 'it'} !).`;
    }
    if (r.tasks && r.unknown.length) said += ` No task there is about ${stepList(r.unknown)} (renamed, perhaps).`;
    if (quiet && !r.ticked.length) return '';
    tLine(said, r.tasks ? 't-sys' : 't-err');
    return said;
  }
  function handFiles() {
    const plan = project.plan;
    if (!plan || !plan.steps.length) return [];
    const told = intent.results.filter(r => !r.error);
    const steps = {};
    for (const r of told) if (r.step != null) (steps[r.step] = steps[r.step] || []).push(r.text);
    const said = { mine: told.filter(r => r.kind === 'mine').map(r => r.text.replace(/\s+(?:is|are) (?:mine|my own)$/i, '')), promises: told.filter(r => r.kind !== 'mine' && r.step == null).map(r => r.text), steps };
    return OPENSPEC.files({ ...plan, steps: plan.steps.map(s => ({ ...s, check: stepCheck(s) })) }, { name: project.name, files: project.sections.map(fileName), date: today(), intent: intent.sec ? said : null });
  }
  async function openHand() {
    hand.files = handFiles();
    hand.dir = hand.files.length ? hand.files[0].path.replace(/[^/]+$/, '') : '';
    hand.taken = []; hand.note = ''; hand.tasksText = ''; hand.newTicks = [];
    $('handModal').hidden = false;
    renderHand();
    $(hand.files.length ? 'handGo' : 'handClose').focus();
    // in a saved project's folder: are these files there already, and changed since (ticked by the AI, say)?
    if (!desk.on || !desk.folder || !hand.files.length) return;
    const folder = desk.folder, taken = [];
    let tasksText = '';
    for (const f of hand.files.filter(x => /\.md$/.test(x.path))) {
      try {
        const there = (await invoke('read_text', { path: join(folder, f.path) })).replace(/\r\n?/g, '\n');
        if (there !== f.content) taken.push(f.path.split('/').pop());
        if (/\/tasks\.md$/.test(f.path)) tasksText = there;
      } catch (_) { /* not there yet */ }
    }
    if (desk.folder !== folder || $('handModal').hidden) return;
    hand.taken = taken;
    hand.tasksText = tasksText;
    hand.newTicks = tasksText && project.plan ? OPENSPEC.ticksFrom(tasksText, project.plan.steps).ticked : [];
    renderHand();
  }
  function closeHand() { $('handModal').hidden = true; }
  function renderHand() {
    const has = hand.files.length > 0, name = hand.dir.split('/').slice(-2, -1)[0] || '';
    for (const b of document.querySelectorAll('[data-hand-file]')) b.setAttribute('aria-selected', String(b.dataset.handFile === hand.show));
    const f = hand.files.find(x => x.path.endsWith('/' + hand.show));
    $('handPre').textContent = f ? f.content : 'No map yet. Menu → Plan a project… builds a project with one; + Step adds a step of your own.';
    $('handWhere').textContent = has ? hand.dir + hand.show : '';
    $('handCopy').disabled = !has;
    $('handAsk').hidden = !has;
    $('handAsk').innerHTML = has ? `Then ask your AI: <q>Read ${escHtml(hand.dir)}proposal.md, then work through tasks.md in order. Tick each task once its check passes.</q> With OpenSpec set up: <code>/opsx:apply ${escHtml(name)}</code>` : '';
    const go = $('handGo'), take = hand.newTicks.length;
    go.disabled = !has;
    $('handTake').hidden = !(desk.on && desk.folder && take);
    $('handTake').textContent = `Take its tick${take > 1 ? 's' : ''} (${stepList(hand.newTicks)})`;
    $('handTakeFile').hidden = desk.on || !has;
    if (!desk.on) {
      go.textContent = 'Download .zip';
      $('handNote').textContent = hand.note || (has ? `Unzip it in the project's own folder: it makes ${hand.dir}.` : '');
    } else if (!desk.folder) {
      go.textContent = 'Save the project…';
      $('handNote').textContent = has ? 'Save the project first: the files go in its folder, next to its code.' : '';
    } else {
      go.textContent = hand.taken.length ? 'Write over them' : 'Write to the project folder';
      const there = take ? `tasks.md there ticks ${stepList(hand.newTicks)}, which the map hasn't: take its ticks first, or writing replaces them.`
        : hand.taken.length ? `${hand.taken.join(' and ')} there ${hand.taken.length > 1 ? 'differ' : 'differs'} from the map now (your AI may have changed ${hand.taken.length > 1 ? 'them' : 'it'}): writing replaces ${hand.taken.length > 1 ? 'them' : 'it'}.` : '';
      $('handNote').textContent = (hand.note || `Writes ${hand.dir} in ${baseName(desk.folder)}.`) + (there ? ' ' + there : '');
    }
  }
  async function handGo() {
    if (!hand.files.length) return;
    if (!desk.on) {
      const name = hand.dir.split('/').slice(-2, -1)[0] + '-openspec.zip';
      offerDownload(name, OPENSPEC.zip(hand.files));
      hand.note = `Downloaded ${name}. Unzip it in the project's own folder: it makes ${hand.dir}.`;
      tLine(`Handed the map to your AI as ${name}: ${hand.dir}proposal.md and tasks.md.`, 't-sys');
      return renderHand();
    }
    if (!desk.folder) { await saveProject(); if (desk.folder) openHand(); return; }
    const folder = desk.folder;
    try {
      for (const f of hand.files) {
        // .openspec.yaml says when the change was made: one there already is kept
        if (/\/\.openspec\.yaml$/.test(f.path)) { try { await invoke('read_text', { path: join(folder, f.path) }); continue; } catch (_) { /* not there yet */ } }
        await invoke('write_text', { path: join(folder, f.path), content: f.content });
      }
      closeHand();
      tLine(`Handed the map to your AI: ${hand.dir}proposal.md and tasks.md are in ${folder}.`, 't-sys');
    } catch (e) { hand.note = 'Could not write the files: ' + e; renderHand(); }
  }
  $('btnHandAI').addEventListener('click', openHand);
  $('handClose').addEventListener('click', closeHand);
  $('handGo').addEventListener('click', handGo);
  $('handCopy').addEventListener('click', () => { const f = hand.files.find(x => x.path.endsWith('/' + hand.show)); if (f) copyText(f.content, $('handCopy'), 'Copy'); });
  // the folder's tasks.md (desktop), or one chosen from this computer (browser): its ticks come back to the map
  $('handTake').addEventListener('click', async () => {
    const said = takeTicks(hand.tasksText, hand.dir + 'tasks.md');
    await openHand();   // the files now say the same as the map
    hand.note = said; renderHand();
  });
  $('handTicksFile').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    let text;
    try { text = await f.text(); } catch (err) { hand.note = `${f.name} could not be read: ${err.message || err}`; return renderHand(); }
    const said = takeTicks(text, f.name);
    hand.files = handFiles();   // tasks.md, shown, ticks them too
    hand.note = said; renderHand();
  });
  $('handModal').addEventListener('click', (e) => {
    if (e.target.id === 'handModal') return closeHand();
    const t = e.target.closest('[data-hand-file]');
    if (t) { hand.show = t.dataset.handFile; renderHand(); }
  });

  async function loadExampleProject() {
    closeImport();
    try {
      const base = new URL('samples/taskboard/', document.baseURI).href;
      const manifest = await (await fetch(base + 'files.json')).json();
      const files = [];
      for (const f of manifest.files) files.push({ name: manifest.name + '/' + f, source: await (await fetch(base + f)).text() });
      importProject(files, 'The example is a small task-tracker web app of the kind an AI assistant might write.');
    } catch (e) {
      tLine('The example project could not be loaded: ' + e.message, 't-err');
    }
  }
  $('impExample').addEventListener('click', loadExampleProject);

  $('impFiles').addEventListener('change', async (e) => {
    const list = [...e.target.files].map(f => ({ path: f.name, file: f }));
    e.target.value = '';
    if (!list.length) return;
    const { files } = await filesToProject(list);
    closeImport();
    addFiles(files);
  });
  $('impFolder').addEventListener('change', async (e) => {
    const list = [...e.target.files].map(f => ({ path: f.webkitRelativePath || f.name, file: f }));
    e.target.value = '';
    if (!list.length) return;
    // one IntuaCode saved (an unzipped Save): as it was saved
    if (await openSaved(new Map(list.map(({ path, file }) => [path, async () => new Uint8Array(await file.arrayBuffer())])), list[0].path.split('/')[0])) return;
    const { files, skipped } = await filesToProject(list);
    importProject(files, skipped ? `Skipped ${skipped} files that aren't code or project notes (images, caches, virtual environments…).` : '');
  });
  $('impZip').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    $('impNote').textContent = 'Opening the .zip…';
    try {
      const bytes = new Uint8Array(await f.arrayBuffer());
      if (await openSavedZip(bytes, f.name)) return;
      const R = await Runner.reader((s) => setStatus(s));
      importProject(R.readZip(bytes), '');
    } catch (err) { $('impNote').textContent = 'That .zip could not be opened: ' + err.message; }
  });

  // Drag and drop files or whole folders onto the dialog
  const card = $('impCard');
  card.addEventListener('dragover', (e) => { e.preventDefault(); card.classList.add('dropping'); });
  card.addEventListener('dragleave', (e) => { if (!card.contains(e.relatedTarget)) card.classList.remove('dropping'); });
  card.addEventListener('drop', async (e) => {
    e.preventDefault();
    card.classList.remove('dropping');
    const entries = [...(e.dataTransfer.items || [])].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
    const list = [];
    const walk = (entry, prefix) => new Promise((resolve) => {
      if (entry.isFile) entry.file(f => { list.push({ path: prefix + f.name, file: f }); resolve(); }, () => resolve());
      else if (entry.isDirectory) {
        if (SKIP_DIRS.has(entry.name)) return resolve();
        const reader = entry.createReader();
        const all = [];
        const more = () => reader.readEntries(async (batch) => {
          if (!batch.length) { for (const c of all) await walk(c, prefix + entry.name + '/'); resolve(); }
          else { all.push(...batch); more(); }
        }, () => resolve());
        more();
      } else resolve();
    });
    if (entries.length) for (const en of entries) await walk(en, '');
    else for (const f of e.dataTransfer.files) list.push({ path: f.name, file: f });
    if (!list.length) return;
    if (list.length === 1 && /\.zip$/i.test(list[0].path)) {
      const bytes = new Uint8Array(await list[0].file.arrayBuffer());
      if (await openSavedZip(bytes, list[0].path)) return;
      const R = await Runner.reader((s) => setStatus(s));
      return importProject(R.readZip(bytes), '');
    }
    if (entries.some(en => en.isDirectory) && await openSaved(new Map(list.map(({ path, file }) => [path, async () => new Uint8Array(await file.arrayBuffer())])), list[0].path.split('/')[0])) return;
    const { files, skipped } = await filesToProject(list);
    if (entries.some(en => en.isDirectory)) importProject(files, skipped ? `Skipped ${skipped} files that aren't code or project notes.` : '');
    else { closeImport(); addFiles(files); }
  });

  $('impGo').addEventListener('click', () => {
    const text = $('impText').value;
    if (!text.trim()) { $('impNote').textContent = 'Paste some code first, or choose files or a folder.'; return; }
    const source = text.replace(/\r\n?/g, '\n'), CR = window.IntuiCodeReader;
    let name = $('impName').value.trim() || 'pasted';
    // the language: the one chosen, else the name's ending, else what the text itself is
    const picked = $('impLang').value;
    const d = !picked && CR ? CR.detect(LANGS.fromPath(name) !== 'text' ? name : '', source) : null;
    const lang = picked || (d && d.lang !== 'text' ? d.lang : LANGS.fromPath(name) !== 'text' ? LANGS.fromPath(name) : 'python');
    if (LANGS.fromPath(name) !== lang && LANGS.byId(lang)) name = name.replace(/\.[A-Za-z0-9]+$/, '') + '.' + LANGS.extOf(lang);   // pasted → pasted.rs
    closeImport();
    $('impText').value = '';
    addFiles([{ name, source, ...(picked ? { lang: picked } : {}) }]);
    if (!picked && d) tLine(`Reading it as ${langName(lang)}: ${d.why} If that's wrong, change it with ⋯ beside the file in Project.`, 't-sys');
  });

  /* Imported code becomes the project's own files, in Unity and Split Mode alike. A folder, a .zip or the example
   * is a new project (the one before is kept for "restore"); single files join the open project.
   *   Python, CSS and JavaScript come in as their exact lines: Unity shows them as code, and Translate to Plain
   *   Language Syntax turns any part into sentences. HTML, C++ and Arduino are read into sentences, because
   *   IntuaCode writes the page, the main or setup and loop around them. Other languages, notes and data come in
   *   as they are, and the help reads them to you. */
  const IMPORT_MAX = 200;   // a project's files (lang/project.js)
  function importLang(f) {
    if (f.lang && LANGS.byId(f.lang)) return f.lang;
    const byName = LANGS.fromPath(f.name), CR = window.IntuiCodeReader;
    if (byName !== 'text' || !CR) return byName;
    const d = CR.detect(f.name, f.source);   // no ending, or .txt: what the text itself is
    return d && d.lang && d.confidence !== 'guess' && LANGS.byId(d.lang) ? d.lang : 'text';
  }
  /* A path the project can hold: folders and names IntuaCode writes (Python's as module names), at most six deep. */
  function importPath(path, lang, taken) {
    let parts = path.split('/').filter(Boolean).map(p => p.replace(/[^\w+ .-]+/g, '-').replace(/^[^A-Za-z0-9_]+/, '').replace(/\s+$/, '').slice(0, 60) || 'file');
    if (parts.length > 6) parts = parts.slice(0, 5).concat(parts.slice(5).join('-'));
    if (lang === 'python') parts = parts.map((p, i) => (i === parts.length - 1 ? p.replace(/\.pyw?$/i, '') : p).replace(/\W/g, '_').replace(/^(\d)/, '_$1') + (i === parts.length - 1 ? '.py' : ''));
    const base = parts.join('/'), m = base.match(/^(.*?)(\.[^./]+)?$/);
    const clash = (p) => { const low = p.toLowerCase(); return taken.has(low) || [...taken].some(t => t.startsWith(low + '/') || low.startsWith(t + '/')); };
    for (let n = 1, p = base; n < 50; n++, p = `${m[1]}${lang === 'python' ? '_' : '-'}${n}${m[2] || ''}`) {
      if (!clash(p) && !pathProblem(p, lang)) return p;
    }
    return null;
  }
  /* One imported file as a project file: { section, note }. exact: every file as its exact lines, HTML too (a
   * Vite app's, whose dev server fills in its page). */
  // (what's turned into sentences as it comes in, the reader checking each: the rest comes in as its code, line for line)
  const readsIn = (lang, exact) => !!UNITY && UNITY.LANGS.includes(lang) && !exact && !/^(?:python|css|js|ts|tsx)$/.test(lang);
  async function importSection(f, path, lang, exact, later) {
    const code = f.source.replace(/\r\n?/g, '\n').replace(/\n+$/, '');
    const id = newId();
    if (!UNITY || !UNITY.LANGS.includes(lang)) return { section: { id, path, lang, text: code + '\n' } };
    if (!readsIn(lang, exact)) return { section: { id, path, lang, text: UNITY.toFile(lang, code.split('\n'), []) + '\n' } };
    // a big import: its code now, line for line, and its sentences later (in the background)
    if (later) { const text = UNITY.toFile(lang, code.split('\n'), []) + '\n'; return { section: { id, path, lang, text }, later: { id, kind: lang, source: code + '\n', text } }; }
    let r;
    try { r = await uConvert(lang, code + '\n'); } catch (e) { r = { ok: false, reason: e.message }; }
    if (r.ok) return { section: { id, path, lang, text: r.text.replace(/\n+$/, '') + '\n' }, note: r.exact === false ? `${path} may not come back exactly: ${r.reason || 'check it'}.` : '' };
    // can't be said in sentences (a header file, say): kept exactly as it is, as code IntuaCode reads to you
    return { section: { id, path, lang: lang === 'html' ? 'text' : 'c', text: code + '\n' }, note: `${path} couldn't be read into sentences (${r.reason}), so it's kept exactly as it is.` };
  }
  /* A big import (more than two files to read into sentences, or more than 40 KB of them) comes in as its code at once,
     and each of those files is turned into sentences in the background (sentencesLater). */
  const LATER_FILES = 2, LATER_BYTES = 40000;
  async function importSections(files, taken, exact = false) {
    const out = [], notes = [], later = [];
    const toRead = files.filter(f => readsIn(importLang(f), exact));
    const big = toRead.length > LATER_FILES || toRead.reduce((n, f) => n + String(f.source || '').length, 0) > LATER_BYTES;
    let left = 0, secrets = 0;
    for (const f of files) {
      if (/(^|\/)\.env(\.|$)/.test(f.name)) { secrets++; continue; }   // never bring secrets into a project
      if (taken.size >= IMPORT_MAX) { left++; continue; }
      const lang = importLang(f), path = importPath(shortPath(f.name), lang, taken);
      if (!path) { left++; continue; }
      const got = await importSection(f, path, lang, exact, big);
      taken.add(path.toLowerCase());
      out.push(got.section);
      if (got.later) later.push(got.later);
      if (got.note) notes.push(got.note);
    }
    if (secrets) notes.push(`Left out ${secrets} secrets file${secrets > 1 ? 's' : ''} (.env): passwords and keys stay out of projects.`);
    if (left) notes.push(`${left} file${left > 1 ? 's' : ''} didn't fit (a project holds ${IMPORT_MAX} files, with names IntuaCode can write).`);
    return { sections: out, notes, later };
  }

  /* Sentences, later: each file a big import brought in as its code is turned into sentences in a worker
     (lang/convert_worker.js: the same reader and check, away from the page, so the window isn't held up), the open
     file first (opened while waiting, it's next). A file changed while it waited stays as code. Without a worker, the
     page does it, a file at a time. */
  const later = { queue: [], running: false, done: 0, total: 0, project: null, worker: null, waits: new Map(), seq: 0 };
  function sentencesLater(items) {
    if (!items.length) return;
    if (later.project !== project) { later.queue = []; later.done = later.total = 0; }
    later.project = project;
    later.queue.push(...items); later.total += items.length;
    tLine(`${items.length} file${items.length > 1 ? 's are' : ' is'} here as code, and turning into sentences in the background, the open one first: you can work meanwhile.`, 't-sys');
    if (!later.running) runLater();
  }
  function laterWorker() {
    if (later.worker === false || typeof Worker === 'undefined') return null;
    if (!later.worker) {
      try {
        later.worker = new Worker(new URL('lang/convert_worker.js', document.baseURI).href);
        later.worker.onmessage = (e) => { const w = later.waits.get(e.data && e.data.id); if (w) { later.waits.delete(e.data.id); w(e.data); } };
        later.worker.onerror = (e) => { e.preventDefault(); for (const w of later.waits.values()) w({ ok: false, fatal: true, reason: e.message }); later.waits.clear(); later.worker = false; };
      } catch (_) { later.worker = false; return null; }
    }
    return later.worker;
  }
  async function sentencesAway(kind, source) {
    const w = laterWorker();
    if (w) {
      const res = await new Promise((done) => { const id = ++later.seq; later.waits.set(id, done); w.postMessage({ id, kind, source, base: new URL('.', document.baseURI).href }); });
      if (res.ok) return res.r;
      if (!res.fatal) return { ok: false, reason: res.reason };
      try { later.worker.terminate(); } catch (_) { /* gone */ }
      later.worker = false;   // (it couldn't start: the page does the rest, and says so)
      tLine(`The background reader couldn't start (${res.reason}), so the files are turned into sentences here, one at a time: the window may pause between them.`, 't-sys');
    }
    await new Promise(r => setTimeout(r, 30));   // (a moment for the window between files)
    try { return await uConvert(kind, source); } catch (e) { return { ok: false, reason: e.message }; }
  }
  async function runLater() {
    later.running = true;
    const st = $('pyStatus'), was = [st.textContent, st.className.replace(/^py-status\s*/, '')];   // (put back after)
    while (later.queue.length && later.project === project) {
      const k = later.queue.findIndex(q => q.id === project.active), item = later.queue.splice(k >= 0 ? k : 0, 1)[0];
      setStatus(`Turning files into sentences: ${later.done + 1} of ${later.total}…`);
      const r = await sentencesAway(item.kind, item.source);
      later.done++;
      if (later.project !== project) break;   // (another project opened meanwhile)
      const sec = project.sections.find(x => x.id === item.id);
      if (!sec) continue;
      if (sec.text !== item.text) { tLine(`${sec.path} was changed while it waited, so it stays as code: Translate turns it into sentences.`, 't-sys'); continue; }
      if (!r || !r.ok) { tLine(`${sec.path} couldn't be read into sentences (${(r && r.reason) || 'the reader stopped'}), so it's kept exactly as it is.`, 't-sys'); continue; }
      sec.text = r.text.replace(/\n+$/, '') + '\n';
      if (r.exact === false) tLine(`Note: ${sec.path} may not come back exactly: ${r.reason || 'check it'}.`, 't-sys');
      if (sec.id === project.active) { ta.value = sec.text; if (mode === 'unity') unityShow(); }
      refreshAll(); save();
    }
    if (later.project === project && later.total) tLine(`✓ Turned ${later.done} imported file${later.done === 1 ? '' : 's'} into sentences.`, 't-ok');
    if (/^Turning files into sentences/.test($('pyStatus').textContent)) setStatus(was[0], was[1]);
    later.running = false; later.queue = []; later.done = later.total = 0;
  }
  function countLangs(sections) {
    const counts = {};
    for (const s of sections) { const l = langName(s.lang); counts[l] = (counts[l] || 0) + 1; }
    const parts = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([l, c]) => `${c} ${l}`);
    return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0] || 'nothing';
  }
  /* A folder, a .zip or the example: a new project of its files. */
  async function importProject(files, note) {
    closeImport();
    if (!files.length) { tLine('No code files were found there.', 't-err'); return; }
    const tops = new Set(files.map(f => (f.name.includes('/') ? f.name.split('/')[0] : '')));
    importTop = tops.size === 1 && !tops.has('') ? [...tops][0] : '';
    tLine(`Importing ${files.length} file${files.length > 1 ? 's' : ''}…`, 't-sys');
    const { sections, notes, later: toRead } = await importSections(files, new Set());
    if (!sections.length) { tLine('No code files were found there.', 't-err'); return; }
    const name = slug(importTop || baseName(files[0].name).replace(/\.\w+$/, '')) || 'imported';
    const pick = (re) => sections.find(s => re.test(s.path));
    const first = pick(/^index\.html?$/i) || pick(/^main\.py$/i) || pick(/^app\.py$/i) || pick(/\.ino$/i) || pick(/^main\.cpp$/i)
      || pick(/^(src\/)?(main|index|app)\.\w+$/i) || sections.find(isSentences) || sections[0];
    replaceProject({ version: 2, lang: 'python', name, sections, active: first.id, start: first.id }, `Imported ${name}: ${countLangs(sections)}.${note ? ' ' + note : ''}`);
    for (const n of notes) tLine('Note: ' + n, 't-sys');
    sentencesLater(toRead);
  }
  /* Single files: added to the open project, the first one opened. */
  async function addFiles(files) {
    closeImport();
    importTop = '';
    const { sections, notes, later: toRead } = await importSections(files, new Set(project.sections.map(s => s.path.toLowerCase())));
    if (!sections.length) { tLine(notes[0] || 'Nothing was added.', 't-err'); return; }
    const copy = JSON.parse(JSON.stringify(project));
    copy.sections.push(...sections);
    const err = changeProject(copy, sections[0].id, `Added ${sections.map(s => s.path).join(', ')} to the project.`);
    if (err) { tLine(err, 't-err'); return; }
    for (const n of notes) tLine('Note: ' + n, 't-sys');
    sentencesLater(toRead);
  }

  /* ------------------------------------------------------------------ */
  /* Images: pictures in the project's images/ folder, which sentences    */
  /* name "images/ship.png". The browser keeps each one by its content in */
  /* IndexedDB, so projects stay small; a saved project has them as real */
  /* files too, and those win when the folder is opened again.           */
  /* ------------------------------------------------------------------ */

  const imageUrls = new Map();   // content key -> data: URL, for the thumbnails and the preview
  const imagesWritten = new Set();   // "folder|name|key": already in that folder's images/
  let imageDb = null;
  const images = () => project.images || (project.images = []);
  const usesImages = () => project.sections.some(s => s.lang === 'python' || WEB_ROLE[s.lang]);
  function idb(mode, act) {
    imageDb = imageDb || new Promise((res, rej) => {
      const rq = indexedDB.open('intuicode', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('images');
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
    });
    return imageDb.then(db => new Promise((res, rej) => {
      const tx = db.transaction('images', mode), rq = act(tx.objectStore('images'));
      tx.oncomplete = () => res(rq && rq.result);
      tx.onerror = () => rej(tx.error);
    }));
  }
  async function keyOf(bytes) {
    try { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join(''); }
    catch (_) {   // no crypto.subtle (a page that isn't served securely): a plain hash, plus the length
      let h = 0x811c9dc5;
      for (const b of bytes) h = Math.imul(h ^ b, 16777619) >>> 0;
      return h.toString(16).padStart(8, '0') + bytes.length.toString(16).padStart(8, '0');
    }
  }
  const toB64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); };
  const fromB64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const sizeOf = (url) => new Promise(res => { const im = new Image(); im.onload = () => res({ w: im.naturalWidth, h: im.naturalHeight }); im.onerror = () => res({ w: 0, h: 0 }); im.src = url; });
  const kb = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' kB');

  /* Keep a picture's bytes as `name` in the project, in place of one with the same name. */
  async function keepImage(name, bytes) {
    const type = IMAGE_TYPES[name.split('.').pop().toLowerCase()];
    const key = await keyOf(bytes), url = `data:${type};base64,${toB64(bytes)}`;
    imageUrls.set(key, url);
    await idb('readwrite', s => s.put(url, key)).catch(() => tLine('This browser won\'t keep pictures after the page is closed (its storage is off or full). They work until then.', 't-sys'));
    const { w, h } = await sizeOf(url);
    const list = images(), at = list.findIndex(im => im.name === name), entry = { name, type, key, w, h, size: bytes.length };
    if (at >= 0) list[at] = entry; else list.push(entry);
    return { entry, replaced: at >= 0 };
  }

  /* Adds the pictures to images/ -> the ones added. stay: a line asked for the picture (Add the picture…), so Unity
     stays open and the line gets its path, in place of the tip on how to use it. */
  async function addImageFiles(files, stay = false) {
    if (mode !== 'write' && !(stay && mode === 'unity')) setMode('write');
    if (!usesImages()) { tLine('Pictures are for websites and Python projects: a C++ or Arduino program has no screen of its own to show them on.', 't-sys'); return []; }
    const added = [];
    for (const f of files) {
      const name = f.name.replace(/[^\w.-]+/g, '-').replace(/^[-.]+/, '').slice(-80);
      if (!IMAGE_NAME.test(name)) { tLine(`${f.name} isn't a picture IntuaCode can use: PNG, JPEG, GIF, WebP or SVG.`, 't-err'); continue; }
      if (f.size > IMAGE_MAX) { tLine(`${f.name} is ${kb(f.size)}; pictures can be up to 8 MB. (A copy exported "for the web" is usually far smaller, and loads faster.)`, 't-err'); continue; }
      const { entry, replaced } = await keepImage(name, new Uint8Array(await f.arrayBuffer()));
      added.push(entry);
      tLine(`${replaced ? 'Replaced' : 'Added'} images/${name}${entry.w ? ` (${entry.w} × ${entry.h} pixels)` : ''}.`, 't-sys');
    }
    if (!added.length) return added;
    imagesChanged();
    const say = !stay && imageSentence(added[0].name);
    if (say) tLine(`In ${metaOf(activeSec()).title} it's used like this: ${say}  (Use, beside it on the left, puts that in for you.)`, 't-sys');
    if (project.kind === 'python' && /\.(jpe?g|webp|svg)$/i.test(added[0].name)) tLine('tkinter shows PNG and GIF pictures. Save a copy as PNG to use this one in a window.', 't-sys');
    return added;
  }
  function imagesChanged() { save(); autosave(); renderImages(); if (webOn()) runWebsite(false); }

  /* The sentence that uses a picture, for the folder you're in. */
  function imageSentence(name, sec = activeSec()) {
    const path = 'images/' + name, bare = name.replace(/\.\w+$/, '');
    const camel = bare.replace(/[^A-Za-z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : '')).replace(/^(?=\d)/, 'picture') || 'picture';
    if (sec.file === 'structure') return `add a picture of "${path}" described as "‹what it shows›"`;
    if (sec.file === 'styling') return `style page: background picture ${path}`;
    if (sec.file === 'mechanics') return `load the picture "${path}" as ${camel}`;
    if (secLang(sec) === 'python') return `set ${bare.replace(/[^A-Za-z0-9]+/g, '_').replace(/^(?=\d)/, 'picture_').toLowerCase()}_picture to tk.PhotoImage(file="${path}")`;
    return null;
  }

  function renderImages() {
    const on = usesImages() && mode === 'write';
    $('imgWrap').hidden = !on;
    $('btnAddImage').hidden = !usesImages();
    if (!on) return;
    const list = images();
    $('imgCount').textContent = list.length ? String(list.length) : '';
    $('imgList').innerHTML = list.map(im => {
      const url = imageUrls.get(im.key);
      return `<li class="img-item"><span class="img-thumb">${url ? `<img src="${url}" alt="">` : '<span title="Its file wasn\'t found: add it again">?</span>'}</span>`
        + `<span class="img-name" title="images/${escHtml(im.name)}">${escHtml(im.name)}<small>${im.w ? `${im.w} × ${im.h}` : ''}${im.size ? `${im.w ? ' · ' : ''}${kb(im.size)}` : ''}</small></span>`
        + `<button type="button" class="btn small img-use" data-use="${escHtml(im.name)}" title="Put a sentence that uses it after the line you're on">Use</button>`
        + `<button type="button" class="tip-x img-x" data-del="${escHtml(im.name)}" aria-label="Take ${escHtml(im.name)} out of the project" title="Take it out of the project">×</button></li>`;
    }).join('') || `<li class="none">Pictures you add go in images/, for sentences like ${project.kind === 'website' ? 'add a picture of "images/cat.png"' : 'tk.PhotoImage(file="images/cat.png")'}.</li>`;
  }
  $('imgList').addEventListener('click', (e) => {
    const use = e.target.closest('[data-use]'), del = e.target.closest('[data-del]');
    if (use) { const say = imageSentence(use.dataset.use); if (say) insertSnippet(say); else tLine('Pictures are used from Structure, Styling or Mechanics (websites), or from Python.', 't-sys'); }
    if (del) {
      project.images = images().filter(im => im.name !== del.dataset.del);
      imagesChanged();
      tLine(`Took images/${del.dataset.del} out of the project.${desk.folder ? ' Its file stays in the folder\'s images/.' : ''}`, 't-sys');
    }
  });
  $('btnAddImage').addEventListener('click', () => { picFor = null; $('imgPick').click(); });
  $('imgPick').addEventListener('change', async (e) => {
    const files = [...e.target.files], asked = picFor;
    e.target.value = ''; picFor = null;
    const added = await addImageFiles(asked ? files.slice(0, 1) : files, !!asked);
    if (asked && added.length) putPicturePath(asked, added[0].name);
  });
  $('imgPick').addEventListener('cancel', () => { picFor = null; });

  /* A sentence with a picture on this computer, outside the project (the writer's warning, see outsideSays in
     lang/web_write.js): Add the picture… beside the warning picks it with the same chooser as Add an image…, copies it
     into images/, and puts images/‹name› in the line in place of the path, as one edit Undo takes back. The window
     can't read the file from the path in the sentence: it reads only folders you picked, so a project can't name a
     file and take it. (OUTSIDE_FILE and picFor are up with DRIFT, so the help can draw before this part runs.) */
  function addPictureButton(w, secId, li, where) {
    const m = w.match(OUTSIDE_FILE);
    if (!m || !/\.(?:png|jpe?g|gif|webp|svg)$/i.test(m[1]) || !usesImages()) return '';
    return ` <button type="button" class="btn small" data-add-pic="${escHtml(m[1])}" data-add-pic-sec="${escHtml(secId)}" data-add-pic-line="${li}" data-add-pic-where="${where}" title="Pick the picture and copy it into the project's images/ folder: this line then uses it from there">Add the picture…</button>`;
  }
  function addPictureFor(d) {
    picFor = { sec: d.addPicSec, line: +d.addPicLine, path: d.addPic, where: d.addPicWhere };
    $('imgPick').click();
  }
  function putPicturePath(f, name) {
    const want = 'images/' + name;
    const sec = project.sections.find(s => s.id === f.sec);
    const line = f.where === 'unity' ? (mode === 'unity' && sec && unity.id === sec.id ? uLines()[f.line] : null) : sec ? lineOfSec(sec, f.line) : null;
    // (the path as typed, or with each \ written \\ as the reader writes it in quotes: both mean the same file)
    const said = line == null ? null : [f.path, f.path.replace(/\\/g, '\\\\')].find(p => line.includes(p));
    if (!said) { tLine(`Added ${want}. Line ${f.line + 1} changed since, so put "${want}" in it in place of the path.`, 't-sys'); return; }
    const next = line.replace(said, want);
    if (f.where === 'unity') uApplyFix(f.line, next); else applyFix(f.sec, f.line, next);
    tLine(`Added ${want}, and line ${f.line + 1} now uses it.`, 't-sys');
  }

  /* The preview can't reach files, so each picture's name in the page becomes the picture itself. */
  function withImages(html) {
    for (const im of images()) {
      const url = imageUrls.get(im.key);
      if (!url) continue;
      const name = im.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      html = html.replace(new RegExp(`(["'(=])(?:\\./)?images/${name}(?=["')\\s>])`, 'g'), (_, before) => before + url);
    }
    return html;
  }

  /* The pictures of the project now open, from the browser's store. */
  async function loadImages() {
    const want = images().filter(im => !imageUrls.has(im.key));
    for (const im of want) { try { const url = await idb('readonly', s => s.get(im.key)); if (url) imageUrls.set(im.key, url); } catch (_) { /* no store: shown as missing */ } }
    renderImages();
    if (want.some(im => imageUrls.has(im.key)) && webOn()) runWebsite(false);
  }
  /* Pictures neither the project, the previous one ("restore") nor a backup uses are let go. */
  async function pruneImages() {
    const keep = new Set([...images(), ...((store.get(PREVIOUS_KEY, null) || {}).images || [])].map(im => im && im.key));
    try { for (const b of await backupTx('readonly', s => s.getAll())) for (const k of b.images || []) keep.add(k); }
    catch (_) { return; }   // the backups can't be read: keep every picture
    try { for (const k of await idb('readonly', s => s.getAllKeys())) if (!keep.has(k)) await idb('readwrite', s => s.delete(k)); } catch (_) { /* nothing kept */ }
  }

  /* Desktop: the pictures go in the folder's images/ (each once, unless it changes)… */
  async function writeImages(folder) {
    for (const im of images()) {
      const tag = `${folder}|${im.name}|${im.key}`, url = imageUrls.get(im.key);
      if (imagesWritten.has(tag) || !url) continue;
      await invoke('write_bytes', { path: join(folder, 'images/' + im.name), data: url.slice(url.indexOf(',') + 1) });
      imagesWritten.add(tag);
    }
  }
  /* …and come back from there when it's opened: the files win, as the code does. */
  async function readImages(folder) {
    let names = [];
    try { names = await invoke('list_files', { path: join(folder, 'images') }); } catch (_) { names = []; }
    for (const im of [...images()]) {
      if (!names.includes(im.name)) { tLine(`images/${im.name} isn't in the folder any more, so sentences that use it show nothing. Add it again with Menu → Add an image.`, 't-err'); continue; }
      try {
        const { entry } = await keepImage(im.name, fromB64(await invoke('read_bytes', { path: join(folder, 'images/' + im.name) })));
        imagesWritten.add(`${folder}|${entry.name}|${entry.key}`);
      } catch (e) { tLine(`Could not read images/${im.name}: ${e}`, 't-err'); }
    }
    const extra = names.filter(n => IMAGE_NAME.test(n) && !images().some(im => im.name === n));
    if (extra.length) tLine(`images/ also has ${extra.join(', ')}, not part of the project yet. Menu → Add an image adds ${extra.length > 1 ? 'them' : 'it'}.`, 't-sys');
    renderImages();
    if (webOn()) runWebsite(false);
  }

  /* ------------------------------------------------------------------ */
  /* Desktop app (Tauri): real folders, real Python, shell commands      */
  /* ------------------------------------------------------------------ */

  const TAURI = window.__TAURI__;
  const desk = { on: !!(TAURI && TAURI.core), linux: /Linux/.test(navigator.userAgent), folder: null, python: null, venv: null, git: null, proc: null, nextId: 1, saveTimer: null, dirty: false, closeAsks: false };
  const invoke = (cmd, args) => TAURI.core.invoke(cmd, args);
  const baseName = (p) => p.replace(/[\\/]+$/, '').split(/[\\/]/).pop();
  const join = (a, b) => a.replace(/[\\/]+$/, '') + '/' + b;

  /* The app's own folder dialog: the desktop layer only lets the window use folders picked here. */
  async function pickFolder(title) {
    try { return await invoke('pick_folder', { title }); }
    catch (e) { tLine('The folder picker could not open: ' + e, 't-err'); return null; }
  }
  /* The project's folder in the header, only when it has one (• after it: changes not written there yet). */
  function showFolder() {
    const el = $('folderName');
    el.hidden = !(desk.on && desk.folder);
    el.textContent = desk.folder ? baseName(desk.folder) + '/' : '';
    el.title = desk.folder || '';
    el.classList.toggle('unsaved', desk.dirty);
    document.title = desk.folder ? `IntuaCode — ${baseName(desk.folder)}` : 'IntuaCode';
  }

  /* What saving writes: the code files are the real project; the project itself (your sentences) goes in
   * .intuicode/ next to them. [[path, text]], project.json last. */
  function savedFiles() {
    activeSec().text = ta.value;
    compile();
    return project.sections.map(s => [fileName(s), codeOf(s)]).concat([['.intuicode/project.json', JSON.stringify({ ...project, folder: undefined }, null, 2)]]);
  }

  /* What each file in a project's folder holds, as IntuaCode last read or wrote it: "folder|path" -> { text, crlf,
   * end }. Saving writes only the files that changed, so a dev server reloads just those and a file changed outside
   * IntuaCode is left alone unless it's changed here too; a file opened in place keeps its own line endings (\r\n)
   * and the blank lines it ends with. */
  const written = new Map();
  /* -> 'held' when it isn't written: the file changed on disk since IntuaCode last read or wrote it (the watcher then
     reads it in, or asks), or it's waiting for you to choose between the two. */
  async function writeKept(folder, name, content) {
    const key = folder + '|' + name, was = written.get(key);
    if (was && was.text === content) return;
    const watched = desk.on && watch.folder === folder;
    if (watched && watch.held.has(name)) return 'held';
    // never write over a change made outside IntuaCode: a file whose stamp moved is read first
    if (watched && watch.stamps.has(name)) {
      let st = null;
      try { st = await invoke('file_stamp', { path: join(folder, name) }); } catch (_) { st = null; }
      if (st && st !== watch.stamps.get(name)) {
        const disk = await readIn(folder)(name);
        if (disk != null && !(was && was.text != null && sameText(disk, was.text))) { setTimeout(watchTick, 0); return 'held'; }
      }
    }
    let text = content;
    if (was && was.end != null) text = text.replace(/\n*$/, was.end);
    if (was && was.crlf) text = text.replace(/\n/g, '\r\n');
    await invoke('write_text', { path: join(folder, name), content: text });
    written.set(key, { ...was, text: content });
    watch.told.delete(name);
    if (watched) { try { const st = await invoke('file_stamp', { path: join(folder, name) }); if (st) watch.stamps.set(name, st); } catch (_) { /* seen next look */ } }
  }

  /* ---------- Watching the project's folder (desktop) ----------
   * While a saved project is open, its folder is looked at every few seconds, and when the window comes back: each code
   * file's stamp (when it last changed, and its size: folder_stamps), so a file is only read when it changed. A file
   * that isn't what IntuaCode last wrote or read was changed outside it (an AI, another editor, Git): it's read in, goes
   * in the change log as Outside IntuaCode, and INTENT.md is checked against it. If it was changed here too and that
   * isn't saved yet, neither is written over until you choose. Saving never writes over a file that changed on disk
   * since IntuaCode last read it (writeKept). New ticks in Hand to my AI's tasks.md come to the map as they're made. */
  const WATCH_EVERY = 2500;
  // stamps: path in the folder -> stamp, as last seen; held: files not written until you choose; told: said not written
  const watch = { folder: null, stamps: new Map(), busy: false, held: new Set(), told: new Set(), conflicts: [] };
  const readIn = (folder) => async (name) => { try { return await invoke('read_text', { path: join(folder, name) }); } catch (_) { return null; } };
  const sameText = (a, b) => String(a).replace(/\r\n/g, '\n').replace(/\n+$/, '') === String(b).replace(/\r\n/g, '\n').replace(/\n+$/, '');
  function stopWatching() { watch.folder = null; watch.stamps = new Map(); watch.held.clear(); watch.told.clear(); watch.conflicts = []; $('diskModal').hidden = true; }

  async function watchTick() {
    if (!desk.on || !desk.folder || watch.busy || watch.conflicts.length) return;
    const folder = desk.folder;
    watch.busy = true;
    try {
      let list;
      try { list = await invoke('folder_stamps', { path: folder }); } catch (_) { return; }
      if (desk.folder !== folder) return;   // another project opened meanwhile
      const now = new Map(list);
      if (watch.folder !== folder) { watch.folder = folder; watch.stamps = now; return; }   // its files as they are now: what changes from here is news
      const read = readIn(folder), byName = new Map(project.sections.map(s => [fileName(s), s]));
      const tasks = project.plan && project.plan.steps.length ? `openspec/changes/${OPENSPEC.changeName(project.name)}/tasks.md` : null;
      const changed = [], both = [], other = [];
      let flushed = false;
      for (const [name, st] of now) {
        if (watch.stamps.get(name) === st) continue;
        const known = watch.stamps.has(name), s = byName.get(name);
        const text = await read(name);
        if (desk.folder !== folder) return;
        if (text == null) continue;   // gone again, or can't be read: looked at next time
        watch.stamps.set(name, st);
        const lf = text.replace(/\r\n/g, '\n');
        if (!s) {
          if (name === tasks) takeTicks(lf, name, true);   // your AI ticked a task: the map takes it now
          else if (!known && !/^(?:openspec|images|\.intuicode)\//.test(name)) other.push([{ path: name }, lf]);   // a new file
          continue;
        }
        const key = folder + '|' + name, w = written.get(key);
        if (!flushed) { logNow('you'); flushed = true; }   // what you typed so far is yours, and the code here is current
        const last = w && w.text != null ? w.text : codeOf(s);   // what IntuaCode last wrote or read there
        if (sameText(lf, last)) continue;   // IntuaCode's own save
        if (sameText(lf, codeOf(s))) { written.set(key, { ...w, text: lf }); continue; }   // it's what's here already
        (sameText(codeOf(s), last) ? changed : both).push([s, lf]);   // changed here too, and not saved yet: you choose
      }
      for (const name of [...watch.stamps.keys()]) {
        if (now.has(name)) continue;
        watch.stamps.delete(name);
        if (byName.has(name)) other.push([byName.get(name), null]);   // a file of the project, deleted there
      }
      if (changed.length || other.length) await takeOutside(folder, changed, other);
      if (both.length) askBoth(both);
    } finally { watch.busy = false; }
  }

  /* Files changed outside IntuaCode, read in; files added or deleted there, said (and logged): one change log entry. */
  async function takeOutside(folder, changed, other = [], what = 'Changed on disk while the project was open: the code there wasn\'t what IntuaCode last wrote.') {
    if (!flushNow()) return;
    if (changed.length) noteOutsideChanges(changed);   // a part INTENT.md says is yours, changed there
    const found = logOutside([...changed, ...other], [], what);
    if (changed.length) await readInOutside(folder, changed, readIn(folder), found);
    else logOutsideDone(found);
    for (const [s, lf] of other) {
      if (lf == null) tLine(`${fileName(s)} was deleted outside IntuaCode. It's still in the project here: delete it here too, or it's written back the next time it changes.`, 't-err');
      else tLine(`${s.path} was added to the folder outside IntuaCode. It isn't in the project: Import (above the files) brings it in.`, 't-sys');
    }
  }
  const flushNow = () => { try { logNow('you'); return true; } catch (e) { console.error(e); return false; } };

  /* Changed on disk and here too (not saved yet): neither is written over until you choose. */
  function askBoth(both) {
    watch.conflicts = both;
    for (const [s] of both) watch.held.add(fileName(s));
    $('diskList').innerHTML = both.map(([s]) => `<li><code>${escHtml(fileName(s))}</code></li>`).join('');
    $('diskModal').hidden = false;
    $('diskTheirs').focus();
    tLine(`${both.map(([s]) => fileName(s)).join(', ')} ${both.length > 1 ? 'were' : 'was'} changed on disk outside IntuaCode while ${both.length > 1 ? 'they were' : 'it was'} changed here too. Neither is written over until you choose.`, 't-err');
  }
  async function settleBoth(take) {
    const both = watch.conflicts, folder = watch.folder;
    $('diskModal').hidden = true;
    if (!both.length || folder !== desk.folder) { watch.conflicts = []; return; }
    for (const [s] of both) { watch.held.delete(fileName(s)); watch.told.delete(fileName(s)); }
    watch.conflicts = [];
    if (take === 'disk') {
      await takeOutside(folder, both, [], 'Changed on disk while it was changed here too, and you chose the file on disk. What you had is the entry before this one (yours).');
    } else {
      // the file on disk goes in the log as it was, then yours is written over it
      flushNow();
      logOutsideDone(logOutside(both, [], 'Changed on disk while it was changed here too, and you kept yours: these are the lines that were on disk, now written over.'));
      for (const [s] of both) { const k = folder + '|' + fileName(s); written.set(k, { ...(written.get(k) || {}), text: null }); watch.stamps.delete(fileName(s)); }
      await saveProject('quiet');
      tLine(`Kept yours: ${both.map(([s]) => fileName(s)).join(', ')} ${both.length > 1 ? 'are' : 'is'} written as ${both.length > 1 ? 'they are' : 'it is'} here. What was on disk is in Menu → What changed.`, 't-sys');
    }
  }
  if (desk.on) {
    setInterval(() => { watchTick().catch(e => console.error(e)); }, WATCH_EVERY);
    window.addEventListener('focus', () => { watchTick().catch(e => console.error(e)); });
    $('diskTheirs').addEventListener('click', () => settleBoth('disk'));
    $('diskMine').addEventListener('click', () => settleBoth('mine'));
  }

  /* The Save window: the project's name and, in the desktop app, where its folder goes. Save makes a folder with that
   * name there (only where there isn't one in use already) and saves the project in it; the name is the project's name
   * too. In a browser the name is the .zip's. Save as: the same, for a project that has a folder already, which is then
   * left as it is. askToSave resolves once it is saved (true) or the window is closed (false). */
  const RESERVED_NAME = /^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i;
  function folderNameOf(name, kind = project.kind) {
    let n = String(name).trim().replace(/\s*[\\/:*?"<>|\x00-\x1f]+\s*/g, (m) => (/\s/.test(m) ? ' - ' : '-')).replace(/[. ]+$/, '');
    if (kind === 'arduino') n = n.replace(/[^A-Za-z0-9_.-]+/g, '-').replace(/^[^A-Za-z0-9]+/, '');   // an Arduino sketch's folder is named as its .ino
    return n.slice(0, 80);
  }
  const inFolder = (dir, name) => dir.replace(/[\\/]+$/, '') + (dir.includes('\\') ? '\\' : '/') + name;
  const parentOf = (p) => p.replace(/[\\/]+$/, '').replace(/[\\/][^\\/]*$/, '') || p;
  const samePath = (a, b) => a.replace(/[\\/]+/g, '/').replace(/\/$/, '').toLowerCase() === b.replace(/[\\/]+/g, '/').replace(/\/$/, '').toLowerCase();
  const zipName = (name) => String(name).replace(/[\\/:*?"<>|\s-]+/g, '-').replace(/^-|-$/g, '') || 'my-program';
  async function mayUse(dir) { try { await invoke('folder_used', { path: dir }); return true; } catch (_) { return false; } }
  function showSaveTo() {
    const name = folderNameOf($('saveName').value);
    $('saveProblem').textContent = '';
    $('saveWhere').textContent = saveDlg.parent || '';
    $('saveWhere').title = saveDlg.parent || '';
    $('saveTo').innerHTML = !name ? 'Type a name for the project.'
      : desk.on ? (saveDlg.parent ? `Saves to <b>${escHtml(inFolder(saveDlg.parent, name))}</b>` : 'Choose where its folder goes.')
      : `Downloads <b>${escHtml(zipName(name))}.zip</b>`;
  }
  function askToSave(as) {
    setFileMenu(false);
    if (saveDlg.done) saveDlg.done(false);
    saveDlg.as = as;
    $('saveTitle').textContent = as ? 'Save as' : 'Save project';
    $('saveLead').textContent = !desk.on
      ? 'The project downloads as a .zip with this name. Import code → Open a .zip opens it again.'
      : as && desk.folder ? 'A copy in a new folder: from now on the project is saved there, and its folder now is left as it is.'
      : 'IntuaCode makes a folder with this name and saves the project in it: its code files, and your sentences in .intuicode/.';
    $('saveWhereRow').hidden = !desk.on;
    $('saveName').value = project.name;
    $('saveGo').textContent = desk.on ? 'Save' : 'Download .zip';
    $('saveModal').hidden = false;
    $('saveName').focus(); $('saveName').select();
    showSaveTo();
    if (desk.on) placeSave();
    return new Promise(r => { saveDlg.done = r; });
  }
  /* Where the folder goes, unless chosen: where one was saved last, beside the project's folder now, or Documents\IntuaCode. */
  async function placeSave() {
    if (!saveDlg.home) saveDlg.home = await invoke('projects_folder', { make: false }).catch(() => null);
    const near = desk.folder ? parentOf(desk.folder) : null;
    if (saveDlg.parent && saveDlg.parent !== saveDlg.home && !await mayUse(saveDlg.parent)) saveDlg.parent = null;
    if (!saveDlg.parent && near && await mayUse(near)) saveDlg.parent = near;
    if (!saveDlg.parent) saveDlg.parent = saveDlg.home;
    showSaveTo();
  }
  function closeSave(saved = false) {
    $('saveModal').hidden = true;
    const done = saveDlg.done;
    saveDlg.done = null;
    if (done) done(saved);
  }
  async function saveGo() {
    const name = folderNameOf($('saveName').value);
    const problem = (t) => { $('saveProblem').textContent = t; $('saveName').focus(); };
    if (!name) return problem('Type a name for the project.');
    if (RESERVED_NAME.test(name)) return problem(`"${name}" can't be a folder's name on Windows: choose another name.`);
    if (!desk.on) {
      project.name = name; saveDlg.named = true; renderTree(); save();
      closeSave(true);
      return downloadProject();
    }
    const parent = saveDlg.parent;
    if (!parent) return problem('Choose where its folder goes.');
    const folder = inFolder(parent, name);
    if (desk.folder && samePath(folder, desk.folder)) return problem(`That's where the project is saved now: choose another name, or another place.`);
    $('saveGo').disabled = true;
    try {
      if (parent === saveDlg.home) await invoke('projects_folder', { make: true });
      let taken;
      try { taken = await invoke('folder_used', { path: folder }); }
      catch (_) { return problem(`IntuaCode can only save where you've chosen: press Choose… and pick ${baseName(parent)}, or anywhere else.`); }
      if (taken) return problem(`There's already a folder called ${name} there, with things in it, and IntuaCode never writes over those. Choose another name, or use Open folder to open that project.`);
      // the project goes to its new folder: Save as leaves the folder it was in as it is
      clearTimeout(desk.saveTimer);
      stopWatching();
      project.name = name; renderTree(); save();
      desk.folder = folder; desk.readFolder = null; desk.dirty = true;
      $('saveModal').hidden = true;
      await saveProject();
      closeSave(desk.folder === folder && !desk.dirty);
    } catch (e) {
      problem('Could not save: ' + (e.message || e));
    } finally { $('saveGo').disabled = false; }
  }
  $('saveGo').addEventListener('click', saveGo);
  $('saveClose').addEventListener('click', () => closeSave());
  $('saveModal').addEventListener('click', (e) => { if (e.target.id === 'saveModal') closeSave(); });
  $('saveName').addEventListener('input', showSaveTo);
  $('saveName').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); saveGo(); } });
  $('saveChoose').addEventListener('click', async () => {
    const f = await pickFolder('Choose where the project\'s folder goes');
    if (f) { saveDlg.parent = f; showSaveTo(); }
    $('saveName').focus();
  });
  $('btnSaveAs').addEventListener('click', () => { logNow('you'); askToSave(true); });

  /* Save (desktop): to the project's folder, chosen the first time (the Save window). */
  async function saveProject(pick) {
    if (!desk.on) return;
    clearTimeout(desk.saveTimer);
    if (!desk.folder) {
      if (pick === 'quiet') return;   // autosave only writes to a folder that was chosen
      return askToSave(false);   // the Save window: a name, and where its folder goes
    }
    // everything to write is taken now: another project may be opened while the files are written
    const folder = desk.folder, files = savedFiles(), names = files.slice(0, -1).map(f => f[0]);
    try {
      const held = [];
      for (const [name, content] of files) if (await writeKept(folder, name, content) === 'held') held.push(name);
      await writeImages(folder);
      if (held.length) {
        const fresh = held.filter(n => !watch.told.has(n));
        fresh.forEach(n => watch.told.add(n));
        if (pick !== 'quiet' || fresh.length) tLine(`Not written: ${held.join(', ')} ${held.length > 1 ? 'were' : 'was'} changed on disk outside IntuaCode, and IntuaCode never writes over that: the change is read in, or, where it was changed here too, you choose which to keep.`, 't-err');
        return;   // still not saved
      }
      if (desk.folder === folder) { desk.dirty = false; showFolder(); if (pick !== 'quiet') setUnsaved(false); }
      if (pick !== 'quiet') tLine(`Saved to ${folder}: ${names.join(', ')}${images().length ? `, ${images().length} picture${images().length > 1 ? 's' : ''} in images/` : ''} (and your sentences, in .intuicode/).`, 't-sys');
    } catch (e) { tLine('Could not save: ' + e, 't-err'); }
  }
  /* Every change: the project goes in the next backup and counts as not saved yet (Save, Ctrl+S); the desktop
   * app writes it to its folder, if it has one, a moment later. */
  function autosave() {
    backups.due = true;
    setUnsaved(true);
    if (!desk.on) return;
    desk.dirty = true;
    showFolder();
    if (!desk.folder) return;
    clearTimeout(desk.saveTimer);
    desk.saveTimer = setTimeout(() => saveProject('quiet'), 1500);
  }

  /* Save, Ctrl+S: the desktop app writes the project's folder; a browser downloads the project as a .zip. */
  function manualSave() { logNow('you'); if (desk.on) saveProject(); else if (saveDlg.named) downloadProject(); else askToSave(false); }

  /* Changes since the last Save: leaving the page, or closing the desktop app's window, asks first. */
  let unsavedWork = false;
  function setUnsaved(on) {
    if (unsavedWork === on) return;
    unsavedWork = on;
    if (desk.on && desk.closeAsks) invoke('guard_close', { on }).catch(() => { /* the window closes without asking */ });
  }

  /* Hand the browser a file to keep (it goes in its downloads). */
  function offerDownload(name, bytes, type = 'application/zip') {
    const url = URL.createObjectURL(new Blob([bytes], { type }));
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  /* Save in a browser: a .zip laid out as the desktop app saves a folder (code files, your sentences in
   * .intuicode/, pictures in images/), inside a folder named after the project. Import code → Open a .zip
   * opens it again as it was. */
  function downloadProject() {
    const top = zipName(project.name || 'my-program');
    const files = savedFiles().map(([path, content]) => ({ path: `${top}/${path}`, content }));
    for (const im of project.images || []) {
      const url = imageUrls.get(im.key);
      if (url) files.push({ path: `${top}/images/${im.name}`, bytes: fromB64(url.slice(url.indexOf(',') + 1)) });
    }
    try { offerDownload(top + '.zip', OPENSPEC.zip(files)); }
    catch (e) { tLine('Could not save: ' + (e.message || e), 't-err'); return; }
    setUnsaved(false);
    tLine(`Saved ${top}.zip to your downloads. Import code → Open a .zip opens it again.`, 't-sys');
  }

  /* A project IntuaCode saved (Save's .zip, or that .zip unzipped), opened as it was saved: sentences, folders,
   * map and pictures. files: path -> async () => its bytes. false if it isn't one. */
  async function openSaved(files, label) {
    const meta = [...files.keys()].find(p => /^([^/]+\/)?\.intuicode\/project\.json$/.test(p));
    if (!meta) return false;
    const top = meta.slice(0, -'.intuicode/project.json'.length);
    const bytes = async (p) => { try { const get = files.get(top + p); return get ? await get() : null; } catch (_) { return null; } };
    const text = async (p) => { const b = await bytes(p); return b ? new TextDecoder().decode(b).replace(/\r\n?/g, '\n') : null; };
    let saved;
    try { saved = checkedProject(JSON.parse(await text('.intuicode/project.json'))); } catch (_) { saved = null; }
    if (!saved) return false;
    closeImport();
    replaceProject(saved, `Opened ${label}.`);
    let pictures = 0;
    for (const im of [...images()]) {
      const b = await bytes('images/' + im.name);
      if (b) { try { await keepImage(im.name, b); pictures++; } catch (_) { /* shown as missing */ } }
    }
    if (pictures) { renderImages(); if (webOn()) runWebsite(false); }
    // code changed since it was saved: a file kept as code takes it; sentences stay as they were saved
    compile();
    const stale = [], took = [];
    for (const s of project.sections) {
      const there = await text(fileName(s));
      if (there == null || there.trim() === codeOf(s).trim()) continue;
      if (isSentences(s)) stale.push(fileName(s)); else took.push([s, there]);
    }
    if (took.length) {
      const found = logOutside(took, [], `Found when ${label} was opened: files kept as code weren't what IntuaCode saved.`);
      try {
        for (const [s, there] of took) s.text = there;
        ta.value = activeSec().text; refreshAll(); if (mode === 'unity') unityShow(); else splitPlain(); save();
      } finally { logOutsideDone(found); }
    }
    if (stale.length) tLine(`${stale.join(', ')} ${stale.length > 1 ? 'were' : 'was'} changed after this was saved. The sentences are as they were saved, and make the code as it was then.`, 't-err');
    if (!desk.on) setUnsaved(false);   // the same as the .zip it came from
    return true;
  }
  /* A .zip: one Save made opens as it was saved; false for any other. */
  async function openSavedZip(bytes, label) {
    let list = null;
    try { list = OPENSPEC.unzip(bytes); } catch (_) { list = null; }
    return !!list && openSaved(new Map(list.map(f => [f.path, () => unzipped(f)])), label);
  }
  /* A file's bytes from unzip(): stored ones as they are, deflated ones inflated (null where the browser can't). */
  async function unzipped(f) {
    if (f.method === 0) return f.data;
    if (f.method !== 8 || typeof DecompressionStream === 'undefined' || f.size > 50e6) return null;
    return new Uint8Array(await new Response(new Blob([f.data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  }

  /* ------------------------------------------------------------------ */
  /* Backups: every 2 minutes, a copy of the project if it changed; the  */
  /* last 15 are kept (30 minutes). One list for this browser or app,   */
  /* whichever project each copy is of. In IndexedDB, as a project can  */
  /* be megabytes (localStorage holds about 5 MB in all).               */
  /* ------------------------------------------------------------------ */

  const BACKUP_EVERY = 2 * 60 * 1000, BACKUP_KEEP = 15;
  const backups = { due: false, db: null, last: null, chain: Promise.resolve() };
  // backups: { id, time, name, files, folder, images: [picture keys] }; copies: the project's JSON, by the same id
  function backupTx(mode, act) {
    backups.db = backups.db || new Promise((res, rej) => {
      const rq = indexedDB.open('intuicode-backups', 1);
      rq.onupgradeneeded = () => { rq.result.createObjectStore('backups', { keyPath: 'id', autoIncrement: true }); rq.result.createObjectStore('copies'); };
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
    });
    return backups.db.then(db => new Promise((res, rej) => {
      const tx = db.transaction(['backups', 'copies'], mode), rq = act(tx.objectStore('backups'), tx.objectStore('copies'));
      tx.oncomplete = () => res(rq && rq.result);
      tx.onerror = tx.onabort = () => rej(tx.error);
    }));
  }
  /* A copy of the project as it is now (as the browser keeps it), if it changed since the last one (force: even
   * if not). Never in the way: one that fails is tried again next time. -> a promise, done when it's kept. */
  function takeBackup(force) {
    if (!backups.due && !force) return backups.chain;
    let entry;
    try { entry = { time: Date.now(), name: project.name, files: project.sections.length, folder: desk.folder || null, images: (project.images || []).map(im => im.key), json: JSON.stringify(project) }; }
    catch (_) { return backups.chain; }
    backups.due = false;
    backups.chain = backups.chain.then(() => keepBackup(entry)).catch(() => { backups.due = true; });
    return backups.chain;
  }
  async function keepBackup({ json, ...meta }) {
    const ids = await backupTx('readonly', b => b.getAllKeys());
    if (backups.last == null && ids.length) backups.last = await backupTx('readonly', (b, c) => c.get(ids[ids.length - 1]));
    if (json === backups.last) return;   // the same as the newest copy
    await backupTx('readwrite', (b, c) => { const rq = b.add(meta); rq.onsuccess = () => c.put(json, rq.result); return rq; });
    backups.last = json;
    if (ids.length >= BACKUP_KEEP) {
      const old = IDBKeyRange.upperBound(ids[ids.length - BACKUP_KEEP]);
      await backupTx('readwrite', (b, c) => { b.delete(old); c.delete(old); });
    }
  }
  setInterval(() => takeBackup(), BACKUP_EVERY);

  const ago = (t) => {
    const min = Math.floor((Date.now() - t) / 60000), d = new Date(t);
    if (min < 1) return 'just now';
    if (min < 60) return `${min} min ago`;
    const hm = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return d.toDateString() === new Date().toDateString() ? `at ${hm}` : `on ${d.toLocaleDateString([], { day: 'numeric', month: 'short' })} at ${hm}`;
  };
  async function openBackups() {
    $('bkNote').textContent = '';
    $('bkList').innerHTML = '';
    $('bkModal').hidden = false;
    $('bkClose').focus();
    let list = null;
    try { list = await backupTx('readonly', b => b.getAll()); } catch (_) { list = null; }
    $('bkList').innerHTML = !list ? `<li class="bk-none">Backups can't be kept here: this ${desk.on ? 'app' : 'browser'}'s storage is off or full.</li>`
      : !list.length ? '<li class="bk-none">No copies yet. The first is kept 2 minutes after the project changes.</li>'
      : list.reverse().map(b => `<li class="bk-item"><span class="bk-when" title="${escHtml(new Date(b.time).toLocaleString())}">${ago(b.time)}</span>`
        + `<span class="bk-what"><b>${escHtml(b.name)}</b><small>${+b.files || 0} file${+b.files === 1 ? '' : 's'}</small></span>`
        + `<button type="button" class="btn small" data-restore="${+b.id}">Restore</button></li>`).join('');
  }
  function closeBackups() { $('bkModal').hidden = true; }
  /* Restoring keeps a copy of what's open first, so a restore can be undone from Backups too. */
  async function restoreBackup(id) {
    let meta = null, saved = null;
    try {
      meta = await backupTx('readonly', b => b.get(id));
      const json = await backupTx('readonly', (b, c) => c.get(id));
      saved = meta && json ? checkedProject(JSON.parse(json)) : null;
    } catch (_) { saved = null; }
    if (!saved) { $('bkNote').textContent = 'That copy could not be read.'; return; }
    activeSec().text = ta.value;
    await takeBackup(true);
    closeBackups();
    // in the desktop app, a copy made in the folder that's open goes back there; any other has no folder yet
    const here = desk.on && desk.folder && meta.folder === desk.folder ? desk.folder : null;
    replaceProject(saved, `Restored ${saved.name} as it was ${ago(meta.time)}.` + (desk.on && !here ? ' It isn\'t saved in a folder: press Save to keep it.' : ''), here);
    if (here) autosave();   // written to the folder, as any change is
    backups.due = false;   // it's a backup already
  }
  /* About and licence: the version, the licence in plain words, and the full texts that ship with the app. */
  const aboutTexts = {};
  async function aboutText(file) {
    if (aboutTexts[file] == null) {
      try { const r = await fetch(file, { cache: 'no-store' }); aboutTexts[file] = r.ok ? await r.text() : null; } catch (_) { aboutTexts[file] = null; }
    }
    return aboutTexts[file];
  }
  async function showAboutTab(which) {
    $('aboutTabLicence').setAttribute('aria-selected', String(which === 'licence'));
    $('aboutTabNotices').setAttribute('aria-selected', String(which === 'notices'));
    const file = which === 'licence' ? 'LICENSE' : 'THIRD-PARTY-NOTICES.md';
    const t = await aboutText(file);
    $('aboutText').textContent = t || `${file} isn't in this copy of IntuaCode. It's in the project's repository.`;
    $('aboutText').scrollTop = 0;
  }
  let versionOnce = null;
  function appVersion() {
    if (!versionOnce) versionOnce = (async () => {
      for (const f of ['about.json', 'package.json']) {   // the built app has about.json; the repository, package.json
        try { const r = await fetch(f, { cache: 'no-store' }); if (r.ok) return (await r.json()).version || null; } catch (_) { /* not there */ }
      }
      return null;
    })();
    return versionOnce;
  }
  async function openAbout() {
    $('aboutModal').hidden = false;
    $('aboutClose').focus();
    const version = await appVersion();
    $('aboutVersion').textContent = `IntuaCode${version ? ' ' + version : ''}${desk.on ? ', desktop app' : ''}. Code you can read is code you control.`;
    showAboutTab('licence');
  }
  const closeAbout = () => { $('aboutModal').hidden = true; };
  $('btnAbout').addEventListener('click', openAbout);
  $('aboutClose').addEventListener('click', closeAbout);
  $('aboutModal').addEventListener('click', (e) => { if (e.target.id === 'aboutModal') closeAbout(); });
  $('aboutModal').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeAbout(); } });
  $('aboutTabLicence').addEventListener('click', () => showAboutTab('licence'));
  $('aboutTabNotices').addEventListener('click', () => showAboutTab('notices'));

  /* ------------------------------------------------------------------ */
  /* Customise: IntuaCode's look, laid out as very simple code           */
  /* (lang/look.js). Only the values change: the seafoam ones are yours, */
  /* each checked, used as soon as it's right and kept for next time;    */
  /* the pink ones are fixed. A wrong value says why under its line.     */
  /* ------------------------------------------------------------------ */

  // (a property, not a variable: the look is checked at the top of the file, before this part has run)
  function textWidth(font, text) {
    const c = textWidth.canvas || (textWidth.canvas = document.createElement('canvas').getContext('2d'));
    c.font = font;
    return c.measureText(text).width;
  }
  // A font is on this computer when text in it isn't as wide as in the fallback, for one of three fallbacks; it's
  // fixed-width when ten i's are as wide as ten W's.
  function lookEnv() {
    const SAMPLE = 'mmmmmmmmmmlli1WW@#&';
    return {
      fontInstalled: (name) => ['monospace', 'serif', 'sans-serif'].some(g => textWidth(`40px "${name}", ${g}`, SAMPLE) !== textWidth(`40px ${g}`, SAMPLE)),
      fixedWidth: (name) => Math.abs(textWidth(`40px "${name}", monospace`, 'iiiiiiiiii') - textWidth(`40px "${name}", monospace`, 'WWWWWWWWWW')) < 0.5,
    };
  }
  // The look on the page: its variables and classes on <html> (only those that aren't IntuaCode's own), then, once
  // the editors are there, everything measured again (a new size or font moves every line).
  function putLook(redraw) {
    const html = document.documentElement, s = LOOK.styleOf(look);
    for (const v of LOOK.VARS) html.style.removeProperty(v);
    for (const [k, v] of Object.entries(s.vars)) html.style.setProperty(k, v);
    for (const c of LOOK.CLASSES) html.classList.toggle(c, s.classes.includes(c));
    if (redraw) { measure(); syncScroll(); placeTip(); if (mode === 'unity') uSync(); }
  }
  function saveLook() {
    const s = LOOK.stored(look);
    if (Object.keys(s).length) store.set(LOOK_KEY, s);
    else try { localStorage.removeItem(LOOK_KEY); } catch (_) { /* storage unavailable */ }
    const n = Object.keys(s).length;
    $('lookNote').textContent = n ? `${n} value${n === 1 ? '' : 's'} changed from IntuaCode's own, kept for next time.` : 'IntuaCode\'s own look.';
  }

  let lookVersion = '';
  const lookTok = (cls, text) => { const s = document.createElement('span'); if (cls) s.className = cls; s.textContent = text; return s; };
  function lookRow(n, cls) {
    const row = document.createElement('div'), num = lookTok('lk-n', n ? String(n) : ''), t = lookTok('lk-t', '');
    row.className = 'lk-l' + (cls ? ' ' + cls : '');
    num.setAttribute('aria-hidden', 'true');
    row.append(num, t);
    return [row, t];
  }
  const sizeLookInput = (i) => { i.style.width = `calc(${Math.max(2, i.value.length)}ch + 3px)`; };
  const lookShown = (key) => { const s = LOOK.SETTINGS.find(x => x.key === key); return s.kind === 'font' || s.kind === 'mono' ? `"${look[key]}"` : look[key]; };
  function paintSwatches() {
    for (const sw of $('lookCode').querySelectorAll('[data-sw]')) sw.style.background = LOOK.toHex(look[sw.dataset.sw]) || 'transparent';
  }
  let lookDrawing = false;
  function renderLook() {
    const box = $('lookCode');
    // (taking out a value being typed in fires its change: what's drawn now wins, as after Back to the defaults)
    lookDrawing = true;
    try { box.textContent = ''; } finally { lookDrawing = false; }
    let n = 0;
    for (const l of LOOK.lines(look, { version: lookVersion })) {
      const [row, t] = lookRow(++n);
      if (l.t === 'note') t.append(lookTok('lk-c', '-- ' + l.text));
      else if (l.t === 'open') { t.append(lookTok('lk-block', l.block), lookTok('lk-p', ' {')); if (l.note) t.append('  ', lookTok('lk-c', '-- ' + l.note)); }
      else if (l.t === 'close') t.append(lookTok('lk-p', '}'));
      else if (l.t === 'fixed') {
        const f = lookTok('lk-fixed', l.value);
        f.title = 'Fixed. ' + l.why;
        f.dataset.fixed = l.name;
        t.append(`  ${l.name} `, lookTok('lk-p', '='), ' ', f);
      } else if (l.t === 'set') {
        const quoted = l.kind === 'font' || l.kind === 'mono', i = document.createElement('input');
        i.className = 'lk-v';
        i.dataset.look = l.key;
        i.value = l.value;
        i.spellcheck = false;
        i.autocomplete = 'off';
        i.setAttribute('autocapitalize', 'off');
        i.setAttribute('aria-label', `${l.block}, ${l.name.toLowerCase()}`);
        sizeLookInput(i);
        t.append(`  ${l.name} `, lookTok('lk-p', '='), ' ');
        if (quoted) t.append(lookTok('lk-p', '"'));
        t.append(i);
        if (quoted) t.append(lookTok('lk-p', '"'));
        if (l.kind === 'colour') { const sw = lookTok('lk-sw', ''); sw.dataset.sw = l.key; sw.setAttribute('aria-hidden', 'true'); t.append(sw); }
        if (l.note) t.append('  ', lookTok('lk-c', '-- ' + l.note));
      }
      box.append(row);
    }
    paintSwatches();
  }
  // A value's problem goes on a line of its own under it, as a note; the look keeps the value it had.
  function lookProblem(i, problem) {
    const key = i.dataset.look, row = i.closest('.lk-l'), next = row.nextElementSibling;
    let err = next && next.classList.contains('lk-err') ? next : null;
    i.setAttribute('aria-invalid', String(!!problem));
    if (!problem) { if (err) err.remove(); i.removeAttribute('aria-describedby'); return; }
    if (!err) { [err] = lookRow(0, 'lk-err'); err.id = 'lookErr-' + key; row.after(err); }
    err.querySelector('.lk-t').textContent = `-- ✗ ${problem} Still using ${lookShown(key)}.`;
    i.setAttribute('aria-describedby', err.id);
  }
  let lookWait = null;
  // now: say a problem at once (Enter, leaving the value); otherwise after a pause, so half a word isn't told off
  function tryLook(i, now) {
    if (lookDrawing || !i.isConnected) return false;
    clearTimeout(lookWait);
    const key = i.dataset.look, r = LOOK.check(key, i.value, look, lookEnv());
    if (!r.ok) {
      if (now) lookProblem(i, r.problem); else lookWait = setTimeout(() => lookProblem(i, r.problem), 700);
      return false;
    }
    lookProblem(i, null);
    if (look[key] !== r.value) {
      look[key] = r.value;
      saveLook();
      putLook(true);
      paintSwatches();
    }
    return true;
  }
  async function openLook() {
    setFileMenu(false);
    renderLook();
    saveLook();
    $('lookModal').hidden = false;
    const first = $('lookCode').querySelector('.lk-v');
    $('lookCode').scrollTop = 0;
    if (first) first.focus({ preventScroll: true });
    const v = await appVersion();
    const f = $('lookCode').querySelector('[data-fixed="Version"]');
    if (v) { lookVersion = v; if (f) f.textContent = v; }
  }
  const closeLook = () => { clearTimeout(lookWait); $('lookModal').hidden = true; };
  if (LOOK) {
    $('btnLook').addEventListener('click', openLook);
    $('lookClose').addEventListener('click', closeLook);
    $('lookModal').addEventListener('click', (e) => { if (e.target.id === 'lookModal') closeLook(); });
    $('lookModal').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); closeLook(); } });
    $('lookCode').addEventListener('input', (e) => { const i = e.target.closest('.lk-v'); if (i) { sizeLookInput(i); tryLook(i, false); } });
    $('lookCode').addEventListener('change', (e) => { const i = e.target.closest('.lk-v'); if (i) tryLook(i, true); });
    $('lookCode').addEventListener('keydown', (e) => {
      const i = e.target.closest('.lk-v');
      if (!i || e.key !== 'Enter') return;
      e.preventDefault();
      if (!tryLook(i, true)) return;
      const all = [...$('lookCode').querySelectorAll('.lk-v')], next = all[all.indexOf(i) + (e.shiftKey ? -1 : 1)];
      if (next) { next.focus(); next.select(); }
    });
    $('lookReset').addEventListener('click', () => {
      look = Object.assign({}, LOOK.DEFAULTS);
      putLook(true);
      renderLook();
      saveLook();
      $('lookNote').textContent = 'Back to IntuaCode\'s own look.';
    });
  } else $('btnLook').hidden = true;

  $('btnBackups').addEventListener('click', openBackups);
  $('bkClose').addEventListener('click', closeBackups);
  $('bkModal').addEventListener('click', (e) => {
    if (e.target.id === 'bkModal') return closeBackups();
    const r = e.target.closest('[data-restore]');
    if (r) restoreBackup(+r.dataset.restore);
  });

  /* Leaving: the latest changes go in Backups (as far as the page gets), and a browser asks first if there are
   * changes since the last Save (in its own words). */
  window.addEventListener('beforeunload', (e) => {
    takeBackup();
    if (desk.on || !unsavedWork) return;
    e.preventDefault();
    e.returnValue = '';
  });
  window.addEventListener('pagehide', () => takeBackup());

  /* Closing the desktop app's window with changes since the last Save: the desktop layer holds the close and
   * asks here (ask-to-close). Whatever the answer, the latest changes go in Backups first. */
  function askToClose() {
    if (!unsavedWork) return closeWindow();
    $('closeModal').hidden = false;
    $('closeSave').focus();
  }
  async function closeWindow() {
    $('closeModal').hidden = true;
    await Promise.race([takeBackup(), new Promise(r => setTimeout(r, 2000))]);
    try { await invoke('close_window'); } catch (e) { tLine('The window could not close: ' + e, 't-err'); }
  }
  const keepOpen = () => { $('closeModal').hidden = true; };
  $('closeSave').addEventListener('click', async () => {
    keepOpen();
    await saveProject();
    if (!unsavedWork) closeWindow();   // (the Save window closed, or it couldn't save: the window stays)
  });
  $('closeDiscard').addEventListener('click', closeWindow);
  $('closeCancel').addEventListener('click', keepOpen);
  $('closeModal').addEventListener('click', (e) => { if (e.target.id === 'closeModal') keepOpen(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('closeModal').hidden) { e.stopPropagation(); keepOpen(); }
    else if (!$('bkModal').hidden) { e.stopPropagation(); closeBackups(); }
  }, true);

  $('btnSave').hidden = false;
  if (!desk.on) $('btnSave').title = 'Download the project as a .zip (Import code opens it again)';
  $('btnSave').addEventListener('click', manualSave);

  /* Code changed outside IntuaCode ([[sec, the code on disk]]), read in: a file of code (or code lines) as it is now, a
     file of sentences rebuilt from the code; then the change log goes on from there (logOutsideDone, with `found`, the
     entry logOutside made). Each file is then as it is on disk, as far as IntuaCode knows. */
  async function readInOutside(folder, changed, read, found) {
    try {
      // a Vite app's files, and TypeScript, come back as their exact lines, as when the folder was first opened
      const asCode = (s) => s.lang === 'ts' || s.lang === 'tsx' || (PRJ.devServerOf(project) && UNITY && UNITY.LANGS.includes(s.lang) && s.lang !== 'python');
      for (const [s, onDisk] of changed) {
        if (!isSentences(s)) { s.text = onDisk; tLine(`${fileName(s)} was changed outside IntuaCode: it's shown as it is now.`, 't-sys'); continue; }
        if (asCode(s)) { s.text = UNITY.toFile(s.lang, onDisk.replace(/\n+$/, '').split('\n'), []) + '\n'; tLine(`${fileName(s)} was changed outside IntuaCode, so it's shown as its code is now, line for line (Translate turns any part into sentences).`, 't-sys'); continue; }
        if (secLang(s) !== 'python') {
          const res = await rebuildSection(folder, s, read);
          if (res && res.ok) { s.text = res.text; tLine(`${fileName(s)} was changed outside IntuaCode, so its sentences were rebuilt from the code.${res.exact ? ' ✓ Checked exact.' : ' ' + res.reason}`, res.exact ? 't-sys' : 't-err'); }
          else tLine(`${fileName(s)} was changed outside IntuaCode and couldn't be turned back into sentences${res && res.error ? ': ' + res.error : ''}. The sentences may be out of date: Unity shows its code as it was.`, 't-err');
          continue;
        }
        const res = await sentencesFor(onDisk);
        if (res) { s.text = res.text; tLine(`${fileName(s)} was changed outside IntuaCode, so its sentences were rebuilt from the code.${res.exact ? ' ✓ Checked exact.' : ''}`, 't-sys'); }
      }
      if (changed.length) {
        ta.value = activeSec().text; refreshAll();
        if (mode === 'write') splitPlain();
        else if (changed.some(([s]) => s.id === project.active)) unityShow();   // Unity shows the open file as it is now
      }
    } finally { if (changed.length) logOutsideDone(found); }
    for (const [s, lf] of changed) { const k = folder + '|' + fileName(s); written.set(k, { ...(written.get(k) || {}), text: lf }); }
  }

  /* Open a folder in Split Mode. Code on disk wins over saved sentences if they disagree. */
  async function openFolderWrite() {
    const folder = await pickFolder('Open a project folder');
    if (!folder) return;
    const read = async (name) => { try { return await invoke('read_text', { path: join(folder, name) }); } catch (_) { return null; } };
    const meta = await read('.intuicode/project.json');
    if (meta) {
      let saved;
      try { saved = checkedProject(JSON.parse(meta)); } catch (_) { saved = null; }
      if (saved) {
        replaceProject(saved, `Opened ${baseName(folder)}.`, folder);
        if (images().length) await readImages(folder);
        // ticks your AI made in Hand to my AI's tasks.md come back to the map
        const tasksMd = project.plan && project.plan.steps.length ? await read(`openspec/changes/${OPENSPEC.changeName(project.name)}/tasks.md`) : null;
        const ticks = tasksMd ? takeTicks(tasksMd, `openspec/changes/${OPENSPEC.changeName(project.name)}/tasks.md`, true) : '';
        // did anyone change the code outside IntuaCode?
        compile();
        const changed = [];
        for (const s of project.sections) {
          const onDisk = await read(fileName(s));
          if (onDisk == null) continue;
          const lf = onDisk.replace(/\r\n/g, '\n'), same = lf.trim() === codeOf(s).trim();
          // (each file keeps its own line endings, and how it ends, when it's written again)
          written.set(folder + '|' + fileName(s), { text: same ? codeOf(s) : null, crlf: onDisk.includes('\r\n'), end: lf.match(/\n*$/)[0] });
          if (!same) changed.push([s, lf]);
        }
        noteOutsideChanges(changed);   // before the new code is read in: was anything INTENT.md says is yours changed?
        // the change log: what's on disk against what IntuaCode wrote, with what's known of who changed it
        const evidence = [];
        if (tasksMd != null) evidence.push(`This project was handed to an AI: Hand to my AI's files are in openspec/changes/${OPENSPEC.changeName(project.name)}/.`);
        if (/^Took /.test(ticks)) evidence.push(ticks.split('. ')[0].replace(/\.$/, '') + ': your AI ticked them.');
        const found = logOutside(changed, evidence);
        await readInOutside(folder, changed, read, found);
        sayIntentOnOpen();
        showFolder();
        return;
      }
    }
    const pkg = await read('package.json');
    if (pkg != null && PRJ.devServerOf({ sections: [{ path: 'package.json', text: pkg }] })) return openDevFolder(folder, read);
    const main = await read('main.py');
    if (main == null) {
      // web pages, C++ and Arduino sketches become sentences too
      const files = await invoke('read_folder', { path: folder });
      const top = baseName(folder);
      const at = (n) => files.find(f => f.name === `${top}/${n}`);
      const sketch = at(`${top}.ino`) || files.find(f => /\.ino$/i.test(f.name) && f.name.split('/').length === 2);
      const pick = sketch || at('main.cpp') || at('index.html') || files.find(f => /\.cpp$/i.test(f.name) && /\bint\s+main\s*\(/.test(f.source)) || files.find(f => /\.html?$/i.test(f.name));
      if (pick) {
        let out = null;
        try { out = await codeToProject(pick, files, top); } catch (e) { tLine('Could not turn this code into sentences: ' + e.message, 't-err'); }
        if (out) {
          // Only work in the folder itself when saving writes the same files back, unchanged.
          const same = out.exact && ((out.project.kind === 'arduino' && pick.name === `${top}/${top}.ino`) || (out.project.kind === 'cpp' && pick.name === `${top}/main.cpp`)
            || (out.project.kind === 'website' && pick.name === `${top}/index.html` && out.results.length === 1 + !!at('style.css') + !!at('script.js') && !files.some(f => /\.css$/i.test(f.name) && f.name !== `${top}/style.css`) && !files.some(f => /\.js$/i.test(f.name) && f.name !== `${top}/script.js`)));
          replaceProject(out.project, same ? `Opened ${top} and turned its code into sentences.` : `Opened ${top}'s code as sentences in a new, unsaved project (the folder itself is left as it is, because saving would lay it out differently). Press Save to keep it.`, same ? folder : null);
          reportConversion(out.results);
          return;
        }
      }
    }
    if (main != null) {
      const settings = await read('settings.py'), tools = await read('tools.py');
      const structured = settings != null && tools != null;
      const sections = [];
      for (const [file, src] of structured ? [['settings', settings], ['tools', tools], ['main', main]] : [['main', main]]) {
        const res = await sentencesFor(src);
        sections.push({ id: file, file, text: res ? res.text : src.split('\n').map(l => 'python: ' + l).join('\n') });
      }
      replaceProject({ version: 1, lang: 'python', kind: 'python', name: slug(baseName(folder)), sections, active: 'main' }, `Opened ${baseName(folder)} and turned its Python into sentences.`, folder);
      return;
    }
    const files = await invoke('read_folder', { path: folder });
    if (files.some(f => /\.(py|jsx?|tsx?|html?|css|cpp|cc|h|hpp|ino)$/i.test(f.name))) {
      tLine(`${baseName(folder)} isn't an IntuaCode project yet: its code comes in as a new, unsaved project (the folder is left as it is). Press Save to keep it.`, 't-sys');
      desk.readFolder = folder;
      return importProject(files, '');
    }
    desk.folder = folder;
    await saveProject('quiet');
    tLine(`${baseName(folder)} was empty, so the current project was saved into it.`, 't-sys');
  }

  /* A Vite app's folder (React, and Lovable's projects), opened in place: its packages and dev server are there.
   * Every file comes in as its exact lines, the page too (the dev server fills that in), so saving writes back only
   * the files you change; Translate turns any part into sentences. If saving would change a file (a name IntuaCode
   * can't write, say), the folder is left as it is and the code comes in as a new, unsaved project. */
  async function openDevFolder(folder, read) {
    const top = baseName(folder);
    let files;
    try { files = await invoke('read_folder', { path: folder }); } catch (e) { tLine('Could not read the folder: ' + e, 't-err'); return; }
    importTop = top;
    const { sections, notes } = await importSections(files, new Set(), true);
    if (!sections.length) { tLine('No code files were found there.', 't-err'); return; }
    const first = sections.find(s => /^src\/(?:main|index)\.[jt]sx?$/i.test(s.path)) || sections.find(s => s.path === 'index.html') || sections[0];
    const next = { version: 2, lang: 'python', name: slug(top) || 'app', sections, active: first.id, start: (sections.find(s => s.path === 'index.html') || first).id };
    replaceProject(next, '', folder);
    compile();
    // the same files back, each as it is on disk (line endings and how it ends aside: those are kept)
    const off = [];
    for (const s of project.sections) {
      const disk = files.some(f => shortPath(f.name) === s.path) ? await read(s.path) : null;
      const lf = disk == null ? null : disk.replace(/\r\n/g, '\n');
      if (lf == null || lf.replace(/\n+$/, '') !== codeOf(s).replace(/\n+$/, '')) { off.push(s.path); continue; }
      written.set(folder + '|' + s.path, { text: codeOf(s), crlf: disk.includes('\r\n'), end: lf.match(/\n*$/)[0] });
    }
    const count = `${project.sections.length} file${project.sections.length > 1 ? 's' : ''}`;
    if (off.length) {
      desk.folder = null; desk.dirty = true; desk.readFolder = folder;
      setUnsaved(true); showFolder();
      tLine(`Opened ${top}'s code (${count}) in a new, unsaved project: the folder itself is left as it is, because saving would change ${off.slice(0, 3).join(', ')}${off.length > 3 ? ` and ${off.length - 3} more` : ''}. Press Save to keep a copy.`, 't-sys');
    } else {
      tLine(`Opened ${top}, a Vite app, in its own folder: ${count}, each as its exact lines (Translate turns any part into sentences). Saving writes back only the files you change. Run starts its dev server.`, 't-sys');
    }
    for (const n of notes) tLine('Note: ' + n, 't-sys');
  }

  /* Import a folder's code (the desktop app's own folder picker). */
  async function importFolder() {
    const folder = await pickFolder('Import a folder of code');
    if (!folder) return;
    closeImport();
    tLine(`Reading ${folder}…`, 't-sys');
    try {
      const files = await invoke('read_folder', { path: folder });
      desk.readFolder = folder;
      importProject(files, files.length >= 400 ? 'Only the first 400 files were read.' : '');
    } catch (e) { tLine('Could not read the folder: ' + e, 't-err'); }
  }

  /* Files and folders dropped on the window. The window takes a drop before the page sees it, so it
     arrives here as paths, which the desktop layer lets the window read (and only those). */
  async function openDropped(paths) {
    $('impCard').classList.remove('dropping');
    if (paths.length === 1 && /\.zip$/i.test(paths[0])) {
      closeImport();
      try {
        const bytes = fromB64(await invoke('read_bytes', { path: paths[0] }));
        if (await openSavedZip(bytes, baseName(paths[0]))) return;
        const R = await Runner.reader((s) => setStatus(s));
        importProject(R.readZip(bytes), '');
      } catch (e) { tLine('That .zip could not be opened: ' + (e.message || e), 't-err'); }
      return;
    }
    const files = [];
    let folders = 0, skipped = 0;
    for (const path of paths) {
      try {
        files.push(...await invoke('read_folder', { path }));
        folders++;
        desk.readFolder = path;
        continue;
      } catch (_) { /* not a folder: a file */ }
      const name = baseName(path), kind = keepPath(name);
      if (!kind) { skipped++; continue; }
      if (kind === 'secret') { files.push({ name, source: '' }); continue; }   // (secrets are never read)
      try { files.push({ name, source: (await invoke('read_text', { path })).replace(/\r\n?/g, '\n') }); } catch (_) { skipped++; }
    }
    closeImport();
    if (!files.length) { tLine(`Nothing to import there: IntuaCode takes code files, folders of them and .zip files.`, 't-err'); return; }
    const note = skipped ? `Skipped ${skipped} file${skipped > 1 ? 's' : ''} that ${skipped > 1 ? 'aren\'t' : 'isn\'t'} code.` : '';
    if (folders) importProject(files, note); else { addFiles(files); if (note) tLine(note, 't-sys'); }
  }

  /* A website, C++ or Arduino file changed on disk: its sentences again, from the code. */
  async function rebuildSection(folder, s, read) {
    try {
      const C = window.IntuiConvert;
      const env = await convertEnv();
      const src = await read(fileName(s));
      if (s.file === 'program' || s.file === 'sketch') return C.toSentences(s.file === 'sketch' ? 'arduino' : 'cpp', src, env);
      const page = (await read('index.html')) || '';
      if (s.file === 'structure') return C.toSentences('html', src, { ...env, pulled: ['style.css', 'script.js'] });
      const info = C.pageInfo(env.parse, page);
      return C.toSentences(s.file === 'styling' ? 'css' : 'js', src, { ...env, ids: info.ids, groups: info.groups });
    } catch (e) { return { ok: false, error: e.message }; }
  }

  async function sentencesFor(src) {
    try {
      const out = checkedSentences(await Runner.reader((s) => setStatus(s)), src);
      return out.ok ? { text: out.text, exact: !!out.check.same } : null;
    } catch (e) { tLine('Could not read the Python: ' + e.message, 't-err'); return null; }
  }

  /* Running with the computer's own Python, and shell commands. */
  function setRunning(on, label) {
    $('btnStop').hidden = !on;
    termPrompt.textContent = on ? (label || 'input ›') : '❯';
    termPrompt.classList.toggle('asking', on);
    termIn.classList.toggle('asking', on);
    termIn.placeholder = on ? 'type input for the program and press Enter' : 'type help, run, $ a command, or any sentence or Python';
  }
  async function runDesktopPython() {
    const dir = desk.folder || await invoke('scratch_folder');
    try { for (const s of project.sections) await invoke('write_text', { path: join(dir, fileName(s)), content: codeOf(s) }); await writeImages(dir); }
    catch (e) { tLine('Could not write the program files: ' + e, 't-err'); return; }
    try { desk.venv = await invoke('find_venv', { cwd: dir }); } catch (_) { desk.venv = null; }
    const id = desk.nextId++;
    desk.proc = { id, kind: 'python', err: '' };
    const start = startSec().lang === 'python' ? startSec().path : 'main.py';
    tLine(`▶ Running ${start} with ${desk.venv ? `the project's own Python (${desk.venv})` : `Python ${desk.python[1]} (installed on this computer)`}${desk.folder ? '' : ', from a temporary folder: press Save to keep the project'}`, 't-sys');
    setRunning(true);
    termIn.focus({ preventScroll: true });
    try { await invoke('run_program', { id, program: desk.python[0], args: ['-u', start], cwd: dir }); }
    catch (e) { tLine(String(e), 't-err'); desk.proc = null; setRunning(false); }
  }
  async function runDesktopCpp() {
    const dir = desk.folder || await invoke('scratch_folder');
    const win = /Win/i.test(navigator.userAgent);
    // every C++ file (headers too, and files kept as code), then the start file is compiled with the project's
    // other .cpp files: a program of several files is built as one
    const main = startSec().lang === 'cpp' ? startSec() : project.sections.find(s => s.lang === 'cpp');
    const cppFiles = project.sections.filter(x => x.lang === 'cpp' || (x.lang === 'c' && /\.(?:h|hh|hpp|hxx|cpp|cc|cxx)$/i.test(x.path || '')));
    try { for (const s of cppFiles) await invoke('write_text', { path: join(dir, s.path), content: s.lang === 'cpp' ? codeOf(s) : s.text }); }
    catch (e) { tLine('Could not write the C++ files: ' + e, 't-err'); return; }
    const others = cppFiles.filter(s => s !== main && /\.(?:cpp|cc|cxx)$/i.test(s.path || '')).map(s => s.path);
    // the built program goes in .intuicode/build, not among your files
    const exe = '.intuicode/build/intuicode-program' + (win ? '.exe' : '');
    try { await invoke('write_text', { path: join(dir, '.intuicode/build/.gitignore'), content: '*\n' }); } catch (_) { /* compiling says why */ }
    const id = desk.nextId++;
    desk.proc = { id, kind: 'compile', err: '', out: '', dir, exe, source: main.path, sec: main.id, others: cppFiles.filter(s => s !== main && s.lang === 'cpp') };
    const msvc = desk.cpp[0] === 'msvc';
    tLine(`▶ Compiling ${[main.path, ...others].join(', ')} with ${msvc ? desk.cpp[1] : desk.cpp[0]}…${msvc ? ' (Visual Studio takes a few seconds to start.)' : ''}`, 't-sys');
    setRunning(true, 'compiling…');
    try { await invoke('compile_cpp', { id, source: main.path, sources: others, output: exe, cwd: dir }); }
    catch (e) { tLine(String(e), 't-err'); desk.proc = null; setRunning(false); }
  }
  /* Compiler complaints that need a word about the board, not the code. */
  const COMPILER_HINTS = [
    [/'LED_BUILTIN' was not declared/, 'Not every board has a built-in light called LED_BUILTIN (most ESP32 boards don\'t). Use the pin number of a light on your board, like "set led to 2", or wire an LED to a pin and use that pin.'],
  ];
  /* Compiler messages -> the sentence they came from. g++/clang++: main.cpp:12:5: error: …   Visual Studio: main.cpp(12): error C2065: … */
  function compilerErrors(err, file = 'main.cpp', secId = 'program') {
    const res = secResult(secId);
    const sec = project.sections.find(x => x.id === secId);
    const f = file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`(?:^|[\\/\\s])${f}(?::(\\d+):\\d+:\\s*(?:fatal )?error:|\\((\\d+)(?:,\\d+)?\\)\\s*:\\s*(?:fatal )?error\\s*(?:C\\d+)?\\s*:)\\s*(.*)`, 'gm');
    let shown = 0;
    for (const m of err.matchAll(re)) {
      const n = +(m[1] || m[2]);
      const o = res && res.lines[n - 1];
      const line = o && o.src >= 0 ? o.src : null;
      tLine(`✕ The compiler says: ${m[3]}`, 't-err');
      const hint = COMPILER_HINTS.find(([re]) => re.test(m[3]));
      if (hint) tLine('  ' + hint[1], 't-sys');
      if (line != null && sec && sec.text.split('\n')[line].trim()) pointAt(secId, line, `The compiler says: ${m[3]}`, true);
      if (++shown >= 5) break;
    }
    if (!shown && /\S/.test(err)) tLine('The compiler\'s own words are above.', 't-sys');
  }

  /* Arduino: check the sketch with arduino-cli, upload it to a connected board, then show what it sends. */
  async function runDesktopArduino() {
    const capture = async (args) => { try { const [code, out, err] = await invoke('run_capture', { program: desk.arduino[0], args, cwd: null }); return { code, out, err }; } catch (e) { return { code: -1, out: '', err: String(e) }; } };
    let dir = desk.folder;
    if (!dir) dir = join(await invoke('scratch_folder'), slug(project.name) || 'sketch');
    const name = baseName(dir);
    // the sketch is named after its folder; other .ino files are more tabs of the same sketch
    const sk = startSec().lang === 'arduino' ? startSec() : project.sections.find(s => s.lang === 'arduino');
    try {
      await invoke('write_text', { path: join(dir, name + '.ino'), content: codeOf(sk) });
      for (const s of project.sections.filter(x => x.lang === 'arduino' && x !== sk)) await invoke('write_text', { path: join(dir, s.path), content: codeOf(s) });
    }
    catch (e) { tLine('Could not write the sketch: ' + e, 't-err'); return; }
    setRunning(true, 'checking…');
    tLine('Looking for a connected board…', 't-sys');
    const list = await capture(['board', 'list', '--format', 'json']);
    let port = null, fqbn = null, boardName = null, unnamed = null;
    try {
      const data = JSON.parse(list.out || '[]');
      const ports = Array.isArray(data) ? data : data.detected_ports || [];
      for (const p of ports) {
        const b = (p.matching_boards || p.boards || [])[0];
        const where = p.port || p;
        if (b && b.fqbn) { port = where.address; fqbn = b.fqbn; boardName = b.name; break; }
        // a USB device arduino-cli can't name: a board with a USB-serial chip (built-in serial ports have no USB id)
        if (!unnamed && where.protocol === 'serial' && where.properties && where.properties.vid) unnamed = where.address;
      }
    } catch (_) { /* no boards listed */ }
    if (!port && unnamed && project.board) { port = unnamed; fqbn = project.board; }
    fqbn = fqbn || project.board || 'arduino:avr:uno';
    if (port) tLine(`Found ${boardName || fqbn} on ${port}.`, 't-sys');
    else if (unnamed) tLine(`There is a board on ${unnamed}, but it doesn't say which kind it is (boards with a USB-serial chip, like many ESP32 boards, don't). Type board esp32 (or uno, nano, mega, or arduino-cli's full name for it) and press Run again to upload to it. For now the sketch is only checked, for ${fqbn}.`, 't-sys');
    else tLine(`No board is plugged in, so the sketch will only be checked (for ${project.board ? fqbn : 'an Arduino Uno'}). Plug one in by USB and press Run again to upload it.`, 't-sys');
    const id = desk.nextId++;
    desk.proc = { id, kind: 'ino-compile', err: '', out: '', dir, name, port, fqbn, sec: sk.id };
    tLine(`▶ Checking the sketch (arduino-cli compile, ${fqbn})…`, 't-sys');
    try { await invoke('run_program', { id, program: desk.arduino[0], args: ['compile', '--fqbn', fqbn, dir], cwd: dir }); }
    catch (e) { tLine(String(e), 't-err'); desk.proc = null; setRunning(false); }
  }
  function arduinoNext(p, code) {
    const all = p.err + '\n' + p.out;
    if (p.kind === 'ino-compile') {
      if (code !== 0) {
        if (/platform not installed|Platform '[^']+' not found|No platforms installed|unknown package/i.test(all)) {
          const core = p.fqbn.split(':').slice(0, 2).join(':');
          // Espressif's ESP32 boards come from their own list, not Arduino's
          const extra = core === 'esp32:esp32' ? ' --additional-urls https://espressif.github.io/arduino-esp32/package_esp32_index.json' : '';
          const cli = /\s/.test(desk.arduino[0]) ? `"${desk.arduino[0]}"` : desk.arduino[0];
          tLine(`The board support for ${core} isn't installed yet. Type this in the terminal (it downloads it once):`, 't-err');
          if (extra) tLine(`  $ ${cli} core update-index${extra}`, 't-help');
          tLine(`  $ ${cli} core install ${core}${extra}`, 't-help');
          return;
        }
        compilerErrors(all, p.name + '.ino', p.sec);
        tLine('■ The sketch could not be checked.', 't-sys');
        return;
      }
      tLine('✓ The sketch builds.', 't-ok');
      if (!p.port) return;
      const id = desk.nextId++;
      desk.proc = { ...p, id, kind: 'ino-upload', err: '', out: '' };
      tLine(`▶ Uploading to the board on ${p.port}…`, 't-sys');
      setRunning(true, 'uploading…');
      invoke('run_program', { id, program: desk.arduino[0], args: ['upload', '-p', p.port, '--fqbn', p.fqbn, p.dir], cwd: p.dir }).catch((e) => { tLine(String(e), 't-err'); desk.proc = null; setRunning(false); });
      return;
    }
    if (p.kind === 'ino-upload') {
      if (code !== 0) {
        tLine('■ The upload didn\'t work. Check the USB cable, close any other program using the board (like the Arduino IDE\'s serial monitor), and try again.', 't-err');
        // a board's port belongs to the dialout group (uucp on Arch), which new accounts aren't in
        if (desk.linux && /permission denied/i.test(all)) tLine(`On Linux, using ${p.port} needs permission, once: type $ sudo usermod -aG dialout $USER (on Arch Linux, uucp instead of dialout), then log out and back in.`, 't-sys');
        return;
      }
      tLine('✓ Uploaded: the sketch is running on the board.', 't-ok');
      const baud = (codeOf(project.sections.find(s => s.id === p.sec) || startSec()).match(/Serial\.begin\((\d+)\)/) || [])[1];
      if (!baud) return;
      const id = desk.nextId++;
      desk.proc = { ...p, id, kind: 'monitor', err: '', out: '' };
      tLine(`▶ Showing what the board sends (serial monitor at ${baud}). Press Stop to close it.`, 't-sys');
      setRunning(true, 'board ›');
      invoke('run_program', { id, program: desk.arduino[0], args: ['monitor', '-p', p.port, '--config', `baudrate=${baud}`], cwd: p.dir }).catch((e) => { tLine(String(e), 't-err'); desk.proc = null; setRunning(false); });
    }
  }

  /* ---------- A project's own dev server (a React app: Vite) ----------
   * Run on a Vite project (PRJ.devServerOf) saves it, then starts its "dev" script with npm on a free port of this
   * computer, and the Preview shows it through the desktop layer's relay (preview_relay), which puts IntuaCode's
   * helper in each page and reports each other site the app reaches (listed in the terminal, never blocked). The
   * project's own packages build it (node_modules, from npm install), exactly as outside IntuaCode; each change is
   * saved a moment after it's made (autosave), and the dev server shows it. The browser version doesn't run these. */
  /* The browser version: a Vite app built in the page by esbuild (WebAssembly, vendor/esbuild, loaded the first
   * time it's needed), with its packages from esm.sh, and shown in the Preview (lang/bundle.js). Each change
   * builds it again; a build that a newer one overtakes is dropped. */
  let esbuildReady = null, viteSeq = 0;
  function loadEsbuild() {
    esbuildReady ||= new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = 'vendor/esbuild/esbuild.js';
      s.onload = ok;
      s.onerror = () => no(new Error('The builder (vendor/esbuild) isn\'t here: npm run vendor makes it.'));
      document.head.appendChild(s);
    }).then(() => window.esbuild.initialize({ wasmURL: 'vendor/esbuild/esbuild.wasm' })).then(() => window.esbuild)
      .catch((e) => { esbuildReady = null; throw e; });
    return esbuildReady;
  }
  async function viteInBrowser(announce) {
    const seq = ++viteSeq;
    if (announce) tLine('▶ Building the app here in the page (with esbuild). Its packages (React and the rest) load from esm.sh, so the Preview needs the internet. The desktop app runs it on its own dev server instead.', 't-sys');
    let esbuild;
    try { esbuild = await loadEsbuild(); } catch (e) { tLine(String(e.message || e), 't-err'); return; }
    const files = {};
    for (const s of project.sections) if (s.path) files[s.path] = codeOf(s);
    let r;
    try { r = await window.IntuiBundle.viteApp(files, esbuild); } catch (e) { r = { html: null, errors: [String(e.message || e)], warnings: [] }; }
    if (seq !== viteSeq) return;
    if (announce) for (const w of r.warnings) tLine(w, 't-sys');
    if (!r.html) {
      for (const e of r.errors.slice(0, 5)) tLine('✕ ' + e, 't-err');
      showPreviewPage(`<!doctype html><meta charset="utf-8"><body style="font:15px/1.5 system-ui,sans-serif;color:#666;padding:24px;max-width:36em">The app couldn't be built: ${r.errors[0].replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</body>`, !!announce);
      return;
    }
    showPreviewPage(r.html, !!announce);
  }
  const dev = { folder: null, port: 0, relay: 0, hosts: new Set() };
  const devOn = () => !!(desk.proc && desk.proc.kind === 'dev' && dev.folder === desk.folder);
  async function runDev(how) {
    // the browser version can't start a dev server: it builds the app in the page instead (see viteInBrowser)
    if (!desk.on) { showBottom('preview'); return viteInBrowser(true); }
    if (!desk.folder) { tLine('A Vite app runs from its own folder, where its packages are: open that folder with Menu → Open folder, then press Run. (A copy saved elsewhere needs $ npm install there first.)', 't-sys'); return; }
    const folder = desk.folder;
    await saveProject('quiet');
    showBottom('preview');
    if (devOn()) { $('preview').src = `http://127.0.0.1:${dev.relay}/`; tLine('▶ Preview reloaded. The dev server shows each change once it is saved.', 't-sys'); return; }
    if (desk.proc) { tLine('Something is still running in the terminal: press Stop first, then Run.', 't-err'); return; }
    // (Vite itself among the installed packages says npm install has been run)
    try { await invoke('read_text', { path: join(folder, 'node_modules/vite/package.json') }); }
    catch (_) { tLine('This project\'s packages (React, Vite and the rest) aren\'t installed in its folder yet. Install them once: type $ npm install (it needs Node.js, from nodejs.org). Then press Run.', 't-sys'); return; }
    let port, relay;
    try { port = await invoke('free_port'); relay = await invoke('preview_relay', { target: port, helper: previewHelper() }); }
    catch (e) { tLine(`The preview's local address couldn't be opened: ${e}`, 't-err'); return; }
    Object.assign(dev, { folder, port, relay, hosts: new Set() });
    const id = desk.nextId++;
    desk.proc = { id, kind: 'dev', err: '', out: '' };
    const command = `npm run ${how.script} -- --host 127.0.0.1 --port ${port} --strictPort`;
    tLine(`$ ${command}`, 't-cmd');
    tLine(`▶ Starting the project's own dev server (Vite). The Preview shows it once it's ready, and each change once it's saved. Other sites the app reaches are listed here.`, 't-sys');
    setRunning(true, 'dev server ›');
    try { await invoke('run_shell', { id, command, cwd: folder }); }
    catch (e) { tLine(String(e), 't-err'); desk.proc = null; setRunning(false); return; }
    site.mode = 'dev';
    setFrame('site');
    $('preview').src = `http://127.0.0.1:${relay}/`;
    const bar = $('pvAddr');
    bar.innerHTML = `<span class="pv-tag">Dev server</span><code class="pv-url">${escHtml(`http://127.0.0.1:${relay}/`)}</code><span class="pv-note">the project's own Vite, on this computer only</span>`;
    bar.title = 'IntuaCode runs the project\'s npm run dev and shows it here through its own local address, which lists in the terminal each other site the app reaches (nothing is blocked). Project Link needs pages IntuaCode writes, so it doesn\'t work on a dev server\'s pages.';
    bar.hidden = false;
  }

  async function runShell(command) {   // (while a program runs, what is typed goes to it instead)
    const dir = desk.folder || desk.readFolder || await invoke('scratch_folder');
    const id = desk.nextId++;
    desk.proc = { id, kind: 'shell', err: '' };
    tLine(`$ ${command}`, 't-cmd');
    setRunning(true, 'input ›');
    try { await invoke('run_shell', { id, command, cwd: dir }); }
    catch (e) { tLine(String(e), 't-err'); desk.proc = null; setRunning(false); }
  }
  function pythonTraceback(err) {
    const frames = [...err.matchAll(/File "([^"]+)", line (\d+)/g)].map(m => ({ file: baseName(m[1]), line: +m[2] })).filter(f => project.sections.some(s => fileName(s) === f.file));
    const last = err.trim().split('\n').pop() || '';
    const m = last.match(/^(\w+(?:Error|Exception|Exit|Interrupt)):?\s*(.*)$/);
    if (m && m[1] !== 'SystemExit') { const f = friendly(m[1], m[2]); if (f) tLine('✕ ' + f, 't-err'); }
    const fr = frames[frames.length - 1];
    const where = fr && locate(fr.file, fr.line);
    if (where && where.line != null) pointAt(where.sec, where.line, (m ? friendly(m[1], m[2]) || '' : '') + ` (Python said: ${last})`);
  }

  async function setupDesktop() {
    if (!desk.on) return;
    document.documentElement.classList.add('desktop');
    $('btnOpenFolder').hidden = false;
    $('btnSave').hidden = false;
    showFolder();
    $('btnOpenFolder').addEventListener('click', openFolderWrite);
    $('btnStop').addEventListener('click', () => { if (desk.proc) invoke('stop_program', { id: desk.proc.id }); });
    // closing the window with changes not saved asks here first (not while WebDriver drives the app, as its tests do)
    await TAURI.event.listen('ask-to-close', askToClose);
    desk.closeAsks = !navigator.webdriver;
    if (desk.closeAsks) invoke('guard_close', { on: unsavedWork }).catch(() => { /* the window closes without asking */ });
    // the import dialog's folder button uses the native picker
    $('impFolder').closest('label').addEventListener('click', (e) => { e.preventDefault(); importFolder(); });
    // drops on the window come as paths (the page's own drop events never fire)
    await TAURI.event.listen('tauri://drag-enter', () => { if (!$('impModal').hidden) $('impCard').classList.add('dropping'); });
    await TAURI.event.listen('tauri://drag-leave', () => $('impCard').classList.remove('dropping'));
    await TAURI.event.listen('tauri://drag-drop', (e) => openDropped((e.payload && e.payload.paths) || []));
    await TAURI.event.listen('preview-missing', (e) => noteMissing(e.payload));
    // a dev server's app reaching another site (the relay's report-only policy): allowed, and said once each
    await TAURI.event.listen('preview-host', (e) => {
      const h = String(e.payload || '');
      if (!h || dev.hosts.has(h) || dev.hosts.size >= 100) return;
      dev.hosts.add(h);
      tLine(`The app reached ${h}, another site (allowed: listed so you know).`, 't-sys');
    });
    await TAURI.event.listen('proc-output', (e) => {
      const d = e.payload;
      if (!desk.proc || d.id !== desk.proc.id) return;
      if (d.stream === 'stderr') desk.proc.err += d.text;
      else desk.proc.out = (desk.proc.out || '') + d.text;
      // Visual Studio's cl names the file it compiles; that line isn't news
      const text = desk.proc.kind === 'compile' ? d.text.replace(/^main\.cpp\r?\n/m, '') : d.text;
      if (text) tWrite(text, d.stream === 'stderr' ? 't-err' : undefined);
    });
    await TAURI.event.listen('proc-exit', (e) => {
      const d = e.payload;
      if (!desk.proc || d.id !== desk.proc.id) return;
      const p = desk.proc;
      desk.proc = null;
      setRunning(false);
      if (p.kind === 'python' && d.code !== 0 && d.code != null) pythonTraceback(p.err);
      if (/^ino-/.test(p.kind)) return arduinoNext(p, d.code);
      if (p.kind === 'compile') {
        if (d.code === 0) {
          const id = desk.nextId++;
          desk.proc = { id, kind: 'cpp', err: '' };
          tLine('▶ Running the program', 't-sys');
          setRunning(true);
          invoke('run_program', { id, program: join(p.dir, p.exe), args: [], cwd: p.dir }).catch((e) => { tLine(String(e), 't-err'); desk.proc = null; setRunning(false); });
          return;
        }
        compilerErrors(p.err + '\n' + (p.out || ''), p.source, p.sec);
        // (and the project's other C++ files written from sentences: each error points at its own file's line)
        for (const s of p.others || []) compilerErrors(p.err + '\n' + (p.out || ''), s.path.split('/').pop(), s.id);
        tLine('■ The program could not be compiled.', 't-sys');
        return;
      }
      tLine(d.code === 0 ? '✓ Finished.' : d.code == null ? '■ Stopped.' : `■ Ended with exit code ${d.code}.`, d.code === 0 ? 't-ok' : 't-sys');
      if (p.kind === 'dev') {
        if (site.mode === 'dev') site.mode = null;
        previewShown = null;   // (the Preview says how to start it again, instead of the address that's gone)
        if (webOn()) runWebsite(false);
        tLine('The dev server has stopped. Run starts it again.', 't-sys');
      }
      if ((p.kind === 'shell' || p.kind === 'dev') && d.code) shellHints(p.err + '\n' + (p.out || ''));
    });
    try { desk.python = await invoke('find_python'); } catch (_) { desk.python = null; }
    try { desk.git = await invoke('find_git'); } catch (_) { desk.git = null; }
    try { desk.cpp = await invoke('find_cpp'); } catch (_) { desk.cpp = null; }
    try { desk.arduino = await invoke('find_arduino'); } catch (_) { desk.arduino = null; }
    if (desk.python) setStatus(`Python ${desk.python[1]} (this computer)`, 'ready');
    tLine(desk.python ? `Desktop app: programs run with Python ${desk.python[1]} installed on this computer. Type $ before a command to run it in the project folder${desk.git ? ' (for example $ git status)' : ''}.` : `Desktop app: Python isn't installed on this computer, so the built-in Python is used (it can't install extra packages). ${desk.linux ? 'Install Python with your system\'s package manager (for example: sudo apt install python3)' : 'Get Python from python.org'} to run programs like web servers.`, 't-sys');
  }

  /* After a command fails: what to do about the usual reasons on Linux (pip, venv, sudo). */
  function shellHints(all) {
    // (Windows: "'npm' is not recognized…"; bash: "npm: command not found"; zsh: "command not found: npm")
    if (/'npm' is not recognized|npm: (?:command )?not found|not found: npm/.test(all)) tLine('npm comes with Node.js, which isn\'t installed here (or isn\'t on the PATH): get it from nodejs.org, restart IntuaCode, then type $ npm install in the project.', 't-sys');
    if (!desk.linux) return;
    const venvPackage = (all.match(/apt install (python3[\w.]*-venv)/) || [])[1];
    if (venvPackage) tLine(`Making one needs Python's venv support, which isn't installed yet. Type $ sudo apt install ${venvPackage}, then $ python3 -m venv .venv again.`, 't-sys');
    // (bash: "pip: command not found", zsh: "command not found: pip", fish: "Unknown command: pip")
    else if (/externally-managed-environment|No module named pip|pip3?: (command )?not found|(not found|Unknown command):? pip/.test(all)) tLine('This computer\'s Python keeps its packages for the system, so pip can\'t add any to it. Give the project a Python of its own (a virtual environment): type $ python3 -m venv .venv. After that, $ pip install … puts packages there, and Run uses it.', 't-sys');
    if (/sudo: a terminal is required/.test(all)) tLine('sudo asks for your password, and this terminal can\'t: this computer has no password window for it (such as ssh-askpass). Run that command in your system\'s terminal instead.', 't-sys');
  }

  /* ------------------------------------------------------------------ */
  /* Keyboard + start                                                    */
  /* ------------------------------------------------------------------ */

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && document.activeElement !== ta) { e.preventDefault(); run(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (e.shiftKey) { logNow('you'); askToSave(true); } else manualSave(); }
    // (a browser keeps Ctrl+N for a new window; the desktop app gets it)
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'n') { e.preventDefault(); openNewProject(); }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'o' && desk.on) { e.preventDefault(); $('btnOpenFolder').click(); }
    // Ctrl+H: the words here, explained (it toggles; a browser's history is a menu away)
    if (e.ctrlKey && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'h' && mode === 'write') {
      e.preventDefault();
      if (!gloss.hidden && !gloss.contains(document.activeElement)) closeGlossary(); else openGlossary();
      return;
    }
    if (e.key === 'Escape') {
      if (!gloss.hidden) closeGlossary();
      else if (maxed && tip.hidden && !document.querySelector('.modal:not([hidden])') && ac.hidden) setMax(maxed);
      else if (!tip.hidden) hideTip();
      else if (!$('stepModal').hidden) closeStep();
      else if (!$('handModal').hidden) closeHand();
      else if (!$('fileModal').hidden) closeFileDialog();
      else if (!$('stepAddModal').hidden) closeStepAdd();
      else if (!$('builderModal').hidden) closeBuilder();
      else if (!$('saveModal').hidden) closeSave();
      else if (!$('newModal').hidden) closeNewProject();
      else if (!$('fileList').hidden) setFileMenu(false);
      else if (!$('bpModal').hidden) closeBlueprints();
      else if (!$('libModal').hidden) closeLibrary();
      else if (!$('impModal').hidden) closeImport();
      else if (!ac.hidden) closeAc();
      else if (!$('index').hidden) closeIndex();
    }
  });

  function start() {
    applyLayout();
    applyDropDown();
    applyPredict();
    $('btnLink').setAttribute('aria-pressed', String(!!layout.link));
    ta.value = activeSec().text;
    renderSectionHeader();
    refreshAll();
    setMode(mode);   // Unity, unless Split Mode was used last
    $('work').classList.toggle('web', webOn());
    showBottom(project.kind === 'website' || guiOn() ? 'preview' : 'terminal');   // (an app with windows: their estimate)
    updateChip();
    if (webOn()) runWebsite(false); else if (guiOn()) runGui(false);
    loadImages().then(pruneImages);
    tLine('IntuaCode terminal. Press Run to run your program, or type help.', 't-sys');
    setupDesktop();
    maybeWelcome();
    $('btnTutor').setAttribute('aria-pressed', String(tutor.on));
    $('btnIndex').classList.toggle('tutor-on', tutor.on);
    setTimeout(async () => {
      await ensurePython();
      if (tutor.on) loadTutorReader();
    }, 1200);
  }

  window.addEventListener('resize', () => { measure(); syncScroll(); placeTip(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { measure(); syncScroll(); });
  start();
})();
