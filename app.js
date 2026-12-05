/* =====================================================================
   Us — a private app for two.  Plain JS (ES modules), Firebase via CDN.
   Sections: setup · helpers · auth · home · settings · chat
   (dates · letters · games · memories · push · boot are further down)
   ===================================================================== */
import { firebaseConfig, APP } from "./config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut, sendPasswordResetEmail,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import {
  initializeFirestore, getFirestore, persistentLocalCache, persistentMultipleTabManager,
  collection, doc, getDoc, setDoc, addDoc, updateDoc, deleteDoc, deleteField, onSnapshot,
  query, orderBy, limit, serverTimestamp, Timestamp, arrayUnion, runTransaction, writeBatch,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import {
  getStorage, ref as sref, uploadBytesResumable, getDownloadURL, deleteObject,
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-storage.js";

/* ---------- Firebase init ---------- */
const configured = firebaseConfig.apiKey && !String(firebaseConfig.apiKey).includes("PASTE");
let app, auth, db, storage;
if (configured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch (e) {
    db = getFirestore(app);
  }
  if (APP.imageProvider === "firebase" || APP.videoProvider === "firebase") storage = getStorage(app);
}

/* ---------- tiny helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseYmd = (s) => { const [y, m, d] = s.slice(0, 10).split("-").map(Number); return new Date(y, m - 1, d); };
const toLocalDate = (s) => (s.length <= 10 ? parseYmd(s) : new Date(s));
const ts = (v) => (v && v.toDate ? v.toDate() : v instanceof Date ? v : v ? new Date(v) : null);
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const sameDay = (a, b) => ymd(a) === ymd(b);
const fmtTime = (d) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const fmtDate = (d) => d.toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" });
const fmtLong = (d) => d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const haptic = (ms = 12) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (_) {} };
const hashStr = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
const dayLabel = (d) => {
  const t = startOfDay(new Date());
  const diff = Math.round((t - startOfDay(d)) / 864e5);
  return diff === 0 ? "Today" : diff === 1 ? "Yesterday" : fmtDate(d);
};
const ago = (d) => {
  if (!d) return "";
  const s = Math.max(0, (Date.now() - d.getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  const days = Math.floor(s / 86400);
  return days === 1 ? "yesterday" : `${days}d ago`;
};
const ymdDiff = (from, to) => {
  let y = to.getFullYear() - from.getFullYear(), m = to.getMonth() - from.getMonth(), d = to.getDate() - from.getDate();
  if (d < 0) { m--; d += new Date(to.getFullYear(), to.getMonth(), 0).getDate(); }
  if (m < 0) { y--; m += 12; }
  return { y, m, d };
};
const linkify = (escaped) =>
  escaped.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');

function toast(msg, ms = 2600) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  $("#toast-root").append(t);
  requestAnimationFrame(() => t.classList.add("in"));
  setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 300); }, ms);
}

function burstHearts(n = 14) {
  const fx = $("#fx");
  const set = ["💜", "💗", "✨", "💖", "🤍", "💞"];
  for (let i = 0; i < n; i++) {
    const s = document.createElement("span");
    s.className = "fx-heart";
    s.textContent = set[i % set.length];
    s.style.left = 8 + Math.random() * 84 + "vw";
    s.style.animationDelay = Math.random() * 0.6 + "s";
    s.style.fontSize = 18 + Math.random() * 24 + "px";
    fx.append(s);
    setTimeout(() => s.remove(), 3600);
  }
}

/* Bottom sheet (modal) */
function openSheet(title, bodyHTML, mount, opts = {}) {
  const wrap = document.createElement("div");
  wrap.className = "sheet-wrap" + (opts.compact ? " compact" : "");
  wrap.innerHTML = `<div class="sheet-backdrop"></div>
    <div class="sheet" role="dialog" aria-label="${esc(title)}">
      <div class="sheet-grab"></div>
      ${title ? `<h3 class="sheet-title">${esc(title)}</h3>` : ""}
      <div class="sheet-body">${bodyHTML}</div>
    </div>`;
  $("#sheet-root").append(wrap);
  requestAnimationFrame(() => wrap.classList.add("open"));
  const close = () => { wrap.classList.remove("open"); setTimeout(() => wrap.remove(), 260); opts.onClose && opts.onClose(); };
  wrap._close = close;
  if (opts.locked) wrap.dataset.locked = "1";
  if (!opts.locked) $(".sheet-backdrop", wrap).addEventListener("click", close);
  mount && mount(wrap, close);
  return close;
}

/* Re-render scheduler (batches many snapshot callbacks into one paint) */
const RENDER = {};
const dirty = new Set();
let rafPending = 0;
function invalidate(...tabs) {
  tabs.forEach((t) => dirty.add(t));
  if (rafPending) return;
  rafPending = requestAnimationFrame(() => {
    rafPending = 0;
    const list = [...dirty]; dirty.clear();
    list.forEach((t) => { if (t === S.tab && RENDER[t]) RENDER[t](); });
    if (list.includes("memories") && ADM.el) renderAdmin();
    updateBadges();
  });
}

/* ---------- state ---------- */
const S = {
  me: null, users: {}, partner: null,
  settings: {}, msgs: [], countdowns: [], bucket: [], memories: [], memoriesDeleted: [], letters: [], pings: [], games: {},
  tab: localStorage.getItem("tab") || "home",
  replyTo: null,
  datesTab: "counts", letterTab: "inbox", memView: "grid", memFilter: "all",
  game: localStorage.getItem("game") || "ttt",
};
const unsubs = [];
let timers = [];
const imgbbKey = () => (S.settings && S.settings.imgbbKey) || (APP.imgbb && APP.imgbb.apiKey) || "";
const cloudCfg = () => ({
  cloudName: (S.settings && S.settings.cloudName) || (APP.cloudinary && APP.cloudinary.cloudName) || "",
  uploadPreset: (S.settings && S.settings.cloudPreset) || (APP.cloudinary && APP.cloudinary.uploadPreset) || "",
});
const dbimgKey = () => (S.settings && S.settings.dbimgKey) || (APP.dbimg && APP.dbimg.apiKey) || "";
const myName = () => S.users[S.me?.uid]?.name || "You";
const pName = () => S.partner?.name || "Your love";
const nm = (uid) => (uid === S.me.uid ? myName() : pName());
const sub = (q, fn) => unsubs.push(onSnapshot(q, fn, (err) => { console.error(err); if (err.code === "permission-denied") toast("Permission denied — check your security rules."); }));
const upUser = (data, uid = S.me.uid) => setDoc(doc(db, "users", uid), data, { merge: true });
const upSettings = (data) => setDoc(doc(db, "couple", "settings"), data, { merge: true });

function computePartner() {
  const e = Object.entries(S.users).find(([id]) => id !== S.me.uid);
  S.partner = e ? { id: e[0], ...e[1] } : null;
}

/* ---------- theme ---------- */
function applyTheme(t) {
  document.documentElement.setAttribute("data-theme", t);
  try { localStorage.setItem("theme", t); } catch (_) {}
  $('meta[name="theme-color"]').setAttribute("content", t === "dark" ? "#15131f" : "#fbf9fd");
}
$("#themeBtn").addEventListener("click", () => {
  applyTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  haptic(8);
});

/* ---------- global click delegation ---------- */
const actions = {};
document.addEventListener("click", (e) => {
  const t = e.target.closest("[data-act]");
  if (!t) return;
  const fn = actions[t.dataset.act];
  if (fn) fn(t, e);
});

/* ---------- auth ---------- */
function show(which) {
  $("#splash").classList.add("hide");
  $("#login").hidden = which !== "login";
  $("#app").hidden = which !== "app";
}
const loginError = (m) => { $("#loginError").textContent = m || ""; };

$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!configured) return;
  loginError("");
  const btn = $("#loginBtn");
  btn.disabled = true; btn.textContent = "Logging in…";
  try {
    await signInWithEmailAndPassword(auth, $("#loginEmail").value.trim(), $("#loginPass").value);
  } catch (err) {
    const map = {
      "auth/invalid-credential": "Wrong email or password.",
      "auth/wrong-password": "Wrong email or password.",
      "auth/user-not-found": "Wrong email or password.",
      "auth/too-many-requests": "Too many tries. Wait a bit and try again.",
      "auth/network-request-failed": "No connection. Check your internet.",
    };
    loginError(map[err.code] || "Couldn't log in. " + (err.code || ""));
  } finally {
    btn.disabled = false; btn.textContent = "Log in";
  }
});
$("#forgotBtn").addEventListener("click", async () => {
  const email = $("#loginEmail").value.trim();
  if (!email) return loginError("Type your email first, then tap this again.");
  try { await sendPasswordResetEmail(auth, email); loginError(""); toast("Reset link sent — check your email 💌", 4000); }
  catch (err) { loginError("Couldn't send the reset email."); }
});

function teardown() {
  if (ADM.el) closeAdmin();
  unsubs.splice(0).forEach((u) => { try { u(); } catch (_) {} });
  timers.forEach(clearInterval); timers = [];
  S.users = {}; S.partner = null; S.msgs = []; S.memories = []; S.memoriesDeleted = []; S.letters = [];
  S.countdowns = []; S.bucket = []; S.pings = []; S.games = {}; S.settings = {};
}

async function onUser(user) {
  if (!user) { teardown(); show("login"); return; }
  S.me = { uid: user.uid, email: user.email };
  try {
    const snap = await getDoc(doc(db, "users", user.uid));
    S.users[user.uid] = snap.exists() ? snap.data() : {};
    if (!S.users[user.uid].name) await askName();
  } catch (e) {
    if (e.code === "permission-denied") {
      await signOut(auth);
      loginError("This account isn't allowed. Check the two emails in your security rules.");
      return;
    }
    console.error(e);
  }
  startApp();
}

function askName() {
  return new Promise((resolve) => {
    openSheet("Welcome 💜", `
      <p class="muted">What should we call you?</p>
      <label class="field"><span>Your name</span><input id="nameIn" type="text" maxlength="24" placeholder="e.g. Alex" autofocus /></label>
      <button class="btn primary block" id="nameSave">Continue</button>`,
      (w, close) => {
        const go = async () => {
          const name = $("#nameIn", w).value.trim();
          if (!name) return;
          await upUser({ name, email: S.me.email, createdAt: serverTimestamp() });
          S.users[S.me.uid] = { ...(S.users[S.me.uid] || {}), name };
          close(); resolve();
        };
        $("#nameSave", w).onclick = go;
        $("#nameIn", w).addEventListener("keydown", (e) => e.key === "Enter" && go());
      }, { locked: true });
  });
}

/* ---------- start app: tabs + subscriptions ---------- */
let primed = { msgs: false, pings: false };
let usersSig = "";
function startApp() {
  show("app");
  primed = { msgs: false, pings: false };

  sub(collection(db, "users"), (snap) => {
    snap.docs.forEach((d) => { S.users[d.id] = d.data({ serverTimestamps: "estimate" }); });
    computePartner();
    renderChatHead();
    const sig = JSON.stringify(Object.entries(S.users).map(([id, u]) => [id, u.name, u.birthday, u.mood && u.mood.emoji, u.mood && u.mood.note, u.mood && u.mood.at && +ts(u.mood.at)]));
    if (sig !== usersSig) { usersSig = sig; invalidate("home", "dates", "games", "letters", "chat"); }
  });
  sub(doc(db, "couple", "settings"), (d) => { S.settings = d.exists() ? d.data() : {}; invalidate("home", "dates"); });
  sub(collection(db, "countdowns"), (snap) => { S.countdowns = snap.docs.map((d) => ({ id: d.id, ...d.data() })); invalidate("home", "dates"); });
  sub(collection(db, "bucket"), (snap) => {
    S.bucket = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }))
      .sort((a, b) => (ts(a.createdAt) || 0) - (ts(b.createdAt) || 0));
    invalidate("dates");
  });
  sub(collection(db, "memories"), (snap) => {
    const all = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }))
      .sort((a, b) => (b.date || "").localeCompare(a.date || "") || (ts(b.createdAt) || 0) - (ts(a.createdAt) || 0));
    S.memories = all.filter((m) => !m.deleted);
    S.memoriesDeleted = all.filter((m) => m.deleted);
    invalidate("home", "memories");
  });
  sub(collection(db, "letters"), (snap) => {
    S.letters = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }))
      .sort((a, b) => (ts(b.createdAt) || 0) - (ts(a.createdAt) || 0));
    invalidate("letters");
  });
  sub(collection(db, "games"), (snap) => {
    const before = S.games;
    S.games = {};
    snap.docs.forEach((d) => { S.games[d.id] = d.data(); });
    gameNotify(before, S.games);
    invalidate("games");
  });
  sub(query(collection(db, "pings"), orderBy("createdAt", "desc"), limit(40)), (snap) => {
    S.pings = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }));
    if (primed.pings) {
      snap.docChanges().forEach((c) => {
        if (c.type !== "added") return;
        const p = c.doc.data({ serverTimestamps: "estimate" });
        if (p.from !== S.me.uid && Date.now() - (ts(p.createdAt) || 0) < 90000) {
          burstHearts(18); haptic([20, 40, 20]);
          toast(`💜 ${pName()} is thinking of you`, 4000);
          localNotify("💜 Thinking of you", `${pName()} sent you a little heart`, "ping");
        }
      });
    }
    primed.pings = true;
    invalidate("home");
  });
  sub(query(collection(db, "chat"), orderBy("createdAt", "desc"), limit(150)), (snap) => {
    S.msgs = snap.docs.map((d) => {
      const x = d.data({ serverTimestamps: "estimate" });
      return { id: d.id, ...x, createdAt: ts(x.createdAt) || new Date(), pending: d.metadata.hasPendingWrites };
    }).reverse();
    if (primed.msgs) {
      snap.docChanges().forEach((c) => {
        if (c.type !== "added" || c.doc.metadata.hasPendingWrites) return;
        const x = c.doc.data();
        if (x.from !== S.me.uid && (document.hidden || S.tab !== "chat")) {
          localNotify(pName(), x.text || "📷 Photo", "chat");
        }
      });
    }
    primed.msgs = true;
    invalidate("chat");
    if (S.tab === "chat") markRead();
  });

  // heartbeat (last seen) — light on writes: every 3 min while visible
  const beat = () => { if (!document.hidden) upUser({ lastSeen: serverTimestamp() }).catch(() => {}); };
  beat();
  timers.push(setInterval(beat, 180000));
  timers.push(setInterval(tick, 1000));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { beat(); if (S.tab === "chat") markRead(); } });

  setTab(S.tab);
  setupPushIfGranted();
}

/* ---------- tabs ---------- */
const tabStack = [];
function setTab(t, back) {
  if (!back && S.tab && S.tab !== t) { tabStack.push(S.tab); if (tabStack.length > 20) tabStack.shift(); }
  S.tab = t;
  try { localStorage.setItem("tab", t); } catch (_) {}
  $$(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + t));
  $$(".tab").forEach((b) => b.classList.toggle("active", b.dataset.tab === t));
  $("#pageTitle").textContent = $("#view-" + t).dataset.title;
  document.body.dataset.tab = t;
  RENDER[t] && RENDER[t]();
  if (t === "chat") { scrollChat(true); markRead(); }
  updateBadges();
}
$("#tabbar").addEventListener("click", (e) => {
  const b = e.target.closest(".tab");
  if (!b) return;
  haptic(6);
  setTab(b.dataset.tab);
});

function updateBadges() {
  if (!S.me) return;
  const unread = S.msgs.filter((m) => !m.deleted && m.from !== S.me.uid && !(m.readBy || []).includes(S.me.uid)).length;
  const cb = $("#chatBadge");
  cb.hidden = !(unread && S.tab !== "chat");
  cb.textContent = unread > 9 ? "9+" : unread;
  const now = new Date();
  const lettersReady = S.letters.filter((l) => l.to === S.me.uid && !l.openedAt && !(ts(l.unlockAt) > now) && !l.openWhen).length;
  const lb = $("#letterBadge");
  lb.hidden = !lettersReady; lb.textContent = lettersReady;
  const gb = $("#gameBadge");
  gb.hidden = !(myTurnAny() && S.tab !== "games");
  gb.textContent = "•";
  try { navigator.setAppBadge && (unread ? navigator.setAppBadge(unread) : navigator.clearAppBadge()); } catch (_) {}
}

/* ---------- local notifications (app open/backgrounded) ---------- */
/* ---- Free phone alerts through ntfy.sh (works when the app is closed) ----
   Each person subscribes (in the ntfy app) to their own topic: <shared code>-<their id>. */
const ntfyTopicFor = (uid) => S.settings && S.settings.ntfyBase && uid ? `${S.settings.ntfyBase}-${String(uid).slice(0, 8).toLowerCase()}` : "";
function ntfySend(title, message) {
  try {
    if (!S.partner) return;
    const topic = ntfyTopicFor(S.partner.id);
    if (!topic) return;
    fetch("https://ntfy.sh/", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ topic, title, message: String(message).slice(0, 140), click: location.origin + location.pathname, tags: ["purple_heart"] }),
      keepalive: true,
    }).catch(() => {});
  } catch (_) {}
}
async function localNotify(title, body, tag) {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    if (!document.hidden) return;
    const reg = await navigator.serviceWorker.ready;
    reg.showNotification(title, { body, tag, icon: "icons/icon-192.png", badge: "icons/icon-192.png", data: { url: "./" } });
  } catch (_) {}
}

/* =====================================================================
   HOME
   ===================================================================== */
const MOODS = [
  ["😍", "In love"], ["😊", "Happy"], ["🥰", "Cuddly"], ["😌", "Calm"], ["😴", "Sleepy"],
  ["🥺", "Missing you"], ["😔", "Down"], ["😤", "Stressed"], ["🤒", "Unwell"],
];

function upcomingItems() { return countdownItems().filter((i) => i.upcoming); }

RENDER.home = function renderHome() {
  const el = $("#view-home");
  const s = S.settings, p = S.partner;
  const now = new Date();
  const hr = now.getHours();
  const greet = hr < 5 ? "Still up" : hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";

  // days together
  let together = `<button class="link" data-act="openSettings">Set the day you got together 💞</button>`;
  if (s.startDate) {
    const start = parseYmd(s.startDate);
    const days = Math.max(0, Math.round((startOfDay(now) - start) / 864e5));
    const d = ymdDiff(start, startOfDay(now));
    const parts = [d.y && `${d.y} yr${d.y > 1 ? "s" : ""}`, d.m && `${d.m} mo`, `${d.d} d`].filter(Boolean).join(" · ");
    together = `<div class="together-num">${days.toLocaleString()}</div>
      <div class="together-label">days together</div>
      <div class="together-sub">${parts} · since ${fmtDate(start)}</div>`;
  }

  // photo of the day
  const imgs = S.memories.filter((m) => m.type === "image");
  let potd = `<div class="potd empty" data-act="goto" data-tab="memories"><div><div class="big">📷</div><p>Add photos in Memories and one will show up here every day.</p></div></div>`;
  if (imgs.length) {
    const m = imgs[hashStr(ymd(now)) % imgs.length];
    potd = `<div class="potd" data-act="openMemory" data-id="${m.id}">
      <img src="${esc(m.url)}" alt="Photo of the day" />
      <div class="potd-cap"><small>Photo of the day</small><b>${esc(m.caption || fmtDate(parseYmd(m.date || ymd(now))))}</b></div></div>`;
  }

  // mood
  const mm = S.users[S.me.uid]?.mood, pm = p?.mood;
  const moodCard = (name, m, mine) => `
    <div class="mood ${mine ? "mine" : ""}" ${mine ? 'data-act="openMood"' : ""}>
      <div class="mood-emoji">${m?.emoji || (mine ? "➕" : "…")}</div>
      <div class="mood-name">${esc(mine ? "You" : name)}</div>
      <div class="mood-text">${m ? esc(m.label || "") + (m.note ? ` · ${esc(m.note)}` : "") : mine ? "How are you feeling?" : "No check-in yet"}</div>
      ${m?.at ? `<small>${ago(ts(m.at))}</small>` : ""}
    </div>`;

  // thinking of you
  const today = startOfDay(now);
  const sentMe = S.pings.filter((x) => x.from === S.me.uid && ts(x.createdAt) >= today).length;
  const sentThem = S.pings.filter((x) => x.from !== S.me.uid && ts(x.createdAt) >= today).length;

  // next meet
  const nm_ = s.nextMeet && s.nextMeet.date ? s.nextMeet : null;
  const meetTarget = nm_ ? toLocalDate(nm_.date) : null;
  const meetBlock = nm_ && meetTarget > startOfDay(now)
    ? `<div class="cd" data-target="${+meetTarget}" data-today="${sameDay(meetTarget, now) ? 1 : 0}"></div>
       <small class="muted">${esc(nm_.label || "Next time we meet")} · ${fmtLong(meetTarget)}</small>`
    : `<p class="muted">${nm_ ? "You're together now 🤍" : "Set a date for the next time you see each other."}</p>`;

  // next special date
  const next = upcomingItems().find((i) => i.kind !== "meet");
  const nextBlock = next
    ? `<div class="mini-row" data-act="goto" data-tab="dates"><span class="mini-emoji">${next.emoji}</span><div><b>${esc(next.title)}</b><small>${fmtDate(next.target)}${next.sub ? " · " + esc(next.sub) : ""}</small></div><span class="mini-cd" data-target="${+next.target}" data-inline="1" data-today="${sameDay(next.target, now) ? 1 : 0}"></span></div>`
    : "";

  // on this day
  const md = ymd(now).slice(5);
  const thr = S.memories.filter((m) => (m.date || "").slice(5) === md && (m.date || "").slice(0, 4) < String(now.getFullYear()));
  const throwback = thr.length
    ? `<div class="card throwback"><div class="card-title">On this day ✨</div>
        <div class="tb-row">${thr.slice(0, 4).map((m) => {
          const yrs = now.getFullYear() - Number(m.date.slice(0, 4));
          return `<div class="tb" data-act="openMemory" data-id="${m.id}">${m.type === "video" ? `<video muted playsinline preload="metadata" src="${esc(m.url)}#t=0.1"></video>` : `<img loading="lazy" src="${esc(m.url)}" alt="">`}<span>${yrs} yr${yrs > 1 ? "s" : ""} ago</span></div>`;
        }).join("")}</div></div>`
    : "";

  el.innerHTML = `
    <div class="hero card">
      <div class="hero-greet">${greet}, <b>${esc(myName())}</b> 💜</div>
      ${together}
    </div>
    ${potd}
    <div class="card ping-card">
      <div class="card-title">Thinking of you</div>
      <button class="ping-btn" data-act="sendPing" aria-label="Send a thinking-of-you tap">
        <span class="ping-heart">♥</span>
        <span>Tap to tell ${esc(pName())}</span>
      </button>
      <small class="muted">Today: you sent ${sentMe} · ${esc(pName())} sent ${sentThem}</small>
    </div>
    <div class="card">
      <div class="card-title">Mood check-in</div>
      <div class="mood-row">${moodCard(myName(), mm, true)}${moodCard(pName(), pm, false)}</div>
    </div>
    <div class="card meet-card">
      <div class="card-title">Until we meet again <button class="link small" data-act="editMeet">${nm_ ? "Edit" : "Set"}</button></div>
      ${meetBlock}
    </div>
    ${nextBlock ? `<div class="card"><div class="card-title">Coming up</div>${nextBlock}</div>` : ""}
    ${throwback}
    <div class="spacer"></div>`;
  tick();
};

actions.goto = (t) => setTab(t.dataset.tab);

actions.sendPing = async (btn) => {
  if (!S.partner) return toast("Waiting for your love to log in once 💜");
  btn.classList.remove("pop"); void btn.offsetWidth; btn.classList.add("pop");
  burstHearts(10); haptic([15, 30, 15]);
  try { await addDoc(collection(db, "pings"), { from: S.me.uid, createdAt: serverTimestamp() }); ntfySend("💜 Thinking of you", `${myName()} sent you a little heart`); }
  catch (e) { toast("Couldn't send. Check your connection."); }
};

actions.openMood = () => {
  const cur = S.users[S.me.uid]?.mood || {};
  openSheet("How are you feeling?", `
    <div class="mood-grid">${MOODS.map(([e, l]) => `<button class="mood-pick ${cur.emoji === e ? "sel" : ""}" data-e="${e}" data-l="${l}"><span>${e}</span><small>${l}</small></button>`).join("")}</div>
    <label class="field"><span>Add a note (optional)</span><input id="moodNote" maxlength="60" placeholder="long day, but thinking of you" value="${esc(cur.note || "")}"></label>
    <button class="btn primary block" id="moodSave">Save</button>`,
    (w, close) => {
      let sel = cur.emoji ? [cur.emoji, cur.label] : null;
      $$(".mood-pick", w).forEach((b) => b.onclick = () => {
        $$(".mood-pick", w).forEach((x) => x.classList.remove("sel")); b.classList.add("sel"); sel = [b.dataset.e, b.dataset.l]; haptic(6);
      });
      $("#moodSave", w).onclick = async () => {
        if (!sel) return toast("Pick a mood first");
        await upUser({ mood: { emoji: sel[0], label: sel[1], note: $("#moodNote", w).value.trim(), at: serverTimestamp() } });
        close();
      };
    });
};

actions.editMeet = () => {
  const cur = S.settings.nextMeet || {};
  openSheet("Next time we meet", `
    <label class="field"><span>Label</span><input id="meetLabel" maxlength="40" placeholder="Next time we meet" value="${esc(cur.label || "")}"></label>
    <label class="field"><span>Date &amp; time</span><input id="meetDate" type="datetime-local" value="${esc(cur.date && cur.date.length > 10 ? cur.date : cur.date ? cur.date + "T09:00" : "")}"></label>
    <div class="row gap"><button class="btn ghost" id="meetClear">Clear</button><button class="btn primary grow" id="meetSave">Save</button></div>`,
    (w, close) => {
      $("#meetSave", w).onclick = async () => {
        const date = $("#meetDate", w).value;
        if (!date) return toast("Pick a date");
        await upSettings({ nextMeet: { date, label: $("#meetLabel", w).value.trim() } }); close();
      };
      $("#meetClear", w).onclick = async () => { await upSettings({ nextMeet: deleteField() }); close(); };
    });
};

/* =====================================================================
   SETTINGS
   ===================================================================== */
let deferredInstall = null;
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); deferredInstall = e; });

actions.openSettings = () => {
  if (!S.me) return;
  const uses = (p) => APP.imageProvider === p || APP.videoProvider === p;
  const p = S.partner;
  const isiOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const notifState = "Notification" in window ? Notification.permission : "unsupported";
  openSheet("Settings", `
    <label class="field"><span>Your name</span><input id="sName" maxlength="24" value="${esc(myName())}"></label>
    <div class="row gap">
      <label class="field grow"><span>Your birthday</span><input id="sMyB" type="date" value="${esc(S.users[S.me.uid]?.birthday || "")}"></label>
      ${p ? `<label class="field grow"><span>${esc(pName())}'s birthday</span><input id="sPB" type="date" value="${esc(p.birthday || "")}"></label>` : ""}
    </div>
    <label class="field"><span>Together since (our anniversary)</span><input id="sStart" type="date" value="${esc(S.settings.startDate || "")}"></label>
    ${APP.imageProvider === "dbimg" || APP.videoProvider === "dbimg" ? `<label class="field"><span>dbimg API key (for photo &amp; video uploads)</span><input id="sDbimg" type="password" autocomplete="off" placeholder="dbimg_…" value="${esc(S.settings.dbimgKey || "")}"></label>` : ""}
    ${uses("imgbb") ? `<label class="field"><span>imgbb API key (photos)</span><input id="sImgbb" type="password" autocomplete="off" placeholder="paste key" value="${esc(S.settings.imgbbKey || "")}"></label>` : ""}
    ${uses("cloudinary") ? `<div class="row gap"><label class="field grow"><span>Cloudinary cloud name</span><input id="sCloud" autocomplete="off" value="${esc(S.settings.cloudName || "")}"></label><label class="field grow"><span>Upload preset</span><input id="sPreset" autocomplete="off" value="${esc(S.settings.cloudPreset || "")}"></label></div>` : ""}
    <label class="field"><span>Phone alerts code (ntfy)</span><input id="sNtfy" autocomplete="off" placeholder="tap Make one" value="${esc(S.settings.ntfyBase || "")}"></label>
    <div class="row gap"><button class="btn small" id="sNtfyGen" type="button">Make one</button><button class="btn ghost small" id="sNtfyTest" type="button">Send test to ${esc(pName())}</button></div>
    <p class="muted" id="sNtfyHelp" style="font-size:.85rem;margin:.4rem 0 0"></p>
    <button class="btn primary block" id="sSave">Save</button>
    <hr>
    <div class="set-row"><div><b>App passcode</b><small>${lockInfo() ? "On for this device" : "Ask for a code when this device opens the app"}</small></div><button class="btn small" id="sLock">${lockInfo() ? "Change" : "Set"}</button></div>
    ${lockInfo() ? `<label class="field"><span>Lock after leaving the app for</span><select id="sLockDelay">${[[15, "15 seconds"], [60, "1 minute"], [300, "5 minutes"], [900, "15 minutes"]].map(([v, l]) => `<option value="${v}" ${Number(localStorage.getItem(LOCK_DELAY_KEY) || 60) === v ? "selected" : ""}>${l}</option>`).join("")}</select></label><button class="btn ghost small" id="sLockNow">Lock now</button>` : ""}
    <hr>
    <div class="set-row"><div><b>Notifications</b><small>${notifState === "granted" ? "On for this device" : notifState === "denied" ? "Blocked in your browser settings" : notifState === "unsupported" ? "Not supported here" : "Get nudges from your love"}</small></div>
      ${notifState === "default" ? '<button class="btn small" id="sNotif">Enable</button>' : ""}</div>
    ${!standalone && deferredInstall ? '<div class="set-row"><div><b>Install the app</b><small>Add it to your home screen</small></div><button class="btn small" id="sInstall">Install</button></div>' : ""}
    ${!standalone && isiOS ? '<div class="set-row"><div><b>Install on iPhone</b><small>Tap Share, then “Add to Home Screen”</small></div></div>' : ""}
    <hr>
    <div class="set-row"><div><b>${esc(S.me.email)}</b><small>Signed in</small></div><button class="btn ghost small danger" id="sOut">Log out</button></div>`,
    (w, close) => {
      $("#sSave", w).onclick = async () => {
        const name = $("#sName", w).value.trim();
        const b1 = $("#sMyB", w).value, start = $("#sStart", w).value;
        const writes = [upUser({ ...(name ? { name } : {}), birthday: b1 || deleteField() })];
        if (p && $("#sPB", w)) writes.push(upUser({ birthday: $("#sPB", w).value || deleteField() }, p.id));
        const extra = {};
        [["sDbimg", "dbimgKey"], ["sImgbb", "imgbbKey"], ["sCloud", "cloudName"], ["sPreset", "cloudPreset"], ["sNtfy", "ntfyBase"]].forEach(([id, k]) => {
          const el = $("#" + id, w); if (el) extra[k] = (k === "ntfyBase" ? el.value.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40) : el.value.trim()) || deleteField();
        });
        writes.push(upSettings({ startDate: start || deleteField(), ...extra }));
        await Promise.all(writes); toast("Saved 💜"); close();
      };
      const nt = $("#sNtfy", w), nh = $("#sNtfyHelp", w);
      const cleanCode = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 40);
      const showNtfy = () => {
        const base = cleanCode(nt.value);
        nh.innerHTML = base ? `1) Install the free <b>ntfy</b> app. 2) Tap <b>+</b> and subscribe to this topic on <b>your</b> phone:<br><b style="user-select:all;word-break:break-all">${esc(base + "-" + String(S.me.uid).slice(0, 8).toLowerCase())}</b><br>3) Press <b>Save</b>. ${esc(pName())} subscribes to the topic shown in <i>her</i> Settings.` : "Tap “Make one”, then Save. Both phones then show their own topic to subscribe to.";
      };
      nt.oninput = showNtfy; showNtfy();
      $("#sNtfyGen", w).onclick = () => { const r = crypto.getRandomValues(new Uint8Array(8)); nt.value = "us" + Array.from(r, (x) => x.toString(36)).join("").slice(0, 14); showNtfy(); };
      $("#sNtfyTest", w).onclick = async () => {
        const base = cleanCode(nt.value);
        if (!base) return toast("Make a code first");
        if (!S.partner) return toast("Waiting for your love to log in once 💜");
        if (base !== S.settings.ntfyBase) { await upSettings({ ntfyBase: base }); }
        S.settings.ntfyBase = base; ntfySend("💜 Test", `${myName()} is testing phone alerts`); toast("Test sent");
      };
      $("#sLock", w).onclick = () => { close(); setTimeout(lockSheet, 280); };
      const ld = $("#sLockDelay", w); if (ld) ld.onchange = () => { try { localStorage.setItem(LOCK_DELAY_KEY, ld.value); } catch (_) {} };
      const ln = $("#sLockNow", w); if (ln) ln.onclick = () => { close(); setTimeout(showLock, 260); };
      const n = $("#sNotif", w); if (n) n.onclick = async () => { await enablePush(); close(); };
      const i = $("#sInstall", w); if (i) i.onclick = async () => { deferredInstall.prompt(); deferredInstall = null; close(); };
      $("#sOut", w).onclick = async () => { close(); await signOut(auth); };
    });
};

/* =====================================================================
   CHAT
   ===================================================================== */
const REACTS = ["❤️", "😂", "😮", "😢", "👍", "🔥"];
let lastTypingWrite = 0;

function avatar(uid, size = "") {
  const name = uid === S.me?.uid ? myName() : pName();
  return `<span class="avatar ${uid === S.me?.uid ? "me" : "them"} ${size}">${esc((name || "?").trim().charAt(0).toUpperCase())}</span>`;
}

function renderChatHead() {
  const el = $("#chatHead");
  if (!el || !S.me) return;
  const p = S.partner;
  if (!p) { el.innerHTML = `<div class="muted">Waiting for your love to log in for the first time…</div>`; return; }
  const typing = ts(p.typingAt) && Date.now() - ts(p.typingAt) < 5000;
  const seen = ts(p.lastSeen);
  const online = seen && Date.now() - seen < 4 * 60000;
  el.innerHTML = `${avatar(p.id, "lg")}<div><b>${esc(p.name || "Your love")}</b>
    <small class="${online ? "online" : ""}">${typing ? "typing…" : online ? "online" : seen ? "last seen " + ago(seen) : "hasn't opened the app yet"}</small></div>`;
  $("#typing").hidden = !typing;
}

function bubbleHTML(m, i) {
  const mine = m.from === S.me.uid;
  if (m.deleted) return `<div class="msg ${mine ? "mine" : "theirs"}" id="m-${m.id}"><div class="bubble gone">🚫 Message deleted<span class="meta">${fmtTime(m.createdAt)}</span></div></div>`;
  const prev = S.msgs[i - 1];
  const grouped = prev && prev.from === m.from && sameDay(prev.createdAt, m.createdAt) && m.createdAt - prev.createdAt < 120000;
  const counts = {};
  Object.values(m.reactions || {}).forEach((e) => { counts[e] = (counts[e] || 0) + 1; });
  const myR = (m.reactions || {})[S.me.uid];
  const reacts = Object.keys(counts).length
    ? `<div class="reacts">${Object.entries(counts).map(([e, n]) => `<span class="react ${e === myR ? "mine" : ""}" data-act="toggleReact" data-id="${m.id}" data-e="${e}">${e}${n > 1 ? `<i>${n}</i>` : ""}</span>`).join("")}</div>`
    : "";
  const reply = m.replyTo
    ? `<div class="quote" data-act="jumpTo" data-id="${esc(m.replyTo.id)}"><b>${esc(m.replyTo.from === S.me.uid ? "You" : pName())}</b><span>${esc(m.replyTo.text || "")}</span></div>` : "";
  const img = m.imageUrl ? `<img class="msg-img" loading="lazy" src="${esc(m.imageUrl)}" alt="Photo" data-act="viewImg" data-url="${esc(m.imageUrl)}">` : "";
  const bigEmoji = m.text && /^(?:\p{Extended_Pictographic}|️|‍|\s){1,8}$/u.test(m.text) && !img;
  const text = m.text ? `<div class="txt">${linkify(esc(m.text)).replace(/\n/g, "<br>")}</div>` : "";
  const tick = mine ? `<span class="tick ${(m.readBy || []).includes(S.partner?.id) ? "seen" : ""}">${m.pending ? "◦" : (m.readBy || []).includes(S.partner?.id) ? "✓✓" : "✓"}</span>` : "";
  return `<div class="msg ${mine ? "mine" : "theirs"} ${grouped ? "grouped" : ""}" id="m-${m.id}">
    <div class="bubble ${bigEmoji ? "big-emoji" : ""} ${img && !m.text ? "img-only" : ""}" data-act="msgMenu" data-id="${m.id}">${reply}${img}${text}
      <span class="meta">${fmtTime(m.createdAt)} ${tick}</span></div>${reacts}</div>`;
}

RENDER.chat = function renderChat() {
  const list = $("#chatList");
  const near = list.scrollHeight - list.scrollTop - list.clientHeight < 140;
  const last = S.msgs[S.msgs.length - 1];
  let html = "", day = "";
  if (!S.msgs.length) html = `<div class="empty-chat"><div class="big">💬</div><p>Say hi — this is just for you two.</p></div>`;
  S.msgs.forEach((m, i) => {
    const d = ymd(m.createdAt);
    if (d !== day) { html += `<div class="day-sep"><span>${dayLabel(m.createdAt)}</span></div>`; day = d; }
    html += bubbleHTML(m, i);
  });
  list.innerHTML = html;
  renderChatHead();
  if (near || (last && last.from === S.me.uid)) scrollChat();
};

function scrollChat(instant) {
  const list = $("#chatList");
  requestAnimationFrame(() => list.scrollTo({ top: list.scrollHeight, behavior: instant ? "auto" : "smooth" }));
}

async function markRead() {
  if (!S.me || document.hidden || S.tab !== "chat") return;
  const unread = S.msgs.filter((m) => !m.deleted && m.from !== S.me.uid && !(m.readBy || []).includes(S.me.uid) && !m.pending);
  if (!unread.length) return;
  try {
    const batch = writeBatch(db);
    unread.slice(0, 400).forEach((m) => batch.update(doc(db, "chat", m.id), { readBy: arrayUnion(S.me.uid) }));
    await batch.commit();
  } catch (e) { console.warn("markRead", e); }
}

async function sendMessage({ text = "", imageUrl = null }) {
  if (!text.trim() && !imageUrl) return;
  const replyTo = S.replyTo;
  S.replyTo = null; renderReplyBar();
  try {
    await addDoc(collection(db, "chat"), {
      from: S.me.uid, text: text.trim(), imageUrl, createdAt: serverTimestamp(),
      replyTo: replyTo || null, reactions: {}, readBy: [S.me.uid],
    });
    upUser({ typingAt: deleteField() }).catch(() => {});
    ntfySend(myName(), text.trim() || "📷 Photo");
  } catch (e) { toast("Message not sent — check your connection."); }
}

function renderReplyBar() {
  const bar = $("#replyBar");
  if (!S.replyTo) { bar.hidden = true; bar.innerHTML = ""; return; }
  bar.hidden = false;
  bar.innerHTML = `<div><b>Replying to ${S.replyTo.from === S.me.uid ? "yourself" : esc(pName())}</b><span>${esc(S.replyTo.text)}</span></div><button class="icon-btn sm" data-act="cancelReply" aria-label="Cancel reply">×</button>`;
}
actions.cancelReply = () => { S.replyTo = null; renderReplyBar(); };

actions.jumpTo = (t) => {
  const el = document.getElementById("m-" + t.dataset.id);
  if (!el) return toast("That message is further up");
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1400);
};

actions.viewImg = (t, e) => { e.stopPropagation(); openLightbox([{ url: t.dataset.url, type: "image" }], 0); };

actions.toggleReact = async (t, e) => {
  e.stopPropagation();
  await reactTo(t.dataset.id, t.dataset.e);
};
async function reactTo(id, emoji) {
  const m = S.msgs.find((x) => x.id === id); if (!m) return;
  const same = (m.reactions || {})[S.me.uid] === emoji;
  try { await updateDoc(doc(db, "chat", id), { [`reactions.${S.me.uid}`]: same ? deleteField() : emoji }); } catch (e) { toast("Couldn't react"); }
}

actions.msgMenu = (t) => {
  const m = S.msgs.find((x) => x.id === t.dataset.id); if (!m || m.deleted) return;
  const mine = m.from === S.me.uid;
  haptic(8);
  openSheet("", `
    <div class="react-row">${REACTS.map((e) => `<button class="react-pick ${(m.reactions || {})[S.me.uid] === e ? "sel" : ""}" data-e="${e}">${e}</button>`).join("")}</div>
    <button class="menu-item" id="mReply">↩︎ Reply</button>
    ${m.text ? '<button class="menu-item" id="mCopy">⧉ Copy text</button>' : ""}
    ${mine ? '<button class="menu-item danger" id="mDel">🗑 Delete for both of us</button>' : ""}`,
    (w, close) => {
      $$(".react-pick", w).forEach((b) => b.onclick = () => { reactTo(m.id, b.dataset.e); close(); });
      $("#mReply", w).onclick = () => {
        S.replyTo = { id: m.id, from: m.from, text: (m.text || "📷 Photo").slice(0, 90) };
        renderReplyBar(); close(); $("#chatInput").focus();
      };
      const c = $("#mCopy", w); if (c) c.onclick = async () => { try { await navigator.clipboard.writeText(m.text); toast("Copied"); } catch (_) {} close(); };
      const d = $("#mDel", w); if (d) d.onclick = async () => { close(); try { await updateDoc(doc(db, "chat", m.id), { deleted: true, deletedAt: serverTimestamp(), deletedBy: S.me.uid }); } catch (_) { toast("Couldn't delete"); } };
    }, { compact: true });
};

// composer
const chatInput = $("#chatInput");
const autoGrow = () => { chatInput.style.height = "auto"; chatInput.style.height = Math.min(chatInput.scrollHeight, 130) + "px"; };
chatInput.addEventListener("input", () => {
  autoGrow();
  const now = Date.now();
  if (S.me && now - lastTypingWrite > 2500 && chatInput.value.trim()) {
    lastTypingWrite = now;
    upUser({ typingAt: serverTimestamp() }).catch(() => {});
  }
});
chatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey && matchMedia("(pointer:fine)").matches) { e.preventDefault(); $("#composer").requestSubmit(); }
});
$("#composer").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = chatInput.value;
  if (!text.trim()) return;
  chatInput.value = ""; autoGrow(); haptic(6);
  sendMessage({ text });
  chatInput.focus();
});
$("#chatImgBtn").addEventListener("click", () => {
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = "image/*";
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    toast("Sending photo…");
    try {
      const small = await compressImage(f, 1280, 0.8);
      const up = await uploadFile(small, "chat", () => {});
      await sendMessage({ imageUrl: up.url });
    } catch (err) { console.error(err); toast("Couldn't send the photo. " + (err.message || "")); }
  };
  inp.click();
});
setInterval(() => { if (S.me && S.partner) renderChatHead(); }, 2000);

/* =====================================================================
   COUNTDOWNS / DATES
   ===================================================================== */
function countdownItems() {
  const now = new Date(), today0 = startOfDay(now);
  const items = [], s = S.settings;
  if (s.startDate) items.push({ key: "anniv", kind: "anniv", title: "Our anniversary", emoji: "💞", date: s.startDate, yearly: true });
  Object.entries(S.users).forEach(([id, u]) => {
    if (u.birthday) items.push({ key: "b" + id, kind: "bday", title: id === S.me.uid ? "Your birthday" : `${u.name || "Their"}’s birthday`, emoji: "🎂", date: u.birthday, yearly: true });
  });
  if (s.nextMeet && s.nextMeet.date) items.push({ key: "meet", kind: "meet", title: s.nextMeet.label || "Next time we meet", emoji: "🤗", date: s.nextMeet.date, yearly: false });
  S.countdowns.forEach((c) => items.push({ key: c.id, id: c.id, kind: "custom", title: c.title, emoji: c.emoji || "✨", date: c.date, yearly: !!c.yearly }));
  items.forEach((it) => {
    const base = toLocalDate(it.date);
    let t = base;
    it.sub = "";
    if (it.yearly) {
      t = new Date(now.getFullYear(), base.getMonth(), base.getDate(), base.getHours(), base.getMinutes());
      if (startOfDay(t) < today0) t.setFullYear(t.getFullYear() + 1);
      const n = t.getFullYear() - base.getFullYear();
      if (n > 0) it.sub = it.kind === "bday" ? `Turning ${n}` : it.kind === "anniv" ? `${n} year${n > 1 ? "s" : ""} together` : `${n} years`;
    }
    it.target = t;
    it.upcoming = startOfDay(t) >= today0;
  });
  return items.sort((a, b) => (b.upcoming - a.upcoming) || (a.upcoming ? a.target - b.target : b.target - a.target));
}

let lastDayKey = ymd(new Date());
function tick() {
  const now = Date.now();
  const nd = ymd(new Date());
  if (nd !== lastDayKey) { lastDayKey = nd; invalidate(S.tab); }
  $$("[data-target]").forEach((el) => {
    const diff = +el.dataset.target - now;
    if (diff <= 0) {
      el.innerHTML = el.dataset.done ? el.dataset.done : el.dataset.today === "1" ? `<span class="cd-today">Today! 🎉</span>` : `<span class="cd-past">passed</span>`;
      return;
    }
    const d = Math.floor(diff / 864e5), h = Math.floor((diff % 864e5) / 36e5), m = Math.floor((diff % 36e5) / 6e4), s = Math.floor((diff % 6e4) / 1e3);
    if (el.dataset.inline) el.textContent = d > 0 ? `${d}d ${h}h` : `${h}h ${m}m ${s}s`;
    else el.innerHTML = `<div><b>${d}</b><span>days</span></div><div><b>${pad(h)}</b><span>hrs</span></div><div><b>${pad(m)}</b><span>min</span></div><div><b>${pad(s)}</b><span>sec</span></div>`;
  });
}

const DATE_IDEAS = [
  "Sunset picnic with snacks and a playlist", "Cook a dish neither of us has tried", "Stargazing with a blanket and hot chocolate",
  "Build a blanket fort and watch a movie", "Visit a place neither of us has been in our city", "Recreate our first date",
  "Board-game night with a silly prize", "Take a cooking class together", "Go for a sunrise walk", "Karaoke night at home",
  "Make a scrapbook of our memories", "Try a new café and rate everything", "Dance in the living room", "Do a mini photo shoot",
  "Bake something and decorate it badly on purpose", "Go thrifting and style each other", "Write each other three-line poems",
  "Plan our dream trip on a map", "Have a no-phones dinner by candlelight", "Visit a museum or gallery", "Take a day trip with no plan",
  "Play mini golf or bowling", "Make homemade pizza together", "Do a puzzle together", "Watch the sunset from somewhere high",
  "Learn a few phrases in a new language", "Take a long walk and swap stories", "Have a spa night at home", "Go to a local market and cook with what we find",
  "Video-call movie night when we're apart",
];
const BUCKET_STARTERS = ["Watch a sunrise together", "Take a road trip", "Learn a dance", "Stargaze far from the city", "Write each other letters", "Travel somewhere new"];

RENDER.dates = function renderDates() {
  const el = $("#view-dates");
  const seg = `<div class="seg">${[["counts", "Countdowns"], ["bucket", "Bucket list"], ["ideas", "Date ideas"]]
    .map(([k, l]) => `<button class="${S.datesTab === k ? "on" : ""}" data-act="datesTab" data-k="${k}">${l}</button>`).join("")}</div>`;
  el.innerHTML = seg + (S.datesTab === "counts" ? countsHTML() : listHTML(S.datesTab === "bucket" ? "bucket" : "date")) + `<div class="spacer"></div>`;
  tick();
};
actions.datesTab = (t) => { S.datesTab = t.dataset.k; RENDER.dates(); };

function countsHTML() {
  const items = countdownItems();
  const now = new Date();
  const card = (it) => `
    <div class="cd-card ${it.kind}">
      <div class="cd-head"><span class="cd-emoji">${it.emoji}</span>
        <div class="grow"><h4>${esc(it.title)}</h4><small>${fmtDate(it.target)}${it.target.getHours() || it.target.getMinutes() ? " · " + fmtTime(it.target) : ""}${it.sub ? " · " + esc(it.sub) : ""}</small></div>
        ${it.kind === "custom" ? `<button class="icon-btn sm" data-act="delCountdown" data-id="${it.id}" aria-label="Delete">×</button>` : ""}
      </div>
      <div class="cd" data-target="${+it.target}" data-today="${sameDay(it.target, now) ? 1 : 0}"></div>
    </div>`;
  const up = items.filter((i) => i.upcoming), past = items.filter((i) => !i.upcoming);
  const hints = [];
  if (!S.settings.startDate) hints.push(`<div class="notice soft" data-act="openSettings">💞 Set your anniversary in <b>Settings</b> to see it here.</div>`);
  if (!Object.values(S.users).every((u) => u.birthday)) hints.push(`<div class="notice soft" data-act="openSettings">🎂 Add both birthdays in <b>Settings</b>.</div>`);
  return `<button class="btn primary block" data-act="addCountdown">＋ Add a special date</button>${hints.join("")}
    ${up.map(card).join("")}${past.length ? `<h4 class="section-h">Passed</h4>${past.map(card).join("")}` : ""}`;
}

actions.addCountdown = () => {
  openSheet("Add a special date", `
    <label class="field"><span>What is it?</span><input id="cdTitle" maxlength="50" placeholder="Our first trip, exam day, …"></label>
    <div class="row gap">
      <label class="field grow"><span>Date</span><input id="cdDate" type="date"></label>
      <label class="field grow"><span>Time (optional)</span><input id="cdTime" type="time"></label>
    </div>
    <div class="field"><span>Emoji</span><div class="emoji-pick">${["✨", "🎉", "✈️", "🏖️", "🎓", "🏡", "💍", "🎁", "🥂", "🌹", "🎬", "⚽"].map((e, i) => `<button type="button" class="${i === 0 ? "sel" : ""}" data-e="${e}">${e}</button>`).join("")}</div></div>
    <label class="check-row"><input id="cdYearly" type="checkbox"> Repeat every year</label>
    <button class="btn primary block" id="cdSave">Save</button>`,
    (w, close) => {
      let emoji = "✨";
      $$(".emoji-pick button", w).forEach((b) => b.onclick = () => { $$(".emoji-pick button", w).forEach((x) => x.classList.remove("sel")); b.classList.add("sel"); emoji = b.dataset.e; });
      $("#cdSave", w).onclick = async () => {
        const title = $("#cdTitle", w).value.trim(), date = $("#cdDate", w).value, time = $("#cdTime", w).value;
        if (!title || !date) return toast("Add a name and a date");
        await addDoc(collection(db, "countdowns"), { title, date: time ? `${date}T${time}` : date, emoji, yearly: $("#cdYearly", w).checked, by: S.me.uid, createdAt: serverTimestamp() });
        close();
      };
    });
};
actions.delCountdown = (t) => {
  openSheet("Delete this date?", `<div class="row gap"><button class="btn ghost grow" id="no">Keep it</button><button class="btn danger grow" id="yes">Delete</button></div>`, (w, close) => {
    $("#no", w).onclick = close;
    $("#yes", w).onclick = async () => { await deleteDoc(doc(db, "countdowns", t.dataset.id)); close(); };
  }, { compact: true });
};

function listHTML(kind) {
  const items = S.bucket.filter((b) => b.kind === kind);
  const done = items.filter((i) => i.done).length;
  const starters = kind === "bucket" && !items.length
    ? `<div class="chips wrap">${BUCKET_STARTERS.map((s) => `<button class="chip" data-act="quickAdd" data-kind="bucket" data-text="${esc(s)}">＋ ${esc(s)}</button>`).join("")}</div>` : "";
  return `<div class="card">
      <form class="row gap" data-form="addItem" data-kind="${kind}">
        <input id="addItemIn" placeholder="${kind === "bucket" ? "Something to do together…" : "A date idea…"}" maxlength="120" autocomplete="off">
        <button class="btn primary" type="submit">Add</button>
      </form>
      ${kind === "date" ? `<button class="btn ghost block" data-act="suggestDate">🎲 Surprise us</button>` : ""}
      ${starters}
    </div>
    ${items.length ? `<div class="progress"><div style="width:${(done / items.length) * 100}%"></div></div><small class="muted">${done} of ${items.length} done</small>` : ""}
    <ul class="check-list">${items.map((i) => `
      <li class="${i.done ? "done" : ""}"><button class="check" data-act="toggleItem" data-id="${i.id}" aria-label="Toggle done">${i.done ? "✓" : ""}</button>
      <span>${esc(i.text)}</span><button class="icon-btn sm" data-act="delItem" data-id="${i.id}" aria-label="Remove">×</button></li>`).join("")}</ul>`;
}
document.addEventListener("submit", async (e) => {
  const f = e.target.closest('[data-form="addItem"]');
  if (!f) return;
  e.preventDefault();
  const inp = $("#addItemIn", f), text = inp.value.trim();
  if (!text) return;
  inp.value = "";
  await addItem(f.dataset.kind, text);
});
async function addItem(kind, text) {
  try { await addDoc(collection(db, "bucket"), { kind, text, done: false, by: S.me.uid, createdAt: serverTimestamp() }); haptic(8); }
  catch (e) { toast("Couldn't add that"); }
}
actions.quickAdd = (t) => addItem(t.dataset.kind, t.dataset.text);
actions.toggleItem = async (t) => {
  const it = S.bucket.find((b) => b.id === t.dataset.id); if (!it) return;
  await updateDoc(doc(db, "bucket", it.id), { done: !it.done, doneAt: it.done ? deleteField() : serverTimestamp() });
  if (!it.done) { burstHearts(8); haptic(15); }
};
actions.delItem = async (t) => { await deleteDoc(doc(db, "bucket", t.dataset.id)); };
actions.suggestDate = () => {
  const have = new Set(S.bucket.map((b) => b.text));
  const show = (idea) => openSheet("How about…", `
    <p class="idea">${esc(idea)}</p>
    <div class="row gap"><button class="btn ghost grow" id="another">🎲 Another</button><button class="btn primary grow" id="addIdea">Add to our list</button></div>`,
    (w, close) => {
      $("#another", w).onclick = () => { close(); setTimeout(() => { const pool2 = DATE_IDEAS.filter((d) => !have.has(d) && d !== idea); show(pick(pool2.length ? pool2 : DATE_IDEAS)); }, 200); };
      $("#addIdea", w).onclick = async () => { await addItem("date", idea); close(); };
    }, { compact: true });
  const pool = DATE_IDEAS.filter((d) => !have.has(d));
  show(pick(pool.length ? pool : DATE_IDEAS));
};

/* =====================================================================
   LETTERS
   ===================================================================== */
const OPEN_WHEN = ["you miss me", "you can't sleep", "you're sad", "you need a laugh", "you're stressed", "we had a fight", "you doubt yourself", "it's your birthday"];

RENDER.letters = function renderLetters() {
  const el = $("#view-letters");
  const inbox = S.letters.filter((l) => l.to === S.me.uid), sent = S.letters.filter((l) => l.from === S.me.uid);
  const list = S.letterTab === "inbox" ? inbox : sent;
  el.innerHTML = `
    <div class="seg">
      <button class="${S.letterTab === "inbox" ? "on" : ""}" data-act="letterTab" data-k="inbox">Inbox${inbox.length ? ` (${inbox.length})` : ""}</button>
      <button class="${S.letterTab === "sent" ? "on" : ""}" data-act="letterTab" data-k="sent">Sent${sent.length ? ` (${sent.length})` : ""}</button>
    </div>
    <button class="btn primary block" data-act="writeLetter">✍️ Write a letter</button>
    ${list.length
      ? `<div class="letter-list">${list.map((l) => letterCard(l, S.letterTab === "sent")).join("")}</div>`
      : `<div class="empty"><div class="big">💌</div><p>${S.letterTab === "inbox" ? "No letters yet. Maybe one is on its way…" : "Write something from the heart. Take your time."}</p></div>`}
    <div class="spacer"></div>`;
  tick();
};
actions.letterTab = (t) => { S.letterTab = t.dataset.k; RENDER.letters(); };

function letterCard(l, sentView) {
  const now = new Date(), unlock = ts(l.unlockAt), opened = ts(l.openedAt);
  const locked = unlock && unlock > now;
  let state = "new", sub;
  if (sentView) {
    state = opened ? "opened" : locked ? "locked" : "new";
    sub = opened ? `Opened ${fmtDate(opened)}` : locked ? `Sealed until ${fmtDate(unlock)}` : `Waiting for ${pName()} to open it`;
    if (l.openWhen) sub = `Open when ${l.openWhen} · ` + sub;
  } else {
    state = locked ? "locked" : opened ? "opened" : l.openWhen ? "openwhen" : "new";
    sub = locked ? `Sealed until ${fmtDate(unlock)}, ${fmtTime(unlock)}` : l.openWhen ? `Open when ${l.openWhen}` : `From ${esc(nm(l.from))} · ${fmtDate(ts(l.createdAt) || now)}`;
  }
  const icon = state === "opened" ? "💌" : state === "locked" ? "🔒" : state === "openwhen" ? "💜" : "✉️";
  return `<div class="letter ${state}" data-act="openLetter" data-id="${l.id}">
    <div class="letter-ico">${icon}</div>
    <div class="grow"><b>${esc(l.title || "A letter")}</b><small>${sub}</small></div>
    ${locked && !sentView ? `<span class="mini-cd" data-inline="1" data-target="${+unlock}" data-done="Ready ✨"></span>` : state === "new" && !sentView ? `<span class="pill">NEW</span>` : ""}
  </div>`;
}

actions.openLetter = (t) => {
  const l = S.letters.find((x) => x.id === t.dataset.id); if (!l) return;
  const mine = l.from === S.me.uid, unlock = ts(l.unlockAt);
  if (mine) return showReader(l);
  if (unlock && unlock > new Date()) {
    haptic(25);
    return toast(`🔒 Sealed until ${fmtDate(unlock)} at ${fmtTime(unlock)}`, 3200);
  }
  if (l.openedAt) return showReader(l);
  if (l.openWhen) {
    return openSheet("💜 Open when…", `
      <p class="idea">“Open when ${esc(l.openWhen)}”</p>
      <p class="muted center">${esc(nm(l.from))} wrote this for a very specific moment. Is it that moment?</p>
      <div class="row gap"><button class="btn ghost grow" id="no">Not yet</button><button class="btn primary grow" id="yes">Yes, open it</button></div>`,
      (w, close) => { $("#no", w).onclick = close; $("#yes", w).onclick = () => { close(); setTimeout(() => playEnvelope(l), 250); }; }, { compact: true });
  }
  playEnvelope(l);
};

function playEnvelope(l) {
  const stage = document.createElement("div");
  stage.className = "stage";
  stage.innerHTML = `
    <button class="stage-x" aria-label="Close">×</button>
    <div class="env" role="button" tabindex="0" aria-label="Open the letter">
      <div class="env-back"></div>
      <div class="env-paper"><span>${esc(l.title || "A letter")}</span></div>
      <div class="env-front"></div>
      <div class="env-flap"></div>
      <div class="env-seal">♥</div>
    </div>
    <p class="stage-hint">From ${esc(nm(l.from))} · tap the seal to open</p>`;
  document.body.append(stage);
  requestAnimationFrame(() => stage.classList.add("in"));
  $(".stage-x", stage).onclick = () => stage.remove();
  let started = false;
  const go = () => {
    if (started) return; started = true;
    haptic([10, 30, 10]);
    stage.classList.add("opening");
    $(".stage-hint", stage).style.opacity = 0;
    setTimeout(() => { burstHearts(14); }, 900);
    setTimeout(() => {
      stage.remove();
      showReader(l, true);
      if (!l.openedAt && l.to === S.me.uid) updateDoc(doc(db, "letters", l.id), { openedAt: serverTimestamp() }).catch(() => {});
    }, 2100);
  };
  $(".env", stage).onclick = go;
  $(".env", stage).addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && go());
}

function showReader(l, fresh) {
  const mine = l.from === S.me.uid;
  const wrap = document.createElement("div");
  wrap.className = "stage reader-stage";
  wrap.innerHTML = `
    <div class="paper ${fresh ? "rise" : ""}">
      <button class="stage-x dark" aria-label="Close">×</button>
      ${l.openWhen ? `<div class="paper-kicker">Open when ${esc(l.openWhen)}</div>` : ""}
      <h2>${esc(l.title || "A letter")}</h2>
      <div class="paper-body">${esc(l.body || "").replace(/\n/g, "<br>")}</div>
      <div class="paper-sig">— ${esc(nm(l.from))}<small>${fmtDate(ts(l.createdAt) || new Date())}</small></div>
      ${mine ? `<button class="link small danger" id="delLetter">Delete this letter</button>` : ""}
    </div>`;
  document.body.append(wrap);
  requestAnimationFrame(() => wrap.classList.add("in"));
  $(".stage-x", wrap).onclick = () => wrap.remove();
  const d = $("#delLetter", wrap);
  if (d) d.onclick = () => {
    openSheet("Delete this letter?", `<p class="muted center">It will disappear for both of you.</p><div class="row gap"><button class="btn ghost grow" id="no">Keep it</button><button class="btn danger grow" id="yes">Delete</button></div>`, (w, close) => {
      $("#no", w).onclick = close;
      $("#yes", w).onclick = async () => { await deleteDoc(doc(db, "letters", l.id)); close(); wrap.remove(); };
    }, { compact: true });
  };
}

actions.writeLetter = () => {
  if (!S.partner) return toast("Waiting for your love to log in once 💜");
  let draft = {};
  try { draft = JSON.parse(localStorage.getItem("letterDraft") || "{}"); } catch (_) {}
  const minDT = (() => { const d = new Date(Date.now() + 60000); return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; })();
  openSheet(`A letter for ${pName()}`, `
    <label class="field"><span>Title</span><input id="lTitle" maxlength="70" placeholder="Dear you…" value="${esc(draft.title || "")}"></label>
    <label class="field"><span>Your letter</span><textarea id="lBody" class="letter-ta" rows="9" placeholder="Take your time…">${esc(draft.body || "")}</textarea><small id="lCount" class="muted"></small></label>
    <label class="check-row"><input id="lOW" type="checkbox" ${draft.ow ? "checked" : ""}> Make it an “Open when…” letter</label>
    <div id="owBox" ${draft.ow ? "" : "hidden"}>
      <label class="field"><span>Open when…</span><input id="lOWText" maxlength="50" placeholder="you miss me" value="${esc(draft.owText || "")}"></label>
      <div class="chips wrap">${OPEN_WHEN.map((o) => `<button type="button" class="chip" data-ow="${esc(o)}">${esc(o)}</button>`).join("")}</div>
    </div>
    <label class="check-row"><input id="lLock" type="checkbox"> Seal it until a future date</label>
    <div id="lockBox" hidden><label class="field"><span>Unlocks on</span><input id="lWhen" type="datetime-local" min="${minDT}"></label>
      <small class="muted">${esc(pName())} will see it sealed until then. (It's a gentle lock for fun, not a vault.)</small></div>
    <button class="btn primary block" id="lSend">Seal &amp; send 💌</button>`,
    (w, close) => {
      const body = $("#lBody", w), title = $("#lTitle", w), ow = $("#lOW", w), owText = $("#lOWText", w);
      const saveDraft = () => { try { localStorage.setItem("letterDraft", JSON.stringify({ title: title.value, body: body.value, ow: ow.checked, owText: owText.value })); } catch (_) {} $("#lCount", w).textContent = `${body.value.length} characters`; };
      [body, title, owText].forEach((i) => i.addEventListener("input", saveDraft)); saveDraft();
      ow.onchange = () => { $("#owBox", w).hidden = !ow.checked; saveDraft(); };
      $("#lLock", w).onchange = (e) => { $("#lockBox", w).hidden = !e.target.checked; };
      $$("[data-ow]", w).forEach((c) => c.onclick = () => { owText.value = c.dataset.ow; saveDraft(); });
      $("#lSend", w).onclick = async () => {
        const b = body.value.trim();
        if (!b) return toast("Write something first 💜");
        let unlockAt = null;
        if ($("#lLock", w).checked) {
          const v = $("#lWhen", w).value;
          if (!v) return toast("Pick when it should unlock");
          const d = new Date(v);
          if (d <= new Date()) return toast("Pick a time in the future");
          unlockAt = Timestamp.fromDate(d);
        }
        const openWhen = ow.checked ? owText.value.trim() : "";
        if (ow.checked && !openWhen) return toast("Finish the “Open when…” line");
        const btn = $("#lSend", w); btn.disabled = true;
        try {
          await addDoc(collection(db, "letters"), { from: S.me.uid, to: S.partner.id, title: title.value.trim(), body: b, openWhen, unlockAt, openedAt: null, createdAt: serverTimestamp() });
          try { localStorage.removeItem("letterDraft"); } catch (_) {}
          ntfySend("💌 New letter", `${myName()} wrote you a letter`);
          close(); burstHearts(12); toast("Sent 💌");
          S.letterTab = "sent"; invalidate("letters");
        } catch (e) { btn.disabled = false; toast("Couldn't send. Try again."); }
      };
    });
};

/* =====================================================================
   GAMES (all state lives in Firestore → both phones update live)
   ===================================================================== */
const GAMES = [["ttt", "Tic‑Tac‑Toe", "❌"], ["c4", "Connect 4", "🟡"], ["mem", "Memory", "🃏"], ["wyr", "Would you rather", "🤔"]];
const MEM_EMOJI = ["🌹", "🍓", "🌙", "🦋", "🍕", "🎈", "🐱", "🍦", "⭐", "🌈", "🍒", "🐻", "🎧", "🌻", "🍩", "☕"];
const TTT_LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const WYR = [
  ["Always be 10 minutes early", "Always be 10 minutes late"], ["Live by the beach", "Live in the mountains"],
  ["Travel the world for a year", "Build our dream home"], ["Never use social media again", "Never watch a movie again"],
  ["Have breakfast for every meal", "Have dessert for every meal"], ["Be able to fly", "Be able to read minds"],
  ["Relive our first date", "Fast-forward to our wedding day"], ["Cuddle on the couch all day", "Go on a spontaneous adventure"],
  ["Have a pet dragon", "Have a pet unicorn"], ["Only text each other", "Only call each other"],
  ["Be famous", "Be rich but unknown"], ["Never be cold again", "Never be hot again"],
  ["Go back in time", "See the future"], ["Cook together every night", "Eat out every night"],
  ["Have unlimited flights", "Have unlimited food delivery"], ["Live in a treehouse", "Live on a houseboat"],
  ["Know how we'll die", "Know when we'll die"], ["Win the lottery", "Find true happiness"],
  ["Speak every language", "Play every instrument"], ["Spend a week in a cabin with no wifi", "Spend a week in a luxury hotel"],
  ["Have a movie night in", "Have a night out dancing"], ["Redo any one day of your life", "Skip any one day of your life"],
  ["Give up sweets forever", "Give up salty snacks forever"], ["Wake up early every day", "Stay up late every night"],
  ["Have a big wedding", "Have a tiny secret wedding"], ["Send a love letter", "Get a love letter"],
  ["Be stuck in a lift with a stranger", "Be stuck in traffic for 5 hours"], ["Have a rewind button for life", "Have a pause button for life"],
  ["Visit Mars", "Explore the deep ocean"], ["Always say what you think", "Never speak again"],
  ["Have the perfect job", "Have the perfect home"], ["Always win board games", "Always win arguments"],
  ["Hold hands forever", "Hug whenever we want"], ["Relive your best day", "Experience a new perfect day"],
  ["Live in a big city", "Live in a quiet village"], ["Get a surprise party", "Get a surprise trip"],
];

const players = () => [S.me.uid, S.partner.id].sort();
function defaultGame(id, prev) {
  const [a, b] = players();
  const scores = prev ? prev.scores || {} : { [a]: 0, [b]: 0, draw: 0 };
  const round = prev ? (prev.round || 0) + 1 : 0;
  const turn = players()[round % 2];
  const base = { players: [a, b], round, scores, turn, winner: null };
  if (id === "ttt") return { ...base, board: Array(9).fill(""), line: null };
  if (id === "c4") return { ...base, board: Array(42).fill(""), line: null, last: -1 };
  if (id === "mem") {
    const emo = shuffle(MEM_EMOJI).slice(0, 8);
    return { ...base, deck: shuffle([...emo, ...emo]), matched: Array(16).fill(false), flipped: [], over: false, pairs: { [a]: 0, [b]: 0 } };
  }
  const q = Math.floor(Math.random() * WYR.length);
  return { players: [a, b], round, scores: {}, qIdx: q, seen: [q], answers: {}, synced: prev ? prev.synced || 0 : 0, total: prev ? prev.total || 0 : 0 };
}

const creating = {};
function ensureGame(id) {
  if (creating[id] || !S.partner) return;
  creating[id] = true;
  runTransaction(db, async (tx) => {
    const r = doc(db, "games", id);
    const snap = await tx.get(r);
    if (!snap.exists()) tx.set(r, defaultGame(id));
  }).catch((e) => { creating[id] = false; console.error(e); });
}
async function gameTx(id, fn) {
  try {
    await runTransaction(db, async (tx) => {
      const r = doc(db, "games", id);
      const snap = await tx.get(r);
      if (!snap.exists()) return;
      const out = fn(snap.data());
      if (out) tx.update(r, out);
    });
  } catch (e) { console.error(e); toast("Move didn't go through — try again."); }
}

function gameFresh(id, g) {
  if (id === "ttt" || id === "c4") return !g.board.some(Boolean);
  if (id === "mem") return !g.matched.some(Boolean) && !g.flipped.length;
  return false;
}
function myTurnAny() {
  if (!S.partner) return false;
  const me = S.me.uid;
  return ["ttt", "c4", "mem"].some((id) => { const g = S.games[id]; return g && g.turn === me && !g.winner && !g.over && !gameFresh(id, g); })
    || (S.games.wyr && S.games.wyr.answers && S.games.wyr.answers[S.partner.id] && !S.games.wyr.answers[me]);
}
function gameNotify(before, after) {
  if (!S.partner || S.tab === "games") return;
  const me = S.me.uid;
  ["ttt", "c4", "mem"].forEach((id) => {
    const b = before[id], a = after[id];
    if (b && a && b.turn !== me && a.turn === me && !a.winner && !a.over) toast(`🎮 ${pName()} made a move in ${GAMES.find((g) => g[0] === id)[1]}`);
  });
  const b = before.wyr, a = after.wyr;
  if (b && a && a.answers && a.answers[S.partner.id] && !(b.answers || {})[S.partner.id] && !a.answers[me]) toast(`🤔 ${pName()} answered Would You Rather`);
}

const statusText = (g) =>
  g.winner === "draw" ? "It's a draw 🤝" : g.winner ? (g.winner === S.me.uid ? "You won! 🎉" : `${esc(pName())} won 💜`) : g.turn === S.me.uid ? "Your turn 💜" : `${esc(pName())}'s turn…`;

function scoreboard(g) {
  const [a, b] = g.players;
  const side = (uid) => `<div class="sb ${g.turn === uid && !g.winner && !g.over ? "turn" : ""}">${avatar(uid)}<b>${esc(uid === S.me.uid ? "You" : pName())}</b><span class="sb-n">${(g.scores || {})[uid] || 0}</span></div>`;
  const d = (g.scores || {}).draw || 0;
  return `<div class="scoreboard">${side(a)}<div class="sb-mid">${d ? `${d} draw${d > 1 ? "s" : ""}` : "vs"}</div>${side(b)}</div>`;
}

RENDER.games = function renderGames() {
  const el = $("#view-games");
  const g = S.games[S.game];
  const tabs = `<div class="game-tabs">${GAMES.map(([k, l, e]) => `<button class="gt ${S.game === k ? "on" : ""}" data-act="pickGame" data-k="${k}"><span>${e}</span>${l}</button>`).join("")}</div>`;

  // Memory: update in place so cards can flip smoothly
  if (S.game === "mem" && g && $(".mem-board", el) && $(".mem-board", el).dataset.round === String(g.round)) {
    updateMemDom(g); scheduleMemResolve(g); return;
  }
  let body = "";
  if (!S.partner) body = `<div class="empty"><div class="big">🎮</div><p>Games unlock once your love has logged in for the first time.</p></div>`;
  else if (!g) { body = `<div class="empty"><div class="spinner"></div></div>`; ensureGame(S.game); }
  else body = { ttt: tttView, c4: c4View, mem: memView, wyr: wyrView }[S.game](g);
  el.innerHTML = tabs + body + `<div class="spacer"></div>`;
  if (S.game === "mem" && g) scheduleMemResolve(g);
};
actions.pickGame = (t) => { S.game = t.dataset.k; try { localStorage.setItem("game", S.game); } catch (_) {} RENDER.games(); };
actions.gameNew = (t) => {
  const id = t.dataset.k;
  const go = () => gameTx(id, (g) => defaultGame(id, g));
  const g = S.games[id];
  if (g && !g.winner && !g.over && !gameFresh(id, g)) {
    openSheet("Start a new round?", `<p class="muted center">The current round will be dropped.</p><div class="row gap"><button class="btn ghost grow" id="no">Keep playing</button><button class="btn primary grow" id="yes">New round</button></div>`,
      (w, close) => { $("#no", w).onclick = close; $("#yes", w).onclick = () => { close(); go(); }; }, { compact: true });
  } else go();
};
const newBtn = (id, g) => `<button class="btn ${g.winner || g.over ? "primary" : "ghost"} block" data-act="gameNew" data-k="${id}">${g.winner || g.over ? "Play again" : "New round"}</button>`;

/* --- Tic-Tac-Toe --- */
function tttView(g) {
  const cells = g.board.map((v, i) => `<button class="ttt-cell ${v ? "filled " + v : ""} ${g.line && g.line.includes(i) ? "win" : ""}" data-act="tttMove" data-i="${i}" ${v || g.winner ? "disabled" : ""} aria-label="Cell ${i + 1}">${v === "X" ? "✕" : v === "O" ? "◯" : ""}</button>`).join("");
  const sym = g.players[0] === S.me.uid ? "✕" : "◯";
  return `${scoreboard(g)}<div class="game-status ${g.winner === S.me.uid ? "win" : ""}">${statusText(g)}</div>
    <div class="ttt-board ${g.turn === S.me.uid && !g.winner ? "mine" : ""}">${cells}</div>
    <p class="muted center small">You are ${sym}</p>${newBtn("ttt", g)}`;
}
actions.tttMove = (t) => {
  const i = +t.dataset.i, me = S.me.uid;
  haptic(8);
  gameTx("ttt", (g) => {
    if (g.winner || g.turn !== me || g.board[i]) return null;
    const board = [...g.board], sym = g.players[0] === me ? "X" : "O";
    board[i] = sym;
    const line = TTT_LINES.find((l) => l.every((k) => board[k] === sym));
    if (line) return { board, winner: me, line, scores: { ...g.scores, [me]: (g.scores[me] || 0) + 1 } };
    if (board.every(Boolean)) return { board, winner: "draw", scores: { ...g.scores, draw: (g.scores.draw || 0) + 1 } };
    return { board, turn: g.players.find((p) => p !== me) };
  });
};

/* --- Connect 4 --- */
function findLine(board, idx, piece, W = 7, H = 6, need = 4) {
  const r0 = Math.floor(idx / W), c0 = idx % W;
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const cells = [idx];
    for (const sg of [1, -1]) {
      let r = r0 + dr * sg, c = c0 + dc * sg;
      while (r >= 0 && r < H && c >= 0 && c < W && board[r * W + c] === piece) { cells.push(r * W + c); r += dr * sg; c += dc * sg; }
    }
    if (cells.length >= need) return cells;
  }
  return null;
}
function c4View(g) {
  const cells = g.board.map((v, i) => `<button class="c4-cell ${v} ${g.line && g.line.includes(i) ? "win" : ""} ${g.last === i ? "last" : ""}" data-act="c4Drop" data-col="${i % 7}" ${g.winner ? "disabled" : ""} aria-label="Column ${(i % 7) + 1}"><i></i></button>`).join("");
  const mine = g.players[0] === S.me.uid ? "A" : "B";
  return `${scoreboard(g)}<div class="game-status ${g.winner === S.me.uid ? "win" : ""}">${statusText(g)}</div>
    <div class="c4-board ${g.turn === S.me.uid && !g.winner ? "mine" : ""}">${cells}</div>
    <p class="muted center small">You are <span class="dot ${mine}"></span></p>${newBtn("c4", g)}`;
}
actions.c4Drop = (t) => {
  const col = +t.dataset.col, me = S.me.uid;
  haptic(8);
  gameTx("c4", (g) => {
    if (g.winner || g.turn !== me) return null;
    const board = [...g.board];
    let r = -1;
    for (let k = 5; k >= 0; k--) if (!board[k * 7 + col]) { r = k; break; }
    if (r < 0) return null;
    const idx = r * 7 + col, piece = g.players[0] === me ? "A" : "B";
    board[idx] = piece;
    const line = findLine(board, idx, piece);
    if (line) return { board, last: idx, winner: me, line, scores: { ...g.scores, [me]: (g.scores[me] || 0) + 1 } };
    if (board.every(Boolean)) return { board, last: idx, winner: "draw", scores: { ...g.scores, draw: (g.scores.draw || 0) + 1 } };
    return { board, last: idx, turn: g.players.find((p) => p !== me) };
  });
};

/* --- Memory Match --- */
function memCards(g) {
  return g.deck.map((e, i) => {
    const up = g.matched[i] || g.flipped.includes(i);
    return `<button class="mc ${up ? "up" : ""} ${g.matched[i] ? "ok" : ""}" data-act="memFlip" data-i="${i}" aria-label="Card ${i + 1}"><span class="mc-in"><span class="mc-front">♥</span><span class="mc-back">${e}</span></span></button>`;
  }).join("");
}
const memPairsLine = (g) => `Pairs this round: You ${g.pairs[S.me.uid] || 0} · ${esc(pName())} ${g.pairs[S.partner.id] || 0}`;
function memView(g) {
  return `<div id="memTop">${scoreboard(g)}<div class="game-status ${g.winner === S.me.uid ? "win" : ""}">${statusText(g)}</div></div>
    <div class="mem-board" data-round="${g.round}">${memCards(g)}</div>
    <p class="muted center small" id="memPairs">${memPairsLine(g)}</p><div id="memNew">${newBtn("mem", g)}</div>`;
}
function updateMemDom(g) {
  $("#memTop").innerHTML = `${scoreboard(g)}<div class="game-status ${g.winner === S.me.uid ? "win" : ""}">${statusText(g)}</div>`;
  $$(".mem-board .mc").forEach((b, i) => {
    const up = g.matched[i] || g.flipped.includes(i);
    b.classList.toggle("up", !!up); b.classList.toggle("ok", !!g.matched[i]);
  });
  $("#memPairs").textContent = memPairsLine(g).replace("&amp;", "&");
  $("#memNew").innerHTML = newBtn("mem", g);
}
let memKey = "";
function scheduleMemResolve(g) {
  if (g.over || g.flipped.length !== 2) { memKey = ""; return; }
  const key = `${g.round}:${g.flipped.join(",")}`;
  if (key === memKey) return;
  memKey = key;
  setTimeout(() => {
    gameTx("mem", (x) => {
      if (x.over || x.flipped.length !== 2) return null;
      const [a, b] = x.flipped;
      if (x.deck[a] === x.deck[b]) {
        const matched = [...x.matched]; matched[a] = matched[b] = true;
        const pairs = { ...x.pairs, [x.turn]: (x.pairs[x.turn] || 0) + 1 };
        const out = { matched, flipped: [], pairs };
        if (matched.every(Boolean)) {
          const [p1, p2] = x.players;
          const w = pairs[p1] === pairs[p2] ? "draw" : pairs[p1] > pairs[p2] ? p1 : p2;
          out.over = true; out.winner = w;
          out.scores = w === "draw" ? { ...x.scores, draw: (x.scores.draw || 0) + 1 } : { ...x.scores, [w]: (x.scores[w] || 0) + 1 };
        }
        return out;
      }
      return { flipped: [], turn: x.players.find((p) => p !== x.turn) };
    });
  }, g.turn === S.me.uid ? 1100 : 3500);
}
actions.memFlip = (t) => {
  const i = +t.dataset.i, me = S.me.uid;
  haptic(6);
  gameTx("mem", (g) => {
    if (g.over || g.turn !== me || g.matched[i] || g.flipped.includes(i) || g.flipped.length >= 2) return null;
    return { flipped: [...g.flipped, i] };
  });
};

/* --- Would You Rather --- */
function wyrView(g) {
  const [A, B] = WYR[g.qIdx] || WYR[0];
  const me = S.me.uid, them = S.partner.id;
  const mine = (g.answers || {})[me], theirs = (g.answers || {})[them];
  const both = mine && theirs;
  const opt = (k, text) => {
    const chips = both ? `<div class="wyr-who">${mine === k ? avatar(me, "sm") : ""}${theirs === k ? avatar(them, "sm") : ""}</div>` : "";
    return `<button class="wyr-opt ${mine === k ? "mine" : ""} ${both && theirs === k ? "theirs" : ""}" data-act="wyrPick" data-k="${k}" ${mine ? "disabled" : ""}><small>${k === "A" ? "Option A" : "Option B"}</small>${esc(text)}${chips}</button>`;
  };
  const verdict = both ? (mine === theirs ? "💜 Same pick! You two are in sync." : "😄 Opposites attract!") : mine ? `Waiting for ${esc(pName())}…` : theirs ? `${esc(pName())} has answered — your turn!` : "Pick one. No take-backs.";
  return `<div class="scoreboard solo"><div class="sb-mid wide">In sync: <b>${g.synced || 0}</b> of ${g.total || 0} questions</div></div>
    <div class="wyr-card"><div class="wyr-q">Would you rather…</div>${opt("A", A)}<div class="wyr-or">or</div>${opt("B", B)}</div>
    <div class="game-status ${both && mine === theirs ? "win" : ""}">${verdict}</div>
    ${both ? `<button class="btn primary block" data-act="wyrNext">Next question →</button>` : ""}`;
}
actions.wyrPick = (t) => {
  const k = t.dataset.k, me = S.me.uid; haptic(8);
  gameTx("wyr", (g) => {
    if ((g.answers || {})[me]) return null;
    const answers = { ...(g.answers || {}), [me]: k };
    const other = g.players.find((p) => p !== me);
    const out = { answers };
    if (answers[other]) { out.total = (g.total || 0) + 1; out.synced = (g.synced || 0) + (answers[other] === k ? 1 : 0); }
    return out;
  });
};
actions.wyrNext = () => {
  gameTx("wyr", (g) => {
    const a = g.answers || {};
    if (!(a[g.players[0]] && a[g.players[1]])) return null;
    let seen = g.seen || [];
    let pool = WYR.map((_, i) => i).filter((i) => !seen.includes(i));
    if (!pool.length) { seen = []; pool = WYR.map((_, i) => i).filter((i) => i !== g.qIdx); }
    const q = pick(pool);
    return { qIdx: q, seen: [...seen, q], answers: {} };
  });
};

/* =====================================================================
   MEMORIES
   ===================================================================== */
async function compressImage(file, maxPx = 2000, quality = 0.85) {
  if (!file.type.startsWith("image/") || file.type === "image/gif" || file.type === "image/svg+xml") return file;
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, maxPx / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    canvas.getContext("2d").drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise((res) => canvas.toBlob(res, "image/jpeg", quality));
    if (!blob || (scale === 1 && blob.size > file.size)) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg", lastModified: file.lastModified });
  } catch (_) { return file; }
}

function postForm(url, fd, onProgress, parse, headers = {}) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    xhr.onload = () => {
      let r = {};
      try { r = JSON.parse(xhr.responseText); } catch (_) {}
      if (xhr.status >= 200 && xhr.status < 300) { try { resolve(parse(r)); } catch (e) { reject(new Error("Unexpected upload response")); } }
      else reject(new Error((r.error && (r.error.message || r.error)) || `Upload failed (${xhr.status})`));
    };
    xhr.onerror = () => reject(new Error("Network error"));
    xhr.send(fd);
  });
}

function uploadFile(file, folder, onProgress) {
  const isVideo = file.type.startsWith("video");
  const provider = isVideo ? APP.videoProvider : APP.imageProvider;
  if (provider === "dbimg") {
    const key = dbimgKey();
    if (!key) return Promise.reject(new Error("Add your dbimg API key in Settings (gear icon) first"));
    const fd = new FormData();
    fd.append("file", file);
    return postForm("https://dbimg.app/api/upload", fd, onProgress, (r) => {
      if (!r.directUrl) throw new Error("no url");
      return { url: /^https?:/.test(r.directUrl) ? r.directUrl : "https://dbimg.app" + r.directUrl, path: r.shortId || r.id || "", provider: "dbimg" };
    }, { Authorization: "Bearer " + key }).catch((e) => {
      throw e.message === "Network error" ? new Error("dbimg didn't accept the upload from this site (network/CORS). Switch provider in config.js") : e;
    });
  }
  if (provider === "imgbb") {
    const key = imgbbKey();
    if (!key) return Promise.reject(new Error("Add your imgbb API key in Settings (gear icon) first"));
    const fd = new FormData();
    fd.append("image", file);
    fd.append("name", `${folder}_${Date.now()}`);
    return postForm(`https://api.imgbb.com/1/upload?key=${encodeURIComponent(key)}`, fd, onProgress, (r) => ({
      url: r.data.url, path: r.data.delete_url || "", provider: "imgbb",
    }));
  }
  if (!provider || provider === "none") return Promise.reject(new Error(isVideo ? "Videos aren't enabled (set videoProvider in config.js)" : "No image provider set in config.js"));
  if (provider === "cloudinary") {
    return new Promise((resolve, reject) => {
      const { cloudName, uploadPreset } = cloudCfg();
      if (!cloudName || !uploadPreset) return reject(new Error("Add your Cloudinary details in Settings (gear icon) first"));
      const fd = new FormData();
      fd.append("file", file); fd.append("upload_preset", uploadPreset); fd.append("folder", "us-app/" + folder);
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`);
      xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
      xhr.onload = () => {
        try {
          const r = JSON.parse(xhr.responseText);
          if (xhr.status >= 200 && xhr.status < 300) resolve({ url: r.secure_url, path: r.public_id, provider: "cloudinary" });
          else reject(new Error((r.error && r.error.message) || "Upload failed"));
        } catch (e) { reject(e); }
      };
      xhr.onerror = () => reject(new Error("Network error"));
      xhr.send(fd);
    });
  }
  if (!storage) return Promise.reject(new Error("Storage isn't available"));
  const safe = file.name.replace(/[^\w.\-]+/g, "_").slice(-60);
  const r = sref(storage, `${folder}/${S.me.uid}/${Date.now()}_${safe}`);
  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(r, file, { contentType: file.type || "application/octet-stream" });
    task.on("state_changed", (s) => onProgress(s.bytesTransferred / s.totalBytes), reject,
      async () => resolve({ url: await getDownloadURL(r), path: r.fullPath, provider: "firebase" }));
  });
}

function filteredMemories() {
  const f = S.memFilter;
  if (f === "fav") return S.memories.filter((m) => m.fav);
  if (f !== "all") return S.memories.filter((m) => m.album === f);
  return S.memories;
}
const monthLabel = (k) => { const [y, m] = k.split("-").map(Number); return new Date(y, (m || 1) - 1, 1).toLocaleDateString([], { month: "long", year: "numeric" }); };
const mediaThumb = (m) => m.type === "video"
  ? `<video muted playsinline preload="metadata" src="${esc(m.url)}#t=0.1"></video><span class="play">▶</span>`
  : `<img loading="lazy" src="${esc(m.url)}" alt="${esc(m.caption || "")}">`;

RENDER.memories = function renderMemories() {
  const el = $("#view-memories");
  const albums = [...new Set(S.memories.map((m) => m.album).filter(Boolean))].sort();
  const f = S.memFilter;
  const list = filteredMemories();
  const chips = `<div class="chips">
    <button class="chip ${f === "all" ? "on" : ""}" data-act="memFilter" data-k="all">All</button>
    <button class="chip ${f === "fav" ? "on" : ""}" data-act="memFilter" data-k="fav">♥ Favorites</button>
    ${albums.map((a) => `<button class="chip ${f === a ? "on" : ""}" data-act="memFilter" data-k="${esc(a)}">${esc(a)}</button>`).join("")}</div>`;
  const now = new Date(), md = ymd(now).slice(5);
  const thr = f === "all" ? S.memories.filter((m) => (m.date || "").slice(5) === md && (m.date || "").slice(0, 4) < String(now.getFullYear())) : [];
  const throwback = thr.length ? `<div class="card throwback"><div class="card-title">On this day ✨</div><div class="tb-row">${thr.slice(0, 6).map((m) => {
    const yrs = now.getFullYear() - Number(m.date.slice(0, 4));
    return `<div class="tb" data-act="openMemory" data-id="${m.id}">${mediaThumb(m)}<span>${yrs} yr${yrs > 1 ? "s" : ""} ago</span></div>`;
  }).join("")}</div></div>` : "";

  let body;
  if (!list.length) {
    body = `<div class="empty"><div class="big">📸</div><p>${S.memories.length ? "Nothing here yet." : "No memories yet. Add your first photo or video from your phone's gallery."}</p></div>`;
  } else if (S.memView === "grid") {
    body = `<div class="mem-grid">${list.map((m) => `<button class="mem-tile" data-act="openMemory" data-id="${m.id}">${mediaThumb(m)}${m.fav ? '<span class="fav">♥</span>' : ""}</button>`).join("")}</div>`;
  } else {
    const groups = {};
    list.forEach((m) => { const k = (m.date || "").slice(0, 7); (groups[k] = groups[k] || []).push(m); });
    body = `<div class="timeline">${Object.keys(groups).sort().reverse().map((k) => `
      <div class="tl-month">${monthLabel(k)}</div>
      ${groups[k].map((m) => `<div class="tl-item" data-act="openMemory" data-id="${m.id}"><span class="tl-dot"></span>
        <div class="tl-card"><div class="tl-media">${mediaThumb(m)}</div>
        <div class="tl-meta"><b>${esc(m.caption || "A moment")}</b><small>${m.date ? fmtDate(parseYmd(m.date)) : ""}${m.album ? " · " + esc(m.album) : ""}${m.fav ? " · ♥" : ""}</small></div></div></div>`).join("")}`).join("")}</div>`;
  }
  el.innerHTML = `
    <div class="mem-top">
      <div class="seg slim"><button class="${S.memView === "grid" ? "on" : ""}" data-act="memView" data-k="grid">Grid</button><button class="${S.memView === "timeline" ? "on" : ""}" data-act="memView" data-k="timeline">Timeline</button></div>
      <div class="row gap"><button class="btn" data-act="openAdmin">⚙ Manage</button><button class="btn primary" data-act="addMemory">＋ Add</button></div>
    </div>
    ${chips}${throwback}${body}<div class="spacer"></div>`;
};
actions.memView = (t) => { S.memView = t.dataset.k; RENDER.memories(); };
actions.memFilter = (t) => { S.memFilter = t.dataset.k; RENDER.memories(); };

actions.addMemory = () => {
  const inp = document.createElement("input");
  inp.type = "file"; inp.accept = APP.videoProvider && APP.videoProvider !== "none" ? "image/*,video/*" : "image/*"; inp.multiple = true;
  inp.onchange = () => { if (inp.files.length) openUploadSheet([...inp.files]); };
  inp.click();
};

function openUploadSheet(files) {
  const albums = [...new Set(S.memories.map((m) => m.album).filter(Boolean))];
  const urls = files.map((f) => URL.createObjectURL(f));
  openSheet(`Add ${files.length} ${files.length > 1 ? "memories" : "memory"}`, `
    <div class="up-thumbs">${files.slice(0, 12).map((f, i) => f.type.startsWith("video")
      ? `<div class="up-t"><video muted playsinline src="${urls[i]}#t=0.1"></video><span class="play">▶</span></div>` : `<div class="up-t"><img src="${urls[i]}" alt=""></div>`).join("")}${files.length > 12 ? `<div class="up-t more">+${files.length - 12}</div>` : ""}</div>
    <label class="field"><span>Caption (optional)</span><textarea id="upCap" rows="2" maxlength="300" placeholder="What was this moment?"></textarea></label>
    <div class="row gap">
      <label class="field grow"><span>Date</span><input id="upDate" type="date" max="${ymd(new Date())}"><small class="muted">Blank = each file's own date</small></label>
      <label class="field grow"><span>Album</span><input id="upAlbum" list="albumList" maxlength="40" placeholder="e.g. Mombasa trip"><datalist id="albumList">${albums.map((a) => `<option value="${esc(a)}">`).join("")}</datalist></label>
    </div>
    <div class="progress" id="upProg" hidden><div></div></div>
    <button class="btn primary block" id="upGo">Upload</button>`,
    (w, close) => {
      $("#upGo", w).onclick = async () => {
        const cap = $("#upCap", w).value.trim(), dateOv = $("#upDate", w).value, album = $("#upAlbum", w).value.trim();
        const btn = $("#upGo", w), prog = $("#upProg", w), bar = $("div", prog);
        btn.disabled = true; prog.hidden = false;
        let ok = 0;
        for (let i = 0; i < files.length; i++) {
          let f = files[i];
          const isVideo = f.type.startsWith("video");
          if (isVideo && f.size > APP.maxVideoMB * 1048576) { toast(`${f.name} is over ${APP.maxVideoMB} MB — skipped`, 4000); continue; }
          btn.textContent = `Uploading ${i + 1} of ${files.length}…`;
          try {
            if (!isVideo) f = await compressImage(f, APP.imageMaxPx, 0.85);
            const up = await uploadFile(f, "memories", (p) => { bar.style.width = ((i + p) / files.length) * 100 + "%"; });
            await addDoc(collection(db, "memories"), {
              url: up.url, path: up.path, provider: up.provider, type: isVideo ? "video" : "image", caption: cap,
              date: dateOv || ymd(new Date(files[i].lastModified || Date.now())), album, fav: false, by: S.me.uid, createdAt: serverTimestamp(),
            });
            ok++;
          } catch (e) { console.error(e); toast(`Couldn't upload ${files[i].name}: ${e.code || e.message || "error"}`, 5000); }
        }
        urls.forEach((u) => URL.revokeObjectURL(u));
        if (ok) { toast(`${ok} saved 💜`); burstHearts(8); }
        close();
      };
    }, { onClose: () => urls.forEach((u) => URL.revokeObjectURL(u)) });
}

/* --- Lightbox --- */
let LB = { list: [], i: 0 };
actions.openMemory = (t) => {
  const list = S.tab === "memories" ? filteredMemories() : S.memories;
  const i = list.findIndex((m) => m.id === t.dataset.id);
  if (i >= 0) openLightbox(list, i);
};
function openLightbox(list, i) {
  LB = { list, i };
  renderLB();
  $("#lightbox").classList.add("open");
  document.body.classList.add("noscroll");
}
function closeLightbox() {
  $("#lightbox").classList.remove("open");
  document.body.classList.remove("noscroll");
  setTimeout(() => { if (!$("#lightbox").classList.contains("open")) $("#lightbox").innerHTML = ""; }, 250);
}
function renderLB() {
  const m = LB.list[LB.i]; if (!m) return closeLightbox();
  const isMem = !!m.id;
  const by = isMem && m.by ? nm(m.by) : "";
  $("#lightbox").innerHTML = `
    <div class="lb-top"><span class="lb-count">${LB.list.length > 1 ? `${LB.i + 1} / ${LB.list.length}` : ""}</span><div class="lb-tr">${m.type !== "video" ? '<button class="lb-btn" data-act="lbZoom" aria-label="Zoom in or out" title="Zoom">⤢</button>' : ""}<button class="lb-btn" data-act="lbClose" aria-label="Close">×</button></div></div>
    <div class="lb-stage">
      ${m.type === "video" ? `<video src="${esc(m.url)}" controls playsinline autoplay></video>` : `<img src="${esc(m.url)}" alt="${esc(m.caption || "")}">`}
      ${LB.list.length > 1 ? `<button class="lb-nav prev" data-act="lbPrev" aria-label="Previous">‹</button><button class="lb-nav next" data-act="lbNext" aria-label="Next">›</button>` : ""}
    </div>
    ${isMem ? `<div class="lb-bottom">
      <div class="lb-cap"><b>${esc(m.caption || "")}</b><small>${m.date ? fmtLong(parseYmd(m.date)) : ""}${m.album ? " · " + esc(m.album) : ""}${by ? " · added by " + esc(by) : ""}</small></div>
      <div class="lb-actions">
        <button class="lb-btn ${m.fav ? "on" : ""}" data-act="lbFav" aria-label="Favorite">${m.fav ? "♥" : "♡"}</button>
        <button class="lb-btn" data-act="lbEdit" aria-label="Edit">✎</button>
        <a class="lb-btn" href="${esc(m.url)}" target="_blank" rel="noopener" aria-label="Open original">⤓</a>
      </div></div>` : ""}`;
  $("#lightbox").classList.toggle("nopanel", !isMem);
  const st = $(".lb-stage");
  if (LB.zoom) st.classList.add("zoomed");
  const im = $("img", st);
  if (im) im.addEventListener("click", () => actions.lbZoom());
  let x0 = null;
  st.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
  st.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 60) (dx < 0 ? actions.lbNext : actions.lbPrev)();
  });
}
actions.lbClose = closeLightbox;
actions.lbNext = () => { if (LB.list.length > 1) { LB.i = (LB.i + 1) % LB.list.length; LB.zoom = false; renderLB(); } };
actions.lbPrev = () => { if (LB.list.length > 1) { LB.i = (LB.i - 1 + LB.list.length) % LB.list.length; LB.zoom = false; renderLB(); } };
actions.lbZoom = () => { LB.zoom = !LB.zoom; const st = $(".lb-stage"); if (st) st.classList.toggle("zoomed", LB.zoom); };
actions.lbFav = async () => {
  const m = LB.list[LB.i];
  await updateDoc(doc(db, "memories", m.id), { fav: !m.fav });
  m.fav = !m.fav; renderLB(); if (m.fav) { burstHearts(6); haptic(12); }
};
actions.lbEdit = () => editMemorySheet(LB.list[LB.i], renderLB);
function editMemorySheet(m, after) {
  const albums = [...new Set(S.memories.map((x) => x.album).filter(Boolean))];
  openSheet("Edit memory", `
    <label class="field"><span>Caption</span><textarea id="eCap" rows="3" maxlength="300">${esc(m.caption || "")}</textarea></label>
    <div class="row gap">
      <label class="field grow"><span>Date</span><input id="eDate" type="date" value="${esc(m.date || "")}"></label>
      <label class="field grow"><span>Album</span><input id="eAlbum" list="albumList2" maxlength="40" value="${esc(m.album || "")}"><datalist id="albumList2">${albums.map((a) => `<option value="${esc(a)}">`).join("")}</datalist></label>
    </div>
    <button class="btn primary block" id="eSave">Save</button>`,
    (w, close) => {
      $("#eSave", w).onclick = async () => {
        const patch = { caption: $("#eCap", w).value.trim(), date: $("#eDate", w).value || m.date, album: $("#eAlbum", w).value.trim() };
        await updateDoc(doc(db, "memories", m.id), patch);
        Object.assign(m, patch); after && after(); close();
      };
    });
}
document.addEventListener("keydown", (e) => {
  if (!$("#lightbox").classList.contains("open")) return;
  if (e.key === "Escape") closeLightbox();
  if (e.key === "ArrowRight") actions.lbNext();
  if (e.key === "ArrowLeft") actions.lbPrev();
});


/* =====================================================================
   MEMORIES ADMIN  (manage / bulk-edit everything in one place)
   ===================================================================== */
const ADM = { view: "memories", el: null, q: "", album: "all", type: "all", fav: false, sort: "new", sel: new Set() };

async function run(fn, okMsg) {
  try { await fn(); if (okMsg) toast(okMsg); }
  catch (e) { console.error(e); toast("Couldn't save. Check your connection and rules."); }
}
async function batchUpdate(ids, patch) {
  for (let i = 0; i < ids.length; i += 400) {
    const b = writeBatch(db);
    ids.slice(i, i + 400).forEach((id) => b.update(doc(db, "memories", id), patch));
    await b.commit();
  }
}
function admFiltered() {
  const q = ADM.q.trim().toLowerCase();
  let list = S.memories.filter((m) =>
    (ADM.album === "all" || (ADM.album === "__none" ? !m.album : m.album === ADM.album)) &&
    (ADM.type === "all" || m.type === ADM.type) && (!ADM.fav || m.fav) &&
    (!q || (m.caption || "").toLowerCase().includes(q) || (m.album || "").toLowerCase().includes(q)));
  if (ADM.sort === "old") list = [...list].reverse();
  return list;
}
function admRow(m) {
  const sel = ADM.sel.has(m.id);
  return `<div class="adm-row ${sel ? "sel" : ""}">
    <input type="checkbox" data-act="admSel" data-id="${m.id}" ${sel ? "checked" : ""} aria-label="Select">
    <div class="adm-thumb" data-act="admOpen" data-id="${m.id}">${mediaThumb(m)}</div>
    <div class="adm-info grow" data-act="admEdit" data-id="${m.id}"><b>${esc(m.caption || "No caption")}</b>
      <small>${m.date ? fmtDate(parseYmd(m.date)) : "No date"} · ${m.type === "video" ? "Video" : "Photo"}${m.album ? " · " + esc(m.album) : ""}${m.by ? " · " + esc(nm(m.by)) : ""}</small></div>
    <div class="adm-acts">
      <button class="icon-btn sm ${m.fav ? "fav-on" : ""}" data-act="admFav" data-id="${m.id}" aria-label="Favorite">${m.fav ? "♥" : "♡"}</button>
      <button class="icon-btn sm" data-act="admEdit" data-id="${m.id}" aria-label="Edit">✎</button>
      <button class="icon-btn sm" data-act="admDel" data-id="${m.id}" aria-label="Delete">🗑</button>
    </div></div>`;
}
function renderAdmin() {
  if (!ADM.el) return;
  const delItems = admDeletedItems();
  $("#admTabM", ADM.el).classList.toggle("on", ADM.view !== "deleted");
  const dt = $("#admTabD", ADM.el);
  dt.classList.toggle("on", ADM.view === "deleted");
  dt.textContent = `Deleted${delItems.length ? ` (${delItems.length})` : ""}`;
  $(".adm-body", ADM.el).classList.toggle("deleted-view", ADM.view === "deleted");
  if (ADM.view === "deleted") {
    $("#admStats", ADM.el).textContent = delItems.length ? `${delItems.length} deleted` : "";
    $("#admDeleted", ADM.el).innerHTML = admDeletedHTML(delItems);
    return;
  }
  const all = S.memories, ids = new Set(all.map((m) => m.id));
  [...ADM.sel].forEach((id) => { if (!ids.has(id)) ADM.sel.delete(id); });
  const albums = {};
  all.forEach((m) => { if (m.album) albums[m.album] = (albums[m.album] || 0) + 1; });
  if (ADM.album !== "all" && ADM.album !== "__none" && !albums[ADM.album]) ADM.album = "all";
  const photos = all.filter((m) => m.type !== "video").length;
  $("#admStats", ADM.el).textContent = `${photos} photos · ${all.length - photos} videos · ${all.filter((m) => m.fav).length} ♥`;
  const none = all.filter((m) => !m.album).length;
  const alb = (k, label, n, extra = "") => `<div class="alb ${ADM.album === k ? "on" : ""}"><button class="alb-name" data-act="admAlbum" data-k="${esc(k)}">${esc(label)} <i>${n}</i></button>${extra}</div>`;
  $("#admAlbums", ADM.el).innerHTML = alb("all", "All", all.length) + alb("__none", "No album", none) +
    Object.keys(albums).sort().map((k) => alb(k, k, albums[k],
      `<button class="icon-btn sm" data-act="admRenameAlbum" data-k="${esc(k)}" aria-label="Rename album">✎</button><button class="icon-btn sm" data-act="admDelAlbum" data-k="${esc(k)}" aria-label="Remove album">×</button>`)).join("");
  const list = admFiltered();
  const allSel = list.length && list.every((m) => ADM.sel.has(m.id));
  const n = ADM.sel.size;
  $("#admBulk", ADM.el).innerHTML = `
    <label class="check-row"><input type="checkbox" data-act="admSelAll" ${allSel ? "checked" : ""}> ${n ? `<b>${n} selected</b>` : `Select all ${list.length} shown`}</label>
    ${n ? `<div class="adm-bulk-btns"><button class="btn small" data-act="admBulkEdit">✎ Edit</button><button class="btn small" data-act="admBulkFav" data-v="1">♥ Favorite</button><button class="btn small" data-act="admBulkFav" data-v="0">♡ Unfavorite</button><button class="btn small danger" data-act="admBulkDel">🗑 Delete</button><button class="link small" data-act="admClear">Clear</button></div>` : ""}`;
  $("#admList", ADM.el).innerHTML = list.length ? list.map(admRow).join("") : `<div class="empty"><div class="big">🔎</div><p>${all.length ? "Nothing matches these filters." : "No memories yet."}</p></div>`;
}
function closeAdmin() {
  if (!ADM.el) return;
  const el = ADM.el; ADM.el = null; ADM.sel.clear(); ADM.view = "memories";
  el.classList.remove("in"); setTimeout(() => el.remove(), 250);
  if (!$("#lightbox").classList.contains("open")) document.body.classList.remove("noscroll");
}
actions.closeAdmin = closeAdmin;
let adminUntil = 0;
const adminPass = () => String(APP.adminPassword || "jay").trim().toLowerCase();
function askAdminPass(then) {
  openSheet("Admin", `
    <p class="muted small">Enter the admin password to manage memories and deleted items.</p>
    <label class="field"><span>Password</span><input id="admPass" type="password" autocomplete="off" autocapitalize="off" placeholder="Admin password"></label>
    <p class="error" id="admErr"></p>
    <button class="btn primary block" id="admGo">Unlock</button>`,
    (w, close) => {
      const go = () => {
        if ($("#admPass", w).value.trim().toLowerCase() === adminPass()) { adminUntil = Date.now() + 10 * 60000; close(); setTimeout(then, 260); }
        else { $("#admErr", w).textContent = "Wrong password."; haptic([20, 40, 20]); }
      };
      $("#admGo", w).onclick = go;
      $("#admPass", w).addEventListener("keydown", (e) => e.key === "Enter" && go());
      setTimeout(() => $("#admPass", w).focus(), 300);
    }, { compact: true });
}
actions.openAdmin = () => {
  if (ADM.el) return;
  if (Date.now() < adminUntil) openAdminReal(); else askAdminPass(openAdminReal);
};
function openAdminReal() {
  if (ADM.el) return;
  ADM.sel.clear();
  const el = document.createElement("div");
  el.className = "admin";
  el.innerHTML = `
    <div class="adm-head"><button class="icon-btn" data-act="closeAdmin" aria-label="Close">←</button><h2>Manage memories</h2><span class="adm-stats" id="admStats"></span></div>
    <div class="adm-tabs"><div class="seg"><button id="admTabM" class="on" data-act="admView" data-k="memories">Memories</button><button id="admTabD" data-act="admView" data-k="deleted">Deleted</button></div></div>
    <div class="adm-body">
      <aside class="adm-side"><div class="card"><div class="card-title">Albums</div><div class="adm-albums" id="admAlbums"></div></div></aside>
      <section class="adm-main">
        <div class="adm-tools">
          <input id="admQ" type="search" placeholder="Search captions or albums…" value="${esc(ADM.q)}">
          <select id="admType"><option value="all">Photos &amp; videos</option><option value="image">Photos</option><option value="video">Videos</option></select>
          <select id="admSort"><option value="new">Newest first</option><option value="old">Oldest first</option></select>
          <label class="check-row"><input id="admFav" type="checkbox"> ♥ only</label>
        </div>
        <div class="adm-bulk" id="admBulk"></div>
        <div id="admList"></div>
        <div id="admDeleted" class="adm-deleted"></div>
      </section>
    </div>`;
  document.body.append(el); ADM.el = el;
  document.body.classList.add("noscroll");
  requestAnimationFrame(() => el.classList.add("in"));
  $("#admQ", el).addEventListener("input", (e) => { ADM.q = e.target.value; renderAdmin(); });
  $("#admType", el).value = ADM.type; $("#admType", el).addEventListener("change", (e) => { ADM.type = e.target.value; renderAdmin(); });
  $("#admSort", el).value = ADM.sort; $("#admSort", el).addEventListener("change", (e) => { ADM.sort = e.target.value; renderAdmin(); });
  $("#admFav", el).checked = ADM.fav; $("#admFav", el).addEventListener("change", (e) => { ADM.fav = e.target.checked; renderAdmin(); });
  renderAdmin();
}
actions.admView = (t) => { ADM.view = t.dataset.k; renderAdmin(); };
actions.admAlbum = (t) => { ADM.album = t.dataset.k; renderAdmin(); };
actions.admSel = (t) => { t.checked ? ADM.sel.add(t.dataset.id) : ADM.sel.delete(t.dataset.id); renderAdmin(); };
actions.admSelAll = (t) => {
  const list = admFiltered();
  if (t.checked) list.forEach((m) => ADM.sel.add(m.id)); else list.forEach((m) => ADM.sel.delete(m.id));
  renderAdmin();
};
actions.admClear = () => { ADM.sel.clear(); renderAdmin(); };
actions.admOpen = (t) => {
  const list = admFiltered(), i = list.findIndex((m) => m.id === t.dataset.id);
  if (i >= 0) openLightbox(list, i);
};
actions.admEdit = (t) => { const m = S.memories.find((x) => x.id === t.dataset.id); if (m) editMemorySheet(m, renderAdmin); };
actions.admFav = (t) => {
  const m = S.memories.find((x) => x.id === t.dataset.id); if (!m) return;
  run(() => updateDoc(doc(db, "memories", m.id), { fav: !m.fav }));
};
actions.admDel = (t) => deleteMemories([t.dataset.id]);
actions.admBulkDel = () => deleteMemories([...ADM.sel]);
actions.admBulkFav = (t) => { const ids = [...ADM.sel]; run(() => batchUpdate(ids, { fav: t.dataset.v === "1" }), `Updated ${ids.length}`); };

actions.admBulkEdit = () => {
  const ids = [...ADM.sel]; if (!ids.length) return;
  const albums = [...new Set(S.memories.map((m) => m.album).filter(Boolean))];
  openSheet(`Edit ${ids.length} selected`, `
    <p class="muted small">Leave a field empty to keep it as it is.</p>
    <label class="field"><span>Caption</span><textarea id="beCap" rows="2" maxlength="300"></textarea></label>
    <div class="row gap">
      <label class="field grow"><span>Date</span><input id="beDate" type="date"></label>
      <label class="field grow"><span>Album</span><input id="beAlbum" list="beAlbums" maxlength="40"><datalist id="beAlbums">${albums.map((a) => `<option value="${esc(a)}">`).join("")}</datalist></label>
    </div>
    <label class="check-row"><input id="beNoAlbum" type="checkbox"> Remove from album</label>
    <button class="btn primary block" id="beGo">Apply to ${ids.length}</button>`,
    (w, close) => {
      $("#beGo", w).onclick = async () => {
        const patch = {}, cap = $("#beCap", w).value.trim(), date = $("#beDate", w).value, album = $("#beAlbum", w).value.trim();
        if (cap) patch.caption = cap;
        if (date) patch.date = date;
        if ($("#beNoAlbum", w).checked) patch.album = ""; else if (album) patch.album = album;
        if (!Object.keys(patch).length) return toast("Nothing to change");
        close();
        await run(() => batchUpdate(ids, patch), `Updated ${ids.length}`);
      };
    });
};

function deleteMemories(ids) {
  if (!ids.length) return;
  openSheet(`Move ${ids.length} ${ids.length > 1 ? "memories" : "memory"} to Deleted?`,
    `<p class="muted center">They disappear from the app for both of you. You can restore them, or erase them forever, from the <b>Deleted</b> tab.</p>
     <div class="row gap"><button class="btn ghost grow" id="no">Keep</button><button class="btn danger grow" id="yes">Delete</button></div>`,
    (w, close) => {
      $("#no", w).onclick = close;
      $("#yes", w).onclick = async () => {
        close();
        await run(async () => {
          await batchUpdate(ids, { deleted: true, deletedAt: serverTimestamp(), deletedBy: S.me.uid });
          ids.forEach((id) => ADM.sel.delete(id));
        }, `Moved ${ids.length} to Deleted`);
      };
    }, { compact: true });
}

function admDeletedItems() {
  const mem = S.memoriesDeleted.map((m) => ({ kind: "mem", id: m.id, at: ts(m.deletedAt) || ts(m.createdAt) || new Date(0), m }));
  const msg = S.msgs.filter((x) => x.deleted).map((x) => ({ kind: "msg", id: x.id, at: ts(x.deletedAt) || x.createdAt, m: x }));
  return [...mem, ...msg].sort((x, y) => y.at - x.at);
}
function admDeletedHTML(items) {
  if (!items.length) return `<div class="empty"><div class="big">🗑️</div><p>Nothing deleted. Deleted memories and chat messages show up here, and you can restore them or erase them forever.</p></div>`;
  const row = (it) => {
    const m = it.m, who = m.deletedBy ? nm(m.deletedBy) : "";
    const when = `Deleted ${ago(it.at)}${who ? " by " + esc(who) : ""}`;
    const body = it.kind === "mem"
      ? `<div class="adm-thumb" data-act="admOpenDeleted" data-id="${m.id}">${mediaThumb(m)}</div>
         <div class="adm-info grow"><b>${esc(m.caption || (m.type === "video" ? "Video" : "Photo"))}</b><small>Memory${m.date ? " · " + fmtDate(parseYmd(m.date)) : ""}${m.album ? " · " + esc(m.album) : ""}</small><small>${when}</small></div>`
      : `<div class="adm-thumb msgicon">${m.imageUrl ? `<img src="${esc(m.imageUrl)}" alt="">` : "💬"}</div>
         <div class="adm-info grow"><b>${esc(m.text || "📷 Photo")}</b><small>Message from ${esc(nm(m.from))} · ${fmtDate(m.createdAt)} ${fmtTime(m.createdAt)}</small><small>${when}</small></div>`;
    return `<div class="adm-row">${body}<div class="adm-acts"><button class="btn small" data-act="admRestore" data-kind="${it.kind}" data-id="${it.id}">↩ Restore</button><button class="btn small danger" data-act="admPurge" data-kind="${it.kind}" data-id="${it.id}">Delete forever</button></div></div>`;
  };
  return `<div class="adm-del-head"><p class="muted small">Hidden from the app. Restore them, or erase them forever.</p><button class="btn small danger" data-act="admEmpty">Delete everything forever</button></div>${items.map(row).join("")}`;
}
actions.admOpenDeleted = (t) => {
  const i = S.memoriesDeleted.findIndex((m) => m.id === t.dataset.id);
  if (i >= 0) openLightbox(S.memoriesDeleted, i);
};
actions.admRestore = (t) => {
  const col = t.dataset.kind === "mem" ? "memories" : "chat";
  run(() => updateDoc(doc(db, col, t.dataset.id), { deleted: false, deletedAt: deleteField(), deletedBy: deleteField() }), "Restored");
};
function purgeItems(items) {
  if (!items.length) return;
  openSheet(items.length > 1 ? `Delete ${items.length} items forever?` : "Delete forever?",
    `<p class="muted center">This can't be undone. Photos and videos hosted on Cloudinary or imgbb stay in that account; delete them there too if you want them gone.</p>
     <div class="row gap"><button class="btn ghost grow" id="no">Cancel</button><button class="btn danger grow" id="yes">Delete forever</button></div>`,
    (w, close) => {
      $("#no", w).onclick = close;
      $("#yes", w).onclick = async () => {
        close();
        const mems = S.memoriesDeleted.filter((m) => items.some((it) => it.kind === "mem" && it.id === m.id));
        await run(async () => {
          for (let i = 0; i < items.length; i += 400) {
            const b = writeBatch(db);
            items.slice(i, i + 400).forEach((it) => b.delete(doc(db, it.kind === "mem" ? "memories" : "chat", it.id)));
            await b.commit();
          }
          mems.forEach((m) => { if (m.provider === "firebase" && m.path && storage) deleteObject(sref(storage, m.path)).catch(() => {}); });
        }, "Deleted forever");
      };
    }, { compact: true });
}
actions.admPurge = (t) => purgeItems([{ kind: t.dataset.kind, id: t.dataset.id }]);
actions.admEmpty = () => purgeItems(admDeletedItems().map((it) => ({ kind: it.kind, id: it.id })));

actions.admRenameAlbum = (t) => {
  const old = t.dataset.k;
  openSheet("Rename album", `
    <label class="field"><span>Album name</span><input id="alN" maxlength="40" value="${esc(old)}"></label>
    <p class="muted small">If that name already exists, the two albums merge.</p>
    <button class="btn primary block" id="alGo">Save</button>`,
    (w, close) => {
      $("#alGo", w).onclick = async () => {
        const nn = $("#alN", w).value.trim();
        if (!nn || nn === old) return close();
        const ids = S.memories.filter((m) => m.album === old).map((m) => m.id);
        close();
        await run(() => batchUpdate(ids, { album: nn }), `Renamed (${ids.length} updated)`);
        if (ADM.album === old) ADM.album = nn;
      };
    });
};
actions.admDelAlbum = (t) => {
  const old = t.dataset.k;
  openSheet(`Remove album “${old}”?`, `<p class="muted center">The photos and videos stay. They just won't be in this album any more.</p>
    <div class="row gap"><button class="btn ghost grow" id="no">Keep</button><button class="btn danger grow" id="yes">Remove album</button></div>`,
    (w, close) => {
      $("#no", w).onclick = close;
      $("#yes", w).onclick = async () => {
        const ids = S.memories.filter((m) => m.album === old).map((m) => m.id);
        close();
        await run(() => batchUpdate(ids, { album: "" }), "Album removed");
      };
    }, { compact: true });
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && ADM.el && !$("#sheet-root").children.length && !$("#lightbox").classList.contains("open")) closeAdmin();
});

/* =====================================================================
   PUSH NOTIFICATIONS (Firebase Cloud Messaging)
   ===================================================================== */
async function registerFcm() {
  if (!APP.vapidKey || !app) return;
  try {
    const { getMessaging, getToken, isSupported } = await import("https://www.gstatic.com/firebasejs/11.0.2/firebase-messaging.js");
    if (!(await isSupported())) return;
    const reg = await navigator.serviceWorker.ready;
    const token = await getToken(getMessaging(app), { vapidKey: APP.vapidKey, serviceWorkerRegistration: reg });
    if (token) await upUser({ fcmTokens: arrayUnion(token) });
  } catch (e) { console.warn("FCM setup", e); }
}
async function enablePush() {
  if (!("Notification" in window)) return toast("Notifications aren't supported on this device");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") return toast("Notifications are blocked in your browser settings");
  toast("Notifications on 🔔");
  registerFcm();
}
function setupPushIfGranted() {
  if ("Notification" in window && Notification.permission === "granted") registerFcm();
}


/* =====================================================================
   PASSCODE LOCK  (per device, stored hashed on this device only)
   ===================================================================== */
const LOCK_KEY = "us_lock", LOCK_DELAY_KEY = "us_lock_delay";
const lockInfo = () => { try { return JSON.parse(localStorage.getItem(LOCK_KEY) || "null"); } catch (_) { return null; } };
async function pinHash(pin, salt) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + ":" + pin));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function setPin(pin) {
  const salt = [...crypto.getRandomValues(new Uint32Array(4))].join("-");
  localStorage.setItem(LOCK_KEY, JSON.stringify({ salt, hash: await pinHash(pin, salt), len: pin.length }));
}
async function checkPin(pin) {
  const l = lockInfo();
  return !!l && (await pinHash(pin, l.salt)) === l.hash;
}
let lockOpen = false;
function showLock() {
  const info = lockInfo();
  if (!info || lockOpen) return;
  lockOpen = true;
  const el = document.createElement("div");
  el.id = "lock";
  el.innerHTML = `<div class="lock-card"><div class="lock-heart">♥</div><h2>Enter passcode</h2>
    <div class="lock-dots" id="lkDots">${"<i></i>".repeat(info.len)}</div><p class="lock-msg" id="lkMsg"></p>
    <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button data-k="${n}">${n}</button>`).join("")}<span></span><button data-k="0">0</button><button data-k="del" aria-label="Delete">⌫</button></div>
    <button class="link" id="lkForgot">Forgot passcode?</button></div>`;
  document.body.append(el);
  let val = "", busy = false, fails = 0, until = 0;
  const dots = () => $$("#lkDots i", el).forEach((d, i) => d.classList.toggle("on", i < val.length));
  const say = (m) => { $("#lkMsg", el).textContent = m || ""; };
  const finish = () => {
    document.removeEventListener("keydown", onKey);
    lockOpen = false; el.classList.add("out"); setTimeout(() => el.remove(), 260);
  };
  const press = async (k) => {
    if (busy) return;
    if (Date.now() < until) return say(`Too many tries. Wait ${Math.ceil((until - Date.now()) / 1000)}s.`);
    say("");
    if (k === "del") val = val.slice(0, -1); else if (val.length < info.len) val += k;
    dots();
    if (val.length !== info.len) return;
    busy = true;
    const ok = await checkPin(val);
    if (ok) finish();
    else {
      fails++; val = ""; haptic([30, 50, 30]);
      const d = $("#lkDots", el); d.classList.remove("shake"); void d.offsetWidth; d.classList.add("shake");
      setTimeout(dots, 250);
      if (fails >= 5) { until = Date.now() + 30000; fails = 0; say("Too many tries. Wait 30 seconds."); } else say("Wrong passcode");
    }
    busy = false;
  };
  const onKey = (e) => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === "Backspace") press("del"); };
  document.addEventListener("keydown", onKey);
  el.addEventListener("click", (e) => { const b = e.target.closest("[data-k]"); if (b) { haptic(6); press(b.dataset.k); } });
  $("#lkForgot", el).onclick = async () => {
    if (!confirm("Forgot your passcode?\n\nThis removes the passcode from this device and signs you out. You can log in again with your email and password.")) return;
    try { localStorage.removeItem(LOCK_KEY); } catch (_) {}
    finish();
    if (auth) { try { await signOut(auth); } catch (_) {} }
  };
}
function lockSheet() {
  const cur = lockInfo();
  const field = (id, label) => `<label class="field"><span>${label}</span><input id="${id}" type="password" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="6"></label>`;
  openSheet(cur ? "Change passcode" : "Set a passcode", `
    ${cur ? field("lkCur", "Current passcode") : ""}
    ${field("lkNew", "New passcode (4 to 6 digits)")}
    ${field("lkNew2", "Repeat new passcode")}
    <p class="error" id="lkErr"></p>
    <button class="btn primary block" id="lkSave">Save passcode</button>
    ${cur ? '<button class="btn ghost block" id="lkOff">Turn passcode off</button>' : ""}
    <p class="muted small">This lock is only for this phone or computer. Your girlfriend can set her own. It keeps other people out if they pick up your device.</p>`,
    (w, close) => {
      const err = (m) => { $("#lkErr", w).textContent = m; haptic([20, 40, 20]); };
      const curOk = async () => !cur || (await checkPin($("#lkCur", w).value.trim()));
      $("#lkSave", w).onclick = async () => {
        if (!(await curOk())) return err("Current passcode is wrong.");
        const p = $("#lkNew", w).value.trim();
        if (!/^\d{4,6}$/.test(p)) return err("Use 4 to 6 digits.");
        if (p !== $("#lkNew2", w).value.trim()) return err("The two passcodes don't match.");
        await setPin(p); close(); toast("Passcode saved 🔒");
      };
      const off = $("#lkOff", w);
      if (off) off.onclick = async () => {
        if (!(await curOk())) return err("Enter your current passcode to turn it off.");
        try { localStorage.removeItem(LOCK_KEY); } catch (_) {}
        close(); toast("Passcode turned off");
      };
    });
}
let hiddenAt = 0;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { hiddenAt = Date.now(); return; }
  if (!lockInfo() || !hiddenAt) return;
  const delay = Number(localStorage.getItem(LOCK_DELAY_KEY) || 60);
  if (Date.now() - hiddenAt >= delay * 1000) showLock();
});


/* =====================================================================
   BACK BUTTON  (phone back / browser back works inside the app)
   ===================================================================== */
function handleBack() {
  if (lockOpen) return true;                                   // can't back out of the lock screen
  const sheets = $$(".sheet-wrap.open");
  if (sheets.length) { const s = sheets[sheets.length - 1]; if (!s.dataset.locked && s._close) s._close(); return true; }
  if ($("#lightbox").classList.contains("open")) { closeLightbox(); return true; }
  if (ADM.el) { if (ADM.view === "deleted") { ADM.view = "memories"; renderAdmin(); } else closeAdmin(); return true; }
  const stages = $$(".stage");
  if (stages.length) { stages[stages.length - 1].remove(); return true; }
  if (S.me && !$("#app").hidden) {
    const prev = tabStack.pop();
    if (prev) { setTab(prev, true); return true; }
    if (S.tab !== "home") { setTab("home", true); return true; }
  }
  return false;
}
let lastBack = 0, exitingApp = false;
function armBack() {
  // Chrome ignores history entries made before a real tap finishes (touchstart/pointerdown don't count),
  // so arm on pointerup/click/keydown, and re-check on every tap.
  const st = history.state;
  if (!st || !st.us) { history.replaceState({ us: "guard" }, ""); history.pushState({ us: "app" }, ""); }
  else if (st.us === "guard") history.pushState({ us: "app" }, "");
}
["pointerup", "click", "touchend", "keydown"].forEach((ev) => window.addEventListener(ev, armBack, { capture: true, passive: true }));
window.addEventListener("popstate", (e) => {
  if (exitingApp) return;
  if (!e.state || e.state.us !== "guard") return;
  if (handleBack()) { history.pushState({ us: "app" }, ""); return; }
  if (Date.now() - lastBack < 2500) { exitingApp = true; history.back(); return; }
  lastBack = Date.now();
  toast("Press back again to exit");
  history.pushState({ us: "app" }, "");
});

/* =====================================================================
   BOOT
   ===================================================================== */
if (lockInfo()) showLock();
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("service-worker.js").catch((e) => console.warn("SW", e)));
}
if (!configured) {
  $("#configNotice").hidden = false;
  show("login");
} else {
  onAuthStateChanged(auth, onUser);
}
