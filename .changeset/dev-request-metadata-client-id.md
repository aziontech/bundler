---
'@aziontech/bundler': minor
---

feat: expose `request.metadata` in the local runtime of `azbundler dev`, as Cells does, with the function owner client id in `request.metadata.client_id`: `0001a` by default, or the value of the `FUNCTION_OWNER_CLIENT_ID` environment variable when set. Fetch handlers now get the same mocked metadata fields (`remote_addr`, `geoip_*`, `request_id`, ...) firewall handlers already had, and firewall handlers get the function owner client id too.
