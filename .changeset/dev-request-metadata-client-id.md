---
'@aziontech/bundler': minor
---

feat: expose `request.metadata` in the local runtime of `azbundler dev`, as Cells does, with the function owner client id in `request.metadata.client_id`. When the `FUNCTION_OWNER_CLIENT_ID` environment variable is set, it is its value for fetch and firewall handlers alike; otherwise a fetch handler gets `0001a` and a firewall handler keeps the `0123a` its polyfill already provided. Fetch handlers now get the same mocked metadata fields (`remote_addr`, `geoip_*`, `request_id`, ...) firewall handlers already had.
