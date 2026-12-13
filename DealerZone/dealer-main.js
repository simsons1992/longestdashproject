// Entry point: wires the modules together and loads cars from the server.

import { store } from "./dealer-store.js";
import { initCarList, showError } from "./dealer-cars.js";
import { initCreate } from "./dealer-create.js";
import "./dealer-overlay.js";
import "./dealer-items.js";
import { openCarById, tellParent } from "./dealer-orders.js";

initCarList();
initCreate();

store.load().then(() => {
  // arriving from the Orders page: index.html?car=<VIN>
  const carId = new URLSearchParams(location.search).get("car");
  if (!carId) return;
  history.replaceState(null, "", location.pathname);
  openCarById(carId);
}).catch((err) => {
  console.error("Could not load cars:", err);
  tellParent("close");
  showError("Can't connect to Firebase. Check dealer-firebase.js and your Firestore rules.");
});