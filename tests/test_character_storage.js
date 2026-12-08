"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

function browser(storage = new Map(), failWrites = false, events = [{type: "finished"}], search = "") {
  const elements = new Map();
  const requests = [];
  const sandbox = {
    document: {
      getElementById(id) {
        if (!elements.has(id)) {
          elements.set(id, {
            hidden: false, value: "", textContent: "", style: {}, handlers: {},
            addEventListener(type, handler) { this.handlers[type] = handler; },
            focus() {
              sandbox.document.activeElement = this;
              if (this.handlers.focus) this.handlers.focus();
            },
            blur() {
              if (sandbox.document.activeElement === this) sandbox.document.activeElement = null;
              if (this.handlers.blur) this.handlers.blur();
            },
            setAttribute(name, value) { this[name] = value; },
            scrollIntoView(options) { sandbox.scrolled = {id, ...options}; },
            append() {}
          });
        }
        return elements.get(id);
      },
      createTextNode(text) { return text; },
      querySelector: () => null
    },
    localStorage: {
      getItem(key) { return storage.has(key) ? storage.get(key) : null; },
      setItem(key, value) {
        if (failWrites) throw new Error("storage unavailable");
        storage.set(key, value);
      }
    },
    fetch: async (url, options) => {
      requests.push({url, options});
      return {
        ok: true,
        json: async () => url === "/api/events" ? {events} : {}
      };
    },
    window: {location: {search}, matchMedia: () => ({matches: Boolean(sandbox.touch)})},
    arcade: {reset() {}, close() {}, open() { sandbox.arcadeOpened = true; }},
    setTimeout,
    URLSearchParams,
    confirm: () => true
  };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "../web/app.js"), "utf8"), sandbox);
  return {sandbox, elements, requests, storage};
}

test("character saves are isolated and survive a page reload", async () => {
  const computer = browser();
  const phone = browser();
  vm.runInContext('saveCharacter({Name: "Alice", Age: "25", Colony: "America", Job: "Pilot"})', computer.sandbox);
  vm.runInContext('saveCharacter({Name: "Bob", Age: "30", Colony: "China"})', phone.sandbox);
  const reloaded = browser(computer.storage);
  vm.runInContext('saveCharacter({Person: "Friend"})', reloaded.sandbox);
  await reloaded.elements.get("start").handlers.click();
  await phone.elements.get("start").handlers.click();
  assert.deepEqual(JSON.parse(reloaded.requests[0].options.body).character, {
    Name: "Alice", Age: "25", Colony: "America", Job: "Pilot", Person: "Friend"
  });
  assert.deepEqual(JSON.parse(phone.requests[0].options.body).character, {
    Name: "Bob", Age: "30", Colony: "China"
  });
});

test("storage failures are reported without replacing existing data", () => {
  const storage = new Map([["extinction.character", '{"Name":"Alice"}']]);
  const tab = browser(storage, true);
  vm.runInContext('saveCharacter({Name: "Bob"})', tab.sandbox);
  assert.equal(storage.get("extinction.character"), '{"Name":"Alice"}');
  assert.match(tab.elements.get("error").textContent, /Could not save your character/);
  assert.equal(tab.elements.get("error").hidden, false);
});

test("game character updates are saved to the browser", async () => {
  const tab = browser(new Map(), false, [
    {type: "character_update", changes: {Name: "Alice", Age: "25", Colony: "America"}},
    {type: "character_update", changes: {Job: "Pilot"}},
    {type: "finished"}
  ]);
  await tab.elements.get("start").handlers.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(JSON.parse(tab.storage.get("extinction.character")), {
    Name: "Alice", Age: "25", Colony: "America", Job: "Pilot"
  });
});

test("chapter 8 unlock survives reload and stays separate between browsers", async () => {
  const computer = browser(new Map(), false, [
    {type: "chapter8_unlocked"},
    {type: "finished"}
  ]);
  const phone = browser();
  await computer.elements.get("start").handlers.click();
  await new Promise(resolve => setImmediate(resolve));
  const reloaded = browser(computer.storage);
  await reloaded.elements.get("start").handlers.click();
  await phone.elements.get("start").handlers.click();
  assert.equal(JSON.parse(reloaded.requests[0].options.body).chapter8Unlocked, true);
  assert.equal(JSON.parse(phone.requests[0].options.body).chapter8Unlocked, false);
});

test("chapter unlock storage failure is reported", async () => {
  const tab = browser(new Map(), true, [
    {type: "chapter8_unlocked"},
    {type: "finished"}
  ]);
  await tab.elements.get("start").handlers.click();
  await new Promise(resolve => setImmediate(resolve));
  assert.match(tab.elements.get("error").textContent, /Could not save.*Chapter 8/i);
});

test("story input keeps focus while waiting and prevents duplicate answers", async () => {
  const tab = browser(new Map(), false, [{type: "input", prompt: "Choose:"}]);
  await tab.elements.get("start").handlers.click();
  await new Promise(resolve => setImmediate(resolve));
  vm.runInContext("running = false", tab.sandbox);

  const answer = tab.elements.get("answer");
  const form = tab.elements.get("input-form");
  const submit = tab.elements.get("submit-answer");
  assert.equal(tab.sandbox.document.activeElement, answer);
  answer.value = "1";
  let resolveInput;
  tab.sandbox.fetch = () => new Promise(resolve => { resolveInput = resolve; });
  const pending = form.handlers.submit({preventDefault() {}});
  assert.equal(form.hidden, false);
  assert.equal(tab.sandbox.document.activeElement, answer);
  assert.equal(submit.disabled, true);
  await form.handlers.submit({preventDefault() {}});
  resolveInput({ok: true, json: async () => ({})});
  await pending;
  assert.equal(answer.value, "");
  assert.equal(submit.disabled, true);
});

test("dismissed keyboard stays dismissed until the answer is focused again", async () => {
  const tab = browser(new Map(), false, [{type: "input", prompt: "Choose:"}]);
  await tab.elements.get("start").handlers.click();
  await new Promise(resolve => setImmediate(resolve));
  vm.runInContext("running = false", tab.sandbox);
  const answer = tab.elements.get("answer");
  const toggle = tab.elements.get("hide-keyboard");
  toggle.handlers.click();
  assert.equal(tab.sandbox.document.activeElement, null);
  assert.equal(toggle.textContent, "⌃");
  assert.deepEqual(tab.sandbox.scrolled, {id: "input-form", block: "end", behavior: "smooth"});

  vm.runInContext("running = true; poll(generation)", tab.sandbox);
  await new Promise(resolve => setImmediate(resolve));
  vm.runInContext("running = false", tab.sandbox);
  assert.equal(tab.sandbox.document.activeElement, null);
  toggle.handlers.click();
  assert.equal(tab.sandbox.document.activeElement, answer);
  assert.equal(toggle.textContent, "⌄");
  vm.runInContext("running = true; poll(generation)", tab.sandbox);
  await new Promise(resolve => setImmediate(resolve));
  vm.runInContext("running = false", tab.sandbox);
  assert.equal(tab.sandbox.document.activeElement, answer);
});

test("a failed answer can be retried without losing focus or text", async () => {
  const tab = browser(new Map(), false, [{type: "input", prompt: "Choose:"}]);
  await tab.elements.get("start").handlers.click();
  await new Promise(resolve => setImmediate(resolve));
  vm.runInContext("running = false", tab.sandbox);
  const answer = tab.elements.get("answer");
  answer.value = "2";
  tab.sandbox.fetch = async () => { throw new Error("Connection failed"); };
  await tab.elements.get("input-form").handlers.submit({preventDefault() {}});
  assert.equal(answer.value, "2");
  assert.equal(tab.sandbox.document.activeElement, answer);
  assert.equal(tab.elements.get("submit-answer").disabled, false);
  assert.match(tab.elements.get("error").textContent, /Connection failed/);
});

test("?chapter8 opens the arcade directly and returns to the welcome screen", async () => {
  const tab = browser(new Map(), false, [], "?chapter8");
  assert.equal(tab.sandbox.arcadeOpened, true);
  assert.equal(tab.elements.get("welcome").hidden, true);
  assert.equal(tab.elements.get("arcade").hidden, false);
  await tab.elements.get("arcade-finish").handlers.click();
  assert.equal(tab.elements.get("welcome").hidden, false);
  assert.equal(tab.elements.get("arcade").hidden, true);
  assert.equal(tab.requests.length, 0);
});

test("?chapter=game opens the arcade directly", () => {
  const tab = browser(new Map(), false, [], "?chapter=game");
  assert.equal(tab.sandbox.arcadeOpened, true);
  assert.equal(tab.requests.length, 0);
});

test("?chapter=4 starts the game at that chapter without the welcome click", async () => {
  const tab = browser(new Map(), false, [], "?chapter=4");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(JSON.parse(tab.requests[0].options.body).chapter, "4");
  assert.equal(tab.elements.get("welcome").hidden, true);
  assert.equal(tab.elements.get("story").hidden, false);
  vm.runInContext("running = false", tab.sandbox);
});

test("the prompt is the last line of the story text and is not repeated", async () => {
  const tab = browser(new Map(), false, [{type: "input", prompt: "\nPress Enter to continue..."}]);
  const appended = [];
  tab.sandbox.document.getElementById("output").append = node => appended.push(node);
  await tab.elements.get("start").handlers.click();
  await new Promise(resolve => setImmediate(resolve));
  vm.runInContext("running = false", tab.sandbox);
  assert.deepEqual(appended, ["\nPress Enter to continue..."]);
  await tab.elements.get("input-form").handlers.submit({preventDefault() {}});
  assert.deepEqual(appended, ["\nPress Enter to continue...", "\n"]);
});
