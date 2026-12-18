/**
 * FORJA Edge Function - progressive-overload
 *
 * POST /functions/v1/progressive-overload
 *   body: { exerciseName: string, repsLow?: number, repsHigh?: number }
 *
 * Resposta: { suggestedWeight, suggestedReps, reason, history }
 *
 * Faz no servidor para nao expor regra (e poder cobrar como feature PRO).
 */
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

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

    const sb = createClient(SUPABASE_URL, SERVICE_ROLE);
    const token = auth.replace("Bearer ", "");
    const { data: authData, error: authErr } = await sb.auth.getUser(token);
    if (authErr || !authData.user) return json({ error: "UNAUTHORIZED" }, 401);
    const userId = authData.user.id;

    const body = await req.json();
    const { exerciseName, repsLow = 8, repsHigh = 12, isUpperBody = true } = body;
    if (!exerciseName) return json({ error: "MISSING_EXERCISE" }, 400);

    const { data: history } = await sb
      .from("exercise_history")
      .select("weight, reps, rpe, estimated_1rm, performed_at")
      .eq("user_id", userId)
      .eq("exercise_name", exerciseName)
      .order("performed_at", { ascending: false })
      .limit(30);

    const suggestion = suggestNextLoad(history || [], { repsLow, repsHigh, isUpperBody });
    return json({ ...suggestion, historySample: (history || []).slice(0, 5) });
  } catch (e) {
    console.error(e);
    return json({ error: "INTERNAL" }, 500);
  }
});

function suggestNextLoad(history: any[], target: { repsLow: number; repsHigh: number; isUpperBody: boolean }) {
  const step = target.isUpperBody === false ? 5 : 2.5;
  if (!history.length) return { suggestedWeight: 20, suggestedReps: target.repsLow, reason: "Sem historico. Comece conservador." };

  const lastDate = history[0].performed_at.slice(0, 10);
  const lastSets = history.filter((h) => h.performed_at.slice(0, 10) === lastDate);
  const maxW = Math.max(...lastSets.map((s) => Number(s.weight)));
  const top = lastSets.filter((s) => Number(s.weight) === maxW);

  const avgReps = top.reduce((s, x) => s + Number(x.reps), 0) / top.length;
  const avgRpe = top.reduce((s, x) => s + (Number(x.rpe) || 7), 0) / top.length;
  const allTop = top.every((s) => Number(s.reps) >= target.repsHigh);
  const anyLow = top.some((s) => Number(s.reps) < target.repsLow);

  if (allTop && avgRpe <= 8) {
    return { suggestedWeight: maxW + step, suggestedReps: target.repsLow, reason: `Topo da faixa em ${top.length} series. +${step}kg.` };
  }
  if (anyLow || avgRpe >= 9.5) {
    return { suggestedWeight: Math.max(0, maxW - step), suggestedReps: target.repsLow, reason: `Esforco alto. Deload de ${step}kg.` };
  }
  if (avgReps >= (target.repsLow + target.repsHigh) / 2) {
    return { suggestedWeight: maxW, suggestedReps: Math.min(target.repsHigh, Math.round(avgReps + 1)), reason: "Mantenha. Busque +1 rep." };
  }
  return { suggestedWeight: maxW, suggestedReps: Math.round(avgReps), reason: "Mantenha. Foco em tecnica." };
}

function json(b: any, status = 200) {
  return new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
