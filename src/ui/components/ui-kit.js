/* ============================================================
   FORJA — UI Kit (componentes reutilizáveis em HTML strings)
   ============================================================ */
(function attachUIKit(global) {
  const Forja = global.Forja || (global.Forja = {});
  const { escapeHtml } = Forja.utils;

  function pill(text, variant = "") {
    return `<span class="pill ${variant}">${escapeHtml(text)}</span>`;
  }

  function statCard({ label, value, delta, deltaDir }) {
    const deltaHtml = delta
      ? `<div class="delta ${deltaDir || ""}">${escapeHtml(delta)}</div>`
      : "";
    return `
      <article class="stat-card">
        <div class="label">${escapeHtml(label)}</div>
        <div class="value">${escapeHtml(String(value))}</div>
        ${deltaHtml}
      </article>
    `;
  }

  function progressBar(pct, thin = false) {
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    return `<div class="progress ${thin ? "thin" : ""}"><div class="bar" style="width:${p}%"></div></div>`;
  }

  function ring({ pct, label, value, size = 120 }) {
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    return `
      <div class="ring" style="--size:${size}px;--pct:${p}">
        <div class="inner">
          <strong>${escapeHtml(String(value))}</strong>
          <span>${escapeHtml(label || "")}</span>
        </div>
      </div>
    `;
  }

  function emptyState({ icon = "📦", title, body, action }) {
    return `
      <div class="empty">
        <span class="icon">${icon}</span>
        <h3 class="t-h3">${escapeHtml(title || "")}</h3>
        <p class="t-body t-muted mt-2">${escapeHtml(body || "")}</p>
        ${action || ""}
      </div>
    `;
  }

  function notice(text, variant = "") {
    return `<div class="notice ${variant}">${escapeHtml(text)}</div>`;
  }

  function loaderPage(msg = "Preparando o ambiente...") {
    return `<div class="loader-page"><div class="loader-ring"></div><small>${escapeHtml(msg)}</small></div>`;
  }

  function barChart(items, { maxBars = 8 } = {}) {
    const trimmed = items.slice(-maxBars);
    const max = Math.max(1, ...trimmed.map((i) => i.value));
    return `
      <div class="bar-chart">
        ${trimmed
          .map((it) => {
            const h = Math.round((it.value / max) * 100);
            const muted = it.value === 0 ? "muted" : "";
            return `<div class="bar-col"><div class="bar ${muted}" style="height:${Math.max(4, h)}%" title="${escapeHtml(String(it.value))}"></div><span class="label">${escapeHtml(it.label)}</span></div>`;
          })
          .join("")}
      </div>
    `;
  }

  Forja.uiKit = { pill, statCard, progressBar, ring, emptyState, notice, loaderPage, barChart };
})(window);
