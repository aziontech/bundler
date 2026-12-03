import { exec } from '@aziontech/utils/node';

const START_TIMEOUT = 60 * 1000;
const CHECK_INTERVAL = 1000;

/**
 * Wait for the bundler server to answer. The container ports are published to the host, so the check is
 * done from the host, instead of spawning a "docker exec" for every attempt.
 * @param {string} url - server url, as seen from the host
 * @returns {Promise<string>} resolves when the server answers, rejects when it does not in 60s
 */
async function waitForBundlerServer(url) {
  const endTime = Date.now() + START_TIMEOUT;

  while (Date.now() < endTime) {
    try {
      // Any HTTP answer means the server is up, the status is checked by the tests. The route is served by the
      // function under test, which can take a while to answer (e.g. the timers sample waits 2s), so an attempt
      // is not aborted before the deadline: aborting it would make a slow handler never look "up".
      // A redirect is not followed: it is already an answer of the server, and following it could reach a
      // target that is not up (or is not the server under test) and make a running server look down.
      await fetch(url, {
        redirect: 'manual',
        signal: AbortSignal.timeout(Math.max(endTime - Date.now(), 1)),
      });
      return 'Running';
    } catch {
      await new Promise((resolve) => {
        setTimeout(resolve, CHECK_INTERVAL);
      });
    }
  }

  throw new Error(`Bundler server did not start in ${START_TIMEOUT / 1000}s: ${url}`);
}

/**
 * Get a port from an available ports list
 * @returns {number} - the port
 */
function getContainerPort() {
  const port = globalThis.dockerAvailablePorts.pop();

  return port;
}

/**
 * Run a command in a docker container
 * @param {string} command - command to exec
 * @param {string} path - run the command in this path
 * @param {boolean} inBackground - is a command to run in background?
 * @param {string} container - containe to exec
 * @param {string} logPrefix - log prefix to use in vulcan logs
 * @param {Object} env - environment variables to pass to the container
 */
async function execCommandInContainer(
  command,
  path = '/',
  inBackground = false,
  container = 'test',
  logPrefix = 'E2E test',
  env = {},
) {
  const envFlags = Object.entries(env)
    .map(([key, value]) => `-e ${key}=${value}`)
    .join(' ');

  const dockerCmd = `docker exec ${envFlags} -w ${path} ${container}`;
  const dockerBkgCmd = dockerCmd.replace('-w', '-d -w');

  await exec(`${inBackground ? dockerBkgCmd : dockerCmd} ${command}`, logPrefix);
}

export { waitForBundlerServer, execCommandInContainer, getContainerPort };
