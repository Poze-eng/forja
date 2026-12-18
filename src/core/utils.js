(function attachUtils(global) {
  const Forja = global.Forja || (global.Forja = {});

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function id(prefix = "id") {
    if (global.crypto?.randomUUID) return global.crypto.randomUUID();
    return `${prefix}_${Date.now()}_${Math.random().toString(16).slice(2)}`;
  }

  function formatDate(value) {
    return new Date(value).toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function formatTime(seconds) {
    const safe = Math.max(0, Number(seconds || 0));
    const min = String(Math.floor(safe / 60)).padStart(2, "0");
    const sec = String(safe % 60).padStart(2, "0");
    return `${min}:${sec}`;
  }

  function downloadJson(filename, payload) {
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function toast(message, type = "success") {
    document.querySelector(".toast")?.remove();
    const el = document.createElement("div");
    el.className = `toast toast-${type}`;
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }

  // ============================================================
  // V1.2.1-beta.1 - Helpers aditivos (nao alteram comportamento existente).
  // ============================================================

  // Classe CSS por faixa de percentual (consistencia visual em toda app).
  // 0-29 -> vermelho, 30-74 -> laranja, 75-100 -> verde.
  // Spec V1.2.1-beta.1 secao "Consistencia".
  function pctClass(pct) {
    const n = Math.max(0, Math.min(100, Number(pct) || 0));
    if (n >= 75) return "is-green";
    if (n >= 30) return "is-amber";
    return "is-red";
  }

  // Cor literal hex (quando precisar de inline style - SVG, ring, etc.).
  function pctColor(pct) {
    const n = Math.max(0, Math.min(100, Number(pct) || 0));
    if (n >= 75) return "#22c55e";
    if (n >= 30) return "#f59e0b";
    return "#ef4444";
  }

  // Chave ISO da semana (segunda-feira) em formato YYYY-MM-DD.
  // Usada na nova regra SEMANAL de medidas corporais (Spec V1.2.1).
  function weekKey(date) {
    const d = date ? new Date(date) : new Date();
    const local = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const offset = (local.getDay() + 6) % 7; // seg = 0
    local.setDate(local.getDate() - offset);
    return local.toISOString().slice(0, 10);
  }

  Forja.utils = { escapeHtml, id, formatDate, formatTime, downloadJson, toast, pctClass, pctColor, weekKey };

  // ============================================================
  // V1.2.1-beta.1 - Stub seguro de Forja.ui (P0-1).
  // Carregado antes de render.js. Evita "Forja.ui.refreshCurrentRoute is not
  // a function" em janelas de timing/SW stale. render.js sobrescreve com as
  // funcoes reais quando carrega.
  // ============================================================
  if (!Forja.ui) {
    Forja.ui = {
      _stub: true,
      render() { /* no-op ate render.js sobrescrever */ },
      forceFullRender() { /* no-op ate render.js sobrescrever */ },
      refreshCurrentRoute() { /* no-op ate render.js sobrescrever */ },
    };
  }
})(window);
