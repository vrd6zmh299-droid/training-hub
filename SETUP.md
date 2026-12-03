# Setup guide

Step-by-step instructions for everything you need to do yourself. Each
part says which phase it's needed for. Do them in order.

---

## Part 1 — Put the app on GitHub Pages (Phase 0)

You'll end up with a web address like
`https://YOUR-USERNAME.github.io/training-hub/` that you can install on
your phone like an app.

> **Is it safe for the repo to be public?** Yes. The repository only holds
> the app's *code*. Your training data stays on your phone (and in your
> backups), and secrets (Strava, Notion) will live in Cloudflare, never in
> GitHub. Free GitHub accounts can only use Pages with public repos.

### 1.1 Create a GitHub account (skip if you have one)

1. Go to <https://github.com/signup>.
2. Enter your email, a password and a username. Your username becomes part
   of the app's address, so pick something you're happy with.
3. Verify your email when GitHub sends the code.

### 1.2 Create an empty repository

1. Go to <https://github.com/new>.
2. **Repository name:** `training-hub` (any name works; it becomes the end of
   the web address).
3. **Visibility:** choose **Public**.
4. Leave **every** "Initialize this repository with" box **unticked** (no
   README, no .gitignore, no licence). The repo must start empty.
5. Click **Create repository**.

### 1.3 Get the code into it

The code was written in a Claude Code cloud session. The simplest route:

1. In the Claude Code session, say: *"Push the code to
   `YOUR-USERNAME/training-hub`."*
2. If Claude asks for access, approve the GitHub permission prompt.
3. Refresh the repo page on GitHub. You should see folders such as `src`,
   `docs` and `.github`.

*(Alternative, if you have the code on your own computer: install
[GitHub Desktop](https://desktop.github.com/), choose **File → Add local
repository**, pick the `training-hub` folder, then click **Publish
repository**.)*

### 1.4 Turn on GitHub Pages

1. On your repo page, click **Settings** (the tab with the cog, top right
   of the repo, not your account settings).
2. In the left sidebar, click **Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
   (Not "Deploy from a branch".) There's nothing to save; it applies at once.

### 1.5 Run the first deploy

1. Click the **Actions** tab at the top of the repo.
2. If you see a green button saying *"I understand my workflows, go ahead
   and enable them"*, click it.
3. In the left list, click **Deploy to GitHub Pages**.
4. Click **Run workflow** (right-hand side) → **Run workflow**.
5. Wait for the run to show a green tick (about 1–2 minutes). A red cross
   means something failed: click into it and copy the red error text to
   Claude.
6. Click the finished run. Under **deploy** there's a link like
   `https://YOUR-USERNAME.github.io/training-hub/`. That's your app.

From now on, every push to `main` redeploys automatically. When a new
version is live, the app shows a **"A new version is ready — Reload"**
banner; tap it when you're not mid-set.

### 1.6 Install it on your phone

**iPhone (Safari — must be Safari, not Chrome):**

1. Open the app's address in **Safari**.
2. Tap the **Share** button (square with an arrow pointing up).
3. Scroll down and tap **Add to Home Screen**, then **Add**.
4. Open it from the new home-screen icon from now on. Installing matters on
   iPhone: it stops iOS clearing the app's data if you don't open it for a
   while.

**Android (Chrome):**

1. Open the app's address in **Chrome**.
2. Tap the **⋮** menu (top right) → **Install app** (or **Add to Home
   screen**) → **Install**.

### 1.7 Check it works offline

1. Open the installed app once while online, then close it.
2. Turn on **Airplane mode**.
3. Open the app again. It should load normally.
4. Go to **Settings (top-right icon) → Storage**. It should say
   **"Protected"**. If it says "Not protected yet", make sure you opened the
   app from the home-screen icon, not the browser.

### 1.8 Make your first backup

1. **Settings → Backup → Export all data (JSON)**.
2. On iPhone, choose **Save to Files** → iCloud Drive (or similar).
3. Do this every couple of weeks. The app will remind you.

---

## Part 2 — Cloudflare Worker and Strava (Phase 4)

*Written in Phase 4.*

## Part 3 — Notion (Phase 5)

*Written in Phase 5.*
