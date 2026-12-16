import { describe, it, expect, afterEach } from '@jest/globals';
import {
  applyRequestMetadata,
  createRequestMetadata,
  getFunctionOwnerClientId,
  reserveRequestMetadata,
} from './request-metadata';

describe('getFunctionOwnerClientId', () => {
  afterEach(() => {
    delete process.env.FUNCTION_OWNER_CLIENT_ID;
  });

  it('is 0001a when FUNCTION_OWNER_CLIENT_ID is not set', () => {
    expect(getFunctionOwnerClientId()).toBe('0001a');
  });

  it('is the value of FUNCTION_OWNER_CLIENT_ID when set', () => {
    process.env.FUNCTION_OWNER_CLIENT_ID = '1234b';

    expect(getFunctionOwnerClientId()).toBe('1234b');
  });

  it('trims the value of FUNCTION_OWNER_CLIENT_ID', () => {
    process.env.FUNCTION_OWNER_CLIENT_ID = '  1234b ';

    expect(getFunctionOwnerClientId()).toBe('1234b');
  });

  it.each(['', '   '])('is 0001a when FUNCTION_OWNER_CLIENT_ID is blank (%j)', (value) => {
    process.env.FUNCTION_OWNER_CLIENT_ID = value;

    expect(getFunctionOwnerClientId()).toBe('0001a');
  });

  it('reads the given environment instead of process.env', () => {
    process.env.FUNCTION_OWNER_CLIENT_ID = '1234b';

    expect(getFunctionOwnerClientId({ FUNCTION_OWNER_CLIENT_ID: '9999z' })).toBe('9999z');
    expect(getFunctionOwnerClientId({})).toBe('0001a');
  });

  it('is the given fallback, instead of 0001a, when FUNCTION_OWNER_CLIENT_ID is not set or blank', () => {
    expect(getFunctionOwnerClientId({}, '0123a')).toBe('0123a');
    expect(getFunctionOwnerClientId({ FUNCTION_OWNER_CLIENT_ID: ' ' }, '0123a')).toBe('0123a');
    expect(getFunctionOwnerClientId({ FUNCTION_OWNER_CLIENT_ID: '1234b' }, '0123a')).toBe('1234b');
  });
});

describe('createRequestMetadata', () => {
  afterEach(() => {
    delete process.env.FUNCTION_OWNER_CLIENT_ID;
  });

  it('mocks the metadata Cells provides, with the function owner as client_id', () => {
    process.env.FUNCTION_OWNER_CLIENT_ID = '1234b';

    const metadata = createRequestMetadata();

    expect(metadata.client_id).toBe('1234b');
    expect(metadata.remote_addr).toBe('127.0.0.1');
    expect(metadata.server_protocol).toBe('HTTP/1.1');
    expect(metadata.request_id).toBe('0123456789abc');
    expect(metadata.ssl_cipher).toBeNull();
    expect(Object.keys(metadata)).toEqual(
      expect.arrayContaining([
        'function_id',
        'geoip_country_code',
        'remote_port',
        'virtualhost_id',
      ]),
    );
  });
});

describe('reserveRequestMetadata + applyRequestMetadata', () => {
  afterEach(() => {
    delete process.env.FUNCTION_OWNER_CLIENT_ID;
  });

  it('defines a frozen, read-only request.metadata with the mocked fields and the owner client_id', () => {
    const request = {} as { metadata?: Record<string, string | null> };

    reserveRequestMetadata(request);
    const metadata = applyRequestMetadata(request);

    expect(request.metadata).toBe(metadata);
    expect(metadata).toEqual(createRequestMetadata());
    expect(metadata.client_id).toBe('0001a');
    expect(Object.isFrozen(metadata)).toBe(true);
    expect(Object.getOwnPropertyDescriptor(request, 'metadata')).toMatchObject({
      writable: false,
      configurable: false,
      enumerable: false,
    });
  });

  // what the FirewallEventContext constructor of @aziontech/builder does with the request
  const defineMetadataLikeTheFirewallPolyfill = (request: object) =>
    Object.defineProperty(request, 'metadata', {
      value: Object.freeze({
        client_id: '0123a',
        request_id: 'from-polyfill',
        geoip_city: 'Porto Alegre',
      }),
      writable: false,
    });

  it('replaces the metadata the firewall polyfill defines without "configurable", keeping its fields', () => {
    process.env.FUNCTION_OWNER_CLIENT_ID = '1234b';
    const request = {} as { metadata?: Record<string, string | null> };

    reserveRequestMetadata(request);
    defineMetadataLikeTheFirewallPolyfill(request);
    const metadata = applyRequestMetadata(request);

    expect(metadata.client_id).toBe('1234b');
    expect(metadata.request_id).toBe('from-polyfill');
    expect(metadata.geoip_city).toBe('Porto Alegre');
    expect(metadata.remote_addr).toBe('127.0.0.1');
  });

  it('keeps the client_id the firewall polyfill gave the request when FUNCTION_OWNER_CLIENT_ID is not set', () => {
    const request = {} as { metadata?: Record<string, string | null> };

    reserveRequestMetadata(request);
    defineMetadataLikeTheFirewallPolyfill(request);

    expect(applyRequestMetadata(request).client_id).toBe('0123a');
  });

  it('cannot replace a request.metadata that was not reserved first', () => {
    const request = {};
    Object.defineProperty(request, 'metadata', { value: Object.freeze({ client_id: '0123a' }) });

    expect(() => applyRequestMetadata(request)).toThrow(TypeError);
  });
});
