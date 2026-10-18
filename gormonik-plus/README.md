# Gormonik Plus — Klinika boshqaruv tizimi

Endokrinologiya klinikasi uchun bir fayldan iborat veb-ilova.
Ikki filial: Toshkent (42 joy) va Buxoro (28 joy).

---

## Fayllar

| Fayl | Nima |
|---|---|
| `index.html` | To'liq tizim — bitta fayl, hamma narsa ichida |
| `joylar-eski.html` | Avvalgi soddaroq versiya (faqat joylar, kalendar, KPI) |
| `manba/` | Kodning bo'laklari — tahrirlash uchun qulay |
| `manba/yigish.py` | Bo'laklarni qayta `index.html` ga yig'adi |

---

## Bo'limlar

**Joylar** — ikki filial, xonalar va narxlar. Joy holatlari: bo'sh → bron →
keldi → davolanmoqda → chiqdi. Davolanish boshlanganda chiqish sanasi
avtomatik (boshlangan kun + 7). `+3 kun` tugmasi bilan uzaytiriladi.
Joy band bo'lsa ham keyingi bemorni yozib qo'yish mumkin — chiqish kunining
ertasi, soat 11:00 dan. Chiqishiga 2 kun qolganda ogohlantiradi.

**Bemorlar (CRM)** — to'liq kartochka: shikoyat, tashxis guruhi, manba,
shifokor, paket, holat, e'tiroz. 7 teginishli qayta aloqa ketma-ketligi
(darhol, o'sha kuni, 2, 4, 7, 14, 30-kun). Tizim bugun kimga qo'ng'iroq
qilish kerakligini o'zi ko'rsatadi.

**Kalendar** — uch shifokor uchun alohida, 30 daqiqalik slotlar.
Holatlar: yozilgan → keldi → o'tyapti → yopildi, yoki kelmadi / otmen
(sabab majburiy). Boshlanishiga 2 soat qolganda teskari hisob.
Jonli navbat — kelganlarni bo'sh vaqtga bir bosishda yozish.

**Tibbiy** — kirish ko'rigi, tahlillar, kunlik obход, muolaja varaqasi,
3-kun tashxis asoslanmasi, MKB kodi, chiqish xulosasi.
3-kun tahlil kiritilmasa va 4-kun holat baholanmasa — avtomatik ogohlantirish.

**Moliya** — to'lovlar, xarajatlar kategoriya bo'yicha, sof foyda, CSV eksport.

**Ombor** — kirim-chiqim, qoldiq, yaroqlilik muddati, kuchli ta'sirli dorilar.
Qoldiq minimaldan tushsa va muddat 30 kundan kam qolsa — ogohlantiradi.

**Xodimlar** — smena va navbatchilik jadvali, yaqin 7 kun.

**Hisobot** — call-markaz operatorlari (bron / keldi / konversiya),
marketing kanallari, shifokorlar, to'lganlik, o'rtacha chek. CSV eksport.

---

## Rollar

Yuqori o'ng burchakdagi tugmadan tanlanadi. Rolga qarab faqat o'z
bo'limlari ko'rinadi.

| Rol | Ko'radigan bo'limlar |
|---|---|
| Asoschi | Hammasi |
| Ish yurituvchi | Joylar, Bemorlar, Kalendar, Moliya, Ombor, Xodimlar, Hisobot |
| Bosh hamshira | Joylar, Ombor, Xodimlar |
| Shifokor | Joylar, Kalendar, Tibbiy |
| Registratura | Joylar, Bemorlar, Kalendar |
| Kassa | Moliya |
| Call-markaz | Bemorlar, Kalendar, Hisobot |

Rol — ish taqsimoti, parol emas. Haqiqiy himoya uchun server kerak.

---

## Ishga tushirish

Tizim claude.ai artifact sifatida ishlaydi — ma'lumotlar o'sha yerda
saqlanadi va hamma foydalanuvchiga bir vaqtda ko'rinadi.

Faylni oddiy brauzerda ochsangiz ham ishlaydi, lekin **ma'lumot
saqlanmaydi** — baza faqat claude.ai ichida mavjud.

Boshqa serverga ko'chirish uchun `save()` va baza ulanish qismini
o'z ma'lumotlar bazangizga (masalan Firebase yoki PostgreSQL) qayta
yozish kerak — `08-js-hisobot-navigatsiya.js` faylining oxirgi qismi.

---

## Kodni tahrirlash

1. `manba/` ichidagi kerakli faylni oching
2. O'zgartiring
3. `python3 manba/yigish.py` — `index.html` qayta yig'iladi

---

## Nima yo'q

Bular server talab qiladi va bu versiyada yo'q:

- SMS orqali kirish
- Telegram bot va xabarnomalar
- Haqiqiy offline rejim
- O'zbekiston serverida saqlash
- Avtomatik zaxira nusxa

---

## Ma'lumotlar tuzilmasi

Baza kolleksiyalari: `beds`, `pat`, `cal`, `med`, `pay`, `exp`,
`stock`, `mov`, `staff`, `shift`, `log`, `queue`.

Joy identifikatori: `filial-xona-joy`, masalan `tsh-201-1`.
Kalendar: `Shifokor__sana_vaqt`, masalan `Bobir_Umurov__2026-10-20_09:00`.

---

Gormonik Plus · Toshkent va Buxoro
