// Renders the car tiles inside .new-cars and .invoiced-cars. Rebuilds from the
// store on every change; clicking (or Enter on) a tile opens the detail
// overlay; tiles can be dragged between columns. No innerHTML.

import { store } from "./dealer-store.js";
import { openCarOverlay } from "./dealer-overlay.js";
import { initDrag } from "./dealer-drag.js";

const listEl = document.getElementById("car-list");
const invoicedEl = document.getElementById("invoiced-list");

function buildTile(car) {
  const tile = document.createElement("div");
  tile.className = "car-tile";
  tile.dataset.id = car.id;
  tile.tabIndex = 0;
  tile.draggable = true;

  if (car.image) {
    const img = document.createElement("img");
    img.src = car.image;
    img.alt = "";
    img.draggable = false; // drag the whole tile, not the picture
    tile.appendChild(img);
  }

  const parts = [
    ["VIN", car.vin],
    ["model-name", car.model],
    ["sales", car.sales],
    ["customer", car.customer],
  ].filter(([, value]) => value);

  parts.forEach(([className, value], index) => {
    if (index > 0) {
      const dot = document.createElement("p");
      dot.textContent = "·";
      tile.appendChild(dot);
    }
    const p = document.createElement("p");
    p.className = className;
    p.textContent = value;
    tile.appendChild(p);
  });

  tile.addEventListener("click", () => openCarOverlay(car));
  tile.addEventListener("keydown", (event) => {
    if (event.key === "Enter") openCarOverlay(car);
  });

  return tile;
}

function render() {
  listEl.textContent = "";
  invoicedEl.textContent = "";
  // File order is oldest first; show newest on top.
  for (const car of [...store.all()].reverse()) {
    const target = car.status === "invoiced" ? invoicedEl : listEl;
    target.appendChild(buildTile(car));
  }
}

function showError(message) {
  listEl.textContent = "";
  invoicedEl.textContent = "";
  const p = document.createElement("p");
  p.className = "car-list-error";
  p.textContent = message;
  listEl.appendChild(p);
}

function initCarList() {
  initDrag();
  store.subscribe(render);
  render();
}

export { initCarList, showError };