---
'@aziontech/bundler': patch
---

Fix `azion dev` rebuilding forever when a preset keeps its entry in a build output folder.

- The watcher now ignores the temporary entry file of the build (`azion-<entry>-<date>.temp.<ext>`) in any folder. It was only ignored in the project root, so an entry such as `dist/server/entry.mjs` made each rebuild trigger the next one.
- A change made by the rebuild itself and reported late by the watcher no longer starts another rebuild. This happened with the files a framework build writes, such as the `dist/` of `astro build`.
- A rebuild now waits until the file changes stop for 300 ms, so a framework build running next to `azion dev` is not read half written.
