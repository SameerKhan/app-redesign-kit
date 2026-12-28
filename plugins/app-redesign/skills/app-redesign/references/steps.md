# How to do each part

Read only the section you need. "Prompt 1" and so on are in `prompts.md`.

## start

Ask these together, and offer an answer for each from what you can see in the project:

1. How does the app run on this computer, away from customers? Is there made-up data in it?
2. Which three screens do people use most? What is the one thing somebody wants to do there?
3. When is a screen good? Suggest: 8 out of 10 from judges who don't know which one is ours.
4. What is already decided: colours, font, words, things that must stay?
5. How do we keep the new design switched off? Suggest the smallest thing that works, like
   an existing feature flag, a cookie, or `?look=new`.

If there is no private copy, help to make one before anything else. If they only have a live
website, you can take pictures of it and study it, but the building needs a copy.

Done when `redesign/STATUS.md` and `redesign/decided.md` are filled in and the person said yes.

## list

Use prompt 1. Read routes, popups, panels, tabs, menus, confirm questions, and the empty,
loading and error states. Search the code for the words that make them (route, modal, dialog,
drawer, toast, empty, error), so the list doesn't depend on your memory.

Write `redesign/screens.md`. Mark what nothing opens, and leave it out of the work. Put the
screens people use most on top. Say which parts of the code you didn't read.

Done when every row has a file and the clicks that open it.

## before

Use prompt 2. Write `redesign/states.json` for the chosen screens (see `tools.md`), with the
full, empty, loading and error state of each one, and everything that opens on a click. Give
each state an `expect` text, because that's how the script knows it's the right screen.

Run `shots.mjs`. Then open every picture yourself. Mend the state and take it again when it's
blank, half loaded or wrong. Fill the made-up data first if it's too thin: long names, many
items, one thing that failed.

Done when you've looked at each picture, and the person knows what you couldn't reach.

These pictures can't be made later. The script never writes over them unless you say
`--replace`.

## study

1. Ask the person for three to five pictures of the same kind of screen in products they
   admire, in `redesign/references/<kind>/`. Offer names of products worth a look, but let
   them choose. Without pictures you can still make a plan, but no screen can pass.
   Keep one more aside in `redesign/controls/`. It's the hidden one for the judges, so it
   can't be a reference too. Logos covered, if possible.
2. Go through `redesign/decided.md` with them. Only their words, with where they said it, like:
   `1. "Keep our blue." About the main button, 3 March.`
3. Use prompt 3. Open every picture. Write `redesign/studies/<screen>.md`: three lines, what
   could go, and a short plan. Then list what must stay on the screen, so that tidying up
   doesn't take away what people need.

**STOP.** Show it and wait for a yes. A yes counts for this screen and this plan only.

## build

Use prompt 4. One screen at a time. Before the first one, see which buttons, fields and colours
the app already has, and use those. A fault in a shared part gets fixed once, in the shared
part. **Ask first** when you need a new shared part, or when a shared part changes on other
screens too.

Then:

1. Add the switch to `looks` in `states.json`, and take the "after" pictures with `--look`.
   They must show the same states and the same data as the "before" pictures.
2. Take pictures with the switch off again, into a third folder. In `shots.json`, the same
   `sha256` as in "before" means exactly the same picture. Nothing may have moved, on the
   other screens either.
3. Open every pair and ask "what is gone?" before "is it nicer?". Fix what is cut off, crowded
   or unclear.

**STOP.** Show before and after beside each other: write `redesign/compare.html` with plain
`<img>` pairs, or show the two pictures. Ask what bothers them.

## judge

1. Make one pack for each kind of screen with `pack.mjs make`. `--ours` is the new screen,
   `--real` the picture from `redesign/controls/`, `--old` an old screen of the app, and `--ref`
   the reference pictures. Use the same window size for all of them. The folders are among the
   computer's temporary files, so the person may be asked whether an agent can open them.
2. Start two new agents of the type `app-redesign:blind-judge`, one for the folder `judge-1` and
   one for `judge-2`. If that type isn't there, use new general agents. Say only this:
   `Read JUDGE.md in <folder> and do what it says. Open only files in that folder.`
   Don't mention scores, what changed, which one is ours, or that something is hidden.
3. Run `pack.mjs check`. It reads the answers and keeps a copy beside the key. A judge who
   doesn't put the real product above the old screen isn't used. If that happens, or the two
   are more than one point apart, start a third agent for `judge-3`.
4. Copy the result into `redesign/results.md`, with the date and which references you used.
   Then give the worst faults to `build`. Judges like to ask for new features (a search, an
   export). Those go on a list of wishes for the person, not into the redesign.

Don't ask again with the same pictures because you'd like a better number. Every round of
fixes gets new judges and a new pack.

Without agents, the person can put the files of one judge's folder in a new chat window and
save the answer as `judge-1.json` beside the key.

## fonts

Use prompt 6. Ask which font is theirs, or read it in the code and say what you took. Run
`fonts.mjs` with the same `states.json`, and with `--look` for the new design.

Read three parts of the report: text in another font, the same kind of text drawn differently,
and what wasn't measured. Fields and buttons often don't take over the font of the page. Some
differences are meant (a big number, a price), so ask before you make everything the same.

Fonts from another host are blocked at first. If the report says so, ask the person and add
that host to `allow`, or you measure the wrong font.

## use

Use prompt 7. Ask for three to five everyday jobs, or suggest them from `screens.md`. Do them
with real clicks in the browser you can drive (Playwright, Chrome, or a small script), from
start to finish. Three accounts: full, small with something broken, empty. A wide window and a
small one. Every answer of the server four seconds late.

Change each setting once and check that it does something. Go back, reload in the middle, and
press a button twice.

Write each fault down with the job, the account and a picture. Lost work comes first.

## review

Another model reads the code after every batch, not at the end. Best is one from another
company, because it makes other mistakes. Look what they have: the Codex CLI, another plugin,
or a chat they use.

**STOP before code leaves the computer.** Say which company gets which files, and wait for a
yes. If they'd rather not, start a new Claude agent that hasn't seen the work, and say plainly
that it's the same kind of model.

Ask it for three things: faults in the new code, places where today's app changes with the
switch off, and anything that touches sign-in, payments, permissions or deleting. Check every
point in the code before you fix it, because some won't be real. A person reviews the
sensitive places in any case.

## report

For the team test:

1. Put the new version in one test copy, with made-up data. Not the live app.
2. One place for reports: one problem per message, with a screenshot.
3. For each report use prompt 8. First find out what really bothers them. Fix the cause in the
   test copy, show the same screen before and after, and look for the same cause elsewhere.
4. Wishes, prices, sign-in and data wait for the person's yes.
5. Give the team a new version only after a few main pages opened without an error.

Keep the list in `redesign/reports.md`.

**STOP before anything is switched on for customers.** Go through this with the person:

- [ ] A person looked at the most used screens and tried them with real tasks.
- [ ] Anything about security, payments or permissions was reviewed by a person.
- [ ] You can switch the old design back on.
- [ ] Your own team did their normal work in it, and reported what was wrong.
- [ ] A few customers see it first, and you ask them what's harder now.

You don't switch it on yourself. They do.

## demo

A made-up toy shop with faults on purpose. No feature is behind it, and nothing leaves the
computer.

1. Copy the `demo` folder of this skill to `app-redesign-demo` in the current folder. If that folder
   is there already, ask. Work inside it, so its own `redesign/` folder is
   `app-redesign-demo/redesign/`. Copy its `states.json` there.
2. Start `node serve.mjs` in the background. If the port is busy, take another one and give the
   scripts `--base http://localhost:PORT`.
3. Take the "before" pictures with `--size desktop`. Take the two stand-in pictures with
   `--states stand-in/states.json --out redesign/stand-in`.
4. Run `fonts.mjs` with `--font Inter --size desktop`. Three faults with fonts are waiting there.
5. Judge the old orders screen: `--ours` orders-full, `--old` customers-full, `--ref` the
   stand-in called reference, `--real` the one called hidden.
6. One judge is enough for the tour, so `check` will say that it needs another. Show the picture,
   the font faults and what the judge wrote. Say that the stand-ins are made up, so the
   score only shows how it works.
7. Ask whether they want to go on and build the new orders screen. The switch is there already:
   `?look=new` sets `data-look="new"` on the page. That part follows `study` and `build`, and
   takes longer.

At the end stop the server. Leave the folder, and say that they can delete it.
