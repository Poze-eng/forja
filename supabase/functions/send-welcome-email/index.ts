import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const WELCOME_FROM_EMAIL = Deno.env.get("WELCOME_FROM_EMAIL") ?? "";
const WELCOME_APP_URL = Deno.env.get("WELCOME_APP_URL") ?? "https://fitforja.netlify.app";
const DELIVERY_LEASE_MS = 10 * 60 * 1000;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "METHOD_NOT_ALLOWED" }, 405);

  try {
    if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !RESEND_API_KEY || !WELCOME_FROM_EMAIL) {
      return json({ error: "WELCOME_EMAIL_NOT_CONFIGURED" }, 503);
    }

    const appUrl = new URL(WELCOME_APP_URL);
    if (appUrl.protocol !== "https:") return json({ error: "WELCOME_EMAIL_NOT_CONFIGURED" }, 503);

    const authorization = req.headers.get("Authorization") ?? "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return json({ error: "UNAUTHORIZED" }, 401);

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { data: authData, error: authError } = await admin.auth.getUser(token);
    if (authError || !authData.user) return json({ error: "UNAUTHORIZED" }, 401);
    if (!authData.user.email) return json({ error: "USER_EMAIL_UNAVAILABLE" }, 400);

    const shouldSend = await claimDelivery(admin, authData.user.id);
    if (!shouldSend) return json({ success: true, status: "already_sent_or_processing" });

    const displayName = String(authData.user.user_metadata?.full_name ?? "").trim().slice(0, 80);
    const greeting = displayName ? `Olá, ${escapeHtml(displayName)}!` : "Olá!";
    const textGreeting = displayName ? `Olá, ${displayName}!` : "Olá!";
    const appLink = appUrl.toString().replace(/\/$/, "");
    let resendResponse: Response;
    try {
      resendResponse = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `forja-welcome-${authData.user.id}`,
        },
        body: JSON.stringify({
          from: WELCOME_FROM_EMAIL,
          to: [authData.user.email],
          subject: "Bem-vindo à FORJA",
          html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#202124;line-height:1.6"><h1 style="color:#c46b3b">Bem-vindo à FORJA</h1><p>${greeting}</p><p>Sua conta está pronta. A FORJA está aqui para acompanhar sua evolução, um treino de cada vez.</p><p style="margin:28px 0"><a href="${appLink}" style="background:#c46b3b;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:700">Acessar a FORJA</a></p><p>Treine com consistência e respeite o seu ritmo.</p></div>`,
          text: `${textGreeting}\n\nSua conta está pronta. A FORJA está aqui para acompanhar sua evolução, um treino de cada vez.\n\nAcesse: ${appLink}\n\nTreine com consistência e respeite o seu ritmo.`,
        }),
      });
    } catch (error) {
      await markDeliveryFailed(admin, authData.user.id);
      console.error("Falha de rede ao enviar email de boas-vindas.", error);
      return json({ error: "WELCOME_EMAIL_SEND_FAILED" }, 502);
    }

    if (!resendResponse.ok) {
      await markDeliveryFailed(admin, authData.user.id);
      console.error("Resend rejeitou o email de boas-vindas.", resendResponse.status);
      return json({ error: "WELCOME_EMAIL_SEND_FAILED" }, 502);
    }

    const { data: delivery, error: finalizeError } = await admin
      .from("welcome_email_deliveries")
      .update({ status: "sent", sent_at: new Date().toISOString(), updated_at: new Date().toISOString() })
      .eq("user_id", authData.user.id)
      .eq("status", "sending")
      .select("user_id")
      .maybeSingle();

    if (finalizeError) throw finalizeError;
    if (!delivery) throw new Error("Welcome email delivery record could not be finalized.");

    return json({ success: true, status: "sent" });
  } catch (error) {
    console.error("Falha no envio do email de boas-vindas.", error);
    return json({ error: "WELCOME_EMAIL_SEND_FAILED" }, 500);
  }
});

async function claimDelivery(admin: ReturnType<typeof createClient>, userId: string) {
  const now = new Date();
  const nowIso = now.toISOString();
  const { data: inserted, error: insertError } = await admin
    .from("welcome_email_deliveries")
    .insert({ user_id: userId, status: "sending", updated_at: nowIso })
    .select("user_id")
    .maybeSingle();

  if (!insertError && inserted) return true;
  if (insertError?.code !== "23505") throw insertError ?? new Error("Could not claim welcome email delivery.");

  const { data: existing, error: readError } = await admin
    .from("welcome_email_deliveries")
    .select("status, updated_at")
    .eq("user_id", userId)
    .maybeSingle();

  if (readError) throw readError;
  if (!existing || existing.status === "sent") return false;

  const staleBefore = new Date(now.getTime() - DELIVERY_LEASE_MS).toISOString();
  if (existing.status === "sending" && Date.parse(existing.updated_at) > now.getTime() - DELIVERY_LEASE_MS) return false;

  let update = admin
    .from("welcome_email_deliveries")
    .update({ status: "sending", sent_at: null, updated_at: nowIso })
    .eq("user_id", userId)
    .eq("status", existing.status);

  if (existing.status === "sending") update = update.lt("updated_at", staleBefore);

  const { data: claimed, error: claimError } = await update.select("user_id").maybeSingle();
  if (claimError) throw claimError;
  return Boolean(claimed);
}

async function markDeliveryFailed(admin: ReturnType<typeof createClient>, userId: string) {
  const { error } = await admin
    .from("welcome_email_deliveries")
    .update({ status: "failed", updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("status", "sending");

  if (error) console.error("Não foi possível registrar a falha do email de boas-vindas.", error);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
