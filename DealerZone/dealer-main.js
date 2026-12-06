// Entry point: wires the modules together and loads cars from the server.

import { store } from "./dealer-store.js";
import { initCarList, showError } from "./dealer-cars.js";
import { initCreate } from "./dealer-create.js";
import "./dealer-overlay.js";
import "./dealer-items.js";

initCarList();
initCreate();

store.load().catch((err) => {
  console.error("Could not load cars:", err);
  showError("Can't connect to Firebase. Check dealer-firebase.js and your Firestore rules.");
});