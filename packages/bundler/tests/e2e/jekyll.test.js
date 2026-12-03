import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - jekyll preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'jekyll/jekyll-blog',
      preset: 'jekyll',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('Welcome to Jekyll!');
    expect(title).toContain('Your awesome title');
  });
});
