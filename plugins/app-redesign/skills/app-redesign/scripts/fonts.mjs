#!/usr/bin/env node
// Asks the browser which font it really used to draw each piece of text, with size, weight and colour.
//
//   node fonts.mjs --states redesign/states.json --font Inter --out redesign/fonts
//
// --font NAME can be repeated. --only, --size, --look, --base and --chrome work as in shots.mjs.
// Not measured: text inside pictures and canvas, and text that CSS adds with ::before or ::after.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NobodyHome, Stop, openBrowser, openState, readArgs, readStates, run } from './browser.mjs';

const KINDS = ['page title', 'section title', 'label', 'button', 'menu item', 'field', 'normal text', 'small text'];
const SKIP = new Set(['HEAD', 'SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'OPTION']);

/** Every element with text of its own. Text typed into a field lives in the field's shadow root. */
function collect(node, field, found, frames) {
  if (SKIP.has(node.nodeName)) return;
  if (node.nodeName === 'IFRAME') frames.push(attribute(node, 'src') || attribute(node, 'title') || 'a frame without an address');
  const text = (node.children ?? []).filter((c) => c.nodeType === 3).map((c) => c.nodeValue).join(' ').replace(/\s+/g, ' ').trim();
  if (text) found.push({ backendNodeId: node.backendNodeId, nodeId: node.nodeId, text, field });
  for (const child of node.children ?? []) if (child.nodeType === 1) collect(child, field, found, frames);
  for (const root of node.shadowRoots ?? []) {
    const inside = root.shadowRootType === 'user-agent' && ['INPUT', 'TEXTAREA', 'SELECT'].includes(node.nodeName) ? node.backendNodeId : field;
    for (const child of root.children ?? []) if (child.nodeType === 1) collect(child, inside, found, frames);
  }
  if (node.contentDocument) for (const child of node.contentDocument.children ?? []) if (child.nodeType === 1) collect(child, field, found, frames);
}

function attribute(node, name) {
  const i = (node.attributes ?? []).findIndex((value, n) => n % 2 === 0 && value === name);
  return i < 0 ? '' : node.attributes[i + 1];
}

/** Runs inside the page, on the element. */
function describe() {
  const style = getComputedStyle(this);
  const range = this.ownerDocument.createRange();
  range.selectNodeContents(this);
  const box = range.getBoundingClientRect();
  const size = parseFloat(style.fontSize);
  const near = (selector) => this.closest(selector);
  const button = 'button, [role=button], input[type=submit], input[type=button], input[type=reset]';
  const kind = near('h1, [role=heading][aria-level="1"]') ? 'page title'
    : near('h2, h3, h4, h5, h6, [role=heading], legend') ? 'section title'
    : near('nav a, header a, [role=menuitem], [role=tab], nav button') ? 'menu item'
    : near(button) ? 'button'
    : near('input, textarea, select') ? 'field'
    : near('label, th, dt') ? 'label'
    : size < 14 ? 'small text' : 'normal text';
  const hex = style.color.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
  return {
    seen: this.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && box.width > 1 && box.height > 1,
    kind, size, weight: style.fontWeight, asked: style.fontFamily,
    colour: hex ? '#' + hex.slice(1).map((n) => Number(n).toString(16).padStart(2, '0')).join('') : style.color,
  };
}

async function measure({ page, context }) {
  const cdp = await context.newCDPSession(page);
  await cdp.send('DOM.enable');
  await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument', { depth: -1, pierce: true });
  const found = [];
  const frames = [];
  for (const child of root.children ?? []) collect(child, null, found, frames);

  const ask = async (backendNodeId) => {
    const { object } = await cdp.send('DOM.resolveNode', { backendNodeId });
    const { result } = await cdp.send('Runtime.callFunctionOn', { objectId: object.objectId, functionDeclaration: describe.toString(), returnByValue: true });
    return result.value;
  };
  const texts = [];
  for (const item of found) {
    const facts = await ask(item.backendNodeId);
    if (!facts?.seen) continue;
    if (item.field) facts.kind = (await ask(item.field)).kind;
    const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId: item.nodeId });
    fonts.sort((a, b) => b.glyphCount - a.glyphCount);
    texts.push({ text: item.text.slice(0, 80), ...facts, seen: undefined, drawn: fonts.map((f) => ({ name: f.familyName, letters: f.glyphCount })) });
  }
  return { texts, frames };
}

const plain = (name) => name.toLowerCase().replace(/\s+(variable|vf)$/, '').trim();
const cell = (text) => String(text).replace(/\|/g, '\\|');
const table = (head, rows) => [head, head.map(() => '---'), ...rows].map((row) => `| ${row.map(cell).join(' | ')} |`).join('\n');
const some = (items, max = 4) => [...items].slice(0, max).join(', ') + (items.size > max ? ` and ${items.size - max} more` : '');

run(async () => {
  const args = readArgs(process.argv.slice(2), { flags: ['chrome'], values: ['states', 'out', 'size', 'look', 'base'], lists: ['only', 'font'] });
  const list = await readStates(args.states, args);
  const ours = args.font.map(plain);
  const browser = await openBrowser(list, args);
  const screens = [];
  try {
    for (const state of list.states) {
      for (const [size, wh] of list.sizes) {
        const name = `${state.name}@${size}`;
        try {
          const open = await openState(browser, list, state, wh);
          const result = await measure(open).finally(open.close);
          screens.push({ name, ...result, notes: open.notes, problem: result.texts.length ? null : 'no text found' });
        } catch (error) {
          if (!(error instanceof Stop) || error instanceof NobodyHome) throw error;
          screens.push({ name, texts: [], frames: [], notes: [], problem: error.message });
        }
      }
    }
  } finally {
    await browser.close();
  }

  const groups = new Map();
  const wrong = new Map();
  for (const screen of screens) {
    for (const t of screen.texts) {
      const font = t.drawn[0]?.name ?? 'unknown';
      const key = [t.kind, font, t.size, t.weight].join('|');
      const group = groups.get(key) ?? { ...t, font, count: 0, colours: new Set(), screens: new Set() };
      group.count++;
      group.colours.add(t.colour);
      group.screens.add(screen.name);
      groups.set(key, group);

      const others = t.drawn.filter((f) => !ours.includes(plain(f.name)) && !/emoji/i.test(f.name));
      if (ours.length && (others.length || !t.drawn.length)) {
        const drawn = others.map((f) => f.name).join(', ') || 'unknown';
        const id = [t.kind, drawn, t.asked].join('|');
        const entry = wrong.get(id) ?? { ...t, drawnBy: drawn, texts: new Set(), screens: new Set() };
        entry.texts.add(t.text.slice(0, 40));
        entry.screens.add(screen.name);
        wrong.set(id, entry);
      }
    }
  }
  const sorted = [...groups.values()].sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind) || b.count - a.count);
  const mixed = KINDS.map((kind) => [kind, sorted.filter((g) => g.kind === kind)]).filter(([, g]) => g.length > 1);
  const missed = screens.filter((s) => s.problem);
  const frames = screens.flatMap((s) => s.frames.map((f) => [s.name, f]));
  const notes = screens.flatMap((s) => s.notes.map((n) => [s.name, n]));

  const report = [
    '# What the browser really draws', '',
    `${screens.length - missed.length} of ${screens.length} screens measured on ${new Date().toISOString().slice(0, 10)}, at ${list.origin.origin}${args.look ? `, look "${args.look}"` : ''}.`, '',
    '## Every kind of text', '',
    table(['Kind', 'Font on the screen', 'Size', 'Weight', 'Colours', 'Times', 'Example', 'Where'],
      sorted.map((g) => [g.kind, g.font, g.size, g.weight, some(g.colours), g.count, g.text.slice(0, 40), some(g.screens, 3)])), '',
    '## The same kind of text, drawn differently', '',
    mixed.length ? mixed.map(([kind, g]) => `- ${kind}: ${g.map((x) => `${x.font} ${x.size}/${x.weight}`).join(', ')}`).join('\n') : 'None.', '',
    '## Text that isn\'t in your font', '',
    !ours.length ? 'Not checked. Add --font "Your Font".'
      : wrong.size ? table(['Kind', 'Drawn in', 'The code asked for', 'Texts', 'Where'], [...wrong.values()].map((w) => [w.kind, w.drawnBy, w.asked, some(w.texts), some(w.screens, 3)]))
      : `None. Everything measured is drawn in ${args.font.join(' or ')}.`, '',
    ...(frames.length ? ['## Parts that somebody else may draw', '', table(['Screen', 'Frame'], frames), '', 'Check these on the real page.', ''] : []),
    ...(missed.length ? ['## Not measured', '', table(['Screen', 'Why'], missed.map((s) => [s.name, s.problem])), ''] : []),
    ...(notes.length ? ['## Notes', '', table(['Screen', 'Note'], notes), ''] : []),
  ].join('\n');
  console.log(report);
  if (args.out) {
    await mkdir(args.out, { recursive: true });
    await writeFile(join(args.out, 'fonts.md'), report);
    await writeFile(join(args.out, 'fonts.json'), JSON.stringify({ font: args.font, screens }, null, 2) + '\n');
  }
  return missed.length ? 1 : 0;
});
