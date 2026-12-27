const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function element() {
  return {
    handlers: {},
    addEventListener(event, callback) { this.handlers[event] = callback; },
  };
}

const edit = element();
const file = element();
const save = element();
const name = { value: "Novo nome" };
const preview = { classList: { add() {} }, innerHTML: "original" };
const controls = {
  "[data-edit-photo-input]": file,
  "[data-edit-save]": save,
  "[data-edit-name]": name,
  "[data-edit-photo-preview]": preview,
  "[data-edit-select-photo]": element(),
  "[data-edit-cancel]": element(),
  "[data-edit-preferences]": element(),
};
const root = {
  querySelector: (selector) => selector === "#s-edit-profile" ? edit : null,
  querySelectorAll: () => [],
};
const messages = [];
let reader;
const user = { id: "test", email: "test@example.test", name: "Original", photoUrl: null };
const context = {
  console: { error() {} },
  FileReader: class {
    readAsDataURL() { reader = this; }
  },
  Image: class {
    naturalWidth = 100;
    naturalHeight = 100;
    set src(value) { this.onload(); }
  },
  document: {
    createElement() {
      return { getContext: () => ({ drawImage() {} }), toDataURL: () => "data:image/jpeg;base64,photo" };
    },
  },
  window: {
    Forja: {
      utils: { escapeHtml: String, toast: (message) => messages.push(message) },
      uiKit: {},
      modal: { open: () => ({ root: { querySelector: (selector) => controls[selector] || null }, close() {} }) },
      repository: { saveUser: async () => { throw new Error("offline"); } },
    },
  },
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, "..", "src", "ui", "screens", "settings.js"), "utf8"), context);

async function run() {
  context.window.Forja.screens.settings.bind(user, root);
  edit.handlers.click();
  file.files = [{ type: "image/png", size: 10 }];
  const pending = file.handlers.change();
  assert.equal(save.disabled, true);

  file.files = [{ type: "text/plain", size: 10 }];
  await file.handlers.change();
  assert.equal(save.disabled, false, "invalid replacement must release the save button");
  reader.result = "data:image/png;base64,photo";
  reader.onload();
  await pending;
  assert.equal(preview.innerHTML, "original", "an older pending photo must not replace the invalid selection");

  file.files = [{ type: "image/png", size: 2 * 1024 * 1024 + 1 }];
  await file.handlers.change();
  assert.ok(messages.some((message) => message.includes("limite 2MB")));

  await save.handlers.click();
  assert.equal(user.name, "Original", "failed profile save must not mutate the current user");
  assert.equal(user.photoUrl, null);
  assert.equal(save.disabled, false);
  assert.ok(messages.includes("offline"));
  console.log("settings-profile: PASS");
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
