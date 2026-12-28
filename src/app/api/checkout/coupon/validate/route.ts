import { NextResponse } from "next/server";
import {
  backendJson,
  callBackend,
  requireProxyAuth,
} from "@/lib/backend-proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const authResult = await requireProxyAuth(request);
  if (!authResult.ok) return authResult.response;

  let body: { code?: string; subtotal?: number; storeId?: string | null };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  const subtotal = Number(body.subtotal);
  if (!Number.isFinite(subtotal) || subtotal <= 0) {
    return NextResponse.json(
      { message: "Add items to your basket before applying a coupon." },
      { status: 400 },
    );
  }

  const result = await callBackend("/api/customer/coupons/validate", {
    method: "POST",
    headers: authResult.headers,
    body: {
      code: String(body.code || ""),
      subtotal,
      ...(body.storeId ? { storeId: body.storeId } : {}),
    },
  });

  return backendJson(result, "We could not validate this coupon right now.");
}
