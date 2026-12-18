import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function readAllPages<T>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const rows: T[] = [];
  const pageSize = 1000;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await fetchPage(offset, offset + pageSize - 1);
    if (error) throw new Error(error.message);
    const page = data || [];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return respond({ message: "Método não permitido." }, 405);

  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const allowedAdmins = (Deno.env.get("ADMIN_EMAILS") || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!token) return respond({ message: "Autenticação necessária." }, 401);
  if (!url || !anonKey || !serviceRoleKey || !allowedAdmins.length) {
    console.error("[admin-dashboard] Configuração segura da função incompleta.");
    return respond({ message: "Painel global indisponível: configuração administrativa incompleta no servidor." }, 503);
  }

  const authClient = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user?.email) return respond({ message: "Sessão inválida ou expirada." }, 401);
  if (!authData.user.email_confirmed_at) {
    return respond({ message: "Confirme o email da conta antes de acessar o painel administrativo." }, 403);
  }
  if (!allowedAdmins.includes(authData.user.email.trim().toLowerCase())) {
    return respond({ message: "Acesso administrativo não autorizado." }, 403);
  }

  const adminClient = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  let profiles;
  let sessions;
  let quotasData;
  let exemptions;
  try {
    [profiles, sessions, quotasData, exemptions] = await Promise.all([
      readAllPages((from, to) => adminClient.from("profiles")
        .select("id,email,full_name,tier,xp,onboarding_completed,created_at,last_active_at")
        .order("created_at", { ascending: false }).order("id", { ascending: true }).range(from, to)),
      readAllPages((from, to) => adminClient.from("workout_sessions")
        .select("id,user_id,email,day_name,sets,finished_at")
        .order("finished_at", { ascending: false }).order("id", { ascending: true }).range(from, to)),
      readAllPages((from, to) => adminClient.from("usage_quotas")
        .select("user_id,ai_generations_used,ai_chats_used").order("user_id", { ascending: true }).range(from, to)),
      readAllPages((from, to) => adminClient.from("plan_exemptions")
        .select("user_id").order("user_id", { ascending: true }).range(from, to)),
    ]);
  } catch (error) {
    console.error("[admin-dashboard] Consulta administrativa falhou:", error instanceof Error ? error.message : error);
    return respond({ message: "Não foi possível carregar os dados administrativos." }, 500);
  }

  const quotas = new Map<string, typeof quotasData[number]>(quotasData.map((row) => [row.user_id, row] as const));
  const exemptUsers = new Set<string>(exemptions.map((row) => row.user_id));
  const users = profiles.map((row) => {
    const quota = quotas.get(row.id);
    return {
      id: row.id,
      email: row.email,
      name: row.full_name,
      tier: row.tier || "free",
      isExempt: exemptUsers.has(row.id),
      xp: Number(row.xp || 0),
      onboardingCompleted: Boolean(row.onboarding_completed),
      createdAt: row.created_at,
      lastActiveAt: row.last_active_at,
      role: allowedAdmins.includes(String(row.email || "").trim().toLowerCase()) ? "admin" : "athlete",
      usage: {
        aiGenerationsUsed: Number(quota?.ai_generations_used || 0),
        aiChatsUsed: Number(quota?.ai_chats_used || 0),
      },
    };
  });

  const mappedSessions = sessions.map((row) => ({
    id: row.id,
    userId: row.user_id,
    email: row.email,
    dayName: row.day_name,
    sets: Array.isArray(row.sets) ? row.sets : [],
    finishedAt: row.finished_at,
  }));

  return respond({ users, sessions: mappedSessions, generatedAt: new Date().toISOString() });
});
