// Provera logike slučaja. Ispisuje samo OK / šifre grešaka, bez sadržaja slučaja.
// Pokretanje: node tools/verify-case.mjs
// Čita sadržaj slučaja iz index.html (između CASE-START i CASE-END).
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const src = html.slice(html.indexOf('/* CASE-START */'), html.indexOf('/* CASE-END */'));
const mod = `${src}\nexport { VARIANTS, PLAYERS, SUSPECTS, CULPRITS, OPENINGS };`;
const { VARIANTS, PLAYERS, SUSPECTS, CULPRITS, OPENINGS } = await import(`data:text/javascript;base64,${Buffer.from(mod).toString('base64')}`);

const OPEN_KEYS = Object.keys(OPENINGS);
let failed = false;
const fail = (v, msg) => { failed = true; console.log(`  ✗ varijanta ${v}: ${msg}`); };

function facts(items) { return items.flatMap(it => it.f || []); }

// Vraća skup osumnjičenih koji su logički mogući na osnovu datih dokaza.
function solve(items) {
  const fs = facts(items);
  if (!fs.some(f => f[0] === 'sensor')) return new Set(SUSPECTS); // bez senzora nema prozora
  let cand = [...OPEN_KEYS];
  for (const f of fs) {
    if (f[0] === 'after') cand = cand.filter(o => OPEN_KEYS.indexOf(o) > OPEN_KEYS.indexOf(f[1]));
    if (f[0] === 'before') cand = cand.filter(o => OPEN_KEYS.indexOf(o) < OPEN_KEYS.indexOf(f[1]));
  }
  const alibi = new Set();
  for (const f of fs) if (f[0] === 'alibi') for (const who of f[1]) for (const o of f[2]) alibi.add(`${who}@${o}`);
  return new Set(SUSPECTS.filter(s => cand.some(o => !alibi.has(`${s}@${o}`))));
}
const unique = (set, c) => set.size === 1 && set.has(c);

let n = 0;
for (const c of CULPRITS) {
  n++;
  const V = VARIANTS[c];
  if (!V || V.culprit !== c) { fail(n, 'nedostaje ili pogrešan ključ'); continue; }
  const all = PLAYERS.flatMap(p => V.packets[p] || []);
  const ids = new Set();

  for (const p of PLAYERS) {
    const pk = V.packets[p] || [];
    if (pk.length < 5 || pk.length > 7) fail(n, `paket igrača ${p} ima ${pk.length} dokaza`);
    for (const r of [1, 2, 3]) if (!pk.some(it => it.round === r)) fail(n, `igrač ${p} nema dokaz u rundi ${r}`);
    for (const it of pk) {
      if (ids.has(it.id)) fail(n, `dupli id ${it.id}`);
      ids.add(it.id);
      for (const f of it.f || []) {
        if (f[0] === 'alibi') {
          if (f[1].includes(c) && f[2].includes(V.theft)) fail(n, `alibi krivca u vreme krađe (${it.id})`);
          for (const w of f[1]) if (!SUSPECTS.includes(w)) fail(n, `nepoznat lik ${w}`);
          for (const o of f[2]) if (!OPEN_KEYS.includes(o)) fail(n, `nepoznato otvaranje ${o}`);
        }
      }
    }
  }

  // 1) Sa svim dokazima – tačno jedan mogući krivac, i to pravi.
  const full = solve(all);
  if (!unique(full, c)) fail(n, `pun skup dokaza daje ${full.size} mogućih`);

  // 2) Nijedan igrač ne može sam.
  for (const p of PLAYERS) if (unique(solve(V.packets[p]), c)) fail(n, `igrač ${p} rešava sam`);

  // 3) Svaki igrač ima bar jedan neophodan dokaz (bez njegovog paketa nema rešenja).
  for (const p of PLAYERS) {
    const rest = PLAYERS.filter(q => q !== p).flatMap(q => V.packets[q]);
    if (unique(solve(rest), c)) fail(n, `paket igrača ${p} nije neophodan`);
  }

  // 4) Svaki pojedinačni ključni dokaz je neophodan ili bar jedan po igraču jeste.
  for (const p of PLAYERS) {
    const essential = V.packets[p].filter(it => !unique(solve(all.filter(x => x !== it)), c));
    if (essential.length === 0) fail(n, `igrač ${p} nema nijedan pojedinačno neophodan dokaz`);
  }

  // 5) Lažni trag i kontradikcija u izjavi krivca.
  if (!facts(all).some(f => f[0] === 'herring')) fail(n, 'nema lažnog traga');
  if (!facts(all).some(f => f[0] === 'claim' && f[1] === c)) fail(n, 'krivac nema izjavu');
  if (!facts(all).some(f => f[0] === 'refute' && f[1] === c)) fail(n, 'izjava krivca nije oborena');
  for (const f of facts(all)) if (f[0] === 'refute' && f[1] !== c) fail(n, 'oborena izjava nevinog');

  // 6) Ako je krivac igrač: ključni dokazi protiv njega su kod drugih, ima tajni ekran.
  if (PLAYERS.includes(c)) {
    const own = facts(V.packets[c]);
    if (own.some(f => ['refute', 'after', 'before', 'sensor'].includes(f[0]))) fail(n, 'ključni dokaz protiv krivca je kod njega');
    const others = PLAYERS.filter(q => q !== c).flatMap(q => facts(V.packets[q]));
    if (!others.some(f => f[0] === 'refute' && f[1] === c)) fail(n, 'drugi nemaju dokaz koji obara krivca');
    if (!V.culpritScreen) fail(n, 'nema tajnog ekrana');
  } else {
    if (V.culpritScreen) fail(n, 'NPC krivac ima tajni ekran');
    if (!V.confession) fail(n, 'NPC krivac nema priznanje');
  }

  if (!V.solution || V.solution.length < 2) fail(n, 'nema rešenja');
  if (!failed) console.log(`  ✓ varijanta ${n}: OK`);
}
console.log(failed ? 'NEUSPEH' : 'SVE VARIJANTE PROŠLE');
process.exit(failed ? 1 : 0);
