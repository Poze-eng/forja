import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import { cancelAccountStripeSubscriptions } from "../_shared/stripe-subscriptions.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function respond(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return respond({ message: "Método não permitido." }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const stripeSecret = Deno.env.get("STRIPE_SECRET_KEY") || "";
  const allowedAdmins = (Deno.env.get("ADMIN_EMAILS") || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  if (!url || !serviceRoleKey || !anonKey || !allowedAdmins.length) {
    console.error("[admin-manage-users] Configuração administrativa incompleta.");
    return respond({ message: "Gestão de usuários indisponível: configuração administrativa incompleta no servidor." }, 503);
  }

  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return respond({ message: "Autenticação necessária." }, 401);

  const authClient = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  const actorEmail = String(authData.user?.email || "").trim().toLowerCase();
  if (authError || !actorEmail) return respond({ message: "Sessão inválida ou expirada." }, 401);
  if (!authData.user?.email_confirmed_at) {
    return respond({ message: "Confirme o email da conta antes de acessar a gestão administrativa." }, 403);
  }
  if (!allowedAdmins.includes(actorEmail)) return respond({ message: "Acesso administrativo não autorizado." }, 403);

  let body: { action?: string; userId?: string; enabled?: boolean };
  try {
    body = await request.json();
  } catch {
    return respond({ message: "Corpo da solicitação inválido." }, 400);
  }
  const userId = String(body.userId || "");
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    return respond({ message: "Usuário inválido." }, 400);
  }
  if (body.action !== "delete" && body.action !== "set_exemption") {
    return respond({ message: "Ação inválida." }, 400);
  }
  if (body.action === "set_exemption" && typeof body.enabled !== "boolean") {
    return respond({ message: "Informe se a isenção deve ser ativada ou removida." }, 400);
  }

  const adminClient = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  const { data: target, error: targetError } = await adminClient
    .from("profiles")
    .select("id,email")
    .eq("id", userId)
    .maybeSingle();
  if (targetError) {
    console.error("[admin-manage-users] Falha ao localizar conta:", targetError.message);
    return respond({ message: "Não foi possível localizar a conta selecionada." }, 500);
  }
  if (!target) return respond({ message: "A conta selecionada não existe mais." }, 404);
  if (allowedAdmins.includes(String(target.email || "").trim().toLowerCase())) {
    return respond({ message: "Contas administrativas protegidas não podem ser alteradas nem removidas por esta ação." }, 403);
  }

  if (body.action === "set_exemption" && body.enabled === false) {
    const { data: existingExemption, error: exemptionError } = await adminClient
      .from("plan_exemptions").select("user_id").eq("user_id", userId).maybeSingle();
    if (exemptionError) {
      console.error("[admin-manage-users] Falha ao verificar isenção:", exemptionError.message);
      return respond({ message: "Não foi possível confirmar a isenção atual." }, 500);
    }
    if (!existingExemption) {
      return respond({ message: "Esta conta não possui uma isenção ativa para remover." }, 409);
    }
  }

  try {
    if (body.action === "delete" || body.enabled === true) {
      await cancelAccountStripeSubscriptions(adminClient, userId, target.email, stripeSecret);
    }

    if (body.action === "delete") {
      const { error } = await adminClient.auth.admin.deleteUser(userId, true);
      if (error) throw new Error(`Não foi possível excluir a conta: ${error.message}`);
      return respond({ success: true, deleted: true });
    }

    const { error } = await adminClient.rpc("admin_set_plan_exemption", {
      p_user_id: userId,
      p_enabled: body.enabled,
      p_granted_by: authData.user.id,
    });
    if (error) throw new Error(error.message);
    return respond({ success: true, isExempt: body.enabled });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Falha ao atualizar a conta.";
    console.error("[admin-manage-users] Ação administrativa falhou:", message);
    return respond({ message }, 500);
  }
});
