/* Insert Section for the languages IntuaCode has no sentences for: small pieces of the language itself, in the same
 * plain text as sentences.js. The ‹word› is what's selected to type over; the rest goes in as it is.
 * tests/sections.test.mjs reads every one with its language's grammar. */
(window.IntuiSectionPacks = window.IntuiSectionPacks || []).push(String.raw`
@@c
== Building blocks
--^ Function | takes something, gives something back
int ‹add›(int a, int b) {
    return a + b;
}
-- If, otherwise | choose what to do
if (‹score› > 10) {
    puts("Well done");
} else {
    puts("Keep going");
}
-- Count up | a loop with a number
for (int i = 0; i < ‹10›; i++) {
    printf("%d\n", i);
}
-- Depending on a value | several choices
switch (‹choice›) {
    case 1: puts("One"); break;
    default: puts("Something else");
}
--^ Structure | a few values kept together
typedef struct {
    double x;
    double y;
} ‹Point›;
== Command-line tools
--^ Main | where the program starts
int main(int argc, char **argv) {
    printf("%d arguments\n", argc - 1);
    return 0;
}
-- Ask a question | read a line from the keyboard
char ‹name›[100];
if (fgets(‹name›, sizeof ‹name›, stdin)) printf("Hello %s", ‹name›);
== Files and memory
-- Read a file | line by line
FILE *f = fopen("‹notes.txt›", "r");
if (f) {
    char line[256];
    while (fgets(line, sizeof line, f)) printf("%s", line);
    fclose(f);
}
-- Room for a list | asked for, then given back
int *‹items› = malloc(10 * sizeof(int));
if (‹items›) {
    ‹items›[0] = 1;
    free(‹items›);
}

@@rust
== Building blocks
--^ Function | takes something, gives something back
fn ‹add›(a: i32, b: i32) -> i32 {
    a + b
}
-- If, otherwise | choose what to do
if ‹score› > 10 {
    println!("Well done");
} else {
    println!("Keep going");
}
-- For each one | go through a list
for item in &‹items› {
    println!("{item}");
}
-- Depending on a value | several choices
match ‹choice› {
    1 => println!("One"),
    _ => println!("Something else"),
}
--^ Structure with tools | a kind of thing
struct ‹Counter› {
    count: u32,
}

impl ‹Counter› {
    fn add(&mut self) {
        self.count += 1;
    }
}
--^ Choice of kinds | one of a few
enum ‹Shape› {
    Circle { radius: f64 },
    Square { side: f64 },
}
== Command-line tools
--^ Main | where the program starts
fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    println!("{args:?}");
}
-- Ask a question | read a line from the keyboard
let mut ‹name› = String::new();
std::io::stdin().read_line(&mut ‹name›).expect("couldn't read");
println!("Hello {}", ‹name›.trim());
== Files and data
-- Read a file | or say what went wrong
match std::fs::read_to_string("‹notes.txt›") {
    Ok(text) => println!("{text}"),
    Err(e) => eprintln!("Couldn't read it: {e}"),
}
-- Lookup | find a value by its name
let mut ‹prices› = std::collections::HashMap::new();
‹prices›.insert("tea", 2);
--^ Test | checks a tool gives the right answer
#[test]
fn ‹adds_up›() {
    assert_eq!(2 + 2, 4);
}

@@go
== Building blocks
--^ Function | takes something, gives something back
func ‹add›(a, b int) int {
	return a + b
}
-- If, otherwise | choose what to do
if ‹score› > 10 {
	println("Well done")
} else {
	println("Keep going")
}
-- For each one | go through a list
for i, item := range ‹items› {
	println(i, item)
}
--^ Structure with tools | a kind of thing
type ‹Counter› struct {
	Count int
}

func (c *‹Counter›) Add() {
	c.Count++
}
-- Lookup | find a value by its name
‹prices› := map[string]int{"tea": 2}
println(‹prices›["tea"])
== Doing things at once
-- In the background | with a channel for its answer
‹done› := make(chan string)
go func() {
	‹done› <- "finished"
}()
println(<-‹done›)
== Web and files
-- Web page answer | needs "fmt" and "net/http"
http.HandleFunc("‹/hello›", func(w http.ResponseWriter, r *http.Request) {
	fmt.Fprintln(w, "Hello")
})
-- Read a file | needs "fmt", "log" and "os"
data, err := os.ReadFile("‹notes.txt›")
if err != nil {
	log.Fatal(err)
}
fmt.Println(string(data))
--^ Test | needs "testing", in a file ending _test.go
func Test‹Add›(t *testing.T) {
	if 2+2 != 4 {
		t.Error("wrong answer")
	}
}

@@zig
== Building blocks
--^ Function | takes something, gives something back
fn ‹add›(a: i32, b: i32) i32 {
    return a + b;
}
-- If, otherwise | choose what to do
if (‹score› > 10) {
    std.debug.print("Well done\n", .{});
} else {
    std.debug.print("Keep going\n", .{});
}
-- For each one | go through a list
for (‹items›) |item| {
    std.debug.print("{d}\n", .{item});
}
--^ Structure | a few values kept together
const ‹Point› = struct {
    x: f64,
    y: f64,
};
== Programs and tests
--^ Main | where the program starts
pub fn main() !void {
    std.debug.print("‹Hello›\n", .{});
}
--^ Test | checks a tool gives the right answer
test "‹adds up›" {
    try std.testing.expect(2 + 2 == 4);
}

@@csharp
== Building blocks
--^ Method | takes something, gives something back
static int ‹Add›(int a, int b)
{
    return a + b;
}
-- If, otherwise | choose what to do
if (‹score› > 10)
{
    Console.WriteLine("Well done");
}
else
{
    Console.WriteLine("Keep going");
}
-- For each one | go through a list
foreach (var item in ‹items›)
{
    Console.WriteLine(item);
}
--^ Class | a kind of thing
class ‹Player›
{
    public string Name { get; set; } = "";
    public int Score { get; set; }
}
-- If it goes wrong | carry on instead of stopping
try
{
    ‹Risky›();
}
catch (Exception e)
{
    Console.WriteLine(e.Message);
}
== Games (Unity)
--^ Script on a game object | runs at the start, and every frame
public class ‹Mover› : UnityEngine.MonoBehaviour
{
    public float speed = 5f;

    void Update()
    {
        transform.Translate(UnityEngine.Vector3.right * speed * UnityEngine.Time.deltaTime);
    }
}
== Data, files and web
-- Lookup | find a value by its name
var ‹prices› = new Dictionary<string, int> { ["tea"] = 2 };
-- Pick from a list | only the ones that match
var ‹big› = items.Where(x => x > 10).OrderBy(x => x).ToList();
-- Read a file | all of it
string ‹text› = System.IO.File.ReadAllText("notes.txt");
-- Fetch from the web | wait for the answer
using var ‹client› = new System.Net.Http.HttpClient();
string reply = await ‹client›.GetStringAsync("https://example.com");

@@java
== Building blocks
--^ Method | takes something, gives something back
static int ‹add›(int a, int b) {
    return a + b;
}
-- If, otherwise | choose what to do
if (‹score› > 10) {
    System.out.println("Well done");
} else {
    System.out.println("Keep going");
}
-- For each one | go through a list
for (var item : ‹items›) {
    System.out.println(item);
}
--^ Class | a kind of thing
class ‹Player› {
    private final String name;

    ‹Player›(String name) {
        this.name = name;
    }

    String name() {
        return name;
    }
}
-- If it goes wrong | carry on instead of stopping
try {
    ‹risky›();
} catch (Exception e) {
    System.out.println(e.getMessage());
}
== Command-line tools
--^ Main | where the program starts
public static void main(String[] args) {
    System.out.println("‹Hello›");
}
-- Ask a question | read a line from the keyboard
var ‹in› = new java.util.Scanner(System.in);
System.out.print("Name? ");
String name = ‹in›.nextLine();
== Data and files
-- List | several things in order
var ‹names› = new java.util.ArrayList<String>();
‹names›.add("Ada");
-- Lookup | find a value by its name
var ‹prices› = new java.util.HashMap<String, Integer>();
‹prices›.put("tea", 2);
-- Read a file | needs "throws java.io.IOException"
String ‹text› = java.nio.file.Files.readString(java.nio.file.Path.of("notes.txt"));

@@kotlin
== Building blocks
--^ Function | takes something, gives something back
fun ‹add›(a: Int, b: Int): Int {
    return a + b
}
-- If, otherwise | choose what to do
if (‹score› > 10) {
    println("Well done")
} else {
    println("Keep going")
}
-- For each one | go through a list
for (item in ‹items›) {
    println(item)
}
-- Depending on a value | several choices
when (‹choice›) {
    1 -> println("One")
    else -> println("Something else")
}
--^ Data class | a few values kept together
data class ‹Note›(val id: Int, val title: String)
-- If it goes wrong | carry on instead of stopping
try {
    ‹risky›()
} catch (e: Exception) {
    println(e.message)
}
== Phone apps (Android)
--^ Screen part | Jetpack Compose: words and a button
@Composable
fun ‹Greeting›(name: String) {
    Column {
        Text("Hello $name")
        Button(onClick = { println("Pressed") }) { Text("Press me") }
    }
}
-- Remembers a value | Compose: shows again when it changes
var ‹count› by remember { mutableStateOf(0) }
== Data and files
-- Lookup | find a value by its name
val ‹prices› = mutableMapOf("tea" to 2)
-- Pick from a list | only the ones that match
val ‹big› = items.filter { it > 10 }.sorted()
-- Read a file | all of it
val ‹text› = java.io.File("notes.txt").readText()

@@swift
== Building blocks
--^ Function | takes something, gives something back
func ‹add›(_ a: Int, _ b: Int) -> Int {
    return a + b
}
-- If, otherwise | choose what to do
if ‹score› > 10 {
    print("Well done")
} else {
    print("Keep going")
}
-- For each one | go through a list
for item in ‹items› {
    print(item)
}
--^ Structure | a few values kept together
struct ‹Note› {
    var id: Int
    var title: String
}
-- If there's a value | use it, or say there isn't
if let ‹name› = maybeName {
    print("Hello \(‹name›)")
} else {
    print("No name")
}
-- If it goes wrong | carry on instead of stopping
do {
    try ‹risky›()
} catch {
    print(error)
}
== Phone apps (iPhone)
--^ Screen | SwiftUI: words and a button that counts
struct ‹CounterView›: View {
    @State private var count = 0

    var body: some View {
        VStack {
            Text("Count: \(count)")
            Button("Add") { count += 1 }
        }
    }
}
== Data
-- Lookup | find a value by its name
var ‹prices› = ["tea": 2]
-- Pick from a list | only the ones that match
let ‹big› = items.filter { $0 > 10 }.sorted()

@@objc
== Building blocks
--^ Function | takes something, gives something back
int ‹add›(int a, int b) {
    return a + b;
}
-- If, otherwise | choose what to do
if (‹score› > 10) {
    NSLog(@"Well done");
} else {
    NSLog(@"Keep going");
}
-- For each one | go through a list
for (id item in ‹items›) {
    NSLog(@"%@", item);
}
--^ Class | what it has, then how it works
@interface ‹Player› : NSObject
@property (nonatomic, copy) NSString *name;
- (void)greet;
@end

@implementation ‹Player›
- (void)greet {
    NSLog(@"Hello %@", self.name);
}
@end
== Data
-- Lookup | find a value by its name
NSMutableDictionary *‹prices› = [NSMutableDictionary dictionary];
‹prices›[@"tea"] = @2;

@@dart
== Building blocks
--^ Function | takes something, gives something back
int ‹add›(int a, int b) {
  return a + b;
}
-- If, otherwise | choose what to do
if (‹score› > 10) {
  print('Well done');
} else {
  print('Keep going');
}
-- For each one | go through a list
for (final item in ‹items›) {
  print(item);
}
--^ Class | a kind of thing
class ‹Note› {
  final int id;
  final String title;

  ‹Note›(this.id, this.title);
}
== Phone apps (Flutter)
--^ Screen part | words in a card
class ‹Greeting› extends StatelessWidget {
  const ‹Greeting›({super.key});

  @override
  Widget build(BuildContext context) {
    return const Card(child: Text('Hello'));
  }
}
== Data and web
-- Lookup | find a value by its name
final ‹prices› = <String, int>{'tea': 2};
-- After a while | once, later
Future.delayed(const Duration(seconds: ‹2›), () => print('Time is up'));

@@scala
== Building blocks
--^ Function | takes something, gives something back
def ‹add›(a: Int, b: Int): Int = {
  a + b
}
-- If, otherwise | choose what to do
if (‹score› > 10) {
  println("Well done")
} else {
  println("Keep going")
}
-- For each one | go through a list
for (item <- ‹items›) {
  println(item)
}
-- Depending on a value | several choices
‹choice› match {
  case 1 => println("One")
  case _ => println("Something else")
}
--^ Case class | a few values kept together
case class ‹Note›(id: Int, title: String)
== Data
-- Lookup | find a value by its name
val ‹prices› = Map("tea" -> 2)
-- Pick from a list | only the ones that match
val ‹big› = items.filter(_ > 10).sorted

@@php
== Building blocks
--^ Function | takes something, gives something back
function ‹add›(int $a, int $b): int {
    return $a + $b;
}
-- If, otherwise | choose what to do
if ($‹score› > 10) {
    echo "Well done";
} else {
    echo "Keep going";
}
-- For each one | go through a list
foreach ($‹items› as $item) {
    echo $item, "\n";
}
-- Lookup | find a value by its name
$‹prices› = ['tea' => 2];
--^ Class | a kind of thing
class ‹Player› {
    public function __construct(public string $name) {}

    public function greet(): string {
        return "Hello {$this->name}";
    }
}
== Websites
-- Read a sent form | safe to show on the page
$‹name› = htmlspecialchars($_POST['name'] ?? '');
echo "Hello $‹name›";
-- Answer with data | JSON, for a script to read
header('Content-Type: application/json');
echo json_encode(['‹ok›' => true]);
-- Ask the database | with the values kept apart from the SQL
$‹find› = $pdo->prepare('SELECT * FROM notes WHERE id = ?');
$‹find›->execute([$id]);
$note = $‹find›->fetch();

@@ruby
== Building blocks
-- Method | takes something, gives something back
def ‹add›(a, b)
  a + b
end
-- If, otherwise | choose what to do
if ‹score› > 10
  puts "Well done"
else
  puts "Keep going"
end
-- For each one | go through a list
‹items›.each do |item|
  puts item
end
-- Class | a kind of thing
class ‹Player›
  attr_reader :name

  def initialize(name)
    @name = name
  end
end
-- If it goes wrong | carry on instead of stopping
begin
  ‹risky›
rescue => e
  puts e.message
end
== Files and data
-- Lookup | find a value by its name
‹prices› = { "tea" => 2 }
-- Ask a question | read a line from the keyboard
print "‹Name›? "
name = gets.chomp
-- Read a file | line by line
File.foreach("‹notes.txt›") { |line| puts line }

@@lua
== Building blocks
-- Function | takes something, gives something back
local function ‹add›(a, b)
  return a + b
end
-- If, otherwise | choose what to do
if ‹score› > 10 then
  print("Well done")
else
  print("Keep going")
end
-- Count up | a loop with a number
for i = 1, ‹10› do
  print(i)
end
-- For each one | go through a list
for i, item in ipairs(‹items›) do
  print(i, item)
end
-- Lookup | find a value by its name
local ‹prices› = { tea = 2 }
== Games (LÖVE)
-- Every frame | move something along
function love.update(dt)
  x = x + ‹100› * dt
end
-- Draw | what's on the screen
function love.draw()
  love.graphics.circle("fill", x, 200, ‹20›)
end
-- When a key is pressed | Escape closes the game
function love.keypressed(key)
  if key == "‹escape›" then love.event.quit() end
end

@@bash
== Building blocks
-- Function | steps you can run by name
‹greet›() {
  echo "Hello $1"
}
-- If a file is there | choose what to do
if [ -f "‹notes.txt›" ]; then
  echo "Found it"
else
  echo "Not there"
fi
-- For each file | in this folder
for f in *.‹txt›; do
  echo "$f"
done
-- Depending on a value | several choices
case "$‹choice›" in
  start) echo "Starting" ;;
  *) echo "Something else" ;;
esac
== Scripts
-- Stop on mistakes | near the top of a script
set -euo pipefail
-- Ask a question | and keep the answer
read -r -p "‹Name›? " name
echo "Hello $name"
-- Needs an input | or says how to use it
if [ $# -lt 1 ]; then
  echo "Usage: $0 ‹file›" >&2
  exit 1
fi
-- Read a file | line by line
while IFS= read -r line; do
  echo "$line"
done < "‹notes.txt›"

@@elixir
== Building blocks
--^ Module | where tools live
defmodule ‹Greeter› do
  def hello(name) do
    "Hello #{name}"
  end
end
-- If, otherwise | choose what to do
if ‹score› > 10 do
  IO.puts("Well done")
else
  IO.puts("Keep going")
end
-- For each one | go through a list
Enum.each(‹items›, fn item ->
  IO.puts(item)
end)
-- Depending on a value | several choices
case ‹result› do
  {:ok, value} -> IO.inspect(value)
  {:error, reason} -> IO.puts("Failed: #{reason}")
end
== Data
-- Lookup | find a value by its name
‹prices› = %{"tea" => 2}
-- One step after another | with the pipe
‹items›
|> Enum.filter(&(&1 > 10))
|> Enum.sort()

@@elisp
== Building blocks
--^ Command | run with M-x
(defun ‹my-hello› ()
  "Say hello."
  (interactive)
  (message "Hello"))
-- If, otherwise | choose what to do
(if (> ‹score› 10)
    (message "Well done")
  (message "Keep going"))
-- For each one | go through a list
(dolist (item ‹items›)
  (message "%s" item))
-- Names for a while | values used just here
(let ((‹name› "Ada"))
  (message "Hello %s" ‹name›))
== Emacs settings
-- Setting | change how Emacs works
(setq ‹fill-column› 80)
-- Key | run a command from the keyboard
(global-set-key (kbd "‹C-c h›") #'my-hello)
-- When a mode starts | turn something on
(add-hook '‹text-mode-hook› #'visual-line-mode)

@@ocaml
== Building blocks
-- Function | takes something, gives something back
let ‹add› a b = a + b
-- If, otherwise | choose what to do
let () =
  if ‹score› > 10 then print_endline "Well done"
  else print_endline "Keep going"
-- For each one | go through a list
let () = List.iter print_endline ‹items›
-- Choice of kinds | one of a few
type ‹shape› =
  | Circle of float
  | Square of float
-- Depending on a value | several choices
let ‹describe› n =
  match n with
  | 0 -> "none"
  | 1 -> "one"
  | _ -> "many"
-- Record | a few values kept together
type ‹note› = { id : int; title : string }

@@elm
== Building blocks
-- Function | takes something, gives something back
‹add› : Int -> Int -> Int
‹add› a b =
    a + b
-- If, otherwise | choose what to say
‹describe› : Int -> String
‹describe› score =
    if score > 10 then
        "Well done"
    else
        "Keep going"
-- Record | a few values kept together
type alias ‹Note› =
    { id : Int
    , title : String
    }
-- Choice of kinds | one of a few
type ‹Msg›
    = Add
    | Remove
== Web pages
-- What's on the page | a count and a button
‹view› : Int -> Html Msg
‹view› count =
    div []
        [ text (String.fromInt count)
        , button [ onClick Add ] [ text "Add" ]
        ]

@@rescript
== Building blocks
-- Function | takes something, gives something back
let ‹add› = (a, b) => a + b
-- If, otherwise | choose what to do
if ‹score› > 10 {
  Js.log("Well done")
} else {
  Js.log("Keep going")
}
-- Depending on a value | several choices
switch ‹choice› {
| 1 => Js.log("One")
| _ => Js.log("Something else")
}
-- Record | a few values kept together
type ‹note› = {
  id: int,
  title: string,
}
== Web pages
-- React component | a piece of the page
@react.component
let ‹make› = (~name) => {
  <p> {React.string("Hello " ++ name)} </p>
}

@@solidity
== Contracts
--^ Contract | keeps a number, and lets anyone change it
contract ‹Counter› {
    uint256 public count;

    function add() external {
        count += 1;
    }
}
--^ Function | takes something, gives something back
function ‹add›(uint256 a, uint256 b) public pure returns (uint256) {
    return a + b;
}
--^ Balances | an amount for each address
mapping(address => uint256) public ‹balances›;
--^ Event | tells the outside something happened
event ‹Paid›(address indexed from, uint256 amount);
== Checks
--^ Only the owner | goes before a function's steps
modifier ‹onlyOwner›() {
    require(msg.sender == owner, "Not the owner");
    _;
}
-- Check first | or stop and undo everything
require(‹amount› > 0, "Nothing to send");

@@ql
== Queries
-- Query | find, where, show
from Function f
where f.getName() = "‹main›"
select f, "Found it"
-- Predicate | a question with a yes or no
predicate ‹isSmall›(int n) {
  n in [0 .. 9]
}
-- Class | the things that match
class ‹SmallInt› extends int {
  SmallInt() { this = [0 .. 9] }
}

@@tlaplus
== A whole specification
-- Module | start, step, and what must stay true
---- MODULE ‹Counter› ----
EXTENDS Naturals
VARIABLE count
Init == count = 0
Next == count' = count + 1
Spec == Init /\ [][Next]_count
AlwaysPositive == count >= 0
====

== Pieces of one
-- Constant | a value fixed when it's checked
CONSTANT ‹Limit›
ASSUME ‹Limit› > 0
-- Definition | a name for something true or false
‹SmallEnough›(n) == n < 10

@@systemrdl
== Registers
--^ Register | with one field in it
reg ‹control_reg› {
    field {
        sw = rw;
        hw = r;
    } enable[0:0] = 0;
};
--^ Address map | the registers, and where they are
addrmap ‹chip› {
    reg {
        field {
            sw = rw;
            hw = r;
        } data[7:0] = 0;
    } status @ 0x0;
};

@@sql
== Tables
--^ Make a table | its columns, and what each holds
CREATE TABLE ‹notes› (
    id INTEGER PRIMARY KEY,
    title TEXT NOT NULL,
    made_at TEXT DEFAULT CURRENT_TIMESTAMP
);
--^ Make looking things up faster | an index
CREATE INDEX ‹notes_by_title› ON notes (title);
== Rows
--^ Find rows | the newest ten
SELECT id, title
FROM ‹notes›
WHERE title LIKE '%tea%'
ORDER BY id DESC
LIMIT 10;
--^ Add a row | a new one
INSERT INTO ‹notes› (title) VALUES ('Buy tea');
--^ Change a row | only the one with this id
UPDATE ‹notes› SET title = 'Buy milk' WHERE id = 1;
--^ Delete a row | only the one with this id
DELETE FROM ‹notes› WHERE id = 1;
== Totals and joins
--^ Count by group | how many of each
SELECT title, COUNT(*) AS how_many
FROM ‹notes›
GROUP BY title
ORDER BY how_many DESC;
--^ Two tables together | matched by an id
SELECT notes.title, people.name
FROM notes
JOIN ‹people› ON people.id = notes.person_id;

@@vue
== Page parts
-- Component | what it shows, and what it remembers
<script setup>
import { ref } from 'vue'

const ‹count› = ref(0)
</script>

<template>
  <button @click="‹count›++">Pressed {{ ‹count› }} times</button>
</template>
-- For each one | one line for each in a list
<li v-for="item in ‹items›" :key="item.id">{{ item.title }}</li>
-- Only if | shown when it's true
<p v-if="‹ready›">Ready</p>
<p v-else>Loading…</p>
-- Text box | tied to a value
<input v-model="‹name›" placeholder="Your name">
-- Button | runs a tool when pressed
<button @click="‹save›">Save</button>

@@erb
== Page parts
-- Show a value | in the page
<p>Hello <%= ‹name› %></p>
-- For each one | one line for each in a list
<ul>
  <% ‹items›.each do |item| %>
    <li><%= item %></li>
  <% end %>
</ul>
-- Only if | shown when it's true
<% if ‹ready› %>
  <p>Ready</p>
<% else %>
  <p>Not yet</p>
<% end %>

@@json
== Data
-- Thing | names and values
{
  "name": "‹tea›",
  "price": 2,
  "in_stock": true
}
-- List of things | several, in order
[
  { "name": "‹tea›", "price": 2 },
  { "name": "coffee", "price": 3 }
]

@@yaml
== Data
-- Settings | names and values
‹settings›:
  name: tea
  price: 2
  in_stock: true
-- List | several things in order
‹items›:
  - tea
  - coffee
-- Words over several lines | kept as they are
‹note›: |
  The first line.
  The second line.

@@toml
== Data
--^ Settings group | names and values
[‹settings›]
name = "tea"
price = 2
in_stock = true
--^ List of groups | one after another
[[‹items›]]
name = "tea"

[[‹items›]]
name = "coffee"

@@markdown
== Words
-- Heading | the title of a part
## ‹About›
-- Bulleted list | points, one under another
- ‹First›
- Second
- Third
-- Numbered list | steps in order
1. ‹First›
2. Then
-- To-do list | with boxes to tick
- [ ] ‹Buy tea›
- [x] Boil water
-- Quotation | set apart
> ‹What they said›
== Links, pictures and code
-- Link | goes to another page
[‹Read more›](https://example.com)
-- Picture | with words for people who can't see it
![‹What it shows›](photo.jpg)
-- Table | rows and columns
| ‹Item› | Price |
| --- | --- |
| Tea | 2 |
-- Code | shown as it's written
~~~
‹code here›
~~~

@@csv
== Rows
-- Column names | the first row
‹name›,price,in_stock
-- Row | one more, with words that have a comma in them
‹tea›,2,"yes, plenty"

@@text
== Words
-- Title | with a line under it
‹Title›
=======
-- To-do list | one thing on each line
[ ] ‹First›
[ ] Second
-- Date and notes | a heading for today
‹Today›
- 
`);
