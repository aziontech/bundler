import { REQUEST_METADATA } from '../constants';

export type RequestMetadata = Record<string, string | null>;

/**
 * Client id of the function owner, the Azion account the function belongs to, which Cells sets in
 * `request.metadata.client_id`. Taken from FUNCTION_OWNER_CLIENT_ID in the environment of the bundler process
 * (not from the .env files of the project, which are the env vars of the function). When the variable is not
 * set or blank, the `fallback` is used: the client id the event polyfill already gave the request, if any,
 * otherwise 0001a.
 */
export function getFunctionOwnerClientId(
  env: NodeJS.ProcessEnv = process.env,
  fallback: string = REQUEST_METADATA.DEFAULT_OWNER_CLIENT_ID,
): string {
  const value = env[REQUEST_METADATA.OWNER_CLIENT_ID_ENV]?.trim();
  return value || fallback;
}

/**
 * The request metadata Nginx hands to Cells with each request, mocked for the local runtime. Same fields as the
 * firewall event polyfill of @aziontech/builder, so a fetch handler sees the same `request.metadata` a firewall
 * one does, with the function owner as `client_id`.
 */
export function createRequestMetadata(): RequestMetadata {
  return {
    client_fingerprint: 'client',
    client_id: getFunctionOwnerClientId(),
    configuration_id: '123',
    edge_connector_id: '-',
    function_id: '456',
    geoip_asn: '14061',
    geoip_city: 'Clifton',
    geoip_city_continent_code: 'NA',
    geoip_city_country_code: 'US',
    geoip_city_country_name: 'United States',
    geoip_continent_code: 'NA',
    geoip_country_code: 'US',
    geoip_country_name: 'United States',
    geoip_region: 'NJ',
    geoip_region_name: 'New Jersey',
    http_ssl_ja4: 'ja4',
    remote_addr: '127.0.0.1',
    remote_port: '33440',
    remote_user: null,
    request_id: '0123456789abc',
    server_fingerprint: 'ja4',
    server_fingerprint_ja4h: 'ja4h',
    server_protocol: 'HTTP/1.1',
    solution_id: '123',
    ssl_cipher: null,
    ssl_protocol: null,
    virtualhost_id: '789',
  };
}

/**
 * Reserves `request.metadata` before the event polyfill of @aziontech/builder runs, so that applyRequestMetadata
 * can still replace it afterwards. The firewall polyfill defines the property in its constructor, frozen and with
 * its own `client_id`, without a `configurable` attribute: redefining this placeholder keeps the `configurable`
 * it has (true), where a fresh definition would get the default (false) and could never be replaced.
 */
export function reserveRequestMetadata(request: object): void {
  Object.defineProperty(request, 'metadata', {
    value: {},
    writable: true,
    configurable: true,
    enumerable: false,
  });
}

/**
 * Defines the final, frozen `request.metadata`: the fields the event polyfill already set (the firewall one mocks
 * them) win over the local mock. Precedence of `client_id`: FUNCTION_OWNER_CLIENT_ID when set, then the client id
 * the polyfill gave the request (the firewall one does), then 0001a (what a fetch handler gets, as its polyfill
 * sets no metadata). Call after the event was created.
 */
export function applyRequestMetadata(request: object): RequestMetadata {
  const current: RequestMetadata = (request as { metadata?: RequestMetadata }).metadata ?? {};
  const metadata: RequestMetadata = Object.freeze({
    ...createRequestMetadata(),
    ...current,
    client_id: getFunctionOwnerClientId(process.env, current.client_id ?? undefined),
  });

  Object.defineProperty(request, 'metadata', {
    value: metadata,
    writable: false,
    configurable: false,
    enumerable: false,
  });

  return metadata;
}
