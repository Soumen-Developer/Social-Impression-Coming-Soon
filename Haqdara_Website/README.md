# Haqdara website (React)

React 19, Vite, Framer Motion and plain CSS, the same stack as socialimpression.co. Saving goes through a Google Apps Script on a Google Sheet.

## Work on it
- `npm install` once, then `npm run dev` to see changes live
- `npm run build` makes the finished site in `dist`

## Connect it
1. In the Google Sheet: Extensions > Apps Script, paste `sheet/Code.gs`, run `setup`, deploy as a web app, copy the `/exec` link
2. Copy `.env.example` to `.env`. Put that link in it as `VITE_SHEET_URL`, and the page's address (with a slash at the end) as `VITE_SITE_URL`
3. `npm run build`

Release date, pre-save and listen links come from the sheet's Settings tab, so they need no new build. Until the sheet is connected they come from `src/lib/store.js`.

## Put it on Hostinger
hPanel > Files > File Manager > the site's `public_html` (or a new subdomain's folder). Upload everything inside `dist`, including the hidden `.htaccess`. Do not upload into the folder of a site that is already running.

## Where things are
- `src/components` one file per section: Film, Cassette, Letter, Haqnama, Gift, Quiz, Finale
- `src/lib/film.js`, `shader.js` the moving painting; `player.js` the record player; `painter.js` the Story cards; `tiny.js` short quiz links; `lock.js` letter encryption; `store.js` settings and saving
- `src/styles` one CSS file per section; colours are variables at the top of `base.css`
