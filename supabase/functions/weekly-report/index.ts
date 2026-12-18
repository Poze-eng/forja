/**
 * FORJA Edge Function - weekly-report
 *
 * Roda via cron (pg_cron ou GitHub Action). Gera resumo semanal por usuario
 * e envia para um webhook de email (Resend) ou push (OneSignal).
 *
 * Schedule sugerido: toda segunda 09:00 America/Sao_Paulo
 */
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const FROM_EMAIL = Deno.env.get("FROM_EMAIL") ?? "FORJA <relatorio@forja.app>";
const CRON_SECRET = Deno.env.get("CRON_SECRET") ?? "";

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("method not allowed", { status: 405 });
  }
  if (!CRON_SECRET) {
    return new Response("cron secret not configured", { status: 503 });
  }
  if (req.headers.get("x-cron-secret") !== CRON_SECRET) {
    return new Response("forbidden", { status: 403 });
  }

  const sb = createClient(SUPABASE_URL, SERVICE_ROLE);

  // pega usuarios ativos (com pelo menos 1 sessao em 60 dias)
  const since = new Date(Date.now() - 60 * 86400000).toISOString();
  const { data: activeUsers } = await sb
    .from("workout_sessions")
    .select("user_id")
    .gte("finished_at", since);
  const userIds = [...new Set((activeUsers || []).map((r) => r.user_id))];

  let sent = 0;
  for (const userId of userIds) {
    try {
      const { data: profile } = await sb.from("profiles").select("email, full_name, xp, streak").eq("id", userId).single();
      if (!profile?.email) continue;

      const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();
      const { data: sessions } = await sb.from("workout_sessions")
        .select("day_name, total_volume, xp, finished_at, sets")
        .eq("user_id", userId)
        .gte("finished_at", weekAgo)
        .order("finished_at", { ascending: false });

      const count = sessions?.length || 0;
      const totalVolume = (sessions || []).reduce((s, x) => s + Number(x.total_volume || 0), 0);
      const xpGained = (sessions || []).reduce((s, x) => s + (x.xp || 0), 0);

      const html = renderEmail({
        name: profile.full_name || profile.email.split("@")[0],
        count, totalVolume, xpGained,
        streak: profile.streak || 0,
        sessions: sessions || [],
      });

      if (RESEND_API_KEY) {
        await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            from: FROM_EMAIL,
            to: profile.email,
            subject: count === 0 ? "Que tal voltar a treinar? 🔥" : `Sua semana na FORJA: ${count} treinos, ${Math.round(totalVolume)}kg`,
            html,
          }),
        });
      }
      sent++;
    } catch (err) {
      console.error("user fail", userId, err);
    }
  }

  return new Response(JSON.stringify({ ok: true, sent }), { headers: { "Content-Type": "application/json" } });
});

function renderEmail({ name, count, totalVolume, xpGained, streak, sessions }: any) {
  const items = sessions.slice(0, 7).map((s: any) => `
    <tr><td style="padding:6px 0;">${new Date(s.finished_at).toLocaleDateString("pt-BR")}</td>
    <td>${s.day_name}</td>
    <td style="text-align:right;">${Math.round(Number(s.total_volume))} kg</td></tr>
  `).join("");

  const cta = count === 0
    ? `<a href="https://app.forja.app/?route=workout" style="background:#ff4d00;color:#fff;padding:12px 22px;border-radius:8px;font-weight:800;text-decoration:none;">Voltar a treinar</a>`
    : `<a href="https://app.forja.app/?route=dashboard" style="background:#ff4d00;color:#fff;padding:12px 22px;border-radius:8px;font-weight:800;text-decoration:none;">Ver progresso</a>`;

  return `
  <div style="font-family:Inter,Arial,sans-serif;background:#0a0a0b;color:#f6f4ef;padding:32px;">
    <h1 style="font-family:Impact,sans-serif;font-size:42px;letter-spacing:.04em;margin:0 0 4px;">FORJA</h1>
    <p style="color:#aaa69f;margin:0 0 24px;">Resumo semanal</p>
    <p style="font-size:18px;">Ola ${name}!</p>
    ${count === 0
      ? `<p>Voce nao treinou esta semana. Lembra do seu objetivo? 🎯 Volta hoje, nem que seja um treino curto. Streak nao se constroi sozinho.</p>`
      : `<p><strong>${count} treinos</strong>, <strong>${Math.round(totalVolume)} kg</strong> de volume e <strong>+${xpGained} XP</strong> nesta semana. Streak atual: <strong>${streak} dias</strong>.</p>`
    }
    ${count ? `<table style="width:100%;border-collapse:collapse;margin:18px 0;color:#f6f4ef;">${items}</table>` : ""}
    <p style="margin:24px 0;">${cta}</p>
    <p style="color:#77736c;font-size:12px;margin-top:32px;">Voce recebe este email porque tem conta na FORJA. Para sair, responda com "sair".</p>
  </div>`;
}
