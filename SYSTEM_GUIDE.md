# Garmonik klinika tizimi — texnik va foydalanuvchi qo‘llanmasi

> Ushbu qo‘llanma repozitoriydagi sahifalar, API route’lar, rol xaritalari, modul katalogi va migratsiyalar asosida yozildi. UI’dagi ayrim mayda amallar komponentlarga tarqalgan; quyida funksiyalar maqsadi bo‘yicha guruhlandi. Bu hujjat klinik protokol o‘rnini bosmaydi.

## 1. Tizim nima qiladi

Garmonik — klinika ishini bir joyda yurituvchi Next.js web ilovasi. Unda bemor kartotekasi va klinik tarix, qabul/navbat, shifokor va hamshira kabinetlari, laboratoriya, statsionar, xizmatlar va narxlar, dorixona/ta’minot/oshxona, kassa va moliya, kadrlar, hisobotlar hamda klinika sozlamalari mavjud. Public sahifalarda klinika ma’lumoti va qabulga so‘rov yuborish yo‘llari ham bor.

Asosiy texnologiyalar: Next.js 16 App Router, React 19, TypeScript, PostgreSQL (`pg`), Supabase migratsiyalari, JSON clinic-resource data layer, kassa uchun Prisma schema, JWT (`jose`), bcryptjs, Zod; jadval/export/print uchun xlsx, jsPDF, QR va ESC/POS yordamchilari.

## 2. Kirish va rol modeli

Tizimda uch xil sessiya bor: `admin`, `staff`, `kassa`. Klinika admin/xodim sessiyasi klinika ID’si bilan bog‘liq; kassaning alohida login oqimi mavjud. Sessiya JWT HS256 bilan imzolanadi va 5 soatda tugaydi. Admin/xodim cookie’lari `garmonik_admin_token`, `garmonik_staff_token`; tokenni tekshirish server/middleware tarafida bajariladi. Parolni tiklash, sessiya aniqlash, chiqish va xodim/admin loginlari `/api/auth/*` ostida.

### Asosiy rollar va vazifalari

| Rol | Kabinet / yo‘nalish | Kodda ko‘rsatilgan asosiy kirishlar |
|---|---|---|
| Super administrator | `/security-center` | Filiallar, tizim foydalanuvchilari, xavfsizlik loglari va bloklangan IP’lar kabi markaziy boshqaruv. Admin yaratish roli sifatida alohida ajratilgan. |
| Administrator / klinika direktori | `/dashboard` | Umumiy admin paneli; `/users`, `/services` va boshqa admin yo‘llari. Klinik resurslarni boshqarish qoidalari eng keng. |
| Bosh shifokor / shifokor | `/doctor` | Bemorlar, navbat, xizmatlar, shifokor hisoboti; klinik yozuvlar, ko‘riklar, retseptlar va Gormonik Plus yordamchi moduli. |
| Laboratoriya menejeri / natijalar xodimi | `/labaratoriya` | Laboratoriya bemorlari/navbati/xizmatlari/hisobotlari, lab katalogi va natijalarni kiritish oqimlari. |
| Hamshira | `/hamshiralar` | Bemorlar, navbat, xizmatlar va hisobot. |
| Bosh hamshira | `/bosh-hamshira` | Statsionar xona/to‘lov bilan bog‘liq oqimlar; alohida `head_nursing` marshrut guruhi. |
| Kabinet xodimi | `/kabinet` | Bemorlar, kartalar, navbat, statsionar joylar, xizmatlar va hisobotlar. |
| Tor mutaxassis | `/mutaxassis` | O‘ziga tegishli tor mutaxassis ko‘rigi va bemorlar oqimi. |
| Registrator / qabul | `/patients` | Bemorlar, qabul navbati va statsionar joylar. |
| Call-markaz | `/call-center` | Call-markaz, bemorlar va qabul navbati. |
| Kassir | `/kassa` | Kassa, chek, to‘lov/navbat, qarzdorlik va kassir hisobotlari. Alohida kassa sessiyasi (`ADMIN`/`CASHIER`) ham bor. |
| Buxgalter / moliya | `/kassa-admin` | Kassa ko‘rsatkichlari, xizmatlar, kassirlar, xarajatlar va hisobotlar. |
| Kadrlar bo‘limi | `/kadrlar` | Xodimlar va kadrlar profillari, bo‘limlar, akkauntlar, obyektivka. |
| Marketing / PR | Dashboard hisobotlari | Hisobot ko‘rinishlari; cheklangan panel. |
| IT / texnik yordam | `/settings` | Sozlamalarga kirish. |
| Ta’minot va xarid | `/taminot` | Ta’minot buyurtmalari va xaridlar. |
| Farmatsevt | `/farmatsevt` | Dorixona mahsulotlari/zaxiralari va ta’minot bilan bog‘liq oqimlar. |
| Oshpaz / xo‘jalik | `/oshxona` | Oshxona mahsulotlari va oshxona xodimlari/ta’minot oqimi. Xo‘jalik roli ham shu kabinetga yo‘naltiriladi. |
| Yurist / xavfsizlik | `/portal-unavailable` | Rolda kabinet hozircha mavjud emas deb yo‘naltiriladi. |

Kadrlar modulida yuqoridagilarga qo‘shimcha ravishda maxsus mutaxassis rollari `NARROW_SPECIALISTS` ro‘yxatidan dinamik hosil qilinadi. Eski `doctor` roli moslik uchun saqlangan; yangi rolda `shifokor` ishlatiladi. Rol nomlarining apostrof/bo‘shliq variantlari normallashtiriladi.

### Ruxsatlar qanday ishlaydi

- `lib/admins/portal-routes.ts` admin rol nomini JWT `routeGroup` ga aylantiradi, kirishdan keyingi URL’ni, cheklangan navigatsiyani va resurs bo‘yicha GET/PUT ruxsatlarini belgilaydi.
- `lib/auth/constants.ts` xodim kabinetlari URL prefikslarini va qaysi staff role qaysi prefiksga kirishini belgilaydi.
- `lib/portal/sections.ts` umumiy portal bo‘limlari (xodim, bemor, navbat, statsionar, xizmat, hisobot, sozlama) uchun sahifa darajasidagi rol cheklovlarini belgilaydi.
- Bo‘lim xodimini boshqarish `canManageDepartmentStaff` orqali: to‘liq admin yoki shu bo‘limning tegishli route group’i. Kadrlar uchun HR guruhiga alohida ruxsat tekshiruvi bor.
- `adminCanAccessClinicResource` clinic data API darajasida ruxsatni tekshiradi. Cheklangan rollarga PUT odatda berilmaydi; resurslar rol bo‘yicha toraytiriladi.
- Superadmin uchun `/security-center` access route-group-аар хос; clinic resource endpoint uchun `adminCanAccessClinicResource` superadmin sessiyasiga ruxsat qaytarmaydi. Security API’lar alohida himoyalangan.

## 3. Foydalanuvchi oqimlari

### Qabul va bemor

Registrator/call-markaz bemor kartasini qidiradi yoki yaratadi, telefon va shaxsiy ma’lumotlarni qayd etadi, xizmat/uchrashuv so‘rovini yoki navbatni shakllantiradi. Bemorning asosiy registri PostgreSQL’da; klinik tarix, tekshiruvlar va ayrim modul ma’lumotlari clinic-resource JSON qatlamida yuritiladi. Bemor sahifalari: `/patients`, kabinetlarning `/bemorlar` sahifalari, `/appointments`.

### Shifokor va mutaxassis

Shifokor navbatdan bemorni ochadi, ko‘rik/klinika hujjatini to‘ldiradi, xizmat natijalarini va retseptlarni kiritadi, kerak bo‘lsa laboratoriya yoki boshqa bo‘limga yo‘naltiradi. Klinik yordamchi kutubxonalarda dastlabki ko‘rik, navbatchi ko‘rik, statsionar qabul ko‘rigi, qo‘shma ko‘rik, epikriz, konsultatsiya, retsept, klinik tarix va hujjat chop etish alohida ajratilgan. `/api/doctor/*` va `/api/gormonik-plus` yo‘llari tegishli amallarni bajaradi.

### Laboratoriya

Laboratoriya navbatni ko‘radi, tahlil katalogi va narxlardan foydalanadi, natijalarni qayd qiladi va hisobot tuzadi. `lib/laboratory` qiymat parse qilish, natijani talqin qilish, maslahat qoidalari, xulosa drafti va ish hisobotini yig‘ish yordamchilarini o‘z ichiga oladi. Asosiy API: `/api/laboratory/queue`, `/api/laboratory/reports`, `/api/lab-orders`, `/api/lab-price`.

### Statsionar

Statsionar joylar/palatalar, qabulga yaroqlilik, xona va yotoq hisoblari, bemor jinsi bo‘yicha moslik, xona to‘lovi holati, to‘lovni belgilash, epikriz va qabul ko‘rigi alohida modullarda. Sahifalar `/joylar`, `/kabinet/joylar`; bosh hamshira uchun xona to‘lov API’si `/api/head-nurse/room-payments`.

### Kassa va moliya

Kassir bemorni yoki to‘lov navbatini tanlaydi, xizmat invoice’ini yaratadi, to‘lovlarni usul bo‘yicha qabul qiladi, chekni ko‘radi/chop etadi, qarz holatini yuritadi. Kassa administratori kassir, xarajat, qarz, refund/correction, audit, statistika va hisobotlarni boshqaradi. `lib/kassa` invoice/to‘lov, qarz, xarajat, hisobot, PDF/Excel eksport, QR/ESC-POS chek va printer sozlamalarini qamrab oladi. Kassa ma’lumotlar bazasi uchun alohida `prisma/kassa/schema.prisma` mavjud.

### Kadrlar, bo‘lim va ta’minot

Kadrlar xodim profilini, bo‘limni, lavozim/rolni va akkauntni yuritadi; xodimlar ro‘yxati/overview, obyektivka va profil API’lari mavjud. Ta’minot xodimi buyurtma yaratadi va qabul qiladi; buyurtma qabul qilinganda ta’minot/dorixona/oshxona inventari bilan bog‘lanadi. Dorixona va oshxona kabinetlari o‘z mahsulot resurslariga cheklangan kiradi.

## 4. Sahifalar katalogi

- **Ommaviy va kirish:** `/`, `/landing`, `/ariza`, `/auth/login`, `/auth/registration`, `/auth/reset`, `/auth/superadmin`, `/portal-unavailable`.
- **Admin:** `/dashboard` va `contracts`, `departments`, `medical-service-groups`, `medical-services`, `partners`, `products`, `reports`, `rooms`, `service-types`, `xodimlar` ichki sahifalari; shuningdek `/users`, `/patients`, `/appointments`, `/joylar`, `/services`, `/reports`, `/settings`, `/security-center`.
- **Kadrlar:** `/kadrlar`, `/kadrlar/xodimlar`.
- **Klinik kabinetlar:** `/doctor`, `/doctor/bemorlar`, `/doctor/navbat`, `/doctor/xizmatlar`, `/doctor/hisobotlar`; `/hamshiralar` va mos bemor/navbat/xizmat/hisobot sahifalari; `/bosh-hamshira`; `/labaratoriya` va mos bemor/navbat/xizmat/hisobot sahifalari; `/mutaxassis` va bemorlar; `/kabinet` va bemor/navbat/xizmat/hisobot/kartalar/joylar.
- **Boshqa bo‘limlar:** `/farmatsevt`, `/oshxona`, `/taminot`, `/call-center`, `/callcenter`, `/kassir`.
- **Kassa:** `/kassa/login`, kassa bosh sahifasi, chek ro‘yxati va chek tafsiloti, kassa hisoboti; `/kassa-admin` va hisobot/kassir/xarajat/xizmat sahifalari.

## 5. API katalogi

API’lar `app/api/**/route.ts` ostidagi Next.js route handler’lardir. Quyidagi katalog yo‘nalishlar bo‘yicha; HTTP method’lar har bir route faylida alohida aniqlanadi.

| Yo‘nalish | Endpoint’lar | Vazifa |
|---|---|---|
| Auth | `/api/auth/admin-login`, `staff-login`, `superadmin-login`, `me`, `resolve-session`, `logout`, `forgot-password`, `reset-password`, `staff-role` | Login, sessiyani aniqlash, rolni tekshirish, chiqish va parolni tiklash. |
| Legacy login/ro‘yxat | `/api/login`, `/api/staff/login`, `/api/reg` | Moslik yoki alohida ro‘yxatdan o‘tish/login oqimlari. |
| Klinik ma’lumot | `/api/clinic-data/[key]`, `/api/patients` | Klinik JSON resurslari va bemorlar registri. `key` ruxsat etilgan resurs katalogi bilan tekshiriladi. |
| Ommaviy qabul | `/api/public/clinic-info`, `/api/public/appointment-request`, `/api/appointment-requests` | Klinika ochiq ma’lumoti va qabul so‘rovlarini qabul qilish/boshqarish. |
| Kadrlar va staff | `/api/kadrlar/departments`, `department-users`, `employee-profiles`, `objektivka`, `staff-accounts`, `users-overview`; `/api/doctors/staff`, `/api/nurses/staff`, `/api/laboratory/staff`, `/api/reception/staff`, `/api/pharmacists/staff`, `/api/call-center/staff`, `/api/kitchen/staff` | Bo‘lim/xodim profillari va tegishli lavozim xodim ro‘yxatlari. |
| Shifokor | `/api/doctor/queue`, `/api/doctor/reports`, `/api/kabinet/doctors`, `/api/doctor/gormonik-plus/{visits,drugs,reviews,settings,assist}`, `/api/gormonik-plus` | Navbat, klinik hisobot, shifokor ro‘yxati va Gormonik Plus konsultatsiya vositalari. |
| Laboratoriya | `/api/laboratory/queue`, `/api/laboratory/reports`, `/api/lab-orders`, `/api/lab-price` | Lab navbati, ish hisoboti, buyurtma va narx. |
| Hamshira/statsionar | `/api/head-nurse/room-payments` | Xona to‘lovi holatini boshqarish. |
| Kassa | `/api/kassa/{users,services,invoices,payment-types,payment-queue,patients/search,debts,expenses,expense-debts,reports}`; invoice/expense id ostida `payments`, invoice’da `print` | Invoice/to‘lov, navbat, bemor qidirish, qarz, xarajat, hisobot, chek. |
| Kassa admin | `/api/kassa/admin/{stats,refunds,audit-logs,corrections/income,corrections/expense,debts/cancel}` | Statistika, refund, audit, kirim/xarajat tuzatish va qarzni bekor qilish. |
| Printer | `/api/kassa/print/setup` | Kassa printer sozlamasi. |
| Ta’minot | `/api/supply/orders`, `/api/supply/orders/accept`, `/api/supply/orders/[id]/receive` | Buyurtmalar, tasdiqlash va qabul qilish. |
| Admin ma’lumotlari | `/api/admin/login-meta`, `touch-login`, `create-portal-admin`, `update-portal-admin`, `sync-mongo-password`, `financial-reports`, `data-modules/patients-registry`, `data-modules/kassa/[module]` | Admin hisoblari, login metama’lumoti va data-module amallari. |
| Xavfsizlik | `/api/security/users`, `logs`, `branches`, `blocked-ips` | Tizim user’lari, audit/xavfsizlik loglari, filiallar va IP bloklari. |
| Klinika brendi | `/api/klinika/name`, `/api/klinika/logo`, `/api/klinika/adminInfo` | Klinika nomi, logo va admin ma’lumoti. |
| Yordamchi | `/api/assistant/chat` | Tizimdagi ma’lumot va sahifalar bo‘yicha assistent javoblari. |

## 6. Ma’lumot va saqlash qatlamlari

- **PostgreSQL/Supabase:** migratsiyalar klinikalar, foydalanuvchilar/profillar, bemorlar, appointment requests, kassa schema, filiallar, laboratoriya va Gormonik Plus shifokor modulini yaratadi. Bemor identifikatoriga JSHSHIR, jins/tug‘ilgan sana va yo‘llagan shifokor kabi maydonlar migratsiyalar bilan qo‘shilgan. Multi-clinic RLS’ni kuchaytiruvchi migratsiya mavjud.
- **Clinic-resource qatlam:** `/api/clinic-data/[key]` orqali `patients`, `departments`, `rooms`, service katalog/narxlar, partners/contracts, xodim ro‘yxatlari, clinic settings, lab catalog, queue, inpatient admissions, supply orders/purchases, kadrlar profillari kabi 25 ta resurs kaliti ishlatiladi. `lib/clinic-data` validatsiya, default qiymat, modul katalogi va import/export’ni boshqaradi. Ayrim yozuvlar tarixiy JSON saqlash modeli sifatida belgilangan.
- **Bemor registri:** `patients-registry` alohida modul bo‘lib, PostgreSQL’dagi karta raqami, FIO va telefon kabi indeks ma’lumotini clinic JSON qatlamidan ajratadi.
- **Kassa DB:** `prisma/kassa/schema.prisma` va `lib/kassa/prisma.ts`; Prisma generate/seed/check skriptlari mavjud.
- **Filial:** sessiya ixtiyoriy `databaseName` saqlashi mumkin; validatsiya nomni kichik harf/raqam/underscore formatiga cheklaydi. Filial yaratish va provisioning `lib/filials`/security API orqali.
- **Migratsiya va seed:** `npm run db:migrate`, `db:check`, `db:seed`, `db:ensure-superadmin`; kassa uchun `db:kassa:generate`, `db:kassa:seed`, `db:kassa:studio`.

## 7. Kod bo‘limlari va funksiyalar xaritasi

| Papka | Mas’uliyati / asosiy funksiyalar |
|---|---|
| `app/` | UI sahifalar, layout’lar va API route handler’lar. URL tuzilmasi yuqoridagi kataloglarda. |
| `components/`, `hooks/` | Qayta ishlatiladigan UI, forma, jadval, navigatsiya va client holati. |
| `lib/auth/` | JWT imzolash/tekshirish, cookie, sessiyani so‘rovdan aniqlash, auth guard, reset va kassa proxy. |
| `lib/admins/`, `lib/kadrlar/`, `lib/staff-portal/`, `lib/users/` | Rol katalogi, login yo‘naltirish, xodim/admin CRUD va xodimlar ko‘rinishlari. |
| `lib/clinic-data/`, `lib/db/`, `lib/filials/` | Klinik resurs kalitlari, payload tekshirish/import-export, PostgreSQL pool/query/migratsiya, filial va request context. |
| `lib/patients/` | Bemor normallashtirish/birlashtirish, klinik ko‘riklar, natijalar, retsept, tarix, epikriz, hujjat va chop etish. |
| `lib/queue/`, `lib/inpatient/`, `lib/appointment-requests/` | Navbat, bo‘limga yo‘naltirish, statsionar qabul/joy/to‘lov qoidalari va qabul so‘rovi intake. |
| `lib/laboratory/`, `lib/laboratory-staff/` | Lab katalogi, narx, natija talqini, maslahat va hisobot, xodimlar. |
| `lib/kassa/`, `prisma/kassa/` | Kassa sessiyasi, invoice/to‘lov/qarz/xarajat/hisobot, chek/PDF/QR/ESC-POS, Prisma schema. |
| `lib/supply/`, `lib/pharmacy/`, `lib/pharmacists/`, `lib/kitchen/` | Ta’minot buyurtmasi, inventory, dorixona va oshxona mahsulotlari/xodimlari. |
| `lib/doctors/`, `lib/nurses/`, `lib/reception/`, `lib/partners/`, `lib/contracts/`, `lib/services/`, `lib/service-types/`, `lib/service-groups/`, `lib/clinic-rooms/`, `lib/clinic-departments/` | Tegishli katalog tiplari, boshlang‘ich ma’lumot va DB/repository yordamchilari. |
| `lib/assistant/` | So‘rov niyatini aniqlash, user konteksti, sahifa navigatsiyasi, klinika snapshot’i va javob yig‘ish. |
| `lib/server/`, `lib/db/` | Rate limit, IP blok, audit/security log, superadmin API gate, clinic service va DB. |
| `scripts/`, `supabase/migrations/` | DB seed/migratsiya, deploy, backup, kassa birlashtirish va tekshiruv yordamchi skriptlari. |

### Muhim aniq yordamchi funksiyalar

- **Rol:** `adminRoleLabelToJwtRouteGroup`, `adminHomePathForRouteGroup`, `adminRouteGroupsAllowedForPath`, `adminRestrictedNavLinks`, `adminCanAccessClinicResource`, `staffGroupBasePath`.
- **Ruxsat:** `canManageDepartmentStaff`, `canAccessKadrlarHr`, `isClinicPortalSession`, `isKassaSession`, `verifySessionToken`.
- **Kadrlar:** `resolveKadrlarRole`, `departmentHomePath`, `normalizeDepartmentGroup(s)`, `roleMatchesDepartment`, `departmentRequiredForRole`.
- **Resurslar:** `isClinicResourceKey`, `validate-payload`, `modulesByCategory`, `export-import` helper’lari.
- **Bemor/klinika:** `map-api-patient`, `normalize-patient-row`, `merge-clinical-patients`, `primary-examination`, `duty-doctor-examination`, `admission-examination`, `joint-examination`, `clinical-history`, `prescriptions`, `stage-epicrisis`, `print-clinical-document`.
- **Navbat/statsionar:** `doctor-queue`, `laboratory-queue`, `post-payment-items`, `suggested-labs`, `admission-eligibility`, `room-beds`, `room-payment-status`, `mark-room-payment`.
- **Laboratoriya:** `parse-lab-value`, `interpret-results`, `lab-advice-rules`, `lab-conclusion-draft`, `build-work-report`.
- **Kassa:** `invoice-payments`, `payment-queue`, `debts`, `expenses`, `expense-payments`, `expense-debts`, `reports`, `export-report`, `export-receipt-pdf`, `receipt-qr`, `receipt-escpos`, `receipt-printer`.
- **Xavfsizlik:** `auth-rate-limit`, `ip-block`, `audit-log`, `security-log`, `require-superadmin-api`.

## 8. Ishga tushirish va skriptlar

Node.js muhitida `npm install`, so‘ng `npm run dev` ishlab chiqish serverini ishga tushiradi. `npm run build` Next build’dan keyin standalone build tayyorlaydi; `npm start` production serverni ishga tushiradi. DB buyruqlari uchun `.env.local` da mos PostgreSQL/Supabase va JWT sozlamalari bo‘lishi kerak; maxfiy qiymatlarni hujjat yoki repozitoriyga ko‘chirmang. `npm run lint` ESLint’ni ishga tushiradi. Kengaytirilgan merge/deploy/seed vazifalari `package.json` scripts ro‘yxatida bor.

## 9. Tekshirilishi kerak bo‘lgan operatsion nuqtalar

1. Repo README hozircha faqat standart Next.js starter matnini beradi; haqiqiy setup va arxitektura ma’lumotlari alohida yig‘ilgan.
2. Clinic-resource JSON qatlam va PostgreSQL bemor registry parallel ishlaydi. Bemorning qaysi qismi qaysi manbada kanonik ekanini amaliy deploy konfiguratsiyasi bilan tasdiqlash kerak.
3. Ayrim rollar kodda kabineti yo‘q (`no_portal`) deb yo‘naltirilgan; bu hozirgi kod xulqi, biznesda kutilgan kelajak holatini bildirmaydi.
4. Sahifa/API mavjudligi ularning har bir harakati production’da ishlashi yoki barcha rollarga ruxsat etilganini o‘zi bilan kafolatlamaydi. Ruxsatlar va HTTP method’lar tegishli route handler’da ham tekshirilishi kerak.
5. `.env.local` bor, lekin maxfiy ma’lumot xavfsizligi uchun uning qiymatlari ushbu qo‘llanmaga kiritilmadi.

## 10. Manba xaritasi

Rollar va auth: `lib/admins/portal-routes.ts`, `lib/kadrlar/roles.ts`, `lib/auth/constants.ts`, `lib/auth/session-jwt.ts`, `lib/portal/sections.ts`. Ma’lumot modullari: `lib/clinic-data/keys.ts`, `lib/clinic-data/module-catalog.ts`. Sahifalar `app/**/page.tsx`, API `app/api/**/route.ts`, DB tarixi `supabase/migrations/`, kassa schema `prisma/kassa/schema.prisma`.
