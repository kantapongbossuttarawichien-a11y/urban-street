"use client";
import { useLanguage } from "@/components/LanguageProvider";

import React, { useState, useMemo } from "react";
import { enqueuePrintLabels } from "@/lib/printer";
import { printerConfig, connected, flushPrintQueue } from "@/lib/niimbot";
import { PaymentQR } from "@/components/settings/PaymentSettings";
import { PAYMENT_KEY, promptPayPayload } from "@/lib/promptpay";
import { Plus } from "lucide-react";
import { Header } from "@/components/pos/Header";
import { CheckoutBar } from "@/components/pos/CheckoutBar";
import {
  DndContext,
  closestCenter,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { SortableMenuCard } from "@/components/pos/SortableMenuCard";
import dynamic from "next/dynamic";
const AddMenuModal = dynamic(() => import("@/components/pos/AddMenuModal").then(m => m.AddMenuModal));
import { ToastNotification } from "@/components/common/ToastNotification";
import { usePOS } from "@/hooks/usePOS";
import { useToast } from "@/hooks/useToast";
import { useMenuDndSensors } from "@/hooks/useMenuDndSensors";

export default function POSPage() {
  const { t } = useLanguage();
  const {
    menus,
    cart,
    total,
    dailyRevenue,
    isLoading,
    isRevenueLoading,

    addToCart,
    removeFromCart,
    updateCup,
    handleDragEnd,
    saveOrder,
    fetchMenus,
  } = usePOS();

  const activeMenus = useMemo(() => menus.filter(item => item.isActive !== false), [menus]);
  const activeMenuIds = useMemo(() => activeMenus.map(item => item.id), [activeMenus]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [payment, setPayment] = useState(false);
  const [method, setMethod] = useState<"qr" | "cash">("qr");
  const [phone, setPhone] = useState("");
  const [paid, setPaid] = useState(false);
  const [paymentTotal, setPaymentTotal] = useState(0);
  const [cash, setCash] = useState("");
  const [printStatus,setPrintStatus]=useState("");
  const openPayment = () => { try { setPhone(localStorage.getItem(PAYMENT_KEY) || ""); } catch { setPhone(""); } setPaymentTotal(total); setCash(String(total)); setPaid(false); setPrintStatus(""); setPayment(true); };
  let qrValid = false; try { promptPayPayload(phone, paymentTotal); qrValid = true; } catch { qrValid = false; }
  const { toast, showToast } = useToast();
  const sensors = useMenuDndSensors();

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over) {
      handleDragEnd(active.id, over.id);
    }
  };

  const onSaveOrder = () => {
    const result = saveOrder();
    if (result?.queued) {
      setPaid(true);
      try {
        if(printerConfig().auto){
          const timestamp=new Date().toISOString();
          const orderId=crypto.randomUUID().slice(0,8).toUpperCase();
          enqueuePrintLabels(cart.map((cup,i)=>({id:orderId+"-"+i,orderId,name:cup.name,options:[cup.selectedSweetness?"หวาน "+cup.selectedSweetness:"",cup.selectedSize].filter(Boolean).join(" · "),timestamp,index:i+1,total:cart.length})));
          setPrintStatus("เพิ่มรายการรอพิมพ์แล้ว");
          if(connected())void flushPrintQueue().then(()=>setPrintStatus("ตรวจสอบรายการพิมพ์ใน Settings")).catch(()=>setPrintStatus("พิมพ์ไม่สำเร็จหรือผลไม่แน่นอน · ตรวจสอบก่อนลองซ้ำ"));
        }
      }catch{setPrintStatus("บันทึกคิวพิมพ์ไม่สำเร็จ · ยอดขายถูกบันทึกแล้ว");}
      showToast("success", t("รับรายการขายแล้ว"), t("กำลังส่งข้อมูลไปยัง Google Sheets"));
    } else if (result && !result.queued) {
      showToast("error", t("เกิดข้อผิดพลาด!"), t("กรุณาลองใหม่อีกครั้ง"));
    }
  };

  return (
    <main className="flex flex-col min-h-[calc(100dvh-var(--app-nav-height))] bg-background text-foreground font-sans selection:bg-stone-200">
      <Header dailyRevenue={dailyRevenue} isLoading={isRevenueLoading} />

      <section className={`flex-1 w-full max-w-6xl mx-auto ui-page-padding pt-3 sm:pt-4 ${cart.length ? 'pb-24' : 'pb-4'}`}>
        <div className="flex justify-between items-center gap-2 mb-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="text-base font-semibold">{t("เลือกเครื่องดื่ม")}</h2>
            <span className="text-[11px] text-stone-500 shrink-0">{activeMenus.length} {t("เมนู")}</span>
          </div>
          <button type="button" onClick={() => setShowAddModal(true)} className="inline-flex items-center justify-center gap-1 ui-button-secondary px-2 font-medium text-primary shrink-0 rounded-xl hover:bg-surface" aria-label={t("เพิ่มเมนู")}>
            <Plus size={16} strokeWidth={1.7} aria-hidden="true" /> {t("เพิ่มเมนู")}
          </button>
        </div>
        {!isLoading && activeMenus.length === 0 && <p className="py-10 text-center text-sm text-stone-500">{t("ยังไม่มีเมนูที่เปิดขาย")}</p>}
        {isLoading && menus.length === 0 ? (
          <div className="grid pos-menu-grid gap-3" aria-busy="true">
            {[...Array(8)].map((_, i) => (
              <div key={i} aria-hidden="true" className="flex flex-col w-full min-w-0 overflow-hidden rounded-xl bg-white border border-stone-200/70 shadow-sm p-1 animate-pulse">
                <div className="relative w-full aspect-square rounded-lg bg-surface overflow-hidden">
                  <div className="absolute top-0 right-0 min-w-[54px] rounded-bl-xl bg-white px-[7px] pb-1 pt-0.5"><div className="h-5 w-10 rounded bg-stone-100"/></div>
                </div>
                <div className="flex flex-col flex-1 px-1.5 py-1.5 gap-0.5 w-full">
                  <div className="h-[25px] flex items-center"><div className="h-4 w-3/4 rounded bg-stone-100"/></div>
                  <div className="h-8 flex flex-col justify-center gap-1.5"><div className="h-2.5 w-full rounded bg-stone-100"/><div className="h-2.5 w-4/5 rounded bg-stone-100"/></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <DndContext 
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onDragEnd}
          >
            <SortableContext 
              items={activeMenuIds}
              strategy={rectSortingStrategy}
            >
              <div className="grid pos-menu-grid gap-3">
                {activeMenus
                  .map((item) => (
                    <SortableMenuCard key={item.id} item={item} onAdd={addToCart} />
                  ))
                }
                

              </div>
            </SortableContext>
          </DndContext>
        )}
      </section>

      <CheckoutBar 
        cart={cart}
        total={total} 
        onSave={openPayment} 
        onRemoveItem={removeFromCart}
        onUpdateCup={updateCup}
      />

      {payment && <div className="fixed inset-0 z-[100] bg-background overflow-y-auto" role="dialog" aria-modal="true" aria-label="ชำระเงิน">
        <header className="brand-header pos-header sticky top-0 ui-page-padding"><button className="min-h-11 text-primary font-semibold" onClick={()=>setPayment(false)}>{paid?"กลับหน้าขาย":"‹ กลับตะกร้า"}</button></header>
        <section className="max-w-md mx-auto ui-page-padding py-4 space-y-3">
          <h1 className="text-xl font-semibold">{paid?"ชำระเงินสำเร็จ":"ชำระเงิน"}</h1>
          <div className="rounded-2xl bg-white border ui-surface p-4 text-center space-y-3"><p className="text-sm text-stone-500">ยอดชำระ</p><p className="text-3xl font-semibold text-primary">฿{paymentTotal.toFixed(2)}</p>
          {paid?<p className="text-green-700">รับรายการขายแล้ว · รอส่งข้อมูลตามระบบเดิม</p>:<><div className="grid grid-cols-2 gap-2">{(["qr","cash"] as const).map(m=><button key={m} onClick={()=>setMethod(m)} className={`min-h-11 rounded-xl border ${method===m?"bg-primary text-white":"bg-white"}`}>{m==="qr"?"PromptPay":"เงินสด"}</button>)}</div>
          {method==="qr"?<><div className="bg-primary text-white rounded-xl p-3 font-semibold">THAI QR PAYMENT<br/><small>PromptPay</small></div>{qrValid?<PaymentQR phone={phone} total={paymentTotal}/>:<p className="text-sm text-red-700">กรุณาตั้งค่าเบอร์พร้อมเพย์ใน Settings ก่อน</p>}<p className="text-xs text-stone-500">ตรวจสอบชื่อผู้รับและยอดเงินในแอปธนาคาร · รอยืนยันเงินเข้า</p></>:<><label className="block text-sm">รับเงินสด<input type="number" min="0" step="0.01" value={cash} onChange={e=>setCash(e.target.value)} className="block w-full border rounded-xl min-h-11 px-3 mt-2"/></label><p>เงินทอน ฿{Math.max(0,Number(cash)-paymentTotal).toFixed(2)}</p></>}
          <button disabled={method==="qr"?!qrValid:!cash||!Number.isFinite(Number(cash))||Number(cash)<paymentTotal} onClick={()=>{if(window.confirm("ยืนยันว่าได้รับเงินจริงครบตามยอดแล้ว?"))onSaveOrder();}} className="w-full ui-button-primary rounded-xl bg-primary text-white disabled:opacity-40">ยืนยันรับเงิน</button></>}
          </div>
          {paid&&printStatus&&<p role="status" className="text-sm">{printStatus}</p>}
          {paid&&<button className="w-full ui-button-primary rounded-xl bg-primary text-white" onClick={()=>setPayment(false)}>สร้างออเดอร์ใหม่</button>}
        </section></div>}
      {showAddModal && <AddMenuModal 
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => {
          fetchMenus();
          showToast("success", t("เพิ่มเมนูสำเร็จ"));
        }}
        onError={(msg) => {
          showToast("error", t("เกิดข้อผิดพลาด!"), msg || t("กรุณาลองใหม่อีกครั้ง"));
        }}
        maxOrderIndex={Math.max(0, ...menus.map(m => Number(m.orderIndex) || 0))}
      />}

      <ToastNotification 
        show={toast.show}
        type={toast.type}
        title={toast.title}
        subtitle={toast.subtitle}
      />
    </main>
  );
}
