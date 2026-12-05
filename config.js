// ============================================================
//  config.js  —  the ONLY file you need to edit.
//  Paste your Firebase web-app config below (see GUIDE.md, Steps 2 and 8).
// ============================================================

export const firebaseConfig = {
  apiKey: "AIzaSyBMj4L9RqZo0H5R3-63O-vjmo22Z1ILKsw",
  authDomain: "jaydee-d52d3.firebaseapp.com",
  projectId: "jaydee-d52d3",
  storageBucket: "jaydee-d52d3.firebasestorage.app",
  messagingSenderId: "101245142424",
  appId: "1:101245142424:web:681af998a012cb308ad7ed",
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
