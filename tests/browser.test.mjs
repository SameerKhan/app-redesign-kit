import assert from 'node:assert/strict';
import { cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer, get } from 'node:http';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { demo, script, scriptAsync, skill, startDemo, temp } from './help.mjs';

const states = join(demo, 'states.json');
let app;
let odd; // a second little server with pages that go wrong
let oddBase;

before(async () => {
  app = await startDemo();
  const pages = {
    '/blank': '',
    '/outside': '<p>Hello</p><img src="http://elsewhere.test/x.png">',
    '/frame': '<h1>Pay</h1><iframe src="http://pay.test/form"></iframe>',
    '/words': '<h1>Hello</h1><p style="display:none">secret</p>',
    '/look': '<p id="x"></p><script>x.textContent = document.cookie + "|" + localStorage.getItem("design") + "|" + location.search</script>',
  };
  odd = createServer((request, response) => {
    const path = request.url.split('?')[0];
    if (path === '/away') return response.writeHead(302, { location: 'http://elsewhere.test/' }).end();
    response.writeHead(path in pages ? 200 : 404, { 'content-type': 'text/html' }).end(pages[path] ?? 'no');
  });
  await new Promise((done) => odd.listen(0, '127.0.0.1', done));
  oddBase = `http://localhost:${odd.address().port}`;
});
after(() => { app.stop(); odd.close(); });

function listOf(list) {
  const file = join(temp(), 'states.json');
  writeFileSync(file, JSON.stringify({ base: oddBase, sizes: { small: [400, 300] }, ...list }));
  return file;
}

test('shots: every state of the demo, in the right size', () => {
  const out = join(temp(), 'before');
  const run = script('shots.mjs', ['--states', states, '--base', app.base, '--out', out]);
  assert.equal(run.code, 0, run.out);
  const pictures = readdirSync(out).filter((f) => f.endsWith('.png'));
  assert.equal(pictures.length, 18);
  const png = readFileSync(join(out, 'orders-empty@phone.png'));
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [390, 844]);
  const log = JSON.parse(readFileSync(join(out, 'shots.json')));
  assert.equal(new Set(pictures.map((p) => log[p.replace('.png', '')].sha256)).size, 18, 'all pictures are different');

  const again = script('shots.mjs', ['--states', states, '--base', app.base, '--out', out, '--only', 'orders-empty']);
  assert.equal(again.code, 1);
  assert.match(again.out, /already exist/);
  assert.deepEqual(readFileSync(join(out, 'orders-empty@phone.png')), png);
});

test('shots: the switch, by address, cookie and storage', async () => {
  const file = listOf({
    looks: { new: { query: 'look=new', cookies: { theme: 'fresh' }, localStorage: { design: 'v2' } } },
    states: [{ name: 'look', path: '/look', expect: '|null|', looks: { new: { expect: 'theme=fresh|v2|?look=new' } } }],
  });
  const off = await scriptAsync('shots.mjs', ['--states', file, '--out', temp()]);
  assert.equal(off.code, 0, off.out);
  const on = await scriptAsync('shots.mjs', ['--states', file, '--out', temp(), '--look', 'new']);
  assert.equal(on.code, 0, on.out);
});

test('shots: takes no picture of a wrong, blank or missing screen', async () => {
  const out = temp();
  const file = listOf({ states: [
    { name: 'wrong', path: '/words', expect: 'secret' }, { name: 'blank', path: '/blank' }, { name: 'missing', path: '/nothing' },
    { name: 'click', path: '/words', steps: [{ click: '#nobody' }] }, { name: 'good', path: '/words' }, { name: 'same', path: '/words' },
  ] });
  const run = await scriptAsync('shots.mjs', ['--states', file, '--out', out]);
  assert.equal(run.code, 1);
  assert.match(run.out, /FAILED +wrong@small.*isn't on the screen/);
  assert.match(run.out, /FAILED +blank@small.*blank/);
  assert.match(run.out, /FAILED +missing@small.*404/);
  assert.match(run.out, /FAILED +click@small.*didn't work/);
  assert.match(run.out, /same@small.*exactly like good@small/);
  assert.deepEqual(readdirSync(out).sort(), ['good@small.png', 'same@small.png', 'shots.json']);
});

test('shots: other hosts are blocked, redirects too, and named', async () => {
  const file = listOf({ states: [{ name: 'outside', path: '/outside' }, { name: 'away', path: '/away' }] });
  const run = await scriptAsync('shots.mjs', ['--states', file, '--out', temp()]);
  assert.match(run.out, /ok +outside@small.*blocked other hosts: elsewhere\.test/);
  assert.doesNotMatch(run.out, /ok +away/);
  assert.equal(run.code, 1);
});

test('shots: clear words when something is missing or not allowed', async () => {
  const bad = async (list, words, extra = []) => {
    const run = await scriptAsync('shots.mjs', ['--states', listOf(list), '--out', temp(), ...extra]);
    assert.equal(run.code, 1);
    assert.match(run.out, words);
    assert.doesNotMatch(run.out, /\n +at /, 'no stack');
  };
  const one = [{ name: 'a', path: '/words' }];
  await bad({ base: 'http://localhost:45999', states: one }, /Nothing answers at http:\/\/localhost:45999/);
  await bad({ base: 'https://shop.test', states: [{ ...one[0], steps: [{ click: 'text=Buy' }] }] }, /isn't this computer/);
  await bad({ states: [{ name: '../a', path: '/' }] }, /may only have letters/);
  await bad({ states: [{ name: 'a', path: '//elsewhere.test/' }, { name: 'b', path: '@elsewhere.test/' }] }, /stay inside/);
  await bad({ states: [{ name: 'a', steps: [{ clik: 'x' }] }] }, /step I can't read/);
  await bad({ states: one }, /no look "new"/, ['--look', 'new']);
  await bad({ states: one }, /I don't know "--fast"/, ['--fast']);
});

test('without Playwright it says how to get it', () => {
  const folder = temp();
  cpSync(join(skill, 'scripts'), join(folder, 'scripts'), { recursive: true });
  for (const [name, more] of [['shots.mjs', ['--out', 'before']], ['fonts.mjs', []]]) {
    const run = script(name, ['--states', states, ...more], { from: join(folder, 'scripts'), cwd: folder });
    assert.equal(run.code, 1);
    assert.match(run.out, /npm install --prefix redesign\/tools playwright/);
    assert.doesNotMatch(run.out, /\n +at /);
  }
  assert.equal(existsSync(join(folder, 'before')), false);
});

test('fonts: finds the three planted faults, and nothing on a screen without them', () => {
  const out = join(temp(), 'fonts');
  const run = script('fonts.mjs', ['--states', states, '--base', app.base, '--font', 'Inter', '--size', 'desktop', '--out', out]);
  assert.equal(run.code, 0, run.out);
  const { screens } = JSON.parse(readFileSync(join(out, 'fonts.json')));
  const of = (name) => screens.find((s) => s.name === `${name}@desktop`).texts;
  const drawn = (text) => text.drawn.map((f) => f.name);
  const title = (name) => of(name).find((t) => t.kind === 'page title');
  assert.deepEqual(drawn(title('orders-full')), ['Inter']);
  assert.equal(title('orders-full').size, 38);
  assert.match(title('customers-full').asked, /Inter Display/);
  assert.ok(!drawn(title('customers-full')).includes('Inter'), 'the code says Inter Display, the browser draws another font');
  assert.ok(of('orders-full').filter((t) => t.kind === 'button').every((t) => !drawn(t).includes('Inter')));
  const field = of('settings-saved').find((t) => t.kind === 'field' && t.text === 'Tin Whistle Toys');
  assert.ok(field && !drawn(field).includes('Inter'));
  assert.ok(!of('orders-full').some((t) => /Are you sure/.test(t.text)), 'hidden text is not measured');
  assert.ok(of('orders-cancel-question').some((t) => /Are you sure/.test(t.text)));

  const fine = script('fonts.mjs', ['--states', join(demo, 'stand-in/states.json'), '--base', app.base, '--font', 'Inter']);
  assert.match(fine.out, /None\. Everything measured is drawn in Inter/);
});

test('fonts: says what it could not measure, and names frames of others', async () => {
  const run = await scriptAsync('fonts.mjs', ['--states', listOf({ states: [{ name: 'empty', path: '/blank' }, { name: 'pay', path: '/frame' }] })]);
  assert.equal(run.code, 1);
  assert.match(run.out, /Not measured[\s\S]*empty@small/);
  assert.match(run.out, /pay@small \| http:\/\/pay\.test\/form/);
});

test('demo: serves only its own files', async () => {
  const status = (path) => new Promise((done) => get({ host: '127.0.0.1', port: new URL(app.base).port, path }, (r) => { r.resume(); done(r.statusCode); }));
  assert.equal(await status('/'), 200);
  assert.equal(await status('/../SKILL.md'), 404);
  assert.equal(await status('/%2e%2e/SKILL.md'), 404);
  assert.equal(await status('/%00'), 404);
});
