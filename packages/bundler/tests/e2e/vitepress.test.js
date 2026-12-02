import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - vitepress preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'vitepress/vitepress-boilerplate-js',
      preset: 'vitepress',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('A VitePress site');
    expect(title).toContain('VitePress Boilerplate');
  });

  test('Should render the "/markdown-examples.html" route', async () => {
    const { html } = await app.visit('/markdown-examples.html');
    expect(html).toContain('Markdown Extension Examples');
  });
});
