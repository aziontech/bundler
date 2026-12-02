import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - html preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'html/simple-html',
      preset: 'html',
      install: false,
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('<h1>Simple HTML');
    expect(title).toBe('Simple HTML');
  });

  test('Should render the "/more-html-files/" route', async () => {
    const { html, title } = await app.visit('/more-html-files/');
    expect(html).toContain('Subfolder for other HTML files');
    expect(title).toBe('More HTML Files');
  });

  test('Should return the "/misc/img/azion.svg" asset', async () => {
    await app.request
      .get('/misc/img/azion.svg')
      .expect(200)
      .expect('Content-Type', /image\/svg\+xml/);
  });
});
