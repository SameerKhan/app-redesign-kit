#!/usr/bin/env node
// Makes blind packs for judges, and later checks their answers against the key.
//
//   node pack.mjs make --kind "a list of orders" --ours redesign/after/orders-full@desktop.png \
//        --real redesign/controls/shop-x.png --old redesign/before/customers-full@desktop.png \
//        --ref redesign/references/list/1.png --ref redesign/references/list/2.png --keep redesign/judging
//   node pack.mjs check --key redesign/judging/ID/key.json
//
// make:  --ours, --real, --old and --ref can be repeated. --decided FILE adds what is already decided.
//        It makes a folder for each of three judges, every one in another order. The third is for when two disagree.
//        --out FOLDER puts them somewhere else than the computer's folder for temporary files.
// check: ends with 0 when there is a verdict, 2 when another judge is needed, 1 when something is wrong.
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { access, mkdir, readFile, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Stop, readArgs, run } from './browser.mjs';

const CATEGORIES = {
  best: 'Against the best today', amount: 'Amount of text and things', consistency: 'Consistency', layout: 'Layout and spacing',
  words: 'Words and labels', buttons: 'Buttons and fields', states: 'Empty, loading and error states', phone: 'Phone',
};
const references = join(dirname(fileURLToPath(import.meta.url)), '..', 'references');
const sha = (data) => createHash('sha256').update(data).digest('hex');
const exists = (path) => access(path).then(() => true, () => false);

/** The same picture without the notes that programs hide in the file (names, dates, places). */
function clean(data, file) {
  if (data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    const parts = [data.subarray(0, 8)];
    const drop = ['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'];
    for (let at = 8; at + 12 <= data.length;) {
      const end = at + 12 + data.readUInt32BE(at);
      const type = data.toString('latin1', at + 4, at + 8);
      if (end > data.length) throw new Stop(`${file} is damaged.`);
      if (!drop.includes(type)) parts.push(data.subarray(at, end));
      at = end;
      if (type === 'IEND') break;
    }
    return { type: 'png', data: Buffer.concat(parts), width: data.readUInt32BE(16), height: data.readUInt32BE(20) };
  }
  if (data[0] === 0xff && data[1] === 0xd8) {
    const parts = [data.subarray(0, 2)];
    let width, height;
    for (let at = 2; at + 4 <= data.length;) {
      if (data[at] !== 0xff) throw new Stop(`${file} is damaged.`);
      const marker = data[at + 1];
      if (marker === 0xda) { parts.push(data.subarray(at)); break; }
      const end = at + 2 + data.readUInt16BE(at + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        height = data.readUInt16BE(at + 5);
        width = data.readUInt16BE(at + 7);
      }
      const isNote = marker === 0xfe || marker === 0xe1 || marker === 0xed; // comment, camera data, captions
      if (!isNote) parts.push(data.subarray(at, end));
      at = end;
    }
    return { type: 'jpg', data: Buffer.concat(parts), width, height };
  }
  throw new Stop(`${file} is not a PNG or JPEG picture. Save it as PNG first.`);
}

async function picture(file) {
  const data = await readFile(file).catch(() => { throw new Stop(`Can't read the picture ${file}`); });
  return { file, ...clean(data, file) };
}

function shuffle(items) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

async function judgeSheet({ id, folder, kind, names, refs, decided }) {
  const between = (text, start, end, what) => {
    const a = text.indexOf(start);
    const b = text.indexOf(end, a + start.length);
    if (a < 0 || b < 0) throw new Stop(`${what} is missing from this skill's references folder. Install the plugin again.`);
    return text.slice(a + start.length, b).trim();
  };
  const prompts = await readFile(join(references, 'prompts.md'), 'utf8');
  const sheet = await readFile(join(references, 'scoring-sheet.md'), 'utf8');
  const prompt = between(prompts.slice(prompts.indexOf('## Prompt 5')), '```\n', '\n```', 'The judge\'s prompt');
  const scoring = between(sheet, '<!-- judge: start -->', '<!-- judge: end -->', 'The scoring sheet');
  const scores = Object.fromEntries(Object.keys(CATEGORIES).map((key) => [key, { score: 0, proof: '' }]));
  const example = { pack: id, pictures: { [names[0]]: { better_than_this: ['', '', ''], better_here: '', scores, overall: 0, broken: [], faults: [{ fault: '', fix: '' }], could_go: [], recognised: null } } };
  return `# Pictures to judge

These are pictures of ${kind}.

Look only at the files in this folder (${folder}), and don't search anywhere else.

- To score: ${names.map((n) => '`' + n + '`').join(', ')}
- Today's best products, to compare with (don't score these): ${refs.length ? refs.map((n) => '`' + n + '`').join(', ') : 'none this time'}

${prompt}

## The sheet

${scoring}

## Already decided by the owner

${decided || 'Nothing.'}

## How to answer

Write this JSON to the file answer.json in this folder, with one entry in "pictures" for each picture to score. If you can't write files, answer with the JSON and nothing else.

\`\`\`json
${JSON.stringify(example, null, 2)}
\`\`\`

- The keys in "scores" are the categories 1 to 8, in the order of the sheet. A "score" is a number from 0 to 10 in half points, or "not judged" when the picture can't show it.
- "broken" lists each line under "Already decided by the owner" that the picture breaks.
- "recognised" is the name of the product when you think you know it, otherwise null.
`;
}

async function make(argv) {
  const args = readArgs(argv, { values: ['kind', 'out', 'keep', 'decided'], lists: ['ours', 'real', 'old', 'ref'] });
  if (!args.kind) throw new Stop('Say what kind of screen it is: --kind "a list of orders"');
  if (!args.keep) throw new Stop('Say where the key goes, away from the judges: --keep redesign/judging');
  if (!args.ours.length) throw new Stop('Add at least one picture to judge: --ours FILE');
  if (!args.real.length || !args.old.length) throw new Stop('The judge has to be tested. Add one screen of a real product (--real FILE) and one of your old screens (--old FILE).');

  const secret = [];
  for (const role of ['ours', 'real', 'old']) for (const file of args[role]) secret.push({ role, ...(await picture(file)) });
  const refs = [];
  for (const file of args.ref) refs.push(await picture(file));
  const seen = new Map();
  for (const p of [...secret, ...refs]) {
    const hash = sha(p.data);
    if (seen.has(hash)) throw new Stop(`${p.file} and ${seen.get(hash)} are the same picture. Every picture may be in the pack once, and the hidden ones can't be references too.`);
    seen.set(hash, p.file);
  }

  const id = randomBytes(4).toString('hex');
  const out = resolve(args.out ?? join(tmpdir(), `design-pack-${id}`));
  if (await exists(out)) throw new Stop(`${out} already exists. Choose a new folder for the pack.`);
  const keep = resolve(args.keep, id);
  if (!relative(out, keep).startsWith('..')) throw new Stop('The key would be inside the pack, where a judge can read it. Choose another folder for --keep.');
  const decided = args.decided && (await readFile(args.decided, 'utf8').catch(() => { throw new Stop(`Can't read ${args.decided}`); })).trim();

  const now = new Date();
  const key = { pack: id, kind: args.kind, made: now.toISOString(), folder: out, references: refs.map((p) => p.file), judges: {} };
  for (const judge of ['judge-1', 'judge-2', 'judge-3']) {
    const folder = join(out, judge);
    await mkdir(folder, { recursive: true });
    const put = async (name, data) => {
      await writeFile(join(folder, name), data);
      await utimes(join(folder, name), now, now);
    };
    const pictures = {};
    for (const [i, p] of shuffle([...secret]).entries()) {
      const name = `P${i + 1}.${p.type}`;
      pictures[name] = { role: p.role, from: p.file, sha256: sha(p.data) };
      await put(name, p.data);
    }
    const refNames = refs.map((p, i) => `R${i + 1}.${p.type}`);
    for (const [i, p] of refs.entries()) await put(refNames[i], p.data);
    await put('JUDGE.md', await judgeSheet({ id, folder, kind: args.kind, names: Object.keys(pictures), refs: refNames, decided }));
    key.judges[judge] = pictures;
  }
  await mkdir(keep, { recursive: true });
  await writeFile(join(keep, 'key.json'), JSON.stringify(key, null, 2) + '\n', { flag: 'wx' });

  const first = secret.find((p) => p.role === 'ours');
  for (const p of secret) {
    if (p.width !== first.width || p.height !== first.height) console.log(`Careful: ${basename(p.file)} is ${p.width} x ${p.height}, yours is ${first.width} x ${first.height}. A judge may guess from the size.`);
  }
  if (!refs.length) console.log('Careful: there are no reference pictures, so no screen can pass this round.');
  console.log(`For the judges, one folder each:\n${Object.keys(key.judges).map((j) => `  ${join(out, j)}${j === 'judge-3' ? '  (only if the first two disagree, or one fails the test)' : ''}`).join('\n')}\nThe key, not for the judges: ${join(args.keep, id, 'key.json')}`);
  return 0;
}

const half = (n) => typeof n === 'number' && n >= 0 && n <= 10 && Number.isInteger(n * 2);

/** Checks one judge's answer. Gives the scores after the limits of the sheet. */
function readResult(result, key, secret, file) {
  const wrong = [];
  if (result?.pack !== key.pack) throw new Stop(`${file} is for pack "${result?.pack}", the key is for "${key.pack}".`);
  const pictures = {};
  for (const name of Object.keys(secret)) {
    const p = result.pictures?.[name] ?? result.pictures?.[name.replace(/\.\w+$/, '')];
    if (!p) { wrong.push(`${name} has no scores`); continue; }
    const scores = {};
    for (const category of Object.keys(CATEGORIES)) {
      const value = typeof p.scores?.[category] === 'object' ? p.scores[category]?.score : p.scores?.[category];
      if (value === 'not judged' && !['best', 'amount'].includes(category)) continue;
      if (!half(value)) wrong.push(`${name}: "${category}" must be 0 to 10 in half points, not ${JSON.stringify(value)}`);
      scores[category] = value;
    }
    if (!half(p.overall)) wrong.push(`${name}: "overall" must be 0 to 10 in half points, not ${JSON.stringify(p.overall)}`);
    const broken = Array.isArray(p.broken) ? p.broken : [];
    const others = Object.entries(scores).filter(([c]) => !['best', 'amount'].includes(c)).map(([, v]) => v + 1);
    const limit = Math.min(Math.min(scores.best, scores.amount) + 0.5, ...others, broken.length ? 7 : 10);
    pictures[secret[name].from] = { name, role: secret[name].role, scores, overall: Math.min(p.overall, limit), said: p.overall, broken, faults: p.faults ?? [], recognised: p.recognised || null };
  }
  if (wrong.length) throw new Stop(`${file} isn't complete:\n  - ${wrong.join('\n  - ')}\nAsk the same judge to correct it.`);
  return pictures;
}

const average = (numbers) => numbers.reduce((a, b) => a + b, 0) / numbers.length;

/** Two judges count. With more, the two that are closest, and the lower pair when it's a draw. */
function closest(scores) {
  let best;
  for (let i = 0; i < scores.length; i++) {
    for (let j = i + 1; j < scores.length; j++) {
      const pair = { i, j, gap: Math.abs(scores[i] - scores[j]), sum: scores[i] + scores[j] };
      if (!best || pair.gap < best.gap || (pair.gap === best.gap && pair.sum < best.sum)) best = pair;
    }
  }
  return best;
}

async function check(argv) {
  const args = readArgs(argv, { values: ['key'] });
  const json = async (file) => {
    const text = await readFile(file, 'utf8').catch(() => { throw new Stop(`Can't read ${file}`); });
    try { return JSON.parse(text.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g, '')); } catch (error) { throw new Stop(`${file} is not valid JSON: ${error.message}`); }
  };
  if (!args.key) throw new Stop('Use: check --key redesign/judging/ID/key.json');
  const key = await json(args.key);
  if (!key.judges) throw new Stop(`${args.key} is not a key made by this script.`);
  const keep = dirname(args.key);

  const good = [];
  let answers = 0;
  for (const [judge, secret] of Object.entries(key.judges)) {
    const kept = join(keep, `${judge}.json`);
    const fresh = join(key.folder, judge, 'answer.json');
    const file = await exists(fresh) ? fresh : kept;
    if (!(await exists(file))) continue;
    answers++;
    for (const [name, p] of Object.entries(secret)) {
      const data = await readFile(join(key.folder, judge, name)).catch(() => null);
      if (data && sha(data) !== p.sha256) throw new Stop(`${name} in the folder of ${judge} was changed after the pack was made. Make a new pack.`);
    }
    const pictures = readResult(await json(file), key, secret, file);
    if (file === fresh) await writeFile(kept, await readFile(fresh)); // the temporary folder won't stay
    const all = Object.values(pictures);
    const real = Math.min(...all.filter((p) => p.role === 'real').map((p) => p.overall));
    const old = Math.max(...all.filter((p) => p.role === 'old').map((p) => p.overall));
    const passed = real > old;
    console.log(`${judge}: real product ${real}, your old screen ${old}. ${passed ? 'This judge can be used.' : 'This judge did NOT put the real product higher, so these scores are not used.'}`);
    for (const p of all) {
      if (p.overall < p.said) console.log(`  ${p.name} (${p.role}): said ${p.said}, the limits of the sheet make it ${p.overall}`);
      if (p.recognised && p.role === 'real') console.log(`  Careful: this judge recognised the hidden product (${p.recognised}), so the test is weaker. Cover logos next time.`);
    }
    if (passed) good.push({ judge, pictures });
  }
  if (!answers) throw new Stop(`No judge has answered yet. An answer is either answer.json in the judge's folder, or judge-1.json beside the key.`);
  const ours = Object.values(Object.values(key.judges)[0]).filter((p) => p.role === 'ours').map((p) => p.from);

  let another = false;
  console.log('\n| Your screen | Judges | Overall | Lowest category | Verdict |\n| --- | --- | --- | --- | --- |');
  for (const name of ours) {
    const from = basename(name);
    const each = good.map((g) => g.pictures[name].overall);
    if (good.length < 2) {
      another = true;
      console.log(`| ${from} | ${each.join(', ') || 'none'} | | | needs ${2 - good.length} more ${good.length ? 'judge' : 'judges'} |`);
      continue;
    }
    const pair = closest(each);
    if (pair.gap > 1 && good.length < 3) {
      another = true;
      console.log(`| ${from} | ${each.join(', ')} | | | the judges disagree, ask a third one |`);
      continue;
    }
    const two = [good[pair.i], good[pair.j]].map((g) => g.pictures[name]);
    const overall = average(two.map((p) => p.overall));
    const categories = Object.keys(CATEGORIES).map((c) => [c, two.map((p) => p.scores[c]).filter((v) => v !== undefined)]).filter(([, v]) => v.length).map(([c, v]) => [c, average(v)]);
    const lowest = categories.reduce((a, b) => (b[1] < a[1] ? b : a));
    const broken = [...new Set(good.flatMap((g) => g.pictures[name].broken))];
    const why = [
      overall < 8 && 'under 8', lowest[1] < 7 && 'a category under 7',
      broken.length && `breaks: ${broken.join('; ')}`, !key.references.length && 'no reference pictures',
      pair.gap > 1 && 'the judges still disagree',
    ].filter(Boolean);
    console.log(`| ${from} | ${each.join(', ')} | ${overall.toFixed(2).replace(/0$/, '')} | ${CATEGORIES[lowest[0]]} ${lowest[1]} | ${why.length ? 'not yet: ' + why.join(', ') : 'passes, now a person looks at it'} |`);
  }
  for (const name of good.length ? ours : []) {
    console.log(`\nFaults in ${basename(name)}:`);
    for (const g of good) for (const f of g.pictures[name].faults) console.log(`- (${g.judge}) ${f.fault ?? f}${f.fix ? ` Fix: ${f.fix}` : ''}`);
  }
  if (another && answers === Object.keys(key.judges).length) console.log('\nAll three judges of this pack have answered. Make a new pack for new judges.');
  return another ? 2 : 0;
}

run(() => {
  const [command, ...rest] = process.argv.slice(2);
  if (command === 'make') return make(rest);
  if (command === 'check') return check(rest);
  throw new Stop('Use: node pack.mjs make ...   or   node pack.mjs check ...');
});
