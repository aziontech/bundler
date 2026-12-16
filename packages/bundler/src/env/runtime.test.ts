import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import runtime from './runtime';
import { BUNDLER } from '../constants';
import { WORKER_TEMPLATES } from '../commands/build/modules/worker/constants';

const writeArgs = (content: string) => {
  fs.mkdirSync('azion', { recursive: true });
  fs.writeFileSync('azion/args.json', content);
};

// the same wrapper the build generates for `export default { fetch(request, env, ctx) }` in dev
const esmFetchWorker = `
const handlers = { fetch: (request, env, ctx) => new Response(JSON.stringify(ctx.args)) };
${WORKER_TEMPLATES.fetchHandler(false)}`;

describe('runtime args', () => {
  let dir: string;
  let previousCwd: string;

  beforeEach(() => {
    // set by main.ts in the CLI, and read by the FetchEvent polyfill of @aziontech/builder
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (globalThis as any).bundler = { argsPath: BUNDLER.ARGS_PATH };
    previousCwd = process.cwd();
    dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'runtime-')));
    process.chdir(dir);
  });

  afterEach(() => {
    process.chdir(previousCwd);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('binds azion/args.json to ctx.args of a fetch(request, env, ctx) handler', async () => {
    writeArgs('{"apiUrl":"https://example.com"}');

    const response = await runtime(esmFetchWorker).dispatchFetch('http://localhost');

    expect(await response.json()).toEqual({ apiUrl: 'https://example.com' });
  });

  it('binds the file of --args-path to ctx.args', async () => {
    writeArgs('{"from":"default"}');
    fs.writeFileSync('other.json', '{"from":"other"}');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (globalThis as any).bundler.argsPath = 'other.json';

    const response = await runtime(esmFetchWorker).dispatchFetch('http://localhost');

    expect(await response.json()).toEqual({ from: 'other' });
  });

  it('binds an empty ctx.args when the project has no args.json', async () => {
    const response = await runtime(esmFetchWorker).dispatchFetch('http://localhost');

    expect(await response.json()).toEqual({});
  });

  it('reads the args again on every request', async () => {
    const vm = runtime(esmFetchWorker);

    writeArgs('{"v":1}');
    expect(await (await vm.dispatchFetch('http://localhost')).json()).toEqual({ v: 1 });

    writeArgs('{"v":2}');
    expect(await (await vm.dispatchFetch('http://localhost')).json()).toEqual({ v: 2 });
  });

  it('keeps event.args for the addEventListener("fetch") signature', async () => {
    writeArgs('{"legacy":true}');
    const code = `addEventListener('fetch', (event) => event.respondWith(new Response(JSON.stringify(event.args))));`;

    const response = await runtime(code).dispatchFetch('http://localhost');

    expect(await response.json()).toEqual({ legacy: true });
  });

  it('binds ctx.args of a firewall handler, which runs as a fetch event in dev', async () => {
    writeArgs('{"blocked":["1.1.1.1"]}');
    const code = `
const handlers = {
  firewall: (request, env, ctx) => ctx.respondWith(new Response(JSON.stringify(ctx.args))),
};
${WORKER_TEMPLATES.firewallHandler.replace("addEventListener('firewall'", "addEventListener('fetch'")}`;

    const response = await runtime(code, true).dispatchFetch('http://localhost');

    expect(await response.json()).toEqual({ blocked: ['1.1.1.1'] });
  });
});

// the same wrapper, for a handler that answers with the metadata of the request
const metadataFetchWorker = `
const handlers = { fetch: (request) => new Response(JSON.stringify(request.metadata)) };
${WORKER_TEMPLATES.fetchHandler(false)}`;

describe('runtime request metadata', () => {
  let dir: string;
  let previousCwd: string;

  beforeEach(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (globalThis as any).bundler = { argsPath: BUNDLER.ARGS_PATH };
    previousCwd = process.cwd();
    dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'runtime-')));
    process.chdir(dir);
  });

  afterEach(() => {
    delete process.env.FUNCTION_OWNER_CLIENT_ID;
    process.chdir(previousCwd);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('sets request.metadata.client_id to 0001a, the default function owner, of a fetch(request, env, ctx) handler', async () => {
    const response = await runtime(metadataFetchWorker).dispatchFetch('http://localhost');

    expect((await response.json()).client_id).toBe('0001a');
  });

  it('sets request.metadata.client_id to FUNCTION_OWNER_CLIENT_ID when the variable is set', async () => {
    process.env.FUNCTION_OWNER_CLIENT_ID = '1234b';

    const response = await runtime(metadataFetchWorker).dispatchFetch('http://localhost');

    expect((await response.json()).client_id).toBe('1234b');
  });

  it('gives a fetch handler the other metadata fields Cells provides, mocked', async () => {
    const response = await runtime(metadataFetchWorker).dispatchFetch('http://localhost');
    const metadata = await response.json();

    expect(metadata).toMatchObject({ remote_addr: '127.0.0.1', server_protocol: 'HTTP/1.1' });
    expect(Object.keys(metadata)).toEqual(
      expect.arrayContaining(['request_id', 'geoip_country_code', 'function_id', 'ssl_protocol']),
    );
  });

  it('exposes request.metadata read-only, as Cells does', async () => {
    const code = `
const handlers = {
  fetch: (request) => {
    const frozen = Object.isFrozen(request.metadata);
    // silently ignored outside strict mode, a TypeError in it
    try { request.metadata = { client_id: 'other' }; } catch {}
    try { request.metadata.client_id = 'other'; } catch {}
    return new Response(JSON.stringify({ frozen, client_id: request.metadata.client_id }));
  },
};
${WORKER_TEMPLATES.fetchHandler(false)}`;

    const response = await runtime(code).dispatchFetch('http://localhost');

    expect(await response.json()).toEqual({ frozen: true, client_id: '0001a' });
  });

  it('keeps event.request.metadata for the addEventListener("fetch") signature', async () => {
    process.env.FUNCTION_OWNER_CLIENT_ID = '1234b';
    const code = `addEventListener('fetch', (event) => event.respondWith(new Response(event.request.metadata.client_id)));`;

    const response = await runtime(code).dispatchFetch('http://localhost');

    expect(await response.text()).toBe('1234b');
  });

  // a firewall handler, which runs as a fetch event in dev, answering with the metadata of the request
  const metadataFirewallWorker = `
const handlers = {
  firewall: (request, env, ctx) => ctx.respondWith(new Response(JSON.stringify(request.metadata))),
};
${WORKER_TEMPLATES.firewallHandler.replace("addEventListener('firewall'", "addEventListener('fetch'")}`;

  it('sets the function owner client_id on the request of a firewall handler, keeping the fields its polyfill mocks', async () => {
    process.env.FUNCTION_OWNER_CLIENT_ID = '1234b';

    const response = await runtime(metadataFirewallWorker, true).dispatchFetch('http://localhost');
    const metadata = await response.json();

    expect(metadata.client_id).toBe('1234b');
    expect(metadata).toMatchObject({ request_id: '0123456789abc', remote_addr: '127.0.0.1' });
  });

  it('keeps the client_id the firewall polyfill gives (0123a) when FUNCTION_OWNER_CLIENT_ID is not set', async () => {
    const response = await runtime(metadataFirewallWorker, true).dispatchFetch('http://localhost');

    expect((await response.json()).client_id).toBe('0123a');
  });

  it('reads FUNCTION_OWNER_CLIENT_ID again on every request', async () => {
    const vm = runtime(metadataFetchWorker);

    expect((await (await vm.dispatchFetch('http://localhost')).json()).client_id).toBe('0001a');

    process.env.FUNCTION_OWNER_CLIENT_ID = '1234b';
    expect((await (await vm.dispatchFetch('http://localhost')).json()).client_id).toBe('1234b');
  });
});
