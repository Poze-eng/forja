import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { cancelAccountStripeSubscriptions } from "../_shared/stripe-subscriptions.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const STRIPE_SECRET = Deno.env.get("STRIPE_SECRET_KEY") ?? "";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  try {
    const auth = req.headers.get("Authorization");
    if (!auth) return json({ error: "UNAUTHORIZED" }, 401);
    if (!SUPABASE_URL || !SERVICE_ROLE) return json({ error: "DELETE_ACCOUNT_UNAVAILABLE" }, 503);

    const sb = createClient(SUPABASE_URL, SERVICE_ROLE);
    const token = auth.replace(/^Bearer\s+/i, "");
    const { data: authData, error: authErr } = await sb.auth.getUser(token);
    if (authErr || !authData.user) return json({ error: "UNAUTHORIZED" }, 401);

    const userId = authData.user.id;
    await cancelAccountStripeSubscriptions(sb, userId, authData.user.email || "", STRIPE_SECRET);
    const { error } = await sb.auth.admin.deleteUser(userId, true);
    if (error) throw error;

    return json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha ao excluir a conta.";
    console.error("[delete-account] Falha ao excluir conta:", message);
    return json({ error: "DELETE_ACCOUNT_FAILED", message }, 500);
  }
});

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}
