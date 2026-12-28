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

  const body = (await request.json().catch(() => ({}))) as {
    sessionId?: string;
    orderId?: string;
  };
  const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
  const sessionId =
    typeof body.sessionId === "string" ? body.sessionId.trim() : undefined;

  if (!orderId) {
    return NextResponse.json(
      {
        message:
          "We could not tell which order this cancelled payment belongs to. Check My Orders for details.",
      },
      { status: 400 },
    );
  }

  const result = await callBackend(
    `/api/customer/orders/${encodeURIComponent(orderId)}/payment/cancel`,
    {
      method: "POST",
      headers: authResult.headers,
      body: { ...(sessionId ? { sessionId } : {}) },
    },
  );
  return backendJson(
    result,
    "We could not record this cancelled payment. Please try again.",
  );
}
