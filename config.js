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
  // Where uploads go. Options: "dbimg" | "imgbb" | "cloudinary" | "firebase"
  //   "dbimg"  = free, photos AND videos (up to 75 MB each). Put your API key in the app:
  //              Settings (gear icon) > dbimg API key. No code needed. See GUIDE.md Step 6.
  //   "imgbb"  = free, photos only.   "firebase" = needs the Blaze plan (credit card).
  imageProvider: "dbimg",   // Memories + chat photos
  videoProvider: "dbimg",   // use "none" for photos only

  // Optional: you can put the dbimg key here instead of in the app's Settings
  dbimg: { apiKey: "" },

  // Only needed if you choose "imgbb"
  imgbb: {
    apiKey: "",
  },

  // Only needed if a provider above is "cloudinary"
  cloudinary: {
    cloudName: "",
    uploadPreset: "", // must be an UNSIGNED upload preset
  },

  // "firebase" for images or videos needs the Firebase Blaze plan (see GUIDE.md).

  // Optional: Web Push certificate key (Firebase console > Project settings >
  // Cloud Messaging > Web Push certificates > Generate key pair). Leave "" to skip.
  vapidKey: "",

  appName: "Us",
  maxVideoMB: 75,    // bigger videos are skipped (dbimg's limit is 75 MB)
  imageMaxPx: 2000,  // photos are shrunk to this size before upload (saves space)
};
