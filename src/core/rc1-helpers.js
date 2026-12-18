/* ============================================================
   FORJA v1.2.2-RC1 — Helpers ADITIVOS (RC1)
   Carregado entre utils.js e os domain engines.
   Regra: NAO altera nada existente. SO acrescenta:
     - Forja.utils.pctBand(pct)        -> classe CSS de 5 faixas
     - Forja.utils.pctGradientColor    -> hex interpolado (red->green)
     - Forja.utils.weekKey ja existe, mantido.
     - Forja.modal.open(...)           -> modal generico v2
   ============================================================ */
(function attachRc1Helpers(global) {
  const Forja = global.Forja || (global.Forja = {});
  const utils = Forja.utils || (Forja.utils = {});

  // 5 faixas: 0-19 vermelho, 20-44 vermelho-laranja, 45-64 laranja,
  // 65-89 amarelo-esverdeado, 90-100 verde.
  // Preserva a antiga pctClass (3 faixas) intacta.
  if (typeof utils.pctBand !== "function") {
    utils.pctBand = function pctBand(pct) {
      const n = Math.max(0, Math.min(100, Number(pct) || 0));
      if (n >= 90) return "is-green";
      if (n >= 65) return "is-amber-green";
      if (n >= 45) return "is-amber";
      if (n >= 20) return "is-red-orange";
      return "is-red";
    };
  }

  // Interpolacao linear simples vermelho -> laranja -> verde.
  if (typeof utils.pctGradientColor !== "function") {
    utils.pctGradientColor = function pctGradientColor(pct) {
      const n = Math.max(0, Math.min(100, Number(pct) || 0));
      // Stops: 0=#ef4444, 25=#f56527, 50=#f59e0b, 75=#a3c438, 100=#22c55e
      const stops = [
        { p: 0,   c: [239, 68, 68] },
        { p: 25,  c: [245, 101, 39] },
        { p: 50,  c: [245, 158, 11] },
        { p: 75,  c: [163, 196, 56] },
        { p: 100, c: [34, 197, 94] },
      ];
      for (let i = 0; i < stops.length - 1; i += 1) {
        const a = stops[i], b = stops[i + 1];
        if (n >= a.p && n <= b.p) {
          const t = (n - a.p) / (b.p - a.p);
          const r = Math.round(a.c[0] + (b.c[0] - a.c[0]) * t);
          const g = Math.round(a.c[1] + (b.c[1] - a.c[1]) * t);
          const bl = Math.round(a.c[2] + (b.c[2] - a.c[2]) * t);
          return `rgb(${r},${g},${bl})`;
        }
      }
      return "#22c55e";
    };
  }

  // ---------- Modal generico v2 ----------
  // Uso: Forja.modal.open({ title, html, onClose })
  // Retorna funcao close().
  const modalApi = {
    open(opts = {}) {
      const escapeHtml = utils.escapeHtml || ((s) => String(s ?? ""));
      const { title = "", html = "", onClose, footer = "", maxWidth = 560 } = opts;
      document.querySelector(".forja-modal-v2.open")?.remove();
      const el = document.createElement("div");
      el.className = "forja-modal-v2";
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-modal", "true");
      el.innerHTML = `
        <div class="forja-modal-backdrop" data-close></div>
        <div class="forja-modal-card" style="max-width:${Number(maxWidth) || 560}px">
          <button class="modal-close" data-close aria-label="Fechar">✕</button>
          ${title ? `<h2 class="t-h2" style="margin:0 0 10px;padding-right:32px">${escapeHtml(title)}</h2>` : ""}
          <div class="modal-body">${html || ""}</div>
          ${footer ? `<div class="modal-footer mt-3">${footer}</div>` : ""}
        </div>
      `;
      document.body.appendChild(el);
      requestAnimationFrame(() => el.classList.add("open"));
      let closed = false;
      const close = () => {
        if (closed) return;
        closed = true;
        document.removeEventListener("keydown", onKey);
        el.classList.remove("open");
        setTimeout(() => {
          el.remove();
          try { onClose && onClose(); } catch (_) {}
        }, 200);
      };
      el.querySelectorAll("[data-close]").forEach((c) =>
        c.addEventListener("click", close)
      );
      // ESC para fechar
      const onKey = (ev) => { if (ev.key === "Escape") close(); };
      document.addEventListener("keydown", onKey);
      return { close, root: el };
    }
  };
  if (!Forja.modal) Forja.modal = modalApi;
})(window);
