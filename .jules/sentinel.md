## 2024-05-18 - [SQL Injection Fix]
**Vulnerability:** SQL Injection in dynamic updates and inserts in `app/api/admin/data-modules/patients-registry/route.ts`.
**Learning:** Keys were directly interpolated into strings without validation, which allows SQL injection when updating/inserting rows. Wait, `IMPORTABLE_FIELDS` acts as an allowlist, but if modified or improperly handled, could introduce SQL injection. It's better to quote identifiers properly.
**Prevention:** Always use `quoteIdent` from `lib/db/utils.ts` to escape identifiers when constructing queries with dynamic object keys.
