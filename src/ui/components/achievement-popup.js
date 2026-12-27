/* ============================================================
   FORJA v1.2.1-beta.1 - Popup de conquista desbloqueada.
   Aditivo. Nao altera gamification.js (regras intocadas).
   Uso: Forja.achievementPopup.celebrate(badge) ou .celebrateMany(badges).
   ============================================================ */
(function attachAchievementPopup(global) {
  const Forja = global.Forja || (global.Forja = {});
  const escapeHtml = Forja.utils?.escapeHtml || ((s) => String(s ?? ""));

  // Fila simples: se varias conquistas desbloqueiam em sequencia,
  // mostramos uma de cada vez sem sobrepor.
  const queue = [];
  let showing = false;

  function notify(badge) {
    if (!badge.code) return;
    const user = Forja.store?.currentUser?.();
    Forja.notifications?.add?.(user, {
      id: `achievement:${badge.code}`,
      title: "Nova conquista desbloqueada",
      body: badge.title || "Você desbloqueou uma conquista.",
      createdAt: new Date().toISOString(),
      achievementCode: badge.code,
    });
  }

  function celebrate(badge, opts = {}) {
    if (!badge) return;
    notify(badge);
    queue.push({ badge, opts });
    if (!showing) showNext();
  }

  function celebrateMany(badges, opts = {}) {
    const newlyUnlocked = (badges || []).filter(Boolean);
    if (newlyUnlocked.length === 0) return;
    if (newlyUnlocked.length === 1) {
      celebrate(newlyUnlocked[0], opts);
      return;
    }
    newlyUnlocked.forEach(notify);
    const names = newlyUnlocked.slice(0, 2).map((badge) => badge.title || "Nova conquista");
    const more = newlyUnlocked.length - names.length;
    queue.push({
      badge: {
        ...newlyUnlocked[0],
        title: `${newlyUnlocked.length} conquistas desbloqueadas`,
        desc: `${names.join(" · ")}${more ? ` e mais ${more}` : ""}`,
      },
      opts,
    });
    if (!showing) showNext();
  }

  function showNext() {
    const item = queue.shift();
    if (!item) { showing = false; return; }
    showing = true;
    const { badge, opts } = item;

    // Remove qualquer popup anterior
    document.querySelector(".achv-popup")?.remove();

    const xp = Number(opts.xp || badge.xp || 0);
    const el = document.createElement("div");
    el.className = "achv-popup";
    el.setAttribute("role", "alert");
    el.setAttribute("aria-live", "polite");
    // V1.2.2-RC1: dois botoes — [Fechar] [Ver Galeria].
    el.innerHTML = `
      <div class="achv-popup-card">
        <div class="achv-popup-glow" aria-hidden="true"></div>
        <div class="achv-popup-icon">${badge.icon || "🏆"}</div>
        <p class="achv-popup-eyebrow">Conquista desbloqueada</p>
        <h3 class="achv-popup-title">${escapeHtml(badge.title || "Nova conquista")}</h3>
        <p class="achv-popup-desc">${escapeHtml(badge.desc || "")}</p>
        ${xp > 0 ? `<p class="achv-popup-xp">+${xp} XP</p>` : ""}
        <div class="achv-popup-actions">
          <button class="btn ghost compact achv-popup-close" type="button">Fechar</button>
          <button class="btn primary compact achv-popup-gallery" type="button">Ver Galeria</button>
        </div>
      </div>
      <div class="achv-popup-backdrop" aria-hidden="true"></div>
    `;
    document.body.appendChild(el);
    // Force reflow para ativar transicao
    requestAnimationFrame(() => el.classList.add("open"));

    const close = () => {
      el.classList.remove("open");
      setTimeout(() => {
        el.remove();
        showNext();
      }, 240);
    };
    el.querySelector(".achv-popup-close")?.addEventListener("click", close);
    el.querySelector(".achv-popup-backdrop")?.addEventListener("click", close);
    el.querySelector(".achv-popup-gallery")?.addEventListener("click", () => {
      // V1.2.2-RC1: abre a galeria existente (sem nova pagina).
      try {
        const user = Forja.store?.currentUser?.() || null;
        if (user && Forja.achievementGallery?.open) {
          // Fecha popup primeiro para evitar empilhar dois modais.
          el.classList.remove("open");
          setTimeout(() => {
            el.remove();
            Forja.achievementGallery.open(user);
            showNext();
          }, 200);
          return;
        }
      } catch (_) {}
      // Fallback: vai para Conta (onde fica o botao da galeria).
      try { Forja.router?.go?.("settings"); } catch (_) {}
      close();
    });

    // V1.2.2-RC1: auto-close mais longo (10s) para dar tempo de ler/decidir.
    setTimeout(() => { if (document.body.contains(el)) close(); }, 10000);
  }

  Forja.achievementPopup = { celebrate, celebrateMany };
})(window);
