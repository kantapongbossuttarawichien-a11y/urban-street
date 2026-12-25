// Deploy in the same Google Apps Script project as the existing authenticated API.
// In doGet after checkAuth_: if (params.sheet === "shop_settings") return shopSettingsResponse_(shopSettingsRead_());
// In doPost after checkAuth_: if (data.sheet === "shop_settings" && data.action === "setPromptPay") return shopSettingsResponse_(shopSettingsSave_(data.payload));
// Do not route this action through generic sheet add/update.
// IMPORTANT: redeploy the GAS Web App after adding this file and dispatch rules.
// Set SHOP_SETTINGS_PIN in Vercel server environment variables (4 digits).
// The Next.js route verifies the PIN before forwarding the update to GAS.
function shopSettingsResponse_(data){return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);}
function shopSettingsRead_(){var value=PropertiesService.getScriptProperties().getProperty("PROMPTPAY_MOBILE")||"";return {phone:value};}
function shopSettingsSave_(payload){
 var phone=String(payload&&payload.phone||"").replace(/[\\s-]/g,"");
 if(!/^0[689]\\d{8}$/.test(phone))return {error:"Invalid PromptPay mobile"};
 var lock=LockService.getScriptLock();lock.waitLock(20000);
 try{PropertiesService.getScriptProperties().setProperty("PROMPTPAY_MOBILE",phone);return {success:true,phone:phone};}
 finally{lock.releaseLock();}
}
