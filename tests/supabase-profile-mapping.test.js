const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const userId = "00000000-0000-4000-8000-000000000001";
const email = "qa-onboarding@forja.invalid";
const profileRow = {
  id: userId,
  email,
  full_name: "QA Onboarding",
  tier: "free",
  onboarding_completed: false,
  onboarding_step: 2,
  experience_time: "1 a 3 anos",
  days_per_week: 4,
  session_mins: 45,
  preferred_time: "Noite",
  equipment: "academia completa",
  injuries: "joelho sensível",
  limitations: "sem impacto",
  sports: ["Musculação", "Corrida"],
  preferences: "Treinos curtos",
};
let updatedProfile = null;
const state = { users: [], sessions: [], feedback: [] };

const session = { user: { id: userId, email } };
const client = {
  auth: {
    onAuthStateChange() {},
    async getSession() {
      return { data: { session }, error: null };
    },
  },
  from(table) {
    const query = {
      select() { return this; },
      eq() { return this; },
      order() { return this; },
      async limit() { return { data: [], error: null }; },
      async maybeSingle() { return { data: table === "profiles" ? { ...profileRow } : null, error: null }; },
      insert(row) {
        updatedProfile = row;
        return { select: () => ({ single: async () => ({ data: row, error: null }) }) };
      },
      update(row) {
        updatedProfile = row;
        return { eq: async () => ({ error: null }) };
      },
    };
    return query;
  },
  channel() {
    const channel = { on() { return channel; }, subscribe() { return channel; } };
    return channel;
  },
  removeChannel() {},
  async rpc() {
    return { data: { tier: "free" }, error: null };
  },
};

const context = {
  window: {
    location: { search: "", hash: "", pathname: "/" },
    history: { replaceState() {} },
    ForjaConfig: { supabase: { url: "https://example.supabase.co", anonKey: "public-test-key" } },
    supabase: { createClient: () => client },
    Forja: {
      store: {
        state,
        set(value) { Object.assign(state, value); },
        patch(update) { update(state); },
        subscribe() {},
      },
      analytics: { identify() {} },
    },
  },
  URLSearchParams,
  Date,
  console,
  fetch: async () => { throw new Error("Network must not be used by this test"); },
};

const repositoryPath = path.join(__dirname, "..", "src", "data", "supabase-repository.js");
vm.runInNewContext(fs.readFileSync(repositoryPath, "utf8"), context);

(async () => {
  const repository = context.window.Forja.supabaseRepository;
  await repository.boot(context.window.Forja.store);
  const loaded = state.users[0].profile;
  assert.equal(loaded.sessionMins, 45);
  assert.equal(loaded.preferredTime, "Noite");
  assert.equal(loaded.experienceTime, "1 a 3 anos");
  assert.deepEqual(Array.from(loaded.sports), ["Musculação", "Corrida"]);
  assert.equal(loaded.preferences, "Treinos curtos");
  assert.equal(loaded.limitations, "sem impacto");

  const user = state.users[0];
  Object.assign(user.profile, {
    sessionMins: 90,
    preferredTime: "Manhã",
    experienceTime: "3 a 5 anos",
    sports: ["Natação"],
    preferences: "Sem circuito",
    limitations: "sem saltos",
  });
  await repository.saveUser(user);
  assert.equal(updatedProfile.session_mins, 90);
  assert.equal(updatedProfile.preferred_time, "Manhã");
  assert.equal(updatedProfile.experience_time, "3 a 5 anos");
  assert.deepEqual(Array.from(updatedProfile.sports), ["Natação"]);
  assert.equal(updatedProfile.preferences, "Sem circuito");
  assert.equal(updatedProfile.limitations, "sem saltos");

  profileRow.full_name = email.split("@")[0];
  profileRow.onboarding_step = 0;
  profileRow.sex = null;
  await repository.boot(context.window.Forja.store);
  assert.equal(state.users[0].name, "");
  profileRow.full_name = "Nome escolhido";
  await repository.boot(context.window.Forja.store);
  assert.equal(state.users[0].name, "Nome escolhido");

  console.log("supabase-profile-mapping: PASS");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});