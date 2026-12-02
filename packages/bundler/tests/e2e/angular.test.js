import { startProject, TIMEOUT } from '../utils/e2e-project.js';

describe('E2E - angular preset', () => {
  let app;

  beforeAll(async () => {
    app = await startProject({
      template: 'angular/angular-boilerplate',
      preset: 'angular',
    });
  }, TIMEOUT);

  afterAll(async () => {
    await app?.stop();
  }, TIMEOUT);

  test('Should render the "/" route', async () => {
    const { html, title } = await app.visit('/');
    expect(html).toContain('<app-root');
    expect(title).toBe('AngularBoilerplate');
  });

  test('Should return the "/favicon.ico" asset', async () => {
    await app.request.get('/favicon.ico').expect(200).expect('Content-Type', /image/);
  });
});
