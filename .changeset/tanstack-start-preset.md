---
'@aziontech/bundler': minor
---

feat: detect TanStack Start projects (`@tanstack/react-start`, `@tanstack/solid-start` or `@tanstack/vue-start`) as the `tanstack-start` preset, or as `nitro` when `vite.config` uses the Nitro Vite plugin. A preset's `build.extend` now applies when the project's `azion.config` has none (on the first build that file does not exist yet), and `azbundler dev` keeps the sandbox's own `Promise`, so values from async functions pass `instanceof Promise` and streamed SSR data (seroval) no longer fails with a 500.
