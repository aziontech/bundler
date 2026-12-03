import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - nuxt preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'nuxt/nuxt-commerce',
      preset: 'nuxt',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('See products');
    expect(title).toBe('Nuxt Commerce - Nuxt Commerce');
  });

  test('Should render the "/about" route', async () => {
    const { html } = await app.visit('/about');
    expect(html).toContain('Nuxt UI');
    expect(html).toContain('Hybrid rendering');
  });

  test('Should return the "/logo.svg" asset', async () => {
    await app.request
      .get('/logo.svg')
      .expect(200)
      .expect('Content-Type', /image\/svg/);
  });
});
