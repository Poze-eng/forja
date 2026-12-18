import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";

const STRIPE_SECRET = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const APP_BASE_URL = Deno.env.get("APP_BASE_URL") ?? "https://app.forja.app";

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

    const sb = createClient(SUPABASE_URL, SERVICE_ROLE);
    const token = auth.replace("Bearer ", "");
    const { data: authData, error: authErr } = await sb.auth.getUser(token);
    if (authErr || !authData.user) return json({ error: "UNAUTHORIZED" }, 401);

    const email = authData.user.email ?? "";
    const existing = await stripe.customers.list({ email, limit: 1 });
    if (!existing.data.length) return json({ error: "CUSTOMER_NOT_FOUND" }, 404);

    const session = await stripe.billingPortal.sessions.create({
      customer: existing.data[0].id,
      return_url: `${APP_BASE_URL}/?portal=return`,
    });

    return json({ success: true, url: session.url });
  } catch (error) {
    console.error(error);
    return json({ error: "PORTAL_FAILED" }, 500);
  }
});

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}
