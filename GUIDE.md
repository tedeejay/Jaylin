# Us — setup guide (beginner friendly)

You'll go from nothing to an installed app on both phones. Allow about 30–40 minutes.
No coding needed — you only edit **config.js** and the two **rules** files.

> **Read this first — photos and videos.**
> Firebase's own **Cloud Storage now requires the "Blaze" pay-as-you-go plan** (credit card on file). Everything else (login, chat, letters, games, countdowns) works on the free **Spark** plan.
> So this app uploads photos **and videos** to **dbimg** (free, up to 75 MB per file). You paste its API key **inside the app** (Settings), not in code.

---

## What's in the folder

| File | What it does |
|---|---|
| `index.html`, `style.css`, `app.js` | The app |
| `config.js` | **Your settings — the only file you edit** |
| `manifest.json`, `service-worker.js`, `icons/` | Make it installable like a real app |
| `firestore.rules`, `storage.rules` | Security: only you two get in |
| `functions/` | Optional, only for push when the app is closed |

---

## Step 1 — Create the Firebase project

1. Go to <https://console.firebase.google.com> and sign in with a Google account.
2. Click **Create a project** → name it (e.g. `us-app`) → **Continue**.
3. Turn **Google Analytics off** (not needed) → **Create project** → **Continue**.

## Step 2 — Register the web app and copy the config

1. On the project home page click the **`</>` (Web)** icon.
2. Nickname: `us` → leave "Firebase Hosting" **unticked** → **Register app**.
3. You'll see a block of code with `const firebaseConfig = { apiKey: "...", ... }`. **Keep this page open** (or copy it somewhere) — you need it in Step 8.

## Step 3 — Turn on login (Authentication)

1. Left menu: **Build → Authentication → Get started**.
2. **Email/Password** → switch **Enable** on → **Save**.

## Step 4 — Create your two accounts

1. Still in Authentication, open the **Users** tab → **Add user**.
2. Add **your** email + a password. Then add **her** email + a password.
3. **Write both emails in lowercase** (e.g. `alex@gmail.com`). You'll need them in the rules.
4. Tell her her password — she can change it later with "Forgot password?" on the login screen.

> Nobody else can sign up: the app has no sign-up button, and the rules in Steps 5 and 6 block every other email anyway.

## Step 5 — Create the database (Firestore) and lock it

1. **Build → Firestore Database → Create database**.
2. Pick the closest location to you → **Next**.
3. Choose **Start in production mode** → **Create**.
4. Open the **Rules** tab. Delete everything there and paste the contents of **`firestore.rules`**.
5. In the pasted text, replace `YOUR_EMAIL@example.com` and `HER_EMAIL@example.com` with your two lowercase emails.
6. Click **Publish**.

## Step 6 — Photos & videos: get a dbimg API key (free)

1. Go to <https://dbimg.app>, create a free account, and open its **Developers / API** page to create an **API key** (it looks like `dbimg_...`). Copy it.
2. You'll paste it **inside the app** in Step 12 (Settings, gear icon, "dbimg API key"). Your girlfriend doesn't need to — it's saved to your private database and shared automatically.
3. You can skip Firebase Storage and `storage.rules` completely.

**Uploading (no code ever):** Memories → ＋ Add → pick photos/videos from your phone gallery → caption / date / album → Upload. The 📷 button in chat uses the same route. Photos are shrunk on your phone first.

**Good to know:**
- Videos up to **75 MB** each. Longer clips: trim them first.
- Free dbimg API keys allow about **1,000 uploads a day**, far more than you need.
- Files are stored at hard-to-guess links, not behind your login. Anyone with a specific link could open that one file.
- Deleting a memory in the app removes it from the app, not from your dbimg account (delete it there if you want it gone).
- Check dbimg's current terms and limits on their site; free tiers change.
- **If uploads fail with a "network/CORS" message**, dbimg isn't allowing uploads from your site. Open `config.js` and change both providers: `imageProvider: "imgbb"` (free key at <https://api.imgbb.com>, paste it into `imgbb: { apiKey }`) and `videoProvider: "none"` (photos only) or `"cloudinary"`.

## Step 7 — (Optional) Allow your site address

After Step 10 you'll have an address like `yourname.github.io`. In **Authentication → Settings → Authorized domains → Add domain**, add `yourname.github.io`. This is only needed for some features (like password-reset links), but it's safe to add.

## Step 8 — Paste your config into `config.js`

1. Open `config.js` in any text editor (Notepad is fine).
2. Replace each `PASTE_...` value with the matching value from Step 2.
3. Save.

> The `apiKey` is **not a secret** for web apps — it only identifies your project. Your **rules** are what keep strangers out.

## Step 9 — Put it on GitHub

1. Create a free account at <https://github.com> if you don't have one.
2. Click **+ → New repository**. Name it (e.g. `us`). Choose **Public** (free GitHub Pages needs a public repo on free accounts). Tick **Add a README** → **Create repository**.
   - Your data is **not** in the repo. Only the code is public; your messages and photos live in Firebase behind your login.
3. In the repo click **Add file → Upload files**. Drag in **everything inside the folder** : `index.html`, `style.css`, `app.js`, `config.js`, `manifest.json`, `service-worker.js` **and the `icons` folder**.
   - Don't need to upload `functions/`, `GUIDE.md` or the `.rules` files (you already pasted the rules).
4. Click **Commit changes**.

## Step 10 — Turn on GitHub Pages

1. In the repo: **Settings → Pages**.
2. Under **Build and deployment** → **Source: Deploy from a branch**.
3. **Branch: `main`**, folder **`/ (root)`** → **Save**.
4. Wait 1–2 minutes and refresh. You'll see: *"Your site is live at `https://yourname.github.io/us/`"*. That's your app!

## Step 11 — Install it on your phones

- **Android (Chrome):** open the link → menu **⋮ → Install app** (or "Add to Home screen").
- **iPhone (Safari only):** open the link → **Share → Add to Home Screen**.

Open it, log in with your email and password.

## Step 12 — First-run checklist

1. First login asks for **your name**. Your girlfriend does the same on her phone.
2. Tap the **⚙ gear** → set both **birthdays**, your **anniversary / together since** date, and paste your **dbimg API key** → **Save**.
3. Tap **Enable notifications** in the same settings sheet.
4. Add a first photo in **Memories → ＋ Add** (it opens your phone's gallery — no code editing ever).

> Games, letters and chat unlock once **both** of you have logged in once (the app needs to know who the other person is).

---

## Using it

- **Chat:** tap a message for reactions, reply, copy, delete. 📷 sends a photo. "Seen ✓✓" appears when she's read it.
- **Dates:** live countdowns to both birthdays and your anniversary; add your own (trips, exams…). "Bucket list" and "Date ideas" are shared checklists. 🎲 picks a random date idea.
- **Letters:** write long letters; choose **Open when…** or **seal until a date**. She taps the envelope to open it.
- **Games:** Tic‑Tac‑Toe, Connect 4, Memory Match, Would You Rather — live on both phones with a running score.
- **Memories:** grid or timeline, albums, ♥ favorites, "On this day" throwbacks. The Home screen shows a **Photo of the day**.
- **Manage memories (admin):** in **Memories**, tap **⚙ Manage**. Search by caption or album, filter photos / videos / favorites, edit any memory, tick several and **Edit / Favorite / Delete** them together (change album, date or caption in one go), and rename or remove whole albums.
- **On a computer:** open the same link in any browser. On wide screens you get a left sidebar, a two-column home page, a bigger photo grid and a centred chat. Press **Esc** to close panels. (You can also install it from Chrome/Edge's address-bar install icon.)
- **Home:** days together, mood check-ins, the **💜 thinking of you** tap, and a countdown to the next time you meet.

---

## Notifications — what works and what doesn't

- **Works with no extra setup (free):** while the app is open, or just recently in the background, you get alerts and the 💜 animation when she messages, taps "thinking of you", etc.
- **A closed app can't be woken up for free.** Reliable push when the app is fully closed needs a small server function, which needs the **Blaze** plan. If you only use dbimg or imgbb you are still on the free Spark plan, so this part is optional (and needs upgrading to Blaze). On iPhone, push only works for apps **installed to the Home Screen** (iOS 16.4+).

### Optional: push when the app is closed

1. Firebase console → **Project settings (gear) → Cloud Messaging → Web Push certificates → Generate key pair**. Copy the key into `config.js` as `vapidKey: "..."`, then re-upload `config.js` to GitHub.
2. On a computer, install **Node.js** from <https://nodejs.org>, then in a terminal:
   ```bash
   npm install -g firebase-tools
   firebase login
   ```
3. In the project folder (the one containing `functions/`), create a file named `firebase.json` with:
   ```json
   { "functions": [{ "source": "functions", "codebase": "default" }] }
   ```
4. Run:
   ```bash
   firebase use --add        # pick your project
   cd functions && npm install && cd ..
   firebase deploy --only functions
   ```
5. Open the app on both phones, tap **Enable notifications** again so each phone registers.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| "Firebase isn't set up yet" on the login screen | `config.js` still has `PASTE_...` values. |
| "This account isn't allowed" / "Permission denied" | The emails in `firestore.rules` must match the login emails exactly, in lowercase. Re-publish the rules. |
| Page is blank or 404 | In Step 10 the branch must be `main` and `/ (root)`. File names are case-sensitive. |
| Photos/videos won't upload | Gear → check the dbimg API key (no spaces). Videos over 75 MB are skipped. If the message mentions network/CORS, see the note under Step 6. |
| Changes don't show after I update files | The app caches itself. Change `VERSION = "us-v1"` to `"us-v2"` in `service-worker.js`, upload, then close and reopen the app. |
| Videos won't play on Android | iPhone `.mov` files sometimes don't play in Chrome. Short MP4s are safest. |
| Games say "unlock once your love has logged in" | She needs to log in once so the app knows her account. |

## Free-plan budget (so you're never surprised)

Firestore's free tier is about 50,000 reads and 20,000 writes a day. The app is built light: messages load the latest 150, "last seen" updates once every 3 minutes, and "typing…" writes only while someone types. Two people chatting a lot will stay well inside the limits.
