import { NextResponse } from "next/server";
import { calculateCouponDiscount, connectMongo } from "@/lib/checkout-server";
import type { CouponValidationResult } from "@/lib/coupon-types";

export const runtime = "nodejs";

export async function POST(request: Request) {
  let body: { code?: string; subtotal?: number };
  try {
    body = (await request.json()) as { code?: string; subtotal?: number };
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

  try {
    const db = await connectMongo();
    const result = await calculateCouponDiscount(
      db,
      String(body.code || ""),
      subtotal,
      request.headers.get("cookie"),
    );

    if ("error" in result) {
      const validation: CouponValidationResult = {
        valid: false,
        coupon: {
          id: "",
          code: String(body.code || "").toUpperCase(),
          discountType: "fixed",
          discountValue: 0,
          active: false,
        },
        discountAmount: 0,
        subtotal,
        totalAfterDiscount: subtotal,
        message: result.error,
      };
      return NextResponse.json(validation);
    }

    const validation: CouponValidationResult = {
      valid: true,
      coupon: {
        id: "",
        code: result.code,
        discountType: "fixed",
        discountValue: result.discountAmount,
        active: true,
      },
      discountAmount: result.discountAmount,
      subtotal,
      totalAfterDiscount: Math.max(0, subtotal - result.discountAmount),
    };
    return NextResponse.json(validation);
  } catch (error) {
    console.error("[checkout/coupon/validate]", error);
    return NextResponse.json(
      { message: "We could not validate this coupon right now." },
      { status: 502 },
    );
  }
}
