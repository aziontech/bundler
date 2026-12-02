import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - gatsby preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'gatsby/gatsby-boilerplate',
      preset: 'gatsby',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { title } = await app.visit('/');
    expect(title).toBe('Home Page');
  });
});
