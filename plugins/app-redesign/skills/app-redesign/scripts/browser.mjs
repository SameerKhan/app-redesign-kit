// Shared by shots.mjs and fonts.mjs: reads the list of states and opens one of them in Chromium.
// The browser may only talk to the address in the list, plus hosts the person allowed there.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export class Stop extends Error {}
/** Nothing answers at all, so trying the other states makes no sense. */
export class NobodyHome extends Stop {}

/** A problem the person can fix ends as one plain line, a bug keeps its stack. */
export async function run(main) {
  try {
    process.exitCode = await main();
  } catch (error) {
    console.error(error instanceof Stop ? `Stopped: ${error.message}` : error);
    process.exitCode = 1;
  }
}

export function readArgs(argv, { flags = [], values = [], lists = [] }) {
  const out = Object.fromEntries(lists.map((name) => [name, []]));
  for (let i = 0; i < argv.length; i++) {
    const name = argv[i].replace(/^--/, '');
    if (!argv[i].startsWith('--') || ![...flags, ...values, ...lists].includes(name)) {
      throw new Stop(`I don't know "${argv[i]}". Options: ${[...flags, ...values, ...lists].map((n) => '--' + n).join(' ')}`);
    }
    if (flags.includes(name)) { out[name] = true; continue; }
    const value = argv[++i];
    if (value === undefined || value.startsWith('--')) throw new Stop(`--${name} needs a value after it.`);
    if (lists.includes(name)) out[name].push(value);
    else out[name] = value;
  }
  return out;
}

const INSTALL = `Playwright drives the browser, and it isn't ready here. These two lines put it in redesign/tools, so your app's own packages stay as they are:

  npm install --prefix redesign/tools playwright
  npx --prefix redesign/tools playwright install chromium

If you have Google Chrome, you can skip the second line and add --chrome to the command.`;

async function loadPlaywright() {
  const here = dirname(fileURLToPath(import.meta.url));
  for (const folder of [process.cwd(), resolve('redesign/tools'), here]) {
    const require = createRequire(join(folder, 'x.js'));
    for (const name of ['playwright', '@playwright/test', 'playwright-core']) {
      let file;
      try { file = require.resolve(name); } catch { continue; }
      const found = await import(pathToFileURL(file));
      return found.chromium ?? found.default.chromium;
    }
  }
  throw new Stop(INSTALL);
}

const STEPS = ['click', 'hover', 'fill', 'select', 'press', 'scroll', 'waitFor', 'wait'];
const isLocal = (host) => host === 'localhost' || host.endsWith('.localhost') || /^127\./.test(host) || host === '[::1]';

/** Reads and checks the list. `look` turns on one of the switches described in it. */
export async function readStates(file, { base, look, only, size } = {}) {
  if (!file) throw new Stop('Say which list to use: --states redesign/states.json');
  let list;
  try {
    list = JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    throw new Stop(error.code === 'ENOENT' ? `There is no file ${file}.` : `${file} is not valid JSON: ${error.message}`);
  }
  let origin;
  try { origin = new URL(base ?? list.base); } catch { throw new Stop('"base" must be the address of your app, like http://localhost:3000'); }
  if (!/^https?:$/.test(origin.protocol)) throw new Stop('"base" must start with http:// or https://');

  const switchOn = look === undefined ? {} : list.looks?.[look];
  if (!switchOn) throw new Stop(`There is no look "${look}" in ${file}.`);

  const sizes = Object.entries(list.sizes ?? { desktop: [1440, 900] }).filter(([name]) => !size || name === size);
  if (!sizes.length) throw new Stop(`There is no size "${size}" in ${file}.`);
  for (const [name, wh] of sizes) {
    if (!/^[\w-]+$/.test(name) || !Array.isArray(wh) || wh.length !== 2 || !wh.every((n) => Number.isInteger(n) && n >= 200 && n <= 8000)) {
      throw new Stop(`Size "${name}" must look like "desktop": [1440, 900].`);
    }
  }

  if (!Array.isArray(list.states) || !list.states.length) throw new Stop(`${file} has no "states".`);
  const names = new Set();
  const states = list.states.map((raw) => {
    const state = { ...raw, ...(look && raw.looks?.[look]) };
    if (!/^[a-z0-9][a-z0-9-]*$/i.test(state.name ?? '')) throw new Stop(`State name "${state.name}" may only have letters, numbers and dashes, like "orders-empty".`);
    if (names.has(state.name)) throw new Stop(`Two states are called "${state.name}".`);
    names.add(state.name);
    let url;
    try { url = new URL((base ?? list.base).replace(/\/$/, '') + (state.path ?? '/')); } catch { /* below */ }
    if (!url || url.origin !== origin.origin) throw new Stop(`The path of "${state.name}" must start with / and stay inside ${origin.origin}`);
    for (const [k, v] of new URLSearchParams(switchOn.query ?? '')) url.searchParams.set(k, v);
    for (const step of state.steps ?? []) {
      const kinds = Object.keys(step);
      if (kinds.length !== 1 || !STEPS.includes(kinds[0])) throw new Stop(`"${state.name}" has a step I can't read: ${JSON.stringify(step)}. Steps: ${STEPS.join(', ')}`);
    }
    if (state.steps?.length && !isLocal(origin.hostname) && list.testCopy !== true) {
      throw new Stop(`"${state.name}" clicks on ${origin.host}, which isn't this computer. If a person confirmed that it's a test copy without real customers, write "testCopy": true in ${file}.`);
    }
    return { ...state, url: url.href };
  });
  const wanted = only?.length ? states.filter((s) => only.includes(s.name)) : states;
  const missing = (only ?? []).filter((name) => !names.has(name));
  if (missing.length) throw new Stop(`Not in the list: ${missing.join(', ')}`);

  const allow = [origin.hostname, ...(list.allow ?? [])];
  const badHost = allow.find((host) => typeof host !== 'string' || !/^[\w.[\]:-]+$/.test(host));
  if (badHost !== undefined) throw new Stop(`"allow" takes plain host names, like "fonts.gstatic.com". Not: ${badHost}`);
  return { origin, switchOn, sizes, states: wanted, allow, signedIn: list.signedIn, locale: list.locale };
}

export async function openBrowser(list, { chrome } = {}) {
  const chromium = await loadPlaywright();
  try {
    return await chromium.launch({
      channel: chrome ? 'chrome' : undefined,
      // Second lock beside the one in openState: every other host name leads nowhere, redirects too.
      args: [`--host-resolver-rules=MAP * ~NOTFOUND , ${list.allow.map((h) => `EXCLUDE ${h}`).join(' , ')}`],
    });
  } catch (error) {
    if (/Executable doesn't exist|is not found at/.test(error.message)) throw new Stop(INSTALL);
    throw error;
  }
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

async function doStep(page, step) {
  const [[kind, value]] = Object.entries(step);
  const first = (selector) => page.locator(selector).locator('visible=true').first();
  if (kind === 'click') return first(value).click();
  if (kind === 'hover') return first(value).hover();
  if (kind === 'fill') return first(value[0]).fill(value[1]);
  if (kind === 'select') return first(value[0]).selectOption(value[1]);
  if (kind === 'press') return page.keyboard.press(value);
  if (kind === 'scroll') return first(value).scrollIntoViewIfNeeded();
  if (kind === 'waitFor') return first(value).waitFor();
  return sleep(value);
}

/** Opens one state and gives { page, notes, close }. Throws a Stop when it isn't the state it should be. */
export async function openState(browser, list, state, [width, height], { scale = 1, slow } = {}) {
  const signedIn = state.signedIn ?? list.signedIn;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    reducedMotion: 'reduce',
    serviceWorkers: 'block',
    locale: list.locale,
    storageState: signedIn,
  }).catch((error) => { throw new Stop(`Can't use the sign-in file ${signedIn}: ${error.message.split('\n')[0]}`); });
  const close = () => context.close();
  const notes = [];
  const blocked = new Set();
  const delay = slow ?? state.slow ?? 0;
  try {
    context.setDefaultTimeout(10_000);
    if (list.switchOn.cookies) {
      await context.addCookies(Object.entries(list.switchOn.cookies).map(([name, value]) => ({ name, value: String(value), url: list.origin.origin })));
    }
    if (list.switchOn.localStorage) {
      await context.addInitScript(([origin, items]) => {
        if (location.origin === origin) for (const [k, v] of Object.entries(items)) localStorage.setItem(k, v);
      }, [list.origin.origin, list.switchOn.localStorage]);
    }
    await context.route('**/*', async (route) => {
      const host = new URL(route.request().url()).hostname;
      if (!list.allow.includes(host)) {
        blocked.add(host);
        return route.abort();
      }
      if (delay && ['xhr', 'fetch'].includes(route.request().resourceType())) await sleep(delay);
      return route.continue().catch(() => {}); // the page may be closed by now
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => notes.push(`error in the page: ${error.message.split('\n')[0]}`));

    let answer;
    try {
      answer = await page.goto(state.url, { waitUntil: 'load', timeout: 30_000 });
    } catch (error) {
      if (/ERR_CONNECTION_REFUSED|ERR_NAME_NOT_RESOLVED/.test(error.message)) throw new NobodyHome(`Nothing answers at ${list.origin.origin}. Is the app running?`);
      throw new Stop(`the page didn't open: ${error.message.split('\n')[0]}`);
    }
    if (answer && answer.status() >= 400) throw new Stop(`the app answered with error ${answer.status()}`);
    const quiet = async () => {
      if (delay) return;
      await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => notes.push('still loading after 5 seconds'));
    };
    await quiet();
    for (const step of state.steps ?? []) {
      await doStep(page, step).catch((error) => { throw new Stop(`step ${JSON.stringify(step)} didn't work: ${error.message.split('\n')[0]}`); });
    }
    if (state.steps?.length) await quiet();
    if (state.expect) {
      await page.getByText(state.expect).locator('visible=true').first().waitFor()
        .catch(() => { throw new Stop(`"${state.expect}" isn't on the screen, so this isn't the right state`); });
    }
    await page.evaluate(() => document.fonts.ready.then(() => {}));
    await sleep(300);

    const empty = await page.evaluate(() => !document.body.innerText.trim() && !document.querySelector('img, svg, canvas, video, iframe'));
    if (empty && !delay) throw new Stop('the page is blank');
    if (empty) notes.push('blank while loading');
    if (blocked.size) notes.push(`blocked other hosts: ${[...blocked].join(', ')}`);
    return { page, context, notes, close };
  } catch (error) {
    await close();
    if (error instanceof Stop && blocked.size) error.message += ` (blocked other hosts: ${[...blocked].join(', ')})`;
    throw error;
  }
}
