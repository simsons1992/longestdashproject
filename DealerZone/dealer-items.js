// Add-item area inside the car overlay: type to filter the library by title,
// pick from the dropdown (or type free text), Enter / button adds it to the car.
// An added item shows its title with the template text (and image) under it.
// Items are kept in memory per car id for now — the Firestore hook goes in
// persist() below. No innerHTML.

import { getLibrary, openTemplateDialog } from "./custom-templates.js";
import { showToast } from "../toast.js";

const inputEl = document.getElementById("add-item-input");
const addBtn = document.getElementById("add-item-btn");
const dropdownEl = document.getElementById("add-item-dropdown");
const listEl = document.getElementById("item-list");
const copyBtn = document.getElementById("car-copy");

const STORAGE_KEY = "dealerzone-car-items";

// car id -> [{ id, title, text, image }]. Local-only for now (per browser),
// same approach as the notes; swap load/save for Firestore later.
const itemsByCar = loadItems();
let currentCarId = null;
let matches = []; // library entries
let activeIndex = -1;

function loadItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return new Map(Object.entries(parsed || {}));
  } catch {
    return new Map();
  }
}

function currentItems() {
  if (!itemsByCar.has(currentCarId)) itemsByCar.set(currentCarId, []);
  return itemsByCar.get(currentCarId);
}

// Single place to plug in Firestore later.
function persist() {
  try {
    const data = {};
    for (const [carId, items] of itemsByCar) {
      if (items.length > 0) data[carId] = items; // empty cars are not stored
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // storage full/blocked: items still work this session, just not after reload
  }
  // e.g. updateCar(currentCarId, { items: currentItems() });
}

// Called when a car is deleted, so its items don't live forever in storage.
function clearCarItems(carId) {
  itemsByCar.delete(carId);
  persist();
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

    // Custom templates only: pencil opens the edit dialog.
    if (entry.custom) {
      const edit = document.createElement("span");
      edit.className = "material-symbols-rounded add-item-option-edit";
      edit.textContent = "edit";
      edit.addEventListener("mousedown", (event) => {
        event.preventDefault();
        event.stopPropagation(); // don't add the entry to the car
        closeDropdown();
        openTemplateDialog({ edit: entry, callback: () => inputEl.focus() });
      });
      li.appendChild(edit);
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

  matches = getLibrary().filter((entry) =>
    query === "" ? true : entry.title.toLowerCase().includes(query)
  );

  renderDropdown();
}

// --- Item list ---

// Orders linked to the open car (filled by dealer-orders.js). They come from
// Firestore and are not stored with the items, so PR / price stay in sync.
let linkedOrders = [];
let openOrder = () => {};

function setOrderRows(orders, onOpen) {
  linkedOrders = orders;
  openOrder = onOpen;
  renderItems();
}

function buildOrderRow(order) {
  const li = document.createElement("li");
  li.className = "item-row order-row";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "order-row-btn";

  const icon = document.createElement("span");
  icon.className = "material-symbols-rounded";
  icon.textContent = "receipt";

  const number = document.createElement("strong");
  number.textContent = order.pr ?? "—";

  const price = document.createElement("span");
  price.className = "order-row-price";
  price.textContent = order.revenue === null || order.revenue === undefined ? "" : `€${order.revenue}`;

  button.append(icon, number, price);
  button.addEventListener("click", () => openOrder(order));
  li.appendChild(button);
  return li;
}

function renderItems() {
  listEl.textContent = "";
  for (const order of linkedOrders) listEl.appendChild(buildOrderRow(order));

  for (const item of currentItems()) {
    const li = document.createElement("li");
    li.className = "item-row";

    const body = document.createElement("div");
    body.className = "item-body";

    const title = document.createElement("strong");
    title.className = "item-name";
    title.textContent = item.title;
    body.appendChild(title);
     
    
   /*  shows template content and image if needed.  */
   
    /* if (item.image) {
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
    } */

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
  if (!currentCarId) return;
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
    currentCarId,
    currentItems().filter((item) => item.id !== id)
  );
  renderItems();
  persist();
}

// --- Copy details ---
// Copies every item of the open car in one go: title, then image (if any),
// then text, with a blank line between items. Items without text copy the
// title only. Rich targets (mail, Word) get bold titles + images; plain
// targets get text only.

function lineNodes(text) {
  const frag = document.createDocumentFragment();
  text.split("\n").forEach((line, i) => {
    if (i > 0) frag.appendChild(document.createElement("br"));
    frag.appendChild(document.createTextNode(line));
  });
  return frag;
}

function buildClipboardContent(items) {
  const wrapper = document.createElement("div");
  const plainParts = [];

  for (const item of items) {
    plainParts.push(item.text ? `${item.title}\n${item.text}` : item.title);

    const block = document.createElement("div");
    block.style.marginBottom = "14px";

    const title = document.createElement("strong");
    title.textContent = item.title;
    block.appendChild(title);

    if (item.image) {
      const img = document.createElement("img");
      img.src = item.image;
      img.style.cssText =
        "max-height: 180px; display: block; margin: 6px 0 10px;";
      block.appendChild(img);
    }

    if (item.text) {
      const text = document.createElement("div");
      text.appendChild(lineNodes(item.text));
      block.appendChild(text);
    }

    wrapper.appendChild(block);
  }

  return { plain: plainParts.join("\n\n"), html: wrapper.innerHTML };
}

async function copyDetails() {
  const items = currentItems();
  if (items.length === 0) return;

  const { plain, html } = buildClipboardContent(items);

  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        "text/plain": new Blob([plain], { type: "text/plain" }),
        "text/html": new Blob([html], { type: "text/html" }),
      }),
    ]);

    showToast("Car specs copied");
  } catch (error) {
    console.error("Clipboard error:", error);
    showToast("Copy failed", { type: "error", duration: 3000 });
    window.prompt("Copy this text:", plain);
  }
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

// Cart button: new custom template (prefilled with whatever is typed),
// saved to the library and added to the open car.
addBtn.addEventListener("click", () =>
  openTemplateDialog({
    prefill: inputEl.value.trim(),
    callback: addEntry,
  })
);
if (copyBtn) copyBtn.addEventListener("click", copyDetails);

// The overlay announces which car is open / closed.
document.addEventListener("car:open", (event) => {
  currentCarId = event.detail.id;
  linkedOrders = [];
  inputEl.value = "";
  closeDropdown();
  renderItems();
});

document.addEventListener("car:close", () => {
  closeDropdown();
});

export { clearCarItems, setOrderRows };