<p align="center">
  <img src="assets/logo.png" alt="Azion Bundler Logo" width="200"/>
</p>

# Azion Bundler - Built for Builders of the Edge

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE.md)
[![GitHub Stars](https://img.shields.io/github/stars/aziontech/bundler.svg)](https://github.com/aziontech/bundler/stargazers)

Azion Bundler is a powerful tool designed to build and adapt projects for edge computing. It handles module resolution and applies necessary polyfills through [unjs/unenv](https://github.com/unjs/unenv) while providing an abstraction layer over popular bundlers like esbuild and webpack. The tool includes a local development environment for testing and debugging, and processes Infrastructure as Code (IaC) through its manifest system.

## Table of Contents

- [Azion Bundler - Built for Builders of the Edge](#azion-bundler---built-for-builders-of-the-edge)
  - [Table of Contents](#table-of-contents)
  - [Quick Installation](#quick-installation)
  - [Getting Started for Development](#getting-started-for-development)
  - [Using](#using)
  - [Commands](#commands)
    - [`build`](#build)
    - [`dev`](#dev)
    - [`config`](#config)
    - [`presets`](#presets)
    - [`store`](#store)
    - [`manifest`](#manifest)
    - [`telemetry`](#telemetry)
  - [Configuration](#configuration)
  - [Build Process Flow](#build-process-flow)
  - [Documentation](#documentation)
  - [Supported Features](#supported-features)
  - [Contributing](#contributing)
  - [License](#license)

## Quick Installation

For those who just want to use Azion Bundler in their project without contributing to the development, you can install it directly from npm.

```shell
npm install @aziontech/bundler
```

or if you prefer yarn:

```shell
yarn add @aziontech/bundler
```

## Getting Started for Development

Follow these steps to start using Azion Bundler:

1. Clone the repository: Clone the Azion Bundler repository from GitHub to your local machine.

   ```shell
   git clone https://github.com/aziontech/bundler.git
   ```

2. Installation: Navigate to the cloned Azion Bundler directory and install the required dependencies.

   ```shell
   cd bundler
   pnpm install
   ```

3. Install the Azion Bundler CLI globally, which allows you to use it as a command-line tool from anywhere in your system.

   ```shell
   pnpm install -g
   ```

   This command sets up the necessary project structure and configuration files for Azion Bundler.

4. Start developing: Once the project is set up, you can start developing your JavaScript applications or frameworks using the power of Bundler.

## Using

See some examples below:

- Build a JavaScript/Node project (back-end)

  ```shell
  azbundler build
  ```

- Build a TypeScript/Node (back-end)

  ```shell
  azbundler build --preset typescript
  ```

- Build a Next.js project

  ```shell
  azbundler build --preset next
  ```

- Build Astro.js project

  ```shell
  azbundler build --preset astro
  ```

- Test your project locally (after build)

  ```shell
  azbundler dev
  ```

## Commands

The Azion Bundler CLI provides several commands to help you manage your edge applications:

> ⚠️ \*Deprecation Notice:
> Support for the webpack bundler will be discontinued in future releases. While it is still available for now, new features, fixes, and improvements will be focused exclusively on esbuild. We recommend migrating to esbuild as soon as possible to ensure compatibility and better performance in upcoming versions.

### `build`

Builds your project for edge deployment.

```shell
azbundler build [options]

Options:
  -e, --entry <entries...>  Code entrypoint (default: ./main.js or ./main.ts)
  -p, --preset <type>       Preset of build target (e.g., vue, next, javascript)
  --polyfills [boolean]     Use node polyfills in build (default: true)
  -w, --worker [boolean]    Indicates that the constructed code inserts its own worker expression (default: false)
  -d, --dev                 Build in development mode (default: false)
  -x, --experimental        Enable experimental features (default: false)
  --skip-framework-build    Do not run the framework build; reuse the output of a previous one, e.g. dist (default: false)
  --config-version <version>  Config (Azion API) version: 3, 4 or 6. Overrides the `version` field of azion.config (default: 4)
  --config-file <path>      Path to the azion.config file to use (default: azion.config.* found in the current directory)
  --only-generate-config    Build only generate azion.config (default: false)
  --telemetry [format]      Enable telemetry output (console, json, html or both; defaults to both)
  --alias-env               Rewrite env var names to a per-project prefix to avoid cross-project naming collisions (default: false)
```

#### Config version

The bundler can target the Azion API v3 or v4 config. The version is resolved in this order:

1. `--config-version` (also available on `dev`, `manifest` and `presets config`)
2. the `version` field of your `azion.config`
3. the default, `4`

If you already use the v3 config, add `version: 3` to your `azion.config` (or pass `--config-version 3`). When there is no `azion.config`, the generated one is created from the preset for the resolved version and declares `version` explicitly. Using the flag and a different `version` in `azion.config` is an error.

```bash
azbundler build --preset react --config-version 3
azbundler presets config react --config-version 3
```

#### Config file

By default the bundler looks for `azion.config.*` in the current directory. Use `--config-file` to point to another file, for example one per environment. It is available on `build`, `dev`, `manifest`, `config` and `presets config`.

```bash
azbundler build --config-file ./azion.staging.config.ts
azbundler dev --config-file ./azion.staging.config.ts
azbundler config read -a --config-file ./azion.staging.config.ts
```

Relative paths are resolved from the current directory. If the file does not exist the command fails, it does not fall back to the default `azion.config`. The bundler never generates an `azion.config` when `--config-file` is used. In `dev`, changes to the given file rebuild the project, even when it is outside the project directory. On `manifest`, `-e/--entry` takes precedence over `--config-file`, and the `transform` action ignores it. On `config`, `create` and `delete` need a `.js`, `.mjs`, `.cjs` or `.ts` file.

### `dev`

Starts a local development environment.

```shell
azbundler dev [entry] [options]

Arguments:
  entry                    Specify the entry file (default: .edge/worker.dev.js)

Options:
  -p, --port <port>        Specify the port (default: "3333")
  -x, --experimental       Enable experimental features (default: false)
  --skip-framework-build   Do not run the framework build; reuse the output of a previous one, e.g. dist (default: false)
  --function-name <name>   Specify the function name
  --config-version <version>  Config (Azion API) version: 3, 4 or 6. Overrides the `version` field of azion.config (default: 4)
  --config-file <path>     Path to the azion.config file to use (default: azion.config.* found in the current directory)
  --args-path <path>       Path to the args JSON file bound to ctx.args (event.args) of the function (default: azion/args.json)
```

#### Function args

The local runtime gives the function the same args a deployed one receives: `ctx.args` in `fetch(request, env, ctx)` and `firewall(request, env, ctx)`, and `event.args` in `addEventListener`. They come from `azion/args.json`, or from the file given to `--args-path` (relative to the current directory).

```bash
azbundler dev --args-path ./config/args.staging.json
```

The file is read on every request, so editing it needs no restart. When the file does not exist the args are `{}`, as on a deploy of a project without args. When it is not a JSON object the args are `{}` too, and a warning is shown. A change to the args file does not rebuild the project.

#### Request metadata

The local runtime also gives the function the `request.metadata` a deployed one receives from Cells (`remote_addr`, `geoip_*`, `request_id`, ...), with mocked values, in `fetch(request, env, ctx)`, `firewall(request, env, ctx)` and `event.request` of `addEventListener`. `request.metadata.client_id` is the client id of the function owner. When the `FUNCTION_OWNER_CLIENT_ID` environment variable of the bundler process is set (and not blank), it is its value, for fetch and firewall handlers alike. Otherwise a fetch handler gets `0001a`, and a firewall handler keeps the id its polyfill already provides (`0123a`).

```bash
FUNCTION_OWNER_CLIENT_ID=1234b azbundler dev
```

The variable is read on every request. It is not read from the `.env` files of the project, which hold the environment variables of the function itself.

### `config`

Manages Azion configuration settings with CRUD operations.

```shell
azbundler config <command> [options]

Commands:
  create                        Create a new configuration property
  read                          Read configuration properties
  update                        Update existing configuration properties
  delete                        Delete configuration properties
  replace                       Replace a placeholder value across the configuration

Options:
  -k, --key <key...>            Property key (e.g., build.preset or applications[0].name)
  -v, --value <value...>        Value to be set (for create/update/replace commands)
  -a, --all                     Read or delete entire configuration (for read/delete commands)
  -r, --replacements <replacements>  JSON string of key-value pairs for replacement

Examples:
  $ azbundler config create -k "build.preset" -v "typescript"
  $ azbundler config read -a
  $ azbundler config read -k "build.preset"
  $ azbundler config update -k "build.preset" -v "vue"
  $ azbundler config delete -a
  $ azbundler config delete -k "build.preset"
  $ azbundler config replace -k '$EDGE_FUNCTION_NAME' -v "my-func"
```

### `presets`

Manages presets for Azion projects.

```shell
azbundler presets <command> [preset]

Commands:
  ls                  List all available presets
  config              Get Azion configuration file for a specific preset

Arguments:
  preset              Preset name (required for config command)

Examples:
  $ azbundler presets ls
  $ azbundler presets config react
  $ azbundler presets config next
```

### `store`

Manages store configuration.

```shell
azbundler store <command> [options]

Commands:
  init                Initialize store configuration
  destroy             Remove store configuration

Options:
  -c, --config <json> Configuration in JSON format
  -s, --scope <scope> Scope of the store (default: global)
```

### `manifest`

Manages manifest files for Azion.

```shell
azbundler manifest [action] [options]

Arguments:
  action             Action to perform: "transform" (JSON to JS) or "generate" (config to manifest)
                    (default: "generate")

Options:
  -e, --entry <path>  Path to the input file or configuration file
  -o, --output <path> Output file/directory path

Examples:
  $ azbundler manifest transform -e manifest.json -o azion.config.js
  $ azbundler manifest generate -e azion.config.js -o .edge
  $ azbundler manifest -e azion.config.js -o .edge
```

### `telemetry`

Opens the telemetry HTML report in the default browser.

```shell
azbundler telemetry [options]

Options:
  -p, --path <path>  Custom path to the telemetry HTML file

Examples:
  $ azbundler telemetry
  $ azbundler telemetry --path ./custom-report.html
```

## Configuration

The configuration file (`azion.config.js` or `azion.config.ts`) offers a robust configuration system for Bundler. With Azion Bundler, you can extend configurations and leverage pre-configured framework presets for immediate use. The tool empowers users to create their own automations and extensions, making it highly customizable for specific project needs.

As the JavaScript engine powering the [Azion CLI](https://github.com/aziontech/azion), it seamlessly integrates with [Azion Libraries](https://github.com/aziontech/lib) to read presets and pre-configured bundler settings from `@aziontech/builder` and framework presets from `@aziontech/presets`. The bundler follows a modular architecture with specialized modules like `@build`, `@prebuild`, and `@postbuild` through the `build` command.

The configuration is divided into two main areas:

- The `build` property manages all bundler-related settings, including entry points, presets, and build configurations
- Other properties (like domain, origin, cache, rules) are related to Azion CDN and Edge Computing platform settings

While these hooks are pre-configured in framework presets, you can customize them in your `azion.config.ts` to fit your specific needs. You can either create your own configuration from scratch or extend existing presets. Here's an example of extending the Next.js preset:

```typescript
import { defineConfig } from '@aziontech/config';
import type { AzionPrebuildResult, AzionConfig } from '@aziontech/config';
import { emscripten } from '@aziontech/presets';

export default defineConfig({
  build: {
    extend: (config) => {
      config.define = {
        ...config.define,
        'global.customFeature': 'JSON.stringify(true)',
        'process.env.CUSTOM_VAR': 'JSON.stringify("value")',
      };
      return config;
    },
    preset: {
      ...emscripten,
      prebuild: async (config: AzionConfig, ctx: BuildContext): Promise<AzionPrebuildResult> => {
        // Your custom prebuild logic here
        const result = await doSomething();
        return {
          ...result,
        };
      },
    },
  },
});
```

## Build Process Flow

1. **Config Validation**
   - Validates user configuration using `validateConfig`
   - Ensures configuration schema compliance
   - Early error detection and user feedback

2. **Dependencies Check**
   - Verifies required dependencies are installed
   - Validates build environment requirements

3. **Preset Resolution** (`@modules/preset`)
   - Resolves preset from string name or custom module
   - Loads built-in presets from @aziontech/presets
   - Validates preset interface and metadata

4. **Build Config Setup** (`@modules/config`)
   - Resolves configuration priorities in the following order:
     1. CLI arguments (highest priority)
     2. User config file (`azion.config.js`)
     3. Preset defaults (lowest priority)
   - Sets up bundler configuration
   - Configures build options and extensions

5. **Prebuild Phase** (`@modules/prebuild`)
   - Executes preset's prebuild hooks
   - Prepares build environment and dependencies
   - Framework-specific build preparations

6. **Handler Resolution** (`@modules/handler`)
   - Resolves entry point/handler from CLI args, preset, or user config
   - Validates file existence and accessibility
   - Supports multiple entry points

7. **Worker Setup** (`@modules/worker`)
   - Processes handler files and converts to worker-compatible format
   - Detects handler patterns (ES Modules, Service Worker, Legacy)
   - Generates appropriate wrappers for development/production
   - Creates temporary worker files for bundling

8. **Core Build** (`@modules/core`)
   - Processes bundler configuration (esbuild/webpack)
   - Handles file imports and dependencies
   - Applies polyfills and transformations
   - Generates optimized output

9. **Cleanup**
   - Removes temporary files created during build
   - Cleans up intermediate build artifacts

10. **Postbuild Phase** (`@modules/postbuild`)
    - Executes preset's postbuild hooks
    - Post-processing optimizations
    - Asset finalization

11. **Bindings Setup** (`@modules/bindings`) [Future]
    - Configures Azion platform bindings
    - Sets up edge functions connections
    - _Currently in development_

12. **Storage Setup** (`@modules/storage`) [Future]
    - Configures edge storage connections
    - Sets up data persistence layers
    - _Currently in development_

13. **Environment Setup** (`@modules/environment`)
    - Creates initial `azion.config.js` from preset if none exists
    - Merges configurations (user config takes precedence over preset defaults)
    - Stores build settings locally for development and subsequent builds

14. **Environment Variables**
    - Copies and processes environment variables
    - Sets up runtime environment context

## Documentation

- [Handler Patterns](https://github.com/aziontech/bundler/blob/main/packages/bundler/docs/handler-patterns.md)
- [Node.js APIs](https://github.com/aziontech/bundler/blob/main/packages/bundler/docs/nodejs-apis.md)
- [Nextjs](https://github.com/aziontech/bundler/blob/main/packages/bundler/docs/nextjs.md)
- [Environment Variable Prefixing](https://github.com/aziontech/bundler/blob/main/packages/bundler/docs/env-var-prefixing.md)
- [Rust/Wasm example](https://github.com/aziontech/azion-samples/tree/dev/templates/rustwasm/rust-wasm-yew-ssr)
- [Emscripten/Wasm example](https://github.com/aziontech/azion-samples/tree/dev/templates/emscripten/emscripten-wasm)

## Supported Features

E2E tests run for every pull request, with one project per preset created from the templates in [Azion Samples](https://github.com/aziontech/azion-samples/tree/dev/templates). See [tests/README.md](https://github.com/aziontech/bundler/blob/main/packages/bundler/tests/README.md) for how they work.

## Contributing

Check the [Contributing doc](CONTRIBUTING.md).

## License

[MIT](LICENSE.md)
