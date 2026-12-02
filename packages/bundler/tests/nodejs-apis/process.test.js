import supertest from 'supertest';
import { expect } from '@jest/globals';
import projectInitializer from '../utils/project-initializer.js';
import projectStop from '../utils/project-stop.js';
import { getContainerPort } from '../utils/docker-env-actions.js';

// timeout in minutes
const TIMEOUT = 1 * 60 * 3000;

let serverPort;
let localhostBaseUrl;
let project;

describe('Node.js APIs - process', () => {
  let request;

  beforeAll(async () => {
    serverPort = getContainerPort();
    localhostBaseUrl = `http://0.0.0.0:${serverPort}`;

    request = supertest(localhostBaseUrl);

    project = await projectInitializer({
      sample: 'nodejs-apis/process',
      preset: 'javascript',
      port: serverPort,
      install: false,
      entry: 'index.js',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await projectStop(project);
  }, TIMEOUT);

  test('should request the "/" route and get a 200 status code', async () => {
    const response = await request.get('/');
    expect(response.status).toEqual(200);
    expect(response.headers['content-type']).toMatch(/text/);
    expect(response.text).toEqual(expect.stringContaining('NODE_ENV: '));
  });
});
