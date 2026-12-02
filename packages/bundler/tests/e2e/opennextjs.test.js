import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - opennextjs preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'opennextjs/nextjs-boilerplate',
      preset: 'opennextjs',
      env: { OPEN_NEXTJS_NO_INTERACTIVE_PROMPT: 'true' },
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('Looking for a starting point');
    expect(title).toBe('Create Next App');
  });
});
