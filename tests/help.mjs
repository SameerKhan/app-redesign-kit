import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const skill = resolve(import.meta.dirname, '../plugins/app-redesign/skills/app-redesign');
export const demo = join(skill, 'demo');
export const temp = () => mkdtempSync(join(tmpdir(), 'app-redesign-test-'));

/** Runs a script of the skill and gives { code, out }. */
export function script(name, args, options = {}) {
  const run = spawnSync(process.execPath, [join(options.from ?? join(skill, 'scripts'), name), ...args], { encoding: 'utf8', cwd: options.cwd });
  return { code: run.status, out: run.stdout + run.stderr };
}

/** The same, but this process stays awake (needed when the test itself is the web server). */
export function scriptAsync(name, args) {
  return new Promise((done) => {
    const run = spawn(process.execPath, [join(skill, 'scripts', name), ...args]);
    let out = '';
    run.stdout.on('data', (d) => { out += d; });
    run.stderr.on('data', (d) => { out += d; });
    run.on('close', (code) => done({ code, out }));
  });
}

export function startDemo() {
  return new Promise((done, fail) => {
    const server = spawn(process.execPath, [join(demo, 'serve.mjs'), '0']);
    server.stdout.once('data', (d) => done({ base: String(d).match(/http:\/\/localhost:\d+/)[0], stop: () => server.kill() }));
    server.once('exit', () => fail(new Error('the demo app did not start')));
  });
}
