import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

type StripeCustomer = { id: string; metadata?: Record<string, string> };
type StripeSubscription = { id: string; status: string; customer: string | { id: string } };
type StripeList<T> = { data: T[]; has_more: boolean };

async function stripeRequest<T>(path: string, stripeSecret: string, method = "GET"): Promise<T> {
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { Authorization: `Bearer ${stripeSecret}` },
  });
  const payload = await response.json().catch(() => null) as
    | (T & { error?: { message?: string } })
    | null;
  if (!response.ok || !payload) {
    throw new Error(payload?.error?.message || `Falha na comunicação com o Stripe (HTTP ${response.status}).`);
  }
  return payload;
}

export async function cancelAccountStripeSubscriptions(
  adminClient: SupabaseClient,
  userId: string,
  email: string,
  stripeSecret: string,
) {
  if (!stripeSecret) throw new Error("STRIPE_SECRET_KEY não está configurada; nenhuma alteração foi feita.");

  const { data: subscriptions, error } = await adminClient
    .from("subscriptions")
    .select("external_id,status")
    .eq("user_id", userId)
    .eq("provider", "stripe")
    .in("status", ["active", "trialing", "past_due", "paused"]);
  if (error) throw new Error(`Não foi possível verificar as assinaturas: ${error.message}`);

  const subscriptionIds = new Set<string>();
  for (const subscription of subscriptions || []) {
    const subscriptionId = String(subscription.external_id || "");
    if (!subscriptionId.startsWith("sub_")) {
      throw new Error("Há uma assinatura Stripe sem ID de assinatura válido. A ação foi interrompida para evitar cobrança não tratada.");
    }
    subscriptionIds.add(subscriptionId);
  }

  let customerCursor: string | null = null;
  while (true) {
    const customerQuery = new URLSearchParams({ email, limit: "100" });
    if (customerCursor) customerQuery.set("starting_after", customerCursor);
    const customers = await stripeRequest<StripeList<StripeCustomer>>(
      `customers?${customerQuery.toString()}`,
      stripeSecret,
    );
    for (const customer of customers.data) {
      if (customer.metadata?.user_id !== userId) continue;

      let subscriptionCursor: string | null = null;
      while (true) {
        const subscriptionQuery = new URLSearchParams({
          customer: customer.id,
          status: "all",
          limit: "100",
        });
        if (subscriptionCursor) subscriptionQuery.set("starting_after", subscriptionCursor);
        const stripeSubscriptions = await stripeRequest<StripeList<StripeSubscription>>(
          `subscriptions?${subscriptionQuery.toString()}`,
          stripeSecret,
        );
        stripeSubscriptions.data
          .filter((subscription) => !["canceled", "incomplete_expired"].includes(subscription.status))
          .forEach((subscription) => subscriptionIds.add(subscription.id));
        if (!stripeSubscriptions.has_more) break;
        subscriptionCursor = stripeSubscriptions.data.at(-1)?.id || null;
        if (!subscriptionCursor) throw new Error("O Stripe retornou uma página de assinaturas incompleta.");
      }
    }
    if (!customers.has_more) break;
    customerCursor = customers.data.at(-1)?.id || null;
    if (!customerCursor) throw new Error("O Stripe retornou uma página de clientes incompleta.");
  }

  for (const subscriptionId of subscriptionIds) {
    const current = await stripeRequest<StripeSubscription>(
      `subscriptions/${encodeURIComponent(subscriptionId)}`,
      stripeSecret,
    );
    const customerId = typeof current.customer === "string" ? current.customer : current.customer.id;
    const customer = await stripeRequest<StripeCustomer>(
      `customers/${encodeURIComponent(customerId)}`,
      stripeSecret,
    );
    if (customer.metadata?.user_id !== userId) {
      throw new Error(`A assinatura ${subscriptionId} não está vinculada à conta selecionada; a ação foi interrompida.`);
    }
    if (current.status !== "canceled") {
      await stripeRequest<StripeSubscription>(
        `subscriptions/${encodeURIComponent(subscriptionId)}`,
        stripeSecret,
        "DELETE",
      );
    }
  }

  const { error: updateError } = await adminClient
    .from("subscriptions")
    .update({ status: "canceled", updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("provider", "stripe")
    .in("status", ["active", "trialing", "past_due", "paused"]);
  if (updateError) {
    throw new Error(`Assinaturas canceladas no Stripe, mas não foi possível sincronizar o banco: ${updateError.message}`);
  }
}
