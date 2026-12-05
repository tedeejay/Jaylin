// ============================================================
//  config.js  —  the ONLY file you need to edit.
//  Paste your Firebase web-app config below (see GUIDE.md, Steps 2 and 8).
// ============================================================

export const firebaseConfig = {
  apiKey: "PASTE_YOUR_API_KEY",
  authDomain: "PASTE_YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "PASTE_YOUR_PROJECT_ID",
  storageBucket: "PASTE_YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "PASTE_SENDER_ID",
  appId: "PASTE_APP_ID",
};

export const APP = {
  // PHOTOS (Memories + chat images): "imgbb" | "firebase" | "cloudinary"
  //   "imgbb" is free, no credit card, works on the free Firebase Spark plan (GUIDE.md Step 6).
  imageProvider: "imgbb",

  // VIDEOS: imgbb can't host videos. Choose "none" (photos only), "cloudinary" or "firebase".
  videoProvider: "none",

  // Get a free key at https://api.imgbb.com  (log in to imgbb, then click "Get API key")
  imgbb: {
    apiKey: "PASTE_YOUR_IMGBB_API_KEY",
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
  maxVideoMB: 100,   // bigger videos are skipped
  imageMaxPx: 2000,  // photos are shrunk to this size before upload (saves space)
};
