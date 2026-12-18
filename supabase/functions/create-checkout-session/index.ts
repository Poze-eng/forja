import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";

const STRIPE_SECRET = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const APP_BASE_URL = Deno.env.get("APP_BASE_URL") ?? "https://fitforja.netlify.app";

const PRICE_MAP: Record<string, { env: string; tier: string }> = {
  pro_monthly: { env: "STRIPE_PRICE_PRO_MONTHLY", tier: "pro" },
  pro_yearly: { env: "STRIPE_PRICE_PRO_YEARLY", tier: "pro" },
  pro_plus_monthly: { env: "STRIPE_PRICE_PRO_PLUS_MONTHLY", tier: "pro_plus" },
  pro_plus_yearly: { env: "STRIPE_PRICE_PRO_PLUS_YEARLY", tier: "pro_plus" },
};

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const stripe = new Stripe(STRIPE_SECRET, { apiVersion: "2024-06-20", httpClient: Stripe.createFetchHttpClient() });

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return json({ error: "UNAUTHORIZED" }, 401);

    const body = await req.json();
    const planKey = String(body?.planKey || "");
    if (!PRICE_MAP[planKey]) return json({ error: "INVALID_PLAN" }, 400);

    const sb = createClient(SUPABASE_URL, SERVICE_ROLE);
    const token = auth.replace("Bearer ", "");
    const { data: authData, error: authErr } = await sb.auth.getUser(token);
    if (authErr || !authData.user) return json({ error: "UNAUTHORIZED" }, 401);

    const userId = authData.user.id;
    const email = authData.user.email ?? "";
    const { data: exemption, error: exemptionError } = await sb
      .from("plan_exemptions").select("user_id").eq("user_id", userId).maybeSingle();
    if (exemptionError) throw exemptionError;
    if (exemption) return json({ error: "PLAN_EXEMPTION_ACTIVE", message: "Sua conta já tem acesso isento aos recursos pagos." }, 409);

    const { data: profile } = await sb.from("profiles").select("full_name").eq("id", userId).maybeSingle();

    const lookup = PRICE_MAP[planKey];
    const priceId = Deno.env.get(lookup.env) ?? "";
    if (!priceId) return json({ error: `MISSING_${lookup.env}` }, 500);

    let customerId = "";
    const existing = await stripe.customers.list({ email, limit: 1 });
    if (existing.data.length) {
      customerId = existing.data[0].id;
      await stripe.customers.update(customerId, { metadata: { user_id: userId } });
    } else {
      const customer = await stripe.customers.create({
        email,
        name: profile?.full_name || undefined,
        metadata: { user_id: userId },
      });
      customerId = customer.id;
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${APP_BASE_URL}/?checkout=success&plan=${planKey}`,
      cancel_url: `${APP_BASE_URL}/?checkout=cancelled&plan=${planKey}`,
      allow_promotion_codes: true,
      client_reference_id: userId,
      metadata: { user_id: userId, plan_key: planKey, tier: lookup.tier },
      subscription_data: {
        metadata: { user_id: userId, plan_key: planKey, tier: lookup.tier },
      },
    });

    return json({ success: true, url: session.url, sessionId: session.id });
  } catch (error) {
    console.error(error);
    return json({ error: "CHECKOUT_FAILED" }, 500);
  }
});

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}
