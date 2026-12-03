import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - docusaurus preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'docusaurus/docusaurus-boilerplate-js',
      preset: 'docusaurus',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('Dinosaurs are cool');
    expect(title).toContain('My Site');
  });

  test('Should render the "/docs/intro" route', async () => {
    const { html } = await app.visit('/docs/intro');
    expect(html).toContain('Docusaurus in less than 5 minutes');
  });
});
