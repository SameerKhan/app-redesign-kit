# The scripts

Three scripts, for the things where a script is more reliable than a prompt. They start no
app, change nothing in it, and write only where `--out` and `--keep` say (a pack goes to the
computer's folder for temporary files, unless you give `--out`).

## states.json

One list for the pictures and the fonts, so that before and after show the same thing.

```json
{
  "base": "http://localhost:3000",
  "sizes": { "desktop": [1440, 900], "phone": [390, 844] },
  "looks": { "new": { "query": "look=new" } },
  "states": [
    { "name": "orders-full", "path": "/orders", "expect": "Marguerite" },
    { "name": "orders-menu", "path": "/orders", "steps": [{ "click": "text=More" }], "expect": "Export" },
    { "name": "orders-loading", "path": "/orders", "slow": 4000 }
  ]
}
```

| Field | What it does |
|---|---|
| `base` | the address of the private copy |
| `sizes` | names and window sizes |
| `looks` | the switch for the new design: `query`, `cookies` or `localStorage`, used with `--look new` |
| `allow` | other hosts the page may load from, like `["fonts.gstatic.com"]`. All others are blocked |
| `signedIn` | a file with the sign-in of a test account (see below). A state can have its own |
| `locale` | the language of the browser, like `en-GB` |
| `testCopy` | `true` when a person confirmed that an address that isn't this computer is a test copy. Without it, the script opens pages there but clicks nothing |

In a state:

| Field | What it does |
|---|---|
| `name` | becomes the name of the picture. Letters, numbers and dashes |
| `path` | starts with `/` |
| `expect` | a text that must be visible, else the picture isn't taken |
| `steps` | `click`, `hover`, `scroll` and `waitFor` take a selector. `fill` and `select` take `[selector, value]`. `press` takes a key, `wait` takes milliseconds. The first visible match counts |
| `slow` | every answer of the server comes this many milliseconds late, for the loading state |
| `looks` | other `steps` or another `expect` for one look: `{ "new": { "steps": [] } }`, for when a button moved |

**Signing in.** Open the private copy with a test account and save the sign-in:

```bash
npx --prefix redesign/tools playwright codegen --save-storage=redesign/signed-in.json http://localhost:3000
```

Keep that file out of git.

## shots.mjs

```bash
node shots.mjs --states redesign/states.json --out redesign/before
node shots.mjs --states redesign/states.json --out redesign/after --look new
```

Options: `--only NAME`, `--size NAME`, `--look NAME`, `--base URL`, `--slow MS`, `--full-page`,
`--scale 2`, `--replace`, `--chrome`.

It says FAILED, and takes no picture, when nothing answers, the page is blank, a click doesn't
work or the `expect` text is missing. It warns when two pictures are exactly the same, when the
page was still loading, and when another host was blocked. `shots.json` beside the pictures
says when each one was taken.

Ends with 0 when all pictures were taken, otherwise 1.

## fonts.mjs

```bash
node fonts.mjs --states redesign/states.json --font Inter --out redesign/fonts
```

Options: `--only`, `--size`, `--look`, `--base`, `--chrome`. `--font` can be repeated.

It asks Chromium which font drew each text, which isn't always the one in the code. It can't
measure text in pictures or canvas, or text that CSS adds before and after an element.
"Weight" is what the page asks for. The kinds (label, button and so on) come from the HTML, so
a button that is really a `div` counts as normal text.

Ends with 1 when a screen couldn't be measured.

## pack.mjs

```bash
node pack.mjs make --kind "a list of orders" --ours new.png --real shop.png --old old.png \
  --ref 1.png --ref 2.png --decided redesign/decided.md --keep redesign/judging
node pack.mjs check --key redesign/judging/ID/key.json
```

`make` prepares a folder for each of three judges (the third is for when two disagree). It copies
the pictures under neutral names, in another random order for each judge, takes hidden notes out
of the files, and writes `JUDGE.md` with the prompt, the sheet and the form for the answer. The
key stays in your project. Pictures must be PNG or JPEG. It warns when a hidden picture has another
size than yours.

`--decided` goes to the judge as it is, so nothing in that file may say which picture is yours
or what changed.

`check` first tests the judge: the real product must be above the old screen, not equal. Then
it uses the limits of the sheet and gives a verdict. It ends with 0 when there is a verdict, 2
when another judge is needed, and 1 when an answer isn't complete.
