# app-redesign-kit

![The orders page of a small toy shop. Before, it has five bright buttons, a yellow tip box, and one and a half orders on the screen. After, all twelve orders fit in one calm list.](media/before-after.gif)

You show Claude Code your app or your website, and it helps you redesign it one screen at a time, with before and after pictures, and a score from judges who don't know which screen is yours.

(The toy shop is made up, and it comes with the kit. I asked for an ugly one!)

## Install

You need [Claude Code](https://claude.com/claude-code) and [Node](https://nodejs.org) 20 or newer. Type these one at a time:

```text
/plugin marketplace add SameerKhan/app-redesign-kit
/plugin install app-redesign@app-redesign-kit
```

Then try this one first:

```text
/app-redesign demo
```

It opens the toy shop on your computer, takes the "before" pictures, finds three places where the browser draws the wrong font, and lets a judge score the orders page. It's about five minutes, and a bit longer the first time, because it asks to install [Playwright](https://playwright.dev) (that's what takes the pictures).

When you're ready for your own app, open Claude Code in its folder and type `/app-redesign`.

## Why I made this

On 23 December 2026, at 7:42 in the morning, I asked Claude Code to open every feature of the [Social Champ](https://www.socialchamp.com) app, take screenshots, fix what looks bad, and keep doing that in a loop, so I could see it in the morning, all done and all fixed. (Don't ask me which morning I meant!)

Five days and about 300 messages later we were still working on it, and I had learned a lot about what to ask for. The judges gave our 85 most used new screens 8.1 out of 10, and I was happy, until I found out that they had only compared them with our own older screens. Beside today's best products, the same screens got 6.8!

So this kit has the order I'd follow now, and the mistakes are already in it, you don't have to make them again.

| Before | After |
|---|---|
| ![The old queue in Social Champ, with two planned posts in view](media/ai-redesign-queue-day5-before.webp) | ![The new queue, with eight planned posts in view](media/ai-redesign-queue-day5-after.webp) |

This is the queue in our own app. You could see two posts, and now you see eight. (The coffee brand is made up, and on 28 December 2026 the new design wasn't live yet.) [Here is the whole story](https://www.sameerahmedkhan.com/blog/ai-agents-redesign-our-app/), with the parts where I was wrong.

## Be the judge for a minute

A judge gets a folder like this one, with no names. Give each picture a score from 0 to 10, and then look at what the AI judges said.

![Four screens called P1 to P4: a list of customers, a page with orders in big boxes, a calm list of orders, and a list of invoices.](media/which-one-is-ours.png)

<details>
<summary>Show me the scores</summary>

<br>

| Picture | What it really is | Judge 1 | Judge 2 |
|---|---|---|---|
| P1 | an old screen of the toy shop, hidden to test the judge | 4.5 | 5 |
| P2 | the old orders page, hidden too | 3.5 | 3 |
| P3 | the new orders page | 8 | 8 |
| P4 | the "best product", also hidden | 8 | 8 |

If a judge doesn't put the real product above your old screen, the kit throws that judge's scores away.

The first new version got 7.5 and 7, so Claude fixed what the judges complained about, and two new judges looked at it again. And please don't frame that 8, the "best product" in the demo is made up as well. For your own app you bring pictures of real products you like.

</details>

## How it goes

```mermaid
flowchart TD
  A[List the screens from the code] --> B[Take the before pictures]
  B --> C[Study products you like]
  C --> D{You say yes}
  D --> E[Build one screen, switched off for customers]
  E --> F{You look at it}
  F --> G[Two judges score it]
  G -->|under 8| E
  G -->|8 or more| H[Check the fonts and use it like a customer]
  H --> I[Another AI reads the code, your team tries it]
  I --> J{You switch it on}
```

It starts small on purpose: one evening, the three screens that people use the most. It keeps notes in a folder called `redesign`, so you can close everything, sleep (please do, I didn't sleep much that week), and go on tomorrow.

## Which command do I want?

| You're thinking | Type |
|---|---|
| Let's do the whole thing | `/app-redesign` |
| What screens do we even have? | `/app-redesign list` |
| I want pictures of how it looks today | `/app-redesign before` |
| What do the good ones do better than us? | `/app-redesign study checkout` |
| Build the new version of this screen | `/app-redesign build checkout` |
| Is it good, or do I only think so? | `/app-redesign judge checkout` |
| Why does this page look a little different? | `/app-redesign fonts` |
| It looks nice, but does it work? | `/app-redesign use` |
| Somebody else should read this code | `/app-redesign review` |
| My team found something | `/app-redesign report` |
| Where were we? | `/app-redesign status` |

You can also say it in your own words. If the short name is taken by something else you installed, use `/app-redesign:app-redesign`. [What each command does](docs/commands.md)

## What it can't do

It can't tell you if your customers will like the new design. The scores tell you what to work on first, and your customers will tell you the rest. It also can't look at your screens for you. In our case a person found the wrong font and the silly words under the icons, after all those judges!

And it's not a button you press before you go to bed. It stops and asks you what's already decided, which plan you like, and if the new screen may go on.

<details>
<summary>What leaves your computer?</summary>

<br>

The three scripts only talk to the address of your app. They block every other host until you allow it. Nothing is sent to me, and the kit has no server.

Claude Code itself reads your code and your pictures, like in any other session, so use made-up data and not your customers' accounts. If you want an AI from another company to read the code, the kit tells you what would be sent and waits for your yes.

[More about privacy and limits](docs/privacy-and-limits.md)

</details>

<details>
<summary>I don't use Claude Code, or I only want the prompts</summary>

<br>

All the prompts, the scoring sheet and the mistakes are on [one free page](https://www.sameerahmedkhan.com/ai-app-redesign-kit/), no email needed. They work with any AI agent that can read your code and open a browser.

</details>

<details>
<summary>I want to change the kit</summary>

<br>

Please do, it's [MIT](LICENSE). Run `npm install`, `npx playwright install chromium`, and then `npm run check` and `npm test`. The skill is in [`plugins/app-redesign`](plugins/app-redesign), and the font in the toy shop is [Inter](https://github.com/rsms/inter), which has [its own free licence](plugins/app-redesign/skills/app-redesign/demo/fonts/OFL.txt).

</details>

I hope it makes your app better before I'm done with mine! If you try it, [tell me what you changed](https://www.sameerahmedkhan.com/contact/).

Sameer Ahmed Khan
