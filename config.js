// ============================================================
//  config.js  —  the ONLY file you need to edit.
//  Paste your Firebase web-app config below (see GUIDE.md, Steps 2 and 8).
// ============================================================

export const firebaseConfig = {
  apiKey: "AIzaSyBwLwM98bPOurSjd3H4aRFVYpajiuBdGc8",
  authDomain: "jay-dee-89f72.firebaseapp.com",
  projectId: "jay-dee-89f72",
  storageBucket: "jay-dee-89f72.firebasestorage.app",
  messagingSenderId: "221843851378",
  appId: "1:221843851378:web:dcee86bcb8aa0201101aeb",
};

export const APP = {
  // Where uploads go. Options: "imgbb" | "cloudinary" | "dbimg" | "firebase" | "none"
  //   Photos AND videos: "cloudinary" (free, no card, works from the browser)
  //   Alternatives: photos "imgbb"; videos "none" (photos only)
  // You paste the keys INSIDE the app: Settings (gear icon). No code needed. See GUIDE.md Step 6.
  imageProvider: "cloudinary",
  videoProvider: "cloudinary",

  // Optional: you can put keys here instead of in the app's Settings (but this file is public on GitHub)
  imgbb: { apiKey: "" },
  cloudinary: { cloudName: "", uploadPreset: "" },
  dbimg: { apiKey: "" },   // dbimg.app blocks uploads from websites (CORS), so it isn't recommended

  // Optional: Web Push certificate key (Firebase console > Project settings >
  // Cloud Messaging > Web Push certificates > Generate key pair). Leave "" to skip.
  vapidKey: "",

  // Password for the Manage memories / Deleted admin panel (change it any time).
  // NOTE: this file is public on GitHub, so treat it as a polite lock, not real security.
  adminPassword: "jay",

  // Optional: a TURN relay helps calls connect on mobile data (free plans exist, e.g. metered.ca "Open Relay").
  // Leave urls empty to skip. Example: urls: ["turn:global.relay.metered.ca:80"], username: "...", credential: "..."
  turn: { urls: [], username: "", credential: "" },

  appName: "Us",
  maxVideoMB: 100,   // bigger videos are skipped
  imageMaxPx: 2000,  // photos are shrunk to this size before upload (saves space)
};
