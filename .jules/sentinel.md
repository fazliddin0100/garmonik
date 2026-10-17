## 2024-10-17 - [SQL Injection vulnerability in multiple files]
**Vulnerability:** Constructing queries with object keys (e.g., inserts and updates) without escaping them using quoteIdent.
**Learning:** This exposes the application to SQL injection attacks if object keys are controlled by user input or not validated properly.
**Prevention:** Always use quoteIdent to escape identifiers when constructing queries with dynamic object keys.
