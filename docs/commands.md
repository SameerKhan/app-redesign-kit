# What each command does

`/app-redesign` alone goes through all of them in this order, and stops when you have to decide something. With a word after it, it does only that part. You can add the name of a screen.

| Command | What it does | What you get |
|---|---|---|
| `list` | Reads the code and lists every screen, popup, menu and message, with the clicks that open it | `redesign/screens.md` |
| `before` | Opens your private copy and takes one picture of every state: full, empty, loading, broken | `redesign/before/` |
| `study` | Looks at your pictures of products you like, and says what they do better and what you could remove. Then it waits for your yes | `redesign/studies/` |
| `build` | Builds one new screen behind a switch, takes the same pictures again, and checks that the old design didn't move | `redesign/after/` |
| `judge` | Gives two new AI judges a folder of pictures without names. One real product and one of your old screens are hidden in it, to test the judge | `redesign/judging/` and `redesign/results.md` |
| `fonts` | Asks the browser which font it really used for each text, with size, weight and colour | `redesign/fonts/fonts.md` |
| `use` | Does everyday jobs from start to finish, with a full, a small and an empty account, and a slow connection | a list of faults |
| `review` | Lets another AI model read the new code. If that's one from another company, it asks you first | a list of checked faults |
| `report` | Takes what your team found, looks for the real cause, fixes it in the test copy, and looks for the same thing elsewhere | `redesign/reports.md` |
| `status` | Says where you are, what waits for you, and which three screens are the weakest | a short answer |
| `demo` | Shows all this with a small made-up toy shop | a folder you can delete |

## What you bring

- A copy of your app that runs on your computer, with made-up data. For a website that can be a local preview.
- Three to five pictures of products you like, of the same kind of screen (a list, a form, a calendar). They stay in your project. The kit has none inside, because they're screenshots of other companies' products and not mine to hand out.
- One more picture that nobody mentions to the judges. It tests them.
- Your own eyes.

## The three scripts

They also work without Claude, from a terminal. [How to use them](../plugins/app-redesign/skills/app-redesign/references/tools.md)

- `shots.mjs` takes the pictures. When a page is blank or it's the wrong screen, it says so and takes none.
- `fonts.mjs` measures the text.
- `pack.mjs` makes the folders for the judges, keeps the key away from them, and checks their answers.
