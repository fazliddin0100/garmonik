## 2024-05-24 - [Data manipulation via Parameter Shift]
**Vulnerability:** In `app/api/admin/data-modules/patients-registry/route.ts`, when importing patients, the code filtered `Object.keys()` to build SQL columns but used the unfiltered `Object.values()` as query parameters. If a payload contained extraneous keys, the parameter array did not align with the column list, enabling an attacker to shift arguments and corrupt data or overwrite arbitrary fields.
**Learning:** Raw SQL generation from objects must ensure that the query values strictly correspond to the filtered keys rather than the raw object values.
**Prevention:** Explicitly map the filtered keys array to extract the corresponding values (e.g., `keys.map(k => payload[k])`) rather than relying on `Object.values()`.
