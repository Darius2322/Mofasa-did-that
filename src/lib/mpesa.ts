// M-Pesa (Safaricom Daraja) STK Push helpers. Server only.

function cfg() {
  const e = process.env;
  return {
    base: e.MPESA_ENV === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke",
    key: e.MPESA_CONSUMER_KEY,
    secret: e.MPESA_CONSUMER_SECRET,
    shortcode: e.MPESA_SHORTCODE,
    passkey: e.MPESA_PASSKEY,
    callbackSecret: e.MPESA_CALLBACK_SECRET,
    site: e.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, ""),
    type: e.MPESA_TRANSACTION_TYPE === "CustomerBuyGoodsOnline" ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline",
  };
}

export function mpesaConfigured() {
  const c = cfg();
  return Boolean(
    c.key && c.secret && c.shortcode && c.passkey && c.callbackSecret && c.site && process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

async function getToken() {
  const c = cfg();
  const auth = Buffer.from(`${c.key}:${c.secret}`).toString("base64");
  const res = await fetch(`${c.base}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
    cache: "no-store",
  });
  if (!res.ok) throw new Error("mpesa_auth_failed");
  const json = (await res.json()) as { access_token?: string };
  if (!json.access_token) throw new Error("mpesa_auth_failed");
  return json.access_token;
}

function timestamp() {
  const d = new Date(Date.now() + 3 * 3600 * 1000); // Nairobi time
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
}

export async function stkPush(args: { phone: string; amount: number; reference: string; description: string }) {
  const c = cfg();
  const token = await getToken();
  const ts = timestamp();
  const password = Buffer.from(`${c.shortcode}${c.passkey}${ts}`).toString("base64");
  const res = await fetch(`${c.base}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: c.shortcode,
      Password: password,
      Timestamp: ts,
      TransactionType: c.type,
      Amount: Math.ceil(args.amount),
      PartyA: args.phone,
      PartyB: c.shortcode,
      PhoneNumber: args.phone,
      CallBackURL: `${c.site}/api/payments/mpesa/callback/${c.callbackSecret}`,
      AccountReference: args.reference.slice(0, 12),
      TransactionDesc: args.description.slice(0, 13),
    }),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as {
    ResponseCode?: string;
    MerchantRequestID?: string;
    CheckoutRequestID?: string;
  } | null;
  if (!res.ok || !json || json.ResponseCode !== "0" || !json.CheckoutRequestID) throw new Error("stk_push_rejected");
  return { merchantRequestId: json.MerchantRequestID ?? "", checkoutRequestId: json.CheckoutRequestID };
}

// Asks Safaricom directly what happened. Returns the ResultCode (0 = paid) or null if it can't tell yet.
export async function stkQuery(checkoutRequestId: string): Promise<number | null> {
  const c = cfg();
  const token = await getToken();
  const ts = timestamp();
  const password = Buffer.from(`${c.shortcode}${c.passkey}${ts}`).toString("base64");
  const res = await fetch(`${c.base}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ BusinessShortCode: c.shortcode, Password: password, Timestamp: ts, CheckoutRequestID: checkoutRequestId }),
    cache: "no-store",
  });
  const json = (await res.json().catch(() => null)) as { ResultCode?: string | number } | null;
  if (!json || json.ResultCode === undefined) return null;
  return Number(json.ResultCode);
}
