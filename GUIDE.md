# Us — setup guide (beginner friendly)

You'll go from nothing to an installed app on both phones. Allow about 30–40 minutes.
No coding needed — you only edit **config.js** and the two **rules** files.

> **Read this first — photos and videos.**
> Firebase's own **Cloud Storage now requires the "Blaze" pay-as-you-go plan** (credit card on file). Everything else (login, chat, letters, games, countdowns) works on the free **Spark** plan.
> So this app saves **photos on imgbb** (free, no card) by default. Photos in Memories and chat images both go there.
> imgbb **can't host videos**, so by default the app is photos-only. Step 6 shows how to add videos later if you want them.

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

## Step 6 — Photos: set up imgbb (free, no card)

1. Go to <https://imgbb.com> and create a free account (or sign in).
2. Open <https://api.imgbb.com> and click **Get API key**. Copy the key.
3. In `config.js` (you'll do this properly in Step 8) set:
   ```js
   imageProvider: "imgbb",
   imgbb: { apiKey: "your-key-here" },
   ```
4. You can skip Firebase Storage and `storage.rules` entirely — you're not using them.

**Uploading:** nothing special. In the app go to **Memories → ＋ Add**, pick photos from your phone's gallery, add a caption / date / album, and tap **Upload**. Photos are shrunk on your phone first (max 2000 px) so uploads are fast. The 💬 chat photo button uses the same route.

**Honest trade-offs of imgbb:**
- Photos live at long, hard-to-guess web links rather than behind your login rules. Anyone who somehow got a specific link could open that one photo. The links are never shown anywhere public.
- Deleting a memory in the app removes it from the app, but the file stays in your imgbb account. You can delete it at <https://imgbb.com> → your profile → Albums, or use the delete link stored with each upload.
- The API key sits in `config.js` on a public repo, so someone could copy it and upload to your imgbb account. If you ever see strange uploads, make a new key at api.imgbb.com and paste it in.
- Check imgbb's current terms and limits on their site.

### Want videos too? (optional)

imgbb only accepts images. Pick one for videos:

- **Cloudinary (free, no card):** sign up at <https://cloudinary.com>, copy your **Cloud name**, then **Settings → Upload → Upload presets → Add upload preset** with **Signing mode = Unsigned**. In `config.js` set `videoProvider: "cloudinary"` and fill in `cloudinary: { cloudName: "...", uploadPreset: "..." }`.
- **Firebase Storage (needs Blaze + card):** **Build → Storage → Get started**, choose a US region, paste `storage.rules` (replace the two emails) and publish. Set `videoProvider: "firebase"`. Add a $1 budget alert in Google Cloud → Billing.

With `videoProvider: "none"` the picker only shows photos.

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
3. In the repo click **Add file → Upload files**. Drag in **everything inside the folder** (your imgbb key goes in `config.js` first): `index.html`, `style.css`, `app.js`, `config.js`, `manifest.json`, `service-worker.js` **and the `icons` folder**.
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
2. Tap the **⚙ gear** → set both **birthdays** and your **anniversary / together since** date → **Save**.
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
- **Home:** days together, mood check-ins, the **💜 thinking of you** tap, and a countdown to the next time you meet.

---

## Notifications — what works and what doesn't

- **Works with no extra setup (free):** while the app is open, or just recently in the background, you get alerts and the 💜 animation when she messages, taps "thinking of you", etc.
- **A closed app can't be woken up for free.** Reliable push when the app is fully closed needs a small server function, which needs the **Blaze** plan. If you only use imgbb you are still on the free Spark plan, so this part is optional (and needs upgrading to Blaze). On iPhone, push only works for apps **installed to the Home Screen** (iOS 16.4+).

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
| Photos won't upload | Check the imgbb key in `config.js` (no extra spaces) and that `imageProvider` is `"imgbb"`. Very large GIFs can exceed imgbb's size limit. |
| Videos won't upload | Set `videoProvider` in `config.js` (imgbb can't host videos). For Cloudinary the preset must be **Unsigned**. |
| Changes don't show after I update files | The app caches itself. Change `VERSION = "us-v1"` to `"us-v2"` in `service-worker.js`, upload, then close and reopen the app. |
| Videos won't play on Android | iPhone `.mov` files sometimes don't play in Chrome. Short MP4s are safest. |
| Games say "unlock once your love has logged in" | She needs to log in once so the app knows her account. |

## Free-plan budget (so you're never surprised)

Firestore's free tier is about 50,000 reads and 20,000 writes a day. The app is built light: messages load the latest 150, "last seen" updates once every 3 minutes, and "typing…" writes only while someone types. Two people chatting a lot will stay well inside the limits.
