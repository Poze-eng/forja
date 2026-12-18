/* ============================================================
   FORJA — Bootstrap principal
   V1.2.1-beta.1: trata `?invite=<code>` antes do boot principal e
   garante stub seguro de Forja.ui (P0-1).
   V1.2.2-RC2: (1) guarda anti-simulação — em produção o app NUNCA
   usa o repositório local, mesmo se config.mode estiver errado;
   (2) confirmação de retorno do checkout Stripe (?checkout=success)
   SEM ativar plano no frontend — quem confirma é o webhook.
   ============================================================ */
(function bootstrap(global) {
  const Forja = global.Forja || (global.Forja = {});
  const config = global.ForjaConfig;

  // RC2 — GUARDA DE MODO: o repositório local simula pagamentos, IA e
  // alterações de plano. Ele só pode ser selecionado em ambiente de
  // desenvolvimento explícito (localhost/file) ou com ?mode=local|mock.
  // Em qualquer host público, forçamos "supabase" e registramos aviso.
  function isLocalDevHost() {
    try {
      const h = String(global.location?.hostname || "");
      return global.location?.protocol === "file:"
        || h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h.endsWith(".local");
    } catch (_) { return false; }
  }
  function resolveRepositoryMode() {
    let requested = String(config?.mode || "supabase").toLowerCase();
    try {
      const p = new URLSearchParams(global.location.search).get("mode");
      if (p && ["supabase", "local", "mock"].includes(p)) requested = p;
    } catch (_) {}
    if ((requested === "local" || requested === "mock") && !isLocalDevHost()) {
      console.error(
        "[FORJA] config.mode='" + requested + "' ignorado: repositório local SIMULA " +
        "pagamentos e IA e não pode ser usado em produção. Usando 'supabase'."
      );
      requested = "supabase";
    }
    return requested;
  }
  const resolvedMode = resolveRepositoryMode();
  Forja.runtimeMode = resolvedMode; // exposto p/ diagnóstico (tela Conta/Sobre)

  // V1.2.1-beta.1: stub idempotente de Forja.ui caso utils.js nao tenha
  // criado por algum motivo (defesa em profundidade).
  if (!Forja.ui) {
    Forja.ui = {
      _stub: true,
      render() {},
      forceFullRender() {},
      refreshCurrentRoute() {},
    };
  }

  // V1.2.1-beta.1: processa ?invite=<code> ANTES do boot. Marca o
  // proximo signup/login para virar role="personal". Nao depende de
  // banco — em modo local persistimos a intencao em localStorage.
  // Em producao, validar/consumir via edge function (escopo futuro).
  function captureInviteFromUrl() {
    try {
      const params = new URLSearchParams(global.location.search);
      const code = params.get("invite");
      if (!code) return;
      // Convites ainda não são validados pelo servidor em produção.
      if (Forja.runtimeMode !== "supabase") {
        localStorage.setItem("forja:pendingPersonalInvite", String(code));
      }
      // Limpa a URL para nao reusar acidentalmente
      params.delete("invite");
      const cleanSearch = params.toString();
      const newUrl = `${global.location.pathname}${cleanSearch ? "?" + cleanSearch : ""}${global.location.hash || ""}`;
      global.history.replaceState(null, "", newUrl);
    } catch (_) { /* ignore */ }
  }

  // Afiliados (docs/CRESCIMENTO/AFILIADOS.md): captura ?ref=CODIGO e grava
  // com validade de ForjaConfig.affiliates.cookieDays. Funciona em modo local
  // e em Supabase (apenas registra a intencao; o backend consolida depois).
  // Aditivo: se o programa estiver desligado, nada muda para o usuario.
  function captureReferralFromUrl() {
    try {
      const params = new URLSearchParams(global.location.search);
      const ref = params.get("ref");
      if (!ref) return;
      const days = Number(config?.affiliates?.cookieDays || 30);
      localStorage.setItem("forja:ref", JSON.stringify({
        code: String(ref),
        capturedAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + days * 86400000).toISOString(),
      }));
      params.delete("ref");
      const cleanSearch = params.toString();
      const newUrl = `${global.location.pathname}${cleanSearch ? "?" + cleanSearch : ""}${global.location.hash || ""}`;
      global.history.replaceState(null, "", newUrl);
    } catch (_) { /* ignore */ }
  }

  const repository = resolvedMode === "supabase" ? Forja.supabaseRepository : Forja.localRepository;
  Forja.repository = repository;

  // RC2 — Retorno do Stripe Checkout: exibe o resultado sem conceder acesso.
  // A ativação do plano chega via webhook stripe-webhook -> profiles.tier
  // (assinatura validada criptograficamente). Aqui apenas informamos e
  // disparamos um refresh da quota/perfil. URL é limpa em seguida.
  function handleCheckoutReturn() {
    try {
      const params = new URLSearchParams(global.location.search);
      const status = params.get("checkout");
      if (!status) return;
      const plan = params.get("plan") || "";
      params.delete("checkout");
      params.delete("plan");
      const cleanSearch = params.toString();
      const newUrl = `${global.location.pathname}${cleanSearch ? "?" + cleanSearch : ""}${global.location.hash || ""}`;
      global.history.replaceState(null, "", newUrl);
      setTimeout(() => {
        try {
          if (status === "success") {
            Forja.utils?.toast?.(
              "Pagamento recebido pelo Stripe. Seu plano é ativado automaticamente em instantes.",
              "success"
            );
            Forja.repository?.getQuotaStatus?.().catch?.(() => {});
          } else if (status === "cancelled") {
            Forja.utils?.toast?.("Checkout cancelado. Nenhuma cobrança foi feita.", "error");
          }
        } catch (_) {}
      }, 600);
      Forja.analytics?.events?.checkoutReturned?.(status, plan);
    } catch (_) {}
  }

  async function boot() {
    try {
      captureInviteFromUrl();
      captureReferralFromUrl();
      handleCheckoutReturn();

      Forja.analytics?.events?.appOpened?.();

      // Inicializa o roteador antes do primeiro render (lê hash)
      Forja.router.init();

      // Registra o renderer como único subscriber do store
      Forja.store.subscribe(() => Forja.ui.render());

      // Boot do repository (preenche state)
      await repository.boot(Forja.store);

      // V1.2.1-beta.1: aplica convite pendente (se houver) ao usuario logado.
      try {
        const pending = localStorage.getItem("forja:pendingPersonalInvite");
        const u = Forja.store.currentUser?.();
        if (Forja.runtimeMode === "supabase") {
          localStorage.removeItem("forja:pendingPersonalInvite");
        } else if (pending && u && u.role !== "personal") {
          u.role = "personal";
          u.personalInvite = { code: pending, acceptedAt: new Date().toISOString() };
          await repository.saveUser?.(u);
          localStorage.removeItem("forja:pendingPersonalInvite");
          try { Forja.utils?.toast?.("Convite aceito. Você agora é Personal Trainer.", "success"); } catch (_) {}
        }
      } catch (_) {}

      // Afiliados: vincula o codigo ?ref= ao usuario logado (uma unica vez).
      // Se nao houver usuario logado, o ref permanece salvo e sera vinculado
      // no primeiro boot apos o cadastro/login.
      try {
        const rawRef = localStorage.getItem("forja:ref");
        const uRef = Forja.store.currentUser?.();
        if (rawRef && uRef && !uRef.referredBy) {
          const ref = JSON.parse(rawRef);
          if (!ref.expiresAt || new Date(ref.expiresAt).getTime() > Date.now()) {
            uRef.referredBy = { code: ref.code, source: "link", attributedAt: new Date().toISOString() };
            await repository.saveUser?.(uRef);
            localStorage.removeItem("forja:ref");
          }
        }
      } catch (_) {}

      // Cota (opcional, falha silenciosa)
      if (repository.getQuotaStatus) {
        try { await repository.getQuotaStatus(); } catch (_) {}
      }

      // Primeiro render
      Forja.ui.forceFullRender();
    } catch (error) {
      console.error("[FORJA boot error]", error);
      const root = document.querySelector("#app");
      if (root) {
        root.innerHTML = `
          <div class="loader-page" style="text-align:center;padding:0 24px">
            <h1 class="t-h1" style="color:var(--danger)">Erro de inicialização</h1>
            <p class="t-body t-muted" style="max-width:480px;margin:0 auto">${error.message || "Não foi possível iniciar o app."}</p>
            <button class="btn primary mt-5" onclick="location.reload()">Tentar novamente</button>
          </div>
        `;
      }
    }
  }

  // Handler global de erros pra não deixar tela preta silenciosa
  global.addEventListener("error", (e) => {
    console.error("[FORJA uncaught]", e.error || e.message);
  });
  global.addEventListener("unhandledrejection", (e) => {
    console.error("[FORJA unhandled promise]", e.reason);
  });

  // Inicia
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
