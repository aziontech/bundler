import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - hugo preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'hugo/hugo-static',
      preset: 'hugo',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('Recent Posts');
    expect(title).toBe('My New Hugo Site');
  });

  test('Should render the "/posts/my-first-post/" route', async () => {
    const { html, title } = await app.visit('/posts/my-first-post/');
    expect(html).toContain('Introduction');
    expect(title).toBe('My First Post | My New Hugo Site');
  });
});
