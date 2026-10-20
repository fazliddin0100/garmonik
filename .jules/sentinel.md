## 2025-02-14 - Fix SQL Injection with Dynamic Object Keys

**Vulnerability:** SQL injection via unsanitized object keys in dynamic queries across `patients`, `appointment_requests`, `logs`, and `staff_registrations`.
**Learning:** The database layer builds dynamic `INSERT` and `UPDATE` queries using `Object.keys()` of request payloads, which were directly joined as column names (`keys.join(', ')`) without identifier escaping.
**Prevention:** Always use a utility function like `quoteIdent` to properly escape PostgreSQL identifiers when dynamically constructing SQL column names. For `pg`, escaping means wrapping the identifier in double quotes and doubling any internal double quotes (`'"' + ident.replace(/"/g, '""') + '"'`).
