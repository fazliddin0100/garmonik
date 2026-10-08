## 2024-10-08 - [Dynamic Key SQL Injection in pg]
**Vulnerability:** The codebase had dynamic SQL insert/update statements via the `pg` library using raw queries where the table columns were constructed using `Object.keys()` from client-supplied objects directly. E.g., `insert into public.table (${keys.join(', ')}) values ...`
**Learning:** Using raw PostgreSQL queries through `pg` with dynamic keys (column names) requires explicit string escaping using `quoteIdent()` to prevent SQL injection if malicious keys with payload injections are sent.
**Prevention:** In any logic constructing raw queries with dynamic object keys, ensure every column identifier passes through `quoteIdent()` (e.g. `const quotedKeys = keys.map(quoteIdent).join(', ')`).
