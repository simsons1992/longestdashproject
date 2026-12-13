// Car detail overlay: image on top, details underneath, add-item area, and
// Delete car. Opened by dealer-cars.js with a car object from the store.
// Announces car:open / car:close so dealer-items.js knows which car is shown.

import { store } from "./dealer-store.js";
import { clearCarItems } from "./dealer-items.js";

const overlay = document.getElementById("car-overlay");
const closeBtn = document.getElementById("car-card-close");
const imageWrap = document.getElementById("car-card-image");
const imageEl = document.getElementById("car-card-img");
const vinEl = document.getElementById("car-card-vin");
const modelEl = document.getElementById("car-card-model");
const salesEl = document.getElementById("car-card-sales");
const customerEl = document.getElementById("car-card-customer");
const deleteBtn = document.getElementById("car-delete");

let currentId = null;

function openCarOverlay(car) {
  currentId = car.id;

  if (car.image) {
    imageEl.src = car.image;
    imageEl.alt = car.model || "";
    imageWrap.hidden = false;
  } else {
    imageEl.removeAttribute("src");
    imageWrap.hidden = true;
  }

  vinEl.textContent = car.vin || "";
  modelEl.textContent = car.model || "";
  salesEl.textContent = car.sales || "";
  customerEl.textContent = car.customer || "";

  overlay.classList.remove("hidden");
  document.dispatchEvent(new CustomEvent("car:open", { detail: { id: car.id } }));
}

function closeCarOverlay() {
  overlay.classList.add("hidden");
  currentId = null;
  document.dispatchEvent(new CustomEvent("car:close"));
}

async function handleDelete() {
  const car = store.get(currentId);
  if (!car) return;
  if (!window.confirm(`Delete ${car.vin}? This can't be undone.`)) return;

  const id = car.id;
  closeCarOverlay();
  clearCarItems(id); // items live in localStorage, remove them with the car
  await store.remove(id); // also removes it from data/cars.json
}

closeBtn.addEventListener("click", closeCarOverlay);
deleteBtn.addEventListener("click", handleDelete);

overlay.addEventListener("click", (event) => {
  if (event.target === overlay) closeCarOverlay();
});

document.addEventListener("keydown", (event) => {
  // the order card sits on top: while it is open, Esc belongs to it
  const orderCardOpen = !document.getElementById("overlay").classList.contains("hidden");
  if (event.key === "Escape" && !orderCardOpen && !overlay.classList.contains("hidden")) {
    closeCarOverlay();
  }
});

export { openCarOverlay, closeCarOverlay };