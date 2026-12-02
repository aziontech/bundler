import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - astro preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'astro/astro-boilerplate',
      preset: 'astro',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('Welcome to Astro');
    expect(title).toBe('Welcome to Astro.');
  });

  test('Should return the "/favicon.svg" asset', async () => {
    await app.request
      .get('/favicon.svg')
      .expect(200)
      .expect('Content-Type', /image\/svg/);
  });
});
