import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - react preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'react/reactjs-boilerplate',
      preset: 'react',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('Learn React');
    expect(html).toContain('<p>Edit <code>src/App.js</code> and save to reload.</p>');
    expect(title).toBe('React App');
  });

  test('Should return the "/favicon.ico" asset', async () => {
    await app.request.get('/favicon.ico').expect(200).expect('Content-Type', /image/);
  });
});
