const titleEl = document.querySelector("#title");
const sceneEl = document.querySelector("#scene");
const speakerCard = document.querySelector("#speaker-card");
const portraitEl = document.querySelector("#portrait");
const speakerNameEl = document.querySelector("#speaker-name");
const linesEl = document.querySelector("#lines");
const choicesEl = document.querySelector("#choices");
const endingEl = document.querySelector("#ending");
const outcomeEl = document.querySelector("#outcome");
const endingTextEl = document.querySelector("#ending-text");
const stateEl = document.querySelector("#state");
const errorEl = document.querySelector("#error");

const CHANGE_KEYS = ["give", "take", "set", "increase", "decrease"];
const COMPARE = {
  "==": (left, right) => left === right,
  "!=": (left, right) => left !== right,
  "<": (left, right) => left < right,
  "<=": (left, right) => left <= right,
  ">": (left, right) => left > right,
  ">=": (left, right) => left >= right,
};

function assetUrl(path) {
  return "/" + String(path).replace(/^\/+/, "");
}

function storyUrl() {
  const name = new URLSearchParams(location.search).get("story") || "the-gate.json";
  const allowed = /^[A-Za-z0-9][A-Za-z0-9._/-]*\.json$/;
  if (!allowed.test(name) || name.includes("..")) {
    throw new Error("That story name is not allowed");
  }
  return "/" + name.replace(/^\/+/, "");
}

function byId(list) {
  const map = new Map();
  for (const entry of list || []) {
    map.set(entry.id, entry);
  }
  return map;
}

function showError(message) {
  errorEl.hidden = false;
  errorEl.textContent = message;
}

function hasKey(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function isChange(step) {
  return CHANGE_KEYS.some((key) => hasKey(step, key));
}

function passes(test, variables, inventory) {
  if (!test) {
    return true;
  }
  if (hasKey(test, "has")) {
    return inventory.has(test.has);
  }
  if (hasKey(test, "lacks")) {
    return !inventory.has(test.lacks);
  }
  if (hasKey(test, "is")) {
    return variables[test.is] === test.value;
  }
  if (hasKey(test, "compare")) {
    const op = COMPARE[test.op];
    return op ? op(variables[test.compare], test.value) : false;
  }
  return false;
}

function applyChange(change, variables, inventory) {
  if (hasKey(change, "give")) {
    inventory.add(change.give);
    return;
  }
  if (hasKey(change, "take")) {
    inventory.delete(change.take);
    return;
  }
  if (hasKey(change, "set")) {
    variables[change.set] = change.value;
    return;
  }
  if (hasKey(change, "increase")) {
    variables[change.increase] += change.by;
    return;
  }
  if (hasKey(change, "decrease")) {
    variables[change.decrease] -= change.by;
  }
}

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let active = null;
let disarmSkip = () => {};
let pointerDown = false;

document.addEventListener("pointerdown", () => {
  pointerDown = true;
});
document.addEventListener("pointerup", () => {
  pointerDown = false;
});
document.addEventListener("pointercancel", () => {
  pointerDown = false;
});

function pace(char) {
  if (char === "." || char === "!" || char === "?") {
    return 450;
  }
  if (char === "," || char === ";" || char === ":") {
    return 290;
  }
  if (char === " ") {
    return 44;
  }
  return 72;
}

function beginPlayback() {
  disarmSkip();
  if (active) {
    window.clearTimeout(active.timer);
  }
  const token = { id: active ? active.id + 1 : 1, skip: false, timer: 0 };
  active = token;
  function requestSkip(event) {
    if (event.type === "keydown" && event.key !== " " && event.key !== "Enter") {
      return;
    }
    if (event.type === "keydown") {
      event.preventDefault();
    }
    token.skip = true;
    window.clearTimeout(token.timer);
    if (token.hurry) {
      token.hurry();
    }
  }
  document.addEventListener("pointerdown", requestSkip);
  document.addEventListener("keydown", requestSkip);
  disarmSkip = () => {
    document.removeEventListener("pointerdown", requestSkip);
    document.removeEventListener("keydown", requestSkip);
    window.clearTimeout(token.timer);
  };
  return token;
}

function stopPlayback() {
  disarmSkip();
  if (active) {
    window.clearTimeout(active.timer);
    active = null;
  }
}

function pause(ms, token) {
  return new Promise((resolve) => {
    if (token !== active || token.skip) {
      resolve();
      return;
    }
    function finish() {
      token.hurry = null;
      window.clearTimeout(token.timer);
      resolve();
    }
    token.hurry = finish;
    token.timer = window.setTimeout(finish, ms);
  });
}

function typeInto(node, text, token) {
  if (reducedMotion || token.skip || token !== active) {
    node.textContent = text;
    node.classList.remove("typing");
    return Promise.resolve();
  }
  node.classList.add("typing");
  node.textContent = "";
  return new Promise((resolve) => {
    let index = 0;
    function tick() {
      token.hurry = null;
      if (token !== active) {
        node.classList.remove("typing");
        resolve();
        return;
      }
      if (token.skip || index >= text.length) {
        node.textContent = text;
        node.classList.remove("typing");
        resolve();
        return;
      }
      index += 1;
      node.textContent = text.slice(0, index);
      token.hurry = tick;
      token.timer = window.setTimeout(tick, pace(text[index - 1]));
    }
    tick();
  });
}

function waitForPointerRelease() {
  if (!pointerDown) {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    function release(event) {
      document.removeEventListener("pointerup", release);
      document.removeEventListener("pointercancel", release);
      if (event.type === "pointerup") {
        function swallow(clickEvent) {
          clickEvent.preventDefault();
          clickEvent.stopPropagation();
          document.removeEventListener("click", swallow, true);
        }
        document.addEventListener("click", swallow, true);
      }
      resolve();
    }
    document.addEventListener("pointerup", release);
    document.addEventListener("pointercancel", release);
  });
}

function showSpeaker(id, speakers) {
  const speaker = speakers.get(id);
  const name = speaker ? speaker.name : id;
  speakerNameEl.textContent = name;
  if (speaker && speaker.portrait) {
    portraitEl.hidden = false;
    portraitEl.src = assetUrl(speaker.portrait);
    portraitEl.alt = name;
  } else {
    portraitEl.hidden = true;
    portraitEl.removeAttribute("src");
  }
  speakerCard.hidden = false;
}

async function renderSteps(steps, speakers, variables, inventory, token) {
  for (const step of steps || []) {
    if (token !== active) {
      return;
    }
    if (step.if) {
      const branch = passes(step.if, variables, inventory) ? step.then : step.else;
      await renderSteps(branch, speakers, variables, inventory, token);
      continue;
    }
    if (isChange(step)) {
      applyChange(step, variables, inventory);
      continue;
    }
    if (step.text == null) {
      continue;
    }
    const line = document.createElement("p");
    line.className = "line";
    linesEl.append(line);
    if (step.speaker) {
      showSpeaker(step.speaker, speakers);
    }
    await typeInto(line, step.text, token);
    if (token !== active) {
      return;
    }
    await pause(200, token);
  }
}

function stateLine(items, variables, inventory) {
  const held = [...inventory].map((id) => {
    const item = items.get(id);
    return item ? item.name : id;
  });
  const flags = Object.keys(variables).map((id) => `${id}: ${variables[id]}`);
  const bag = held.length ? held.join(", ") : "nothing";
  const flagText = flags.length ? ` ${flags.join(". ")}.` : "";
  return `Carrying ${bag}.${flagText}`;
}

async function main() {
  let story;
  let url;
  try {
    url = storyUrl();
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Could not load ${url}`);
    }
    story = await response.json();
  } catch (err) {
    showError(err.message);
    return;
  }

  const speakers = byId(story.speakers);
  const items = byId(story.items);
  const scenes = byId(story.scenes);
  const endings = byId(story.endings);
  const variables = {};
  for (const variable of story.variables || []) {
    variables[variable.id] = variable.value;
  }
  const inventory = new Set();

  document.title = story.title;
  titleEl.textContent = story.title;

  async function showEnding(id) {
    const ending = endings.get(id);
    if (!ending) {
      showError(`Missing ending ${id}`);
      return;
    }
    const token = beginPlayback();
    sceneEl.hidden = true;
    choicesEl.hidden = true;
    endingEl.hidden = false;
    outcomeEl.textContent = ending.outcome;
    endingTextEl.textContent = "";
    stateEl.textContent = "";
    await typeInto(endingTextEl, ending.text, token);
    if (token !== active) {
      return;
    }
    stateEl.textContent = stateLine(items, variables, inventory);
    stopPlayback();
  }

  async function showScene(id) {
    const scene = scenes.get(id);
    if (!scene) {
      showError(`Missing scene ${id}`);
      return;
    }
    const token = beginPlayback();
    endingEl.hidden = true;
    sceneEl.hidden = false;
    choicesEl.hidden = true;
    linesEl.replaceChildren();
    choicesEl.replaceChildren();
    speakerCard.hidden = true;
    portraitEl.hidden = true;
    portraitEl.removeAttribute("src");
    document.body.style.backgroundImage = "none";
    if (scene.background) {
      document.body.style.backgroundImage = `url("${assetUrl(scene.background)}")`;
    }
    await renderSteps(scene.body, speakers, variables, inventory, token);
    if (token !== active) {
      return;
    }
    for (const choice of scene.choices || []) {
      if (!passes(choice.when, variables, inventory)) {
        continue;
      }
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = choice.text;
      button.addEventListener("click", () => {
        for (const change of choice.changes || []) {
          applyChange(change, variables, inventory);
        }
        if (choice.to && choice.to.scene) {
          showScene(choice.to.scene);
        } else if (choice.to && choice.to.ending) {
          showEnding(choice.to.ending);
        }
      });
      choicesEl.append(button);
    }
    await waitForPointerRelease();
    if (token !== active) {
      return;
    }
    choicesEl.hidden = false;
    stopPlayback();
  }

  if (!scenes.has(story.start)) {
    showError(`Missing start scene ${story.start}`);
    return;
  }
  showScene(story.start);
}

main();
