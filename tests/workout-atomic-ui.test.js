const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

class Storage {
  getItem(key) { return Object.hasOwn(this, key) ? this[key] : null; }
  setItem(key, value) { this[key] = String(value); }
  removeItem(key) { delete this[key]; }
}

const storage = new Storage();
const user = {
  id: "00000000-0000-0000-0000-000000000001",
  email: "workout@example.test",
  activePlan: { days: [{ name: "Treino A", exercises: [{ name: "Teste", logged: [{ reps: 10 }], sets: 1 }] }] },
};
const sessionId = "00000000-0000-0000-0000-000000000101";
const attempts = [];
let retries = 0;
const source = fs.readFileSync(path.join(__dirname, "..", "src", "ui", "screens", "workout.js"), "utf8");

function createApp(started) {
  const handlers = {};
  const state = {
    currentUserEmail: user.email,
    activeWorkoutStartedAt: started ? new Date().toISOString() : null,
    activeWorkoutPausedAt: null, activeWorkoutPausedMs: 0,
    selectedWorkoutDay: 0, sessions: [], route: "workout",
  };
  const buttons = {};
  for (const id of ["#wo-finish", "#wo-pause", "#wo-retry-finish"]) {
    buttons[id] = { disabled: false, addEventListener(event, callback) { handlers[id] = callback; } };
  }
  const page = { addEventListener() {}, setAttribute() {} };
  const context = {
    structuredClone, setInterval: () => 1, clearInterval() {},
    console: { error() {} },
    document: {
      querySelector(selector) {
        if (selector === ".page" || selector === ".page[data-workout-locked]") return page;
        return buttons[selector] || null;
      },
      querySelectorAll: () => [],
    },
    window: {
      localStorage: storage,
      ForjaConfig: { supabase: { atomicWorkoutCompletion: true } },
      addEventListener() {},
      Forja: {
        runtimeMode: "supabase",
        utils: { escapeHtml: String, toast() {}, formatTime: String, id: () => sessionId },
        uiKit: {},
        store: { state, set(values) { Object.assign(state, values); }, subscribe() {} },
        ui: { refreshCurrentRoute() {} },
        router: { go() {} },
        workoutEngine: { calculateSession: () => ({ sets: [{ exercise: "Teste", reps: 10 }], totalVolume: 0, xp: 100 }) },
        gamification: { evaluateBadges: () => ({ unlocked: [], streak: 1 }) },
        repository: {
          async completeWorkoutAtomic(pending) {
            attempts.push(JSON.parse(JSON.stringify(pending)));
            if (retries++ === 0) throw new Error("Conexão interrompida após envio");
          },
        },
      },
    },
  };
  vm.runInNewContext(source, context);
  return { screen: context.window.Forja.screens.workout, handlers, state, buttons };
}

async function run() {
  const first = createApp(true);
  first.screen.bind(user);
  await first.handlers["#wo-finish"]();
  const key = Object.keys(storage)[0];
  assert.ok(key.includes(sessionId), "uncertain completion must remain available for retry");
  assert.equal(user.activePlan.days[0].exercises[0].logged.length, 1, "failed request must not mutate the plan");
  assert.match(first.screen.view(user), /Finalização pendente/);

  const afterReload = createApp(false);
  assert.match(afterReload.screen.view(user), /Confirmar treino/);
  afterReload.screen.bind(user);
  await afterReload.handlers["#wo-retry-finish"]({ currentTarget: afterReload.buttons["#wo-retry-finish"] });
  assert.equal(storage.getItem(key), null);
  assert.equal(attempts.length, 2);
  assert.deepEqual(attempts[1], attempts[0], "retry after reload must use the same request and session ID");

  storage.setItem(key, "not-json");
  assert.match(afterReload.screen.view(user), /Não foi possível ler a finalização pendente/);
  storage.removeItem(key);
  const unavailableStorage = createApp(true);
  unavailableStorage.screen.bind(user);
  storage.setItem = () => { throw new Error("storage indisponível"); };
  await unavailableStorage.handlers["#wo-finish"]();
  assert.equal(attempts.length, 2, "without durable pending storage no request may be sent");
  delete storage.setItem;
  const invalidSession = JSON.parse(JSON.stringify(attempts[0]));
  invalidSession.summary.sets = null;
  storage.setItem(key, JSON.stringify(invalidSession));
  assert.match(afterReload.screen.view(user), /Não foi possível ler a finalização pendente/);
  storage.removeItem(key);
  console.log("workout-atomic-ui: PASS");
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
