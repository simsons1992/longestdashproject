// Drag a car tile between .new-cars and .invoiced-cars. Events are delegated,
// so tiles rebuilt by the car list need no extra wiring. Dropping saves the
// car's status; the store subscription then re-renders both columns.

import { store } from "./dealer-store.js";

const TYPE = "text/car-id";

const ZONES = [
  [".new-cars", "new"],
  [".invoiced-cars", "invoiced"],
];

function initDrag() {
  document.addEventListener("dragstart", (event) => {
    const tile = event.target.closest?.(".car-tile");
    if (!tile) return;
    event.dataTransfer.setData(TYPE, tile.dataset.id);
    event.dataTransfer.effectAllowed = "move";
    tile.classList.add("is-dragging");
  });

  document.addEventListener("dragend", (event) => {
    event.target.closest?.(".car-tile")?.classList.remove("is-dragging");
  });

  for (const [selector, status] of ZONES) {
    const zone = document.querySelector(selector);

    zone.addEventListener("dragover", (event) => {
      if (!event.dataTransfer.types.includes(TYPE)) return;
      event.preventDefault(); // allows the drop
      event.dataTransfer.dropEffect = "move";
      zone.classList.add("drag-over");
    });

    zone.addEventListener("dragleave", (event) => {
      if (!zone.contains(event.relatedTarget)) zone.classList.remove("drag-over");
    });

    zone.addEventListener("drop", (event) => {
      const id = event.dataTransfer.getData(TYPE);
      zone.classList.remove("drag-over");
      if (!id) return;
      event.preventDefault();

      const car = store.get(id);
      if (!car || (car.status || "new") === status) return;
      store.update(id, { status });
    });
  }
}

export { initDrag };