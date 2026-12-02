import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - stencil preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'stencil/stencil-app-boilerplate',
      preset: 'stencil',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('Welcome to the Stencil App Starter');
    expect(title).toBe('Stencil Starter App');
  });

  test('Should return the "/assets/icon/icon.png" asset', async () => {
    await app.request
      .get('/assets/icon/icon.png')
      .expect(200)
      .expect('Content-Type', /image\/png/);
  });
});
