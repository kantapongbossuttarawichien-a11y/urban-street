// Add to the existing GAS project. Route only after existing token validation.
// GET sheet=orders: return orderJson_(orderRead_(spreadsheet));
// POST sheet=orders action=upsertOrder: return orderJson_(orderUpsert_(spreadsheet, body.payload));
function orderJson_(value){return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);}
function orderSheet_(ss,name,headers){var s=ss.getSheetByName(name);if(!s){s=ss.insertSheet(name);s.appendRow(headers);s.setFrozenRows(1);}return s;}
function orderRow_(s,id){if(s.getLastRow()<2)return 0;var cell=s.getRange(2,1,s.getLastRow()-1,1).createTextFinder(id).matchEntireCell(true).findNext();return cell?cell.getRow():0;}
function orderPut_(s,id,values){var row=orderRow_(s,id)||s.getLastRow()+1;s.getRange(row,1,1,values.length).setValues([values]);}
function orderText_(v){var s=String(v||"");return /^[=+@-]/.test(s)?"'"+s:s;}
function orderRead_(ss){var lock=LockService.getScriptLock();lock.waitLock(20000);try{var s=orderSheet_(ss,"orders",["id","number","createdAt","updatedAt","status","method","paidAt","total","data"]);return {orders:s.getLastRow()<2?[]:s.getRange(2,9,s.getLastRow()-1,1).getValues().map(function(r){return JSON.parse(r[0]);})};}finally{lock.releaseLock();}}
function orderUpsert_(ss,o){var lock=LockService.getScriptLock();lock.waitLock(20000);try{
 if(!o||!o.id||!Array.isArray(o.items)||!o.items.length)throw Error("Invalid order");
 var s=orderSheet_(ss,"orders",["id","number","createdAt","updatedAt","status","method","paidAt","total","data"]);
 var items=orderSheet_(ss,"order_items",["id","orderId","name","price","size","sweetness"]);
 var payments=orderSheet_(ss,"payments",["id","orderId","method","amount","paidAt"]);
 var row=orderRow_(s,o.id);if(row){var old=JSON.parse(s.getRange(row,9).getValue());if(old.updatedAt>o.updatedAt)return {success:true};}
 o.items.forEach(function(c,i){var id=o.id+"-"+i;orderPut_(items,id,[id,o.id,orderText_(c.name),Number(c.price),orderText_(c.size),orderText_(c.sweetness)]);});
 if(o.paidAt)orderPut_(payments,o.id,[o.id,o.id,o.method,Number(o.total),o.paidAt]);
 orderPut_(s,o.id,[o.id,o.number,o.createdAt,o.updatedAt,o.status,o.method,o.paidAt,Number(o.total),JSON.stringify(o)]);
 SpreadsheetApp.flush();return {success:true};
 }finally{lock.releaseLock();}}
