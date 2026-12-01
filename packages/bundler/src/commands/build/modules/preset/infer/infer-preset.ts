import * as presets from '@aziontech/presets';
import { join } from 'path';
import fs from 'fs';
import { extname } from 'path';
import frameworks from '../frameworks';

const TANSTACK_START_PACKAGES = [
  '@tanstack/react-start',
  '@tanstack/solid-start',
  '@tanstack/vue-start',
];
const VITE_CONFIG_FILES = [
  'vite.config.ts',
  'vite.config.js',
  'vite.config.mts',
  'vite.config.mjs',
];

const hasPreset = (name: string) =>
  Object.values(presets).some((preset) => preset.metadata?.name === name);

/**
 * @netlify/framework-info does not know TanStack Start (it reports plain "vite"), so it is detected here
 * from the dependencies. A project that builds through the Nitro Vite plugin keeps the "nitro" preset.
 */
export function inferTanStackStart(projectDir: string): string | undefined {
  const packageJsonPath = join(projectDir, 'package.json');
  if (!fs.existsSync(packageJsonPath)) return undefined;

  let pkg: { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
  try {
    pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
  } catch {
    return undefined;
  }
  const deps = { ...pkg.dependencies, ...pkg.devDependencies };
  if (!TANSTACK_START_PACKAGES.some((name) => name in deps)) return undefined;

  const viteConfig = VITE_CONFIG_FILES.map((file) => join(projectDir, file)).find((file) =>
    fs.existsSync(file),
  );
  const usesNitro = viteConfig
    ? /from\s+['"]nitro\/vite['"]/.test(fs.readFileSync(viteConfig, 'utf-8'))
    : false;
  const preset = usesNitro ? 'nitro' : 'tanstack-start';

  return hasPreset(preset) ? preset : undefined;
}

/**
 * Infers the appropriate preset based on project structure and dependencies.
 * First tries to detect the framework using @netlify/framework-info.
 * If a matching preset is found for the framework, returns its ID.
 * Otherwise, checks for TypeScript configuration or files.
 * Falls back to JavaScript preset if no specific technology is detected.
 *
 * @returns Promise<string> The inferred preset name
 */

export async function inferPreset(): Promise<string> {
  try {
    const tanstackStart = inferTanStackStart(process.cwd());
    if (tanstackStart) return tanstackStart;

    // Try framework detection with @netlify/framework-info
    const detectedFramework = await frameworks.listFrameworks({
      projectDir: process.cwd(),
    });

    if (detectedFramework[0]?.id) {
      if (hasPreset(detectedFramework[0].id)) return detectedFramework[0].id;
    }

    // Check for TypeScript
    const tsConfigPath = join(process.cwd(), 'tsconfig.json');
    const tsConfigExists = fs.existsSync(tsConfigPath);

    if (tsConfigExists) return 'typescript';

    const files = fs.readdirSync(process.cwd());

    const hasTypeScriptFiles = files.some((file) => ['.ts', '.tsx'].includes(extname(file)));
    if (hasTypeScriptFiles) return 'typescript';

    return 'javascript';
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (error) {
    return 'javascript';
  }
}

export default { inferPreset };
