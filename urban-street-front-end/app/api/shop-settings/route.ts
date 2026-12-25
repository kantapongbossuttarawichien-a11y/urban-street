import {NextResponse} from "next/server";
import {getServerSession} from "next-auth";
import {authOptions} from "@/lib/auth";
import {createHash,timingSafeEqual} from "node:crypto";
const headers={"Cache-Control":"no-store"};
const fail=(error:string,status:number)=>NextResponse.json({error},{status,headers});
async function backend(method:"GET"|"POST",phone?:string){
 const url=process.env.GAS_API_URL||process.env.NEXT_PUBLIC_SHEETY_API_URL;
 const token=process.env.GAS_API_TOKEN;
 if(!url||!token)throw Error("Shop settings backend not configured");
 const target=new URL(url);
 if(method==="GET"){target.searchParams.set("sheet","shop_settings");target.searchParams.set("action","get");target.searchParams.set("token",token);}
 const response=await fetch(target,{method,redirect:"follow",cache:"no-store",signal:AbortSignal.timeout(15000),...(method==="POST"?{headers:{"Content-Type":"application/json"},body:JSON.stringify({sheet:"shop_settings",action:"setPromptPay",payload:{phone},token})}:{})});
 if(!response.ok||!(response.headers.get("content-type")||"").includes("application/json"))throw Error("Shop settings backend unavailable");
 const data=await response.json();
 if(!data||typeof data!=="object"||data.error)throw Error("Shop settings backend rejected request");
 return data;
}
export async function GET(){
 if(!await getServerSession(authOptions))return fail("Unauthorized",401);
 try{const data=await backend("GET");if(typeof data.phone!=="string"||data.phone&&!/^0[689]\\d{8}$/.test(data.phone))throw Error("Invalid backend response");return NextResponse.json({phone:data.phone},{headers});}
 catch{return fail("ไม่สามารถโหลดเบอร์พร้อมเพย์ส่วนกลางได้",503);}
}
export async function PUT(request:Request){
 if(!await getServerSession(authOptions))return fail("Unauthorized",401);
 const body=await request.json().catch(()=>null);
 const secret=process.env.SHOP_SETTINGS_PIN;
 const supplied=typeof body?.pin==="string"?body.pin:"";
 if(!secret||!/^\\d{4,12}$/.test(secret))return fail("SHOP_SETTINGS_PIN is not configured",503);
 const a=createHash("sha256").update(supplied).digest();
 const b=createHash("sha256").update(secret).digest();
 if(!timingSafeEqual(a,b))return fail("PIN ไม่ถูกต้อง",403);
 const phone=typeof body?.phone==="string"?body.phone.replace(/[\\s-]/g,""):"";
 if(!/^0[689]\\d{8}$/.test(phone))return fail("กรุณาระบุเบอร์พร้อมเพย์ 10 หลัก",400);
 // Existing four-digit PIN is UI-only; it is not a security boundary.
 // Require an authenticated session for server writes.
 try{const data=await backend("POST",phone);if(data.success!==true||data.phone!==phone)throw Error("Unacknowledged update");return NextResponse.json({phone},{headers});}
 catch{return fail("บันทึกเบอร์พร้อมเพย์ส่วนกลางไม่สำเร็จ",503);}
}
