// "New car" form: VIN, model, salesperson, customer, picture.
// Picture: typing in the model field suggests pictures already used by other
// cars (matched on file name and on those cars' model text), so a picture is
// chosen once per model. For a new model, "Choose image" opens the file
// picker — nothing is uploaded, only the file name is used, so pick the file
// from inventory/cars. Enter moves to the next field, Enter on the last field
// creates the car. No innerHTML.

import { store, imageUrl, basename } from "./dealer-store.js";

const overlay = document.getElementById("create-overlay");
const closeBtn = document.getElementById("create-close");
const errorEl = document.getElementById("create-error");
const vinInput = document.getElementById("create-vin");
const modelInput = document.getElementById("create-model");
const salesInput = document.getElementById("create-sales");
const customerInput = document.getElementById("create-customer");
const dropdownEl = document.getElementById("create-model-dropdown");
const previewEl = document.getElementById("create-image-preview");
const previewImg = document.getElementById("create-image-img");
const previewName = document.getElementById("create-image-name");
const previewClear = document.getElementById("create-image-clear");
const uploadEl = document.getElementById("create-upload");
const uploadBtn = document.getElementById("create-upload-btn");
const fileInput = document.getElementById("create-file");
const createBtn = document.getElementById("create-btn");
const addCarBtn = document.getElementById("add-car-btn");

const FIELDS = [vinInput, modelInput, salesInput, customerInput];

const IMAGE_BASE = "inventory/cars/"; // relative to index.html

let library = []; // [{ path, models: [...] }] — pictures used by existing cars
let matches = [];
let activeIndex = -1;
let selectedImage = null; // path, e.g. "inventory/cars/c174-cla.jpg"
let submitting = false;

// --- Messages / validation ---

function showError(message) {
  errorEl.textContent = message;
  errorEl.hidden = !message;
}

function flashError(inputEl) {
  inputEl.classList.add("field-error");
  inputEl.focus();
  setTimeout(() => inputEl.classList.remove("field-error"), 600);
}

// --- Image preview (the picked model image) ---

// previewSrc: optional object URL for a just-chosen local file.
function setSelectedImage(path, previewSrc = null) {
  selectedImage = path;
  if (path) {
    previewImg.src = previewSrc || imageUrl(path);
    previewName.textContent = basename(path);
  } else {
    previewImg.removeAttribute("src");
    previewName.textContent = "";
  }
  previewEl.hidden = !path;
  uploadEl.hidden = !!path;
}

// --- Model dropdown ---

function closeDropdown() {
  dropdownEl.classList.add("hidden");
  matches = [];
  activeIndex = -1;
}

// A picture matches if its file name or the model text of a car that uses it
// contains any word of the typed model; more words matched = higher up.
// "GLC 400 4M EQ" -> glc, 400, 4m, eq.
function findMatches(query) {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 2);
  if (tokens.length === 0) return [];

  return library
    .map((entry) => {
      const haystack = `${basename(entry.path)} ${entry.models.join(" ")}`.toLowerCase();
      return { entry, score: tokens.filter((token) => haystack.includes(token)).length };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score || a.entry.path.localeCompare(b.entry.path))
    .map((m) => m.entry);
}

function renderDropdown() {
  dropdownEl.textContent = "";

  if (matches.length === 0) {
    dropdownEl.classList.add("hidden");
    return;
  }

  matches.forEach((entry, index) => {
    const li = document.createElement("li");
    li.className = "create-option";
    if (index === activeIndex) li.classList.add("active");

    const img = document.createElement("img");
    img.src = imageUrl(entry.path);
    img.alt = "";
    img.loading = "lazy";

    const text = document.createElement("div");
    text.className = "create-option-text";
    const name = document.createElement("span");
    name.textContent = basename(entry.path);
    text.appendChild(name);
    if (entry.models.length > 0) {
      const used = document.createElement("small");
      used.textContent = entry.models.join(", ");
      text.appendChild(used);
    }

    li.append(img, text);
    // mousedown (not click) so it fires before the input's blur
    li.addEventListener("mousedown", (event) => {
      event.preventDefault();
      selectImage(entry.path);
    });
    dropdownEl.appendChild(li);
  });

  dropdownEl.classList.remove("hidden");

  const active = dropdownEl.querySelector(".active");
  if (active) active.scrollIntoView({ block: "nearest" });
}

function updateMatches() {
  library = store.usedImages();
  matches = findMatches(modelInput.value);
  activeIndex = -1;
  renderDropdown();
}

function showAllModels() {
  library = store.usedImages();
  matches = [...library];
  activeIndex = -1;
  renderDropdown();
}

function selectImage(path) {
  setSelectedImage(path);
  closeDropdown();
  salesInput.focus();
}

// --- Open / close / reset ---

function resetForm() {
  for (const input of FIELDS) input.value = "";
  setSelectedImage(null);
  closeDropdown();
  showError("");
  submitting = false;
  createBtn.disabled = false;
}

function openCreate() {
  resetForm();
  overlay.classList.remove("hidden");
  vinInput.focus();
}

function closeCreate() {
  overlay.classList.add("hidden");
  closeDropdown();
}

// --- Submit ---

async function submit() {
  if (submitting) return;

  const vin = vinInput.value.trim().toUpperCase();
  const model = modelInput.value.trim();

  if (!vin) return flashError(vinInput);
  if (store.all().some((car) => car.vin.toUpperCase() === vin)) {
    showError("A car with this VIN already exists.");
    return flashError(vinInput);
  }
  if (!model) return flashError(modelInput);

  submitting = true;
  createBtn.disabled = true;
  try {
    await store.add({
      vin,
      model,
      sales: salesInput.value.trim(),
      customer: customerInput.value.trim(),
      image: selectedImage,
    });
    closeCreate();
  } catch (err) {
    if (err.message === "duplicate") {
      showError("A car with this VIN already exists.");
      flashError(vinInput);
    } else {
      console.error("Create failed:", err);
      showError("Could not save — check your connection.");
    }
  } finally {
    submitting = false;
    createBtn.disabled = false;
  }
}

// --- Init ---

function initCreate() {
  addCarBtn.addEventListener("click", openCreate);
  closeBtn.addEventListener("click", closeCreate);
  createBtn.addEventListener("click", submit);
  previewClear.addEventListener("click", () => {
    setSelectedImage(null);
    modelInput.focus();
  });

  // Choose image: native file picker. Nothing is uploaded; only the name is used.
  uploadBtn.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    fileInput.value = ""; // so picking the same file again still fires
    if (file) setSelectedImage(IMAGE_BASE + file.name, URL.createObjectURL(file));
  });

  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) closeCreate();
  });

  // Enter: next field, or create on the last one.
  FIELDS.forEach((input, index) => {
    input.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || input === modelInput) return;
      event.preventDefault();
      if (index === FIELDS.length - 1) submit();
      else FIELDS[index + 1].focus();
    });
    input.addEventListener("input", () => showError(""));
  });

  // Model field: owns arrows / Enter / Esc while its dropdown is involved.
  modelInput.addEventListener("input", updateMatches);
  modelInput.addEventListener("blur", closeDropdown);
  modelInput.addEventListener("keydown", (event) => {
    const open = !dropdownEl.classList.contains("hidden");

    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) return showAllModels();
      activeIndex = Math.min(activeIndex + 1, matches.length - 1);
      renderDropdown();
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) return;
      activeIndex = Math.max(activeIndex - 1, -1);
      renderDropdown();
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      if (open && activeIndex >= 0) selectImage(matches[activeIndex].path);
      else salesInput.focus();
      return;
    }

    // Esc closes the dropdown first; the form only closes on the next Esc.
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      closeDropdown();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !overlay.classList.contains("hidden")) {
      closeCreate();
    }
  });
}

export { initCreate };