# Garmonik Plus Klinik — Dizayn va Arxitektura Prompt

## 🎯 Maqsad

Garmonik Plus Klinik — tibbiyot klinikasi boshqaruv tizimi. Bemorlar, shifokorlar, kassir, farmatsevt, laborant va boshqa xodimlar uchun yagona platforma.

---

## 📊 Foydalanuvchi rollari va imkoniyatlari

### 1. Super Admin (Security Center)
- Barcha foydalanuvchilarni boshqarish
- Filial qo'shish/o'chirish
- Xavfsizlik loglarini ko'rish
- Bloklangan IP lar
- Tizim sozlamalari

### 2. Klinika direktori (Admin)
- Bemorlar bazasi
- Shifokorlar va xodimlar
- Moliyaviy hisobotlar
- Xizmatlar va narxlar
- Kassa boshqaruvi

### 3. Shifokor (Doctor)
- Bemorlar ro'yxati
- Navbat (queue)
- Tashxislar (diagnosis)
- Retseptlar
- Tibbiy hujjatlar

### 4. Hamshira (Nurse)
- Bemorlarni kuzatish
- Davolash jadvali
- Palatalar
- Bemorlarni qabul qilish

### 5. Kassir (Cashier)
- To'lovlar
- Cheklar
- Qarzlar
- Xarajatlar
- Kassa hisobotlari

### 6. Farmatsevt (Pharmacist)
- Dorilar ombori
- Buyurtmalar
- Yetkazib berish
- Qoldiq nazorati

### 7. Laborant (Laboratory)
- Tahlil natijalari
- Navbat
- Bemorlarni qabul qilish

### 8. Kabinet (Reception)
- Bemorlarni ro'yxatdan o'tkazish
- Navbat yaratish
- Karta ochish

---

## 🏠 Sahifalar va navigatsiya

### Asosiy sahifalar
```
/ — Bosh sahifa (dashboard)
/auth/login — Kirish
/auth/reset — Parol tiklash
/kassa — Kassa paneli
/kassa-admin — Kassa admin
/doctor — Shifokor paneli
/hamshiralar — Hamshira paneli
/kabinet — Qabul kabineti
/laboratoriya — Laboratoriya
/farmatsevt — Farmatsevt
/oshxona — Oshxona
/taminot — Ta'minot
/security-center — Xavfsizlik markazi
/reports — Hisobotlar
/settings — Sozlamalar
/users — Foydalanuvchilar
/patients — Bemorlar
```

### Har bir panelda:
- **Sidebar** — navigatsiya menyu
- **Top bar** — qidiruv, foydalanuvchi, chiqish
- **Asosiy kontent** — jadval, forma yoki dashboard

---

## 🎨 Dizayn tizimi

### Ranglar
```
Primary:    #6366f1 (Indigo) — asosiy tugmalar, havolalari
Secondary:  #8b5cf6 (Violet) — qo'shimcha elementlar
Success:    #10b981 (Green)  — muvaffaqiyat, tasdiqlash
Warning:    #f59e0b (Amber)  — ogohlantirish
Danger:     #ef4444 (Red)    — xatolik, o'chirish
Info:       #3b82f6 (Blue)   — ma'lumot
Background: #f8fafc (Slate-50)
Card:       #ffffff
Text:       #1e293b (Slate-800)
Muted:      #64748b (Slate-500)
Border:     #e2e8f0 (Slate-200)
```

### Tipografiya
```
Font: Inter yoki system-ui
H1: 24px, bold
H2: 20px, semibold
H3: 16px, semibold
Body: 14px, normal
Small: 12px, normal
```

### Komponentlar
- **Card** — oq fon, yumaloq burchaklar (8px), soyalar
- **Button** — primary, secondary, danger, ghost variantlar
- **Input** — label, placeholder, error holati
- **Table** — sarlavha, qatorlar, pagination
- **Modal** — o'rtada, overlay, yopish tugmasi
- **Toast** — pastki o'ng burchakda, avtomatik yopiladi
- **Badge** — status ko'rsatkich (active, inactive, pending)

---

## 📱 Responsive dizayn

```
Desktop:  1280px+ — to'liq ko'rinish
Tablet:   768px-1279px — yig'ilgan sidebar
Mobile:   <768px — hamburger menu, kartalar
```

---

## 🔄 Asosiy jarayonlar

### 1. Bemor qabul qilish
```
Kabinet → Bemor kartasi → Navbat → Shifokor → Tashxis → Dori → Kassir → Chek
```

### 2. Kassa jarayoni
```
Bemor tanlash → Xizmat tanlash → To'lov → Chek → Tasdiqlash
```

### 3. Navbat jarayoni
```
Kabinet yaratadi → Navbat ko'rsatiladi → Shifokor chaqiradi → Qabul
```

### 4. Dori jarayoni
```
Shifokor retsept → Farmatsevt qabul → Yetkazib berish → Bemor oladi
```

---

## 🛡️ Xavfsizlik

- JWT token (httpOnly cookie)
- Role-based access control
- Rate limiting
- IP bloklash
- Parol bcrypt (cost 12)
- CSRF himoyasi
- XSS himoyasi
- SQL injection himoyasi

---

## 📦 Texnologiyalar

```
Frontend:  Next.js 16, React 19, TypeScript
Styling:   Tailwind CSS 4
UI:        shadcn/ui, Radix UI
Charts:    Recharts
PDF:       jsPDF
Excel:     xlsx
Auth:      jose (JWT)
DB:        PostgreSQL, Prisma
Deploy:    PM2, Nginx
```

---

## 🎯 Dizayn prinsiplari

1. **Minimalizm** — keraksiz elementlar yo'q
2. **Qulaylik** — 3 bosqichdan ko'p emas
3. **Aniqlik** — har bir narsa ma'noli
4. **Tezlik** — sahifa yuklanishi < 2s
5. **Muvaffaqiyat** — muvaffaqiyatli harakatlar tasdiqlanadi
6. **Xatolik** — xatoliklar aniq va tushunarli
7. **Accessibility** — keyboard navigatsiya, aria-labels

---

## 📋 Sahifa tartibi (har bir panel)

```
┌─────────────────────────────────────────────────────────┐
│  Sidebar  │  Top Bar (search, user, logout)             │
│           ├─────────────────────────────────────────────┤
│  Nav      │                                             │
│  Menu     │  Asosiy kontent                             │
│           │  - Dashboard: statistikalar, grafiklar      │
│           │  - Jadval: qidiruv, filtrlar, pagination    │
│           │  - Forma: validatsiya, saqlash              │
│           │  - Kartalar: ma'lumot kartalari             │
│           │                                             │
└─────────────────────────────────────────────────────────┘
```

---

## 🎨 Dizayn misoli (Dashboard)

```
┌─────────────────────────────────────────────────────────┐
│  🏥 Garmonik Plus Klinik          🔍  👤 Admin  ⬇      │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐       │
│  │ Bemorlar│ │ Navbat  │ │ To'lovlar│ │ Xizmatlar│       │
│  │  1,234  │ │   45    │ │  2.5M   │ │   89    │       │
│  └─────────┘ └─────────┘ └─────────┘ └─────────┘       │
│                                                         │
│  ┌─────────────────────┐ ┌─────────────────────┐       │
│  │                     │ │                     │       │
│  │   Grafik            │ │   Oxirgi harakatlar │       │
│  │   (Chart)           │ │   (Activity)        │       │
│  │                     │ │                     │       │
│  └─────────────────────┘ └─────────────────────┘       │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## 📝 Qo'shimcha talablar

1. **Til:** O'zbek tili (asosiy), Rus tili (qo'shimcha)
2. **Sana formati:** DD.MM.YYYY
3. **Vaqt formati:** HH:MM
4. **Pul formati:** so'm (UZS) — 1 000 000 so'm
5. **Telefon formati:** +998 XX XXX XX XX
6. **Chop etish:** PDF, Excel, CSV
7. **E-mail:** Xabarnomalar, hisobotlar
8. **SMS:** Navbat eslatmalari (ixtiyoriy)

---

## 🚀 Dizayn jarayoni

1. **Dashboard** — statistikalar, grafiklar, oxirgi harakatlar
2. **Jadvallar** — qidiruv, filtrlar, pagination, export
3. **Formalar** — validatsiya, saqlash, xatoliklar
4. **Kartalar** — ma'lumot kartalari, aksiyalar
5. **Modallar** — tasdiqlash, ma'lumot kiritish
6. **Hisobotlar** — grafiklar, jadvallar, export

---

**Ushbu prompt asosida sayt dizaynini chizishingiz va kodni qayta yozishingiz mumkin.** 🎨
