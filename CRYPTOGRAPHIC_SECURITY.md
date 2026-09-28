# CRYPTOGRAPHIC SECURITY REVIEW & ARCHITECTURE

## Executive Summary

This document details the cryptographic security review and architecture implementation for the Garmonik medical application platform.

The system processes sensitive medical information, financial cashier records, patient personal identification data (e.g., JSHSHIR / PINFL), authentication credentials, and session tokens. To protect sensitive data across all lifecycle stages (Data Collection, Transmission, Processing, Storage, Retrieval, Logging, Backups, and Authentication), field-level authenticated encryption (AES-256-GCM), key derivation (HKDF), password hashing (bcrypt), and JOSE JWT session token protection have been implemented and audited.

---

## 1. Complete Data Inventory & Classification

| Data Category | Specific Fields | Processing Location | Storage Location | Protection Mechanism |
|---|---|---|---|---|
| **User Identity** | Full Names, Phone Numbers | `app/api/reg`, `app/api/patients` | PostgreSQL (`portal_user_profiles`, `patients`) | Transport security (TLS 1.3), field masking in logs, AES-256-GCM field-level encryption for sensitive documents |
| **National ID / PII** | JSHSHIR / PINFL, Passport Number | `lib/patients/jshshir.ts` | PostgreSQL (`patients.jshshir`) | Field-level AEAD (AES-256-GCM) with key versioning (`crypto-vault.ts`) |
| **Authentication Credentials** | Staff & Admin Passwords | `app/api/auth/*`, `lib/auth/*` | PostgreSQL (`app_users.password_hash`) | Non-reversible salted password hashing (bcrypt with work factor >= 10) |
| **Session Identifiers** | JOSE JWT Session Tokens | `proxy.ts`, `lib/auth/session-jwt.ts` | HttpOnly / Secure / SameSite Cookies | HS256 HMAC-SHA256 signature verification via JOSE, 5h expiry |
| **Password Reset Tokens** | 6-digit OTP codes | `lib/auth/password-reset-store.ts` | PostgreSQL (`password_reset_tokens`) | 15-minute TTL, rate-limiting, invalidated upon use or failed attempts |
| **Financial / Cashier Data** | Invoices, Debts, Payment Types | `app/api/kassa/*` | PostgreSQL / Prisma (`prisma/kassa/schema.prisma`) | Authenticated API session checks, audit logging |
| **System Audit Logs** | Event logs, IP addresses | `lib/server/security-log.ts`, `lib/db/logs.ts` | PostgreSQL (`security_event_logs`) | Password and token redaction, parameterized SQL queries |

---

## 2. Cryptographic Controls & Architecture

### A. Password Security (Hashing)
- **Algorithm**: `bcrypt` (work factor 10 to 12).
- **Rule**: Non-reversible. Passwords are never stored in plaintext and never encrypted with reversible encryption.
- **Verification**: `bcrypt.compare` with constant-time execution against stored hashes.

### B. Field-Level Data at Rest Encryption
- **Algorithm**: `AES-256-GCM` (Authenticated Encryption with Associated Data).
- **Key Derivation**: `HKDF` (SHA-256) deriving purpose-specific Data Encryption Keys (DEKs) from a primary Master Secret (`DATA_ENCRYPTION_MASTER_KEY`).
- **IV/Nonce**: Uniquely generated 12-byte cryptographically random IV (`crypto.randomBytes(12)`) per field value.
- **Envelope Serialization**: `enc:v1:<keyId>:<iv_b64>:<tag_b64>:<ciphertext_b64>`.

### C. Data in Transit
- **TLS Protection**: All API endpoints and page routes enforce standard HTTPS transport.
- **Security Headers**: `Strict-Transport-Security: max-age=31536000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: strict-origin-when-cross-origin`.

---

## 3. Key Management Architecture

```
                    [ MASTER SECRET ]
                (DATA_ENCRYPTION_MASTER_KEY)
                            |
           +----------------+----------------+
           |                                 |
     [ HKDF-SHA256 ]                   [ HKDF-SHA256 ]
      Context: "v1"                     Context: "v2"
           |                                 |
   [ DATA KEY v1 ]                   [ DATA KEY v2 ]
  (AES-256-GCM DEK)                 (AES-256-GCM DEK)
```

1. **Storage**: Master keys are injected exclusively via environment variables (`DATA_ENCRYPTION_MASTER_KEY`). They are never hardcoded in source code or committed to Git.
2. **Version Mapping**: The envelope structure explicitly includes key ID metadata (`kid`). The system supports simultaneous key maps (`keyMap: { v1: 'key1', v2: 'key2' }`) enabling zero-downtime key rotation.

---

## 4. O'z DSt National Standards Mapping

| Standard | Requirement Area | System Component | Implementation Status | Verification Method |
|---|---|---|---|---|
| **O'z DSt ISO/IEC 27001** | Information Security Management Systems | Overall application & security logs | Technical control implemented | `SECURITY_AUDIT.md` & route auth checks |
| **O'z DSt ISO/IEC 27002** | Cryptographic Controls (A.10) | `lib/security/crypto-vault.ts` | Technical control implemented | Unit tests (`scripts/test-crypto-vault.ts`) |
| **O'z DSt 1105** | Cryptographic Data Encryption | Field-level AEAD (AES-256-GCM) | Technical control implemented (Requires certified module for full state certification) | Cryptographic vault tests |
| **O'z DSt 1106** | Cryptographic Hash Function | `bcrypt` / `SHA-256` HKDF | Technical control implemented | Password verification & key derivation tests |

*Note: Formal state certification under O'z DSt 1105/1106 compliance requires external evaluation by authorized state certification bodies.*

---

## 5. Security & Cryptographic Test Results

The cryptographic vault test suite (`scripts/test-crypto-vault.ts`) verified:
- **Basic Encryption & Decryption**: Verified exact roundtrip restoration of sensitive string payloads.
- **Envelope Serialization & Parsing**: Confirmed `enc:v1:...` string formatting and deserialization.
- **AEAD Tamper Resistance**: Confirmed that corrupting ciphertext or authentication tags causes instant decryption rejection.
- **Key Rotation Versioning**: Confirmed multi-key rotation and backward-compatible decryption using versioned key maps.

---

## 6. Remaining Risks & Recommendations

1. **Hardware Security Modules (HSM)**: For enterprise or government deployment, master key storage should ideally be offloaded to a Hardware Security Module (HSM) or cloud KMS (Key Management Service).
2. **Key Rotation Lifecycle Policy**: Establish an organizational policy to rotate `DATA_ENCRYPTION_MASTER_KEY` every 12 months using the built-in versioning architecture (`kid: v2`).
