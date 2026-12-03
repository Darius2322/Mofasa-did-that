import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { stkQuery } from "@/lib/mpesa";

type CallbackItem = { Name: string; Value?: string | number };
type StkCallback = {
  CheckoutRequestID?: string;
  ResultCode?: number | string;
  ResultDesc?: string;
  CallbackMetadata?: { Item?: CallbackItem[] };
};

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

const ack = () => NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const expected = process.env.MPESA_CALLBACK_SECRET ?? "";
  if (!expected || !safeEqual(token, expected)) {
    return NextResponse.json({ ResultCode: 1, ResultDesc: "Rejected" }, { status: 403 });
  }

  let raw: { Body?: { stkCallback?: StkCallback } };
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json({ ResultCode: 1, ResultDesc: "Bad request" }, { status: 400 });
  }
  const cb = raw.Body?.stkCallback;
  if (!cb?.CheckoutRequestID) return NextResponse.json({ ResultCode: 1, ResultDesc: "Bad request" }, { status: 400 });

  const items = cb.CallbackMetadata?.Item ?? [];
  const get = (name: string) => items.find((i) => i.Name === name)?.Value;
  const resultCode = Number(cb.ResultCode);
  const amount = get("Amount");
  const receipt = get("MpesaReceiptNumber");
  const phone = get("PhoneNumber");

  // Never trust the callback alone: ask Safaricom to confirm before recording money as received.
  let verified = false;
  if (resultCode === 0) {
    for (let attempt = 0; attempt < 3 && !verified; attempt++) {
      try {
        verified = (await stkQuery(cb.CheckoutRequestID)) === 0;
      } catch {
        verified = false;
      }
      if (!verified) await new Promise((r) => setTimeout(r, 2000));
    }
  }

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("apply_mpesa_callback", {
    p_checkout_request_id: cb.CheckoutRequestID,
    p_result_code: resultCode,
    p_result_desc: String(cb.ResultDesc ?? ""),
    p_receipt: receipt === undefined ? null : String(receipt),
    p_amount: amount === undefined ? null : Number(amount),
    p_phone: phone === undefined ? null : String(phone),
    p_raw: raw,
    p_verified: verified,
  });
  if (error) console.error("apply_mpesa_callback error:", error.message);
  else console.log("mpesa callback:", data);

  return ack();
}
