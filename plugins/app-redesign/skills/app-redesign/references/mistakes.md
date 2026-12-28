# Mistakes, and questions that find them

From the kit at https://www.sameerahmedkhan.com/ai-app-redesign-kit/

"We" is the team that made the kit, with their own app.

## Mistakes we made, so you don't have to

| What happened | What to do instead |
|---|---|
| Judges compared new screens only with our own older ones, and the scores were too kind | Put today's best products beside every screen from day one |
| The first list of screens was missing hundreds of parts | Make the list from the code, and ask what's missing |
| The worst sections were hidden behind a click | Open every menu, popup and switch before taking the picture |
| The whole app was built again for a small change | Keep one copy open, and rebuild only what changed |
| Every agent was going to get its own copy of the app | Share one copy, and give every file one owner |
| One small remark became a rule for the whole app | Write down only what was really decided, in the person's own words |
| The code named the right font, but some screens showed another one | Measure in the browser |
| The agents added words under icons, and two judges still gave the screen an 8 | Look at the best products first, and look at the result yourself |
| An agent was sure that a grey button needs a line of text beside it. Two judges gave both versions the same score and preferred it without the line | Test both versions when you're not sure, and also when you're very sure |
| The judges who worked with the building teams gave about 0.4 points more than fresh judges, on the same screens | Let fresh judges, who never worked with the builders, give the last rating |
| A change to one screen broke another one, and the tests passed | Take pictures of the screens you didn't change, too |
| The made-up data was too perfect: one big account, instant answers, mostly one window size | Test a small, a broken and an empty account, with a slow connection and different windows |
| The full code review was left for the end, and a second AI model found hundreds of points | Let another model read the code after every batch of work |
| Too many agents on one computer made everything slow | Fewer at the same time, and watch how long a page takes to open |
| Places for agents stood empty for about two hours because the next job wasn't written | Keep two or three jobs ready |
| Finished fixes waited behind one group for over nine hours, while that group was on its fourth round of pictures | Send finished work out together, with two rounds of pictures at most |
| An agent had a time limit that was only a guess | Ask where every time limit comes from |
| The work slowly turned into repairing small faults, and the screens still scored low | Repeat the goal often: a better screen, not only fewer faults |
| Nobody wrote down what each screen is for until the fourth day | Write that map while you go |
| Before and after pictures showed different situations | Use the same screen, the same state and the same data |

## Questions to ask your agents every few hours

You don't need to know how to code for these. About half of them come from things I really asked, and the rest from what went wrong.

```
What slowed you down since we last spoke? Measure it, don't guess.
What is finished but still waiting, and what is it waiting for?
What haven't you looked at yet? Check the code, not your own list.
Which rules and time limits did I give you, and which did you make up?
What are you doing again and again that we could do once?
What did you compare that score with?
What did you believe without checking it?
Say our goal in one sentence. Are we still working on it?
Show me the three weakest screens, not the three best.
```

What to do with the answers:

- If something is finished but waiting, send that out before you build more.
- If a time limit was only a guess, remove it, or give it a real reason.
- If the same faults come back on many screens, fix the shared part once.
- If a score was compared only with your own old version, it doesn't count yet.
- If an answer matters, ask again: "Think again, what are the best reasons against this?" And ask what it checked. Ours had to correct a part of its first answer when we asked what other products really do.
- Ask before you add more agents. More of them only help when the pictures, the judges and the checks can keep up.

It works in the other direction too. The agent may already be doing what you ask for, or you may be wrong about what's slow. Ask it to measure.
