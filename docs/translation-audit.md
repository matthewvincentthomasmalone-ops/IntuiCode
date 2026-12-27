# Translation audit: how plain is the plain language?

Measured on 27 December 2026, on `main` at `649fd89`. This audit measures; it changes no translator.

> **Later the same day: React and TypeScript were fixed.** Everything below this box is the audit as it was measured
> before that. The figures now (`results.json` holds them all):
>
> | Files | TypeScript: plain / half / raw | React: plain / half / raw |
> |---|---|---|
> | The audit's samples, before | 33% / 3% / 64% | 43% / 8% / 49% |
> | The audit's samples, now | 87% / 11% / 2% | 90% / 10% / 0% |
> | The repo's own files, now | 82% / 12% / 5% | 96% / 4% / 0% |
> | Four files written after the fix ([fresh](translation-audit/fresh)), first measure | 84% / 16% / 0% | 79% / 6% / 15% |
> | The same four, after fixing what they showed | 84% / 16% / 0% | 88% / 7% / 5% |
>
> The first measure of the fresh files is the fair one: the fix was made while looking at the audit's samples. All
> files are still exact. Comments in an `interface` and at the top of a component are now kept. Most half-plain lines
> left are records (`{ a: 1 }`) and values for left-out inputs (`page = 1`).
>
> Still code: `declare`, abstract classes, decorators, overloads, `asserts`, conditional and mapped types, `"use client"`,
> `void f()`, taking a value apart inside another, and a record whose parts are tools with several steps (a
> `useMutation({ mutationFn: async () => { … } })`).

| Language | Truly plain | Half plain | Raw code | Exact | Verdict |
|---|---|---|---|---|---|
| Arduino | 86% | 8% | 6% | 3 of 3 | Good. A few type words and `? :` left |
| HTML | 74% | 11% | 15% | 4 of 4 | Good for the page itself; the head and embedded code stay raw |
| JavaScript | 54% | 10% | 36% | 4 of 4 | Fair. Simple scripts read well, everyday modern code often doesn't |
| Python | 51% | 34% | 15% | 5 of 5 | Fair. Little is raw, but a third of the sentences still have code in them |
| React (TSX) | 43% | 8% | 49% | 3 of 3 | Uneven. One props type can turn a whole component raw |
| C++ | 42% | 8% | 49% | 3 of 4, 1 refused | Weak beyond the basics |
| TypeScript | 33% | 3% | 64% | 3 of 3 | Poor. Typed classes, generics and server code stay raw |
| CSS | 7% | 39% | 54% | 3 of 3 | Poorest. **Its fix is already under way on another branch (`plain-css-insert`)** |

These are shares of the translated lines, for 29 files of everyday code written for this audit before looking at what
the translators handle. One was changed afterwards: `basics.cpp` was refused because of `main(int argc, char* argv[])`, so
that went into a small file of its own (`word_count.cpp`) and the rest could be measured. Percentages are rounded, so a
row can add up to 99 or 101.

The user's suspicion is right for CSS and TypeScript, and partly right for React, C++, JavaScript and Python. It is
mostly wrong for HTML and Arduino.

## The repo's own files look much better

The same measure on the repo's `samples/`, `tests/corpus*` and `tests/heldout*`:

| Language | Files | Truly plain | Half plain | Raw | Exact | Plain in the audit's files |
|---|---|---|---|---|---|---|
| JavaScript | 4 | 93% | 7% | 1% | 4 of 4 | 54% |
| HTML | 6 | 91% | 6% | 3% | 6 of 6 | 74% |
| Arduino | 7 | 91% | 9% | 0% | 7 of 7 | 86% |
| React (TSX) | 16 | 89% | 6% | 5% | 16 of 16 | 43% |
| C++ | 6 | 81% | 2% | 17% | 6 of 6 | 42% |
| Python | 21 | 76% | 22% | 2% | 21 of 21 | 51% |
| TypeScript | 7 | 71% | 10% | 19% | 7 of 7 | 33% |
| CSS | 4 | 56% | 22% | 22% | 4 of 4 | 7% |

The translators were tuned on these files, so they flatter the result. `npm run coverage` also counts a half-plain line
as "in words": it gives Python 100% on both its sets, where this audit finds 76% truly plain on nearly the same files.

## Three things worth knowing first

1. **One detail can turn a whole tool or component raw.** `ContactForm.tsx` is 45 raw lines of 50 because its props
   are typed on the spot (`{ onSent }: { onSent?: () => void }`). Moving that type into a named `interface`, and
   changing nothing else, leaves 11 raw lines of 51 (`checks.mjs`). The same happens to typed class members and
   generic functions in TypeScript, listeners and timers in JavaScript, and `try` blocks in C++.
2. **"Exact" is about the program, not the comments.** The conversion drops some comments and still says exact: ones
   inside a CSS rule, a TypeScript `interface` or a React component (above its first step), in an HTML page's head,
   and at the end of a Python line. `INTUICODE.md` says comments don't count for Python; it doesn't say it for the
   others. I tested the conversion, not whether Unity puts them back when you edit and return to the code.
3. **A C++ program whose `main` takes `argc, argv` isn't translated at all.** The whole file is refused.

## How it was measured

- **Raw:** the line has an exact-code prefix (`python:`, `html:`, `css:`, `js:`, `ts:`, `tsx:`, `c++:`, `head:`,
  `above main:`, `body attributes:`, `html attributes:`). Raw lines holding only a closing bracket aren't counted. Every
  line of a refused file counts as raw.
- **Half plain:** a sentence that, once quoted text is taken out, still has code syntax: a call `f(x)`, an operator, a
  bracketed list or object, `name=value`, a CSS `property: value` or selector, a template type, a leftover type word
  (`unsigned long`, `str`), or an HTML attribute under its code name (`with minlength 2`). The rules are in
  [plain.mjs](translation-audit/plain.mjs).
- **Truly plain:** neither. Notes and imports aren't counted, as in `tools/coverage.mjs`.
- **Exact:** the app's own check, which compares syntax trees.

**Spot check.** I read about 190 half-plain lines and 130 random plain ones. Two kinds of half-plain line were wrong
(a shared colour, and "is not 1 or …"), and one kind of code was missed (`int* arr`). Those rules were fixed, along with
two found later (React's attribute names, and "with radius"). The audit figures moved by at most one point; the
repo's CSS went from 51% to 56% plain.

**Where the test is generous.** `run ctx.fillRect with …` counts as plain, though it only wraps a library's name. Such
lines are 10% of the audit's Python, 7% of its JavaScript, 6% of its Arduino, 5% of its C++, 4% of its TypeScript and 1%
of its React. A regular expression or SQL inside quotes also counts as plain.

**Where a line count misleads.** A whole CSS rule is one sentence, but several lines when raw. Counted by property
instead, the audit's CSS is 58 in words, 65 as `property: value` or a function inside a sentence, and 31 on raw lines.

**A second check of exactness**, by a tool that isn't IntuaCode's: Python's `ast` agreed on 26 of 26 files, and esbuild on
42 of 44 CSS, JavaScript, TypeScript and React files (it ignores types). The two that differ (`weather.js` and the
sample task board's `app.js`) only gain braces around a listener's one step, which changes nothing when they run.

**Not measured:**

- HTML, C++ and Arduino have no second check, because no C++ compiler was found on this computer's path.
- Everything was converted as whole files through the converters, not by clicking in the app.
- Whether each sentence's words are true wasn't tested; that is `npm run meaning`.
- 29 files is a small sample. Read the percentages as "about", especially for the three-file languages.

To run it again, with `node_modules` installed:

```
node docs/translation-audit/measure.mjs            the numbers (add --show to read every line)
node docs/translation-audit/measure.mjs --probes   the examples below (add --table for these tables)
node docs/translation-audit/checks.mjs             comments, and the props experiment
```

## The gaps, language by language

"Seen" is how often a pattern for the gap matched in the audit's and the repo's files. It is an estimate for ranking,
not a parser's count, and it includes uses that already come out fine in a simpler form. "Today" is real output. "Could
say" is a suggestion; none of it is built, and where another language already has the sentence, it says so.

### CSS

**Baseline on `main`; the fix is under way on `plain-css-insert`.** Measure again once that lands.

| Seen | Gap | Code | Today | Could say |
|---|---|---|---|---|
| 36 in 7 | Layout: flex and grid (half) | `` .a { display: flex; justify-content: space-between; align-items: center; } ``<br>`` .b { display: grid; grid-template-columns: 240px 1fr; } `` | `` style group a: display: flex, spread out, align-items: center ``<br>`` style group b: display: grid, grid-template-columns: 240px 1fr `` | style group a: in a row, spread out, items centred (React's Tailwind words say it already) |
| 20 in 5 | Position and layers (half) | `` .a { position: absolute; top: 0; left: 50%; z-index: 10; } `` | `` style group a: position: absolute, top: 0, left: 50%, z-index: 10 `` | style group a: placed freely, 0 from the top, 50% from the left, on layer 10 |
| 14 in 4 | Movement and change (half) | `` .a { transition: color 0.2s ease; transform: translateY(-4px); } `` | `` style group a: transition: color 0.2s ease, transform: translateY(-4px) `` | style group a: colour changes over 0.2 seconds, moved up 4 |
| 12 in 6 | Parts inside parts (nav a) (raw) | `` nav a { color: red; padding: 4px; } `` | `` css: nav a { color: red; padding: 4px; } `` | style links inside the navigation bar: text colour red, space inside 4 |
| 11 in 4 | Values from shared settings (half) | `` .a { padding: var(--gap); border-radius: var(--radius); } `` | `` style group a: space inside var(--gap), rounded corners var(--radius) `` | style group a: space inside gap, rounded corners radius (shared values, as "shared colour" is) |
| 10 in 4 | Shared values that are not colours (raw) | `` :root { --gap: 1.5rem; --brand: #2563eb; } `` | `` css: :root { --gap: 1.5rem; --brand: #2563eb; } `` | shared size gap is 1.5rem |
| 8 in 4 | Space on one side (half) | `` .a { margin-bottom: 8px; margin-right: 12px; } `` | `` style group a: margin-bottom: 8px, margin-right: 12px `` | style group a: space below 8, space to the right 12 |
| 6 in 3 | Overflow and long text (half) | `` .a { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; } `` | `` style group a: overflow: hidden, white-space: nowrap, text-overflow: ellipsis `` | style group a: hide what doesn't fit, on one line, ending in … |
| 6 in 3 | Everything, with before and after (raw) | `` *, *::before, *::after { box-sizing: border-box; margin: 0; } `` | `` css: *, *::before, *::after { box-sizing: border-box; margin: 0; } `` | style everything, with what comes before and after: size includes padding plus border, space around 0 |
| 5 in 5 | Fonts by name (half) | `` body { font-family: "Inter", system-ui, sans-serif; } `` | `` style the page: font-family: "Inter", system-ui, sans-serif `` | style the page: font Inter, or the system font, or any plain font |
| 4 in 4 | Other screen rules (raw) | `` @media (min-width: 640px) and (max-width: 1024px) { body { color: red; } } ``<br>`` @media print { body { color: black; } } `` | `` css: @media (min-width: 640px) and (max-width: 1024px) { body { color: red; } } ``<br>`` css: @media print { body { color: black; } } `` | on screens between 640px and 1024px: / when printed: |
| 4 in 2 | Every nth, first, last, all but (raw) | `` tr:nth-child(even) { color: red; } ``<br>`` li:not(:last-child) { color: red; } `` | `` css: tr:nth-child(even) { color: red; } ``<br>`` css: li:not(:last-child) { color: red; } `` | style every other row / every list item but the last |
| 3 in 3 | Animations (raw) | `` @keyframes spin { to { transform: rotate(360deg); } } `` | `` css: @keyframes spin { to { transform: rotate(360deg); } } `` | animation spin: at the end: turned 360 degrees |
| 2 in 2 | Shadows (half) | `` .a { box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1); } `` | `` style group a: box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1) `` | style group a: a soft shadow 4 below, black 10% strong |
| 1 in 1 | Several selectors with states (raw) | `` a:hover, a:focus { color: red; } `` | `` css: a:hover, a:focus { color: red; } `` | when links are hovered or focused: text colour red |
| 1 in 1 | Hint text in a box (raw) | `` input::placeholder { color: #999; } `` | `` css: input::placeholder { color: #999; } `` | style the hint in text boxes: text colour #999 |

### TypeScript

Most lost lines come from typed class members, server routes and generic functions. In the audit, `models.ts` is 70% raw, `server.ts` 67% and `api.ts` 53%.

| Seen | Gap | Code | Today | Could say |
|---|---|---|---|---|
| 24 in 5 | A chain of calls (raw) | `` res.status(401).json({ message: "Sign in" }); `` | `` ts: res.status(401).json({ message: "Sign in" }); `` | reply on res with status 401 and the JSON message "Sign in" |
| 10 in 3 | A class with private or typed members (raw) | `` class Store { ``<br>``   private items: string[] = []; ``<br>``   add(item: string): void { ``<br>``     this.items.push(item); ``<br>``   } ``<br>`` } `` | `` define class Store ``<br>``     ts: private items: string[] = []; ``<br>``     ts: add(item: string): void { ``<br>``     ts:   this.items.push(item); ``<br>``     ts: } `` | private items is a list of text, starting empty / define add using item (text) giving back nothing |
| 6 in 3 | Calls with a type (<T>) (half) | `` const user = await load<User>("/me"); `` | `` constant user is await load<User>("/me") `` | constant user is wait for the result of load (giving a User) with "/me" |
| 5 in 3 | Types made from other types (raw) | `` type Draft = Partial<Omit<Task, "id">>; ``<br>`` type Keys = keyof Task; `` | `` ts: type Draft = Partial<Omit<Task, "id">>; ``<br>`` ts: type Keys = keyof Task; `` | define type Draft as a Task without "id", every part optional |
| 4 in 1 | Server routes with types (raw) | `` app.get("/notes", async (req: Request, res: Response) => { ``<br>``   res.json(notes); ``<br>`` }); `` | `` ts: app.get("/notes", async (req: Request, res: Response) => { ``<br>`` ts:   res.json(notes); ``<br>`` ts: }); `` | when app gets GET at "/notes", with req (a Request) and res (a Response) |
| 3 in 2 | as const, as T, is T (raw) | `` const N = 3 as const; ``<br>`` const isUser = (v: unknown): v is User => typeof v === "object"; `` | `` ts: const N = 3 as const; ``<br>`` ts: const isUser = (v: unknown): v is User => typeof v === "object"; `` | constant N is 3, never changing |
| 2 in 2 | Types that are one shape or another (raw) | `` type Result = { ok: true; value: number } \| { ok: false; error: string }; `` | `` ts: type Result = { ok: true; value: number } \| { ok: false; error: string }; `` | define type Result as one of these shapes: |
| 2 in 2 | Tools that work with any type (raw) | `` function first<T>(items: T[]): T { ``<br>``   return items[0]; ``<br>`` } `` | `` ts: function first<T>(items: T[]): T { ``<br>`` ts:   return items[0]; ``<br>`` ts: } `` | define first, for any type T, using items (a list of T) giving back a T |
| 1 in 1 | enum (raw) | `` enum Priority { ``<br>``   Low, ``<br>``   High, ``<br>`` } `` | `` ts: enum Priority { ``<br>`` ts:   Low, ``<br>`` ts:   High, ``<br>`` ts: } `` | define choices Priority: Low, High |

### React (TSX)

Props typed on the spot rank fourth by count and first by lines lost: they are why `ContactForm`, `Panel` and `AuthProvider` stay raw.

| Seen | Gap | Code | Today | Could say |
|---|---|---|---|---|
| 10 in 6 | Accessibility and form attributes (half) | `` function A() { ``<br>``   return <input aria-label="Name" tabIndex={0} autoComplete="name" />; ``<br>`` } `` | `` define component A ``<br>``     show: an input, with aria-label "Name", with tabIndex {0}, with autoComplete "name" `` | an input, labelled "Name" for screen readers (HTML says it already) |
| 9 in 7 | State starting at a typed or empty value (half) | `` function A() { ``<br>``   const [errors, setErrors] = useState<Record<string, string>>({}); ``<br>``   return <p>Hi</p>; ``<br>`` } `` | `` define component A ``<br>``     keep errors (a Record of text and text), starting at {} ``<br>``     show: a paragraph saying "Hi" `` | keep errors (text by name), starting at an empty record |
| 8 in 2 | An element given as a value (half) | `` function A() { ``<br>``   return <Suspense fallback={<Spinner />}><Page /></Suspense>; ``<br>`` } `` | `` define component A ``<br>``     show: ``<br>``         a Suspense, with fallback {<Spinner />} ``<br>``             a Page `` | a Suspense, showing a Spinner while it waits |
| 5 in 5 | Props typed on the spot (raw) | `` function Panel({ title, children }: { title: string; children: React.ReactNode }) { ``<br>``   return <h2>{title}</h2>; ``<br>`` } `` | `` tsx: function Panel({ title, children }: { title: string; children: React.ReactNode }) { ``<br>`` tsx:   return <h2>{title}</h2>; ``<br>`` tsx: } `` | define component Panel using title (text) and children (anything it can show) |
| 5 in 2 | useContext, createContext, lazy (raw) | `` const Ctx = createContext<Value \| undefined>(undefined); ``<br>`` const Page = lazy(() => import("./Page")); `` | `` tsx: const Ctx = createContext<Value \| undefined>(undefined); ``<br>`` constant Page is the result of lazy with () => import("./Page") `` | make a shared value Ctx (a Value), starting at undefined / bring in Page from "./Page" when it is first shown |
| 2 in 1 | useReducer and useCallback (raw) | `` function A() { ``<br>``   const [cart, dispatch] = useReducer(reducer, []); ``<br>``   const add = useCallback(() => dispatch("x"), []); ``<br>``   return <p>Hi</p>; ``<br>`` } `` | `` define component A ``<br>``     tsx: const [cart, dispatch] = useReducer(reducer, []); ``<br>``     constant add is the result of useCallback with () => dispatch("x"), [] ``<br>``     show: a paragraph saying "Hi" `` | keep cart, starting at an empty list, changed by reducer with dispatch |
| 2 in 1 | Unions of shapes (raw) | `` type Action = { type: "add"; id: number } \| { type: "clear" }; `` | `` tsx: type Action = { type: "add"; id: number } \| { type: "clear" }; `` | define type Action as one of these shapes: |
| 1 in 1 | React.FC components (raw) | `` const Card: React.FC<CardProps> = ({ name }) => ( ``<br>``   <li>{name}</li> ``<br>`` ); `` | `` tsx: const Card: React.FC<CardProps> = ({ name }) => ( ``<br>`` tsx:   <li>{name}</li> ``<br>`` tsx: ); `` | define component Card using name from CardProps |
| 1 in 1 | Changing one part of a state object (half) | `` function A() { ``<br>``   const [form, setForm] = useState(empty); ``<br>``   const change = (name: string, value: string) => { ``<br>``     setForm((prev) => ({ ...prev, [name]: value })); ``<br>``   }; ``<br>``   return <p>Hi</p>; ``<br>`` } `` | `` define component A ``<br>``     keep form, starting at empty ``<br>``     constant change is a tool using name (text), value (text) ``<br>``         change form from prev to ({ ...prev, [name]: value }) ``<br>``     show: a paragraph saying "Hi" `` | change form to itself with item name set to value |

### C++

Simple programs do well (`student_grades.cpp` is 75% plain). Classes that inherit (`bank.cpp`, 65% raw) and pointers don't.

| Seen | Gap | Code | Today | Could say |
|---|---|---|---|---|
| 25 in 6 | Pointers and -> (raw) | `` #include <iostream> ``<br>`` struct Node { int value; Node* next; }; ``<br>`` int main() { ``<br>``     Node* n = new Node{1, nullptr}; ``<br>``     std::cout << n->value << std::endl; ``<br>``     delete n; ``<br>``     return 0; ``<br>`` } `` | `` include <iostream> ``<br>`` define structure Node ``<br>``     field value: whole number ``<br>``     c++: Node* next; ``<br>`` c++: Node* n = new Node{1, nullptr}; ``<br>`` show n->value ``<br>`` c++: delete n; `` | make a pointer n to a new Node with 1, nothing / show the value of what n points to |
| 9 in 2 | Virtual, override, = 0 (raw) | `` class Shape { ``<br>`` public: ``<br>``     virtual double area() const = 0; ``<br>``     virtual ~Shape() = default; ``<br>`` }; ``<br>`` class Box : public Shape { ``<br>`` public: ``<br>``     double area() const override { return 1; } ``<br>`` }; ``<br>`` int main() { ``<br>``     return 0; ``<br>`` } `` | `` define class Shape ``<br>``     c++: virtual double area() const = 0; ``<br>``     c++: virtual ~Shape() = default; ``<br>`` define class Box based on Shape ``<br>``     c++: double area() const override { return 1; } `` | every Shape must define area giving back a decimal |
| 6 in 3 | Smart pointers and maps (raw) | `` #include <map> ``<br>`` #include <memory> ``<br>`` #include <string> ``<br>`` int main() { ``<br>``     std::map<std::string, int> ages; ``<br>``     ages["Ada"] = 36; ``<br>``     ages["Ada"]++; ``<br>``     auto p = std::make_unique<int>(3); ``<br>``     return 0; ``<br>`` } `` | `` include <map> ``<br>`` include <memory> ``<br>`` include <string> ``<br>`` make a std::map<std::string, int> called ages ``<br>`` set item "Ada" of ages to 36 ``<br>`` c++: ages["Ada"]++; ``<br>`` set p to std::make_unique<int>(3) `` | make a map called ages from text to whole numbers / increase item "Ada" of ages |
| 5 in 3 | cerr, and tools that shape output (raw) | `` #include <iostream> ``<br>`` #include <iomanip> ``<br>`` int main() { ``<br>``     double x = 2.5; ``<br>``     std::cerr << "Oops" << std::endl; ``<br>``     std::cout << std::fixed << std::setprecision(1) << x << std::endl; ``<br>``     return 0; ``<br>`` } `` | `` include <iostream> ``<br>`` include <iomanip> ``<br>`` set x to 2.5 ``<br>`` c++: std::cerr << "Oops" << std::endl; ``<br>`` show std::fixed followed by the result of std::setprecision with 1 followed by x `` | show "Oops" as an error / show x with 1 decimal place |
| 5 in 3 | Reading a file (half) | `` #include <fstream> ``<br>`` #include <string> ``<br>`` int main() { ``<br>``     std::ifstream file("a.txt"); ``<br>``     std::string line; ``<br>``     while (std::getline(file, line)) { ``<br>``         line = ""; ``<br>``     } ``<br>``     return 0; ``<br>`` } `` | `` include <fstream> ``<br>`` include <string> ``<br>`` make a std::ifstream called file with "a.txt" ``<br>`` make empty text called line ``<br>`` while (the result of std::getline with file, line) ``<br>``     set line to "" `` | open the file "a.txt" for reading as file / for each line line in file |
| 4 in 3 | Constructors that fill the fields (raw) | `` #include <string> ``<br>`` class Pet { ``<br>`` public: ``<br>``     Pet(std::string n) : name(n) {} ``<br>`` private: ``<br>``     std::string name; ``<br>`` }; ``<br>`` int main() { ``<br>``     return 0; ``<br>`` } `` | `` include <string> ``<br>`` define class Pet ``<br>``     c++: Pet(std::string n) : name(n) {} ``<br>``     the rest is private ``<br>``     field name: text `` | when a new Pet is made with text n, name starts at n |
| 3 in 3 | Constants outside main (raw) | `` #include <iostream> ``<br>`` const int PASS = 50; ``<br>`` int main() { ``<br>``     std::cout << PASS << std::endl; ``<br>``     return 0; ``<br>`` } `` | `` include <iostream> ``<br>`` above main: const int PASS = 50; ``<br>`` show PASS `` | constant PASS is 50, above main (Arduino says it already) |
| 2 in 2 | Templates (raw) | `` template <typename T> ``<br>`` T biggest(T a, T b) { ``<br>``     return a > b ? a : b; ``<br>`` } ``<br>`` int main() { ``<br>``     return biggest(1, 2); ``<br>`` } `` | `` above main: template <typename T> ``<br>`` above main: T biggest(T a, T b) { ``<br>`` above main:     return a > b ? a : b; ``<br>`` above main: } ``<br>`` c++: return biggest(1, 2); `` | define biggest, for any type T, using T a, T b giving back a T |
| 1 in 1 | enum (raw) | `` enum class Menu { Add, Quit }; ``<br>`` int main() { ``<br>``     Menu m = Menu::Quit; ``<br>``     return 0; ``<br>`` } `` | `` above main: enum class Menu { Add, Quit }; ``<br>`` c++: Menu m = Menu::Quit; `` | define choices Menu: Add, Quit |
| 1 in 1 | try and catch (raw) | `` #include <iostream> ``<br>`` #include <stdexcept> ``<br>`` int main() { ``<br>``     try { ``<br>``         throw std::runtime_error("no"); ``<br>``     } catch (const std::exception& e) { ``<br>``         std::cout << e.what() << std::endl; ``<br>``     } ``<br>``     return 0; ``<br>`` } `` | `` include <iostream> ``<br>`` include <stdexcept> ``<br>`` c++: try { ``<br>`` c++:     throw std::runtime_error("no"); ``<br>`` c++: } catch (const std::exception& e) { ``<br>`` c++:     std::cout << e.what() << std::endl; ``<br>`` c++: } `` | try / if it fails as e (Python and JavaScript say it already) |
| 1 in 1 | main with inputs (the whole file is refused) (raw) | `` #include <iostream> ``<br>`` int main(int argc, char* argv[]) { ``<br>``     std::cout << argc << std::endl; ``<br>``     return 0; ``<br>`` } `` | `` (refused) main takes inputs (argc, argv), which sentences can't say yet. `` | the program is given argc words, argv |
| 1 in 1 | namespace (raw) | `` namespace geo { ``<br>`` int side = 2; ``<br>`` } ``<br>`` int main() { ``<br>``     return 0; ``<br>`` } `` | `` above main: namespace geo { ``<br>`` above main: int side = 2; ``<br>`` above main: } `` | in the group of names geo: (its sentences under it) |

### JavaScript

Objects are the commonest gap; listeners on the page, timers and `.then` chains lose the most lines. `todo.js` is 76% plain, `shop_utils.js` 39%.

| Seen | Gap | Code | Today | Could say |
|---|---|---|---|---|
| 15 in 7 | An object written out (half) | `` const next = { x: 1, y: speed + 2 }; ``<br>`` const KEYS = { ``<br>``   up: 1, ``<br>``   down: 2, ``<br>`` }; `` | `` constant next is { x: 1, y: speed plus 2 } ``<br>`` constant KEYS is { up: 1, down: 2 } `` | constant next is a record with x 1 and y speed plus 2 |
| 5 in 4 | Taking values out of an object or list (raw) | `` const [first, ...rest] = names; ``<br>`` const { main, weather: [today] } = data; `` | `` js: const [first, ...rest] = names; ``<br>`` js: const { main, weather: [today] } = data; `` | take first from the start of names, and rest from what is left |
| 3 in 1 | A chain of steps (raw) | `` fetch("/api").then((res) => res.json()).then((data) => { ``<br>``   console.log(data); ``<br>`` }).catch((err) => console.error(err)); `` | `` js: fetch("/api").then((res) => res.json()).then((data) => { ``<br>`` js:   console.log(data); ``<br>`` js: }).catch((err) => console.error(err)); `` | run fetch with "/api", then with res: … / if it fails as err: |
| 3 in 1 | reduce, sort and other tools given a tool (half) | `` const total = items.reduce((sum, p) => sum + p.price, 0); ``<br>`` const sorted = items.sort((a, b) => a.price - b.price); `` | `` constant total is the result of items.reduce with (sum, p) => sum + p.price, 0 ``<br>`` constant sorted is the result of items.sort with (a, b) => a.price - b.price `` | constant total is the sum of p.price for each p in items |
| 2 in 2 | What a listener does with its event (raw) | `` document.addEventListener("keydown", (e) => { ``<br>``   if (e.key === " ") { ``<br>``     paused = true; ``<br>``   } ``<br>`` }); `` | `` js: document.addEventListener("keydown", (e) => { ``<br>`` js:   if (e.key === " ") { ``<br>`` js:     paused = true; ``<br>`` js:   } ``<br>`` js: }); `` | when a key is pressed, with the event as e |
| 2 in 2 | Maybe there, maybe not (?.) (raw) | `` box?.classList.remove("on"); ``<br>`` const n = data.items?.length; `` | `` js: box?.classList.remove("on"); ``<br>`` constant n is data.items?.length `` | if box is there, take box out of group on |
| 2 in 1 | Static, get and set in a class (raw) | `` class Dice { ``<br>``   static roll() { ``<br>``     return 4; ``<br>``   } ``<br>``   get top() { ``<br>``     return this.sides; ``<br>``   } ``<br>`` } `` | `` define class Dice ``<br>``     js: static roll() { ``<br>``     js:   return 4; ``<br>``     js: } ``<br>``     js: get top() { ``<br>``     js:   return this.sides; ``<br>``     js: } `` | define roll, shared by every Dice / define top as a worked-out value |
| 2 in 2 | Sharing several names at once (raw) | `` const a = 1; ``<br>`` const b = 2; ``<br>`` export { a, b as default }; `` | `` constant a is 1 ``<br>`` constant b is 2 ``<br>`` js: export { a, b as default }; `` | share a, and b as the main part |
| 1 in 1 | Text over several lines (raw) | `` box.innerHTML = ` ``<br>``   <b>${name}</b> ``<br>`` `; `` | `` js: box.innerHTML = ` ``<br>`` js:   <b>${name}</b> ``<br>`` js: `; `` | set the HTML of box to these lines: (quoted lines under it) |
| 1 in 1 | A web server's routes (raw) | `` app.get("/products/:id", async (req, res) => { ``<br>``   res.json(products); ``<br>`` }); `` | `` js: app.get("/products/:id", async (req, res) => { ``<br>`` js:   res.json(products); ``<br>`` js: }); `` | when app gets GET at "/products/:id", with req and res (as Python's web routes) |
| 1 in 1 | Repeating on a timer (raw) | `` const loop = setInterval(() => { ``<br>``   if (paused) return; ``<br>``   draw(); ``<br>`` }, 120); `` | `` js: const loop = setInterval(() => { ``<br>`` js:   if (paused) return; ``<br>`` js:   draw(); ``<br>`` js: }, 120); `` | every 120 milliseconds, known as loop |
| 1 in 1 | Inputs with parts and defaults (raw) | `` function load(city, { units = "metric" } = {}) { ``<br>``   return city + units; ``<br>`` } `` | `` js: function load(city, { units = "metric" } = {}) { ``<br>`` js:   return city + units; ``<br>`` js: } `` | define load using city, and units (usually "metric") from its options |
| 1 in 1 | Going through names and values (raw) | `` for (const [key, value] of Object.entries(prices)) { ``<br>``   console.log(key, value); ``<br>`` } `` | `` js: for (const [key, value] of Object.entries(prices)) { ``<br>`` js:   console.log(key, value); ``<br>`` js: } `` | for each key, value in pairs of prices (Python says it already) |

### Python

Mostly half plain: values copied through as code. Only decorators, `match`, types on inputs and a few single lines are raw.

| Seen | Gap | Code | Today | Could say |
|---|---|---|---|---|
| 52 in 17 | Named inputs in a call (half) | `` window = make(width=40, title="Notes") `` | `` set window to make(width=40, title='Notes') `` | set window to the result of make with width 40 and title "Notes" |
| 18 in 10 | A call used as a value (raw) | `` total = tax(price(item), 2) ``<br>`` print(clean_name("Ada")) `` | `` python: total = tax(price(item), 2) ``<br>`` show clean_name('Ada') `` | show the result of clean_name with "Ada" |
| 15 in 4 | Fields of a data class (half) | `` from dataclasses import dataclass ``<br>`` @dataclass ``<br>`` class Item: ``<br>``     name: str ``<br>``     price: float = 0.0 `` | `` bring in dataclass from dataclasses ``<br>`` decorate with dataclass ``<br>`` define class Item ``<br>``     field name: str ``<br>``     field price: float = 0.0 `` | field price: decimal, starting at 0.0 |
| 15 in 9 | Dictionary written out (half) | `` body = {"ok": True, "name": user} `` | `` set body to {"ok": yes, "name": user} `` | set body to a dictionary with "ok" as yes and "name" as user |
| 13 in 8 | A list or tuple written out (half) | `` row = [name, 3] ``<br>`` size = (640, 480) `` | `` create list row with name, 3 ``<br>`` set size to (640, 480) `` | set size to the pair 640 and 480 |
| 12 in 9 | Number formats in text (half) | `` print(f"Total: {total:,.2f}") `` | `` show "Total: {total:,.2f}" `` | show "Total: {total to 2 decimal places, with commas}" |
| 10 in 5 | range() in a loop (raw) | `` for i in range(0, 10, 2): ``<br>``     print(i) ``<br>`` for n in range(1, 6): ``<br>``     print(n) `` | `` python: for i in range(0, 10, 2): ``<br>``     show i ``<br>`` count n from 1 to 5 ``<br>``     show n `` | count i from 0 up to 10 (not including it) in steps of 2 |
| 6 in 3 | Types on inputs and results (raw) | `` def greet(name: str, age: int = 1) -> str: ``<br>``     return name `` | `` python: def greet(name: str, age: int=1) -> str: ``<br>``     give back name `` | define greet using name (text) and age (a whole number, usually 1), giving back text |
| 5 in 4 | Part of a list (a slice) (half) | `` top = scores[:3] ``<br>`` back = word[::-1] `` | `` set top to scores[:3] ``<br>`` set back to word[::-1] `` | set top to the first 3 of scores / word backwards |
| 2 in 2 | Adding to one item of a dictionary (raw) | `` totals[e.category] += e.amount `` | `` python: totals[e.category] += e.amount `` | increase item e.category of totals by e.amount |
| 2 in 2 | yield (raw) | `` def chunks(items): ``<br>``     for x in items: ``<br>``         yield x `` | `` define chunks using items ``<br>``     for each x in items ``<br>``         python: yield x `` | hand over x and carry on from here next time |
| 2 in 2 | lambda (half) | `` names.sort(key=lambda n: n.lower()) `` | `` sort names by (lambda n: n.lower()) `` | sort names by n in lowercase for each n |
| 1 in 1 | Setting one cell of a grid (raw) | `` grid[1][2] = 5 `` | `` python: grid[1][2] = 5 `` | set item 2 of item 1 of grid to 5 |
| 1 in 1 | match / case (raw) | `` match status: ``<br>``     case 200: ``<br>``         print("ok") ``<br>``     case _: ``<br>``         print("other") `` | `` python: match status: ``<br>``     python: case 200: ``<br>``         python: print('ok') ``<br>``     python: case _: ``<br>``         python: print('other') `` | depending on status / when it is 200 (JavaScript and C++ say it already) |
| 1 in 1 | *args and **kwargs (raw) | `` def log(*args, **kwargs): ``<br>``     print(args) `` | `` python: def log(*args, **kwargs): ``<br>``     show args `` | define log using any inputs args and any named inputs kwargs |
| 1 in 1 | Calling a tool that was passed in (raw) | `` def twice(func): ``<br>``     def wrapper(): ``<br>``         func() ``<br>``         func() ``<br>``     return wrapper `` | `` define twice using func ``<br>``     define wrapper ``<br>``         python: func() ``<br>``         python: func() ``<br>``     give back wrapper `` | run func |
| 1 in 1 | Unpacking with a star (raw) | `` first, *rest = names `` | `` python: first, *rest = names `` | set first to the first of names and rest to the others |
| 1 in 1 | enumerate with a start (half) | `` for i, name in enumerate(names, start=1): ``<br>``     print(i, name) `` | `` for each i, name in enumerate(names, start=1) ``<br>``     show i and name `` | for each name in names, counting with i from 1 |
| 1 in 1 | with several things at once (raw) | `` with open("a") as a, open("b") as b: ``<br>``     print(a, b) `` | `` python: with open('a') as a, open('b') as b: ``<br>``     show a and b `` | one "open the file" line inside the other |

### HTML

What a page shows is said well. The gaps are the head, form attributes, and CSS or JavaScript inside the page. One SVG in `report.html` stayed raw although the same SVG on its own is said in words; I didn't trace why.

| Seen | Gap | Code | Today | Could say |
|---|---|---|---|---|
| 49 in 9 | Attributes with no words of their own (half) | `` <input type="text" name="user" minlength="2" autocomplete="name"> ``<br>`` <form novalidate></form> `` | `` add a text box, of type text, sent as "user", with minlength 2, with autocomplete name ``<br>`` add a form, with novalidate `` | add a text box, at least 2 letters long, filled in by the browser with name |
| 14 in 8 | Links and settings in the head (raw) | `` <!DOCTYPE html> ``<br>`` <html lang="en"><head><meta charset="utf-8"><title>A</title><meta name="description" content="Fresh bread"><link rel="icon" href="favicon.ico"></head><body><p>Hi</p></body></html> `` | `` page language is en ``<br>`` page title is "A" ``<br>`` head: <meta name="description" content="Fresh bread"> ``<br>`` head: <link rel="icon" href="favicon.ico"> ``<br>`` add a paragraph "Hi" `` | page description is "Fresh bread" / page icon is "favicon.ico" |
| 3 in 1 | Tick box or radio button inside its label (raw) | `` <label><input type="checkbox" name="news"> Send me news</label> `` | `` add a label ``<br>``     html: <input type="checkbox" name="news"> Send me news `` | add a tick box sent as "news", then "Send me news", inside the label |
| 3 in 3 | JavaScript in an attribute (half) | `` <button onclick="openOrder(12)">Open</button> `` | `` add a button saying "Open", running "openOrder(12)" when clicked `` | when clicked: run openOrder with 12 (as React's buttons are said) |
| 3 in 1 | Table columns (half) | `` <table><colgroup><col span="2"></colgroup><tr><td>1</td></tr></table> `` | `` add a table ``<br>``     add a colgroup element ``<br>``         add a col element, with span 2 ``<br>``     add a row ``<br>``         add a cell "1" `` | add the column settings / add a column, covering 2 |
| 2 in 2 | Styles in the page (raw) | `` <!DOCTYPE html> ``<br>`` <html lang="en"><head><meta charset="utf-8"><title>A</title><style> ``<br>`` p { color: red; } ``<br>`` </style></head><body><p>Hi</p></body></html> `` | `` page language is en ``<br>`` page title is "A" ``<br>`` head: <style> ``<br>`` head: p { color: red; } ``<br>`` head: </style> ``<br>`` add a paragraph "Hi" `` | the Styling sentences, in a "styles in the page" block |
| 1 in 1 | Script in the page (raw) | `` <p>Hi</p> ``<br>`` <script> ``<br>``   let n = 1; ``<br>`` </script> `` | `` add a paragraph "Hi" ``<br>`` html: <script> ``<br>`` html:   let n = 1; ``<br>`` html: </script> `` | the Mechanics sentences, in a "script in the page" block |
| 1 in 1 | Ready-formatted code (raw) | `` <pre><code>a = 1 ``<br>`` print(a)</code></pre> `` | `` html: <pre><code>a = 1 ``<br>`` html: print(a)</code></pre> `` | add ready-formatted code, with its lines quoted under it |
| 1 in 1 | Picture with other sizes (raw) | `` <picture><source media="(min-width: 800px)" srcset="wide.webp"><img src="small.jpg" alt="Team"></picture> `` | `` html: <picture><source media="(min-width: 800px)" srcset="wide.webp"><img src="small.jpg" alt="Team"></picture> `` | add a picture of "small.jpg" described as "Team", or "wide.webp" on screens wider than 800 |
| 1 in 1 | Template (raw) | `` <template id="row"><p></p></template> `` | `` html: <template id="row"><p></p></template> `` | add a pattern to copy, called row |
| 1 in 1 | Suggestions list (half) | `` <datalist id="b"><option value="Firefox"></option></datalist> `` | `` add a datalist element called b ``<br>``     add an option, with value Firefox `` | add a list of suggestions called b |

### Arduino

Small gaps, mostly the same few words.

| Seen | Gap | Code | Today | Could say |
|---|---|---|---|---|
| 32 in 7 | Type words left in (float, unsigned long) (half) | `` float t = 21.5; ``<br>`` unsigned long last = 0; ``<br>`` void setup() { ``<br>`` } ``<br>`` void loop() { ``<br>``   t = 1.0; ``<br>``   last = millis(); ``<br>`` } `` | `` set float t to 21.5 ``<br>`` set unsigned long last to 0 ``<br>`` when the board starts ``<br>`` over and over ``<br>``     set t to 1.0 ``<br>``     set last to time since start `` | set decimal t to 21.5 / set long time last to 0 |
| 8 in 5 | One or the other (? :) (half) | `` int x = 0; ``<br>`` void setup() { ``<br>`` } ``<br>`` void loop() { ``<br>``   int side = x > 0 ? 1 : -1; ``<br>``   analogWrite(3, side); ``<br>`` } `` | `` set x to 0 ``<br>`` when the board starts ``<br>`` over and over ``<br>``     set whole number side to x > 0 ? 1 : -1 ``<br>``     set the brightness of pin 3 to side `` | set side to 1 if x is greater than 0 otherwise -1 (JavaScript says it already) |
| 2 in 2 | volatile (raw) | `` volatile int presses = 0; ``<br>`` void setup() { ``<br>`` } ``<br>`` void loop() { ``<br>``   presses = 0; ``<br>`` } `` | `` c++: volatile int presses = 0; ``<br>`` when the board starts ``<br>`` over and over ``<br>``     set presses to 0 `` | set presses to 0, changed by an interrupt |
| 2 in 1 | A loop that counts with a byte (raw) | `` const byte N = 4; ``<br>`` void setup() { ``<br>``   for (byte i = 0; i < N; i++) { ``<br>``     pinMode(i, OUTPUT); ``<br>``   } ``<br>`` } ``<br>`` void loop() { ``<br>`` } `` | `` constant byte N is 4 ``<br>`` when the board starts ``<br>``     c++: for (byte i = 0; i < N; i++) { ``<br>``     c++:   pinMode(i, OUTPUT); ``<br>``     c++: } ``<br>`` over and over `` | repeat N times, counting with byte i |
| 1 in 1 | enum states (raw) | `` enum State { GO, STOP }; ``<br>`` State state = STOP; ``<br>`` void setup() { ``<br>`` } ``<br>`` void loop() { ``<br>``   state = GO; ``<br>`` } `` | `` c++: enum State { GO, STOP }; ``<br>`` c++: State state = STOP; ``<br>`` when the board starts ``<br>`` over and over ``<br>``     set state to GO `` | define choices State: GO, STOP |
| 1 in 1 | Several names on one line (raw) | `` const int TRIG = 9, ECHO = 10; ``<br>`` void setup() { ``<br>`` } ``<br>`` void loop() { ``<br>``   digitalWrite(TRIG, HIGH); ``<br>`` } `` | `` c++: const int TRIG = 9, ECHO = 10; ``<br>`` when the board starts ``<br>`` over and over ``<br>``     turn pin TRIG on `` | constant TRIG is 9 and ECHO is 10 |
| 1 in 1 | Flip a pin (raw) | `` void setup() { ``<br>`` } ``<br>`` void loop() { ``<br>``   digitalWrite(LED_BUILTIN, !digitalRead(LED_BUILTIN)); ``<br>`` } `` | `` when the board starts ``<br>`` over and over ``<br>``     c++: digitalWrite(LED_BUILTIN, !digitalRead(LED_BUILTIN)); `` | turn the built-in light the other way |

## Languages with no sentences at all

`lang/languages.js` lists 41 entries. Eight have sentences, counting TypeScript and React as two. The other 33 don't:

- **27 you write as code, which IntuaCode only explains:** Vue, PHP, Ruby, ERB/EJS templates, C, Rust, Go, Zig, C#, Java,
  Kotlin, Swift, Objective-C, Dart, Scala, Lua, Shell, Elixir, Emacs Lisp, OCaml, Elm, ReScript, Solidity, CodeQL, TLA+,
  SystemRDL, SQL.
- **6 kept as text:** JSON, YAML, TOML, CSV, Markdown, plain text.

That was a design choice, and `README.md` and `INTUICODE.md` both say it. I didn't measure the explanations.

## Where the claims are stronger than the reality

| Where | What it says | What I found |
|---|---|---|
| `site/index.html:38` | "Select any part of a program and IntuaCode says it in sentences" | Not any part. Of the audit's lines, 54% of CSS, 49% of C++ and React and 64% of TypeScript stay raw. The page doesn't mention that some parts stay code. |
| `site/index.html:96` | "any of 40 languages. Python, web pages, C++ and Arduino can be said in sentences" | True as a list of languages, but "web pages" includes CSS, at 7% plain. The 40 also counts CSV, plain text and other data files. |
| `README.md:3-4` | Read CSS, TypeScript, React and C++ "in plain English, or turn it into sentences" | Overstated for those four. |
| `README.md:134-143` | An app an AI wrote reads as `define component Card using title and children from CardProps` | Only when the props type has a name. Typed on the spot, the whole component stays raw. `ROADMAP.md:118-122` admits this; the README doesn't. |
| `README.md:164`, `INTUICODE.md:61` | "30+" languages written as code | 27. It is 33 only with data and text files, which the table's next row lists separately. |
| `ROADMAP.md:26` | "Everything into sentences: HTML, CSS, JavaScript, C++ and Arduino … done" | The work was done; "everything" isn't in sentences. |
| `ROADMAP.md:98-99` | "100% of the JavaScript, C++ and Arduino lines read as sentences" | True only of that small set of files, and it counts half-plain lines. |
| `ROADMAP.md:225-230` | "In words" is the number tracked | It hides half-plain sentences, and `npm run coverage` doesn't measure HTML, CSS, C++ or Arduino at all. |

**Claims that hold:** every file that converted came back as the same program, as `README.md` promises.
`INTUICODE.md` is the most honest of the four: it says it isn't airtight, that what differs stays as code, and that
`property: value` is copied "as written" (line 615). The website undersells one thing: it doesn't mention TypeScript or
React.

## What to fix first

1. **CSS**, already under way.
2. **React and TypeScript together**, since they share a reader. Start with props typed on the spot, then typed class
   members. The first is one change with a large effect, and AI-written apps are the README's main example for these.
3. **JavaScript** listeners, timers and `.then` chains. TypeScript uses the same reader for them.
4. **Python's** half-plain values: named inputs, calls inside values, dictionaries and lists.
5. **C++**: accept `argc, argv` so files aren't refused, then `try`, constants outside `main`, and `virtual`/`override`.

Alongside these, report the half-plain share in `npm run coverage` for all eight languages, and add files the translators
weren't tuned on.
