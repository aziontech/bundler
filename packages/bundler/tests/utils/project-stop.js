import { feedback } from '@aziontech/utils/node';
import { execCommandInContainer } from './docker-env-actions.js';

/**
 * Stop the bundler server of a project and remove the project from the test container.
 * With E2E_KEEP_PROJECTS=true the project is kept in /projects, to investigate a failure.
 * @param {import('./project-initializer.js').Project} project - project returned by projectInitializer
 */
async function projectStop(project) {
  if (!project) return;

  const keep = process.env.E2E_KEEP_PROJECTS === 'true';

  feedback.info(`[${project.name}] Stopping Bundler local server ...`);
  // "[d]ev" keeps pkill from matching the command line of this very shell. The project is a copy of its
  // source, so removing it also removes build outputs and node_modules
  await execCommandInContainer(
    `sh -c 'pkill -9 -f "[d]ev -p ${project.port}"; ${keep ? 'true' : `rm -rf ${project.path}`}'`,
  );
  feedback.info(
    keep ? `[${project.name}] Kept in ${project.path}` : `[${project.name}] Cleaned up! ✅`,
  );
}

export default projectStop;
