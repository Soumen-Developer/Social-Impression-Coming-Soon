# Project Memory & Architecture Guide (`AGENTS.md`)

This repository holds the **Social Impression** coming-soon/waitlist application (`src/`) with the **Haqdara** interactive microsite (`Haqdara_Website/`) integrated as a sidebar tab.

> **Knowledge Graph (`codebase-memory-mcp`)**: Prefer `codebase-memory-mcp` graph tools (`search_graph`, `trace_path`, `get_code_snippet`, `query_graph`, `get_architecture`) for structural discovery, and re-index both the root project and `haqdara-website` after structural changes.

---

## 1. Repository Topology

| Path | Role | Stack / Notes |
|---|---|---|
| [index.html](index.html), [src/main.tsx](src/main.tsx) | Host Vite entry | React 19, TypeScript (`~5.9.3`), Vite 7, Framer Motion 12, Vanilla CSS |
| [vite.config.ts](vite.config.ts) | Vite config & prerender | PHP dev proxies + `haqdaraSeoHtmlPlugin()` emitting `dist/haqdara.html` from `src/utils/routeSeo.json` |
| [src/App.tsx](src/App.tsx) | Root orchestrator | Tab routing (`'home' \| 'haqdara'`), lifted waitlist/toast/modal state, deep-link & SEO sync |
| [src/utils/seo.ts](src/utils/seo.ts) | Route SEO sync | Updates title, `lang`, canonical, icons, OG/Twitter tags, and `#route-jsonld` from `routeSeo.json` |
| [src/components/Sidebar/](src/components/Sidebar/SidebarDrawer.tsx) | Shared slide-over drawer | `SidebarDrawer.tsx` + `SidebarDrawer.css` (`Home`, `Haqdara`, Discovery Call, Watch Demo, Contact Us) |
| [src/components/Intro/IntroAnimation.tsx](src/components/Intro/IntroAnimation.tsx) | Splash sequence | 4.5s intro animation gated by `sessionStorage` (`social_impression_intro_shown`, `social_impression_content_shown`) |
| [src/components/ComingSoon/ComingSoonContent.tsx](src/components/ComingSoon/ComingSoonContent.tsx) | Home waitlist view | Waitlist form, rotating subheadings, `.premium-header`, footer |
| [src/components/DemoVideo/DemoVideoModal.tsx](src/components/DemoVideo/DemoVideoModal.tsx) | Encrypted HLS video modal | Fetches token from `video.php?a=token`; uses native HLS on Safari/iOS or `hls.js/light` |
| [src/components/Haqdara/](src/components/Haqdara/HaqdaraPage.tsx) | Embedded Haqdara wrapper | `HaqdaraPage.tsx`, `haqdara-fonts.css`, 12 local `.woff`/`.woff2` files in `fonts/`, plus [src/haqdara.d.ts](src/haqdara.d.ts) |
| [Haqdara_Website/](Haqdara_Website/src/App.jsx) | Haqdara microsite source | 29 `.js`/`.jsx` files + 7 CSS files; no local `Haqdara_Website/node_modules/` installed |
| [public/](public/.htaccess) | Static & PHP server assets | `.htaccess` SPA fallback + security/cache headers, `geo.php`, `video.php`, `submit_contact.php.example`, `PHPMailer/` |
| [scripts/](scripts/encrypt-demo-video.sh) | Video encryption & local PHP dev | `encrypt-demo-video.sh` (ffmpeg AES-128 HLS to gitignored `video-build/`), `php-dev-router.php` |
| [public/lead.php](public/lead.php), [supabase/leads.sql](supabase/leads.sql) | Leads in Supabase + team alert email | Included by `haqdara.php` and `submit_contact.php`; called directly for discovery-call clicks |
| [public/leads-export.php](public/leads-export.php), [supabase/leads-export.sql](supabase/leads-export.sql) | Excel download of all leads | `?key=<secret>`; the key is checked in the database by its hash. Never commit the key or put the full link in this public repo |
| [google_apps_script.js](google_apps_script.js) | Former Google Sheet webhook | Unused since leads moved to Supabase (Dec 2026) |
| [Haqdara_Website/sheet/Code.gs](Haqdara_Website/sheet/Code.gs) | Haqdara Google Sheet backend | `Settings`, `Emails`, `Haqnamas` tabs (`seal`, `sign`, encrypted `note` release-date gating) |
| [.github/workflows/](.github/workflows/ci.yml) | CI/CD pipelines | `ci.yml` (PR checks to `main`) & `deploy-hostinger.yml` (`main` build + rsync deploy) |
| `hostinger_deploy_bundle/` | Gitignored local server backup | Contains `public_html/`, `server-backup/`, zips, and HLS `.ts` video segments |

---

## 2. Routing, State & Component Integration

### Tab Switching & Deep Links (`src/App.tsx`)
- **`ActiveTab`**: `'home' | 'haqdara'`.
- **Deep-link detection (`resolveTabFromLocation`)**: Activates `'haqdara'` immediately (and skips `IntroAnimation`) when:
  - `pathname` matches `/^\/haqdara\/?$/`, **or**
  - `hash` matches `/^#(l-[0-9a-f]{32}-[0-9a-f]{32}|w-[0-9A-Za-z]{8,3000})$/` (Haqdara sealed gift or quiz share links).
- **Internal section hashes**: `popstate` and `hashchange` listeners keep `'haqdara'` mounted when navigating internal anchor links `#film`, `#gift`, `#khat`, `#haq`, `#quiz`.
- **Shared state across tab switches**: Waitlist inputs (`formData`), `errors`, `status`, `geoData`, `sidebarOpen`, `demoOpen`, and toast state live in `App.tsx`, so switching `Home -> Haqdara -> Home` preserves form state and does not replay the 4s splash.
- **Discovery Call from any tab**: If `status !== 'success'` when **Book a Discovery Call** is clicked from `'haqdara'`, `App.tsx` switches to `'home'`, displays the waitlist reminder toast, and scrolls `formRef` into view after mount.

### Haqdara Microsite Internals (`Haqdara_Website/src/`)
- `App.jsx` provides `Page` context (`src/lib/page.js`) and `<MotionConfig reducedMotion="user">` around `<main id="main">`.
- Sections in order: `Thread` (SVG path tracking `#main` & `window.scrollY`), `RecordButton` (`.sound` fixed button + `.bajao` inline controls), `Film` (`640svh` WebGL canvas via `film.js` + `shader.js` with `5` stops, client-only photo upload `photo.js`, `Cassette` countdown), `Gift` (AES-GCM decryption via `lock.js` for `#l-...` links, `SignaturePad` + `Deed` + `burst.js` petals), `Letter` (waitlist + `1080x1920` canvas Story PNG via `painter.js`), `Haqnama` (create & encrypt deed, sticky `card3` preview, saves up to 8 links in `localStorage` `hq_letters`), `Quiz` (`tiny.js` base62 `#w-...` token + `RecordMeter`), and `Finale`.
- `store.js`: uses `VITE_HAQDARA_API` (set to `/haqdara.php` by `define` in `vite.config.ts`), then `VITE_SHEET_URL`. Only a standalone build with neither runs in in-memory `PREVIEW` mode.
- `share.js`: `pageUrl()` builds every shared link as `<origin>/haqdara#...`; `whatsapp()` opens `wa.me` so the person picks the contact.
- Effects must not return `scrollIntoView(...)`: it returns a promise in current Chrome and React crashes calling it as a cleanup. Use braces.

### Haqdara backend (`public/haqdara.php`)
- `GET` settings, `GET ?l=<id>`, `POST do:seal`, `POST do:sign`, `POST {email,name}`. Same request format as `Haqdara_Website/sheet/Code.gs`, which stays for standalone use only (no Haqnama leads, no emails).
- SQLite plus `log.txt` in `haqdara-data/`, one level above the web root (`HAQDARA_DATA_DIR` overrides). Never put it inside `public_html`: `rsync --delete` would remove it.
- After replying, it saves the lead in Supabase through `lead.php` (retried on later posts), sends the themed email through the shared `SMTP_*` mailbox, then a "New lead" email to `LEAD_ALERT_TO` (default `SMTP_USER`). Senders also get an email when their Haqnama is signed (`haqnamas.lead_id`). Failed list and signed emails are retried for 30 days on later posts; a failed Haqnama link email cannot be, because `k` is not stored.
- Emails sent from a free mailbox (`SMTP_USER` not `@socialimpression.co`) go out twice: a plain text one that reaches the inbox and points to spam, then the full HTML design, which Gmail puts in spam (tested 26 Dec 2026). Our own domain sends only the full design. `submit_contact.php` does the same.
- `HAQDARA_PRESAVE_AT` (default 4 January 2027) hides `HAQDARA_PRESAVE` until that moment. The song comes out the same day (`HAQDARA_RELEASE`, Monday 4 January 2027). A separate pre-save date shows only when it is earlier than the song date.
- `SUPABASE_KEY` is the publishable key. RLS lets it insert into `leads` and nothing else, so never add a read policy for `anon`. Never put the secret key or JWT secret in this public repo.
- **Privacy rules**: the link key `k` is used only to build the sender's email and must never be stored or logged. The other person's name and the letter must never reach Supabase. The letter is returned only after `HAQDARA_RELEASE`.

---

## 3. Critical CSS, DOM & Lifecycle Invariants

Do **not** violate these invariants when editing styles or components:

1. **CSS Isolation (`Haqdara_Website/src/styles/*.css`)**
   - Every selector across `base.css`, `film.css`, `gift.css`, `letter.css`, `haqnama.css`, `quiz.css`, and `finale.css` is scoped under `.haqdara-root`, `html.haqdara-active`, or `body.haqdara-active` (e.g., `.haqdara-root .cap.open`, `.haqdara-root .env.open`, `body.haqdara-active .bit`, `hq-*` keyframes).
   - **Never re-introduce global `.open`, `*`, `html`, `body`, `h1`, `h2`, `button`, or `.btn` selectors**:
     - Global `.open { bottom: 7svh }` collides with `.hamburger-menu.open`.
     - Host `src/index.css` sets `body { display: flex; place-items: center; overflow-x: hidden }` and `#root { height: 100vh }`, which breaks `position: sticky` in `.stage` and `#haq .make .card3`. `html.haqdara-active` / `body.haqdara-active` override `overflow-x: clip`, `display: block`, and `#root { height: auto; min-height: 100vh; text-align: left }`.

2. **Top-Right Control Alignment & Stacking**
   - On `'haqdara'`, `.haqdara-menu-anchor` (`position: fixed; inset: 0; pointer-events: none; z-index: 50`) wraps `.hamburger-menu.haqdara-menu-trigger` (`44x44` at `top: 16px; right: 16px; z-index: 1001`). Keeping the anchor at `z-index: 50` places the trigger above Haqdara content (`z <= 40`) and beneath `.sidebar-overlay` (`z-index: 999`) / `.sidebar-panel` (`z-index: 1000`).
   - `.haqdara-root.haqdara-embedded .sound` sits at `top: 16px; right: 72px` (`12px` left of the menu trigger, matching `44px` height; collapses cleanly into a disc icon when `html.past` at `<=900px` and stays clear of portrait `.cue` at `top: 24px; left: 20px`).

3. **Unmount & Modal Cleanup (`HaqdaraPage.tsx` & `player.js`)**
   - `HaqdaraPage.tsx` adds `haqdara-active` + `js` on mount and, on unmount, calls `player.stop()`, strips `haqdara-active`, `js`, `gl`, `past`, `start` from `<html>`/`<body>`, removes leftover `body > i.bit` nodes, and restores `document.title`.
   - `pauseAudio={demoOpen}` stops Haqdara's Web Audio when `DemoVideoModal` opens.

4. **Fonts & Strict TypeScript (`tsconfig.app.json`)**
   - `tsconfig.app.json` enforces `strict: true`, `noUnusedLocals`, `noUnusedParameters`, `noUncheckedSideEffectImports: true`, and `include: ["src"]` without `allowJs`.
   - Haqdara's 29 `.js`/`.jsx` files stay typed through [src/haqdara.d.ts](src/haqdara.d.ts) instead of converting all 29 files or loosening TypeScript.
   - `Caveat Brush` (400) and `Mukta` (400/600, latin + devanagari) are self-hosted in `src/components/Haqdara/fonts/` via `haqdara-fonts.css` (copied from `Haqdara_Website/dist/assets/`) so root builds work offline without adding `@fontsource/caveat-brush` / `@fontsource/mukta` to root `package.json`. (`Haqdara_Website/src/main.jsx` still imports `@fontsource/*` for standalone builds if `npm install` is run inside `Haqdara_Website/`.)

---

## 4. Build, Lint, Backend & Server Boundaries

### Commands
- `npm run lint` (`eslint .`): `eslint.config.js` ignores `['dist', 'video-build', 'hostinger_deploy_bundle', 'Haqdara_Website/dist', 'Haqdara_Website/node_modules']` (skipping binary MPEG-TS `*.ts` video segments and prebuilt bundles).
- `npx tsc -b`: checks `tsconfig.app.json` and `tsconfig.node.json`.
- `npm run build`: runs `tsc -b && vite build` (output to `dist/`).
- Local PHP dev (optional, for waitlist/geo/demo video):
  ```bash
  set -a; source video-build/secrets.env; set +a
  php -S localhost:8001 -t public scripts/php-dev-router.php
  npm run dev
  ```
  `vite.config.ts` proxies `/submit_contact.php`, `/geo.php`, `/video.php`, and `/demo` to `http://localhost:8001`.

### Hostinger Server Layout & `.htaccess`
- Production web root: `/home/u498106727/domains/socialimpression.co/public_html` (`88.223.85.175`, SSH port `65002`, user `u498106727`).
- [public/.htaccess](public/.htaccess) forces HTTPS + non-www canonical URLs, serves `/haqdara.html` directly for `/haqdara` (`HTTP 200` static SEO shell without directory-slash redirect), routes other unknown paths to `/index.html`, blocks `.env`, `debug_log.txt`, `.example`, `.m3u8`, `.key`, `.hex`, and `PHPMailer/*.php`, and marks `.ts` segments + hashed assets immutable.
- [public/sitemap.xml](public/sitemap.xml) lists both `https://socialimpression.co/` and `https://socialimpression.co/haqdara`, while `public/haqdara-og.jpg`, `public/haqdara-favicon.svg`, and `public/haqdara-apple-touch-icon.png` serve Haqdara's route-level social/icon assets.
- **Server-only files preserved on Hostinger** (never commit to git, never delete during `rsync`):
  - `.env` (contains `VIDEO_KEY_HEX`, `VIDEO_TOKEN_SECRET`, SMTP credentials)
  - `demo/` (~880 MB encrypted HLS segments)
  - `submit_contact.php` (configured on server from `submit_contact.php.example`)
  - `debug_log.txt`

---

## 5. Git Identity, Branch Policy & CI/CD Workflows

### Repository-Local Git Identity & Auth
- **Global `gh` CLI account**: `ada-intern` remains active globally (`gh auth status`)—**never** run `gh auth switch` globally.
- **Repo-local `.git/config`**: Configured exclusively for this repository with `user.name = Soumen-Developer`, `user.email = soumenmondal4776@gmail.com`, cleared `credential.helper` / `credential.https://github.com.helper`, and a repo-local credential helper invoking `/opt/homebrew/bin/gh auth token --user Soumen-Developer`.
- For non-interactive `gh` commands against `Soumen-Developer/Social-Impression-Coming-Soon`, use `GH_TOKEN="$(/opt/homebrew/bin/gh auth token --user Soumen-Developer)"`.

### CI/CD Workflows
- **[.github/workflows/ci.yml](.github/workflows/ci.yml)** (`CI - Lint & Build`): Triggers on `pull_request` targeting `main` (+ `workflow_dispatch`); runs `npm ci`, `npm run lint`, `npx tsc -b`, `npm run build`.
- **[.github/workflows/deploy-hostinger.yml](.github/workflows/deploy-hostinger.yml)** (`CD - Deploy to Hostinger`): Triggers on `push` to `main` (+ `workflow_dispatch`); re-verifies lint/typecheck/build, unlocks `HOSTINGER_SSH_KEY` with optional `HOSTINGER_SSH_PASSPHRASE` via `ssh-agent` + `SSH_ASKPASS`, and `rsync -avz --delete`s `dist/` while excluding `/.env`, `/demo/`, `/submit_contact.php`, `/debug_log.txt`, `/test_email.php`, `/.well-known/`, and `/cgi-bin/`.
- Configured GitHub Secrets (`Soumen-Developer/Social-Impression-Coming-Soon`): `HOSTINGER_HOST`, `HOSTINGER_PORT`, `HOSTINGER_USER`, `HOSTINGER_TARGET_DIR`, `HOSTINGER_SSH_KEY`.

---

## 6. Current Status & Next Working Requirements

- **Leads**: Supabase is live for Haqdara, the waitlist (server-only `submit_contact.php` uses `lead.php`) and discovery calls since 25 Dec 2026. If `lead.php` is ever removed, restore the old `submit_contact.php` first.
- **Technical Debt & Hardening Backlog (for future tasks)**:
  1. **Mail secrets**: `SMTP_*` belongs only in Hostinger `public_html/.env`, never in `.env.production` (this repo is public).
  2. **Legacy unused code**: `src/components/Waitlist/WaitlistForm.tsx` / `WaitlistForm.css` and Vite starter classes in `src/App.css` (`.logo`, `.card`, `.read-the-docs`) are unused; remove only when explicitly requested.
  3. **Local clutter**: Keep `firebase-debug.log` untracked/removed locally; do not commit `hostinger_deploy_bundle/`.
  4. **Standalone `Haqdara_Website` parity**: `Haqdara_Website/public/` assets (`favicon.svg`, `apple-touch-icon.png`, `og-image.jpg`) are unused in the embedded host build (root `public/` provides site metadata/icons). If `Haqdara_Website` ever needs independent `npm run build` in CI, install its dependencies separately.
