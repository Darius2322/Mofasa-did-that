import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { mpesaConfigured, stkPush } from "@/lib/mpesa";
import { UUID_RE } from "@/lib/format";

const messages: Record<string, string> = {
  booking_not_found: "We could not find that booking.",
  booking_not_payable: "This booking is not waiting for payment.",
  hold_expired: "Your reserved time has expired. Please choose a new time.",
  payment_in_progress: "A payment request is already in progress. Wait a minute and try again.",
  nothing_due: "Nothing is due on this booking.",
  invalid_phone: "Enter a valid Safaricom number, for example 0712 345 678.",
};

export async function POST(request: Request) {
  if (!mpesaConfigured()) {
    return NextResponse.json({ error: "M-Pesa payments are not available yet." }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please log in." }, { status: 401 });

  let body: { bookingId?: string; phone?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  if (!body.bookingId || !UUID_RE.test(body.bookingId)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: rows, error } = await admin.rpc("create_payment_attempt", {
    p_user_id: user.id,
    p_booking_id: body.bookingId,
    p_phone: String(body.phone ?? ""),
  });
  const attempt = (rows as { payment_id: string; amount_kes: number; booking_reference: string; phone: string }[] | null)?.[0];
  if (error || !attempt) {
    const key = Object.keys(messages).find((k) => error?.message.includes(k));
    return NextResponse.json({ error: key ? messages[key] : "Could not start the payment." }, { status: key ? 409 : 500 });
  }

  try {
    const res = await stkPush({
      phone: attempt.phone,
      amount: Number(attempt.amount_kes),
      reference: attempt.booking_reference,
      description: "Booking",
    });
    await admin.rpc("record_stk_initiated", {
      p_payment_id: attempt.payment_id,
      p_merchant_request_id: res.merchantRequestId,
      p_checkout_request_id: res.checkoutRequestId,
      p_phone: attempt.phone,
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("STK push failed:", e instanceof Error ? e.message : "unknown");
    await admin.rpc("fail_payment", { p_payment_id: attempt.payment_id, p_reason: "stk_push_failed" });
    return NextResponse.json(
      { error: "We could not send the M-Pesa prompt. Please check your number and try again." },
      { status: 502 },
    );
  }
}
