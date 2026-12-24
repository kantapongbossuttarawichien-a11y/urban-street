import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { readSaleRowMatch } from "@/lib/sales";

/**
 * Authenticated bridge to the Google Apps Script backend.
 *
 * The browser never sees the GAS URL or token: it names a sheet and an action,
 * and this route adds both before calling GAS server-side.
 */

const ALLOWED_SHEETS = new Set(["menu", "sales", "orders"]);
const ALLOWED_ACTIONS = new Set(["add", "update", "delete", "addBatch", "upsertOrder"]);

function getBackendConfig() {
  // NEXT_PUBLIC_SHEETY_API_URL is the old name, still read here (server-side only)
  // so existing deployments keep working until GAS_API_URL is set.
  const url = process.env.GAS_API_URL || process.env.NEXT_PUBLIC_SHEETY_API_URL || "";
  const token = process.env.GAS_API_TOKEN || "";
  return { url, token };
}

function jsonError(error: string, status: number, details?: string) {
  return NextResponse.json(details ? { error, details } : { error }, { status });
}

async function requireSession() {
  const session = await getServerSession(authOptions);
  return session ? null : jsonError("Unauthorized", 401);
}

/** Turns a GAS reply into a route response. GAS always answers 200, so its errors arrive in the body. */
async function relay(response: Response) {
  if (response.status === 404) {
    return jsonError("Google Script returned 404. Please check your Web App URL and Deployment status.", 502);
  }

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    const text = await response.text();
    console.error("Proxy: GAS returned non-JSON response:", text.substring(0, 200));
    return jsonError("Google Script returned non-JSON response.", 502, text.substring(0, 500));
  }

  const data = await response.json();
  if (data && typeof data === "object" && "error" in data && data.error) {
    return jsonError("Google Script error", 502, String(data.error));
  }

  return NextResponse.json(data);
}

export async function GET(request: Request) {
  const unauthorized = await requireSession();
  if (unauthorized) return unauthorized;

  const { url, token } = getBackendConfig();
  if (!url) return jsonError("GAS_API_URL is not configured", 500);

  const sheet = new URL(request.url).searchParams.get("sheet") || "";
  if (!ALLOWED_SHEETS.has(sheet)) return jsonError("Unknown sheet", 400);

  const target = new URL(url);
  target.searchParams.set("action", "get");
  target.searchParams.set("sheet", sheet);
  if (sheet === "sales" && new URL(request.url).searchParams.get("scope") === "today") target.searchParams.set("scope", "today");
  if (token) target.searchParams.set("token", token);

  try {
    const started = performance.now();
    const response = await fetch(target, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
      redirect: "follow",
    });
    const result = await relay(response);
    result.headers.set("Server-Timing", `gas;dur=${(performance.now() - started).toFixed(1)}`);
    return result;
  } catch (error: unknown) {
    console.error("Proxy GET Error:", error);
    const message = error instanceof Error ? error.message : String(error);
    return jsonError("Failed to connect to GAS", 502, message);
  }
}

export async function POST(request: Request) {
  const unauthorized = await requireSession();
  if (unauthorized) return unauthorized;

  const { url, token } = getBackendConfig();
  if (!url) return jsonError("GAS_API_URL is not configured", 500);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  if (!body || typeof body !== "object") return jsonError("Invalid request", 400);
  const { action, sheet, id, payload, where: rawWhere } = body as Record<string, unknown>;
  const where = readSaleRowMatch(rawWhere);

  if (typeof action !== "string" || !ALLOWED_ACTIONS.has(action)) return jsonError("Unknown action", 400);
  if (typeof sheet !== "string" || !ALLOWED_SHEETS.has(sheet)) return jsonError("Unknown sheet", 400);
  if (id !== undefined && typeof id !== "string" && typeof id !== "number") return jsonError("Invalid id", 400);
  if (payload !== undefined && (payload === null || typeof payload !== "object" || Array.isArray(payload))) {
    return jsonError("Invalid payload", 400);
  }
  if ((sheet === "orders") !== (action === "upsertOrder")) return jsonError("Invalid order action", 400);
  if (action === "upsertOrder") { const o=payload as Record<string,unknown>|undefined; if(!o || typeof o.id!=="string" || !/^[a-f0-9-]{36}$/.test(o.id) || typeof o.number!=="string" || !Array.isArray(o.items) || !o.items.length || o.items.length>100 || !["pending","preparing","ready","completed","cancelled"].includes(String(o.status))) return jsonError("Invalid order",400); }
  if (action === "addBatch") {
    const rows = (payload as { rows?: unknown } | undefined)?.rows;
    if (sheet !== "sales" || !Array.isArray(rows) || rows.length < 1 || rows.length > 50 || !rows.every(row => row && typeof row.saleId === "string" && /^[a-f0-9]{32}$/.test(row.saleId) && typeof row.items === "string" && typeof row.total === "number" && Number.isFinite(row.total) && row.total >= 0 && typeof row.timestamp === "string" && Number.isFinite(Date.parse(row.timestamp)) && row.status === "completed")) return jsonError("Invalid batch", 400);
  }
  if (where === null) return jsonError("Invalid where", 400);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, sheet, id, where, payload, token: token || undefined }),
      signal: AbortSignal.timeout(20_000),
      redirect: "follow", // GAS answers through a redirect to googleusercontent.com
    });
    return await relay(response);
  } catch (error: unknown) {
    console.error("Proxy POST Error:", error);
    const message = error instanceof Error ? error.message : String(error);
    return jsonError("Failed to connect to GAS", 502, message);
  }
}
