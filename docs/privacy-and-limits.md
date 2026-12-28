# Privacy and limits

## What goes where

- The scripts open the address you give them, and block every other host until you allow it by name. They collect nothing.
- They only click on a page when the app runs on your computer, or when you confirmed that the address is a test copy.
- Everything they write goes into the `redesign` folder of your project. Only the folders for the judges go to your computer's folder for temporary files, so that a judge doesn't sit in the middle of your notes.
- A sign-in file for a test account stays on your computer. Keep it out of git.
- The pictures of other people's products are for your own study. Keep them out of a public repo.
- Claude Code sends what it reads to Anthropic, under your own account, like in any other session. The judges are Claude too. So use made-up data.
- A second AI from another company reads your code only after you say yes.

## What the numbers can't tell you

- A judge looks at still pictures. It can't feel a slow page, and it can't tell you if your customers will like it.
- A judge can recognise a famous product by its logo. Cover logos where you can.
- Only compare scores that were made with the same sheet and the same kind of pictures.
- In the demo, the "best product" is made up. The scores there only show how it works.

## What the scripts can't see

- Text inside pictures and canvas, and text that CSS adds before or after an element, isn't measured.
- A map, a video or a card form that another company draws inside your page has to be checked on the real page.
- The scripts use Chromium. Another browser may draw things a little differently.
- They're for websites and web apps. For a phone app you can still use the prompts, the sheet and `pack.mjs` with your own screenshots.
- It was tried on a Mac, and the tests also run on Linux on every push. On Windows it should work, but nobody has tried it.
