/* Insert Section: small things to put in at the cursor, for the languages written in sentences. Plain text, read
 * by lang/sections.js:
 *   @@css                     the language (or languages: @@ts tsx) the groups under it are for
 *   == Looks                  a group
 *   -- Shadow | soft shade    one thing, and what it's for in a few words; its lines follow
 *   --^ …                     goes between things, never inside one (a CSS animation, a tool)
 *   --! …                     Arduino: goes in "when the board starts" (the rest goes in "over and over")
 *   --~ …                     CSS styles: inside a rule, only its style lines go in
 * ‹blanks› are what's selected to type over, the first one first. tests/sections.test.mjs writes the code of every one. */
(window.IntuiSectionPacks = window.IntuiSectionPacks || []).push(String.raw`
@@html
== Boxes to fill in
-- Text box | one line of typing
add a text box called ‹name› with hint "Type here"
-- Big text box | several lines of typing
add a big text box called ‹message› with hint "Write your message"
-- Drop-down menu | pick one from a list that opens
add a drop-down called ‹size› with "Small", "Medium", "Large"
-- Checkbox | on or off
add a checkbox called ‹agree› saying "I agree"
-- Number box | a number, with a lowest and highest
add a number box called ‹amount› from 0 to 100
-- Slider | drag to choose a number
add a slider called ‹volume› from 0 to 100
-- Email box | checks it looks like an email address
add an email box called ‹email› with hint "you@example.com"
-- Password box | hides what's typed
add a password box called ‹password›
-- Date box | pick a day
add a date box called ‹day›
-- Colour picker | pick a colour
add a colour box called ‹colour›
-- File picker | choose a file from the computer
add a file picker called ‹photo› for pictures
-- Contact form | name, email, message and Send
add a form called ‹contact›
    add a text box called your-name with hint "Your name"
    add an email box called your-email with hint "you@example.com"
    add a big text box called your-message with hint "Your message"
    add a button called send saying "Send"
== Buttons and links
-- Button | something to press
add a button called ‹go› saying "Go"
-- Link | goes to another page
add a link to "‹https://example.com›" saying "Read more"
-- Menu bar | links along the top
add a navigation bar called ‹menu›
    add a link to "#home" saying "Home"
    add a link to "#about" saying "About"
    add a link to "#contact" saying "Contact"
== Words
-- Big heading | the page's main title
add a big heading "‹Welcome›"
-- Heading | the title of a part
add a heading "‹About›"
-- Paragraph | a few sentences
add a paragraph "‹Some words about this.›"
-- Bulleted list | points, one under another
add a list called ‹points›
    add an item "First"
    add an item "Second"
    add an item "Third"
-- Numbered list | steps in order
add a numbered list called ‹steps›
    add an item "First"
    add an item "Then"
-- Quotation | someone's words, set apart
add a quotation "‹What they said›"
== Pictures, sound and film
-- Picture | an image, and words for people who can't see it
add a picture of "‹photo.jpg›" described as "What it shows"
-- Picture with a caption | words underneath
add a figure
    add a picture of "‹photo.jpg›" described as "What it shows"
    add a caption "What it shows"
-- Video | with play controls
add a video of "‹film.mp4›", with controls
-- Sound | with play controls
add a sound player, from "‹song.mp3›", with controls
-- Drawing area | for games and drawing
add a drawing area called ‹game› 480 by 270
-- Page inside the page | a map, a video site
add an embedded page, from "‹https://example.com›", sized 600 by 400, with tooltip "What it shows"
== Layout
-- Section | a part of the page, with a heading
add a section called ‹about›
    add a heading "About"
    add a paragraph "Some words about it."
-- Card | a picture, a title and a few words
add a box in group ‹card›
    add a heading "Title"
    add a paragraph "A few words."
    add a button saying "Open"
-- Opens and closes | a title that shows more when pressed
add a collapsible section
    add a summary "‹Read more›"
    add a paragraph "The rest of it."
-- Table | rows and columns
add a table called ‹prices›
    add a row
        add a heading cell "Item"
        add a heading cell "Price"
    add a row
        add a cell "Tea"
        add a cell "£2"
-- Pop-up window | sits over the page until it's closed
add a dialog called ‹popup›
    add a heading "Are you sure?"
    add a button called ok saying "OK"
-- Progress bar | how far along something is
add a progress bar called ‹progress›, with value 40, with max 100
-- Top of the page | the title and a line under it
add a header
    add a big heading "‹Site name›"
    add a paragraph "What it's about, in one line."
-- Bottom of the page | the small print
add a footer
    add a paragraph "‹© 2026 Your name›"

@@css
== Looks
--~ Shadow | soft shade under a box
style group ‹card›:
    shadow 0 across 4 down blurred 12 in black 80% see-through
--~ Inner shadow | looks pressed in
style group ‹card›:
    inner shadow 0 across 2 down blurred 6 in black 70% see-through
--~ Text shadow | lifts the words off the page
style group ‹title›:
    text shadow 0 across 2 down blurred 4 in black 60% see-through
--~ Glow | light round the edge
style group ‹card›:
    shadow 0 across 0 down blurred 18 in skyblue
--~ Rounded corners | softer corners
style group ‹card›:
    rounded corners 12
--~ Circle | for a square picture or box
style group ‹photo›:
    width 96
    height 96
    rounded corners 50%
--~ Border | a line round the edge
style group ‹card›:
    border 1 solid #dddddd
--~ Colour fade | one colour into another
style group ‹banner›:
    background gradient from #4f7cff to #8b5cf6
--~ Background picture | fills the box
style group ‹banner›:
    background picture url("banner.jpg")
    background picture covers it
    background picture in the middle
--~ See-through | lets what's behind show
style group ‹card›:
    20% see-through
--~ Frosted glass | blurs what's behind
style group ‹card›:
    background white 80% see-through
    behind it blurred 8
== Words
--~ Text size and weight | how big and how bold
style group ‹title›:
    text size 32
    text weight 700
--~ Text colour | the colour of the words
style group ‹title›:
    text colour #333333
--~ Font | the shapes of the letters
style the page:
    fonts system-ui or sans-serif
    line height 1.5
--~ Centred text | in the middle of its box
style group ‹title›:
    centred text
--~ Small capitals label | spaced-out little headings
style group ‹label›:
    text size 12
    letter spacing 1
    capitals
== Layout
--~ Side by side | a row, with room between
style group ‹row›:
    flexible layout
    gap 16
    lined up in the middle
--~ In a column | one under another
style group ‹stack›:
    flexible layout
    things go down
    gap 12
--~ Grid of cards | as many across as fit
style group ‹cards›:
    grid layout
    as many columns as fit at 240px or more
    gap 16
--~ In the middle of the box | both ways
style group ‹box›:
    flexible layout
    things packed in the middle
    lined up in the middle
--~ Centred page | a readable width, in the middle
style group ‹page›:
    at most 720 wide
    centred with no space above or below
--~ Room inside and around | padding and margin
style group ‹card›:
    space inside 16
    space around 24
--~ Stays at the top | as the page scrolls
style group ‹menu›:
    stays in place
    from the top 0
    layer 10
== Movement
--~ Smooth changes | eases into a new look
style group ‹card›:
    animates everything over 0.2s
--^ Lifts when hovered | moves up under the mouse
when group ‹card› is hovered:
    moved up 4
    shadow 0 across 8 down blurred 20 in black 75% see-through
--^ Button when hovered | a little see-through
when buttons are hovered: 10% see-through
--^ Fades in | an animation, and where it's used
define animation fade-in:
    at the start: 100% see-through
    at the end: 0% see-through

style group ‹card›: plays fade-in over 0.4s
--^ Spins | for a loading ring
define animation spin:
    at the end: turned 360deg

style group ‹loader›: plays spin over 1s steadily forever
== Screens and settings
--^ On phones | changes for narrow screens
on screens narrower than 600px:
    style group ‹row›: things go down
--^ In dark mode | when the computer is set to dark
in dark mode:
    style the page: background #111111, text colour #eeeeee
--^ Shared colour | name it once, use it everywhere
shared colour ‹main› is #4f7cff
--^ When printed | leave things off the paper
when printed:
    style group ‹menu›: hidden

@@js
== When something happens
-- When it's clicked | runs when it's pressed
when ‹button› is clicked:
    show "Clicked"
-- When a form is sent | without leaving the page
when ‹form› is sent:
    show "Sent"
-- When typing | as each letter goes in
when ‹box› is typed in:
    show "Changed"
-- When a key is pressed | anywhere on the page
when the key "‹space›" is pressed:
    show "Pressed"
-- When the page has loaded | runs once, at the start
when the page has loaded:
    show "‹Ready›"
-- Every so often | again and again
every ‹1› second:
    show "Tick"
-- After a while | once, later
after ‹2› seconds:
    show "Time's up"
== Changing the page
-- Change some words | on the page
set the text of ‹message› to "Hello"
-- Show or hide | when a button is pressed
when ‹button› is clicked:
    toggle group open on menu
-- Hide it | takes it off the screen
hide ‹box›
-- Add to a list | a new line at the end
add "New item" to the list ‹items›
-- Read a box | keep what was typed
get the text of ‹box› and store in typed
== Decisions and repeats
-- If this, otherwise that | choose what to do
if ‹score is more than 10›:
    show "Well done"
otherwise:
    show "Keep going"
-- For each one | go through a list
for each item in ‹list›:
    show item
-- A tool | steps you can run by name
define ‹greet› using name:
    show "Hello {name}"
-- If it goes wrong | carry on instead of stopping
try:
    run ‹risky›
if it fails:
    show "That didn't work"
== Saving and fetching
-- Remember it | kept in this browser
save ‹score› in the browser as "score"
-- Fetch from the web | ask a server for data
fetch from "‹/api/items›" and store in items
-- Send to the web | give a server some data
send ‹order› to "/api/orders"
== Sound and drawing
-- Play a note | a short beep
play a note of ‹440› for 0.2 seconds
-- Draw a rectangle | on a drawing area
draw a rectangle at 10, 10 sized 40 by 20 in "tomato" on ‹game›
-- Every frame | for games and movement
every frame:
    clear ‹game›

@@ts
== Types
-- Shape | what a thing has in it
define shape ‹Note›:
    id is a number
    title is text
-- Choice of words | one of a few
define type ‹Filter› as "all" or "done"
== Tools
-- Tool | takes something, gives something back
define ‹add› using a (a number), b (a number) giving back a number:
    give back a plus b
-- Shared tool | other files can bring it in
define shared ‹double› using n (a number) giving back a number:
    give back n times 2
== Decisions and repeats
-- If this, otherwise that | choose what to do
if ‹total is more than 10›:
    show "Big"
otherwise:
    show "Small"
-- For each one | go through a list
for each item in ‹list›:
    show item
-- If it goes wrong | carry on instead of stopping
try:
    run ‹risky›
if it fails:
    show "That didn't work"

@@tsx
== Parts of the screen
-- Component | a piece of the page, by name
define component ‹Card›:
    show:
        a block
            a heading saying "Title"
            a paragraph saying "A few words."
-- Component with inputs | given its title
define shape CardProps:
    title is text

define component ‹Card› using title from CardProps:
    show:
        a heading saying {title}
== What it remembers
-- Remembers a value | inside a component
keep ‹count›, starting at 0
-- When it first appears | runs once, inside a component
when ‹Card› first appears:
    show "Ready"
-- When something changes | inside a component
whenever ‹query› changes:
    show "Changed"
== Types and tools
-- Shape | what a thing has in it
define shape ‹Note›:
    id is a number
    title is text
-- Choice of words | one of a few
define type ‹Filter› as "all" or "done"
-- Tool | takes something, gives something back
define ‹add› using a (a number), b (a number) giving back a number:
    give back a plus b

@@python
== Building blocks
-- Ask a question | and keep the answer
ask "‹What's your name?›" and store in name
show "Hello {name}"
-- If this, otherwise that | choose what to do
if ‹score is more than 10›:
    show "Well done"
otherwise:
    show "Keep going"
-- For each one | go through a list
for each item in ‹list›:
    show item
-- Repeat | a number of times
repeat ‹10› times:
    show "Again"
-- Tool | steps you can run by name
define ‹greet› using name:
    show "Hello {name}"
-- List | several things in order
create list ‹names› with "Ada", "Grace"
-- Lookup | find a value by its name
create dictionary ‹prices›
set item "tea" of ‹prices› to 2
-- Kind of thing | a class, with what it keeps
define class ‹Player›:
    when a new Player is made with name:
        set self.name to name
        set self.score to 0
-- If it goes wrong | carry on instead of stopping
try:
    ask for a number "‹How many?›" and store in amount
if it fails:
    show "That wasn't a number"
== Menus and quizzes
-- Menu of choices | ask again until they quit
repeat forever:
    ask "Add, list or quit? " and store in choice
    if choice is "quit":
        stop the loop
    show "You chose {choice}"
-- Number question | asks for a whole number
ask for a number "‹How many?›" and store in amount
-- Guessing game | higher or lower
set secret to random number between 1 and ‹100›
set guess to 0
while guess is not secret:
    ask for a number "Guess: " and store in guess
    if guess is less than secret:
        show "Higher"
    otherwise if guess is more than secret:
        show "Lower"
show "Got it"
== Files
-- Read a file | line by line
open the file "‹notes.txt›" as f:
    for each line in f:
        show line
-- Write a file | replaces what was in it
open the file "‹notes.txt›" for writing as f:
    write "Hello" into f
== Time and chance
-- Wait | a pause
wait ‹1› seconds
-- Dice roll | a random number
set roll to random number between 1 and ‹6›
show roll

@@cpp
== Building blocks
-- Ask a question | and keep the number
ask for a number "‹How many?›" and store in amount
show amount
-- If this, otherwise that | choose what to do
if ‹score› is more than 10:
    show "Well done"
otherwise:
    show "Keep going"
-- Repeat | a number of times
repeat ‹10› times:
    show "Again"
-- Count up | with the number in a name
count i from 1 to ‹10›:
    show i
-- List | several things in order
make a list of whole numbers called ‹scores› with 3, 1, 2
-- For each one | go through a list
for each score in ‹scores›:
    show score
--^ Tool | takes something, gives something back
define ‹area› using decimal w, decimal h giving back a decimal:
    give back w times h
--^ Structure | a few values kept together
define structure ‹Point›:
    field x: decimal
    field y: decimal
--^ Class | a kind of thing, with its own tools
define class ‹Counter›:
    field count: whole number
    define add:
        increase count by 1
-- Depending on a value | several choices
depending on ‹choice›:
    when it is 1:
        show "One"
    when it is 2:
        show "Two"
-- Wait | a pause
wait ‹500› milliseconds
-- Keep it in range | between two numbers
keep ‹level› between 0 and 255

@@arduino
== Lights and outputs
-- Blink | on, wait, off, wait
turn pin ‹13› on
wait 500 milliseconds
turn pin 13 off
wait 500 milliseconds
-- Set the brightness | on a pin marked ~
set the brightness of pin ‹9› to 128
-- Beep | a tone on a small speaker
play a tone of ‹440› on pin 8 for 200 milliseconds
== Buttons and sensors
-- Button | do something while it's pressed
if pin ‹2› is low:
    turn pin 13 on
otherwise:
    turn pin 13 off
-- Read a sensor | a number from 0 to 1023
read pin ‹A0› and call it level
show level
-- Knob to brightness | turn a reading into 0 to 255
read pin ‹A0› and call it reading
scale reading from 0–1023 to 0–255 and store it in level
set the brightness of pin 9 to level
== Messages to the computer
--! Start the messages | once, when the board starts
start the serial monitor at ‹9600›
-- Show a value | with a word before it
show "‹Level: ›" on the same line
show level
== Whole programs
--^ Start and repeat | the two parts every sketch has
when the board starts:
    make pin ‹13› an output

over and over:
    turn pin 13 on
--^ Tool | steps you can run by name
define ‹flash› using whole number count:
    repeat count times:
        turn pin 13 on
        wait 100 milliseconds
        turn pin 13 off
        wait 100 milliseconds
== Decisions and repeats
-- If this, otherwise that | choose what to do
if ‹level› is more than 500:
    turn pin 13 on
otherwise:
    turn pin 13 off
-- Repeat | a number of times
repeat ‹3› times:
    turn pin 13 on
    wait 100 milliseconds
    turn pin 13 off
    wait 100 milliseconds
`);
