import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - hexo preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'hexo/hexo-boilerplate',
      preset: 'hexo',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('Hello World');
    expect(title).toBe('Welcome to Hexo Boilerplate');
  });
});
