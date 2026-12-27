const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const user = { id: "admin", email: "admin@example.test", role: "admin" };
const athlete = { id: "athlete", email: "athlete@example.test", tier: "free" };
const state = {
  adminTab: "overview",
  adminRemoteData: { users: [user, athlete], sessions: [], generatedAt: "2026-12-27T00:00:00Z" },
};
let openUsers;
let submitFilters;
const pageHandlers = {};
let refreshes = 0;
const context = {
  window: {
    ForjaConfig: { admins: ["admin@example.test"] },
    Forja: {
      runtimeMode: "supabase",
      utils: { escapeHtml: (value) => String(value) },
      store: { state },
      ui: { refreshCurrentRoute: () => { refreshes += 1; } },
    },
  },
  document: {
    querySelector(selector) {
      if (selector === "[data-admin-open-users]") {
        return { addEventListener: (event, handler) => { if (event === "click") openUsers = handler; } };
      }
      if (selector === "#ad-user-filters") {
        return { addEventListener: (event, handler) => { if (event === "submit") submitFilters = handler; } };
      }
      return null;
    },
    querySelectorAll(selector) {
      if (selector !== "[data-admin-user-page]") return [];
      return ["prev", "next"].map((direction) => ({
        dataset: { adminUserPage: direction },
        addEventListener: (event, handler) => { pageHandlers[direction] = handler; },
      }));
    },
  },
};
for (const file of ["src/ui/components/ui-kit.js", "src/ui/screens/admin.js"]) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context);
}

const screen = context.window.Forja.screens.admin;
assert.match(screen.view(user), /data-admin-open-users/);
screen.bind(user);
assert.equal(typeof openUsers, "function");
openUsers();
assert.equal(state.adminTab, "users");
assert.equal(refreshes, 1);
const usersView = screen.view(user);
assert.match(usersView, /athlete@example\.test/);
assert.match(usersView, /Conta protegida/);
assert.match(usersView, /data-admin-user-action="exemption"/);

state.adminRemoteData.users = Array.from({ length: 30 }, (_, index) => ({
  id: `u${index}`,
  email: `member${index}@example.test`,
  name: index === 29 ? "Pessoa Especial" : `Pessoa ${index}`,
  tier: index === 29 ? "premium" : "free",
  onboardingCompleted: index === 29,
}));
screen.bind(user);
assert.match(screen.view(user), /Página 1 de 2/);
assert.doesNotMatch(screen.view(user), /member29@example\.test/);
pageHandlers.next();
assert.match(screen.view(user), /Página 2 de 2/);
assert.match(screen.view(user), /member29@example\.test/);
const fields = { query: "ESPECIAL", plan: "paid", onboarding: "complete" };
submitFilters({
  preventDefault() {},
  currentTarget: { elements: { namedItem: (name) => ({ value: fields[name] }) } },
});
assert.match(screen.view(user), /Usuários \(1 de 30\)/);
assert.match(screen.view(user), /member29@example\.test/);
fields.onboarding = "incomplete";
submitFilters({
  preventDefault() {},
  currentTarget: { elements: { namedItem: (name) => ({ value: fields[name] }) } },
});
assert.match(screen.view(user), /Nenhum usuário encontrado/);

console.log("admin-dashboard: PASS");
