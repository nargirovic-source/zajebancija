# Galerija – detektivska igra

Detektivska igra za trojicu (Argir, Bukva, Lazar), svako sa svog telefona, rešava se uživo za stolom. Sve je u jednom fajlu: `index.html` (bez servera, bez baze).

> ⚠️ `index.html` u sebi sadrži priču, krivce i rešenja. Ako igraš – ne čitaj izvorni kod.

## Kako se igra
1. Jedan igrač otvori stranicu i pritisne **Nova partija** – dobije kod od 4 slova. Kod nasumično određuje krivca.
2. Ostali pritisnu **Imam kod** i ukucaju isti kod.
3. Svako otvori svoju stranu (Argir / Bukva / Lazar): tajna uloga + dokazi koji se otključavaju u 3 runde po 5 minuta.
4. Posle runde 3 svi tajno glasaju na papiriću, pa jedan telefon otvori stranu **Rešenje**.

## Ostalo
- `manifest.webmanifest`, `sw.js`, `icons/` – PWA („Add to Home Screen”)
- `tools/verify-case.mjs` – provera logike slučaja: `node tools/verify-case.mjs` (ispisuje samo OK/greške)
- `?runda=20` u adresi skraćuje rundu na 20 sekundi (za testiranje)

---

# Velvet Alibi – murder-free mystery party games (`/mysteries/`)

A collection of 6 heist cases for 4–6 players, in English and Serbian, each with a fixed solution. Play on phones or print the kit.

- `mysteries/index.html` – the app: catalog → unlock code → player count / character → secret role + evidence over 3 rounds of 10 min → solution. Also has a **Print kit** view (A4: cover, host guide, envelopes, solution).
- `mysteries/cases/<id>.js` – **encrypted** case content (AES-GCM). The content key is wrapped per unlock code (PBKDF2-SHA256) and once more under the master passphrase. Without a code the file is unreadable.
- `tools/mystery.mjs` – author tool (needs `MYSTERY_MASTER` in the environment):
  - `node tools/mystery.mjs verify <id>` – checks the case logic for 4/5/6 players and that the EN and SR text is complete
  - `node tools/mystery.mjs seal <id>` – `private/<id>.mjs` → `mysteries/cases/<id>.js`
  - `node tools/mystery.mjs open <id>` – decrypt back to `private/<id>.json`
  - `node tools/mystery.mjs codes <id>` – list the 50 customer codes, which are derived from the master
- `private/` is in `.gitignore`: plaintext cases and the master passphrase never go into the repo.
- `?round=30` in the URL shortens a round to 30 seconds, for testing.

Status: all 6 cases are ready (`bank`, `museum`, `jewelry`, `casino`, `train`, `wedding`). The app loads a case file only when that case is opened.
