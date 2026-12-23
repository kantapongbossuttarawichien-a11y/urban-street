// Thai PromptPay mobile proxy, EMV TLV and CRC-16/CCITT-FALSE.
export const PAYMENT_KEY = "rinliu.promptpay.mobile";
export function promptPayPayload(phone: string, amount: number): string {
  const mobile = phone.replace(/[\s-]/g, "");
  if (!/^0[689]\d{8}$/.test(mobile)) throw new Error("กรุณาระบุเบอร์พร้อมเพย์ 10 หลัก");
  if (!Number.isFinite(amount) || amount <= 0 || amount > 999999.99) throw new Error("ยอดชำระไม่ถูกต้อง");
  const tlv = (id: string, value: string) => id + String(value.length).padStart(2, "0") + value;
  const body = tlv("00","01")+tlv("01","12")+tlv("29",tlv("00","A000000677010111")+tlv("01","0066"+mobile.slice(1)))+tlv("53","764")+tlv("54",amount.toFixed(2))+tlv("58","TH")+"6304";
  let crc=0xffff;
  for (const c of body) { crc ^= c.charCodeAt(0)<<8; for(let i=0;i<8;i++) crc=((crc<<1)^((crc&0x8000)?0x1021:0))&0xffff; }
  return body+crc.toString(16).toUpperCase().padStart(4,"0");
}
// QR Model 2, version 5-L, byte mode, one RS block (108 data + 26 ECC).
export function paymentMatrix(payload: string): boolean[][] {
  const bytes = new TextEncoder().encode(payload);
  if(bytes.length>106) throw new Error("QR payload too long");
  const bits:number[]=[];
  const put=(v:number,n:number)=>{for(let i=n-1;i>=0;i--)bits.push((v>>>i)&1);};
  put(4,4);put(bytes.length,8);for(const b of bytes)put(b,8);
  put(0,Math.min(4,864-bits.length));while(bits.length%8)bits.push(0);
  const data:number[]=[];for(let i=0;i<bits.length;i+=8)data.push(bits.slice(i,i+8).reduce((a,b)=>a*2+b,0));
  for(let i=0;data.length<108;i++)data.push(i%2?17:236);
  const mul=(a:number,b:number)=>{let z=0;while(b){if(b&1)z^=a;b>>>=1;a=(a<<1)^((a&128)?285:0);}return z;};
  let gen=[1],root=1;
  for(let i=0;i<26;i++){const next=Array(gen.length+1).fill(0);gen.forEach((v,j)=>{next[j]^=v;next[j+1]^=mul(v,root);});gen=next;root=mul(root,2);}
  const work=[...data,...Array(26).fill(0)];for(let i=0;i<108;i++){const f=work[i];for(let j=0;j<gen.length;j++)work[i+j]^=mul(gen[j],f);}
  const code=[...data,...work.slice(108)];
  const n=37,m=Array.from({length:n},()=>Array<boolean>(n).fill(false)),reserved=Array.from({length:n},()=>Array<boolean>(n).fill(false));
  const set=(x:number,y:number,v:boolean)=>{if(x>=0&&y>=0&&x<n&&y<n){m[y][x]=v;reserved[y][x]=true;}};
  for(const [cx,cy] of [[3,3],[33,3],[3,33]])for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy));set(cx+dx,cy+dy,d!==2&&d!==4);}
  for(let i=8;i<n-8;i++){set(i,6,i%2===0);set(6,i,i%2===0);}
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)set(30+dx,30+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);
  const format=0x77c4;const bit=(i:number)=>((format>>>i)&1)!==0;
  for(let i=0;i<6;i++)set(8,i,bit(i));set(8,7,bit(6));set(8,8,bit(7));set(7,8,bit(8));for(let i=9;i<15;i++)set(14-i,8,bit(i));
  for(let i=0;i<8;i++)set(n-1-i,8,bit(i));for(let i=8;i<15;i++)set(8,n-15+i,bit(i));set(8,n-8,true);
  let k=0;for(let right=n-1;right>=1;right-=2){if(right===6)right=5;for(let vert=0;vert<n;vert++){const y=((right+1)&2)===0?n-1-vert:vert;for(let j=0;j<2;j++){const x=right-j;if(reserved[y][x])continue;const v=k<code.length*8?((code[k>>>3]>>>(7-(k&7)))&1):0;m[y][x]=Boolean(v^((x+y)%2===0?1:0));k++;}}}
  return m;
}
