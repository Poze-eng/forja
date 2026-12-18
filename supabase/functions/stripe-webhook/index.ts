/**
 * FORJA Edge Function - stripe-webhook
 *
 * Recebe eventos do Stripe e atualiza profiles.tier + subscriptions.
 * Configure no Stripe Dashboard: endpoint = https://<PROJETO>.supabase.co/functions/v1/stripe-webhook
 *
 * Variaveis de ambiente:
 *   STRIPE_WEBHOOK_SECRET
 *   STRIPE_SECRET_KEY
 *   SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * IMPORTANTE: na Stripe, configure os 'lookup_key' / 'metadata.tier' dos prices
 *   forja_pro_monthly       -> tier=pro
 *   forja_pro_plus_monthly  -> tier=pro_plus
 *   forja_pro_yearly        -> tier=pro
 *   forja_pro_plus_yearly   -> tier=pro_plus
 */
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import Stripe from "https://esm.sh/stripe@14.21.0?target=deno";

const STRIPE_SECRET = Deno.env.get("STRIPE_SECRET_KEY") ?? "";
const WEBHOOK_SECRET = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const stripe = new Stripe(STRIPE_SECRET, { apiVersion: "2024-06-20", httpClient: Stripe.createFetchHttpClient() });
const cryptoProvider = Stripe.createSubtleCryptoProvider();

serve(async (req) => {
  const sig = req.headers.get("Stripe-Signature");
  const raw = await req.text();
  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(raw, sig!, WEBHOOK_SECRET, undefined, cryptoProvider);
  } catch (e) {
    console.error("invalid signature", e);
    return new Response("invalid signature", { status: 400 });
  }

  const sb = createClient(SUPABASE_URL, SERVICE_ROLE);

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.resumed": {
        const subscription = event.type === "checkout.session.completed"
          ? await stripe.subscriptions.retrieve((event.data.object as Stripe.Checkout.Session).subscription as string)
          : event.data.object as Stripe.Subscription;

        const customerId = subscription.customer as string;
        const customer = await stripe.customers.retrieve(customerId) as Stripe.Customer;
        const userId = customer.metadata?.user_id;
        if (!userId) { console.warn("no user_id in customer metadata"); break; }
        const { data: profile, error: profileError } = await sb.from("profiles").select("id").eq("id", userId).maybeSingle();
        if (profileError) throw profileError;
        if (!profile) { console.warn("subscription event ignored for deleted user", userId); break; }

        const priceItem = subscription.items.data[0];
        const tier = priceItem.price.metadata?.tier
          || (priceItem.price.lookup_key?.includes("plus") ? "pro_plus" : "pro");

        const { error: subscriptionError } = await sb.from("subscriptions").upsert({
          user_id: userId,
          provider: "stripe",
          external_id: subscription.id,
          product_id: priceItem.price.id,
          tier,
          status: subscription.status,
          current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
          raw: subscription as any,
          updated_at: new Date().toISOString(),
        }, { onConflict: "provider,external_id" });
        if (subscriptionError) throw subscriptionError;

        if (subscription.status === "active" || subscription.status === "trialing") {
          const { data: exemption, error: exemptionError } = await sb
            .from("plan_exemptions").select("user_id").eq("user_id", userId).maybeSingle();
          if (exemptionError) throw exemptionError;
          if (!exemption) {
            const { error: tierError } = await sb.from("profiles").update({ tier }).eq("id", userId);
            if (tierError) throw tierError;
          }
        }
        break;
      }

      case "customer.subscription.deleted":
      case "customer.subscription.paused": {
        const sub = event.data.object as Stripe.Subscription;
        const customer = await stripe.customers.retrieve(sub.customer as string) as Stripe.Customer;
        const userId = customer.metadata?.user_id;
        if (!userId) break;
        const { data: profile, error: profileError } = await sb.from("profiles").select("id").eq("id", userId).maybeSingle();
        if (profileError) throw profileError;
        if (!profile) { console.warn("subscription event ignored for deleted user", userId); break; }

        const { error: subscriptionError } = await sb.from("subscriptions").update({
          status: sub.status,
          updated_at: new Date().toISOString(),
        }).eq("provider", "stripe").eq("external_id", sub.id);
        if (subscriptionError) throw subscriptionError;

        const { data: exemption, error: exemptionError } = await sb
          .from("plan_exemptions").select("user_id").eq("user_id", userId).maybeSingle();
        if (exemptionError) throw exemptionError;
        if (!exemption) {
          const { error: tierError } = await sb.from("profiles").update({ tier: "free" }).eq("id", userId);
          if (tierError) throw tierError;
        }
        break;
      }

      case "invoice.payment_failed": {
        const inv = event.data.object as Stripe.Invoice;
        const customer = await stripe.customers.retrieve(inv.customer as string) as Stripe.Customer;
        const userId = customer.metadata?.user_id;
        if (!userId) break;
        await sb.from("subscriptions").update({ status: "past_due", updated_at: new Date().toISOString() })
          .eq("provider", "stripe").eq("external_id", inv.subscription as string);
        break;
      }

      default:
        // ignora
        break;
    }
  } catch (e) {
    console.error("handler error", e);
    return new Response("handler error", { status: 500 });
  }

  return new Response("ok", { status: 200 });
});
