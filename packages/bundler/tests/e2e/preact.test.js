import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - preact preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'preact/preact-boilerplate-js',
      preset: 'preact',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('Get Started building Vite-powered Preact Apps');
    expect(title).toBe('Vite + Preact');
  });

  test('Should return the "/vite.svg" asset', async () => {
    await app.request
      .get('/vite.svg')
      .expect(200)
      .expect('Content-Type', /image\/svg\+xml/);
  });
});
