import { NextResponse } from "next/server";
import { callBackend } from "@/lib/backend-proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Returns which payment gateways are currently configured on Express. */
export async function GET() {
  const result = await callBackend("/api/payments/methods", { timeoutMs: 10_000 });
  const data = result.data as
    | {
        cod?: boolean;
        stripe?: boolean;
        bkash?: boolean;
        bkashCurrency?: string;
        bkashUsdToBdtRate?: number;
      }
    | null;

  if (result.status >= 200 && result.status < 300 && data) {
    const rate = Number(data.bkashUsdToBdtRate);
    return NextResponse.json({
      cod: true,
      stripe: Boolean(data.stripe),
      bkash: Boolean(data.bkash),
      bkashCurrency: data.bkashCurrency || "BDT",
      bkashUsdToBdtRate:
        Number.isFinite(rate) && rate > 0 ? rate : 122,
    });
  }

  // Cash on Delivery is always supported by Express even if /methods hiccups.
  return NextResponse.json({
    cod: true,
    stripe: false,
    bkash: false,
    bkashCurrency: "BDT",
    bkashUsdToBdtRate: 122,
  });
}
