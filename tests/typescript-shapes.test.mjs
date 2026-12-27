// Every kind of statement, class part, component and type TypeScript and React add to JavaScript, as [code, sentences].
// The code reads as exactly these sentences (none left as ts: or tsx: lines), and they write exactly that program
// back. What stays code on purpose is at the end.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadConverter } from './helpers/engine.mjs';

const { convert } = await loadConverter();

const SHAPES = [
  [String.raw`export async function createTask(task: Omit<Task, "id">): Promise<Task> {
  const { data } = await client.post<Task>("/tasks", task);
  return data;
}`,
String.raw`define shared createTask using task (a Task without "id") giving back a Promise of a Task
    take data from wait for the result of client.post (for a Task) with "/tasks", task
    give back data`],
  [String.raw`const res = await fetch(${"`"}${"$"}{BASE_URL}${"$"}{path}${"`"}, {
  ...options,
  headers: { "Content-Type": "application/json", ...options.headers },
});`,
String.raw`constant res is wait for the result of fetch with "{BASE_URL}{path}" and:
    everything in options
    headers: { "Content-Type": "application/json", everything in options.headers }`],
  [String.raw`const Settings = lazy(() => import("./Settings"));`,
String.raw`constant Settings is the result of lazy with a tool giving back ("./Settings" brought in when needed)`],
  [String.raw`function Shop() {
  const [cart, dispatch] = useReducer(cartReducer, []);
  return cart ? <Outlet /> : <Navigate to="/login" replace />;
}`,
String.raw`define component Shop
    keep cart, starting at an empty list, changed by cartReducer with dispatch
    show:
        if cart
            an Outlet
        otherwise
            a Navigate to "/login", with replace`],
  [String.raw`type Action = { type: "add"; product: Product } | { type: "remove"; id: number } | { type: "clear" };`,
String.raw`define type Action as one of these:
    a shape with type ("add") and product (a Product)
    a shape with type ("remove") and id (a number)
    a shape with type ("clear")`],
  [String.raw`fetch("/x").then((r) => r.json()).then((data: User[]) => setUsers(data)).catch(() => {}).finally(() => done?.());`,
String.raw`run fetch with "/x", then when it works with a tool using r giving back (the result of r.json), then when it works with a tool using data (a list of User) giving back (the result of setUsers with data), then when it fails with a tool that does nothing, then either way with a tool giving back (the result of done if it is there)`],
  [String.raw`class Shelf<T extends Item> extends Base<T> implements Saves, Loads<T> {
  static count = 0;
  protected readonly items?: T[];
  constructor(name: string) { super(name); }
  get size(): number { return this.items.length; }
  set limit(value: number) { this.max = value; }
  private async load({ id, name = "x" }: User, ...more: string[]): Promise<void> { await go(id); }
  static make<U>(x: U) { return x; }
}`,
String.raw`define class Shelf for any type T (a kind of an Item) based on Base (for a T) following Saves and a Loads of a T
    keep count for the whole class, starting at 0
    keep protected read-only items (a list of T, if any)
    when a new Shelf is made with name (text)
        set up the base class with name
    when size is read giving back a number
        give back length of this.items
    when limit is set to value (a number)
        set this.max to value
    define private load using { id, name = "x" } (a User), more (the rest, a list of text) giving back a Promise of nothing
        wait for go with id
    define make for any type U for the whole class using x (an U)
        give back x`],
  [String.raw`const f = async <T,>(x: T, [a, b]: Pair): Promise<T> => x;`,
String.raw`constant f (giving a Promise of a T) is a tool for any type T that finishes later using x (a T), [a, b] (a Pair) giving back x`],
  [String.raw`const save = useCallback(async (e: Event) => { await go(e); }, [a, b]);`,
String.raw`constant save is a tool using e (an Event), made again whenever a or b changes
    wait for go with e`],
  [String.raw`const x = { a, ...b, [k]: 1 } satisfies T;
let y: readonly string[] | (() => void) | null = null;
type P = [string, number] & Other;
type Q = Parameters<typeof f>[0];
type R = (string | null)[];`,
String.raw`constant x is ({ a, everything in b, the key in k: 1 }) that fits a T
set y (a read-only list of text, (a tool giving back nothing) or nothing) to nothing
define type P as (a fixed list of text then a number) and also an Other
define type Q as the type of item 0 in a Parameters of the type of f
define type R as a list of (text or nothing)`],
  [String.raw`interface A {
  /** The name. */
  name: string;
  // a line
  save(n: Note): void;
  load?(): Promise<Note>;
  [key: string]: unknown;
  "x-y"?: number;
}`,
String.raw`define shape A
    note: The name.
    name is text
    note: a line
    save is a method using n (a Note) giving back nothing
    load is a method giving back a Promise of a Note, if any
    any key (text) is something unknown
    "x-y" is a number, if any`],
  [String.raw`function Card({ a }: { a: string }) {
  // first
  /* second */
  const b = a;

  // third
  return <p>{b}</p>;
}`,
String.raw`define component Card using a (text)
    note: first
    note: second
    constant b is a

    note: third
    show: a paragraph saying {b}`],
  [String.raw`enum Dir {
  // the ways
  Up = "UP",
  Down = "DOWN", // back
}`,
String.raw`define choices Dir
    note: the ways
    Up is "UP"
    Down is "DOWN"
    note: back`],
  [String.raw`export * from "./a";
export { b, c as d } from "./b";
export type { E } from "./e";
export default defineConfig({ plugins: [react()] });`,
String.raw`share everything from "./a"
share b and c as d from "./b"
share the type E from "./e"
share (the result of defineConfig with { plugins: [(the result of react)] }) as the main part`],
  [String.raw`export default class Store<T> implements Saves {
  private items: T[] = [];
  onSave?: () => void;
  static readonly MAX = 5;
  constructor() { this.items = []; }
  async save(): Promise<void> { await put(this.items); }
  protected find(id: number): T | undefined { return this.items.find((x) => x.id === id); }
}`,
String.raw`define main class Store for any type T following Saves
    keep private items (a list of T), starting at an empty list
    keep onSave (a tool giving back nothing, if any)
    keep read-only MAX for the whole class, starting at 5
    when a new Store is made
        set this.items to an empty list
    define save giving back a Promise of nothing
        wait for put with this.items
    define protected find using id (a number) giving back a T or undefined
        give back the first x in this.items where x.id is id`],
  [String.raw`export const load = async (id: string): Promise<Note> => {
  const res = await fetch(${"`"}/n/${"$"}{id}${"`"});
  return res.json();
};`,
String.raw`shared constant load is a tool using id (text) giving back a Promise of a Note
    constant res is the reply from "/n/{id}"
    give back the result of res.json`],
  [String.raw`export async function GET(request: Request, { params }: { params: { id: string } }) {
  return Response.json({ ok: true });
}`,
String.raw`define shared GET that finishes later using request (a Request), { params } (a shape with params (a shape with id (text)))
    give back the result of Response.json with { ok: true }`],
  [String.raw`export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return notFound();
  return <Article post={post} />;
}`,
String.raw`define main component Page using params (a Promise of (a shape with slug (text)))
    wait for params, and take slug from it
    constant post is wait for the result of getPost with slug
    if not post, give back the result of notFound
    show: an Article, with post {post}`],
  [String.raw`const Row = ({ item, ...rest }: RowProps): JSX.Element => {
  return <li {...rest}>{item?.name ?? "none"}</li>;
};`,
String.raw`constant Row is a component using item and rest (the rest) from RowProps giving back a JSX.Element
    show: a list item saying {(name of item if it is there), or "none" if that is nothing}, with everything in rest`],
  [String.raw`const Field = React.forwardRef<HTMLInputElement, Props>(({ className, ...props }, ref) => {
  return <input ref={ref} className={cn("p-2", className)} {...props} />;
});`,
String.raw`constant Field is the result of React.forwardRef (for an HTMLInputElement and a Props) with a tool using { className, ...props }, ref
    show: an input, with ref {ref}, styled {the result of cn with "p-2", className}, with everything in props`],
  [String.raw`function A() {
  return items.length > 0 && <B aria-label="Go" aria-hidden="true" onChange={(e: React.ChangeEvent<HTMLInputElement>) => setX(e.target.value)} render={() => <p>hi</p>} />;
}`,
String.raw`define component A
    show:
        only if length of items is greater than 0
            a B, labelled "Go" for screen readers, hidden from screen readers, when changed with e (a React.ChangeEvent of an HTMLInputElement): run setX with e.target.value, with render {a tool giving back <p>hi</p>}`],
  [String.raw`function A() {
  const [s, set] = useState<string[]>(() => []);
  const ref = useRef<HTMLDivElement | null>(null);
  const v = useContext(Ctx);
  const go = useCallback(() => { set([]); }, []);
  const m = useMemo(() => ({ s, go }), [s, go]);
  return <Ctx.Provider value={m}>{s.map((x, i) => <p key={i}>{x}</p>)}</Ctx.Provider>;
}`,
String.raw`define component A
    keep s (a list of text), starting at a tool giving back an empty list, changed with set
    keep a reference ref (to an HTMLDivElement or nothing), starting at nothing
    constant v is the result of useContext with Ctx
    constant go is a tool, made once
        change s to an empty list
    constant m is ({ s, go }), worked out again whenever s or go changes
    show:
        a Ctx.Provider, with value {m}
            for each x in s, counting with i
                a paragraph saying {x}, keyed by i`],
  [String.raw`const store = create<State>()((set) => ({ n: 0, inc: () => set((s) => ({ n: s.n + 1 })) }));`,
String.raw`constant store is the result of create (for a State), then itself with a tool using set giving back { n: 0, inc: (a tool giving back (the result of set with a tool using s giving back { n: s.n plus 1 })) }`],
  [String.raw`items.reduce<Record<string, Item[]>>((acc, it) => {
  acc[it.k] = it;
  return acc;
}, {});`,
String.raw`run items.reduce (for (a Record of text and a list of Item)) with (a tool using acc, it, its steps below), an empty record
    set item it.k of acc to it
    give back acc`],
  [String.raw`for (const [k, v] of Object.entries(map)) {
  console.log(k, v);
}`,
String.raw`for each [k, v] in the result of Object.entries with map
    show k, v`],
  [String.raw`try { go(); } catch (e: unknown) { if (e instanceof Error) console.error(e.message); }`,
String.raw`try
    run go
if it fails as e (something unknown)
    if e is a kind of Error, run console.error with e.message`],
  [String.raw`const a = users.filter((u): u is User => Boolean(u)).sort((a, b) => a.name.localeCompare(b.name));`,
String.raw`constant a is the result of users.filter with a tool (giving whether u is a User) using u giving back (the result of Boolean with u), then sort with (a tool using a, b giving back (the result of a.name.localeCompare with b.name))`],
  [String.raw`const a = users.filter((u): u is User => Boolean(u));`,
String.raw`constant a is the result of users.filter with a tool (giving whether u is a User) using u giving back (the result of Boolean with u)`],
  [String.raw`const n = xs.map((x: number) => x * 2);`,
String.raw`constant n is the result of xs.map with a tool using x (a number) giving back x times 2`],
  [String.raw`const n = xs.map((x) => x * 2);`,
String.raw`constant n is a list of x times 2 for each x in xs`],
  [String.raw`xs.forEach((x: Note) => { go(x); });`,
String.raw`run xs.forEach with a tool using x (a Note)
    run go with x`],
  [String.raw`if (xs.some((x: Note) => x.done)) go();`,
String.raw`if the result of xs.some with a tool using x (a Note) giving back x.done, run go`],
  [String.raw`const go = f((x: A): Promise<B> => load(x), 1);`,
String.raw`constant go is the result of f with a tool (giving a Promise of a B) using x (an A) giving back (the result of load with x), 1`],
  [String.raw`const a = { b: (x): string => x.c };`,
String.raw`constant a is { b: (a tool (giving text) using x giving back x.c) }`],
  [String.raw`xs.forEach((x: Note) => {
  go(x);
});`,
String.raw`run xs.forEach with a tool using x (a Note)
    run go with x`],
  [String.raw`xs.on("a", (x: Note) => { go(x); });`,
String.raw`run xs.on with "a", a tool using x (a Note)
    run go with x`],
  [String.raw`xs.forEach((x: Note) => {
  go(x);
  stop();
});`,
String.raw`run xs.forEach with a tool using x (a Note)
    run go with x
    run stop`],
  [String.raw`el.addEventListener("click", (e: MouseEvent) => {
  go(e);
});`,
String.raw`run el.addEventListener with "click", a tool using e (a MouseEvent)
    run go with e`],
  [String.raw`xs.forEach((x: Note, i) => go(x));`,
String.raw`run xs.forEach with (a tool using x (a Note), i giving back (the result of go with x))`],
  [String.raw`el.classList.add("a", "b");`,
String.raw`run el.classList.add with "a", "b"`],
  [String.raw`this.items.push(x);`,
String.raw`run this.items.push with x`],
  [String.raw`el.addEventListener("click", go);`,
String.raw`run el.addEventListener with "click", go`],
  [String.raw`window.addEventListener("resize", onResize, { passive: true });`,
String.raw`run window.addEventListener with "resize", onResize, { passive: true }`],
  [String.raw`xs.forEach(async (x: Note) => {
  await go(x);
});`,
String.raw`run xs.forEach with a tool using x (a Note)
    wait for go with x`],
  [String.raw`document.addEventListener("keydown", (e) => { if (e.key === "a") go(); });`,
String.raw`run document.addEventListener with "keydown", (e) => { if (e.key === "a") go(); }`],
  [String.raw`xs.sort((a, b) => a.n - b.n);`,
String.raw`run xs.sort with (a tool using a, b giving back a.n minus b.n)`],
  [String.raw`async function q() {
  await new Promise<void>((resolve) => {
    go(resolve);
  });
}`,
String.raw`define q
    wait for a new Promise of nothing with a tool using resolve
        run go with resolve`],
  [String.raw`function q() {
  const go = async () => {
    await x();
  };
  save.on("x", async (e: Note) => {
    await x();
  });
}`,
String.raw`define q
    constant go is a tool
        wait for the result of x
    run save.on with "x", a tool using e (a Note)
        wait for the result of x`],
  [String.raw`const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));`,
String.raw`constant pause is a tool using ms (a number) giving back a new Promise of nothing with a tool using r giving back (the result of setTimeout with r, ms)`],
  [String.raw`function A() {
  useEffect(() => {
    const id = setInterval(() => setN((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return <p />;
}`,
String.raw`define component A
    when A first appears
        constant id is the result of setInterval with a tool giving back (the result of setN with a tool using n giving back n plus 1), 1000
        when A goes away, run clearInterval with id
    show: a paragraph`],
  [String.raw`interface Box<T = string, K extends keyof T = keyof T> extends Omit<T, K>, Other {
  value: T;
}`,
String.raw`define shape Box for any types T (usually text) and K (a kind of a part name of a T, usually a part name of a T) based on (an Omit of a T and a K) and Other
    value is a T`],
  [String.raw`export type State = "idle" | "loading";
export type Handler = (e: Event) => void;`,
String.raw`define shared type State as "idle" or "loading"
define shared type Handler as a tool using e (an Event) giving back nothing`],
  [String.raw`class Repo extends Base {
  constructor(private readonly db: Db, public name = "x") { super(db); }
  static async all(): Promise<Repo[]> { return []; }
}`,
String.raw`define class Repo based on Base
    when a new Repo is made with db (a Db, kept private read-only), name (kept public) = "x"
        set up the base class with db
    define all that finishes later for the whole class giving back a Promise of a list of Repo
        give back an empty list`],
  [String.raw`const Field = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
  <label>{label}</label>
);`,
String.raw`constant Field is a component using label (text), error (text, if any) and children (a React.ReactNode), showing:
    a label saying {label}`],
  [String.raw`const ThemeContext = createContext<Theme | undefined>(undefined);
const Lazy = lazy(() => import("./Page"));
const Memo = React.memo(Row);`,
String.raw`constant ThemeContext is the result of createContext (for a Theme or undefined) with undefined
constant Lazy is the result of lazy with a tool giving back ("./Page" brought in when needed)
constant Memo is the result of React.memo with Row`],
  [String.raw`function App() {
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route path="/" element={<Home />} />
      </Routes>
    </Suspense>
  );
}`,
String.raw`define component App
    show:
        a Suspense, with fallback showing a Spinner
            a Routes
                a Route for "/" showing a Home`],
  [String.raw`function A() {
  return <label htmlFor="n" className={cn("a", b && "c")}><input id="n" autoComplete="email" defaultValue={x} onChange={(e) => setN(e.target.value)} /></label>;
}`,
String.raw`define component A
    show:
        a label, for "n", styled {the result of cn with "a", (b and "c")}
            an input, with id "n", filled in by the browser as "email", starting at {x}, when changed with e: run setN with e.target.value`],
  [String.raw`app.get("/users/:id", async (req: Request, res: Response) => {
  const user = await db.user.findUnique({ where: { id: req.params.id } });
  if (!user) return res.status(404).json({ error: "Not found" });
  res.json(user);
});`,
String.raw`run app.get with "/users/:id", a tool using req (a Request), res (a Response)
    constant user is wait for the result of db.user.findUnique with { where: { id: req.params.id } }
    if not user, give back the result of res.status with 404, then json with { error: "Not found" }
    run res.json with user`],
  [String.raw`export function isUser(value: unknown): value is User {
  return typeof value === "object" && value !== null && "id" in value;
}`,
String.raw`define shared isUser using value (something unknown) giving back whether value is a User
    give back the kind of value is "object" and value is not null and "id" is a part of value`],
  [String.raw`function useNotes(): [Note[], (n: Note) => void] {
  const [notes, setNotes] = useState<Note[]>([]);
  return [notes, (n) => setNotes((prev) => [...prev, n])];
}`,
String.raw`define useNotes giving back a fixed list of a list of Note then (a tool using n (a Note) giving back nothing)
    keep notes (a list of Note), starting at an empty list
    give back [notes, (a tool using n giving back (the result of setNotes with a tool using prev giving back [everything in prev, n]))]`],
  [String.raw`if (!res.ok) throw new HttpError(res.status, "Failed");`,
String.raw`if not res.ok, fail with a new HttpError with res.status, "Failed"`],
  [String.raw`const { a, ...r } = props;`,
String.raw`take a and r (the rest) from props`],
  [String.raw`let y: string;`,
String.raw`set y (text) with no value yet`],
  // (el isn't an element the file is seen to find, so "when el is clicked" would look one up)
  [String.raw`el.addEventListener("click", () => {
  go();
});`,
String.raw`run el.addEventListener with "click", a tool
    run go`],
  [String.raw`el?.addEventListener("click", (e) => {
  go(e);
});`,
String.raw`run addEventListener of el with "click", (a tool using e, its steps below) if it is there
    run go with e`],
  // what shows only sometimes, one inside another, and calls on what may not be there
  [String.raw`function A() {
  return <tr onClick={() => onRowClick?.(row)}>x</tr>;
}`,
String.raw`define component A
    show: a row saying "x", when clicked: run onRowClick with row if it is there`],
  [String.raw`function A() {
  return <p>{a === b && (c === "asc" ? <Up size={14} /> : <Down />)}</p>;
}`,
String.raw`define component A
    show:
        a paragraph
            only if a is b
                if c is "asc"
                    an Up, with size {14}
                otherwise
                    a Down`],
  [String.raw`socket.onmessage = (event: MessageEvent<string>) => {
  go(event);
};`,
String.raw`set socket.onmessage to a tool using event (a MessageEvent of text)
    run go with event`],
  [String.raw`function A() {
  return <td>{col.render ? col.render(row) : String(row[col.key])}</td>;
}`,
String.raw`define component A
    show: a cell saying {(the result of col.render with row) if col.render otherwise the result of String with item col.key of row}`],
  [String.raw`function A() {
  return <p>{a && (b && <Up />)}</p>;
}`,
String.raw`define component A
    show:
        a paragraph
            only if a
                only if b
                    an Up`],
  [String.raw`function A() {
  return <p>{a && xs.map((x) => <B key={x} />)}</p>;
}`,
String.raw`define component A
    show:
        a paragraph
            only if a
                for each x in xs
                    a B, keyed by x`],
  [String.raw`function A() {
  return <p>{a ? xs.map((x) => <B key={x} />) : <C />}</p>;
}`,
String.raw`define component A
    show:
        a paragraph
            if a
                for each x in xs
                    a B, keyed by x
            otherwise
                a C`],
  [String.raw`function A() {
  return <p>{a ? <B /> : b && <C />}</p>;
}`,
String.raw`define component A
    show:
        a paragraph
            if a
                a B
            otherwise
                only if b
                    a C`],
  [String.raw`function A() {
  return <b onClick={() => a.b?.()} onBlur={() => go(a?.b)} />;
}`,
String.raw`define component A
    show: bold text, when clicked: run a.b if it is there, when unfocused: run go with (b of a if it is there)`],
  [String.raw`function A() {
  return a ? <B /> : b ? <C /> : <D />;
}`,
String.raw`define component A
    show:
        if a
            a B
        otherwise
            if b
                a C
            otherwise
                a D`],
  [String.raw`function A() {
  return (
    <ul>
      {a.map((x) => (
        x.ok ? (
          <li key={x.id}>
            <b>{x.name}</b>
          </li>
        ) : b && (
          <li>
            <C />
          </li>
        )
      ))}
    </ul>
  );
}`,
String.raw`define component A
    show:
        a list
            for each x in a
                if x.ok
                    a list item, keyed by x.id
                        bold text saying {x.name}
                otherwise
                    only if b
                        a list item
                            a C`],
  [String.raw`function A() {
  return <b onClick={() => a?.b()} onBlur={() => onX?.()} />;
}`,
String.raw`define component A
    show: bold text, with onClick {a tool giving back (the result of b of a if it is there)}, when unfocused: run onX if it is there`],
];

test('TypeScript and React: each shape of code reads as its sentences, and they write it back exactly', () => {
  for (const [code, words] of SHAPES) {
    const r = convert('tsx', code + '\n');
    assert.equal(r.text.trimEnd(), words, code);
    assert.equal(r.exact, true, `${code}\n${r.reason}`);
  }
});

test('TypeScript: a JavaScript file\'s sentences are the same with no types in it', () => {
  for (const code of ['const n = xs.map((x) => x * 2);', 'const el = document.getElementById("x");\nel.addEventListener("click", () => {\n  go();\n});', 'xs.forEach((x) => {\n  go(x);\n});', 'if (a) {\n  go();\n}']) {
    assert.equal(convert('ts', code + '\n').text, convert('js', code + '\n').text, code);
  }
});

// No words for these yet: they stay their exact code, and the lines round them still read as sentences.
const CODE = [
  'declare global {\n  interface Window {\n    a: string;\n  }\n}',
  'abstract class Q {\n  abstract go(): void;\n}',
  'type C<T> = T extends string ? "a" : "b";',
  'type M = { [key: string]: number } & Base;',
  'let f: new () => A = B;',
  'function g(x: string): string;\nfunction g(x: any) {\n  return x;\n}',
  'function f(x: unknown): asserts x is A {\n  go(x);\n}',
  'const { a, b: { c } } = props;',
];
test('TypeScript: what has no words stays its exact code', () => {
  for (const code of CODE) {
    const r = convert('ts', `let n = 1;\n${code}\ngo(n);\n`);
    assert.equal(r.exact, true, code);
    assert.match(r.text, /^\s*ts: /m, code);
    assert.match(r.text, /^set n to 1\n[^]*\nrun go with n\s*$/, code);
  }
});
