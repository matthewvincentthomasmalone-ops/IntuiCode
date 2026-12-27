# IntuaCode

Write Python, websites, React and TypeScript, C++ and Arduino sketches by filling in ideas and sentences, and
read existing Python, JavaScript, TypeScript, React, HTML, CSS and C++ in plain English, or turn it into sentences.

IntuaCode is a rules-based translator, not an AI. Every sentence becomes a specific
line of Python, every summary points at real lines, and the same input always gives
the same result. The aim is to let intuition and plain language lead, while you stay
directly connected to every part of the code.

**Get it:** the public website is offline while IntuaCode becomes a paid product. The installers for Windows, Linux
and macOS are draft releases on GitHub, each with its SHA-256: only the owner sees them until one is published
by hand. `npm run site` runs the website and
the browser version on this computer only (http://127.0.0.1:8080; see "Run it"). [SECURITY.md](SECURITY.md) says what
IntuaCode does with your code (nothing leaves your computer), how to check a download, and how to report a problem.

## Two directions

**Write: idea → sentences → Python**

1. **Blueprints** are short stories with blanks: *"The computer picks a number between
   [1] and [20]. The player gets [5] guesses. After a wrong guess the game [gives a hint ▾]."*
   Filling the blanks writes sentences into the project's folders. Choices switch whole
   parts on and off, so a blueprint is a skeleton rather than a fixed outcome.
2. **Sentences** such as `ask for a number "Your guess: " and store in guess` sit in folders
   named for their purpose (Settings, Tools, Main program). Each one shows the Python it
   became and *why*, for example why "add" became `.append()` for a list but `+=` for a number.
3. **Python** is generated live, and runs in the page with a real terminal.

**Websites** have three folders: **Structure** (HTML: what is on the page), **Styling** (CSS:
how it looks) and **Mechanics** (JavaScript: what it does). They share names, so
"add a button called save" in Structure can be styled with "style save: background navy,
rounded corners 8" and used with "when save is clicked". A live preview updates as you type;
**Pick from the page** puts an element's name into your sentence, and messages and errors from
the page appear in the terminal, linked back to the sentence that caused them.

Styling and Mechanics can point at a thing three ways:
- by its **name**, in any capitals;
- by the **text it shows**, in quotes. For example, `set "Welcome" colour to navy`: IntuaCode names it in the page for you.
- by its **kind**: `the big heading`, `every button`.

Styling also takes everyday sentences: `set save background to white`, `give save a red border`,
`make the big heading bold`, `add group card: rounded corners, shadow`, `add save to group card`,
`add a colour called main #4f7cff`.

When a named part is added in Structure, Styling gets `style save:` ready to fill in. A button or form also
gets `when save is clicked` (or `is sent`) in Mechanics. Predictive Mode in each file offers what the others
have: Styling and Mechanics offer Structure's parts, and Structure offers the names they use that it doesn't
have yet.

Mechanics can make elements too, and they work like the ones in Structure:

```
for each task in tasks
    make a new list item saying task.text in todos and store in row
    when row is clicked
        run tick with task
when copy is clicked
    try
        wait for navigator.clipboard.writeText(passphrase)
        set the text of copied to "Copied."
    if it fails
        set the text of copied to "Select it and copy it yourself."
```

A first visit opens on **Code you can read is code you control**, with two ways in: **Bring in code** (Import) and
**Start something new** (New project), or **Look around first** at the Landing page behind it. It comes up once.

**Menu → New project** is where every project starts: from a template, planned step by step, or empty (a website
first). **Help** (top right) holds the Tutor's switch, **Explain the words here** (Ctrl+H) and the Index of every
sentence.

Everything you can start from is in **Project Templates** (in the Menu), by kind of project: Websites, Online services, Tools &
utilities, Productivity, Money, Health & habits, Learning, Creative & media, Social & sharing, Games, Learning
modules and Gadgets, then One idea at a time and Starting points. A first visit opens on the Landing page, a small website. Each project says where it runs (PC,
Phone, Web or Board), and the chips at the top show only those. A **kit** plans a whole kind of project
step by step; a **blueprint** writes its sentences from a story with blanks. Blueprints are plain text:
you can edit any of them, save your own, or turn your current project into a blueprint and put blanks
where your projects usually differ (`shelf:` says which kind it is, `platform:` where it runs).

**Games** are sentences too. A drawing area in Structure, then in Mechanics:

```
keep track of the keys
every frame
    if "left" is held
        decrease player x by 4
    clear game
    draw a rectangle at player x, 200 sized 20 by 20 in "tomato" on game
    draw text "Score: {score}" at 10, 24 in "white" on game
when the screen is tapped
    play a note of 440 for 0.1 seconds
```

**C++** projects use the same sentences. Types are worked out from values
(text → `std::string`, whole numbers → `int`) and every choice is explained; you can also name
them ("set decimal total to 0", "define area using decimal w, decimal h giving back decimal",
"constant LIMIT is 100"). Classes read like this:

```
define class Account
    field owner: text
    field balance: decimal = 0
    when made using text owner
        set self.owner to owner
    define deposit using decimal amount giving back nothing
        increase balance by amount
make a new Account with "Sam" and store in account
```

The desktop app compiles and runs C++ with the computer's compiler: **Visual Studio's** (the free
Build Tools are enough) on Windows, g++ or clang++ elsewhere. Compiler errors link back to the
sentence that caused them.

**Arduino** projects have one **Sketch** folder. Lines at the left edge are settings;
"when the board starts" runs once and "over and over" runs forever:

```
constant LED is 13
when the board starts
    make pin LED an output
    start the serial monitor at 9600
over and over
    turn pin LED on
    wait 500 milliseconds
    turn pin LED off
    wait 500 milliseconds
    show "blink"
```

In the desktop app, **Run** checks the sketch with arduino-cli (included in the Arduino IDE 2),
uploads it to a board plugged in by USB, and shows what the board sends in the terminal.

**React and TypeScript**, the stack most AI builders write (Lovable, Cursor, Claude Code, Codex), are sentence
languages too. Import an app an AI wrote, select any part in Unity and translate it: a component reads as
`define component Card using title and children from CardProps`, its state as `keep count, starting at 0`, an
effect as `whenever query changes`, and what it shows as the Structure words (`a heading saying {title}`,
`a ghost Button saying "Save", running save when clicked`), Tailwind classes in words (`styled as flexible layout,
items centred, gap 2`), Supabase queries as what they ask (`every row of the "notes" table in supabase sorted by
"created_at" from the end`). Types count: a sentence that would lose one stays as exact code (`ts:`, `tsx:`). Every
translation is checked against the original's syntax tree, so the sentences rebuild exactly the same program, or
the part stays as code and says why.

**Running a React app (desktop app).** Open a Vite app's folder (Lovable's projects are Vite apps) with
**Menu → Open folder**. It opens in place: every file comes in as its exact lines, and saving writes back only
the files you change, keeping their line endings. **Run** starts the project's own `npm run dev` and shows it in
the Preview; each change is saved a moment later and the dev server shows it, keeping the page's state. Its
packages are the project's own (`$ npm install` once, with [Node.js](https://nodejs.org)). Other sites the app
contacts are allowed, and the terminal lists each one. The browser version can't start a dev server, so it
builds the app in the page with esbuild and loads its packages (React and the rest) from esm.sh, at the versions
its package.json names: the Preview needs the internet there. It does what Vite does for the usual parts (the
`@/` alias, .env's `VITE_` settings, Tailwind with the project's config) but not what vite.config's plugins add.

**Files and folders: one project, several languages**

A project is a tree of files. **Menu → New file** and **New folder** add them, and **Import** (beside Project)
brings in files or a whole folder; a file goes in a folder
when its name says so (`docs/plan.md`, `dsp/gain.py`). Each file has a language, from its ending or chosen
in the list, and the language decides how it's written:

| Language | You write | On the right |
|---|---|---|
| Python, HTML, CSS, JavaScript, TypeScript, React (`.tsx`, `.jsx`), C++, Arduino | sentences | the code they make |
| Rust, C#, Swift, Kotlin, Go, Lua, Vue… (30+) | the code itself | what it does, in plain words |
| Markdown, CSV, JSON, YAML, TOML, text | notes and data | Markdown as a page, CSV as a table, JSON's shape |

A file's **⋯** renames or moves it, changes its language (the text stays as it is), makes it the file
**Run starts** (marked *start*), or deletes it. A folder's **⋯** renames it (its files move with it) or
deletes it with what's in it. Run starts the start file in its own way: a page in the preview, Python
(from the project's folder, so `open("data/scores.csv")` works), C++ or a sketch; only problems in the
files that run stop it. Python files can use what the Python files before them define (the import is
added for you; the start file comes last), and a website's other pages, styles and scripts work with its
main page (`index.html`, `style.css`, `script.js`). **Menu → New project → Your own files** starts with
just a README.

**The Library: parts to add to a project**

**Library** (in the Menu) is what goes *into* a project, where Project Templates is what you start
*from*. Two ways in:

- **Kinds of project** (web pages, phone apps and games, audio tools and DAWs, plug-ins, desktop apps,
  games, data and science, servers, boards and more): the languages each is usually written in and what
  each one does there, the frameworks people use, open-source projects worth reading (Ardour, Audacity,
  LMMS, Surge XT, Godot…, each with its licence and what to look at), the parts it's made of, and the
  Project Templates that fit.
- **Parts**, by what they do: Audio and DSP (gain in decibels, pan laws, filters, meters, compressors…),
  Music and MIDI, Interface, Shapes and colour, Games, Maths, Data, Files, Storage and databases,
  Networking, Security, Hardware, and **Coding integration**: ready-made code that joins two languages
  (Python calling C++, C++ in a web page with WebAssembly, a page talking to an Arduino, Rust from
  Python…), every side of the link at once.

A part comes in one or more languages; pick one and **Add to the project**. Sentences for a website, C++
or Arduino join the file of that language that's already there (they're one program); anything else gets
its own file (a Python one is a module the start file imports). A website part adds its page, styling and
script together. The Library is plain text in `lang/library/` (see its README), checked by the tests:
every sentence translates cleanly, and the audio and maths parts give the right numbers when they run.

**Plan a project: a map before you start**

**Plan it step by step** (in **Menu → New project**, or from a kit in Project Templates) asks what you're making, by the same kinds as
Project Templates, then lists the steps that kind of project usually has, in the order you'd build them. Start from
the smallest that works, the usual, or everything; preview any step's sentences; and watch **Your plan**
fill in beside them before you name it and build. IntuaCode lays the steps out in your folders as
sentences, with a **Project map** beside the folders. Each step says how much is done for you:

- **Walk**: written out in full, to read, run and change.
- **Hallway**: the structure is there and the key parts are named; you fill in the ‹blanks›, with
  notes to guide you (a DAW's EQ gives you the filter and leaves its transfer-function numbers to you).
- **Horizon**: what it is, what it's usually made with, and what to learn first. Too big to write
  for you, but now you know where it goes.

Click a step for its role in the project and a jump to its sentences; the explanation panel says
which step your cursor is in. **+ Step** (beside Project map) adds a step of your own to any project: a
name, how far along it is, what it's for, and how to check it's done. Its note goes at the cursor, so the map
takes you there.

**Ticking steps off.** Each step on the map has a checkbox and one line on how to check it's done (kits supply
their own; otherwise the step's depth says). The map counts them (**3 of 9 done**), the ticks are saved with the
project, and opening a project scrolls the map to the first step not done. A step's window lets you change its
check line.

**Hand to my AI.** For an AI assistant of your own to build from: **Hand to my AI** (under the map's count, once the
project has a map) writes the map as an [OpenSpec](https://openspec.dev) change. `proposal.md` says why, what each
step is for and which files it touches; `tasks.md` lists the steps as `- [ ] 1.1 …` tasks, each with its check,
ticked ones as `- [x]`. The desktop app writes them into the saved project's folder, at
`openspec/changes/<name>/`; the browser gives them as a `.zip` to unzip there. Nothing is sent anywhere: the AI
stays outside IntuaCode.

The tasks your AI ticks come back to the map. On the desktop, opening the project's folder takes the new ticks
from its `tasks.md` (the terminal says which), and Hand to my AI offers **Take its ticks** before writing over
them. In the browser, **Take ticks from a tasks.md…** reads one you choose. Only ticks come back: a task left
unticked there never unticks a step, and tasks the AI added of its own are left alone.

**INTENT.md: what it must do, checked.** The code says what a project does; nothing in it says what you meant.
**Menu → What it must do (INTENT.md)** starts a Markdown file of promises, one per `- ` line, in plain sentences:

```
- no file mentions "service_role"
- every table has row-level security
- there is a button called save
- handleSave in src/App.tsx is mine
```

Each one is checked against the real code every time the project changes: **kept**, **not kept** (Problems says where,
with **Show where**), or **can't be checked** (and why). Nothing is stored as kept, and nothing is changed for you: a
promise's state is worked out from the code each time, so it can't disagree with it. The checks are searches of the code,
not readings of it, so they can't make anything up. A promise IntuaCode doesn't know is said, with the ones it does.

- **Yours:** the help under the code offers **This part is mine**. When that part is changed outside IntuaCode (by an AI,
  another editor, Git), opening the project's folder says so, and Problems offers **Keep the change** or **Put mine
  back**. A promise taken out of INTENT.md outside IntuaCode is said too.
- **Steps that check themselves:** each step on the map shows how many of its checks hold: IntuaCode's own (no
  problems; a hallway step's ‹blanks› filled in) and any under `## Step n` in INTENT.md. A ticked step whose checks
  don't hold is marked `!` (ticks stay yours). **n parts of the code aren't in any step** lists the code the plan
  doesn't account for, which is where an AI's own additions show up.
- **Your AI is told:** Hand to my AI puts the promises and the parts that are yours in proposal.md, and a step's own
  checks on its task.

The promises it knows, and what each checks, are in [INTUICODE.md](INTUICODE.md#intentmd-what-you-meant-checked).

**What changed: each change to the code, and where it came from.** **Menu → What changed** lists the changes, newest
first. What changed is worked out by comparing the code before and after, never taken from whoever made it: the parts
it falls in, by name, `+`/`−` counts and the lines themselves, with **Show where**. Each is marked by where it came from:

- **You:** typing, in either mode. A burst is one entry, ended by a pause, opening another file or a Save.
- **IntuaCode:** code IntuaCode wrote when you asked: a fix you used, a promise added, your part put back, a Library
  part, a place for a new element in Styling or Mechanics.
- **Outside IntuaCode:** the code on disk wasn't what IntuaCode last wrote. An AI, another editor or Git changed it.
  The desktop app watches the open project's folder, so a change comes in as it's made (and is found when the folder
  is opened, if it was made while IntuaCode was closed). IntuaCode can't see who edits a file, so it says how the change came in, and
  lists what it knows separately (Hand to my AI's files are there; your AI ticked tasks.md).

An entry also says which promises in INTENT.md stopped (or started) being kept with it, and marks the parts that are
yours. The log is kept in `.intuicode/project.json` (the last 300 entries), so it goes where the project goes.

**IntuaCode never writes over a change made outside it.** While a saved project is open, the desktop app looks at its
folder every few seconds. A file changed there is read in (sentences rebuilt from the new code) and logged; new ticks
in Hand to my AI's tasks.md come to the map as your AI makes them; a file added or deleted there is said. If a file
was changed there *and* here before IntuaCode saved it, neither is written over: **Changed in two places** asks
whether to use the file on disk or keep yours, and both versions are in the log either way.

**Filling in a ‹blank›:** each one says what goes there in a few words (`set march wait to ‹ticks to wait
before the next step›`). With the cursor on it, the explanation under the windows says what kind of thing to write
(a number, a calculation, a test that's true or false…), how to work it out from the names the program
already has, and, behind **Show an example**, an answer that works, with **Put it in**. Tab selects the next
‹blank›; Problems lists the ones left, and clicking one selects it. Kit authors write these as `blank:` lines
(see `lang/kits/README.md`); the tests fill every ‹blank› with its answer and check the project works.

The ‹blanks› in the sentence shapes themselves (from the Index, CodeParts or Predictive Mode) say what goes there
too, worked out from the words around them: `add a path following "‹M 0 0 L 100 50›"` explains a path's pen moves
and offers shapes that fit the drawing's grid (a line, a triangle, a wave, a star…), `outlined in ‹navy›` offers
colours, `wait ‹number› seconds` the usual waits, `run ‹tool›` the program's own tools, `add a picture of
"‹file.jpg›"` the project's pictures. One click puts a choice in as one change (**Ctrl+Z** takes it back) and selects
the line's next ‹blank›. Problems names what each one needs ("Fill in ‹navy›: outline colour"), and clicking it
selects that ‹blank›, with its help in the explanation or, while that's folded, beside Problems. The choices are
`lang/values.js` `blank()`, the same knowledge as Drop down; the tests put every choice for every slot of every
sentence shape in its place and check it translates.

**Change this kit** (in planning, or from a kit in Project Templates) opens it as a form: its title, kind, where it
runs and what it's made of; its steps, which you can reorder, remove, mark as always included or ticked at
first, edit, add from any other kit, or write from scratch, with a Walk/Hallway/Horizon switch and its
sentences folder by folder. A check builds the kit as you go and says whether it works. A built-in kit is
changed as your copy, which replaces it (delete yours to get the original back), and a new kit appears in
planning under its kind as soon as it's saved. Everything underneath is plain text (**Edit as text**), kept
on your computer. The built-in templates and their format are in `lang/builder.js`, and more kits are in the
packs in `lang/kits/`.

**Full screen:** the corner button on the sentences, the code and the terminal makes that window fill the
work area; the same button, or Esc, brings the others back.

**More room:** the explanation under the windows starts folded into a slim bar; **Show explanation** opens it and
**Hide explanation** folds it again. While it's folded, what it suggests for the line you're on shows in **Help**,
above **Problems** at the bottom of the side: what usually comes next, fixes that work, the closest sentences
IntuaCode knows, what goes in a ‹blank›, and the tutor's tips, with the same buttons (**Show all** opens the
explanation). The chevron in the terminal's header folds the terminal down to that header. Drag the terminal's top edge to
make it taller or shorter (double-click it for the usual size). Run, and a program asking for input, bring
the terminal back; while it's folded, a dot on its tab says there's something new. IntuaCode remembers how
you left them.

**Editor mode (websites): move things on the page, then fine-tune them in Styling.** **Editor**, over the Preview,
puts the code and the page side by side, filling the window (the Project side, Help and the explanation go away; full
screen still works for either one, and the line between them can be dragged to make the page wider). Drag anything on
the page (a heading, a button, a box, a frame) roughly where you want it; hold **Alt** to move the box it's in. What you
point at or drag lights up its code in pink (Project Link on or off), its style first, since that's where a move goes. The move is
written as a sentence of its own in Styling, straight after the element's look (`style cta: position: relative, left:
40px, top: 16px`), and Styling opens at that line so you can fine-tune the numbers. The move is typed into Styling as if
you'd typed it, so **Ctrl+Z** there takes it back (move by move; on macOS and Linux, where the window's engine forgets
its Undo when the Preview is rebuilt, IntuaCode keeps the code's Undo itself, typing and moves alike). The next move of the same thing changes that sentence.
Something without a name is given one in its sentence first (`add a footer called footer`), only if that
makes exactly the same page with just the name added; otherwise it says to name it. The page is then rebuilt from the
code and asked where the element is: the bar over the page says it's moved only when the page shows it where you dropped
it, and if another style wins (an `!important`, a more specific rule), it says where the page put it instead. Nothing
about a move is remembered: the next one reads the page's own numbers again. **Editor** again brings everything back.

**Resizing, in Editor mode.** What you point at has a handle on its bottom right corner: drag it to resize. An embedded
page, a picture, a video or a drawing (or a box holding only one of them) keeps its shape; anything else resizes freely,
and keeps its shape with **Shift** held. The size shows as you drag (`#frame 400 × 268 its shape kept`). A shape kept is
written as a rule, so fine-tuning the width later keeps it too: `style frame: width: 396px, height: auto, aspect-ratio:
3 / 2` (the shape it had; padding and borders count apart, as CSS does, so the box is the size you dragged it to). A free
resize writes its width and height. It goes in the same sentence as a move, is typed so **Ctrl+Z** takes it back, and
the rebuilt page is asked its size: if another style wins (a `max-width`, or the box it's in), the bar says what size
the page made it. A word in a line of text can't be resized (its size is its letters'): it says to make it a box first.
In Editor mode an embedded page doesn't take the pointer into itself, so it can be pointed at, moved and resized.

**A webpage in a box.** `add a webpage box called news, from "https://…", sized 600 by 400` puts another page in a box
that keeps its shape: the page fills the box, so resizing the box (its corner in Editor mode, or a width in Styling:
`style news: width: 300px`) resizes the page, its height following. Its shape is a small rule Structure puts in the
page's head (`[data-webpage-box="600x400"] { width: 600px; aspect-ratio: 3 / 2; }`), before Styling, so Styling's rules
for its name win. Nothing goes inside the box but the page; read back, it's that sentence again.

**An app's windows, estimated (tkinter and JUCE).** A website shows itself in the Preview; an app's window can't run in a
browser, so for a project whose code makes windows (Python with tkinter, C++ with JUCE), the Preview draws an estimate of
them, read from the code, as soon as the project opens: each window at its size, the groups in it (frames, components
inside components) nested as the code nests them, and the parts in those, labelled as the code labels them (a list of
parts made in a loop shows as one group, `×5`). How sure each place is shows in its outline:
- **solid: exact.** The code says the numbers (`place(x=40, y=20)`, `setBounds(10, 20, 100, 30)`).
- **dashed: laid out by rules.** pack, grid, or JUCE's rectangle steps in `resized()` (`removeFromTop(40)`, `reduced(8)`…),
  followed as the toolkit does them: the arrangement is right, the sizes are estimated (fonts and native controls differ).
- **dotted: a sketch.** The program works it out when it runs (from the window's size, its state, a loop), so it's shown in
  the order the code adds it; hovering says why. Notes under the windows say what's made but never shown.

Editor mode works on it as on a page: what you point at lights up its code in pink (where it's placed first, then where
it's made and what it does), and a part whose numbers are in the code (solid) can be dragged: its new numbers are typed
into its line (`status.place(x=42, y=260)`), Ctrl+Z takes them back, and the estimate is read again to check the code puts
it there. A grid part moves by cell (`row=1, column=2`); a packed part says it's placed one after another, not at a
position. A part's corner resizes it, the same way: a placed part gets `place(…, width=60, height=30)`, a JUCE part
`setBounds`' width and height, and the window (its corner, with **Alt** when a part fills it) its `geometry("400x320")`
or `setSize(400, 320)`; a packed or gridded part says it's the size it asks for. Nothing about an estimate is kept: it's
read from the code each time it changes. Run still runs the program in the terminal.

**More toolkits: Qt, wxPython, Dear ImGui.** The same estimate, Editor mode and Measure work on Qt in Python (PySide6,
PySide2, PyQt5, PyQt6) and in C++ (Widgets), on wxPython, and on Dear ImGui (C++). Qt's box, grid and form layouts are
followed with its margins and spacing, what grows taking the room (a line edit across its row, a list down the window),
and `setGeometry`, `move` and `resize` with numbers are exact; wx's sizers are followed by proportion, `EXPAND` and
border, and `pos=`, `size=` are exact; ImGui's items go one below another from its window's padding (`SameLine`
beside), `SetCursorPos`, `SetNextWindowPos` and `SetNextWindowSize` exact. A drag or a corner rewrites those numbers
(a corner on a Qt part placed by `move()` makes it `setGeometry(x, y, w, h)`; on a wx part, `size=` is added). Measure
runs a PySide/PyQt or wxPython app as it runs a tkinter one, its window out of sight (Qt's probe sends a picture of each
window too; with no screen at all it lays out offscreen); a Qt Widgets (C++) or ImGui app carries its probe, a header
(`IntuaCodeQtProbe.h`, `IntuaCodeImGuiProbe.h`), as a JUCE one does. Qt's sizes are the ones its probe measured in
Windows 11's style, so the estimate of a PySide app there is to the pixel where the text's width doesn't count.

**Measure: the app as it really runs (desktop).** An estimate is the code read; **Measure**, beside Editor over the
Preview, asks the running app. For a tkinter app, IntuaCode runs it for a moment with its window out of sight (see-through
and off the screen) and a small probe asks Tk where it put every part, by the program's own names (`status`,
`self.entry`), then closes it. A JUCE app carries the probe, one header (`IntuaCodeProbe.h`, copied when you press
Measure and there's nothing to read yet): run with `INTUACODE_LAYOUT` set, it writes where every component is, and a
picture of each window, into the project's folder, and Measure reads that. The Preview then draws the window as measured
(solid green), each part linked to its code as before, until the code changes: then the estimate is back, saying the
measurement is older. A part is linked only where it's sure: by its name, by what it says (a button's text), or by its
place among the code's parts of its kind when there are just as many. Where the app shows more of a kind than the code
read makes, those stay unlinked and say so, rather than lighting up the wrong code. Measuring FEC 16's console
(1,672 components) linked 603 of the 635 parts it shows to their code. A move in Editor mode is still the code's part
moving: a part placed by numbers keeps the measurement (the code puts it as far from where it was measured), and Ctrl+Z
goes back to the code that was measured.
The estimate's sizes for Tk come from this measurement, so they agree within a pixel or two on the computer that measured
them.

**Customise: the look, as code.** **Menu → Customise** lays IntuaCode's look out as very simple code: a block for each
part of the window (IntuaCode, Menu bar, Project side, Help, Editor, Code, Terminal), each line a plain name and its
value, like `Text size = 14.5`. The values in seafoam are yours to change; the pink ones are fixed, there so it reads as
the whole of the look. A value is used as soon as it's right, and kept for next time; one that can't be used says why on
a line of its own under it (`-- ✗ Text size goes from 12 to 20. Still using 14.5.`) and the look keeps what it had.
**Back to the defaults** puts IntuaCode's own look back. What can change is a short list:
- **Colours:** the accent (links and outlines), the text, the editor's background and what you select, the words, quoted
  text and numbers in the sentences and code, and the terminal's glow (green phosphor; `amber` works too). A colour is
  a code (`#87CEEB`) or a name (`skyblue`), and is checked against the dark look it goes on: one too dark to read, or a
  background too light for the grey notes, is refused.
- **Fonts and sizes:** the font of the menus and help, and the fonts and text sizes of the editor (Unity and the
  sentences) and the code. The editor's fonts must be fixed-width (every letter as wide as the others, or the marks
  under the text drift), and must be on the computer.
- **Where things sit:** the Menu bar at the top or bottom, the Project side on the left or right, Help on the right or
  left. In a narrow window everything stacks, as before.

Nothing else changes: not the layout's sizes, the green of the sentence parts or the pink of Project Link (the help
names them), and not the look itself, which is dark.

**Predictive Mode:** the black **Predictive Mode** button on the sentences turns predictions on and off. While
it's on, the sentence you're typing is predicted the way a terminal predicts a command: the rest of it shows
after the cursor in dim text, and a list under the line shows other guesses. Guesses come from sentences
you've written before (in the project's files, and every line you finish with Enter, newest first, but
never the line you've just written, straight above), then the sentences IntuaCode knows (with their blanks),
then the names in your program. What usually goes under the line above is guessed first: after a text box, a
button; after a list, its first item. **→** takes all of the dim text, **Ctrl+→** one word, **↑ ↓** choose
another, **Tab** or **Enter** use the one picked, and **Esc** puts it away. Off, nothing pops up while you
type. IntuaCode remembers whether it's on, and the history of lines stays in this browser or app
(`lang/predict.js`).

**What next:** the help asks about the line you've just written (the cursor's, or the one above after Enter),
in the explanation, or in **Help** beside Problems while the explanation is folded. While Predictive Mode is on,
it offers what people usually do next: show a page you linked to inside yours, or open it in a new tab; give
an embedded page a size and a tooltip; describe a picture; add a button for a text box, the first item of a
list, a heading for a section; draw on a drawing area every frame (in Mechanics); in Python, show an answer
back, check a number, go through a list, wait in a forever loop. Always, it says when a line likely won't
work as written: an embedded page of a site that doesn't let other pages show it (Google, GitHub, YouTube's
video pages and others) stays blank or says it refused to connect, so it offers a link instead, or the
site's embed address where there is one (YouTube, Vimeo, Spotify). One click writes the step in its place,
with its first ‹blank› selected, and **Ctrl+Z** takes it back; **Not now** puts it away.

**Fixes that work:** when a line has a problem, the help under the sentences (and **Problems**), in Split
Mode and in Unity's green parts, offers a fix made from the line itself: a word spelled the way IntuaCode spells it (`backgrond` → `background`), a name
your project has (`buyy` → `buy`), what the problem suggests (`whit` → `white`), "when buy is clicked, show
"hi"" split into the event and the line inside it, or the closest sentence with your own values in it. Each
one is translated before it's shown, and only those that come out with no errors are offered, with the
changed words marked. **Use this** (or **Fix** in Problems) puts it in; **Ctrl+Z** takes it back. When no
small change works, nothing is offered rather than a guess (`lang/fixes.js`).

**Insert Section:** the **+ Insert Section** button above the code (in Unity and in Split Mode) lists small
ready-made things for the open file's language: text boxes and drop-down menus for a page, shadows and layouts for
its styling, clicks and sounds for its script; for Python, C++ and the other general languages, the building blocks
and then the kinds of project, each with its parts from the Library. One goes in where the cursor is, in the block
the cursor is in, as sentences (green in Unity) with the first ‹blank› selected to type over; languages without
sentences get their own code. Undo takes it out. The lists are plain text in `lang/sections/`, and
`tests/sections.test.mjs` writes and reads the code of every one.

**Drop down:** the **Drop down** button (on Split Mode's sentences, and in Unity for the green parts and the code)
puts a small box under every value: numbers (with
or without units), colour codes, colour names and CSS words like `center` or `bold`. **−** and **+** nudge it
(hold for more; for a colour they make it darker or lighter), and **▾** lists the values usually chosen in
that spot, each with what it means: line height says that 1.5 reads comfortably and headings sit tighter;
text size names 16 as the browser's usual size; a pin lists which pins can dim a light; a colour gets a
palette and a picker. Alt+↓ opens the list for the value at the cursor. What's usual where is plain data in
`lang/values.js`. (A plain CSS property given a value too many, like `line-height: 1.1 #000000`, is pointed
out with what was probably meant.)

**Images:** **Menu → Add an image…** adds a PNG, JPEG,
GIF, WebP or SVG to the project's `images/` folder, with a thumbnail. **Use** puts in a sentence that uses
it, for the folder you're in: `add a picture of "images/cat.png" described as "…"` (Structure),
`style page: background picture images/sky.jpg` (Styling), `load the picture "images/ship.png" as ship`
and then `draw ship at x, y on game` (Mechanics, for games), or `tk.PhotoImage(file="images/ship.png")`
(Python, in a tkinter window). The preview shows them straight away. Saving a project writes them into
`images/` beside the code; the browser keeps them for you until then. A sentence that names a picture
elsewhere on the computer (`add a picture of "C:\Users\…\tools.jpg"`) gets a warning, because a page can
only show its own files and the web. **Add the picture…** beside it picks the file with the same chooser,
copies it into `images/` and puts `images/tools.jpg` in the line (Undo takes it back). IntuaCode doesn't
read the file from the path itself: the app only reads folders you picked.

**Two sides, and the help follows the one you're in**

Everything under the panes (the explanation, the tutor, the glossary) follows the side you're working
in, marked by the lamp on its title plate. In the **sentences**, it's about how things are said: the
shape a sentence follows (`while ‹condition›`, with your words in its parts), and how to talk to the
program (blocks, names, `store in`, quotes, `called`, groups, pins…). Click a line of the **code**, and
it's about the code: what each term in the line is, the names you made, and why it's written that way.
↑ and ↓ move through the code; Enter or a double-click goes to its sentence.

**Ctrl+H** (or **Explain the words here** in Help, in Split Mode) explains the words in a selection, or in the section the cursor is in (the line and anything
indented under it). In the code, every term gets a definition, an example and related terms you can
follow. In the sentences only the words that aren't everyday English get one (`hero`, `cta`, `pull-up`,
`give back`…); where a section is all everyday words, it shows the shapes those sentences follow, and
others in the same family, instead. The terms are plain data in `lang/glossary_terms.js`; finding them is
`lang/glossary.js`.

**Tutor: think in the language's style**

Open **Help** (top right) and turn on **Tutor**; a dot on Help shows it's on. In the sentences, a balloon introduces each way of talking to the program
the first time you use it, and **✎ Say it yourself** covers a sentence and asks you to say its code in
words: any sentence that makes exactly the same program is right, so other ways of saying it count. In
the code, a balloon points out how the language likes things said the first time you meet each habit
(in Python: imports first, CAPITALS for settings, `self`, the `__main__` guard, f-strings…), with the why
behind it, and **✎ Write it yourself** covers the code and asks you to write it, checked with the same exact
comparison that proves round trips: right or wrong, never a guess. Once you've written a habit right three
times, its notes step back, and **Write this line as Python** turns the sentence into the code you now
know (checked to make exactly the same program).

The tutor speaks **C++ and Arduino** too: kinds before names (`int guesses = 0;`), `std::`, `const`,
the `;` and the braces, `cout <<`, references, classes with `public:` and `this->`, and on a board
`setup` and `loop`, `pinMode`, `INPUT_PULLUP` (pressed reads LOW), `millis()` instead of `delay`,
`unsigned long` for times. A C++ answer is right when C++ reads exactly the same tokens as the
expected line, however it is spaced.

Python's habits are found with Python's own parser (`style_points` in `lang/python_reader.py`),
C++'s with tree-sitter's (`cppStylePoints` in `lang/tutor.js`, where all the notes are too).

**Unity: the project in one pane, any part of it in sentences**

IntuaCode opens in **Unity** (Split Mode is the other mode, and the one used last is remembered). Unity
shows the file picked in the project's tree as real code, its sentences in translucent dark green and its exact
lines (`python: …`, `c++: …`) as plain code. Parts added from the Library, new files and imported code show
up in it straight away, and Split Mode always shows the same file. Select some code and press **Translate to
Plain Language Syntax** (Ctrl+Shift+D, or the button that appears over the selection): those lines turn into
sentences right where they are, in green. The selection grows to whole statements (an `if` takes its `else`;
a `{` takes its `}`), and it can take in green parts (even Select all): they stay as they are, and only the
code around them is translated. Change the sentences, and **Original Code** (Ctrl+Shift+B) turns them back into
code in the same place:

- a part nobody changed comes back **exactly** as it was;
- a changed part is written in the context of the code around it, so the names and kinds there are
  known, and it comes back in the file's own indentation, with any `import` or `#include` it now needs
  added at the top;
- a part with a problem stays as sentences until it's fixed, and the help says why (and shows the code
  it will write while you type).

Pressing **Original Code** (or **Original Code (all)**) turns Predictive Mode off, and the button becomes a
pressed **Revert**. Press it again to put the sentences, and Predictive Mode, back as they were. Edit the code
in between and the button goes back to Original Code.

**Split Mode's left pane is always sentences.** Code parts a file has in Unity are said in sentences when it's
shown there (a line no sentence can say stays as exact code, and the terminal says which). Back in Unity they
are code again: exactly as they were if nothing changed in Split Mode, or written from the sentences as edited.

The **help** under the pane is Split Mode's help: on a green line, the sentence and the code it makes, its
shape and its words; on a line of code, the terms in it and the part it belongs to. **Hide explanation** folds it
away. **Predictive Mode** works in green parts as it does in Split Mode: the rest of the sentence shows dim
after the cursor (→ takes it, Ctrl+→ one word). **Copy** copies the file's code, what Run uses.

What turns into code is the file's own code, so the code IntuaCode writes around a file (a C++ `main` and its
includes, a page's head) isn't shown, as in Split Mode. A C++ file's tools, classes and includes stay as
sentences, because their code goes above `main`; each statement in it is its own green part.

**Import: code from anywhere becomes the project's own files**

**Import** (beside Project) brings in a single file, pasted code, a whole folder, a
`.zip` or the example project, such as code an AI wrote for you. A folder, `.zip` or example becomes a new
project (the one before is kept: type `restore` to swap back); single files join the open project. Python,
CSS, JavaScript, TypeScript and React come in as their exact lines, ready to translate any part in Unity; HTML
pages, C++ programs and Arduino sketches are read into sentences (checked against the original), because
IntuaCode writes the page, `main` or `setup` and `loop` around them. Every other language (C, Rust, Go, C#,
Java, Kotlin, Swift, PHP, Ruby, Bash, Lua, Dart, SQL, Vue…), and data and notes (JSON, YAML, TOML, CSV,
Markdown), comes in as it is, and the help reads it to you part by part (`lang/code_read.js`). A big import (more
than two HTML, C++ or Arduino files, or more than 40 KB of them) comes in at once as their exact lines, and each is
turned into sentences in the background, in a worker (`lang/convert_worker.js`) so the window stays free: the file
open first, then the rest, the status line saying how far it's got. A file you change while it waits stays as code
(Translate turns it into sentences). A `.env` secrets file is never brought in. Pasted code and files whose name doesn't say are **auto-detected** from
their text, with the reason shown.

**Saving and Backups**

The open project is kept in the browser as you work. **Menu → Save** (Ctrl+S) in a browser asks the project's
name the first time, then downloads it as `<name>.zip` (**Save as…**, Ctrl+Shift+S, asks again), laid out as the desktop app saves a folder (the code files, your sentences in `.intuicode/`, pictures
in `images/`); Import → Open a `.zip` opens it again exactly as it was. Leaving the page with changes since the
last Save asks first. **Menu → Backups…** lists a copy of the project from every 2 minutes it changed, the last
15 (half an hour), kept in this browser (or the desktop app) for whichever project was open; Restore brings one
back, after keeping a copy of what's open now.

**Parts: the project by what each piece is for**

Every file is split into **parts** (a function, a page section, a style rule, a block of settings, a sentence
and the sentences under it), and each part has a type (`lang/parts.js`):

| Type | What it covers |
|---|---|
| **Interface & Display** | what people see and use: pages, screens, layout, styles, text, buttons, lights, sound |
| **Backend & Mechanics** | what works behind the scenes: logic, calculations, data, saving, timing, other programs |
| **Setup & Settings** | what gets things ready: imports, settings, pins, configuration and build files |
| **Data & Notes** | data files, content and notes |
| **Tests & Checks** | test files, test functions and benchmarks (a `tests/` folder, `test_x.py`, `x.test.js`, `XTests.cpp`, `TEST(…)`, `it("…")`) |

The side panel has two views. The seafoam button beside **Import** switches between them:

- **File View** shows the project's files and folders.
- **CodeParts** lists every part of every file. It can group them **by Type**, **by File** or **by
  Language** (each language with what it does in the project: "HTML: the page", "CSS: how it looks").
  **Find a part** searches names, files and the parts' own words. Click a part to open it. A long group
  lists 80 parts, then more on request.

Each file in the tree shows a dot for Interface and one for Mechanics if it has them. A C++ function is
named as `Class::method()`, even when its `{` is on the next line or it sits in a `namespace`. A test is
named by what it tests.

The buttons at the top (**Interface**, **Mechanics**, **Setup**, **Data** and **Tests**; the last three appear
only when the project has that kind of part) show only that
kind of part:

- The side panel switches to CodeParts (and back when you press the button again) and lists only those
  parts, file by file.
- The main pane shows only them: each part with its own lines and line numbers, file by file, a page at a
  time.
- **Open** on a part, or **Edit whole files**, goes back to the editor. There the part's file is shown
  whole, everything else stepped back, and the lines of a shown part that do something else (the `delay`
  in a loop that lights an LED) half dimmed.
- The Library keeps only parts with that kind of code.

Most people reading code an AI wrote start with **Interface**: it's the part you can see change.

**Project Link: what you're using, in the code**

With a website open in the **Preview**, **Project Link** (on by default, beside Pick from the page) lights up the
code behind whatever you're using in the page, in light pink: pointing at an element marks its sentence and the
ones inside it, the style rules that match it and the script lines that name it; clicking or typing marks the
handler that answered. It shows in Unity's pane and in both panes of Split Mode, and on the files, folders and
parts in the side. A bar over the preview says what's in use and where its code is; click a file there to open
it. Pointing never scrolls; a click brings the code into view. Predictive Mode and Project Link take turns:
turning one on turns the other off, so clicking around a running page never brings up predictions.

Project Link works on pages IntuaCode serves in the Preview, not on a site running on its own domain: IntuaCode
marks each element of its pages with its sentence line, and a live site has none of those marks (and the browser
keeps other sites' pages apart).

**The Preview's address**

In the desktop app the Preview serves every file of the project at a local address, shown over the page
(`http://127.0.0.1:…`, only this computer can open it), as any web server would: a page loads its other scripts
and modules, JSON, pictures and sounds by path, and a file that isn't in the project gets "404 Not Found" (the
terminal says which). That address is a secure context, so Web MIDI and Web Serial work where the window has
them (Windows); **Open in your browser** opens the same page in your own browser. The browser version shows one
page, with its style sheets and main script inlined; a page that loads other files (a module, say) needs the
desktop app, and the Preview says what didn't load.

## Desktop app

The desktop app (built with [Tauri](https://tauri.app)) adds what a browser can't do:

- **Real folders.** Menu → New project (Ctrl+N), Open folder (Ctrl+O), Save (Ctrl+S) and Save as
  (Ctrl+Shift+S). The first Save asks the project's name and where it goes (`Documents\IntuaCode`
  unless you choose somewhere else), then makes a folder with that name there; the name is the
  project's name too. It only makes one where no folder of that name has anything in it, so it never
  saves over another project. Save as saves a copy under a new name or in a new place, and the
  project is saved there from then on. Your code files are the project;
  the sentences are kept in `.intuicode/` beside them. If the code on disk is changed in
  another editor, its sentences are rebuilt from it. A folder of Python, a web page, a C++
  program or an Arduino sketch that wasn't made with IntuaCode opens as sentences; any other
  folder of code comes in as a new project, as Import does. Folders and `.zip` files dropped on the window
  come in as projects; single files join the open one. Closing the window with changes since the last
  Save asks whether to save them first (they're in Backups either way).
- **Real Python.** Programs run with the Python installed on the computer, with live
  output, typed input and a Stop button, so web servers and packages work. Without Python
  installed, the built-in one is used. Stop, or closing IntuaCode, ends a program and anything it
  started. If the project folder has a virtual environment (`.venv` or `venv`), Run and `$`
  commands use its Python and pip. On Linux that is how packages are installed, because the
  system's Python keeps its packages for the system: type `$ python3 -m venv .venv`, then
  `$ pip install flask` (Ubuntu and Debian need `python3-venv` first, which the `.deb` brings).
- **C++.** Compiled with Visual Studio's `cl` on Windows (found automatically; install
  [Build Tools for Visual Studio](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
  with "Desktop development with C++" if you don't have it), or g++/clang++ on macOS and Linux.
- **Arduino.** Uses `arduino-cli`, found on the PATH or inside an installed Arduino IDE 2. On
  Linux it is also found in `~/bin` (where its install script puts it), `~/.local/bin`, the snap,
  or an Arduino IDE 2 unpacked from its `.zip` (in your home folder, `~/Downloads` or `/opt`) or
  installed from Flathub; the IDE's AppImage keeps its arduino-cli out of reach. Uploading on Linux
  needs your account in the `dialout` group (`uucp` on Arch), once:
  `$ sudo usermod -aG dialout $USER`, then log out and back in. The
  first time, install the board support: `$ arduino-cli core install arduino:avr`. Official
  boards are recognised on their USB port; for a board with a USB-serial chip (CH340, CP2102:
  many ESP32 and clone boards), type `board esp32` (or `uno`, `nano`, `mega`, or arduino-cli's
  full name for it) in the terminal once, and Run uploads to it.
- **Commands.** Type `$` and a command in the terminal to run it in the project folder:
  `$ git status`, `$ pip install flask`. On Linux, `$ sudo …` asks for your password in a window
  when the computer has a password helper (KDE's `ksshaskpass`, or `ssh-askpass`); without one,
  run sudo in your own terminal.

The window only works in folders you pick with its own Open/Save dialogs (or drop on it), and code you open is
never run in it: the website preview runs at its own local address, apart from the editor, and can't use the
app's commands. See "nothing untrusted runs in the desktop window" in [ARCHITECTURE.md](ARCHITECTURE.md).

### Getting the installer

Installers are built by GitHub for Windows, macOS and Linux: go to
**Actions → Desktop app → Run workflow**, or push a tag like `v0.1.0`. When it finishes,
the files are on a **draft** release: private until it's published by hand (Releases → Edit → Publish), and
`gh release download <tag>` fetches them while signed in.

To try a branch or pull request before it is released, open its **Desktop app tests** run:
under **Artifacts**, `IntuaCode-windows-exe` is the app as a single `intuicode.exe` that runs
without installing (`gh run download <run-id> -n IntuaCode-windows-exe` fetches it). It is a debug
build, so it starts a little slower than a released one.

These builds aren't code-signed yet, so the first time you open the app:

- **Windows:** if SmartScreen says "Windows protected your PC", choose **More info → Run anyway**.
- **macOS:** right-click the app and choose **Open**, then **Open** again (or System Settings →
  Privacy & Security → **Open Anyway**).
- **Linux:** install the `.deb` with `sudo apt install ./IntuaCode*.deb` (Ubuntu, Debian, Mint;
  it also brings Python's venv support and g++), or the `.rpm` with `sudo dnf install ./IntuaCode*.rpm`
  (Fedora). Or make the `.AppImage` executable (`chmod +x IntuaCode*.AppImage`) and run it.

### Building it yourself

You need [Rust](https://rustup.rs) and Node.js, plus on Linux:
`sudo apt install build-essential libwebkit2gtk-4.1-dev libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev`.

```
npm install && npm run vendor && python3 tools/fetch_pyodide.py
npm run desktop:dev      # run it
npm run desktop:build    # make an installer for this computer
```

On Linux, `desktop:build` makes a `.deb`, an `.rpm` and an `.AppImage` in
`src-tauri/target/release/bundle/`. An AppImage runs on Linux versions as new as the one it was
built on, or newer, which is why the released one is built on Ubuntu 22.04.

## Tests

```
npm install
npm test            # reader, translators, blueprints, web reader, exact round-trips
npm run coverage    # how much real code reads as sentences
npm run meaning     # which of Python's and JavaScript's words have an example that runs and gives what they say
```

The desktop app has its own tests, which open the real app window and drive it (Python with
typed input, shell commands, files and the folders allowed, the sandboxed preview, Editor mode, C++,
Arduino, code opened as sentences). GitHub runs them on Linux and on Windows (with Visual
Studio's compiler) for every push to `main` and every pull request
(**Actions → Desktop app tests**). To run them on Linux:

```
npm run tauri -- build --debug --no-bundle
cargo test --manifest-path src-tauri/Cargo.toml   # the desktop layer's own checks
cargo install tauri-driver --locked            # and: sudo apt install webkit2gtk-driver xvfb
xvfb-run node tests/e2e/run.mjs
```

## Run it

The website (the home page, with the browser version under `/app/`) runs on this computer only, on the loopback
address:

```
npm run site
```

Then open http://127.0.0.1:8080 (the app is at http://127.0.0.1:8080/app/). It builds the app (`dist/`) and the
site (`_site/`): `tools/build_site.mjs` puts the home page (`site/`) at the top, the app under `app/`, the newest
release's downloads and checksums in `downloads.json`, and `.well-known/security.txt`. `tools/serve_site.mjs`
serves it on 127.0.0.1 only, so nothing else on the network can reach it; `node tools/serve_site.mjs 9000` serves
an already-built `_site/` on another port.

The public website (GitHub Pages, `.github/workflows/pages.yml`) is offline while IntuaCode becomes a paid product;
that workflow only checks that the site builds. pages.yml says how to publish it again under the final domain.

Installers come from `.github/workflows/desktop.yml` (Actions → Desktop app → Run workflow on `main`): Windows,
Linux and macOS for the version in `src-tauri/tauri.conf.json`, attached to a GitHub Release with
`SHA256SUMS.txt` and a signed provenance attestation each.

To run it on your own computer:

```
python3 run.py
```

Then open http://localhost:8000. Python runs inside the page (Pyodide) and the web reader
uses tree-sitter. By default both are loaded from a CDN. To work offline, or to publish as
a hosted page, download them once:

```
python3 tools/fetch_pyodide.py
npm install && npm run vendor
```

## How it is built

| File | What it does |
|---|---|
| `lang/python.js` | Sentences → Python: sentence rules, word swaps, symbol table, Index content |
| `lang/python_reader.py` | Python → sections, summaries and sentences, using Python's own `ast` parser |
| `lang/web_write.js` | Sentences → HTML, CSS and JavaScript (website projects), live preview document |
| `lang/web_read.js` | JavaScript / React / TypeScript, HTML, CSS and C++ → sections, summaries, cross-language links |
| `lang/cpp_write.js` | Sentences → C++ and Arduino sketches |
| `lang/convert.js` | HTML, CSS, JavaScript, TypeScript, React, C++ and Arduino → sentences, checked exact against the original |
| `lang/ts_write.js` | Sentences → TypeScript and React (built on the JavaScript writer), and the Lovable-stack phrase packs (Tailwind, shadcn/ui, react-router, TanStack Query, Supabase) |
| `lang/ts_convert.js` | What TypeScript and React add to the JavaScript reader: types, shapes, components, state, effects, JSX |
| `lang/blueprints.js` | Blueprint format, built-in blueprints, filling blanks |
| `lang/languages.js` | Every language a project's file can be in: its endings, its tree-sitter grammar, and whether it's written in sentences, as code or as text |
| `lang/project.js` | A project as a tree of files: paths checked, each engine compiling its own files, Markdown/CSV/JSON shown as what they are |
| `lang/library.js`, `lang/library/` | The Library: kinds of project and the parts they're made of, in plain-text packs |
| `lang/sections.js`, `lang/sections/` | Insert Section: the small things listed for each language, in plain-text packs, and where each goes in a file |
| `lang/promises.js` | INTENT.md: promises in plain sentences, each checked against the code; the names code defines; each step's checks |
| `lang/changelog.js` | What changed: the lines between two versions of the code, the parts they fall in, counts, and each entry checked when read back |
| `lang/openspec.js` | Hand to my AI: the project map as an OpenSpec change (`proposal.md`, `tasks.md`), and the `.zip` the browser offers |
| `lang/look.js` | Customise: the look as very simple code, the settings that can change, each value checked (in words), and what it sets on the page |
| `lang/gui_kits.js` | The GUI estimate's other toolkits: Qt (PySide/PyQt and C++ Widgets: box, grid and form layouts), wxPython (sizers) and Dear ImGui (its items' flow), each read, laid out, moved and resized in its code, and their probes |
| `lang/gui.js` | The GUI estimate: an app's windows (tkinter, JUCE) read from its code, each part exact, laid out by rules or a sketch, and a drag as new numbers in its line; the probes (tkinter, JUCE) and a measured app drawn the same way |
| `lang/arrange.js` | Editor mode: something dragged or resized in the Preview, said as a style sentence (where it goes in Styling; a shape kept as an aspect-ratio), and a name for something that has none |
| `runner.js` | Runs Python in the page; handles `input()` by replaying answers; stops endless loops |
| `app.js`, `app.css`, `index.html` | The editor: Unity and Split Mode, the project tree and its parts, the help, Project Link, terminal, Index |
| `samples/` | Example code to import, including a small multi-file project (`samples/taskboard`) |
| `run.py` | Small local server (adds the `<html>` wrapper that `index.html` leaves out) |
| `src-tauri/` | The desktop app: folders, running programs, the native window (Rust) |
| `tools/build_desktop.mjs` | Gathers the app's files into `dist/` for the desktop build |
| `tests/desktop-mock.html` | Runs the app with a pretend desktop layer, to test desktop features in a browser |

The reader can be used on its own: `python3 lang/python_reader.py some_file.py`

### Extending it

The language itself (file format, grammar, precedence, context, known wrong translations, and an index of
every sentence pattern) is described in [INTUICODE.md](INTUICODE.md). Its examples are tests.

- **A new sentence:** add a `rule(regex, fn)` in `lang/python.js` (first match wins), then a
  matching entry in `TEMPLATES` so it appears in the phrase picker and the Index. After changing
  `TEMPLATES` or `WORDS` in any writer, run `node tools/intuicode_index.mjs` to update the index in
  `INTUICODE.md` and `lang/intuicode_index.json` (`npm test` fails until you do).
- **A new word inside sentences:** add to `EXPR_RULES` (for example `length of x` → `len(x)`).
- **A new blueprint:** write it in the app (Project Templates → Write or paste one), or add it to
  `BUILT_IN` in `lang/blueprints.js`. The format is described at the top of that file.
- **A new Library part or kind of project:** add an entry to a pack in `lang/library/` (the format is at the
  top of `lang/library.js`, the writing guide in `lang/library/README.md`). `tests/library.test.mjs` checks
  it translates cleanly and parses; add a number check if it computes something.
- **Reading more:** library descriptions live in `LIBRARIES`, safety checks in `Facts`,
  and pattern recognisers in `gists()` in `lang/python_reader.py`.
- **Another language:** a language pack exposes the same shape as `lang/python.js`
  (`compileProject`, `TEMPLATES`, `WORDS`, `GUIDE`, `OPENS_BLOCK`) on `window.IntuiLang`.

## License

IntuaCode is paid software under the [IntuaCode Licence](LICENSE):

- **Try it free for 14 days.** Each person and each organisation gets one trial. After that, using it for any
  purpose (personal, educational or commercial) needs a licence.
- **The source code is public so you can read it**, check its security, and check that a release was built from
  it. Reading it doesn't give a right to build, run, change or share it.
- **Earlier versions keep their licences.** Versions 0.6.0 and earlier stay under Apache 2.0, and versions 0.6.1
  to 0.7.1 stay under the Business Source License 1.1.

Bundled third-party parts (Pyodide, tree-sitter and its grammars, the fonts and, in the desktop app, its Rust
crates) keep their own licences: they're listed in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md), made by
`node tools/third_party.mjs` (run it again when one of them changes). Every package carries both files: the
installers show the licence before installing, the app keeps both beside it, and **Menu → About and licence…**
shows them in the app.

Releases are built as **drafts**: private on GitHub until they're published by hand (Releases → Edit → Publish).
