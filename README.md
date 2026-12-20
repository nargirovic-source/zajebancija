# Galerija – detektivska igra

Multiplayer detektivska igra za trojicu, svako sa svog telefona. Čist HTML/CSS/JS + Firebase Realtime Database, hostovano na GitHub Pages.

> ⚠️ `cases/galerija.js` sadrži priču, krivce i rešenja. Ako igraš – ne otvaraj ga.

## Fajlovi
- `index.html`, `style.css`, `app.js` – aplikacija (lobi, runde, glasanje, kraj)
- `firebase-config.js` – Firebase podešavanja (javna web config vrednost)
- `database.rules.json` – pravila za Realtime Database (nalepi u Firebase konzolu)
- `cases/galerija.js` – sadržaj slučaja (SPOJLERI)
- `tools/verify-case.mjs` – provera logike slučaja: `node tools/verify-case.mjs` (ispisuje samo OK/greške)
- `manifest.webmanifest`, `sw.js`, `icons/` – PWA ("Add to Home Screen")

## Lokalno testiranje
`?emu=1` povezuje aplikaciju na lokalni Firebase emulator (port 9000), a `?runda=20` skraćuje rundu na 20 sekundi.
