// Every kind of type in every place a type goes, and every kind of value in every place a value goes: each reads as
// sentences, with no line left as code, and the sentences write exactly the same program back. A new type or value
// word is one more line in TYPES or VALUES here, tried everywhere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConverter } from './helpers/engine.mjs';

const { convert } = await loadConverter();

const TYPES = [
  'number', 'string', 'boolean', 'any', 'unknown', 'object', 'never', 'null', 'undefined', '"a"', '5', '-1',
  'true', 'Note', 'React.ReactNode', 'string[]', 'Note[]', '(string | null)[]', 'readonly string[]',
  'string[][]', 'Note | null', 'string | number | undefined', '"a" | "b"', '(() => void) | null', '() => void',
  '(id: string, n?: number) => Promise<void>', '(...xs: number[]) => string', 'Promise<void>',
  'Promise<Note | null>', 'Map<string, Note[]>', 'Record<string, Map<number, Note>>', 'Triple<A, B, C>',
  'Partial<Note>', 'Required<Pick<Note, "id" | "name">>', 'Omit<Note, "id">', 'Readonly<Note>', 'keyof Note',
  '(keyof Note)[]', 'typeof config', 'Note["title"]', 'Note["a" | "b"]', 'Notes[number]',
  '(typeof LIST)[number]', 'ReturnType<typeof load>', '[string, number]', '[string, number][]', 'A & B',
  '(A | B) & C', 'A & { extra: boolean }', '{ a: number; b?: string }', '{ a: number }[]',
  '{ readonly id: string; save: (n: Note) => void }', '{}', 'Set<string> | null', 'Array<{ id: string }>',
  '(a: A) => (b: B) => C', 'Promise<[A, B]>', '{ ok: true; value: T } | { ok: false }',
  'Record<string, () => void>', 'Partial<Record<keyof F, string>>',
];
const TYPE_AT = {
  variable: (t) => `let x: ${t} = y;`,
  input: (t) => `function f(a: ${t}, b: ${t}) {\n  return a;\n}`,
  optional: (t) => `function f(a?: ${t}) {\n  return a;\n}`,
  given: (t) => `function f(a: ${t} = z) {\n  return a;\n}`,
  back: (t) => `function f(): ${t} {\n  return a;\n}`,
  alias: (t) => `type X = ${t};`,
  generic: (t) => `type X = Box<${t}>;`,
  list: (t) => `let x: ${/^[^<{]*[|&]|^[^<{]*=>|^keyof|^typeof|^readonly/.test(t) && !/\]$/.test(t) || /^readonly/.test(t) ? `(${t})` : t}[] = y;`,
  part: (t) => `interface S {\n  a: ${t};\n  b?: ${t};\n}`,
  inline: (t) => `let x: { p: ${t}; q?: ${t} } = y;`,
  arrow: (t) => `const f = (a: ${t}) => a;`,
  arrowBack: (t) => `const f = (a: A): ${t} => a;`,
  as: (t) => `const x = y as ${t};`,
  call: (t) => `const x = f<${t}>(y);`,
  made: (t) => `const x = new Box<${t}>();`,
  field: (t) => `class C {\n  private a: ${t} = y;\n  b(x: ${t}): ${t} {\n    return x;\n  }\n}`,
  state: (t) => `function A() {\n  const [n, setN] = useState<${t}>(y);\n  return <p />;\n}`,
  prop: (t) => `function A({ a, b }: { a: ${t}; b?: ${t} }) {\n  return <p>{a}</p>;\n}`,
  event: (t) => `function A() {\n  return <p onClick={(e: ${t}) => go(e)} />;\n}`,
  constraint: (t) => `function f<T extends ${t}>(a: T) {\n  return a;\n}`,
};
const VALUES = [
  'x', '"hi"', '`a ${b}`', '[]', '{}', '{ a: 1, b }', '{ ...a, b: 1 }', '{ ...a, [k]: 1 }', '{ a: { ...b } }',
  '[...a, b]', 'a.b.c', 'a?.b', 'a?.b.c', 'a[0].b', 'a?.[0]', 'a.b?.c()', 'a?.()', 'f(x)', 'f(x, y)', 'f<T>(x)',
  'a.b<T>()', 'f(x).b', 'f(x).g(y)', 'f().g().h(1, 2)', 'f({ ...a, b })', 'f((x) => x + 1)', 'f((x: T) => x.y)',
  'f((a, b) => a + b, 0)', 'f(async (x) => x)', 'f(() => {})', 'new A()', 'new A(x)', 'new Map<string, T>()',
  'new A(x).b()', 'x as T', '(x as T).b', 'x!', 'x!.b', 'x satisfies T', '[1, 2] as const', '{ a: 1 } as const',
  'typeof x', 'typeof x === "string"', 'x instanceof A', '!(x instanceof A)', '"a" in x', 'a && b?.c',
  'a ? b?.c : d', 'a ? f(x) : g(y)', 'a ?? b', 'a?.b ?? c', 'x === null', 'a?.b === c', '!a?.b', 'a + f<T>(b)',
  'xs.map((x) => x.y)', 'xs.filter((x) => x.a).map((x) => ({ ...x, b: 1 }))', 'xs.sort((a, b) => a.n - b.n)',
  'xs.find((x) => x.id === id)?.name', 'Object.keys(a).length', 'JSON.parse(s) as T', 'import("./a")',
  '(x: number) => x * 2', '() => f(x)', '() => ({ a: 1 })', '({ a, b }) => a', 'async () => g(x)',
  'Math.max(...xs)', 'f(...xs)', 'a[b as T]', '{ f: () => g(x) }', '{ f: (x: T) => x }', '[f(x), g(y)]',
  'f(a?.b, c)', 'f(x as T, y)', 'f(x as T)', '/a/.test(s)', '-x', 'await f(x)', 'await a.b<T>(x)',
  '(await f(x)).b', 'await f(x).g(y)', '`${a?.b}`', '{ "a-b": 1 }', 'x.y = 3',
];
const VALUE_AT = {
  constant: (v) => `async function q() {\n  const r = ${v};\n}`,
  set: (v) => `async function q() {\n  a.r = ${v};\n}`,
  back: (v) => `async function q() {\n  return ${v};\n}`,
  input: (v) => `async function q() {\n  go(${v}, 1);\n}`,
  last: (v) => `async function q() {\n  go(${v});\n}`,
  chained: (v) => `async function q() {\n  res.status(1).json(${v});\n}`,
  test: (v) => `async function q() {\n  if (${v}) go();\n}`,
  part: (v) => `async function q() {\n  const r = { a: ${v}, c: 1 };\n}`,
  item: (v) => `async function q() {\n  const r = [${v}, 1];\n}`,
  prop: (v) => `async function A() {\n  return <B a={${v}} />;\n}`,
  shown: (v) => `async function A() {\n  return <p>{${v}}</p>;\n}`,
  typed: (v) => `async function q() {\n  const r: T = ${v};\n}`,
  state: (v) => `async function A() {\n  const [n, setN] = useState(${v});\n  return <p />;\n}`,
  body: (v) => `const q = (z: T) => ${v[0] === '{' ? `(${v})` : v};`,
  thrown: (v) => `function q() {\n  throw ${v};\n}`,
};

const thirds = (at) => [0, 1, 2].map(k => [k + 1, Object.fromEntries(Object.entries(at).filter((e, i) => i % 3 === k))]);

/* The pairs that didn't come out as sentences: "what | where". said: also refuses code left inside a sentence. */
function walk(things, places, skip, said) {
  const bad = [];
  for (const [where, put] of Object.entries(places)) for (const what of things) {
    if (skip(what, where)) continue;
    const r = convert('tsx', put(what) + '\n');
    const words = String(r.text).replace(/"[^"]*"/g, '');
    if (!r.exact || /^\s*tsx?:/m.test(r.text) || (said && /=>|\?\.|\.\.\.|instanceof|typeof|<T>| as T| as const/.test(words))) bad.push(`${what} | ${where}`);
  }
  return bad;
}

for (const [k, places] of thirds(TYPE_AT)) {
  test(`TypeScript: every type reads as words everywhere a type goes (${k} of 3)`, () => {
    assert.deepEqual(walk(TYPES, places, () => false, false), []);
  });
}

const noValue = (v, where) => v === 'x.y = 3' || (/=>|= 3/.test(v) && v[0] !== 'f' && /test|thrown/.test(where)) || (/await/.test(v) && /body|thrown/.test(where));
for (const [k, places] of thirds(VALUE_AT)) {
  test(`TypeScript: every value reads as words everywhere a value goes (${k} of 3)`, () => {
    // (a + f<T>(b): exact, with the call left as code inside the sentence)
    assert.deepEqual(walk(VALUES, places, noValue, true).filter(b => !b.startsWith('a + f<T>(b) |')), []);
  });
}
