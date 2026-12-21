# API Endpoints Documentation - Coffee Sales Tracker

เอกสารฉบับนี้สรุปรายการ Endpoint ที่ใช้ในแอปพลิเคชัน Urban Street Coffee Tracker แบ่งเป็น 2 ส่วน คือ Internal Proxy (Next.js) และ Google Apps Script (GAS) ที่อ่าน/เขียน Google Sheets

```
Browser ──► /api/proxy (Next.js, ต้องล็อกอิน) ──► GAS Web App (ต้องมี token) ──► Google Sheets
```

## 1. Internal Proxy API (Next.js Server)

เบราว์เซอร์ไม่รู้ URL และ token ของ GAS เลย: ส่งมาแค่ชื่อใบงานกับ action แล้ว proxy เติม URL และ token ฝั่ง server

- **Endpoint**: `/api/proxy`
- **ต้องล็อกอิน**: ไม่มี session ของ NextAuth จะได้ `401 Unauthorized`
- **ใบงานที่อนุญาต**: `menu`, `sales` เท่านั้น (อื่นๆ ได้ `400`)

| Method | รูปแบบคำขอ | หน้าที่ |
| :--- | :--- | :--- |
| **GET** | `/api/proxy?sheet=menu` | อ่านทั้งใบงาน |
| **POST** | `{ "action": "add" \| "update" \| "delete", "sheet": "...", "id"?: ..., "where"?: {...}, "payload"?: {...} }` | เพิ่ม / แก้ไข / ลบแถว (`where` ดูหัวข้อ Void) |

**การตอบกลับ**
- สำเร็จ: ส่ง JSON จาก GAS ต่อให้ตามเดิม
- GAS ตอบ `{ "error": ... }` (GAS ตอบ 200 เสมอ): proxy แปลงเป็น `502` พร้อม `details` เพื่อให้แอปรู้ว่าบันทึกไม่สำเร็จ
- ต่อ GAS ไม่ได้ / GAS ตอบไม่ใช่ JSON: `502`

### Environment Variables (Next.js)

| ตัวแปร | คำอธิบาย |
| :--- | :--- |
| `GAS_API_URL` | URL ของ GAS Web App (`.../exec`) ใช้ฝั่ง server เท่านั้น ห้ามขึ้นต้นด้วย `NEXT_PUBLIC_` |
| `GAS_API_TOKEN` | token ลับ ต้องตรงกับ Script Property `API_TOKEN` ของ GAS |
| `NEXTAUTH_URL`, `NEXTAUTH_SECRET` | ตั้งค่า NextAuth |
| `ADMIN_USERNAME`, `ADMIN_PASSWORD` | บัญชีเข้าระบบ |

> `NEXT_PUBLIC_SHEETY_API_URL` เป็นชื่อเดิม proxy ยังอ่านให้ถ้าไม่ได้ตั้ง `GAS_API_URL` แต่ควรเปลี่ยนชื่อ เพราะค่าที่ขึ้นต้นด้วย `NEXT_PUBLIC_` เคยถูกฝังไปในไฟล์ JS ฝั่งเบราว์เซอร์

---

## 2. Google Apps Script (Database)

สคริปต์อยู่ที่ [gas-script.gs](gas-script.gs) ทุกคำขอต้องมี `token` ตรงกับ Script Property `API_TOKEN` (GET ส่งเป็น query `token`, POST ส่งใน body) ถ้าไม่ตรง หรือยังไม่ได้ตั้ง `API_TOKEN` จะตอบ `{ "error": ... }`

### 📂 แผ่นงาน `menu` (รายการกาแฟ)

| Action | หน้าที่ |
| :--- | :--- |
| `GET ?action=get&sheet=menu` | ดึงรายการเมนูทั้งหมด (ชื่อ, ราคา, สี, สถานะเปิด/ปิด, ลำดับ) |
| `add` | เพิ่มเมนูใหม่ |
| `update` (ตาม `id`) | แก้ไขเมนู เช่น เปิด/ปิดเมนูที่ของหมด, เปลี่ยนลำดับ |
| `delete` (ตาม `id`) | ลบเมนูออกจากใบงานถาวร |

### 📂 แผ่นงาน `sales` (ประวัติการขาย)
บันทึก **1 แถว ต่อ 1 แก้ว** แก้วในออเดอร์เดียวกันใช้ `timestamp` เดียวกัน (หน้ารายงานนับจำนวนออเดอร์จาก timestamp ที่ไม่ซ้ำกัน)

| Column Header | คำอธิบาย |
| :--- | :--- |
| `timestamp` | เวลาที่ขาย (UTC, ISO 8601) เป็นเวลาที่กดขายจริง แม้ส่งช้าเพราะออฟไลน์ |
| `items` | ชื่อเมนู (1 รายการต่อแถว) |
| `total` | ราคาของแก้วนั้นๆ |
| `status` | `completed` หรือ `voided` |
| `saleId` | รหัสสุ่มของแก้ว แอปสร้างตอนกดขาย ใช้กันบันทึกซ้ำ |

#### 📋 โครงสร้าง JSON สำหรับ POST (เพิ่ม 1 แก้ว):
```json
{
  "action": "add",
  "sheet": "sales",
  "payload": {
    "timestamp": "2024-03-20T10:00:00.000Z",
    "items": "Espresso",
    "total": 60,
    "status": "completed",
    "saleId": "9f2c4e0b7a1d4c3e8b6f5a2d1c0e9b8a"
  }
}
```

#### 📋 การกันบันทึกซ้ำ
ถ้าใบงาน `sales` มีคอลัมน์ `saleId` แล้ว GAS ได้รับแก้วที่มี `saleId` ซ้ำกับแถวที่มีอยู่ จะไม่เพิ่มแถวใหม่และตอบ `{ "success": true, "duplicate": true }` (เกิดได้เมื่อ GAS บันทึกแล้วแต่คำตอบหายระหว่างทาง แอปจึงส่งซ้ำ) ถ้าไม่มีคอลัมน์นี้ ระบบยังทำงานได้แต่ไม่มีการเช็กซ้ำ

#### 📋 โครงสร้างข้อมูลสำหรับการยกเลิก (Void):
ใบงาน `sales` ไม่มีคอลัมน์ `id` จึงหาแถวด้วย `where` แทน:
```json
{ "action": "update", "sheet": "sales", "where": { "saleId": "<saleId>" }, "payload": { "status": "voided" } }
```
แถวเก่าที่บันทึกก่อนมีคอลัมน์ `saleId` ใช้เลขแถว (`_rowNumber` ที่ได้จาก GET) และ GAS จะแก้เฉพาะเมื่อแถวนั้นยังมี `timestamp` และ `items` ตรงกัน ถ้าแถวเลื่อนไปแล้ว (เช่น มีคนลบแถวในชีต) จะตอบ error ให้รีเฟรชแทนการแก้แถวผิด:
```json
{ "action": "update", "sheet": "sales", "where": { "row": 5, "timestamp": "2026-05-16T15:00:00.000Z", "items": "Latte" }, "payload": { "status": "voided" } }
```

---

## ⚡ Offline Synchronization
ออเดอร์ทุกรายการถูกเก็บลงคิว `offline_orders` ใน **LocalStorage ก่อน** แล้วจึงส่ง ([lib/offlineQueue.ts](../../urban-street-front-end/lib/offlineQueue.ts)):
1. ตอนกดบันทึก แอปเก็บออเดอร์พร้อม `timestamp` ณ เวลาขาย และ `saleId` ของแต่ละแก้ว
2. ส่งทีละแก้ว แก้วที่ GAS ยืนยันแล้วจะถูกลบออกจากคิวทันที ถ้าเน็ตหลุดกลางออเดอร์ จะเหลือในคิวเฉพาะแก้วที่ยังไม่ได้ส่ง
3. คิวถูกส่งอีกครั้งเมื่อเปิดหน้าขายหรือบันทึกออเดอร์ถัดไป ส่งเรียงจากเก่าไปใหม่ และไม่ส่งพร้อมกันสองรอบ
4. ส่งซ้ำด้วย `timestamp` และ `saleId` เดิมเสมอ: ยอดยังตกอยู่ในช่วงเวลาที่ขายจริง และ GAS ข้ามแก้วที่บันทึกไปแล้ว

---

## 🔐 ขั้นตอนตั้งค่า / อัปเดตระบบ (ทำตามลำดับเพื่อไม่ให้ระบบหยุด)
1. Deploy Next.js เวอร์ชันใหม่ (ทำงานกับ GAS เวอร์ชันเดิมได้)
2. สร้าง token ยาวแบบสุ่ม แล้วตั้ง `GAS_API_TOKEN` และ `GAS_API_URL` ใน Vercel (ลบ `NEXT_PUBLIC_SHEETY_API_URL` ทิ้ง) แล้ว redeploy
3. ใน Google Sheets: เพิ่มหัวคอลัมน์ `saleId` ในใบงาน `sales`
4. ใน Apps Script: ตั้ง Script Property `API_TOKEN` ให้ตรงกับข้อ 2, วางโค้ด `gas-script.gs` ใหม่ แล้ว Deploy > Manage deployments > แก้ deployment เดิมเป็น New version (URL เดิม)
5. URL เดิมเคยถูกส่งไปกับไฟล์ JS ฝั่งเบราว์เซอร์ หลังข้อ 4 URL นั้นใช้ไม่ได้ถ้าไม่มี token แล้ว
