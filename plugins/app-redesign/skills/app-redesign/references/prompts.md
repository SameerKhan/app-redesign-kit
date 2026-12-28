# The prompts

From the kit at https://www.sameerahmedkhan.com/ai-app-redesign-kit/

Fill in the parts in [brackets] and use them on yourself or on the agent you start.

## Prompt 1: list every screen from the code

```
Read the code of this app and list everything a person can see:
screens, popups, side panels, tabs, menus, confirm questions, and the empty, loading and error states.
For each one, write its name, the file, and the exact clicks that open it.
Mark anything that nothing opens.
Don't use an older list, and don't guess.
At the end, tell me which parts of the code you haven't read.
```

## Prompt 2: take the "before" pictures

```
Open the app on this computer with the made-up data.
Never use a real customer account.
Go through the list.
For each entry, follow the clicks, open everything that can open, and take one picture.
Also take the empty, loading, error, selected and very full versions.
Use the same window size for all pictures.
Give each picture a name that says the screen and the state.
Don't post, send, pay, delete or invite anything.
Look at every picture before you save it.
If it's blank, half loaded or shows the wrong screen, take it again.
At the end, list what you couldn't reach, and why.
```

Keep these pictures. You'll need the same screen in the same state for a fair "after".

## Prompt 3: study the best products

```
I want to improve this screen: [name].
Here are pictures of the same kind of screen in five products that people love today.
Before you change anything, write three lines:
what the best of them do, what we do worse, and what we should take over.
Then tell me what we could remove from our screen without anybody missing it.
Wait for my yes before you build.
```

Learn from the ideas in those products. Don't copy their logos, pictures or words.

## Prompt 4: build one screen

```
Build the new version of this one screen: [name].
The person comes here to: [the one thing they want to do].
Use the plan I said yes to, and our existing buttons, fields and colours.
If you need a new shared part, stop and ask first.
Change only how it looks and what it says.
Don't change what is saved, sent, charged or allowed.
Don't remove a feature.
Keep the new version switched off for customers.
Say everything once, in short and plain words.
Test it with long names, many items, no items and an error.
Then take pictures in the same states as the "before" pictures, look at them yourself, and fix what is cut off, crowded or unclear.
Show me before and after beside each other.
```

## Prompt 5: judge the result

Use a fresh agent or a new chat that knows nothing about the work. Use two judges, and don't show one the scores of the other.

```
You are judging pictures of an app.
You don't know who made it or what changed.
Pictures of today's best products are included.
Open every picture at full size before you score.
First write three things they do better than this screen, and one thing this screen does better.
Then score each category on the sheet from 0 to 10, with one sentence of proof from the picture.
8 means a customer coming from those products feels no step down.
Don't round up to be kind.
Most first scores are 6 to 7.5.
Judge only what you can see, and mark guesses as guesses.
End with the faults, worst first, and the exact fix for each, and with what could be removed without anybody missing it.
```

Attach the scoring sheet below, your reference pictures for that kind of screen, and the pictures to judge. Give the pictures neutral names, like P1 and P2.

**Test the judge.** Hide two extra pictures among the ones to judge: one screen from a real product you admire, and one of your own old screens. Don't mention them. If the judge doesn't put the real product above your old screen, don't use its scores. A judge can recognise a logo, so cover logos where you can.

**The score** is the average of the two judges. When they disagree by more than one point, ask a third one and use the two that are closest.

**Never tell a judge** the old score, who built it, what you changed, or that you hope for an 8. And don't ask again and again until the number is nice.

## Prompt 6: measure fonts and sizes in the browser

A judge can miss a wrong font, and so can the code. The code may name the right font while the browser shows another one.

```
Open every screen on the list in the browser.
For each piece of text, ask the browser which font it really used to draw it.
Don't trust the name in the code.
Also read the size, weight and colour.
Make one table: page title, section title, label, button, menu item, normal text, small text.
Show me every place where the same kind of text looks different.
List each text that isn't drawn in our font: [name of your font].
Name every part that another company draws inside our page, like a map, a video or a form, and check it on the real page.
If a screen comes back without any text, count it as not measured.
```

## Prompt 7: use it like a customer

Good pictures don't tell you if the app works. In our case one person found faults in an afternoon that thousands of pictures hadn't shown.

```
Don't judge pictures now. Use the app and do these jobs from start to finish: [three to five everyday jobs].
Do them with three accounts: a full one, a small one with something broken, and a brand new empty one.
Do them in a wide window and in a small one, and make every answer of the server four seconds late.
Change each setting once, and check that it really changes something.
After each job, tell me where a person would wait, wonder, or lose their work.
```

## Prompt 8: fix a report from your team

```
Somebody in our team reported this: [message and screenshot].
First tell me what is really bothering them, and why.
If you can't tell, ask them one short question and wait.
If they suggest a solution, compare it with at least one other way, and choose what is best for all our customers.
Find the cause in the code before you change anything.
Fix it in the test copy only, and show me the same screen before and after.
Then look for the same cause on other screens, and list them.
Answer in plain words: what was wrong, what changed, and what they should check.
```
