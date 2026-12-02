import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - svelte preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'svelte/sveltekit-boilerplate',
      preset: 'svelte',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('SvelteKit app');
    expect(html).toContain('try editing');
    expect(title).toBe('Home');
  });

  test('Should return the "/favicon.svg" asset', async () => {
    await app.request
      .get('/favicon.svg')
      .expect(200)
      .expect('Content-Type', /image\/svg/);
  });
});
