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

  const result = rows.map((row, index) => {
    const obj = {};
    headers.forEach((header, i) => {
      obj[header] = row[i];
    });
    // เพิ่ม _rowNumber แยกออกมา เพื่อใช้ใน update โดยไม่ชนกับคอลัมน์ id
    obj._rowNumber = index + 2;
    return obj;
  });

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
    const targetId = String(data.id);
    const allData = sheet.getDataRange().getValues();
    const headers = allData[0];

    // ค้นหา row โดยจับคู่ค่าในคอลัมน์ "id" แทนการใช้ตัวเลข row โดยตรง
    const idColIndex = headers.indexOf("id");
    let rowNumber = -1;

    if (idColIndex >= 0) {
      for (let i = 1; i < allData.length; i++) {
        if (String(allData[i][idColIndex]) === targetId) {
          rowNumber = i + 1; // +1 เพราะ array เริ่มที่ 0 แต่ Sheets เริ่มที่ 1
          break;
        }
      }
    }

    if (rowNumber === -1) {
      return JSONResponse({ error: "ไม่พบรายการที่มี id: " + targetId });
    }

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
