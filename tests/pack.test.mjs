import assert from 'node:assert/strict';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { crc32, deflateSync } from 'node:zlib';
import { script, temp } from './help.mjs';

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

/** A small real PNG in one shade of grey, with a note inside that gives it away. */
function png(shade, note, size = 8) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head[8] = 8;
  const rows = Buffer.alloc((size + 1) * size, shade);
  for (let y = 0; y < size; y++) rows[y * (size + 1)] = 0;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', head), chunk('tEXt', Buffer.from(`Title\0${note}`)), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}

function setup({ refs = true, extra = [], realSize } = {}) {
  const dir = temp();
  const file = (name, data) => { writeFileSync(join(dir, name), data); return join(dir, name); };
  const args = ['make', '--kind', 'a list of orders', '--out', join(dir, 'pack'), '--keep', join(dir, 'judging'),
    '--ours', file('new-orders.png', png(10, 'ours')), '--real', file('famous-shop.png', png(20, 'famous', realSize)), '--old', file('old-orders.png', png(30, 'old'))];
  if (refs) args.push('--ref', file('ref.png', png(40, 'ref')));
  const made = script('pack.mjs', [...args, ...extra]);
  const id = made.code === 0 ? readdirSync(join(dir, 'judging'))[0] : null;
  const keyFile = id && join(dir, 'judging', id, 'key.json');
  return { dir, args, made, keyFile, key: id && JSON.parse(readFileSync(keyFile)) };
}

/** Writes a judge's answer. `by` gives the score, or details, for ours, real and old. */
function answer({ dir, key }, judge, by, change = (x) => x) {
  const pictures = Object.fromEntries(Object.entries(key.judges[judge]).map(([name, p]) => {
    const { score, ...more } = typeof by[p.role] === 'number' ? { score: by[p.role] } : by[p.role];
    const scores = Object.fromEntries(['best', 'amount', 'consistency', 'layout', 'words', 'buttons'].map((c) => [c, { score, proof: 'x' }]));
    return [name, { scores: { ...scores, states: { score: 'not judged' }, phone: 'not judged', ...more.scores }, overall: more.overall ?? score, broken: more.broken ?? [], faults: [{ fault: 'Too grey', fix: 'Less grey' }], recognised: more.recognised ?? null }];
  }));
  writeFileSync(join(dir, 'pack', judge, 'answer.json'), JSON.stringify(change({ pack: key.pack, pictures })));
}
const check = (s) => script('pack.mjs', ['check', '--key', s.keyFile]);

test('make: neutral names, nothing in the folder gives the answer away', () => {
  const s = setup();
  assert.equal(s.made.code, 0, s.made.out);
  for (const judge of ['judge-1', 'judge-2', 'judge-3']) {
    const folder = join(s.dir, 'pack', judge);
    assert.deepEqual(readdirSync(folder).sort(), ['JUDGE.md', 'P1.png', 'P2.png', 'P3.png', 'R1.png']);
    for (const file of readdirSync(folder)) assert.doesNotMatch(readFileSync(join(folder, file), 'latin1'), /famous|old-orders|new-orders|tEXt/);
    const sheet = readFileSync(join(folder, 'JUDGE.md'), 'utf8');
    assert.match(sheet, /You are judging pictures of an app/);
    assert.match(sheet, /1\. Against the best today/);
    assert.match(sheet, /8: ready to stand beside/);
    assert.doesNotMatch(sheet, /hidden|hide|control|our old|passes|real product/i);
    assert.deepEqual(Object.values(s.key.judges[judge]).map((p) => p.role).sort(), ['old', 'ours', 'real']);
  }
});

test('make: the order is random', () => {
  const orders = new Set();
  for (let i = 0; i < 6; i++) for (const judge of Object.values(setup().key.judges)) orders.add(Object.values(judge).map((p) => p.role).join());
  assert.ok(orders.size > 1);
});

test('make: refuses what would spoil the test', () => {
  const s = setup();
  const again = (...args) => script('pack.mjs', args);
  assert.match(again(...s.args).out, /already exists/);
  const without = s.args.filter((a, i) => a !== '--real' && s.args[i - 1] !== '--real');
  assert.match(again(...without).out, /has to be tested/);
  assert.match(setup({ extra: ['--ref', join(s.dir, 'famous-shop.png')] }).made.out, /same picture/);
  const inside = s.args.map((a) => (a === join(s.dir, 'pack') ? join(s.dir, 'p2') : a === join(s.dir, 'judging') ? join(s.dir, 'p2/keys') : a));
  assert.match(again(...inside).out, /inside the pack/);
  writeFileSync(join(s.dir, 'x.webp'), 'RIFF');
  assert.match(setup({ extra: ['--ours', join(s.dir, 'x.webp')] }).made.out, /not a PNG or JPEG/);
  assert.match(setup({ realSize: 12 }).made.out, /guess from the size/);
  assert.match(setup({ refs: false }).made.out, /no reference pictures/);
});

test('check: two good judges give a verdict, and the answers are kept', () => {
  const s = setup();
  answer(s, 'judge-1', { ours: 8, real: 8.5, old: 4 });
  assert.equal(check(s).code, 2, 'one judge is not enough');
  answer(s, 'judge-2', { ours: 8.5, real: 8, old: 5 });
  const run = check(s);
  assert.equal(run.code, 0, run.out);
  assert.match(run.out, /new-orders\.png \| 8, 8\.5 \| 8\.25 \|.*passes, now a person looks/);
  assert.match(run.out, /Too grey Fix: Less grey/);
  assert.ok(readFileSync(join(s.keyFile, '../judge-2.json')));
});

test('check: a judge who fails the hidden test does not count, a draw is a fail', () => {
  const s = setup();
  answer(s, 'judge-1', { ours: 9, real: 5, old: 5 });
  answer(s, 'judge-2', { ours: 7, real: 8, old: 5 });
  const two = check(s);
  assert.equal(two.code, 2);
  assert.match(two.out, /judge-1: .*did NOT put the real product higher/);
  answer(s, 'judge-3', { ours: 7, real: 8, old: 5 });
  const three = check(s);
  assert.equal(three.code, 0);
  assert.match(three.out, /\| 7, 7 \| 7\.0 \|.*not yet: under 8/);
});

test('check: when two disagree a third is asked, and the closest two count', () => {
  const s = setup();
  answer(s, 'judge-1', { ours: 6, real: 8, old: 4 });
  answer(s, 'judge-2', { ours: 8, real: 9, old: 4 });
  const two = check(s);
  assert.equal(two.code, 2);
  assert.match(two.out, /ask a third/);
  answer(s, 'judge-3', { ours: 6.5, real: 8, old: 4 });
  assert.match(check(s).out, /\| 6, 8, 6\.5 \| 6\.25 \|/);
});

test('check: the limits of the sheet', () => {
  const s = setup();
  const kind = { overall: 9, score: 9, scores: { amount: { score: 7 } } };
  const broken = { score: 9, broken: ['Keep our blue'] };
  answer(s, 'judge-1', { ours: kind, real: 9, old: 4 });
  answer(s, 'judge-2', { ours: broken, real: 9, old: 4 });
  const run = check(s);
  assert.match(run.out, /said 9, the limits of the sheet make it 7\.5/);
  assert.match(run.out, /said 9, the limits of the sheet make it 7\n/);
  assert.match(run.out, /breaks: Keep our blue/);
});

test('check: without references nothing passes, and a recognised logo is named', () => {
  const s = setup({ refs: false });
  for (const judge of ['judge-1', 'judge-2']) answer(s, judge, { ours: 9, real: { score: 9.5, recognised: 'Famous' }, old: 3 });
  assert.match(check(s).out, /not yet: no reference pictures/);
  assert.match(check(s).out, /recognised the hidden product \(Famous\)/);
});

test('check: stops on answers it cannot trust', () => {
  const s = setup();
  const good = { ours: 7, real: 8, old: 4 };
  assert.match(check(s).out, /No judge has answered/);
  answer(s, 'judge-1', good, (a) => ({ ...a, pack: 'other' }));
  assert.match(check(s).out, /is for pack "other"/);
  answer(s, 'judge-1', good, (a) => { delete a.pictures['P2.png']; return a; });
  assert.match(check(s).out, /P2\.png has no scores/);
  answer(s, 'judge-1', { ...good, ours: 7.3 });
  assert.match(check(s).out, /half points, not 7\.3/);
  answer(s, 'judge-1', good);
  writeFileSync(join(s.dir, 'pack/judge-1/P1.png'), png(99, 'x'));
  const run = check(s);
  assert.equal(run.code, 1);
  assert.match(run.out, /was changed after the pack was made/);
});
