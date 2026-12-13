/**
 * @jest-environment node
 *
 * The bundle scanners (PLAN Slice 0a AC5, AC6). Fixtures include real Hermes bytecode, since the
 * shipped JS bundle is .hbc, not plain JS.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/* eslint-disable @typescript-eslint/no-require-imports */
const secrets = require('../check-bundle-secrets');
const production = require('../check-production-bundle');
/* eslint-enable @typescript-eslint/no-require-imports */

const HERMESC = path.join(
  path.dirname(require.resolve('hermes-compiler/package.json')),
  'hermesc',
  process.platform === 'darwin' ? 'osx-bin' : 'linux64-bin',
  'hermesc',
);

// Fake values assembled at runtime so no key-shaped literal sits in this repo's own source.
const FAKE_ANTHROPIC = ['sk', 'ant', 'api03', 'A'.repeat(40)].join('-');
const FAKE_RC_SECRET = ['sk', 'b'.repeat(30)].join('_');
const E2E_MARKER = ['quranscroll', 'e2e-only-module'].join(':');

let dir: string;
const write = (name: string, contents: string | Buffer) => {
  fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
  fs.writeFileSync(path.join(dir, name), contents);
};
const hermesCompile = (name: string, js: string) => {
  const src = path.join(dir, `${name}.src.js`);
  fs.mkdirSync(path.dirname(src), { recursive: true });
  fs.writeFileSync(src, js);
  execFileSync(HERMESC, ['-emit-binary', '-out', path.join(dir, name), src]);
  fs.rmSync(src);
};
const run = (mod: { main: (argv: string[]) => number }) => {
  const spyErr = jest.spyOn(console, 'error').mockImplementation(() => {});
  const spyLog = jest.spyOn(console, 'log').mockImplementation(() => {});
  try {
    return { code: mod.main(['node', 'script', dir]), errors: spyErr.mock.calls.flat().join('\n') };
  } finally {
    spyErr.mockRestore();
    spyLog.mockRestore();
  }
};

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bundle-check-'));
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('check-bundle-secrets', () => {
  it('passes a clean bundle', () => {
    hermesCompile('entry.hbc', 'globalThis.greeting = "hello";');
    expect(run(secrets).code).toBe(0);
  });

  it('fails when a fake sk-ant- key reaches Hermes bytecode', () => {
    hermesCompile(
      '_expo/static/js/ios/entry.hbc',
      `globalThis.k = ${JSON.stringify(FAKE_ANTHROPIC)};`,
    );
    const { code, errors } = run(secrets);
    expect(code).toBe(1);
    expect(errors).toContain('Anthropic API key');
    expect(errors).not.toContain(FAKE_ANTHROPIC); // findings are redacted
  });

  it('fails on a key in a plain JS bundle and on a RevenueCat secret key', () => {
    write('entry.js', `var a="${FAKE_ANTHROPIC}";`);
    write('assets/config.json', `{"rc":"${FAKE_RC_SECRET}"}`);
    const { code, errors } = run(secrets);
    expect(code).toBe(1);
    expect(errors).toContain('RevenueCat/Stripe secret key');
  });

  it('finds a key packed directly after another string, as in a Hermes string table', () => {
    write('entry.hbc', Buffer.from(`createRenderMask${FAKE_ANTHROPIC}nextString`, 'latin1'));
    expect(run(secrets).code).toBe(1);
  });

  it('does not flag adjacent strings that only look like an OpenAI prefix (real false positive)', () => {
    write(
      'entry.hbc',
      Buffer.from('_createRenderMask-SK_SERVICE_UNAVAILABLE__sentry_xhr_v3__', 'latin1'),
    );
    expect(run(secrets).code).toBe(0);
  });

  it('does not flag RevenueCat public SDK keys', () => {
    write(
      'entry.js',
      'var ios="appl_AbCdEfGhIjKlMnOpQrStUvWxYz"; var and="goog_AbCdEfGhIjKlMnOpQrStUvW";',
    );
    expect(run(secrets).code).toBe(0);
  });

  it('exits 2 without a directory argument', () => {
    jest.spyOn(console, 'error').mockImplementationOnce(() => {});
    expect(secrets.main(['node', 'script'])).toBe(2);
  });
});

describe('check-production-bundle', () => {
  it('passes a bundle without e2e modules', () => {
    hermesCompile('entry.hbc', 'globalThis.x = 1;');
    expect(run(production).code).toBe(0);
  });

  it('fails when an e2e-only module is compiled into the bundle', () => {
    hermesCompile('entry.hbc', `globalThis.m = ${JSON.stringify(E2E_MARKER)};`);
    const { code, errors } = run(production);
    expect(code).toBe(1);
    expect(errors).toContain('entry.hbc');
  });
});
