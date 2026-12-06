// Single source of truth for cars, backed by Firestore (collection "cars",
// document id = VIN). Keeps a live copy in memory via onSnapshot and notifies
// subscribers (car list, items panel) on every change — including changes made
// by colleagues on other machines. Local writes show up instantly (Firestore's
// local cache) and roll back by themselves if the server rejects them.
//
// Car pictures are NOT stored in Firebase: they are files in the project
// (inventory/cars/), and a car only keeps the path text.
//
// car = { id (= VIN), vin, model, sales, customer, image (path), items: [{ id, name }], createdAt }

import { db } from "./dealer-firebase.js";
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  orderBy,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const carsRef = collection(db, "cars");

let cars = [];
const listeners = new Set();

function notify() {
  for (const fn of listeners) fn();
}

// "inventory/cars/c174-cla.jpg" -> URL-safe version (spaces etc. in file names)
export function imageUrl(path) {
  return path.split("/").map(encodeURIComponent).join("/");
}

export function basename(path) {
  return path.split("/").pop();
}

export const store = {
  all() {
    return cars;
  },

  get(id) {
    return cars.find((car) => car.id === id) || null;
  },

  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  // Starts the live listener. Resolves after the first snapshot, rejects if
  // Firestore can't be reached / read.
  load() {
    return new Promise((resolve, reject) => {
      let first = true;
      onSnapshot(
        query(carsRef, orderBy("createdAt")),
        (snapshot) => {
          cars = snapshot.docs.map((d) => ({
            id: d.id,
            ...d.data(),
            items: d.data().items || [],
          }));
          notify();
          if (first) {
            first = false;
            resolve();
          }
        },
        (err) => {
          if (first) {
            first = false;
            reject(err);
          } else {
            console.error("Cars listener error:", err);
          }
        }
      );
    });
  },

  // Throws on failure — the create form shows the message.
  async add(data) {
    const vin = data.vin.trim().toUpperCase();
    const carRef = doc(carsRef, vin);

    if ((await getDoc(carRef)).exists()) throw new Error("duplicate");

    await setDoc(carRef, {
      vin,
      model: data.model,
      sales: data.sales || "",
      customer: data.customer || "",
      image: data.image || null,
      items: [],
      createdAt: new Date().toISOString(),
    });
  },

  async update(id, patch) {
    try {
      await updateDoc(doc(carsRef, id), {
        ...patch,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      console.error("Save failed:", err);
      window.alert("Save failed — check your connection.");
    }
  },

  async remove(id) {
    try {
      await deleteDoc(doc(carsRef, id));
    } catch (err) {
      console.error("Delete failed:", err);
      window.alert("Delete failed — check your connection.");
    }
  },

  // Pictures already used by existing cars: [{ path, models: ["GLC 400 4M EQ", ...] }].
  // The New car form suggests these, so a picture is chosen once per model
  // and then reused by name.
  usedImages() {
    const byPath = new Map();
    for (const car of cars) {
      if (!car.image) continue;
      const entry = byPath.get(car.image) || { path: car.image, models: new Set() };
      if (car.model) entry.models.add(car.model);
      byPath.set(car.image, entry);
    }
    return [...byPath.values()].map((e) => ({ path: e.path, models: [...e.models] }));
  },
};