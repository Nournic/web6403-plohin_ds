"use strict";

const table = document.querySelector("#skills-table");
const status = document.querySelector("#skills-status");
const REFRESH_INTERVAL = 30_000;
const LEVEL_SCALE = 5;
let currentData;

function createSkillRow(skill) {
  const row = document.createElement("tr");
  const name = row.insertCell();
  name.textContent = skill.name;

  if (skill.primary) {
    row.className = "main";
    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = "основной";
    name.append(tag);
  }

  row.insertCell().textContent = skill.experience;
  const projects = row.insertCell();
  if (Array.isArray(skill.usedIn)) {
    skill.usedIn.forEach((project, index) => {
      if (index > 0) projects.append(", ");
      const link = document.createElement("a");
      link.href = "projects.html#" + encodeURIComponent(project.id);
      link.textContent = project.name;
      projects.append(link);
    });
  } else {
    projects.textContent = skill.usedIn;
  }

  const level = row.insertCell();
  const dots = document.createElement("span");
  dots.className = "dots";
  dots.setAttribute("aria-hidden", "true");
  dots.textContent = "●".repeat(skill.level);
  const inactiveDots = document.createElement("span");
  inactiveDots.className = "off";
  inactiveDots.textContent = "●".repeat(LEVEL_SCALE - skill.level);
  dots.append(inactiveDots);

  const label = document.createElement("span");
  label.className = "sr-only";
  label.textContent = `${skill.level} из ${LEVEL_SCALE}`;
  level.append(dots, label);
  return row;
}

function renderSkills(groups) {
  const bodies = document.createDocumentFragment();

  for (const group of groups) {
    const body = document.createElement("tbody");
    const header = body.insertRow();
    header.className = "group";
    const heading = document.createElement("th");
    heading.colSpan = 4;
    heading.scope = "rowgroup";
    heading.textContent = group.name;
    header.append(heading);

    for (const skill of group.skills) body.append(createSkillRow(skill));
    bodies.append(body);
  }

  for (const body of [...table.tBodies]) body.remove();
  table.tHead.after(bodies);
}

async function refreshSkills() {
  try {
    const response = await fetch("/api/skills", {
      cache: "no-store",
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const { data } = await response.json();
    if (!Array.isArray(data)) throw new Error("Ожидался список групп навыков");

    const nextData = JSON.stringify(data);
    if (nextData !== currentData) {
      renderSkills(data);
      currentData = nextData;
    }
    status.textContent = data.length ? "" : "Список навыков пока пуст.";
  } catch {
    status.textContent = currentData
      ? "Не удалось обновить навыки."
      : "Не удалось загрузить навыки.";
  } finally {
    setTimeout(refreshSkills, REFRESH_INTERVAL);
  }
}

refreshSkills();
