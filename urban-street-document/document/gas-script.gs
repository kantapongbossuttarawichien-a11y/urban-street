// ใบงานที่ Web App นี้ยอมให้อ่าน/เขียน
const ALLOWED_SHEETS = ["menu", "sales"];

// Token ลับต้องตรงกับ GAS_API_TOKEN ของ Next.js
// ตั้งค่าที่ Project Settings > Script Properties > API_TOKEN (ห้ามเขียนลงในโค้ดนี้)
function checkAuth_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty("API_TOKEN");
  if (!expected) return "API_TOKEN ยังไม่ได้ตั้งค่าใน Script Properties";
  if (typeof token !== "string" || token !== expected) return "Unauthorized";
  return null;
}

function getAllowedSheet_(sheetName) {
  if (ALLOWED_SHEETS.indexOf(sheetName) === -1) return null;
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
}

function doGet(e) {
  const params = (e && e.parameter) || {};

  const authError = checkAuth_(params.token);
  if (authError) return JSONResponse({ error: authError });

  const sheetName = params.sheet;
  const sheet = getAllowedSheet_(sheetName);
  if (!sheet) return JSONResponse({ error: "ไม่พบใบงานชื่อ: " + sheetName });

  const data = sheet.getDataRange().getValues();
  if (data.length < 1) return JSONResponse({ [sheetName]: [] });

  const headers = data[0];
  const rows = data.slice(1);

  const todayOnly = sheetName === "sales" && params.scope === "today";
  const today = todayOnly ? Utilities.formatDate(new Date(), "Asia/Bangkok", "yyyy-MM-dd") : "";
  const timestampCol = headers.indexOf("timestamp");
  const result = rows.map((row, index) => {
    if (todayOnly) {
      const date = new Date(row[timestampCol]);
      if (isNaN(date.getTime()) || Utilities.formatDate(date, "Asia/Bangkok", "yyyy-MM-dd") !== today) return null;
    }
    const obj = {};
    headers.forEach((header, i) => {
      obj[header] = row[i];
    });
    // เพิ่ม _rowNumber แยกออกมา เพื่อใช้ใน update โดยไม่ชนกับคอลัมน์ id
    obj._rowNumber = index + 2;
    return obj;
  }).filter(row => row !== null);

  const output = {};
  output[sheetName] = result;
  return JSONResponse(output);
}

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return JSONResponse({ error: "Invalid JSON body" });
  }

  const authError = checkAuth_(data.token);
  if (authError) return JSONResponse({ error: authError });

  const sheet = getAllowedSheet_(data.sheet);
  if (!sheet) return JSONResponse({ error: "Sheet not found: " + data.sheet });

  // Add the optional menu metadata column before writing; existing rows stay intact.
  if (data.sheet === "menu" && data.payload && Object.prototype.hasOwnProperty.call(data.payload, "details")) {
    const schemaLock = LockService.getScriptLock();
    schemaLock.waitLock(10000);
    try {
      const last = sheet.getLastColumn();
      const headers = sheet.getRange(1, 1, 1, last).getValues()[0];
      if (headers.indexOf("details") === -1) sheet.getRange(1, last + 1).setValue("details");
    } finally { schemaLock.releaseLock(); }
  }

  if (data.action === "addBatch") {
    const rows = data.payload && data.payload.rows;
    if (data.sheet !== "sales" || !Array.isArray(rows) || rows.length < 1 || rows.length > 50 || !rows.every(r => r && typeof r.saleId === "string" && /^[a-f0-9]{32}$/.test(r.saleId) && typeof r.items === "string" && typeof r.total === "number" && Number.isFinite(r.total) && r.total >= 0 && typeof r.timestamp === "string" && Number.isFinite(Date.parse(r.timestamp)) && r.status === "completed")) return JSONResponse({error:"Invalid batch"});
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      const col = headers.indexOf("saleId") + 1;
      if (!col) return JSONResponse({error:"Missing saleId column"});
      const last = sheet.getLastRow();
      const seen = new Set(last > 1 ? sheet.getRange(2, col, last - 1, 1).getValues().map(r => String(r[0])) : []);
      const pending = [];
      rows.forEach(r => { if (!seen.has(r.saleId)) { seen.add(r.saleId); pending.push(headers.map(h => r[h] === undefined ? "" : r[h])); } });
      if (pending.length) sheet.getRange(last + 1, 1, pending.length, headers.length).setValues(pending);
      SpreadsheetApp.flush();
      return JSONResponse({success:true});
    } finally { lock.releaseLock(); }
  }

  if (data.action === "add") {
    const payload = data.payload || {};
    // ล็อกไว้เพื่อให้การเช็ก saleId ซ้ำกับการเพิ่มแถวเกิดต่อกันโดยไม่มีคำขออื่นแทรก
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];

      // กันบันทึกซ้ำ: ถ้าใบงานมีคอลัมน์ saleId และมีแถวที่ saleId เดียวกันอยู่แล้ว ไม่ต้องเพิ่มอีก
      // (เกิดได้เมื่อแอปส่งซ้ำหลังจากเน็ตหลุดระหว่างรอคำตอบ)
      const saleIdCol = headers.indexOf("saleId") + 1;
      if (saleIdCol > 0 && payload.saleId && columnHasValue_(sheet, saleIdCol, payload.saleId)) {
        return JSONResponse({ success: true, duplicate: true });
      }

      const newRow = headers.map(h => payload[h] !== undefined ? payload[h] : "");
      sheet.appendRow(newRow);
      return JSONResponse({ success: true });
    } finally {
      lock.releaseLock();
    }
  }

  if (data.action === "update") {
    const allData = sheet.getDataRange().getValues();
    const headers = allData[0];

    const target = findRowToUpdate_(allData, data);
    if (target.error) return JSONResponse({ error: target.error });
    const rowNumber = target.row;

    for (let key in data.payload) {
      if (key === "_rowNumber") continue; // ข้ามฟิลด์ internal
      const colIndex = headers.indexOf(key) + 1;
      if (colIndex > 0) {
        sheet.getRange(rowNumber, colIndex).setValue(data.payload[key]);
      }
    }
    return JSONResponse({ success: true });
  }

  // ลบแถวออกจาก Google Sheets ถาวร โดยค้นหาจาก id
  if (data.action === "delete") {
    const targetId = String(data.id);
    const allData = sheet.getDataRange().getValues();
    const headers = allData[0];

    const idColIndex = headers.indexOf("id");
    if (idColIndex === -1) {
      return JSONResponse({ error: "ไม่พบคอลัมน์ id ใน sheet: " + data.sheet });
    }

    for (let i = 1; i < allData.length; i++) {
      if (String(allData[i][idColIndex]) === targetId) {
        sheet.deleteRow(i + 1); // +1 เพราะ array index 0 = แถวที่ 1 ของ Sheets
        return JSONResponse({ success: true, message: "ลบรายการ id " + targetId + " สำเร็จ" });
      }
    }

    return JSONResponse({ error: "ไม่พบรายการที่มี id: " + targetId });
  }

  return JSONResponse({ error: "Unknown action: " + data.action });
}

// หาแถวที่จะแก้ไข (คืนเลขแถวของ Sheets ซึ่งเริ่มที่ 1 หรือ error)
// - where.saleId: แถวที่มี saleId นี้ (ยอดขายที่แอปบันทึก)
// - where.row + where.timestamp + where.items: แถวเลขนั้น เฉพาะเมื่อเวลาขายและรายการยังตรงกับที่แอปเห็น
//   (ยอดขายเก่าที่บันทึกก่อนมีคอลัมน์ saleId) ถ้าแถวเลื่อนไปแล้วจะไม่แก้แถวผิด
// - id: แถวที่คอลัมน์ "id" ตรงกัน (เมนู)
function findRowToUpdate_(allData, data) {
  const headers = allData[0];
  const where = data.where || {};

  if (where.saleId) {
    const saleIdCol = headers.indexOf("saleId");
    for (let i = 1; saleIdCol >= 0 && i < allData.length; i++) {
      if (String(allData[i][saleIdCol]) === String(where.saleId)) return { row: i + 1 };
    }
    return { error: "ไม่พบรายการที่มี saleId: " + where.saleId };
  }

  if (where.row !== undefined) {
    const row = Number(where.row);
    const values = Number.isInteger(row) && row >= 2 && row <= allData.length ? allData[row - 1] : null;
    const matches = values && ["timestamp", "items"].every(field => {
      const col = headers.indexOf(field);
      return col >= 0 && cellText_(values[col]) === String(where[field]);
    });
    if (!matches) return { error: "รายการนี้เปลี่ยนไปแล้ว กรุณารีเฟรชแล้วลองใหม่" };
    return { row: row };
  }

  const targetId = String(data.id);
  const idCol = headers.indexOf("id");
  for (let i = 1; idCol >= 0 && i < allData.length; i++) {
    if (String(allData[i][idCol]) === targetId) return { row: i + 1 };
  }
  return { error: "ไม่พบรายการที่มี id: " + targetId };
}

// ค่าในเซลล์เป็นข้อความแบบเดียวกับที่ doGet ส่งให้แอป (วันที่ออกมาเป็น ISO เหมือน JSON.stringify)
function cellText_(value) {
  return Object.prototype.toString.call(value) === "[object Date]" ? value.toISOString() : String(value);
}

function columnHasValue_(sheet, column, value) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;
  return sheet.getRange(2, column, lastRow - 1, 1)
    .createTextFinder(String(value))
    .matchEntireCell(true)
    .findNext() !== null;
}

function JSONResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
