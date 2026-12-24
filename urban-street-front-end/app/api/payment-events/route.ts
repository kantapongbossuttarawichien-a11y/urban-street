import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { createHash, timingSafeEqual } from "node:crypto";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "no-store" };
const error = (message: string, status: number) => NextResponse.json({ error: message }, { status, headers: noStore });
function authorized(request: Request) {
  const secret = process.env.AUTOMATE_PAYMENT_TOKEN;
  const supplied = request.headers.get("x-automate-token") || "";
  if (!secret || secret.length < 32 || !supplied) return false;
  const a = createHash("sha256").update(supplied).digest();
  const b = createHash("sha256").update(secret).digest();
  return timingSafeEqual(a, b);
}
function backend() {
  return { url: process.env.GAS_API_URL || process.env.NEXT_PUBLIC_SHEETY_API_URL || "", token: process.env.GAS_API_TOKEN || "" };
}
async function callGas(method: "GET" | "POST", body?: object) {
  const { url, token } = backend();
  if (!url || !token) throw new Error("GAS backend is not configured");
  const target = new URL(url);
  if (method === "GET") {
    target.searchParams.set("sheet", "payment_events");
    target.searchParams.set("action", "get");
    target.searchParams.set("token", token);
  }
  const response = await fetch(target, {
    method, redirect: "follow", cache: "no-store",
    ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, token }) } : {}),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok || !(response.headers.get("content-type") || "").includes("application/json")) throw new Error("Payment backend unavailable");
  const data: unknown = await response.json();
  if (!data || typeof data !== "object" || "error" in data) throw new Error("Payment backend error");
  return data;
}
export async function POST(request: Request) {
  if (!authorized(request)) return error("Unauthorized", 401);
  let input: unknown;
  try { input = await request.json(); } catch { return error("Invalid JSON", 400); }
  if (!input || typeof input !== "object" || Array.isArray(input)) return error("Invalid event", 400);
  const v = input as Record<string, unknown>;
  if (v.source !== "krungthai-connext" || v.currency !== "THB" || !/^(?:0|[1-9]\\d{0,6})(?:\\.\\d{1,2})?$/.test(String(v.amount)) || Number(v.amount) <= 0) return error("Invalid payment details", 400);
  // Amount is NOT a transaction identifier. An event is a notification observation only.
  // A fresh unique id per notification is NOT a bank transaction reference.
  const observedAt = new Date().toISOString();
  const event = { id: crypto.randomUUID(), source: v.source, amount: Number(v.amount), currency: "THB", observedAt, status: "unverified" };
  try {
    const data = await callGas("POST", { sheet: "payment_events", action: "recordEvent", payload: event });
    if (!("success" in data) || data.success !== true) throw new Error("Payment not acknowledged");
    return NextResponse.json({ accepted: true, status: "unverified" }, { status: 202, headers: noStore });
  } catch {
    return error("Payment storage unavailable; retry later", 503);
  }
}
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return error("Unauthorized", 401);
  try {
    const data = await callGas("GET");
    if (!("events" in data) || !Array.isArray(data.events)) throw new Error("Invalid event response");
    return NextResponse.json({ events: data.events }, { headers: noStore });
  } catch {
    return error("Payment events unavailable", 503);
  }
}
