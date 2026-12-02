# Tests

End-to-end tests build a real project with the bundler and call its dev server. They run inside the
docker containers of `docker-compose.yml` (`test` and a `verdaccio` registry that receives the bundler
under test).

```bash
pnpm test:e2e          # one project per preset (tests/e2e)
pnpm test:nodejs-apis  # Node.js APIs (tests/nodejs-apis)
```

## Where the projects come from

- **`tests/e2e`**: one test per preset, each one on a template of
  [aziontech/azion-samples](https://github.com/aziontech/azion-samples/tree/dev/templates) (the same
  templates `azion init` delivers). `tests/scripts/setup-e2e-env.sh` checks the repository out and links
  its templates folder at `/templates`, which is the only path the tests know. Where it comes from is set
  in `docker-compose.yml`, and can be overridden in the shell or in a `.env` file next to it, with no code
  change: `TEMPLATES_REPO`, `TEMPLATES_REF` (pinned to a commit, so changes in the templates do not break the
  tests by surprise, bump it on purpose), `TEMPLATES_DIR` (default `templates`) and `SAMPLES_DIR` (default `samples`). The template and sample
  names in the tests must exist in the new repository. When any of these changes, the next `e2e:start`
  fetches the templates again (the bundler is not reinstalled), and a failed fetch stops the start with an
  error. The repository url is never printed, so it can hold credentials for a private repository.
- **`tests/nodejs-apis`**: the `samples/nodejs-apis` folder of the same repository, linked at `/samples`
  (`SAMPLES_DIR`, default `samples`). They are not templates, so `azion init` does not deliver them.

`azion init` is not used because it only picks the template through interactive prompts (preset and
template), it has no flag for it, and it clones the `dev` branch without a pin.

Each test copies its source to `/projects/<name>` in the container (`tests/utils/project-initializer.js`),
installs, builds and starts `dev`, and removes the copy at the end (`tests/utils/project-stop.js`).
`tests/utils/e2e-project.js` wraps this with the HTTP client and the browser.

## Preset to template

| Preset       | Template (in `TEMPLATES_DIR`)             |
| ------------ | ---------------------------------------- |
| angular      | `angular/angular-boilerplate`            |
| astro        | `astro/astro-boilerplate`                |
| docusaurus   | `docusaurus/docusaurus-boilerplate-js`   |
| eleventy     | `eleventy/eleventy-static`               |
| gatsby       | `gatsby/gatsby-boilerplate`              |
| hexo         | `hexo/hexo-boilerplate`                  |
| html         | `html/simple-html`                       |
| hugo         | `hugo/hugo-static`                       |
| jekyll       | `jekyll/jekyll-blog`                     |
| next         | `nextjs/nextjs-static-boilerplate-14`    |
| nuxt         | `nuxt/nuxt-commerce`                     |
| opennextjs   | `opennextjs/nextjs-boilerplate`          |
| preact       | `preact/preact-boilerplate-js`           |
| qwik         | `qwik/qwik-boilerplate`                  |
| react        | `react/reactjs-boilerplate`              |
| stencil      | `stencil/stencil-app-boilerplate`        |
| svelte       | `svelte/sveltekit-boilerplate`           |
| vitepress    | `vitepress/vitepress-boilerplate-js`     |
| vue          | `vue/vue3-vite-static`                   |
| vuepress     | `vuepress/vuepress-boilerplate`          |
| javascript   | `javascript/hello-world`                 |
| typescript   | `typescript/simple-ts-router`            |

Presets without a test: `emscripten` and `rustwasm` (they need their toolchains in the image).

## Adding an e2e test

One test file per preset, in `tests/e2e/<preset>.test.js`.

1. **Pick the template.** Find one for the preset in
   [azion-samples](https://github.com/aziontech/azion-samples/tree/dev/templates) (`templates/<group>/<name>`).
   Its `info.json` has the `preset` to build with, and the `extras` (env vars `azion init` asks for).
2. **If the template does not build** in the container (no TTY, Alpine, fresh install without lockfile), fix
   it in azion-samples with a PR and bump `TEMPLATES_REF` in `docker-compose.yml` to the merged commit.
   Do not work around it in the test. `afterInstall` exists for the time between the PR and the bump, and
   must be removed with the bump.
3. **Write the test.** Copy a similar one, for example `tests/e2e/html.test.js`, and change the template, the
   preset and the assertions:

   ```js
   import { startProject, TIMEOUT } from '../utils/e2e-project.js';

   describe('E2E - react preset', () => {
     let app;

     beforeAll(async () => {
       app = await startProject({ template: 'react/reactjs-boilerplate', preset: 'react' });
     }, TIMEOUT);

     afterAll(async () => {
       await app?.stop();
     }, TIMEOUT);

     test('Should render the "/" route', async () => {
       const { html, title } = await app.visit('/'); // opens the route in the browser
       expect(html).toContain('Learn React');
       expect(title).toBe('React App');
     });

     test('Should return the "/favicon.ico" asset', async () => {
       await app.request.get('/favicon.ico').expect(200).expect('Content-Type', /image/); // supertest
     });
   });
   ```

4. **Add it to the table** of this file.

`startProject` accepts these options:

| Option         | Default | What it does                                                                                       |
| -------------- | ------- | -------------------------------------------------------------------------------------------------- |
| `template`     |         | Template path in `TEMPLATES_DIR`, e.g. `react/reactjs-boilerplate`                                 |
| `sample`       |         | Path in `SAMPLES_DIR` of the same repository (instead of `template`), e.g. `nodejs-apis/path`      |
| `preset`       |         | Bundler preset to build (`--preset`)                                                               |
| `install`      | `true`  | Run `pnpm install`. Use `false` when the project has no dependencies                               |
| `installArgs`  | `''`    | Extra arguments for `pnpm install`, e.g. `--ignore-scripts`                                        |
| `entry`        | `null`  | Entry file (`--entry`), for the `javascript` and `typescript` presets                              |
| `firewall`     | `false` | Build and run with `--firewall`                                                                    |
| `env`          | `{}`    | Environment variables for the build, e.g. `{ OPEN_NEXTJS_NO_INTERACTIVE_PROMPT: 'true' }`         |
| `dotenv`       | `null`  | Variables written to the project `.env` before the install. Use the `extras` of the `info.json`   |
| `afterInstall` | `[]`    | Commands run in the project after the install (temporary workarounds, see step 2)                  |
| `browser`      | `true`  | Open a puppeteer page. Use `false` for tests that only call the server (`app.page` is `null`)      |
| `blockExternal`| `false` | The page only reaches the local server. Not for apps that call an external API from the browser   |

Tips:

- Assert on what the template renders (title, a heading), not on all of its content: the templates change on
  their own. Prefer a few stable markers over long texts.
- `app.visit(route)` waits for the network to be idle, which client-rendered templates (React, Vue, ...)
  need. For a server-only answer (`javascript`, `typescript` presets, assets), use `app.request` with
  `browser: false`.
- Each `test()` has 60s (`testTimeout` in `jest-e2e.config.js`). Install, build and the server start run in
  `beforeAll`, which has `TIMEOUT` (10 min).
- Each `startProject` takes a port from 3000-3050, the range published by `docker-compose.yml`.
- A template that calls a service on the internet (e.g. nuxt-commerce and Shopify) makes the test depend on
  the network. Say so in a comment.

### Node.js API tests

`tests/nodejs-apis` work the same way but use a `sample`, a folder with an `index.js` in
`samples/nodejs-apis/<api>` of azion-samples (add a new API there first, then bump `TEMPLATES_REF`):

```js
project = await projectInitializer({
  sample: 'nodejs-apis/path',
  preset: 'javascript',
  port: getContainerPort(),
  install: false,
  entry: 'index.js',
});
```

## Investigating a failure

```bash
# keep the failed projects in the container (/projects/<name>) instead of removing them
E2E_KEEP_PROJECTS=true NODE_OPTIONS='--experimental-vm-modules' pnpm exec jest --runInBand \
  --config=./jest-e2e.config.js tests/e2e/react.test.js

docker exec -it test sh
cd /projects/<name>
B="npx --yes --min-release-age=0 --registry=http://verdaccio:4873 @aziontech/bundler@latest"
$B build --preset <preset>      # the build output is also in the jest log
$B dev -p 3000 --skip-framework-build   # in the foreground, to see the server logs
```

The `dev` server runs in the background, so its output goes to `/tmp/bundler-dev-<port>.log` in the
container. When the server does not start in 60s, the last 60 lines of this log are printed in the jest
output. The log is not removed by `projectStop`, so it can also be read afterwards:

```bash
docker exec test sh -c 'ls /tmp/bundler-dev-*.log; tail -n 60 /tmp/bundler-dev-3050.log'
```

The summary of a full run is in `e2e_results.json` (`failureMessages` of each test). Run a single test
file as above instead of `test:e2e`: the latter stops the containers when it ends.
