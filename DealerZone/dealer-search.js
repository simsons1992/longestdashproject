// dealer-search.js — searches every property of every car card in .dealer-zone.
// Works from what is on the cards. Optional: set card._car = car when building
// a card to also search data the card does not show (e.g. items).
//
//   Ctrl+P  jump to search      Esc  clear

const zone = document.querySelector(".dealer-zone");
const input = document.getElementById("dealer-search");

// Properties that are not useful to search (ids, image paths, timestamps).
const SKIP_KEYS = new Set(["id", "img", "image", "imageUrl", "createdAt", "updatedAt"]);

// Car object -> flat list of { key, text }, including nested items.
function flatten(value, key = "", out = []) {
  if (value === null || value === undefined) return out;
  if (typeof value === "object") {
    Object.entries(value).forEach(([k, v]) => {
      if (SKIP_KEYS.has(k)) return;
      flatten(v, Array.isArray(value) ? key : k, out);
    });
    return out;
  }
  const text = String(value);
  if (text && !text.startsWith("data:") && !text.startsWith("http")) {
    out.push({ key, text });
  }
  return out;
}

// A card is the largest block inside a column that holds exactly one image,
// plus any element that has its car object attached.
function getCards() {
  const cards = new Set();
  zone.querySelectorAll(".new-cars, .invoiced-cars").forEach((column) => {
    column.querySelectorAll("img").forEach((img) => {
      let card = img;
      while (card.parentElement !== column && card.parentElement.querySelectorAll("img").length === 1) {
        card = card.parentElement;
      }
      if (card !== img) cards.add(card);
    });
    column.querySelectorAll("*").forEach((el) => {
      if (el._car) cards.add(el);
    });
  });
  return [...cards];
}

// Put the original plain text back.
function clearMarks() {
  zone.querySelectorAll(".search-wrap").forEach((wrap) => {
    wrap.replaceWith(document.createTextNode(wrap.textContent));
  });
}

// Wrap every match in <mark class="search-highlight">, like ui-list.js.
function markInto(card, words) {
  const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);

  nodes.forEach((node) => {
    // Skip icon-font names, they are glyphs and not text.
    if (node.parentElement.closest("[class*='material-symbols'], option, select")) return;

    const str = node.textContent;
    const lower = str.toLowerCase();
    const wrap = document.createElement("span");
    wrap.className = "search-wrap";
    let cursor = 0;

    while (cursor < str.length) {
      let at = -1;
      let length = 0;
      words.forEach((word) => {
        const i = lower.indexOf(word, cursor);
        if (i !== -1 && (at === -1 || i < at || (i === at && word.length > length))) {
          at = i;
          length = word.length;
        }
      });
      if (at === -1) break;

      const mark = document.createElement("mark");
      mark.className = "search-highlight";
      mark.textContent = str.slice(at, at + length);
      wrap.append(str.slice(cursor, at), mark);
      cursor = at + length;
    }

    if (cursor === 0) return; // no match in this text
    wrap.append(str.slice(cursor));
    node.replaceWith(wrap);
  });
}

const observer = new MutationObserver(() => apply());

function watch() {
  observer.observe(zone, { childList: true, subtree: true, characterData: true });
}

function apply() {
  observer.disconnect(); // our own edits must not retrigger the search

  const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);

  zone.querySelectorAll(".search-hit").forEach((el) => el.remove());
  clearMarks();

  getCards().forEach((card) => {
    const fields = card._car ? flatten(card._car) : [];
    const shown = card.textContent.toLowerCase();
    const match = words.every(
      (w) => shown.includes(w) || fields.some((f) => f.text.toLowerCase().includes(w))
    );
    card.style.display = match ? "" : "none";
    if (!match || words.length === 0) return;

    // Matches in data the card does not show: list them on the card.
    const hidden = fields.filter((f) =>
      words.some((w) => !shown.includes(w) && f.text.toLowerCase().includes(w))
    );
    if (hidden.length > 0) {
      const hit = document.createElement("div");
      hit.className = "search-hit";
      hit.textContent = hidden.map((f) => f.text).join(", ");
      card.appendChild(hit);
    }

    markInto(card, words);
  });

  watch();
}

input.addEventListener("input", apply);

document.addEventListener("keydown", (event) => {
  if (event.ctrlKey && event.key.toLowerCase() === "p") {
    event.preventDefault();
    input.focus();
    input.select();
  } else if (event.key === "Escape" && document.activeElement === input) {
    input.value = "";
    apply();
  }
});

watch();