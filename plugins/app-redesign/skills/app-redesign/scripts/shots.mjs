#!/usr/bin/env node
// Takes one picture of every state in the list, at every size.
//
//   node shots.mjs --states redesign/states.json --out redesign/before
//   node shots.mjs --states redesign/states.json --out redesign/after --look new
//
// --only NAME    only this state (can be repeated)     --size NAME    only this size
// --look NAME    turn on a switch from the list        --base URL     another address
// --slow MS      every answer of the server this late  --full-page    the whole length of the page
// --scale 2      sharper pictures                      --replace      write over pictures that exist
// --chrome       use Google Chrome from this computer
import { createHash } from 'node:crypto';
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NobodyHome, Stop, openBrowser, openState, readArgs, readStates, run } from './browser.mjs';

run(async () => {
  const args = readArgs(process.argv.slice(2), {
    flags: ['full-page', 'replace', 'chrome'],
    values: ['states', 'out', 'size', 'look', 'base', 'slow', 'scale'],
    lists: ['only'],
  });
  if (!args.out) throw new Stop('Say where the pictures go: --out redesign/before');
  for (const name of ['slow', 'scale']) {
    if (args[name] !== undefined && !(Number(args[name]) > 0)) throw new Stop(`--${name} needs a number.`);
  }
  const list = await readStates(args.states, args);
  const jobs = list.states.flatMap((state) => list.sizes.map(([size, wh]) => ({ state, wh, name: `${state.name}@${size}` })));

  if (!args.replace) {
    const there = [];
    for (const job of jobs) await access(join(args.out, `${job.name}.png`)).then(() => there.push(job.name), () => {});
    if (there.length) throw new Stop(`${there.length} of these pictures already exist in ${args.out}, for example ${there[0]}.png. Use another folder, or --replace.`);
  }

  const browser = await openBrowser(list, args);
  await mkdir(args.out, { recursive: true });
  const logFile = join(args.out, 'shots.json');
  const log = await readFile(logFile, 'utf8').then(JSON.parse, () => ({}));
  const seen = new Map();
  let failed = 0;
  try {
    for (const { state, wh, name } of jobs) {
      try {
        const { page, notes, close } = await openState(browser, list, state, wh, { slow: args.slow && Number(args.slow), scale: Number(args.scale ?? 1) });
        const picture = await page.screenshot({ fullPage: Boolean(args['full-page']), animations: 'disabled', caret: 'hide' })
          .finally(close);
        const hash = createHash('sha256').update(picture).digest('hex');
        if (seen.has(hash)) notes.push(`looks exactly like ${seen.get(hash)}, so a click may have done nothing`);
        else seen.set(hash, name);
        await writeFile(join(args.out, `${name}.png`), picture);
        log[name] = { url: state.url, look: args.look ?? null, size: wh, taken: new Date().toISOString(), sha256: hash, notes };
        console.log(`ok      ${name}${notes.length ? '  (' + notes.join('; ') + ')' : ''}`);
      } catch (error) {
        if (!(error instanceof Stop) || error instanceof NobodyHome) throw error;
        failed++;
        console.log(`FAILED  ${name}  ${error.message}`);
      }
    }
  } finally {
    await browser.close();
    if (Object.keys(log).length) await writeFile(logFile, JSON.stringify(log, null, 2) + '\n');
  }
  console.log(`\n${jobs.length - failed} of ${jobs.length} pictures in ${args.out}. Now look at every one of them.`);
  return failed ? 1 : 0;
});
