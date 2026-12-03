import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - vue preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'vue/vue3-vite-static',
      preset: 'vue',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('You did it!');
    expect(title).toBe('Vite App');
  });

  test('Should render the "/about" route', async () => {
    const { html, title } = await app.visit('/about');
    expect(html).toContain('This is an about page');
    expect(title).toBe('Vite App');
  });

  test('Should return the "/favicon.ico" asset', async () => {
    await app.request.get('/favicon.ico').expect(200).expect('Content-Type', /image/);
  });
});
