/* ============================================================
   FORJA — Painel Personal/Academia (Web)
   Renderizado apenas quando ?app=personal na URL.
   MVP: visualização de alunos vinculados, treinos prescritos, progresso agregado.
   ============================================================ */
(function attachPersonalScreen(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml } = Forja.utils;
  const UI = Forja.uiKit;

  // V1.1.1 P6 — KPIs reais (quando disponíveis no store local) com fallback mock
  function realKpis() {
    const state = Forja.store?.state || {};
    const me = state.users?.find((u) => u.email === state.currentUserEmail);
    // "Meus alunos": no modo local, não existe relação; consideramos qualquer outro usuário nesta instância.
    const all = state.users || [];
    const students = all.filter((u) => u.email !== me?.email && (u.role || "athlete") !== "personal");
    const sessions = state.sessions || [];
    const studentEmails = new Set(students.map((s) => s.email));
    const recentSessions = sessions.filter((s) => studentEmails.has(s.email));
    const weekStart = (() => {
      const d = new Date(); const off = (d.getDay() + 6) % 7;
      d.setHours(0,0,0,0); d.setDate(d.getDate() - off);
      return d.getTime();
    })();
    const sessionsThisWeek = recentSessions.filter((s) => new Date(s.finishedAt).getTime() >= weekStart).length;
    return {
      activeStudents: students.length,
      sessionsThisWeek,
      adherence: students.length ? Math.min(100, Math.round((sessionsThisWeek / Math.max(1, students.length * 3)) * 100)) : 0,
      hasReal: students.length > 0,
      me,
    };
  }

  function render() {
    const root = document.querySelector("#app");
    const k = realKpis();
    root.innerHTML = `
      <div class="personal-shell">
        <aside class="personal-sidebar">
          <div class="brand-mark mt-3">FORJA <span style="font-size:11px;color:var(--accent-2);font-family:var(--font-sans);letter-spacing:0.1em;margin-left:8px">PERSONAL</span></div>

          <nav class="stack-2 mt-7" style="gap:4px">
            <button class="btn ghost" data-pnav="dashboard" style="justify-content:flex-start">📊 Dashboard</button>
            <button class="btn ghost" data-pnav="students" style="justify-content:flex-start">👥 Alunos</button>
            <button class="btn ghost" data-pnav="plans" style="justify-content:flex-start">📋 Planos</button>
            <button class="btn ghost" data-pnav="library" style="justify-content:flex-start">💪 Exercícios</button>
            <button class="btn ghost" data-pnav="finance" style="justify-content:flex-start">💰 Financeiro</button>
            <button class="btn ghost" data-pnav="settings" style="justify-content:flex-start">⚙️ Conta</button>
          </nav>

          <div class="mt-auto" style="margin-top:auto;padding-top:var(--s-6)">
            <button class="btn ghost full" id="p-logout">Voltar ao app</button>
          </div>
        </aside>

        <main class="personal-content">
          <div class="row-between">
            <div>
              <p class="t-eyebrow">Painel do profissional</p>
              <h1 class="t-h1">Visão geral</h1>
              <p class="t-body t-muted">Acompanhe seus alunos, prescreva treinos e meça resultados.</p>
            </div>
            <button class="btn primary">+ Novo aluno</button>
          </div>

          <section class="grid grid-4 mt-5">
            ${k.hasReal
              ? `${UI.statCard({ label: "Alunos ativos", value: k.activeStudents })}
                 ${UI.statCard({ label: "Treinos esta semana", value: k.sessionsThisWeek })}
                 ${UI.statCard({ label: "Aderência média", value: k.adherence + "%" })}
                 ${UI.statCard({ label: "MRR (estimado)", value: "—", delta: "requer Stripe" })}`
              : `${UI.statCard({ label: "Alunos ativos", value: "12", delta: "+2 este mês (demo)", deltaDir: "up" })}
                 ${UI.statCard({ label: "Treinos esta semana", value: "47", delta: "+18% vs anterior (demo)", deltaDir: "up" })}
                 ${UI.statCard({ label: "Aderência média", value: "82%", delta: "+5pp (demo)" })}
                 ${UI.statCard({ label: "MRR", value: "R$ 3.840", delta: "+12% MoM (demo)", deltaDir: "up" })}`
            }
          </section>

          <section class="card mt-5">
            <div class="row-between">
              <div>
                <p class="t-eyebrow">Alunos</p>
                <h2 class="t-h2">Aderência da semana</h2>
              </div>
              <a class="t-small" style="color:var(--accent-2)">Ver todos</a>
            </div>
            <div class="stack-2 mt-4">
              ${mockStudentRow("Ana Paula", "Hipertrofia", 3, 3, 100)}
              ${mockStudentRow("Bruno Lima", "Força", 2, 4, 50)}
              ${mockStudentRow("Carla Souza", "Emagrecimento", 4, 4, 100)}
              ${mockStudentRow("Daniel Reis", "Hipertrofia", 1, 3, 33)}
              ${mockStudentRow("Eduarda M.", "Condicionamento", 3, 3, 100)}
            </div>
          </section>

          <section class="card mt-5">
            <p class="t-eyebrow">Em construção</p>
            <h2 class="t-h2">Próximos módulos</h2>
            <div class="grid grid-3 mt-4">
              <div class="card flat">
                <h3 class="t-h3">📋 Construtor de planos</h3>
                <p class="t-small t-muted mt-2">Crie planos personalizados com biblioteca completa e progressão automática.</p>
              </div>
              <div class="card flat">
                <h3 class="t-h3">💬 Mensagens</h3>
                <p class="t-small t-muted mt-2">Chat direto com aluno, notificações de PRs e lembretes.</p>
              </div>
              <div class="card flat">
                <h3 class="t-h3">📈 Relatórios</h3>
                <p class="t-small t-muted mt-2">PDF mensal de evolução para enviar ao aluno.</p>
              </div>
            </div>
          </section>

          <p class="t-small t-muted text-center mt-7" style="opacity:0.5">
            FORJA Personal · v0.1 — Painel web em desenvolvimento.
            <br>Acesso via <code>?app=personal</code>
          </p>
        </main>
      </div>
    `;

    document.querySelector("#p-logout")?.addEventListener("click", () => {
      const url = new URL(window.location.href);
      url.searchParams.delete("app");
      window.location.href = url.toString();
    });
  }

  function mockStudentRow(name, goal, done, target, pct) {
    return `
      <div class="card flat row" style="padding:var(--s-3);gap:var(--s-4)">
        <div style="width:40px;height:40px;border-radius:50%;background:var(--bg-3);display:grid;place-items:center;font-weight:700">${escapeHtml(name.split(" ").map(x=>x[0]).join("").slice(0,2))}</div>
        <div class="fill">
          <strong>${escapeHtml(name)}</strong>
          <p class="t-small t-muted">${escapeHtml(goal)} · ${done}/${target} treinos</p>
        </div>
        <div style="width:140px">
          ${UI.progressBar(pct, true)}
        </div>
        <span class="pill ${pct >= 80 ? "good" : pct >= 50 ? "warn" : "danger"}">${pct}%</span>
      </div>
    `;
  }

  Forja.personalPanel = { render };
})(window);
