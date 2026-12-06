// Renders the car tiles inside .new-cars. Rebuilds from the store on every
// change; clicking (or Enter on) a tile opens the detail overlay. No innerHTML.

import { store } from "./dealer-store.js";
import { openCarOverlay } from "./dealer-overlay.js";

const listEl = document.getElementById("car-list");

function buildTile(car) {
  const tile = document.createElement("div");
  tile.className = "car-tile";
  tile.dataset.id = car.id;
  tile.tabIndex = 0;

  if (car.image) {
    const img = document.createElement("img");
    img.src = car.image;
    img.alt = "";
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
  // File order is oldest first; show newest on top.
  for (const car of [...store.all()].reverse()) {
    listEl.appendChild(buildTile(car));
  }
}

function showError(message) {
  listEl.textContent = "";
  const p = document.createElement("p");
  p.className = "car-list-error";
  p.textContent = message;
  listEl.appendChild(p);
}

function initCarList() {
  store.subscribe(render);
  render();
}

export { initCarList, showError };