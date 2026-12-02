import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - eleventy preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'eleventy/eleventy-static',
      preset: 'eleventy',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('Latest');
    expect(title).toBe('Eleventy Base Blog v8');
  });

  test('Should render the "/about/" route', async () => {
    const { html } = await app.visit('/about/');
    expect(html).toContain('I am a person that writes stuff');
  });
});
