# 🚀 Social Impression - Coming Soon

<div align="center">

![Social Impression Text](./src/assets/logotext.svg)

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E)](https://vitejs.dev/)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-0055FF?style=for-the-badge&logo=framer&logoColor=white)](https://www.framer.com/motion/)

<br>

<img src="https://img.shields.io/badge/PageSpeed_SEO_Mobile-99%2F100-success?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Mobile SEO Score 99/100" />
<img src="https://img.shields.io/badge/PageSpeed_SEO_Desktop-100%2F100-success?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Desktop SEO Score 100/100" />

<br><br>

**A premium, high-conversion coming soon page featuring state-of-the-art glassmorphism, advanced SEO, and smooth motion design.**

[View Live Project](https://github.com/Soumen-Developer/Social-Impression-Coming-Soon) • [Report Bug](https://github.com/Soumen-Developer/Social-Impression-Coming-Soon/issues) • [Request Feature](https://github.com/Soumen-Developer/Social-Impression-Coming-Soon/issues)

</div>

---

## ✨ Overview

Social Impression is a next-generation platform for musicians. This repository contains the "Coming Soon" landing page, designed to capture leads and build excitement before the official app launch. It features a premium dark-themed UI with deep purple gradients and sophisticated glassmorphic elements.

---

## 🎨 Design & UI

### 💎 Glassmorphism

- **Frosted Overlays**: High-quality backdrop blur effects on all interactive components.
- **Vibrant Gradients**: Deep cosmic purple and violet backgrounds designed for high visual impact.
- **Dynamic Borders**: Subtle, semi-transparent borders that react to user interaction.

### 🎭 Motion Design

- **Logo Reveal**: A smooth, weighted intro animation that sets the tone for the brand.
- **Interactive Typography**: Rotating sub-headings that cycle through key platform value propositions.
- **Micro-interactions**: Hover-sensitive buttons and input fields with glowing error states for immediate feedback.

---

## 🛠️ Tech Stack

### Frontend Excellence

- **React 19 & Vite**: Component-based architecture with fast HMR and production bundling.
- **TypeScript**: Full type safety for reliable and maintainable code.
- **Framer Motion**: Powering all high-fidelity animations and transitions.
- **Vanilla CSS3**: Custom-crafted design system without the overhead of heavy frameworks.

### Backend & Integration

- **PHP 8.x (LiteSpeed Optimized)**: Custom async architecture to prevent Hostinger timeouts.
- **Silent Geo-Routing**: Native Cloudflare-aware IP tunneling `(geo.php)` for frictionless user location detection.
- **PHPMailer**: Support for SMTP-based professional email delivery with PDF attachments.
- **Supabase**: Stores every lead in one `leads` table (`supabase/leads.sql`). The website's key can only add rows. `public/leads-export.php` downloads them as an Excel file with a secret key (`supabase/leads-export.sql`).

---

## 🚀 Key Features

- [x] **Lead Capturing**: Robust waitlist form with real-time validation.
- [x] **Global Reach**: Interactive `intl-tel-input` for seamless international phone formatting.
- [x] **Invisible Geo Detection**: Automatically captures User Country, City, and Region without invasive browser prompts.
- [x] **Mobile First**: Pixel-perfect responsiveness across all screen sizes.
- [x] **Success States**: Premium animated checkmark, custom 'SENDING' states and sliding success confirmation card.
- [x] **Ultimate SEO**: JSON-LD Organization Schema, Open Graph tags, Twitter Cards, Canonical links, and advanced `.htaccess` GZIP/caching rules.
- [x] **Encrypted Demo Video**: AES-128 HLS playback in a popup modal powered by `video.php` signed tokens.
- [x] **Sidebar Tab Navigation & Haqdara Integration**: Shared slide-over drawer (`SidebarDrawer`) switching seamlessly between **Home** (`/`) and the embedded **Haqdara** microsite (`/haqdara`, plus `#l-...` and `#w-...` deep links) with isolated styling and audio/DOM lifecycle cleanup.
- [x] **Automated CI/CD**: GitHub Actions lint/typecheck/build checks on PRs to `main` and automated SSH + `rsync` deployment to Hostinger on merges to `main`.

---

## 💻 Getting Started

### Prerequisites

- Node.js (v18+)
- npm or yarn

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/Soumen-Developer/Social-Impression-Coming-Soon.git
   cd Social-Impression-Coming-Soon
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```

4. **Lint, typecheck, and build**
   ```bash
   npm run lint
   npx tsc -b
   npm run build
   ```

---

## 🎬 Encrypted Demo Video

The sidebar's **Watch the Demo** opens a popup player. The video is streamed as AES-128 encrypted HLS (1080p / 720p / 480p). `public/video.php` hands out the decryption key only with a signed token that expires after 30 minutes and is issued only to pages on `socialimpression.co`.

The video files, the key and the token secret are **never committed**: `video-build/` is git-ignored.

**This blocks:** right-click "Save video" (there is no single file to save), downloading segments (useless without the key), copied links (they expire), and embedding on other sites.
**It can't block:** screen recording.

### 1. Encode + encrypt (once per new video)

```bash
scripts/encrypt-demo-video.sh "/path/to/demo.mp4"   # needs ffmpeg; ~1.5x the video length on an M3
```

Output goes to `video-build/`:

- `demo/v1/`: encrypted segments, playlists and `poster.jpg`. This is what you upload.
- `secrets.env`: `VIDEO_KEY_HEX` and `VIDEO_TOKEN_SECRET`. Keep it private.

### 2. Upload to Hostinger (once, not on every deploy)

1. Upload the folder `video-build/demo/` to `public_html/demo/` with FTP (FileZilla); the result is `public_html/demo/v1/...`.
2. Add the two lines from `video-build/secrets.env` to **`public_html/.env` on the server only**. Do not put them in `.env.production` or the deploy zip: the repo is public.
3. Deploy the site as usual (the build contains `video.php`).

### 3. Local testing

```bash
set -a; source video-build/secrets.env; set +a
php -S localhost:8001 -t public scripts/php-dev-router.php   # terminal 1
npm run dev                                                 # terminal 2
```

---

## 🎵 Haqdara Tab & CI/CD

- **Embedded Haqdara Microsite (`Haqdara_Website/`)**: Accessible directly from the sidebar drawer's **Haqdara** option (`/haqdara`) or shared Haqnama/quiz hash links (`#l-...`, `#w-...`). Saving, signing, leads and emails go through `public/haqdara.php`.
  - **Data**: SQLite in `haqdara-data/`, one level above `public_html` (created on first use, never deleted by deploys). Haqnamas are encrypted in the browser. `log.txt` in the same folder shows whether each lead reached Supabase and each email was sent.
  - **Leads and emails**: `public/lead.php` saves leads in Supabase and emails the team, for Haqdara, the waitlist and discovery calls (server `.env`: `SMTP_*`, `SUPABASE_*`). Haqdara leads Supabase misses, and list emails that fail (for 30 days), are kept and retried on later submissions.
  - **Release day**: optional `HAQDARA_RELEASE`, `HAQDARA_PRESAVE_AT` (default 4 January 2027; the link stays hidden until then), `HAQDARA_PRESAVE`, `HAQDARA_LISTEN` and `HAQDARA_FOLLOW` in the server `.env`. No rebuild needed.
  - **Check after a deploy**: `https://socialimpression.co/haqdara.php` answers `"ok":true`. A `503` means the data folder could not be created; set `HAQDARA_DATA_DIR`.
- **GitHub Actions CI (`.github/workflows/ci.yml`)**: Runs `npm ci`, `npm run lint`, `npx tsc -b`, and `npm run build` on pull requests targeting `main`.
- **Hostinger CD (`.github/workflows/deploy-hostinger.yml`)**: Builds `dist/` and deploys over SSH + `rsync` on pushes/merges to `main`, excluding server-managed `/.env`, `/demo/`, `/submit_contact.php`, `/debug_log.txt`, `/test_email.php`, `/.well-known/`, and `/cgi-bin/`.
  - Required GitHub Secrets: `HOSTINGER_HOST`, `HOSTINGER_USER`, `HOSTINGER_SSH_KEY` (plus `HOSTINGER_SSH_PASSPHRASE` when the key uses a passphrase, and optional `HOSTINGER_PORT` / `HOSTINGER_TARGET_DIR`).

---

## 📁 Project Structure

```text
├── .github/workflows/   # PR lint/build CI and main-branch Hostinger CD
├── Haqdara_Website/     # Embedded Haqdara microsite (components, WebGL/audio libs, Apps Script)
├── public/              # Static SEO assets, .htaccess SPA fallback, PHP handlers (geo, video, haqdara)
├── scripts/             # AES-128 HLS video encryption & local PHP dev router
├── src/
│   ├── assets/          # SVG, Images, and Design References
│   │   └── refrence/    # Design source files and mockups
│   ├── components/
│   │   ├── ComingSoon/  # Main landing hero, waitlist form, and footer
│   │   ├── DemoVideo/   # Encrypted HLS video player modal
│   │   ├── Haqdara/     # Embedded Haqdara wrapper & self-hosted font CSS
│   │   ├── Intro/       # Premium branding intro animation
│   │   └── Sidebar/     # Shared slide-over drawer (Home, Haqdara, Discovery Call, Demo)
│   ├── App.tsx          # Root tab routing, deep-link sync, and shared state
│   └── index.css        # Global theme and design tokens
└── AGENTS.md            # Deep-dive architecture, CSS invariants, and ops guide for agents
```

---

## 📄 License

This project is proprietary. All rights reserved by **Social Impression**.

---

<div align="center">
Made with ❤️ for Musicians
</div>
