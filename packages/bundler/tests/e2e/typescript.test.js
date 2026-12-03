import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - typescript preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'typescript/simple-ts-router',
      preset: 'typescript',
      entry: 'index.ts',
      browser: false,
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should answer the "/" route', async () => {
    const response = await app.request
      .get('/')
      .expect(200)
      .expect('Content-Type', /text\/html/);
    expect(response.text).toContain('Azion Edge');
  });
});
