import type { CartCup } from "@/types";
export type OrderStatus="pending"|"preparing"|"ready"|"completed"|"cancelled";
export type ShopOrder={id:string;number:string;createdAt:string;updatedAt:string;status:OrderStatus;method:"qr"|"cash";paidAt:string;items:{name:string;price:number;size:string;sweetness:string}[];total:number;dirty:boolean};
const KEY="rinliu.orders.v1";
export function readOrders():ShopOrder[]{return JSON.parse(localStorage.getItem(KEY)||"[]");}
function write(rows:ShopOrder[]){localStorage.setItem(KEY,JSON.stringify(rows));window.dispatchEvent(new Event("orders-changed"));}
export function createOrder(cart:CartCup[],method:"qr"|"cash"):ShopOrder{
 const now=new Date().toISOString(),day=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Bangkok",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date()).replaceAll("-","").slice(2);
 const rows=readOrders(),seq=Math.max(0,...rows.filter(o=>o.number.startsWith(day+"-")).map(o=>Number(o.number.split("-")[1])||0))+1;
 const o:ShopOrder={id:crypto.randomUUID(),number:day+"-"+String(seq).padStart(3,"0"),createdAt:now,updatedAt:now,status:"pending",method,paidAt:"",items:cart.map(c=>({name:c.name,price:c.price,size:c.selectedSize||"",sweetness:c.selectedSweetness||""})),total:cart.reduce((s,c)=>s+c.price,0),dirty:true};write([o,...rows]);return o;
}
export function changeOrder(id:string,patch:Partial<Pick<ShopOrder,"status"|"method"|"paidAt">>){const rows=readOrders();const o=rows.find(x=>x.id===id);if(!o)throw Error("Order not found");const next={...o,...patch,updatedAt:new Date().toISOString(),dirty:true};write(rows.map(x=>x.id===id?next:x));return next;}
let running=false;
export async function syncOrders(){if(running||!navigator.onLine)return;running=true;try{
 for(const o of readOrders().filter(x=>x.dirty)){const res=await fetch("/api/proxy",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({sheet:"orders",action:"upsertOrder",payload:o})});if(!res.ok)throw Error("Order sync failed");const ack=await res.json();if(ack.success!==true)throw Error("Order not acknowledged");write(readOrders().map(x=>x.id===o.id&&x.updatedAt===o.updatedAt?{...x,dirty:false}:x));}
 const res=await fetch("/api/proxy?sheet=orders",{cache:"no-store"});if(!res.ok)throw Error("Order fetch failed");const data=await res.json();if(!Array.isArray(data.orders))throw Error("Invalid orders");const local=readOrders();const merged=new Map<string,ShopOrder>(data.orders.map((o:ShopOrder)=>[o.id,{...o,dirty:false}]));for(const o of local){const remote=merged.get(o.id);if(o.dirty||!remote||o.updatedAt>remote.updatedAt)merged.set(o.id,o);}write([...merged.values()].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)));
 }finally{running=false;}}
