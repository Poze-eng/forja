/* FORJA — Tela de Auth */
(function attachAuthScreen(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml, toast } = Forja.utils;

  function view() {
    const mode = Forja.store.state.authMode || "signin";
    const isSignup = mode === "signup";
    const isRecoveryRequest = mode === "recovery-request";
    const isRecoveryUpdate = mode === "recovery-update";
    const isRecovery = isRecoveryRequest || isRecoveryUpdate;
    return `
      <main class="auth-page">
        <div class="auth-card-wrap">
          <div class="auth-brand">
            <div class="logo">FORJA</div>
            <p class="tagline">Veja sua evolução acontecer.</p>
          </div>

          ${isRecovery ? `
          <div class="auth-tabs">
            <button class="auth-tab active" data-authmode="${isRecoveryUpdate ? "recovery-update" : "recovery-request"}" type="button">
              ${isRecoveryUpdate ? "Nova senha" : "Recuperar senha"}
            </button>
          </div>` : `
          <div class="auth-tabs" role="tablist">
            <button class="auth-tab ${!isSignup ? "active" : ""}" data-authmode="signin" type="button">Entrar</button>
            <button class="auth-tab ${isSignup ? "active" : ""}" data-authmode="signup" type="button">Criar conta</button>
          </div>`}

          <form id="authForm" class="card stack">
            ${Forja.store.state.authMessage ? `<p class="t-small" role="alert" style="padding:12px;border:1px solid rgba(239,68,68,.4);border-radius:10px;color:#fecaca">${escapeHtml(Forja.store.state.authMessage)}</p>` : ""}
            ${isRecoveryRequest ? `
              <p class="t-small t-muted">Se houver uma conta com esse email, enviaremos um link de recuperação.</p>` : ""}
            ${isSignup ? `
              <label class="field">Nome
                <input id="name" type="text" autocomplete="name" placeholder="Como prefere ser chamado">
              </label>` : ""}
            ${!isRecoveryUpdate ? `
              <label class="field">Email
                <input id="email" type="email" autocomplete="email" required placeholder="voce@email.com">
              </label>` : ""}
            ${isRecoveryUpdate ? `
              <label class="field">Nova senha
                <input id="password" type="password" autocomplete="new-password" required minlength="6" placeholder="Mínimo 6 caracteres">
              </label>
              <label class="field">Confirme a nova senha
                <input id="password-confirm" type="password" autocomplete="new-password" required minlength="6" placeholder="Digite a senha novamente">
              </label>` : isRecoveryRequest ? "" : `
              <label class="field">Senha
                <input id="password" type="password" autocomplete="${isSignup ? "new" : "current"}-password" required minlength="6" placeholder="Mínimo 6 caracteres">
              </label>`}
            <button class="btn primary large full mt-2" type="submit">
              ${isRecoveryUpdate ? "Salvar nova senha" : isRecoveryRequest ? "Enviar link de recuperação" : isSignup ? "Criar conta grátis" : "Entrar"}
            </button>
            <p class="t-small t-muted text-center mt-2">
              ${isRecovery
                ? `<button type="button" class="t-mono" style="color:var(--accent-2);font-weight:600" data-authmode="signin">Voltar para entrar</button>`
                : isSignup
                ? `Já tem conta? <button type="button" class="t-mono" style="color:var(--accent-2);font-weight:600" data-authmode="signin">Fazer login</button>`
                : `Não tem conta? <button type="button" class="t-mono" style="color:var(--accent-2);font-weight:600" data-authmode="signup">Criar grátis</button>`}
            </p>
            ${!isRecovery && !isSignup ? `
              <p class="t-small text-center">
                <button type="button" class="t-mono" style="color:var(--accent-2);font-weight:600" data-authmode="recovery-request">Esqueci minha senha</button>
              </p>` : ""}
          </form>

          <p class="t-small t-muted text-center" style="opacity:0.6">
            Ao continuar você concorda com nossos termos. Consulte um profissional de saúde antes de iniciar atividade física.
          </p>
        </div>
      </main>
    `;
  }

  function bind() {
    document.querySelectorAll("[data-authmode]").forEach((btn) => {
      btn.addEventListener("click", () => Forja.store.set({ authMode: btn.dataset.authmode, authMessage: null }));
    });
    const form = document.querySelector("#authForm");
    if (!form) return;
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const mode = Forja.store.state.authMode || "signin";
      const email = (document.querySelector("#email")?.value || "").trim();
      const password = document.querySelector("#password")?.value || "";
      const passwordConfirm = document.querySelector("#password-confirm")?.value || "";
      const name = (document.querySelector("#name")?.value || "").trim();
      const submit = form.querySelector("button[type=submit]");
      submit.disabled = true;
      submit.textContent = "Aguarde...";
      try {
        if (mode === "recovery-request") {
          await Forja.repository.resetPasswordForEmail({ email });
          toast("Se houver uma conta com esse email, enviaremos um link para redefinir a senha.", "success");
          submit.disabled = false;
          submit.textContent = "Enviar link de recuperação";
        } else if (mode === "recovery-update") {
          if (password !== passwordConfirm) throw new Error("As senhas não conferem.");
          await Forja.repository.updatePassword(password);
          await Forja.repository.signOut();
          Forja.store.set({ authMode: "signin" });
          toast("Senha atualizada. Entre com sua nova senha.", "success");
        } else if (mode === "signup") {
          const result = await Forja.repository.signUp({ email, password, name });
          Forja.analytics?.events?.signupCompleted?.("email_password");
          if (result?.session) {
            if (Forja.runtimeMode === "supabase") {
              toast("Conta criada. Estamos enviando seu email de boas-vindas.", "success");
              Forja.repository.sendWelcomeEmail().catch((welcomeEmailError) => {
                console.error("Falha ao enviar email de boas-vindas.", welcomeEmailError);
                toast("Conta criada e acesso liberado, mas o email de boas-vindas não foi enviado.", "error");
              });
            } else {
              toast("Conta criada com sucesso.", "success");
            }
          } else if (Forja.runtimeMode === "supabase") {
            Forja.store.set({ authMode: "signin" });
            toast("Conta criada. Confirme seu email pelo link enviado antes de entrar.", "success");
            submit.disabled = false;
            submit.textContent = "Criar conta grátis";
          } else {
            toast("Conta criada, mas não foi possível iniciar sua sessão. Tente entrar ou redefinir sua senha.", "error");
            submit.disabled = false;
            submit.textContent = "Criar conta grátis";
          }
        } else {
          await Forja.repository.signIn({ email, password });
          Forja.analytics?.events?.loginCompleted?.("email_password");
          toast("Entrada realizada.", "success");
        }
      } catch (error) {
        toast(error.message, "error");
        submit.disabled = false;
        submit.textContent = mode === "recovery-update"
          ? "Salvar nova senha"
          : mode === "recovery-request"
            ? "Enviar link de recuperação"
            : mode === "signup"
              ? "Criar conta grátis"
              : "Entrar";
      }
    });
  }

  Forja.screens = Forja.screens || {};
  Forja.screens.auth = { view, bind };
})(window);
