// Install alongside the existing GAS router AFTER its token check.
// GET sheet=payment_events action=get: return orderJson_(paymentEventsRead_(spreadsheet));
// POST sheet=payment_events action=recordEvent: return orderJson_(paymentEventRecord_(spreadsheet, body.payload));
// Uses orderSheet_ and orderJson_ from orders.gs; never modifies sales or marks orders paid.
function paymentEventsRead_(ss){
 var s=orderSheet_(ss,"payment_events",["id","source","amount","currency","observedAt","status","possibleDuplicate"]);
 var count=s.getLastRow()-1;
 if(count<1)return {events:[]};
 var rows=s.getRange(Math.max(2,s.getLastRow()-199),1,Math.min(200,count),7).getValues();
 return {events:rows.reverse().map(function(r){return {id:String(r[0]),source:String(r[1]),amount:Number(r[2]),currency:String(r[3]),observedAt:r[4] instanceof Date?r[4].toISOString():String(r[4]),status:String(r[5]),possibleDuplicate:r[6]===true};})};
}
function paymentEventRecord_(ss,event){
 var lock=LockService.getScriptLock();lock.waitLock(20000);
 try{
  if(!event||!event.id||event.source!=="krungthai-connext"||event.currency!=="THB"||!isFinite(Number(event.amount))||Number(event.amount)<=0)throw Error("Invalid payment event");
  var s=orderSheet_(ss,"payment_events",["id","source","amount","currency","observedAt","status","possibleDuplicate"]);
  if(orderRow_(s,event.id))return {success:true};
  var duplicate=false;
  var last=s.getLastRow();
  if(last>=2){
   var rows=s.getRange(Math.max(2,last-19),1,Math.min(20,last-1),7).getValues();
   duplicate=rows.some(function(r){var t=new Date(r[4]).getTime();return r[1]===event.source&&Number(r[2])===Number(event.amount)&&Math.abs(new Date(event.observedAt).getTime()-t)<5000;});
  }
  s.appendRow([event.id,event.source,Number(event.amount),event.currency,event.observedAt,"unverified",duplicate]);
  SpreadsheetApp.flush();
  return {success:true,possibleDuplicate:duplicate};
 }finally{lock.releaseLock();}
}
