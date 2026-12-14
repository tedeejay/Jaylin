// OPTIONAL — real push notifications when the app is closed.
// Needs the Firebase Blaze plan (see GUIDE.md, section "Optional: push when the app is closed").
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");
admin.initializeApp();

async function notifyOther(fromUid, title, body, tag) {
  const users = await admin.firestore().collection("users").get();
  const tokens = [];
  users.forEach((d) => {
    if (d.id !== fromUid) tokens.push(...(d.data().fcmTokens || []));
  });
  if (!tokens.length) return;
  // data-only message: the app's service worker shows the notification
  await admin.messaging().sendEachForMulticast({
    tokens,
    data: { title, body: String(body).slice(0, 140), tag, url: "./" },
  });
}

exports.onChat = onDocumentCreated("chat/{id}", (e) => {
  const m = e.data.data();
  return notifyOther(m.from, "💬 New message", m.text || "📷 Photo", "chat");
});

exports.onPing = onDocumentCreated("pings/{id}", (e) => {
  const p = e.data.data();
  return notifyOther(p.from, "💜 Thinking of you", "Someone is thinking of you", "ping");
});

exports.onLetter = onDocumentCreated("letters/{id}", (e) => {
  const l = e.data.data();
  const sealed = l.unlockAt && l.unlockAt.toDate() > new Date();
  return notifyOther(l.from, "💌 A letter for you", sealed ? "It's sealed… for now." : "Open it when you're ready.", "letter");
});
