const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function button(value) {
  const classes = new Set();
  return {
    dataset: value ? { value } : {},
    disabled: false,
    textContent: "",
    classList: {
      add(name) { classes.add(name); },
      remove(name) { classes.delete(name); },
      toggle(name, selected) { selected ? classes.add(name) : classes.delete(name); },
    },
    setAttribute() {},
    addEventListener(type, handler) { this.handler = handler; },
    click() { return this.handler({ currentTarget: this }); },
  };
}

const messages = [];
let saveUser = async () => {};
const context = {
  window: {
    Forja: {
      utils: { escapeHtml: (value) => String(value), toast: (message) => messages.push(message) },
      repository: { saveUser: (...args) => saveUser(...args) },
    },
  },
};
const file = path.join(__dirname, "..", "src", "ui", "screens", "onboarding.js");
vm.runInNewContext(fs.readFileSync(file, "utf8"), context);
const onboarding = context.window.Forja.screens.onboarding;

function setup(user) {
  const name = { value: user.name || "" };
  const back = button();
  const next = button();
  const choices = ["Masculino", "Feminino", "Outro"].map(button);
  const group = {
    dataset: { field: "sex" },
    querySelectorAll: () => choices,
  };
  const root = {
    querySelector(selector) {
      return { "#onb-name": name, "#onb-back": back, "#onb-next": next }[selector] || null;
    },
    querySelectorAll(selector) {
      return selector === "[data-field]" ? [group] : [];
    },
  };
  onboarding.bind(user, root);
  return { name, back, next, choices };
}

(async () => {
  const user = { name: "", profile: {}, onboardingStep: 0, onboardingCompleted: false };
  const html = onboarding.view(user);
  assert.match(html, /placeholder="Digite seu nome aqui"/);
  assert.match(html, /Prefiro não informar/);

  const ui = setup(user);
  let saves = 0;
  saveUser = async () => { saves++; };
  await ui.next.click();
  assert.equal(saves, 0);
  ui.name.value = "   ";
  ui.choices[0].click();
  await ui.next.click();
  assert.equal(saves, 0);
  ui.name.value = "Ana";
  user.profile.sex = "";
  await ui.next.click();
  assert.equal(saves, 0);
  assert.equal(messages.at(-1), "Informe seu nome e selecione uma opção de sexo.");

  ui.choices[2].click();
  saveUser = async () => { throw new Error("Falha ao salvar"); };
  await ui.next.click();
  assert.equal(user.onboardingStep, 0);
  assert.equal(user.onboardingCompleted, false);
  assert.equal(ui.next.disabled, false);
  assert.equal(messages.at(-1), "Falha ao salvar");

  saveUser = async () => { saves++; };
  await ui.next.click();
  assert.equal(user.onboardingStep, 1);
  assert.equal(user.profile.sex, "Outro");
  assert.equal(saves, 1);

  console.log("onboarding: PASS");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
