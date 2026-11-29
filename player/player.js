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

function assetUrl(path) {
  return "/" + String(path).replace(/^\/+/, "");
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

function passes(test, variables) {
  return variables[test.is] === test.value;
}

function renderSteps(steps, speakers, variables) {
  for (const step of steps || []) {
    if (step.if) {
      const branch = passes(step.if, variables) ? step.then : step.else;
      renderSteps(branch, speakers, variables);
      continue;
    }
    const line = document.createElement("p");
    line.className = "line";
    line.textContent = step.text;
    if (step.speaker) {
      const speaker = speakers.get(step.speaker);
      const name = speaker ? speaker.name : step.speaker;
      speakerNameEl.textContent = name;
      if (speaker && speaker.portrait) {
        portraitEl.src = assetUrl(speaker.portrait);
        portraitEl.alt = name;
      }
      speakerCard.hidden = false;
    }
    linesEl.append(line);
  }
}

function applyChange(change, items, variables, inventory) {
  if (Object.prototype.hasOwnProperty.call(change, "give")) {
    inventory.add(change.give);
    return;
  }
  if (Object.prototype.hasOwnProperty.call(change, "set")) {
    variables[change.set] = change.value;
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
  try {
    const response = await fetch("/the-gate.json");
    if (!response.ok) {
      throw new Error("Could not load the-gate.json");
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

  function showEnding(id) {
    const ending = endings.get(id);
    sceneEl.hidden = true;
    choicesEl.hidden = true;
    endingEl.hidden = false;
    outcomeEl.textContent = ending.outcome;
    endingTextEl.textContent = ending.text;
    stateEl.textContent = stateLine(items, variables, inventory);
  }

  function showScene(id) {
    const scene = scenes.get(id);
    endingEl.hidden = true;
    sceneEl.hidden = false;
    choicesEl.hidden = false;
    linesEl.replaceChildren();
    choicesEl.replaceChildren();
    speakerCard.hidden = true;
    if (scene.background) {
      document.body.style.backgroundImage = `url("${assetUrl(scene.background)}")`;
    }
    renderSteps(scene.body, speakers, variables);
    for (const choice of scene.choices || []) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = choice.text;
      button.addEventListener("click", () => {
        for (const change of choice.changes || []) {
          applyChange(change, items, variables, inventory);
        }
        if (choice.to && choice.to.ending) {
          showEnding(choice.to.ending);
        }
      });
      choicesEl.append(button);
    }
  }

  if (!scenes.has(story.start)) {
    showError(`Missing start scene ${story.start}`);
    return;
  }
  showScene(story.start);
}

main();
