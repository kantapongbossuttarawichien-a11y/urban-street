import { PrintLabel, readPrintQueue, PRINT_QUEUE_KEY } from "./printer";

// B1 protocol reference: https://github.com/iscarelli/niimbot-web-bluetooth/blob/main/docs/protocol-v4.md
const service = "e7810a71-73ae-499d-8c15-faa9aef0c3f2";
const characteristic = "bef8d6c9-9c21-4c9e-b632-bd58c1009f9f";
type Char = EventTarget & {value?: DataView; startNotifications(): Promise<unknown>; writeValueWithoutResponse(data: Uint8Array): Promise<void>};
type Device = EventTarget & {name?: string; gatt?: {connected:boolean; disconnect():void; connect():Promise<{getPrimaryService(id:string):Promise<{getCharacteristic(id:string):Promise<Char>}>}>}};
type Bluetooth = {requestDevice(options:{filters:{namePrefix:string}[];optionalServices:string[]}):Promise<Device>;getDevices?:()=>Promise<Device[]>};
let device: Device | undefined;
let channel: Char | undefined;
let busy = false;
let reconnecting: Promise<boolean> | undefined;
let manualDisconnect = false;
let lastDevice: Device | undefined;
let lastReconnectError = "";
export const printerReconnectError = () => lastReconnectError;
export type PrinterDiagnostics = { supported: boolean; getDevicesSupported: boolean; permittedDevices: string[]; error: string };
export async function printerDiagnostics(): Promise<PrinterDiagnostics> {
  const bt = (navigator as Navigator & {bluetooth?: Bluetooth}).bluetooth;
  if (!bt) return {supported:false,getDevicesSupported:false,permittedDevices:[],error:"Web Bluetooth ไม่พร้อมใช้งาน"};
  if (!bt.getDevices) return {supported:true,getDevicesSupported:false,permittedDevices:[],error:"เบราว์เซอร์ไม่รองรับ getDevices() จึงไม่สามารถเชื่อมต่ออัตโนมัติหลัง Reload ได้"};
  try {
    const devices = await bt.getDevices();
    return {supported:true,getDevicesSupported:true,permittedDevices:devices.map(d=>d.name||"ไม่ทราบชื่อ"),error:lastReconnectError};
  } catch (error) {
    return {supported:true,getDevicesSupported:true,permittedDevices:[],error:error instanceof Error?error.message:String(error)};
  }
}
export async function reconnectOrSelectPrinter(): Promise<void> {
  if (connected() || await reconnectPrinter()) return;
  await connectPrinter();
}
let incoming: number[] = [];
let packets: {cmd:number; data:number[]}[] = [];
const delay = (ms:number) => new Promise<void>(resolve=>setTimeout(resolve,ms));
export const connected = () => Boolean(device?.gatt?.connected && channel);
export const printerName = () => device?.name || "NIIMBOT B1";
export const printerBusy = () => busy;
export function packet(cmd:number,data:number[]) {
  return Uint8Array.from([85,85,cmd,data.length,...data,data.reduce((a,v)=>a^v,cmd^data.length),170,170]);
}
function receive(event:Event) {
  const v=(event.target as Char).value;
  if(!v)return;
  for(let i=0;i<v.byteLength;i++)incoming.push(v.getUint8(i));
  while(incoming.length>=7){
    if(incoming[0]!==85||incoming[1]!==85){incoming.shift();continue;}
    const n=incoming[3], end=n+7;
    if(incoming.length<end)return;
    const frame=incoming.splice(0,end), data=frame.slice(4,4+n);
    if(frame[5+n]===170&&frame[6+n]===170&&frame[4+n]===data.reduce((a,v)=>a^v,frame[2]^n))packets.push({cmd:frame[2],data});
  }
  if(packets.length>100)packets=packets.slice(-100);
}
async function write(bytes:Uint8Array){
  if(!channel||!connected())throw new Error("เครื่องพิมพ์ไม่ได้เชื่อมต่อ");
  for(let i=0;i<bytes.length;i+=20){await channel.writeValueWithoutResponse(bytes.slice(i,i+20));await delay(5);}
}
async function command(cmd:number,data:number[],ack:number,timeout=5000){
  packets=[];
  await write(packet(cmd,data));
  const end=Date.now()+timeout;
  while(Date.now()<end){
    if(!connected())throw new Error("Bluetooth disconnected");
    const error=packets.find(p=>p.cmd===0xdb);
    if(error)throw new Error("Printer error "+error.data[0]);
    const found=packets.find(p=>p.cmd===ack);
    if(found)return found.data;
    await delay(30);
  }
  throw new Error("Printer timeout: "+cmd.toString(16));
}
async function attachPrinter(target: Device) {
  if(/pro/i.test(target.name||""))throw new Error("Driver นี้รองรับ B1 รุ่น 203 DPI เท่านั้น");
  if(!target.gatt)throw new Error("ไม่พบ Bluetooth GATT");
  try {
    const server=await target.gatt.connect();
    const nextChannel=await (await server.getPrimaryService(service)).getCharacteristic(characteristic);
    device=target;
    lastDevice=target;
    channel=nextChannel;
    incoming=[];packets=[];
    channel.addEventListener("characteristicvaluechanged",receive);
    await channel.startNotifications();
    await write(Uint8Array.from([3,...packet(0xc1,[1])]));
    await delay(250);
  } catch(error) {
    channel?.removeEventListener("characteristicvaluechanged",receive);
    target.gatt?.disconnect();
    channel=undefined;
    device=undefined;
    throw error;
  }
}
export async function connectPrinter(){
  if(connected())return;
  if(reconnecting)await reconnecting;
  if(connected())return;
  const bt=(navigator as Navigator & {bluetooth?:Bluetooth}).bluetooth;
  if(!bt)throw new Error("กรุณาใช้ Chrome บน Android ผ่าน HTTPS");
  manualDisconnect=false;
  const target=await bt.requestDevice({filters:[{namePrefix:"B1"}],optionalServices:[service]});
  await attachPrinter(target);
}
// Web Bluetooth permissions are retained by Chrome, but GATT sessions do not
// survive page reloads. getDevices() reconnects previously permitted devices
// without triggering a new device chooser.
export async function reconnectPrinter():Promise<boolean>{
  if(connected())return true;
  if(manualDisconnect||busy)return false;
  if(reconnecting)return reconnecting;
  reconnecting=(async()=>{
    const bt=(navigator as Navigator & {bluetooth?:Bluetooth}).bluetooth;
    if(!bt){lastReconnectError="Web Bluetooth ไม่พร้อมใช้งาน";return false;}
    if(!bt.getDevices&&!lastDevice){lastReconnectError="เบราว์เซอร์ไม่รองรับ getDevices()";return false;}
    try {
      // Reuse the in-memory device first, then fall back to Chrome's persisted permission.
      const devices=lastDevice?[lastDevice]:[];
      if(bt.getDevices)devices.push(...await bt.getDevices());
      const seen=new Set<Device>();
      for(const target of devices){
        if(seen.has(target)||!/^(B1)/i.test(target.name||"")||/pro/i.test(target.name||""))continue;
        seen.add(target);
        try {
          await attachPrinter(target);
          lastReconnectError="";
          return true;
        }catch(error){
          lastReconnectError=error instanceof Error?error.message:String(error);
        }
      }
      if(!devices.length)lastReconnectError="ไม่พบเครื่องพิมพ์ที่เคยอนุญาตในเบราว์เซอร์";
      else if(!lastReconnectError)lastReconnectError="ไม่พบ NIIMBOT B1 ในรายการอุปกรณ์ที่ได้รับอนุญาต";
      return false;
    }catch(error){
      lastReconnectError=error instanceof Error?error.message:String(error);
      return false;
    }
  })();
  try{return await reconnecting;}finally{reconnecting=undefined;}
}
export function disconnectPrinter(){
  manualDisconnect=true;
  lastDevice=undefined;
  channel?.removeEventListener("characteristicvaluechanged",receive);
  device?.gatt?.disconnect();channel=undefined;device=undefined;
}
type Field={id:string;visible:boolean;x:number;y:number;size:number;bold:boolean};
const ids=["shop","order","english","channel","drink","options","note","line","date","count"];
const defaults=ids.map((id,i)=>({id,visible:id!=="note",x:[4,96,4,96,4,4,4,4,4,96][i],y:[7,7,19,19,36,55,66,77,85,85][i],size:[9,9,7,7,14,9,7,1,8,9][i],bold:["shop","order","drink","count"].includes(id)}));
export function printerConfig(){
  const raw=localStorage.getItem("rinliu.printer.settings.v2");
  const v=raw?JSON.parse(raw):{};
  return {auto:v.auto===true,width:Number(v.width??50),height:Number(v.height??30),shape:v.shape??"rectangle",fields:defaults.map(d=>({...d,...(Array.isArray(v.fields)?v.fields.find((f:Field)=>f.id===d.id):undefined)})) as Field[]};
}
async function raster(label:PrintLabel){
  const config=printerConfig();
  if(config.shape!=="rectangle"||config.width!==50||config.height!==30)throw new Error("รุ่นทดลองรองรับสติกเกอร์ 50 × 30 mm เท่านั้น");
  const canvas=document.createElement("canvas");canvas.width=384;canvas.height=240;
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Canvas unavailable");
  const font=getComputedStyle(document.documentElement).getPropertyValue("--font-noto-sans-thai").trim()||"sans-serif";
  await document.fonts.ready;
  ctx.fillStyle="white";ctx.fillRect(0,0,384,240);ctx.fillStyle="black";ctx.textBaseline="top";
  const values:Record<string,string>={shop:"รินหลิวชา",order:"#"+label.orderId,english:"RIN LIU CHA",channel:"หน้าร้าน",drink:label.name,options:label.options,note:"",date:new Date(label.timestamp).toLocaleString("th-TH",{timeZone:"Asia/Bangkok",dateStyle:"short",timeStyle:"short"}),count:label.index+"/"+label.total};
  for(const f of config.fields.filter(f=>f.visible)){
    const x=f.x*3.84,y=f.y*2.4;
    if(f.id==="line"){ctx.fillRect(x,y,Math.min(353,384-x),1);continue;}
    ctx.font=(f.bold?"600 ":"400 ")+Math.max(8,f.size*203/72)+"px "+font+", sans-serif";
    ctx.textAlign=["order","channel","count"].includes(f.id)?"right":"left";
    ctx.fillText(values[f.id]||"",x,y,ctx.textAlign==="right"?Math.max(1,x):Math.max(1,384-x-8));
  }
  return ctx.getImageData(0,0,384,240).data;
}
async function printOne(label:PrintLabel){
  const pixels=await raster(label);
  await command(0x21,[3],0x31);
  await command(0x23,[1],0x33);
  await command(0x01,[0,1,0,0,0,0,0],0x02);
  await command(0x03,[1],0x04);
  await command(0x13,[0,240,1,128,0,1],0x14);
  for(let y=0;y<240;y++){
    const row=new Array<number>(48).fill(0);let count=0;
    for(let x=0;x<384;x++){const i=(y*384+x)*4;if((pixels[i]+pixels[i+1]+pixels[i+2])/3<128){row[x>>3]|=128>>(x%8);count++;}}
    await write(packet(0x85,[y>>8,y&255,0,count&255,count>>8,1,...row]));
  }
  await command(0xe3,[1],0xe4,10000);
  const end=Date.now()+30000;
  while(Date.now()<end){
    const s=await command(0xa3,[1],0xb3);
    if(s.length>=4&&((s[0]<<8)|s[1])>=1&&s[2]===100&&s[3]===100){await command(0xf3,[1],0xf4);return;}
    await delay(350);
  }
  throw new Error("ไม่ยืนยันผลพิมพ์ กรุณาตรวจสติกเกอร์ก่อนลองซ้ำ");
}
export async function testPrinter(){
  if(busy)throw new Error("กำลังพิมพ์");
  busy=true;
  try{await printOne({id:"test",orderId:"TEST",name:"ชาขาวนมมะลิ",options:"หวาน 50% · 16 oz",timestamp:new Date().toISOString(),index:1,total:1});}
  finally{busy=false;}
}
export async function flushPrintQueue(){
  if(busy)return;
  if(!connected()&&!(await reconnectPrinter()))throw new Error("เครื่องพิมพ์ไม่ได้เชื่อมต่อ กรุณาเปิดเครื่องและเชื่อมต่ออีกครั้ง");
  busy=true;
  try{
    for(const label of readPrintQueue()){
      await printOne(label);
      localStorage.setItem(PRINT_QUEUE_KEY,JSON.stringify(readPrintQueue().filter(l=>l.id!==label.id)));
    }
  }finally{busy=false;}
}
