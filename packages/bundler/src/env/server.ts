/**
 * @deprecated Legacy module that needs refactoring.
 * This module handles local development server functionality
 * and should be restructured to improve file watching, port management,
 * and server initialization.
 */
import net from 'net';
import { debug } from '../utils';
import { feedback } from '@aziontech/utils/node';

import chokidar from 'chokidar';
import runtime from './runtime';

import { buildCommand } from '../commands/build';
import { runServer } from 'edge-runtime';
import fs from 'fs/promises';
import { basename, relative } from 'path';
import { DOCS_MESSAGE } from '../constants';
import { isLateEventOfRebuild } from './rebuild-guard';
import { isIgnoredByWatcher } from './watch-ignore';
import { getStorage, type AzionConfig, type AzionFunction } from '@aziontech/config';
let currentServer: Awaited<ReturnType<typeof runServer>>;
let isChangeHandlerRunning = false;
/** Quiet time after the last file change before the dev server rebuilds. */
const REBUILD_DEBOUNCE_MS = 300;
let rebuildTimer: ReturnType<typeof setTimeout> | undefined;
/** When the last build (the first one or a rebuild) finished, in ms. See isLateEventOfRebuild. */
let lastBuildFinishedAt = 0;

interface ServerOptions {
  skipFrameworkBuild: boolean;
  functionName?: string;
  configVersion?: string | number;
  configFile?: string;
}
// kept for the rebuilds triggered by file changes, which do not receive the CLI options again
let serverOptions: ServerOptions = { skipFrameworkBuild: false };

/**
 * Check and change AddEventListener event
 */
const checkAndChangeAddEventListener = (
  eventTarget: string,
  newEvent: string,
  code: string,
  replaceCode = true,
) => {
  let codeChanged = code;
  const eventRegex = new RegExp(`addEventListener\\((['"]?)${eventTarget}\\1,`, 'g');
  const firewallFunctionRegex = /firewall:\s*\(event\)\s*=>\s*{/g;
  const firewallFunction = !!code.match(firewallFunctionRegex);
  const firewallEventTypeRegex = /eventType\s*=\s*['"]firewall['"];/g;

  const matchEvent = !!code.match(eventRegex);
  if ((replaceCode && matchEvent) || firewallFunction) {
    codeChanged = code.replace(eventRegex, `addEventListener("${newEvent}",`);
    if (firewallFunction) {
      codeChanged = codeChanged.replace(firewallEventTypeRegex, "eventType = 'fetch';");
    }
  }
  return { matchEvent: matchEvent || firewallFunction, codeChanged };
};

/**
 * Checks if a port is in use by trying to connect to it.
 */
function checkPortAvailability(port: number) {
  return new Promise((resolve) => {
    const client = new net.Socket();
    client.setTimeout(1000); // Timeout for the connection attempt

    client.on('connect', () => {
      client.destroy(); // Destroy the socket after successful connection
      resolve(true); // Port is in use
    });

    client.on('timeout', () => {
      client.destroy();
      resolve(false); // Timeout likely means the port is not in use
    });

    client.on('error', (err) => {
      client.destroy();
      if ((err as Error).message.includes('ECONNREFUSED')) {
        resolve(false); // Connection refused means the port is not in use
      } else {
        resolve(true); // Assume port is in use if there's an error
      }
    });

    client.connect(port, '127.0.0.1');
  });
}

/**
 * Reads the content of a worker file
 */
async function readWorkerFile(filePath: string): Promise<string> {
  try {
    await fs.access(filePath);
    return await fs.readFile(filePath, 'utf8');
  } catch (error) {
    if ((error as Error).message.includes('ENOENT')) {
      const defaultWorkerName = basename(filePath);
      // eslint-disable-next-line preserve-caught-error -- message is a more actionable diagnostic than the original ENOENT
      throw new Error(
        `Server entry file "${defaultWorkerName}" not found. Please specify your entry point using "azion dev <path>" or create the default handler file.${DOCS_MESSAGE}`,
      );
    }
    // eslint-disable-next-line preserve-caught-error -- message already embeds the original error
    throw new Error(`Error reading file ${filePath}: ${(error as Error).message}${DOCS_MESSAGE}`);
  }
}

/**
 * Initialize and run the server with the given port and worker code.
 */
async function initializeServer(port: number, workerCode: string) {
  // Check if the code is a Firewall event and change it to a Fetch event
  // This is required at this point because the VM used for the local runtime
  // server does not support any other type of event than "fetch".
  const { matchEvent: isFirewallEvent, codeChanged } =
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    checkAndChangeAddEventListener('firewall', 'fetch', workerCode) as any;
  // Use the changed code if it's a Firewall event
  const initialCode = isFirewallEvent ? codeChanged : workerCode;

  const execution = runtime(initialCode, isFirewallEvent);
  return runServer({ port, host: '0.0.0.0', runtime: execution });
}

// Helper function to set current bucket name globally
function setCurrentBucketName(
  runtimeFunction?: AzionFunction,
  config?: AzionConfig,
): { bucketName: string; prefix: string } {
  // TODO: change to multiple storage support
  const storage = config && getStorage(config);
  const bucketName = runtimeFunction?.bindings?.storage?.bucket || storage?.bucket || '';
  const prefix = runtimeFunction?.bindings?.storage?.prefix || storage?.prefix || '';

  return { bucketName, prefix };
}

// Helper function to find entry path for a function
function findEntryPathForFunction(
  entries: Record<string, string>,
  functionName: string,
  targetFunctionPath: string,
): string {
  const entryPath = Object.keys(entries).find((key) => {
    const normalizedKey = key.replace(/\.dev$/, '').replace(/\.edge\//, '');
    return targetFunctionPath.replace(/\.js$/, '').endsWith(normalizedKey);
  });

  if (!entryPath) {
    throw new Error(`Entry path not found for function "${functionName}"`);
  }

  return entryPath;
}

// Helper function to normalize path extension
function normalizePathExtension(path: string): string {
  return path.endsWith('.js') ? path : `${path}.js`;
}

// Return type for defineCurrentFunction
interface CurrentFunctionResult {
  name?: string;
  bucket: string;
  prefix: string;
  path: string;
}

function defineCurrentFunction(
  entries: Record<string, string>,
  config: AzionConfig,
  functionName?: string,
): CurrentFunctionResult {
  // Validate inputs
  if (!entries || Object.keys(entries).length === 0) {
    throw new Error('No entries provided');
  }

  // Handle specific function case
  if (functionName) {
    const targetFunction = config.functions?.find((f) => f.name === functionName);

    if (!targetFunction) {
      throw new Error(`Function "${functionName}" not found in edge functions configuration`);
    }

    const entryPath = findEntryPathForFunction(entries, functionName, targetFunction.path);
    const bucketName = setCurrentBucketName(targetFunction, config);

    return {
      name: targetFunction.name,
      bucket: bucketName.bucketName,
      prefix: bucketName.prefix,
      path: normalizePathExtension(entryPath),
    };
  }

  // Handle default case (first entry)
  const entryPath = Object.keys(entries)[0];
  const defaultFunction = config.functions?.[0];
  const bucketName = setCurrentBucketName(defaultFunction, config);

  return {
    name: defaultFunction?.name,
    bucket: bucketName.bucketName,
    prefix: bucketName.prefix,
    path: normalizePathExtension(entryPath),
  };
}

/**
 * Handle server operations: start, restart.
 */
async function manageServer(workerPath: string | null, port: number) {
  const { skipFrameworkBuild, functionName, configVersion, configFile } = serverOptions;
  try {
    if (currentServer) {
      await currentServer.close();
    }

    const {
      setup: { entry },
      config,
    } = await buildCommand({
      production: false,
      skipFrameworkBuild,
      configVersion,
      configFile,
    });

    let workerCode;
    try {
      const {
        path: finalPath,
        bucket,
        prefix,
      } = defineCurrentFunction(entry, config, functionName);

      // TODO: temp set globalThis
      // this is a temporary solution to pass the storage name and prefix to the runtime
      // future set on env fetch attributes
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (globalThis as any).AZION_BUCKET_NAME = bucket;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (globalThis as any).AZION_BUCKET_PREFIX = prefix;

      workerCode = await readWorkerFile(finalPath);
    } catch (error) {
      feedback.server.error((error as Error).message);
      debug.error(`Error reading worker file: ${error}`);
      process.exit(1);
    }

    try {
      currentServer = await initializeServer(port, workerCode);
      feedback.server.success(
        `Function running on port 0.0.0.0:${port}, url: http://localhost:${port}`,
      );
    } catch (error) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      if ((error as any).message.includes('EADDRINUSE')) {
        await manageServer(workerPath, port + 1);
      } else {
        throw error;
      }
    }
  } catch (error) {
    feedback.server.error(
      `${error instanceof Error ? error.message : String(error)}${DOCS_MESSAGE}`,
    );
    debug.error(`Server management error: ${error}`);
    process.exit(1);
  } finally {
    lastBuildFinishedAt = Date.now();
    isChangeHandlerRunning = false;
  }
}

/**
 * Rebuild and restart the server after a change.
 */
async function rebuild(workerPath: string | null, port: number) {
  if (isChangeHandlerRunning) return;

  isChangeHandlerRunning = true;

  try {
    feedback.build.info('Rebuilding with the new changes...');
    await manageServer(workerPath, port);
  } catch (error) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (debug as any).error(`Build or server restart failed: ${error}`);
  } finally {
    isChangeHandlerRunning = false;
  }
}

/**
 * Handle file changes and prevent concurrent execution.
 *
 * The rebuild waits until the changes stop for REBUILD_DEBOUNCE_MS. A framework build rewrites its whole output
 * folder (e.g. `astro build` empties and refills dist/): rebuilding on the first event would read that folder
 * half written, with the entry file missing.
 */
async function handleFileChange(path: string, workerPath: string | null, port: number) {
  if (isChangeHandlerRunning) return;

  if (isIgnoredByWatcher(path)) return;

  // a change the last rebuild made, which the watcher only reports now
  const modifiedAt = await fs.stat(path).then(
    (stats) => Math.max(stats.mtimeMs, stats.ctimeMs),
    () => null,
  );
  if (isLateEventOfRebuild({ now: Date.now(), rebuildFinishedAt: lastBuildFinishedAt, modifiedAt }))
    return;

  // the stat above is asynchronous: a rebuild may have started meanwhile
  if (isChangeHandlerRunning) return;

  if (rebuildTimer) clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(() => {
    rebuildTimer = undefined;
    void rebuild(workerPath, port);
  }, REBUILD_DEBOUNCE_MS);
}

/**
 * Entry point function to start the server and watch for file changes.
 */
async function startServer(
  workerPath: string | null,
  port: number,
  skipFrameworkBuild = false,
  functionName?: string,
  configVersion?: string | number,
  configFile?: string,
) {
  serverOptions = { skipFrameworkBuild, functionName, configVersion, configFile };
  const IsPortInUse = await checkPortAvailability(port);
  if (IsPortInUse) {
    feedback.server.error(`Port ${port} is in use. Please choose another port.`);
    process.exit(1);
  }
  await manageServer(workerPath, port);

  // a config file outside the project directory is not covered by the './' watch
  const isConfigFileOutsideCwd = configFile && relative(process.cwd(), configFile).startsWith('..');
  const watcher = chokidar.watch(isConfigFileOutsideCwd ? ['./', configFile] : './', {
    persistent: true,
    ignoreInitial: true, // Ignore the initial add events
    depth: 99,
    // never open watchers in node_modules and the folders the bundler writes: see isIgnoredByWatcher
    ignored: isIgnoredByWatcher,
  });

  const handleUserFileChange = (path: string) => {
    void handleFileChange(path, workerPath, port);
  };

  watcher
    .on('add', handleUserFileChange)
    .on('change', handleUserFileChange)
    .on('unlink', handleUserFileChange)
    .on('addDir', handleUserFileChange)
    .on('unlinkDir', handleUserFileChange)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .on('error', (error) => (debug as any).error(`Watcher error: ${error}`))
    .on('ready', () => feedback.server.info('Initial scan complete. Ready for changes.'));
}

export default startServer;
