## 2024-10-04 - [SQL Injection via Dynamic Object Keys]
**Vulnerability:** SQL injection through untrusted object keys being used directly to construct SQL queries (`keys.join(', ')`).
**Learning:** Raw queries in `lib/db/` were dynamically creating `INSERT` and `UPDATE` statements by using `Object.keys()` on payloads that often come from untrusted user inputs.
**Prevention:** Always use the `quoteIdent` utility from `lib/db/utils.ts` to properly escape column names and wrap them in double quotes when constructing dynamic queries with object keys.
