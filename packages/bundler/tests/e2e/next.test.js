import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - next preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'nextjs/nextjs-static-boilerplate-14',
      preset: 'next',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('Get started by editing');
    expect(title).toBe('Create Next App');
  });

  test('Should return the "/next.svg" asset', async () => {
    await app.request
      .get('/next.svg')
      .expect(200)
      .expect('Content-Type', /image\/svg/);
  });
});
