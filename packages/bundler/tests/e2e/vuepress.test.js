import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - vuepress preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'vuepress/vuepress-boilerplate',
      preset: 'vuepress',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('A VuePress project');
    expect(title).toContain('VuePress Boilerplate');
  });

  test('Should render the "/get-started.html" route', async () => {
    const { html } = await app.visit('/get-started.html');
    expect(html).toContain('Get Started');
  });
});
