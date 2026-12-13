// DealerZone <-> Orders sync: the wallet button opens a new order card linked
// to the open car, and the car overlay lists the orders linked to it.

import { initCard, openCard } from "../ui-card.js";
import { loadAllOrders } from "../storage.js";
import { showToast } from "../toast.js";
import { store } from "./dealer-store.js";
import { openCarOverlay } from "./dealer-overlay.js";
import { setOrderRows } from "./dealer-items.js";

const addOrderBtn = document.getElementById("car-add-order");

let currentCarId = null;

// Framed by another page (car-frame.js): show only the car card and report back.
const isEmbedded =
  window.parent !== window && new URLSearchParams(location.search).has("embed");

function tellParent(type) {
  if (isEmbedded) window.parent.postMessage({ type: `car-frame:${type}` }, location.origin);
}

if (isEmbedded) {
  document.documentElement.classList.add("embed");
  window.addEventListener("message", (event) => {
    if (event.source !== window.parent || event.origin !== location.origin) return;
    if (event.data?.type === "car-frame:open") openCarById(event.data.id);
  });
}

async function refreshOrders() {
  const carId = currentCarId;
  if (!carId) return;
  const orders = await loadAllOrders();
  if (carId !== currentCarId) return; // another car was opened meanwhile
  const linked = orders
    .filter((order) => order.car?.id === carId)
    .sort((a, b) => a.createdAt - b.createdAt);
  setOrderRows(linked, (order) => openCard(order));
}

function openCarById(id) {
  const car = store.get(id);
  if (car) openCarOverlay(car);
  else {
    showToast("Car not found", { type: "error" });
    setTimeout(() => tellParent("close"), 1800); // let the toast be read
    tellParent("ready");
  }
}

initCard(refreshOrders); // runs after every order save / delete

addOrderBtn.addEventListener("click", () => {
  const car = store.get(currentCarId);
  if (car) openCard(null, car);
});

document.addEventListener("car:open", (event) => {
  currentCarId = event.detail.id;
  refreshOrders();
  tellParent("ready");
});

document.addEventListener("car:close", () => {
  currentCarId = null;
  tellParent("close");
});

// The car shortcut inside the order card.
document.addEventListener("order-card:open-car", (event) => {
  event.preventDefault();
  openCarById(event.detail.id);
});

export { openCarById, tellParent };
