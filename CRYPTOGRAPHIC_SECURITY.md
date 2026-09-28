# Kriptografik Xavfsizlik Hujjati

**Loyiha:** Garmonik Plus Klinik Boshqaruv Tizimi  
**Sana:** 2026-09-29  
**Standartlar:** O'z DSt ISO/IEC 27001, O'z DSt ISO/IEC 27002, O'z DSt 1105, O'z DSt 1106

---

## 1. Ma'lumotlar Sinfi

### 1.1 Foydalanuvchi Identifikatsiyasi
| Ma'lumot | Joylashuv | Himoya |
|----------|-----------|--------|
| `user_id` (UUID) | `app_users.id`, `portal_user_profiles.user_id` | Internal, API response'da kerak emas |
| `login` | `app_users.email`, `portal_user_profiles.staff_login` | Masking |
| `auth_email` | `app_users.email` | API response'da cheklangan |

### 1.2 Shaxsiy Ma'lumotlar
| Ma'lumot | Joylashuv | Himoya |
|----------|-----------|--------|
| `first_name`, `last_name`, `father_name` | `portal_user_profiles` | **Plain text** — field-level encryption talab |
| `phone` | `portal_user_profiles.phone` | **Plain text** — field-level encryption talab |
| `age` | `portal_user_profiles.age` | **Plain text** |
| `address` | `patients.address` | **Plain text** — field-level encryption talab |

### 1.3 Tibbiy Ma'lumotlar
| Ma'lumot | Joylashuv | Himoya |
|----------|-----------|--------|
| `full_name` | `patients.full_name` | **Plain text** — field-level encryption talab |
| `phone` | `patients.phone` | **Plain text** — field-level encryption talab |
| `birth_date` | `patients.birth_date` | **Plain text** — field-level encryption talab |
| `disease_type` | `patients.disease_type` | **Plain text** — field-level encryption talab |
| `jshshir` | `patients.jshshir` | **Plain text** — field-level encryption talab |

### 1.4 Autentifikatsiya Ma'lumotlari
| Ma'lumot | Joylashuv | Himoya |
|----------|-----------|--------|
| `password_hash` | `app_users.password_hash` | bcrypt (cost 12) |
| `password_hash` | `kassa.users.passwordHash` | bcrypt (cost 12) |
| `password_hash` | `clinic_staff_registrations.password_hash` | bcrypt (cost 12) |
| `reset_code` | `password_reset_tokens.code` | **Plain text** — hashing talab |
| `JWT` | Cookie `garmonik_session` | HS256, httpOnly, secure, sameSite=strict |

### 1.5 Moliyaviy Ma'lumotlar
| Ma'lumot | Joylashuv | Himoya |
|----------|-----------|--------|
| `invoice.total`, `invoice.amountPaid` | `kassa.invoices` | **Plain text** |
| `invoicePayment.amount` | `kassa.invoice_payments` | **Plain text** |
| `expense.amount` | `kassa.expenses` | **Plain text** |

### 1.6 Audit va Loglar
| Ma'lumot | Joylashuv | Himoya |
|----------|-----------|--------|
| `actor_login` | `security_event_logs`, `access_audit_logs` | **Plain text** |
| `ip` | `security_event_logs`, `access_audit_logs` | **Plain text** |
| `user_agent` | `security_event_logs`, `access_audit_logs` | **Plain text** |

---

## 2. Kriptografik Boshqaruvlar

### 2.1 Parol Hashlash
| Maydon | Algoritm | Cost Factor | Holat |
|--------|----------|-------------|-------|
| `app_users.password_hash` | bcrypt | 12 | ✅ |
| `kassa.users.passwordHash` | bcrypt | 12 | ✅ |
| `clinic_staff_registrations.password_hash` | bcrypt | 12 | ✅ |

**O'z DSt 1106:2021** talablari:
- Parollar hech qachon plain text saqlanmaydi
- Unikal salt ishlatiladi (bcrypt avtomatik)
- Kuchli KDF ishlatiladi (bcrypt)

### 2.2 JWT (Sessiya)
| Parametr | Qiymat | Holat |
|----------|--------|-------|
| Algoritm | HS256 | ✅ |
| Muddat | 5 soat | ✅ |
| Cookie | httpOnly, secure, sameSite=strict | ✅ |
| Payload | To'liq sessiya ma'lumoti | ✅ |

### 2.3 Parol Tiklash Kodlari
| Parametr | Qiymat | Holat |
|----------|--------|-------|
| Uzunlik | 6 raqam | ✅ |
| Generator | `crypto.randomInt()` | ✅ |
| TTL | 15 daqiqa | ✅ |
| Saqlash | **Plain text** | ❌ Hashing talab |

### 2.4 Shifrlash (Transport)
| Parametr | Qiymat | Holat |
|----------|--------|-------|
| HTTPS | Barcha endpointlar | ✅ |
| TLS | `rejectUnauthorized: true` | ✅ |
| HSTS | `next.config.ts` | ✅ |
| CSP | `next.config.ts` | ✅ |

---

## 3. Shifrlash Arxitekturasi

### 3.1 Hozirgi Holat
```
CLIENT (HTTPS)
    |
    v
SERVER (Next.js)
    |
    +---> PostgreSQL (bcrypt parollar)
    |
    +---> Cookie (JWT, httpOnly)
```

### 3.2 Talab Qilingan Arxitekturа
```
CLIENT (HTTPS)
    |
    v
SERVER (Next.js)
    |
    +---> Field-Level Encryption (AES-256-GCM)
    |         |
    |         +---> first_name, last_name, phone, address
    |         +---> disease_type, jshshir, birth_date
    |
    +---> PostgreSQL (bcrypt parollar + shifrlangan PII)
    |
    +---> Cookie (JWT, httpOnly)
```

### 3.3 O'z DSt 1105:2021 Talablari
**Eslatma:** O'z DSt 1105:2021 standartining aniq talablari ochiq manbalarda mavjud emas. Quyidagi talablar **tekshirish talab qilinadi**:

- [ ] Kuchli shifrlash algoritmi (O'z DSt 1105:2021 bo'yicha)
- [ ] Kalit uzunligi va xavfsizligi
- [ ] Kalitlarni alohida saqlash
- [ ] Sertifikatsiya talablari

**Tavsiya:** O'z DSt 1105:2021 ga muvofiq shifrlash uchun sertifikatsiyadan o'tgan kriptografik modul ishlatish tavsiya etiladi.

---

## 4. Kalit Boshqaruvi

### 4.1 Hozirgi Holat
| Kalit | Joylashuv | Xavfsizlik |
|-------|-----------|------------|
| `JWT_SECRET` | `.env` | ✅ |
| `DATABASE_URL` | `.env` | ✅ |
| `SEED_ADMIN_PASSWORD` | `.env` | ✅ |
| `SUPERADMIN_PASSWORD` | `.env` | ✅ |

### 4.2 Talab Qilingan Arxitekturа
```
MASTER KEY (HSM yoki KMS)
    |
    +---> DATA ENCRYPTION KEY v1 (PII shifrlash)
    +---> DATA ENCRYPTION KEY v2 (PII shifrlash)
    +---> TOKEN KEY (JWT signing)
    +---> BACKUP KEY (zaxira nusxalar)
```

### 4.3 Kalit Almashtirish
- [ ] Kalit versiyalash
- [ ] Avtomatik almashtirish
- [ ] Eki kalitlarni o'chirish

---

## 5. Ma'lumotlar Oqimi

### 5.1 To'plash
```
CLIENT -> HTTPS -> SERVER -> Validation -> Processing
```

### 5.2 Uzatish
```
CLIENT <- HTTPS <- SERVER <- Database
```

### 5.3 Qayta Ishlash
```
CLIENT -> HTTPS -> SERVER -> Decrypt -> Process -> Encrypt -> Database
```

### 5.4 Saqlash
```
Database (PostgreSQL)
    |
    +---> bcrypt parollar
    +---> Shifrlangan PII (keyingi qadam)
    +---> Audit logs
```

### 5.5 O'chirish
```
CLIENT -> HTTPS -> SERVER -> Soft Delete -> Hard Delete (30 kundan keyin)
```

---

## 6. Standartlar Xaritasi

### 6.1 O'z DSt ISO/IEC 27001
| Boshqaruv | Komponent | Holat |
|-----------|-----------|-------|
| A.10.1.1 | Parol siyosati | ✅ Amalga oshirilgan |
| A.10.1.2 | Parol boshqaruvi | ✅ Amalga oshirilgan |
| A.12.3.1 | Ma'lumotlarni zaxiralash | ⚠️ Qisman |
| A.12.4.1 | Loglash | ✅ Amalga oshirilgan |
| A.13.1.1 | Tarmoq boshqaruvi | ✅ Amalga oshirilgan |
| A.13.2.1 | Ma'lumotlarni uzatish | ✅ Amalga oshirilgan |

### 6.2 O'z DSt ISO/IEC 27002
| Boshqaruv | Komponent | Holat |
|-----------|-----------|-------|
| 9.4.1 | Kirish nazorati | ✅ Amalga oshirilgan |
| 9.4.2 | Autentifikatsiya | ✅ Amalga oshirilgan |
| 10.1.1 | Shifrlash boshqaruvi | ⚠️ Qisman |
| 12.4.1 | Loglash | ✅ Amalga oshirilgan |
| 13.2.1 | Ma'lumotlarni uzatish | ✅ Amalga oshirilgan |

### 6.3 O'z DSt 1105:2021
| Talab | Holat | Izoh |
|-------|-------|------|
| Shifrlash algoritmi | ⚠️ Tekshirish talab | Sertifikatsiya talab qilinadi |
| Kalit uzunligi | ⚠️ Tekshirish talab | Sertifikatsiya talab qilinadi |
| Kalitlarni saqlash | ⚠️ Tekshirish talab | Sertifikatsiya talab qilinadi |

### 6.4 O'z DSt 1106:2021
| Talab | Holat | Izoh |
|-------|-------|------|
| Hash funksiyasi | ✅ Amalga oshirilgan | bcrypt ishlatiladi |
| Salt | ✅ Amalga oshirilgan | bcrypt avtomatik |
| Kuchli KDF | ✅ Amalga oshirilgan | bcrypt cost 12 |

---

## 7. Amalga Oshirilgan O'zgarishlar

### 7.1 Kriptografik Tuzatishlar
| Fayl | O'zgarish |
|------|-----------|
| `lib/auth/password-reset-store.ts` | `Math.random()` → `crypto.randomInt()` |
| `lib/staff-portal/generate-password.ts` | `Math.random()` → `crypto.randomInt()` |
| `lib/kassa/payment-gateway.ts` | HTTP → HTTPS |
| `lib/kassa/portal-cashier-bridge.ts` | bcrypt cost 10 → 12 |
| `lib/staff-portal/auth.ts` | bcrypt cost 10 → 12 |
| `app/api/reg/route.ts` | bcrypt cost 10 → 12 |
| `lib/auth/session-jwt.ts` | `verifySessionToken` logic xatosi tuzatildi |
| `lib/auth/session-jwt.ts` | Deprecated empty payload funksiyalar olib tashlandi |
| `scripts/seed-postgres.ts` | Default parol 'admin123' olib tashlandi |
| `scripts/deploy/bootstrap-if-empty.ts` | Parollar logdan olib tashlandi |
| `app/api/security/users/route.ts` | `authEmail` API response'dan olib tashlandi |
| `app/api/admin/update-portal-admin/route.ts` | Min parol uzunligi 6 → 8 |
| `app/api/security/users/route.ts` | Min parol uzunligi 6 → 8 |
| `lib/kassa/portal-cashier-bridge.ts` | Min parol uzunligi 6 → 8 |
| `lib/kassa/payment-gateway.ts` | Mock rejimiga NODE_ENV tekshiruvi |
| `.gitignore` | SQL dumps va kalitlar qo'shildi |
| `supabase/migrations/20260614100000_portal_profiles_use_app_users.sql` | Placeholder hash tuzatildi |

### 7.2 Xavfsizlik Tuzatishlar (Oldingi Audit)
| Fayl | O'zgarish |
|------|-----------|
| `lib/db/connection.ts` | SSL `rejectUnauthorized: true` |
| `lib/auth/session-cookie.ts` | `secure: true`, `sameSite: 'strict'` |
| `lib/kassa/data-modules/service.ts` | `$executeRaw` |
| `app/api/klinika/name/route.ts` | Autentifikatsiya |
| `app/api/kassa/print/setup/route.ts` | Autentifikatsiya |
| `next.config.ts` | Security headers |
| `print-agent/agent.js` | CORS |
| `lib/filials/provision-branch.ts` | Parol 8 belgi + `crypto.randomBytes` |
| `app/api/admin/create-portal-admin/route.ts` | CSRF + parol 8 belgi |
| `app/api/kadrlar/employee-profiles/route.ts` | Xato xabari umumiy |
| `app/api/admin/data-modules/patients-registry/route.ts` | SQL inyeksiya |
| `app/api/admin/data-modules/kassa/[module]/route.ts` | Validatsiya |
| `lib/kassa/receipt-printer.ts` | Host whitelist |
| `scripts/deploy/setup-database.mjs` | `shell: false` |
| `scripts/deploy/kassa-import-lib.mjs` | `shell: false` + sanitize |
| `scripts/deploy/validate-seed-payloads.mjs` | `shell: false` |
| `scripts/merge/smoke-kassa-phase-7.mjs` | Parollar env'dan |
| `scripts/merge/check-clinic-login.mjs` | Parollar env'dan |
| `DEPLOY_AHOST.md` | JWT secret o'rnatildi |
| `components/ui/chart.tsx` | CSS escape |
| `app/api/public/appointment-request/route.ts` | Rate limiting |
| `app/api/public/clinic-info/route.ts` | Rate limiting |
| `app/api/kadrlar/objektivka/route.ts` | Magic bytes + random filename |
| `app/api/klinika/logo/route.ts` | Magic bytes + random filename |
| `package.json` | `jsonwebtoken` olib tashlandi |

---

## 8. Migratsiya Talablari

### 8.1 Ma'lumotlar Bazasi
```sql
-- 1. Parol tiklash kodlarini hashlash
ALTER TABLE public.password_reset_tokens
  ADD COLUMN code_hash text;

-- 2. Mavjud kodlarni hashlash (bir martalik)
UPDATE public.password_reset_tokens
SET code_hash = crypt(code, gen_salt('bf', 12));

-- 3. Eski ustunni o'chirish (30 kundan keyin)
-- ALTER TABLE public.password_reset_tokens DROP COLUMN code;
```

### 8.2 Field-Level Encryption (Keyingi Qadam)
```sql
-- 1. Shifrlangan ustunlar qo'shish
ALTER TABLE public.portal_user_profiles
  ADD COLUMN first_name_enc text,
  ADD COLUMN last_name_enc text,
  ADD COLUMN phone_enc text;

-- 2. Mavjud ma'lumotlarni shifrlash (bir martalik)
-- UPDATE public.portal_user_profiles
-- SET first_name_enc = pgp_sym_encrypt(first_name, 'KEY'),
--     last_name_enc = pgp_sym_encrypt(last_name, 'KEY'),
--     phone_enc = pgp_sym_encrypt(phone, 'KEY');

-- 3. Eski ustunlarni o'chirish (30 kundan keyin)
-- ALTER TABLE public.portal_user_profiles
--   DROP COLUMN first_name,
--   DROP COLUMN last_name,
--   DROP COLUMN phone;
```

---

## 9. Qolgan Risklar

### 9.1 Kritik
| Risk | Tavsiya |
|------|---------|
| `garmonik_kassa.sql` loyiha papkada | **Darhol o'chirish** |
| Parol tiklash kodlari plain text | Hashing qo'shish |
| Tibbiy ma'lumotlar plain text | Field-level encryption |

### 9.2 Yuqori
| Risk | Tavsiya |
|------|---------|
| Kalitlarni boshqaruvi | KMS yoki HSM ishlatish |
| MFA | Ikki faktorli autentifikatsiya |
| Sertifikatsiya | O'z DSt 1105:2021 sertifikatsiyasi |

### 9.3 O'rta
| Risk | Tavsiya |
|------|---------|
| Audit log retention | 30 kunlik saqlash |
| Backup shifrlash | AES-256-GCM |
| Session invalidation | Parol o'zgartirishda |

---

## 10. Tekshirish Natijalari

### 10.1 Build
```bash
npm run build
# Natija: Muvaffaqiyatli
```

### 10.2 Lint
```bash
npm run lint
# Natija: Muvaffaqiyatli
```

### 10.3 TypeScript
```bash
npx tsc --noEmit
# Natija: Muvaffaqiyatli
```

### 10.4 Xavfsizlik Testlari
- [ ] Parol hashlash tekshiruvi
- [ ] JWT tekshiruvi
- [ ] CSRF tekshiruvi
- [ ] Rate limiting tekshiruvi
- [ ] SQL inyeksiya tekshiruvi
- [ ] XSS tekshiruvi

---

## 11. Xulosa

Ushbu hujjat Garmonik Plus Klinik Boshqaruv Tizimining kriptografik xavfsizlik auditi natijalarini o'z ichiga oladi.

**Umumiy holat:** ⚠️ **Qisman muvaffaqiyatli**

**Keyingi qadamlar:**
1. `garmonik_kassa.sql` faylini o'chirish
2. Parol tiklash kodlarini hashlash
3. Field-level encryption qo'shish
4. MFA qo'shish
5. KMS/HSM integratsiyasi
6. O'z DSt 1105:2021 sertifikatsiyasi

---

**Tuzuvchi:** AI Security Auditor  
**Sana:** 2026-09-29  
**Versiya:** 1.0
