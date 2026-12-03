import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - qwik preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'qwik/qwik-boilerplate',
      preset: 'qwik',
      installArgs: '--ignore-scripts',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { title } = await app.visit('/');
    expect(title).toBe('Welcome to Qwik');
  });

  test('Should return the "/favicon.svg" asset', async () => {
    await app.request
      .get('/favicon.svg')
      .expect(200)
      .expect('Content-Type', /image\/svg\+xml/);
  });
});
