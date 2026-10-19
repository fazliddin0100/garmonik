## 2025-02-23 - [SQL Injection Fix - Postgres Object Values]
**Vulnerability:** SQL Injection in postgres query dynamic key mapping
**Learning:** Functions like Object.keys are sometimes mapped with dynamic SQL generation but are not quoted, meaning user inputs can result in a syntax injection if a malicious user passes arbitrary object keys.
**Prevention:** Using a method like quoteIdent to sanitize input object keys mapped for SQL commands ensures they can safely interact with database.
