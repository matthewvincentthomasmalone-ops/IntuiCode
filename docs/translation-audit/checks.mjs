// Two smaller questions the report answers, each from a run:  node docs/translation-audit/checks.mjs
//   1. Are comments kept when code becomes sentences? ("Exact" doesn't count them.)
//   2. How much does one inline props type cost a React component?
import { readFileSync } from 'node:fs';
import { loadConverter, toSentences } from '../../tests/helpers/engine.mjs';
import { classify } from './plain.mjs';

const { convert } = await loadConverter();
const C = {
  html: '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>A</title><!-- INHEAD --></head>\n<body>\n<!-- ABOVE -->\n<p>Hi <!-- INSIDE --> you</p>\n</body></html>\n',
  css: '/* ABOVE */\np { color: red; /* INSIDE */ margin: 0; }\nh1 { color: blue; } /* AFTER */\n',
  js: '// ABOVE\nlet a = 1; // AFTER\nfunction f() {\n  // INSIDE\n  a = 2;\n}\n',
  ts: '/** ABOVE */\nlet a: number = 1; // AFTER\ninterface B {\n  /** INSIDE */\n  c: string;\n}\n',
  tsx: '// ABOVE\nfunction A() {\n  // INSIDE\n  return (\n    <div>\n      {/* MARKUP */}\n      <p>Hi</p>\n    </div>\n  );\n}\n',
  cpp: '// ABOVE\nint main() {\n    int a = 1; // AFTER\n    // INSIDE\n    a = 2;\n    return 0;\n}\n',
  arduino: '// ABOVE\nint a = 1; // AFTER\nvoid setup() {\n  // INSIDE\n  a = 2;\n}\nvoid loop() {\n}\n',
  python: '# ABOVE\na = 1  # AFTER\ndef f():\n    # INSIDE\n    return 2\n',
};
console.log('Comments (each word is one comment):');
for (const [k, code] of Object.entries(C)) {
  const r = k === 'python' ? { text: toSentences([code])[0], exact: '(as the reader says it)' } : convert(k, code, {});
  const words = code.match(/\b(?:ABOVE|AFTER|INSIDE|INHEAD|MARKUP)\b/g), kept = words.filter(w => r.text.includes(w));
  console.log(`  ${k.padEnd(8)} exact: ${r.exact}  kept: ${kept.join(', ') || 'none'}  lost: ${words.filter(w => !kept.includes(w)).join(', ') || 'none'}`);
}
const src = readFileSync(new URL('./samples/tsx/ContactForm.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const named = src.replace('{ onSent, className }: { onSent?: () => void; className?: string }', '{ onSent, className }: Props').replace('const empty', 'interface Props {\n  onSent?: () => void;\n  className?: string;\n}\n\nconst empty');
console.log('\nContactForm.tsx:');
for (const [what, s] of [['props typed on the spot (as written)', src], ['the same, props in a named interface', named]]) {
  const r = convert('tsx', s, {}), cs = classify('tsx', r.text), n = (k) => cs.filter(c => c.kind === k).length;
  console.log(`  ${what}: ${cs.length} lines, ${n('plain')} plain, ${n('half')} half-plain, ${n('raw')} raw, exact: ${r.exact}`);
}
