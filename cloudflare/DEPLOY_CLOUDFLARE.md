# คู่มือการติดตั้งและ Deploy CatchME บน Cloudflare Pages + D1

โฟลเดอร์ `cloudflare/` คือเวอร์ชันใหม่ของ **CatchME — Medication Error Cat B Quick Reporter** ที่ย้ายจาก Google Apps Script + Google Sheets มาเป็น:

- **Frontend:** React 19 + TypeScript + Vite + PWA (รองรับ Web Speech API / ไมโครโฟนบนมือถือโดยตรง ไม่มี `iframe` บล็อก และกด Add to Home Screen ได้)
- **Backend API:** Cloudflare Pages Functions (`/api/*`)
- **Database:** Cloudflare D1 (SQLite) พร้อม Schema 7 ตาราง + ข้อมูลตั้งต้น (App Settings, LASA 15 คู่, HAD 29 รายการ)
- **Security:** เก็บ `GEMINI_API_KEY`, `TELEGRAM_BOT_TOKEN`, `ADMIN_PIN` ไว้ฝั่ง Server เท่านั้น ไม่ฝังในฝั่ง Client

---

## 1. ทดสอบรันบนเครื่อง (Local Development)

```bash
cd cloudflare
npm install

# 1. สร้างและรัน Migration ฐานข้อมูล D1 แบบ Local
npm run db:migrate:local

# 2. บิลด์ Frontend
npm run build

# 3. รัน Cloudflare Pages + Functions + Local D1
npm run dev:cf
```

เปิดเบราว์เซอร์ไปที่ `http://127.0.0.1:8788`

---

## 2. สร้างฐานข้อมูล D1 บน Cloudflare (ทำครั้งแรกครั้งเดียว)

1. ล็อกอิน Wrangler:
   ```bash
   cd cloudflare
   npx wrangler login
   ```
2. สร้างฐานข้อมูล D1:
   ```bash
   npx wrangler d1 create catchme-db
   ```
3. คัดลอกค่า `database_id` ที่ได้ไปแทนที่ `REPLACE_WITH_YOUR_D1_DATABASE_ID` ในไฟล์ `cloudflare/wrangler.toml`
4. รัน Migration ขึ้นฐานข้อมูลจริง (Remote D1):
   ```bash
   npm run db:migrate:remote
   ```
   คำสั่งนี้จะสร้างตารางทั้ง 7 ตาราง (`me_log`, `app_settings`, `audit_log`, `drug_master`, `lasa_master`, `had_master`, `me_review`) และโหลดบัญชียา **HAD 29 รายการ + LASA 15 คู่** ให้อัตโนมัติ

---

## 3. Deploy ขึ้น Cloudflare Pages (เชื่อม GitHub อัตโนมัติ — แนะนำ)

1. เข้า [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
2. เลือก Repository `kitzapat-svg/CatchME` และเลือก Branch ที่ต้องการ
3. ตั้งค่า Build Settings:
   - **Root directory:** `cloudflare`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. ผูก D1 Binding:
   - ไปที่ **Settings → Bindings → Add → D1 database**
   - Variable name: `DB`
   - D1 database: `catchme-db`
5. ตั้งค่า Secrets (แนะนำให้ตั้งที่ Cloudflare แทนการกรอกผ่านหน้าเว็บ):
   - ไปที่ **Settings → Variables and Secrets → Add** (เลือก Type: **Secret**)
   - `GEMINI_API_KEY` — คีย์ Google Gemini API (ใช้ทั้งถอดเสียงจากโหมดอัดเสียง AI และช่วยวิเคราะห์ข้อความ)
   - `ADMIN_PIN` — รหัส PIN ผู้ดูแลระบบ (หากไม่ตั้ง จะใช้ค่าใน `app_settings` ซึ่งเริ่มต้นที่ `8888`)
   - `TELEGRAM_BOT_TOKEN` และ `TELEGRAM_CHAT_ID` — (ไม่บังคับ) สำหรับแจ้งเตือน HAD แบบเรียลไทม์
6. กด **Save and Deploy** → จะได้ URL แบบ `https://<project>.pages.dev` (HTTPS ตรง ไม่มี iframe เปิดไมค์ได้ทันที!)

---

## 4. Deploy ผ่าน CLI โดยตรง (ทางเลือก)

```bash
cd cloudflare
npm run deploy
```

---

## 5. โครงสร้าง API Endpoints

| Endpoint | Method | หน้าที่ |
| :--- | :--- | :--- |
| `/api/health` | `GET` | ตรวจสอบสถานะระบบและการเชื่อมต่อ D1 |
| `/api/parse` | `POST` | วิเคราะห์ข้อความ (Rule/Gemini) หรือไฟล์เสียง (`audioBase64` → Gemini AI) |
| `/api/reports` | `GET` / `POST` | ดึงประวัติเฉพาะเครื่อง (`deviceSessionId`) / บันทึก Cat B Report ใหม่ |
| `/api/reports/:id` | `GET` / `PATCH` | ดูรายละเอียด / แก้ไข / ยกเลิก (`VOID`) |
| `/api/reviews` | `POST` | บันทึกผล Pharmacist ME Review |
| `/api/masters/had` | `GET` | ดึงบัญชียา HAD 29 รายการ |
| `/api/masters/lasa` | `GET` / `POST` | ดึงบัญชี LASA, ตรวจจับ Emerging LASA, และเลื่อนขึ้นบัญชีหลัก |
| `/api/analytics` | `POST` | สรุปสถิติ Safety Analytics และ Export UTF-8 BOM CSV (ต้องใช้ Admin PIN) |
| `/api/admin/*` | `POST` | ตรวจสอบ PIN, อ่าน/บันทึกการตั้งค่า, ทดสอบ Gemini & Telegram |
