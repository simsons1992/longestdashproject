// Firebase init for DealerZone. Paste the same config your orders dashboard
// uses. (If your dashboard already has a module exporting `db`, reuse it here
// and also export `storage` = getStorage(app) from the same app.)

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getStorage } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

const firebaseConfig = {
  apiKey: "AIzaSyDNDd-gdnD2TBmKiUWqPlb3NFS1h99eHcQ",
  authDomain: "longlastingdashboard.firebaseapp.com",
  projectId: "longlastingdashboard",
  storageBucket: "longlastingdashboard.firebasestorage.app",
  messagingSenderId: "382058126263",
  appId: "1:382058126263:web:2138a449eb8f12fa156632",
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const storage = getStorage(app);