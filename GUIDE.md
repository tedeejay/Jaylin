# Us — setup guide (beginner friendly)

You'll go from nothing to an installed app on both phones. Allow about 30–40 minutes.
No coding needed — you only edit **config.js** and the two **rules** files.

> **Read this first — photos and videos.**
> Firebase's own **Cloud Storage now requires the "Blaze" pay-as-you-go plan** (credit card on file). Everything else (login, chat, letters, games, countdowns) works on the free **Spark** plan.
> So photos and videos go to **Cloudinary** (free, no card). You paste its cloud name and preset **inside the app** (Settings), not in code.

---

## What's in the folder

| File | What it does |
|---|---|
| `index.html`, `style.css`, `app.js`, `app-1.js`, `app-2.js`, `tod.js` | The app. `app.js` is a small loader; the real code is split into `app-1.js` and `app-2.js` (always upload all three together) |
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

## Step 6 — Photos & videos: Cloudinary (free, no card)

1. Sign up at <https://cloudinary.com> (free).
2. Copy your **Cloud name** from the dashboard (use the copy button next to it, don't retype it).
3. Create an unsigned upload preset: **Settings (gear) → Upload → Upload presets → Add upload preset**. Set **Signing mode = Unsigned**, give it a name (e.g. `us_unsigned`) → **Save**.
4. You'll paste the **cloud name** and **preset name** inside the app in Step 12 (⚙ Settings). They're saved to your private database and shared with your girlfriend's phone automatically.

You do **not** need the Cloudinary *API key* or *API secret* anywhere. **Never share the API secret.**

**Uploading (no code ever):** Memories → ＋ Add → pick photos/videos from your phone gallery → caption / date / album → Upload. The 📷 button in chat uses the same route. Photos are shrunk on your phone first.

**Good to know:**
- You can skip Firebase Storage and `storage.rules` completely.
- Files are stored at hard-to-guess links, not behind your login.
- Deleting a memory in the app removes it from the app, not from Cloudinary (delete it in their Media Library if you want it gone).
- Cloudinary's free plan has monthly usage limits and videos use them up faster than photos. Check their site for current limits and keep videos short.
- *Prefer photos on imgbb instead?* Set `imageProvider: "imgbb"` in `config.js` and paste the imgbb key in Settings.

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
2. Tap the **⚙ gear** → set both **birthdays**, your **anniversary / together since** date, and paste your **Cloudinary cloud name and upload preset** → **Save**.
3. Tap **Enable notifications** in the same settings sheet.
4. Add a first photo in **Memories → ＋ Add** (it opens your phone's gallery — no code editing ever).

> Games, letters and chat unlock once **both** of you have logged in once (the app needs to know who the other person is).

---

## Using it

- **Chat:** tap a message for reactions, reply, copy, delete. 📷 sends a photo. "Seen ✓✓" appears when she's read it.
- **Voice notes:** in Chat, tap the 🎤 microphone (it shows when the message box is empty). Allow the microphone the first time. Tap the paper-plane to send or the bin to cancel; notes can be up to 3 minutes. They are stored on Cloudinary like your photos. Tap ▶ to play, tap the bar to jump around.
- **Dates:** live countdowns to both birthdays and your anniversary; add your own (trips, exams…). "Bucket list" and "Date ideas" are shared checklists. 🎲 picks a random date idea.
- **Letters:** write long letters; choose **Open when…** or **seal until a date**. She taps the envelope to open it.
- **Games:** Tic‑Tac‑Toe, Connect 4, Memory Match, Would You Rather, Truth or Dare (Sweet, Spicy or Wild cards; "Far apart" hides in-person dares) — live on both phones with a running score.
- **Memories:** grid or timeline, albums, ♥ favorites, "On this day" throwbacks. The Home screen shows a **Photo of the day**.
- **Manage memories (admin):** in **Memories**, tap **⚙ Manage** and enter the admin password (`jay` to start; change it with `adminPassword` in `config.js`). Search by caption or album, filter photos / videos / favorites, edit any memory, tick several and **Edit / Favorite / Delete** them together, and rename or remove whole albums.
- **Deleting (only from the admin panel):** deleting a memory moves it to the **Deleted** tab instead of erasing it. Deleted chat messages show as "🚫 Message deleted" in the chat for both of you, and appear in the same Deleted tab with their original text. From there you can **Restore** an item or **Delete forever** (or "Delete everything forever"). Files on Cloudinary/imgbb aren't removed from your account there; delete them in their dashboard if you want them gone.
- **App passcode:** ⚙ Settings → **App passcode → Set** (4–6 digits). The app then asks for it on this phone or computer when opened, and after you leave the app for the time you choose (default 1 minute). Each device has its own passcode, so your girlfriend sets hers on her phone. Forgot it? Tap **Forgot passcode?** on the lock screen: it removes the passcode on that device and signs you out, then you log in again with your email and password.
- **Fingerprint unlock:** after you set a passcode, ⚙ Settings shows **Fingerprint unlock → Turn on**. Your phone asks for your fingerprint (or face) once to set it up. From then on the lock screen asks for it automatically, with the passcode as a backup. It only appears if your browser and phone support it, and it is per device.
- **App colour:** ⚙ Settings → **App colour** → **Blue** or **Pink**. It changes instantly, in light and dark mode, and is remembered on that device only, so you and your girlfriend can each pick your own.
- **Icon shortcuts:** after installing, long-press the app icon on your home screen for quick links: **Send a heart**, **Chat**, **Letters**, **Memories**. (Reinstall the app once if they don't show.)
- **Unread count on the icon:** the app puts the number of unread messages on its icon when your phone supports it (it updates while the app is open or recently used).
- **Date reminders:** if phone alerts (ntfy) are on, the app sends reminders to your own phone for birthdays, your anniversary and any dates you add: 3 days before, the day before, and on the day at 9:00. It schedules them each time you open the app, up to about 3 days ahead, so open the app at least every few days.
- **Voice & video calls:** in Chat, tap the call icons at the top right of the chat header. The other phone rings if the app is open; if it's closed she gets a "calling you" alert from ntfy and taps it to open the app and answer (it can't ring like a normal phone call). In a call you can mute, turn the camera off and flip the camera. Calls are free and go directly between the phones. They connect almost every time on Wi-Fi; some mobile networks block direct links. If calls won't connect on mobile data, add a free call relay: sign up at metered.ca (free plan, no card), open your app's **TURN Server** page, then in ⚙ Settings type the app name (the part before `.metered.live`) into *Call relay name* and paste the **API key** into *Call relay API key*, then Save. It is shared with the other phone automatically. The call shows up in the chat afterwards ("Voice call · 3:12", or "Missed call").
- **During a call:** tap the arrow at the top left to shrink the call into a bar, so you can use the app (or play a game) while you talk. On a voice call, tap **Video** to ask to switch to video; the other person taps Accept. In Games, tap **Talk while we play** to start a voice call. When someone turns their camera off you see their photo and "Camera off"; when they mute you see 🔇.
- **Photo viewer:** tap a photo to see it fitted to your screen (on a computer there's a details panel on the right). Tap the photo or the ⤢ button to zoom to full size and back.
- **On a computer:** open the same link in any browser. On wide screens you get a left sidebar, a two-column home page, a bigger photo grid and a centred chat. Press **Esc** to close panels. (You can also install it from Chrome/Edge's address-bar install icon.)
- **Back button:** the phone's Back button works inside the app. It closes the open panel, photo or letter first, then goes back through the tabs you visited, then to Home. On Home, press Back twice quickly to leave the app.
- **Home:** days together, mood check-ins, the **💜 thinking of you** tap, and a countdown to the next time you meet.

---

## Notifications — what works and what doesn't

- **Works with no extra setup (free):** while the app is open, or just recently in the background, you get alerts and the 💜 animation when she messages, taps "thinking of you", etc.
- **A closed app can't be woken up for free.** Reliable push when the app is fully closed needs a small server function, which needs the **Blaze** plan. If you only use imgbb you are still on the free Spark plan, so this part is optional (and needs upgrading to Blaze). On iPhone, push only works for apps **installed to the Home Screen** (iOS 16.4+).

### Free phone alerts with ntfy (works when the app is closed)

1. Both of you install the free **ntfy** app (Play Store / App Store).
2. One of you opens **⚙ Settings**, taps **Make one** under *Phone alerts code*, then **Save**. The code is shared with the other phone automatically.
3. On **each** phone, open Settings and read the topic shown under the code. In the ntfy app tap **+** and subscribe to that topic. Each phone has its own topic, so you never get alerts for your own messages.
4. Tap **Send test to this phone** in Settings to check your own phone first. Messages, 💜 taps and letters now buzz the other phone, even when the app is closed.

Privacy: alert text (chat messages) passes through the public ntfy.sh server. The code is long and random, but don't treat it as secret-grade. Letters only say "wrote you a letter".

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
| Photos/videos won't upload | ⚙ Settings → check the Cloudinary cloud name (copy it exactly) and the preset name. The preset must be **Unsigned**. |
| Changes don't show after I update files | The app caches itself. Change `VERSION = "us-v1"` to `"us-v2"` in `service-worker.js`, upload, then close and reopen the app. |
| Videos won't play on Android | iPhone `.mov` files sometimes don't play in Chrome. Short MP4s are safest. |
| Games say "unlock once your love has logged in" | She needs to log in once so the app knows her account. |

## Free-plan budget (so you're never surprised)

Firestore's free tier is about 50,000 reads and 20,000 writes a day. The app is built light: messages load the latest 150, "last seen" updates once every 3 minutes, and "typing…" writes only while someone types. Two people chatting a lot will stay well inside the limits.


## About the passcode and the admin password (be aware)

- The **passcode** and the **admin password** are *convenience locks*, not bank-grade security. They keep casual snoopers out. The real protection is your **login + the Firestore rules**, which stop anyone but the two of you reading your data.
- `config.js` is public on GitHub, so anyone who opens your site's files can read the admin password (`jay`). If you want it harder to guess, change `adminPassword` to something longer.
