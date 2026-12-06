// Add-item area inside the car overlay: type to filter the library by title,
// pick from the dropdown (or type free text), Enter / button adds it to the car.
// An added item shows its title with the template text (and image) under it.
// Items are kept in memory per VIN for now — the Firestore hook goes in
// persist() below. No innerHTML.

import { ITEM_LIBRARY } from "./item-library.js";

const inputEl = document.getElementById("add-item-input");
const addBtn = document.getElementById("add-item-btn");
const dropdownEl = document.getElementById("add-item-dropdown");
const listEl = document.getElementById("item-list");

const itemsByCar = new Map(); // vin -> [{ id, title, text, image }]
let currentVin = null;
let matches = []; // library entries
let activeIndex = -1;

function currentItems() {
  if (!itemsByCar.has(currentVin)) itemsByCar.set(currentVin, []);
  return itemsByCar.get(currentVin);
}

// Single place to plug in Firestore later.
function persist() {
  // e.g. updateCar(currentVin, { items: currentItems() });
}

function newId() {
  return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36);
}

// --- Dropdown ---

function closeDropdown() {
  dropdownEl.classList.add("hidden");
  matches = [];
  activeIndex = -1;
}

function renderDropdown() {
  dropdownEl.textContent = "";

  if (matches.length === 0) {
    dropdownEl.classList.add("hidden");
    return;
  }

  matches.forEach((entry, index) => {
    const li = document.createElement("li");
    li.className = "add-item-option";
    if (index === activeIndex) li.classList.add("active");

    const title = document.createElement("strong");
    title.className = "add-item-option-title";
    title.textContent = entry.title;
    li.appendChild(title);

    if (entry.text) {
      const preview = document.createElement("span");
      preview.className = "add-item-option-text";
      preview.textContent = entry.text.split("\n")[0];
      li.appendChild(preview);
    }

    // mousedown (not click) so it fires before the input's blur
    li.addEventListener("mousedown", (event) => {
      event.preventDefault();
      addEntry(entry);
    });
    dropdownEl.appendChild(li);
  });

  dropdownEl.classList.remove("hidden");

  const active = dropdownEl.querySelector(".active");
  if (active) active.scrollIntoView({ block: "nearest" });
}

function updateMatches() {
  const query = inputEl.value.trim().toLowerCase();
  activeIndex = -1;

  matches = ITEM_LIBRARY.filter((entry) =>
    query === "" ? true : entry.title.toLowerCase().includes(query)
  );

  renderDropdown();
}

// --- Item list ---

function renderItems() {
  listEl.textContent = "";

  for (const item of currentItems()) {
    const li = document.createElement("li");
    li.className = "item-row";

    const body = document.createElement("div");
    body.className = "item-body";

    const title = document.createElement("strong");
    title.className = "item-name";
    title.textContent = item.title;
    body.appendChild(title);

    if (item.image) {
      const img = document.createElement("img");
      img.className = "item-image";
      img.src = item.image;
      img.alt = item.title;
      body.appendChild(img);
    }

    if (item.text) {
      const text = document.createElement("div");
      text.className = "item-text";
      text.textContent = item.text; // CSS white-space: pre-line handles \n
      body.appendChild(text);
    }

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "item-remove";
    remove.textContent = "×";
    remove.addEventListener("click", () => removeItem(item.id));

    li.append(body, remove);
    listEl.appendChild(li);
  }
}

function addEntry(entry) {
  if (currentVin === null) return;
  const title = entry.title.trim();
  if (!title) return;

  currentItems().push({
    id: newId(),
    title,
    text: entry.text || "",
    image: entry.image || "",
  });

  inputEl.value = "";
  closeDropdown();
  renderItems();
  persist();
  inputEl.focus();
}

// Free text typed by hand: title only, no template text.
function addFreeText(value) {
  addEntry({ title: value, text: "" });
}

function removeItem(id) {
  itemsByCar.set(
    currentVin,
    currentItems().filter((item) => item.id !== id)
  );
  renderItems();
  persist();
}

// --- Events ---

inputEl.addEventListener("input", updateMatches);
inputEl.addEventListener("focus", updateMatches);
inputEl.addEventListener("blur", closeDropdown);

inputEl.addEventListener("keydown", (event) => {
  const dropdownOpen = !dropdownEl.classList.contains("hidden");

  if (event.key === "ArrowDown") {
    event.preventDefault();
    if (!dropdownOpen) return updateMatches();
    activeIndex = Math.min(activeIndex + 1, matches.length - 1);
    renderDropdown();
    return;
  }

  if (event.key === "ArrowUp") {
    event.preventDefault();
    if (!dropdownOpen) return;
    activeIndex = Math.max(activeIndex - 1, -1);
    renderDropdown();
    return;
  }

  if (event.key === "Enter") {
    event.preventDefault();
    if (activeIndex >= 0) addEntry(matches[activeIndex]);
    else addFreeText(inputEl.value);
    return;
  }

  // Esc closes the dropdown first; the overlay only closes on the next Esc.
  if (event.key === "Escape" && dropdownOpen) {
    event.stopPropagation();
    closeDropdown();
  }
});

addBtn.addEventListener("click", () => addFreeText(inputEl.value));

// The overlay announces which car is open / closed.
document.addEventListener("car:open", (event) => {
  currentVin = event.detail.vin;
  inputEl.value = "";
  closeDropdown();
  renderItems();
});

document.addEventListener("car:close", () => {
  closeDropdown();
});