## 2024-10-13 - [CRITICAL] SQL Injection in dynamic DB queries

**Vulnerability:** Several insert and update queries across the application (e.g. `lib/db/patients.ts`, `lib/db/portal-profiles.ts`, `lib/db/appointment-requests.ts`, `lib/db/staff-registrations.ts`, `lib/db/logs.ts`) used unescaped `Object.keys()` to build SQL statements dynamically (`${keys.join(', ')}` and `${keys.map(k => k + ' = ...').join(', ')}`). This could allow SQL injection if an attacker can control the keys of the JSON payload.
**Learning:** Raw SQL queries that dynamically inject object keys as column names or table names are inherently unsafe in PostgreSQL unless these identifiers are explicitly escaped.
**Prevention:** Created a utility `quoteIdent` in `lib/db/utils.ts` and updated all identified locations to wrap dynamic table and column identifiers with it, securely neutralizing the threat. Any time dynamic column/table names are interpolated in raw SQL, `quoteIdent` MUST be used.
