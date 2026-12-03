import { feedback } from '@aziontech/utils/node';
import projectStop from './project-stop.js';
import { waitForBundlerServer, execCommandInContainer } from './docker-env-actions.js';

// Where setup-e2e-env.sh links the templates folder of the repository set in TEMPLATES_* (docker-compose.yml).
const TEMPLATES_DIR = '/templates';
// Where setup-e2e-env.sh links the samples folder of the same repository (SAMPLES_DIR), for scenarios that are
// not a template, e.g. the Node.js APIs.
const SAMPLES_DIR = '/samples';
// Every test works on its own copy, so a source is never modified.
const PROJECTS_DIR = '/projects';
// Output of the bundler dev server. Outside the project, which the dev server watches
const devLogPath = (port) => `/tmp/bundler-dev-${port}.log`;

// Some projects have a .npmrc with "min-release-age", which makes npm (11+) skip versions published in
// the last days. The bundler under test was just published in verdaccio, and a new @aziontech/* release
// is also recent, so npx fails with ENOVERSIONS or ETARGET. min-release-age-exclude does not apply to the
// package npx runs, so the wait is turned off for this command. The project dependencies are not affected,
// they are installed by pnpm.
const BUNDLER_CMD =
  'npx --yes --min-release-age=0 --registry=http://verdaccio:4873 @aziontech/bundler@latest';

/**
 * @typedef {Object} Project
 * @property {string} name - project name (also its folder name)
 * @property {string} path - project path in the container
 * @property {number} port - port used by the bundler dev server
 * @property {string} url - base url of the bundler dev server, as seen from the host
 */

/**
 * Create a project in the test container, build it and start the bundler dev server.
 *
 * The project is copied from a template of the templates repository (aziontech/azion-samples by default,
 * the same templates used by "azion init") or, for what is not a template (e.g. the Node.js APIs), from a
 * sample of the same repository.
 * `azion init` is not used here because it only selects the template through interactive prompts.
 * @param {Object} options
 * @param {string} [options.template] - template path in the templates repository (e.g. "react/reactjs-boilerplate")
 * @param {string} [options.sample] - sample path in SAMPLES_DIR of the templates repository (e.g. "nodejs-apis/path")
 * @param {string} options.preset - bundler preset to build
 * @param {number} options.port - port to use in bundler server
 * @param {boolean} [options.install=true] - dependencies need to be installed?
 * @param {string} [options.installArgs] - additional arguments for pnpm install
 * @param {string} [options.entry] - entry point file
 * @param {boolean} [options.firewall=false] - is firewall project
 * @param {Object} [options.env] - environment variables to pass to the build command
 * @param {Object} [options.dotenv] - variables written to the project .env file before the build
 * @param {string[]} [options.afterInstall] - commands to run in the project after the install, to work around
 *   what a template misses in a non-interactive environment. Say why where it is used
 * @returns {Promise<Project>} the project, to be passed to projectStop
 */
async function projectInitializer({
  template,
  sample,
  preset,
  port,
  install = true,
  installArgs = '',
  entry = null,
  firewall = false,
  env = {},
  dotenv = null,
  afterInstall = [],
}) {
  if (!template === !sample) {
    throw new Error('projectInitializer needs exactly one of "template" or "sample"');
  }

  const source = template ? `${TEMPLATES_DIR}/${template}` : `${SAMPLES_DIR}/${sample}`;
  const name = (template || sample).split('/').pop();
  const projectPath = `${PROJECTS_DIR}/${name}`;
  const project = { name, path: projectPath, port, url: `http://127.0.0.1:${port}` };

  try {
    feedback.info(`[${name}] Creating the project from ${source} ...`);
    await execCommandInContainer(
      `sh -c 'rm -rf ${projectPath} && mkdir -p ${PROJECTS_DIR} && cp -r ${source} ${projectPath}'`,
    );

    if (dotenv) {
      const content = Object.entries(dotenv)
        .map(([key, value]) => `${key}=${value}`)
        .join('\\n');
      await execCommandInContainer(`sh -c 'printf "${content}\\n" > .env'`, projectPath);
    }

    if (install) {
      feedback.info(`[${name}] Installing project dependencies ...`);
      await execCommandInContainer(
        `pnpm install --no-engine-strict ${installArgs}`.trim(),
        projectPath,
      );
    }

    for (const command of afterInstall) {
      feedback.info(`[${name}] Running "${command}" ...`);
      await execCommandInContainer(command, projectPath);
    }

    const buildFlags = [`--preset ${preset}`, firewall && '--firewall', entry && `--entry ${entry}`]
      .filter(Boolean)
      .join(' ');

    feedback.info(`[${name}] Building the project ...`);
    await execCommandInContainer(
      `${BUNDLER_CMD} build ${buildFlags}`,
      projectPath,
      false,
      'test',
      'E2E test',
      env,
    );

    feedback.info(`[${name}] Starting Bundler local server ...`);
    // the server runs in the background, so its output goes to a file to be shown if it does not start
    const devCmd =
      `${BUNDLER_CMD} dev -p ${port} ${firewall ? '--firewall' : ''} --skip-framework-build`.trim();
    await execCommandInContainer(`sh -c '${devCmd} > ${devLogPath(port)} 2>&1'`, projectPath, true);

    await waitForBundlerServer(project.url);

    feedback.info(`[${name}] Bundler local server started!`);
  } catch (error) {
    // best effort: the log of the server tells why it did not start
    await execCommandInContainer(`sh -c 'tail -n 60 ${devLogPath(port)}'`, projectPath).catch(
      () => {},
    );
    // the caller has no handle on the project yet, so it would never be stopped
    await projectStop(project);
    throw error;
  }

  return project;
}

export default projectInitializer;
