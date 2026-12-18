// Custom item templates: two fields (Label, Text), saved in localStorage and
// merged into the dropdown library. Custom ones can be edited / deleted from
// the dropdown (pencil icon). A browser can't write item-library.js by itself,
// so "Download item-library.js" exports built-in + custom templates as a ready
// file: drop it over the old one and the custom ones become built-in.
// No innerHTML.

import { ITEM_LIBRARY } from "./item-library.js";
import { showToast } from "../toast.js";

const STORAGE_KEY = "dealerzone-custom-templates";

let custom = load();

function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(custom));
  } catch {
    // storage full/blocked: template still works this session
  }
}

const norm = (s) => s.trim().toLowerCase();

// Custom templates first (newest on top), then the built-in library.
// A custom template whose label already exists in item-library.js is hidden,
// so pasting the exported file back in never produces duplicates.
// Custom entries carry custom: true (the dropdown shows a pencil for them).
export function getLibrary() {
  const builtIn = new Set(ITEM_LIBRARY.map((e) => norm(e.title)));
  const mine = custom
    .filter((e) => !builtIn.has(norm(e.title)))
    .map((e) => ({ ...e, custom: true }));
  return [...mine, ...ITEM_LIBRARY];
}

// originalTitle = the label before editing, so a renamed template replaces
// itself instead of leaving the old one behind.
function saveTemplate({ title, text }, originalTitle = title) {
  const entry = { title: title.trim(), text: text.trim() };
  custom = custom.filter(
    (e) =>
      norm(e.title) !== norm(entry.title) &&
      norm(e.title) !== norm(originalTitle)
  );
  custom.unshift(entry);
  persist();
  return entry;
}

function deleteTemplate(title) {
  custom = custom.filter((e) => norm(e.title) !== norm(title));
  persist();
}

// --- Export as item-library.js ---

function toSource(list) {
  const rows = list.map((entry) => {
    const fields = [
      `    title: ${JSON.stringify(entry.title)}`,
      `    text: ${JSON.stringify(entry.text || "")}`,
    ];
    if (entry.image) fields.push(`    image: ${JSON.stringify(entry.image)}`);
    return `  {\n${fields.join(",\n")},\n  }`;
  });

  return (
    "// Library of items that can be added to a car. Feeds the dropdown.\n" +
    "// Each entry: title (what you search by / shown as heading),\n" +
    "// text (shown under the title, \\n = new line), image (optional URL).\n\n" +
    `export const ITEM_LIBRARY = [\n${rows.join(",\n")},\n];\n`
  );
}

function downloadLibraryFile() {
  const blob = new Blob([toSource(getLibrary())], { type: "text/javascript" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "item-library.js";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// --- Dialog ---

let dialog = null;
let headingEl = null;
let labelEl = null;
let textEl = null;
let deleteBtn = null;
let editing = null; // the custom entry being edited, or null for a new one
let deleteArmed = false;
let onDone = () => {};

function disarmDelete() {
  deleteArmed = false;
  deleteBtn.textContent = "Delete";
  deleteBtn.classList.remove("armed");
}

function buildDialog() {
  dialog = document.createElement("dialog");
  dialog.className = "template-dialog";

  headingEl = document.createElement("h3");
  headingEl.className = "template-dialog-title";

  const labelField = document.createElement("label");
  labelField.className = "template-field";
  const labelCaption = document.createElement("span");
  labelCaption.textContent = "Label";
  labelEl = document.createElement("input");
  labelEl.type = "text";
  labelEl.autocomplete = "off";
  labelField.append(labelCaption, labelEl);

  const textField = document.createElement("label");
  textField.className = "template-field";
  const textCaption = document.createElement("span");
  textCaption.textContent = "Text";
  textEl = document.createElement("textarea");
  textEl.rows = 6;
  textField.append(textCaption, textEl);

  const actions = document.createElement("div");
  actions.className = "template-actions";

  const exportBtn = document.createElement("button");
  exportBtn.type = "button";
  exportBtn.className = "template-export";
  exportBtn.textContent = "Download item-library.js";
  exportBtn.addEventListener("click", downloadLibraryFile);

  deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "template-delete";
  deleteBtn.addEventListener("click", () => {
    if (!deleteArmed) {
      deleteArmed = true;
      deleteBtn.textContent = "Click again to delete";
      deleteBtn.classList.add("armed");
      return;
    }
    deleteTemplate(editing.title);
    dialog.close();
    showToast("Template deleted");
    onDone(null, true);
  });

  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "template-cancel";
  cancelBtn.textContent = "Cancel";
  cancelBtn.addEventListener("click", () => dialog.close());

  const saveBtn = document.createElement("button");
  saveBtn.type = "button";
  saveBtn.className = "template-save";
  saveBtn.textContent = "Save";
  saveBtn.addEventListener("click", submit);

  actions.append(exportBtn, deleteBtn, cancelBtn, saveBtn);
  dialog.append(headingEl, labelField, textField, actions);
  document.body.appendChild(dialog);

  // Keys stay inside the dialog so the car overlay's Esc / shortcuts don't fire.
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      submit();
    } else if (event.key === "Enter" && event.target === labelEl) {
      event.preventDefault();
      textEl.focus();
    }
    event.stopPropagation();
  });

  // Click on the backdrop closes it.
  dialog.addEventListener("mousedown", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

function submit() {
  const title = labelEl.value.trim();
  if (!title) {
    labelEl.focus();
    return;
  }

  const wasEdit = Boolean(editing);
  const entry = saveTemplate(
    { title, text: textEl.value },
    wasEdit ? editing.title : title
  );
  dialog.close();
  showToast(wasEdit ? "Template updated" : "Template saved");
  onDone(entry, wasEdit);
}

// New:  openTemplateDialog({ prefill, callback })
// Edit: openTemplateDialog({ edit: entry, callback })
// callback(entry, wasEdit): entry is null after a delete.
export function openTemplateDialog({ prefill = "", edit = null, callback = () => {} } = {}) {
  if (!dialog) buildDialog();
  onDone = callback;
  editing = edit;
  disarmDelete();

  headingEl.textContent = edit ? "Edit template" : "New template";
  deleteBtn.classList.toggle("hidden", !edit);
  labelEl.value = edit ? edit.title : prefill;
  textEl.value = edit ? edit.text || "" : "";

  dialog.showModal();
  (edit || prefill ? textEl : labelEl).focus();
}