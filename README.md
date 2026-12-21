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

# Velvet Alibi

The Velvet Alibi mystery games moved to their own repository: https://github.com/nargirovic-source/velvet-alibi (site: https://nargirovic-source.github.io/velvet-alibi/).
