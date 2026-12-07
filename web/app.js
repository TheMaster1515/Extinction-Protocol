"use strict";

const $ = id => document.getElementById(id);
const characterKey = "extinction.character";
const chapter8Key = "extinction.chapter8Unlocked";
let running = false;
let generation = 0;
let submitting = false;
let inputReady = false;
let keyboardDismissed = false;
let standaloneArcade = false;
let newTextStart = null;
let lastAppend = 0;
let promptInOutput = false;

async function request(path, data) {
  const options = data === undefined ? {} : {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify(data)
  };
  const response = await fetch(path, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Request failed.");
  return result;
}

function showError(message) {
  $("error").textContent = message;
  $("error").hidden = false;
}

function loadCharacter() {
  const saved = localStorage.getItem(characterKey);
  if (saved === null) return {};
  const character = JSON.parse(saved);
  if (!character || typeof character !== "object" || Array.isArray(character)) {
    throw new Error("The character saved in this browser is invalid.");
  }
  return character;
}

function saveCharacter(changes) {
  try {
    const character = {...loadCharacter(), ...changes};
    localStorage.setItem(characterKey, JSON.stringify(character));
  } catch (error) {
    showError("Could not save your character in this browser. Check your browser's storage settings.");
  }
}

function loadChapter8Unlock() {
  const saved = localStorage.getItem(chapter8Key);
  if (saved === null) return false;
  if (saved === "true") return true;
  throw new Error("The Chapter 8 unlock saved in this browser is invalid.");
}

function saveChapter8Unlock() {
  try {
    localStorage.setItem(chapter8Key, "true");
  } catch (error) {
    showError("Could not save your Chapter 8 unlock in this browser. Check your browser's storage settings.");
  }
}

function textTop(output, node, offset) {
  if (!document.createRange) return output.scrollHeight;
  const range = document.createRange();
  range.setStart(node, offset);
  range.setEnd(node, offset + 1);
  return range.getBoundingClientRect().top - output.getBoundingClientRect().top + output.scrollTop;
}

function isTouch() {
  return window.matchMedia("(pointer: coarse)").matches;
}

function append(text) {
  const output = $("output");
  const touch = isTouch();
  const now = Date.now();
  if (now - lastAppend > 500) newTextStart = null;
  lastAppend = now;
  const node = document.createTextNode(text);
  output.append(node);
  // On phones, new text is read from its first visible line instead of its last.
  if (touch && newTextStart === null && /\S/.test(text)) {
    newTextStart = textTop(output, node, text.search(/\S/));
  }
  if (output.textContent.length > 200000) {
    output.textContent = output.textContent.slice(-150000);
    newTextStart = null;
  }
  output.scrollTop = touch && newTextStart !== null ? newTextStart : output.scrollHeight;
}

async function poll(current) {
  while (running && current === generation) {
    try {
      const {events} = await request("/api/events");
      if (current !== generation) return;
      for (const event of events) {
        if (event.type === "output") append(event.text);
        else if (event.type === "character_update") saveCharacter(event.changes);
        else if (event.type === "chapter8_unlocked") saveChapter8Unlock();
        else if (event.type === "input") {
          $("prompt").textContent = event.prompt || "Enter your response, or press Enter to continue";
          $("input-form").hidden = false;
          $("status").hidden = true;
          // The prompt is also the last line of the story text.
          promptInOutput = Boolean(event.prompt);
          if (promptInOutput) append(event.prompt);
          inputReady = true;
          $("submit-answer").disabled = submitting;
          if (!keyboardDismissed) $("answer").focus();
        } else if (event.type === "image") {
          $("story").style.backgroundImage = `url(${JSON.stringify("/" + event.path)})`;
        } else if (event.type === "arcade") {
          $("story").hidden = true;
          $("arcade").hidden = false;
          arcade.open();
        } else if (event.type === "error") showError(event.message);
        else if (event.type === "finished") {
          running = false;
          inputReady = false;
          $("input-form").hidden = true;
          $("status").hidden = false;
          $("status").textContent = "Game ended. Start over to play again.";
        }
      }
    } catch (error) {
      if (current === generation) {
        running = false;
        showError(error.message);
      }
      return;
    }
    await new Promise(resolve => setTimeout(resolve, 300));
  }
}

async function send(value) {
  if (submitting) return false;
  submitting = true;
  try {
    await request("/api/input", {value});
    return true;
  } catch (error) {
    showError(error.message);
    return false;
  } finally {
    submitting = false;
  }
}

$("start").addEventListener("click", async () => {
  $("start").disabled = true;
  $("error").hidden = true;
  try {
    await request("/api/start", {character: loadCharacter(), chapter8Unlocked: loadChapter8Unlock()});
    arcade.reset();
    running = true;
    generation++;
    $("welcome").hidden = true;
    $("story").hidden = false;
    $("restart").hidden = false;
    $("status").hidden = false;
    $("status").textContent = "Starting game…";
    poll(generation);
  } catch (error) {
    showError(error.message);
  } finally {
    $("start").disabled = false;
  }
});

$("restart").addEventListener("click", async () => {
  if (!confirm("Are you sure you would like to start over?")) return;
  $("restart").disabled = true;
  try {
    await request("/api/stop", {});
  } catch (error) {
    if (!error.message.includes("expired")) {
      showError(error.message);
      $("restart").disabled = false;
      return;
    }
  }
  running = false;
  generation++;
  arcade.close();
  $("output").textContent = "";
  newTextStart = null;
  $("answer").value = "";
  inputReady = false;
  keyboardDismissed = false;
  $("input-form").hidden = true;
  $("story").hidden = true;
  $("arcade").hidden = true;
  $("restart").hidden = true;
  $("restart").disabled = false;
  $("error").hidden = true;
  $("welcome").hidden = false;
});

function fitToKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  const root = document.documentElement.style;
  root.setProperty("--vv-height", viewport.height + "px");
  root.setProperty("--vv-top", viewport.offsetTop + "px");
}

function setTyping(typing) {
  if (!window.matchMedia("(pointer: coarse)").matches) return;
  document.documentElement.classList.toggle("typing", typing);
  if (typing) fitToKeyboard();
}

if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", fitToKeyboard);
  window.visualViewport.addEventListener("scroll", fitToKeyboard);
}

function updateKeyboardButton() {
  const open = document.activeElement === $("answer");
  $("hide-keyboard").textContent = open ? "⌄" : "⌃";
  $("hide-keyboard").setAttribute("aria-label", open ? "Hide keyboard" : "Show keyboard");
  $("hide-keyboard").title = open ? "Hide keyboard" : "Show keyboard";
}

$("answer").addEventListener("focus", () => {
  keyboardDismissed = false;
  updateKeyboardButton();
  setTyping(true);
});
$("answer").addEventListener("blur", () => {
  updateKeyboardButton();
  setTyping(false);
});
$("hide-keyboard").addEventListener("pointerdown", event => event.preventDefault());
$("hide-keyboard").addEventListener("click", () => {
  if (document.activeElement === $("answer")) {
    keyboardDismissed = true;
    $("answer").blur();
    $("input-form").scrollIntoView({block: "end", behavior: "smooth"});
  } else {
    $("answer").focus();
  }
  updateKeyboardButton();
});
$("submit-answer").addEventListener("pointerdown", event => {
  if (document.activeElement === $("answer")) event.preventDefault();
});

$("input-form").addEventListener("submit", async event => {
  event.preventDefault();
  if (!inputReady || submitting) return;
  const value = $("answer").value;
  const prompt = $("prompt").textContent;
  inputReady = false;
  $("submit-answer").disabled = true;
  $("status").hidden = false;
  $("status").textContent = "Continuing…";
  if (await send(value)) {
    const showPrompt = !promptInOutput && prompt !== "Enter your response, or press Enter to continue";
    promptInOutput = false;
    append((showPrompt ? prompt : "") + value + "\n");
    newTextStart = null;
    if ($("answer").value === value) $("answer").value = "";
  } else {
    inputReady = true;
    $("status").hidden = true;
  }
  $("submit-answer").disabled = !inputReady;
});

$("arcade-finish").addEventListener("click", async () => {
  if (standaloneArcade) {
    standaloneArcade = false;
    arcade.close();
    $("arcade").hidden = true;
    $("welcome").hidden = false;
    return;
  }
  $("arcade-finish").disabled = true;
  $("arcade").hidden = true;
  $("story").hidden = false;
  $("status").hidden = false;
  $("status").textContent = "Continuing…";
  if (await send("")) {
    arcade.close();
  } else {
    $("arcade").hidden = false;
    $("story").hidden = true;
  }
  $("arcade-finish").disabled = false;
});

if (new URLSearchParams(window.location.search).has("chapter8")) {
  standaloneArcade = true;
  $("welcome").hidden = true;
  $("arcade").hidden = false;
  arcade.open();
}
