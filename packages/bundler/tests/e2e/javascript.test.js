import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - javascript preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'javascript/hello-world',
      preset: 'javascript',
      install: false,
      entry: 'index.js',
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
      .expect('Content-Type', /text\/plain/);
    expect(response.text).toContain('Hello World!');
  });
});
