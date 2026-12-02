import supertest from 'supertest';
import puppeteer from 'puppeteer';
import projectInitializer from './project-initializer.js';
import projectStop from './project-stop.js';
import { getContainerPort } from './docker-env-actions.js';

// Time limit for the beforeAll/afterAll hooks: install, framework build and server start
export const TIMEOUT = 10 * 60 * 1000;

/**
 * @typedef {Object} E2EProject
 * @property {import('./project-initializer.js').Project} project
 * @property {import('supertest').Agent} request - HTTP client of the bundler server
 * @property {import('puppeteer').Page|null} page - browser page (null when options.browser is false)
 * @property {(route: string) => Promise<{html: string, title: string}>} visit - open a route in the browser
 * @property {string} baseUrl - bundler server url, as seen from the host
 * @property {() => Promise<void>} stop - close the browser, stop the server and remove the project
 */

/**
 * Create a project in the test container, start the bundler server and, optionally, a browser.
 * Receives the same options as projectInitializer (the port is picked here), plus:
 * @param {Object} options
 * @param {boolean} [options.browser=true] - open a puppeteer page
 * @param {boolean} [options.blockExternal=false] - the page only reaches the local server. Use it for a template
 *   that embeds an external resource the page load would wait for. Do not use it when the app itself calls
 *   an external API from the browser: blocked, the request fails and the app can render its error page
 * @returns {Promise<E2EProject>}
 */
export async function startProject({
  browser: withBrowser = true,
  blockExternal = false,
  ...options
}) {
  const port = getContainerPort();
  let project;
  let browser;

  try {
    project = await projectInitializer({ ...options, port });

    if (withBrowser) {
      browser = await puppeteer.launch({
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
        headless: 'new',
      });
    }

    const page = browser ? await browser.newPage() : null;

    if (page && blockExternal) {
      await page.setRequestInterception(true);
      page.on('request', (pageRequest) => {
        const isLocal =
          pageRequest.url().startsWith(project.url) ||
          /^(data|blob|about):/.test(pageRequest.url());
        if (isLocal) pageRequest.continue();
        else pageRequest.abort();
      });
    }

    return {
      project,
      request: supertest(project.url),
      page,
      visit: async (route) => {
        // networkidle0: client-rendered templates (React, Vue, ...) only have content after their scripts run
        await page.goto(`${project.url}${route}`, { waitUntil: 'networkidle0' });
        return { html: await page.content(), title: await page.title() };
      },
      baseUrl: project.url,
      stop: async () => {
        await browser?.close();
        await projectStop(project);
      },
    };
  } catch (error) {
    // afterAll still runs when beforeAll fails, but it has no handle to clean up what was started
    await browser?.close();
    await projectStop(project);
    throw error;
  }
}
