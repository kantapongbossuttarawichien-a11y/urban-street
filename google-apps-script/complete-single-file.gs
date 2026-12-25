const ALLOWED_SHEETS = ["menu", "sales", "orders", "payment_events"];
const ORDER_HEADERS = ["id","number","createdAt","updatedAt","status","method","paidAt","total","data"];
const ORDER_ITEM_HEADERS = ["id","orderId","name","price","size","sweetness"];
const PAYMENT_HEADERS = ["id","orderId","method","amount","paidAt"];
const EVENT_HEADERS = ["id","source","amount","currency","observedAt","status","possibleDuplicate"];

function JSONResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function checkAuth_(token) {
  const expected = PropertiesService.getScriptProperties().getProperty("API_TOKEN");
  if (!expected) return "API_TOKEN ยังไม่ได้ตั้งค่าใน Script Properties";
  if (typeof token !== "string" || token !== expected) return "Unauthorized";
  return null;
}

function getAllowedSheet_(name) {
  if (ALLOWED_SHEETS.indexOf(name) === -1) return null;
  if (name === "orders") return ensureSheet_(name, ORDER_HEADERS);
  if (name === "payment_events") return ensureSheet_(name, EVENT_HEADERS);
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
}

function ensureSheet_(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const authError = checkAuth_(params.token);
    if (authError) return JSONResponse({error:authError});
    if (params.sheet === "shop_settings") return JSONResponse(shopSettingsRead_());
    if (params.sheet === "orders") return JSONResponse(readOrders_());
    if (params.sheet === "payment_events") return JSONResponse(readPaymentEvents_());

    const sheetName = params.sheet;
    const sheet = getAllowedSheet_(sheetName);
    if (!sheet) return JSONResponse({error:"ไม่พบใบงานชื่อ: " + sheetName});
    const data = sheet.getDataRange().getValues();
    if (data.length < 1) return JSONResponse({[sheetName]:[]});
    const headers = data[0];
    const result = data.slice(1).map((row,index) => {
      const obj = {};
      headers.forEach((header,i) => obj[header] = row[i]);
      obj._rowNumber = index + 2;
      return obj;
    });
    return JSONResponse({[sheetName]:result});
  } catch (err) {
    return JSONResponse({error:String(err)});
  }
}

function doPost(e) {
  let data;
  try {
    data = JSON.parse(e.postData.contents);
  } catch (err) {
    return JSONResponse({error:"Invalid JSON body"});
  }
  try {
    const authError = checkAuth_(data.token);
    if (authError) return JSONResponse({error:authError});

    if (data.sheet === "shop_settings" && data.action === "setPromptPay")
      return JSONResponse(shopSettingsSave_(data.payload));
    if (data.sheet === "orders" && data.action === "upsertOrder")
      return JSONResponse(upsertOrder_(data.payload));

    if (data.sheet === "payment_events" && data.action === "recordEvent")
      return JSONResponse(recordPaymentEvent_(data.payload));

    const sheet = getAllowedSheet_(data.sheet);
    if (!sheet) return JSONResponse({error:"Sheet not found: " + data.sheet});

    if (data.sheet !== "menu" && data.sheet !== "sales")
      return JSONResponse({error:"Unsupported action for: " + data.sheet});

    if (data.action === "add") {
      const payload = data.payload || {};
      const lock = LockService.getScriptLock();
      lock.waitLock(10000);
      try {
        const headers = sheet.getRange(1,1,1,sheet.getLastColumn()).getValues()[0];
        const saleIdCol = headers.indexOf("saleId") + 1;
        if (saleIdCol > 0 && payload.saleId &&
            columnHasValue_(sheet,saleIdCol,payload.saleId))
          return JSONResponse({success:true,duplicate:true});
        sheet.appendRow(headers.map(h => payload[h] !== undefined ? payload[h] : ""));
        return JSONResponse({success:true});
      } finally {
        lock.releaseLock();
      }
    }

    if (data.action === "update") {
      const allData = sheet.getDataRange().getValues();
      const headers = allData[0];
      const target = findRowToUpdate_(allData,data);
      if (target.error) return JSONResponse({error:target.error});
      const payload = data.payload || {};
      Object.keys(payload).forEach(key => {
        if (key === "_rowNumber") return;
        const col = headers.indexOf(key) + 1;
        if (col > 0) sheet.getRange(target.row,col).setValue(payload[key]);
      });
      return JSONResponse({success:true});
    }

    if (data.action === "delete") {
      const allData = sheet.getDataRange().getValues();
      const headers = allData[0];
      const idCol = headers.indexOf("id");
      if (idCol < 0) return JSONResponse({error:"ไม่พบคอลัมน์ id ใน sheet: " + data.sheet});
      for (let i=1;i<allData.length;i++) {
        if (String(allData[i][idCol]) === String(data.id)) {
          sheet.deleteRow(i+1);
          return JSONResponse({success:true,message:"ลบรายการสำเร็จ"});
        }
      }
      return JSONResponse({error:"ไม่พบรายการที่มี id: " + data.id});
    }
    return JSONResponse({error:"Unknown action: " + data.action});
  } catch (err) {
    return JSONResponse({error:String(err)});
  }
}

function readOrders_() {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = ensureSheet_("orders",ORDER_HEADERS);
    if (sheet.getLastRow()<2) return {orders:[]};
    const values = sheet.getRange(2,9,sheet.getLastRow()-1,1).getValues();
    return {orders:values.map(r => JSON.parse(r[0]))};
  } finally {
    lock.releaseLock();
  }
}

function upsertOrder_(o) {
  if (!o || !o.id || !Array.isArray(o.items) || !o.items.length)
    throw new Error("Invalid order");
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = ensureSheet_("orders",ORDER_HEADERS);
    const items = ensureSheet_("order_items",ORDER_ITEM_HEADERS);
    const payments = ensureSheet_("payments",PAYMENT_HEADERS);
    const existing = findIdRow_(sheet,o.id);
    if (existing) {
      const old = JSON.parse(sheet.getRange(existing,9).getValue());
      if (old.updatedAt > o.updatedAt) return {success:true};
    }
    o.items.forEach((item,i) => {
      const id = o.id + "-" + i;
      putIdRow_(items,id,[id,o.id,safeText_(item.name),Number(item.price),
        safeText_(item.size),safeText_(item.sweetness)]);
    });
    if (o.paidAt) putIdRow_(payments,o.id,
      [o.id,o.id,o.method,Number(o.total),o.paidAt]);
    putIdRow_(sheet,o.id,[o.id,o.number,o.createdAt,o.updatedAt,o.status,
      o.method,o.paidAt,Number(o.total),JSON.stringify(o)]);
    SpreadsheetApp.flush();
    return {success:true};
  } finally {
    lock.releaseLock();
  }
}

function readPaymentEvents_() {
  const sheet = ensureSheet_("payment_events",EVENT_HEADERS);
  const count = sheet.getLastRow()-1;
  if (count<1) return {events:[]};
  const start = Math.max(2,sheet.getLastRow()-199);
  const rows = sheet.getRange(start,1,Math.min(200,count),7).getValues();
  return {events:rows.reverse().map(r => ({
    id:String(r[0]),source:String(r[1]),amount:Number(r[2]),
    currency:String(r[3]),observedAt:cellText_(r[4]),
    status:String(r[5]),possibleDuplicate:r[6]===true
  }))};
}

function recordPaymentEvent_(event) {
  if (!event || !event.id || event.source !== "krungthai-connext" ||
      event.currency !== "THB" || !Number.isFinite(Number(event.amount)) ||
      Number(event.amount)<=0)
    throw new Error("Invalid payment event");
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = ensureSheet_("payment_events",EVENT_HEADERS);
    if (findIdRow_(sheet,event.id)) return {success:true,duplicate:true};
    const last = sheet.getLastRow();
    let possibleDuplicate = false;
    if (last>=2) {
      const rows = sheet.getRange(Math.max(2,last-19),1,
        Math.min(20,last-1),7).getValues();
      possibleDuplicate = rows.some(r => {
        const t = new Date(r[4]).getTime();
        return r[1] === event.source &&
          Number(r[2]) === Number(event.amount) &&
          Math.abs(new Date(event.observedAt).getTime()-t)<5000;
      });
    }
    sheet.appendRow([event.id,event.source,Number(event.amount),
      event.currency,event.observedAt,"unverified",possibleDuplicate]);
    SpreadsheetApp.flush();
    return {success:true,possibleDuplicate:possibleDuplicate};
  } finally {
    lock.releaseLock();
  }
}

function findIdRow_(sheet,id) {
  if (sheet.getLastRow()<2) return 0;
  const match = sheet.getRange(2,1,sheet.getLastRow()-1,1)
    .createTextFinder(String(id)).matchEntireCell(true).findNext();
  return match ? match.getRow() : 0;
}
function putIdRow_(sheet,id,values) {
  const row = findIdRow_(sheet,id) || sheet.getLastRow()+1;
  sheet.getRange(row,1,1,values.length).setValues([values]);
}
function safeText_(value) {
  const s=String(value == null ? "" : value);
  return /^[=+@-]/.test(s) ? "'" + s : s;
}
function cellText_(value) {
  return Object.prototype.toString.call(value)==="[object Date]"
    ? value.toISOString() : String(value);
}
function columnHasValue_(sheet,column,value) {
  const last=sheet.getLastRow();
  if(last<2)return false;
  return sheet.getRange(2,column,last-1,1)
    .createTextFinder(String(value)).matchEntireCell(true).findNext()!==null;
}
function findRowToUpdate_(allData,data) {
  const headers=allData[0],where=data.where||{};
  if(where.saleId){
    const col=headers.indexOf("saleId");
    for(let i=1;col>=0&&i<allData.length;i++)
      if(String(allData[i][col])===String(where.saleId))return {row:i+1};
    return {error:"ไม่พบรายการที่มี saleId: "+where.saleId};
  }
  if(where.row!==undefined){
    const row=Number(where.row);
    const values=Number.isInteger(row)&&row>=2&&row<=allData.length
      ? allData[row-1]:null;
    const matches=values&&["timestamp","items"].every(field=>{
      const col=headers.indexOf(field);
      return col>=0&&cellText_(values[col])===String(where[field]);
    });
    if(!matches)return {error:"รายการนี้เปลี่ยนไปแล้ว กรุณารีเฟรชแล้วลองใหม่"};
    return {row:row};
  }
  const col=headers.indexOf("id");
  for(let i=1;col>=0&&i<allData.length;i++)
    if(String(allData[i][col])===String(data.id))return {row:i+1};
  return {error:"ไม่พบรายการที่มี id: "+data.id};
}

// === Shared PromptPay settings (single-file deployment) ===
function shopSettingsRead_(){var value=PropertiesService.getScriptProperties().getProperty("PROMPTPAY_MOBILE")||"";return {phone:value};}
function shopSettingsSave_(payload){
 var phone=String(payload&&payload.phone||"").replace(/[\s-]/g,"");
 if(!/^0[689]\d{8}$/.test(phone))return {error:"Invalid PromptPay mobile"};
 var lock=LockService.getScriptLock();lock.waitLock(20000);
 try{PropertiesService.getScriptProperties().setProperty("PROMPTPAY_MOBILE",phone);return {success:true,phone:phone};}
 finally{lock.releaseLock();}
}

