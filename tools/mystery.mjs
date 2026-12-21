// Alat za slučajeve iz kolekcije (mysteries/).
//
//   MYSTERY_MASTER=... node tools/mystery.mjs seal   <case>   private/<case>.mjs  -> mysteries/cases/<case>.js (šifrovano)
//   MYSTERY_MASTER=... node tools/mystery.mjs open   <case>   mysteries/cases/<case>.js -> private/<case>.json
//   MYSTERY_MASTER=... node tools/mystery.mjs codes  <case>   ispisuje kodove za otključavanje (za prodaju)
//   MYSTERY_MASTER=... node tools/mystery.mjs verify <case>   proverava logiku (ispisuje samo OK/greške)
//
// Sadržaj slučaja je šifrovan (AES-GCM) nasumičnim ključem. Taj ključ je zasebno
// šifrovan za svaki prodajni kod i za glavnu lozinku (MYSTERY_MASTER).
// Kodovi se izvode iz glavne lozinke, pa je dovoljno čuvati samo nju.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (u8) => Buffer.from(u8).toString('base64');
const unb64 = (s) => new Uint8Array(Buffer.from(s, 'base64'));
const hex = (buf) => Buffer.from(buf).toString('hex');
const ITER = 150000;
const CODES_PER_CASE = 50;
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const [, , cmd, caseId] = process.argv;
const MASTER = process.env.MYSTERY_MASTER;
if (!cmd || !caseId) { console.log('Upotreba: node tools/mystery.mjs seal|open|codes|verify <case>'); process.exit(1); }
if (!MASTER && cmd !== 'verify') { console.log('Fali MYSTERY_MASTER.'); process.exit(1); }

export const normCode = (s) => String(s).toUpperCase().replace(/[^A-Z0-9]/g, '');

async function codeFor(id, i) {
  const key = await crypto.subtle.importKey('raw', enc.encode(MASTER), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(`${id}:${i}`)));
  let s = '';
  for (let k = 0; k < 8; k++) s += ALPH[mac[k] % ALPH.length];
  return `${id.toUpperCase()}-${s.slice(0, 4)}-${s.slice(4)}`;
}
async function entryId(normalized) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(`id:${normalized}`))).slice(0, 16); }
async function kek(secret, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function wrap(secret, rawKey) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await kek(secret, salt);
  return { salt: b64(salt), iv: b64(iv), key: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, rawKey))) };
}

async function loadSource(id) {
  const p = new URL(`../private/${id}.mjs`, import.meta.url);
  if (existsSync(p)) return (await import(p.href)).default;
  const j = new URL(`../private/${id}.json`, import.meta.url);
  if (existsSync(j)) return JSON.parse(readFileSync(j, 'utf8'));
  throw new Error(`Nema izvora private/${id}.mjs ni .json (pokreni "open").`);
}

async function openSealed(id) {
  const txt = readFileSync(new URL(`../mysteries/cases/${id}.js`, import.meta.url), 'utf8');
  const sealed = JSON.parse(txt.slice(txt.indexOf('] = ') + 4, txt.lastIndexOf('}') + 1));
  const w = sealed.wraps.find((x) => x.id === 'master');
  const k = await kek(MASTER, unb64(w.salt));
  const raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(w.iv) }, k, unb64(w.key));
  const ck = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(sealed.iv) }, ck, unb64(sealed.data))));
}

// ---------------------------------------------------------------------------
// Provera logike
// ---------------------------------------------------------------------------
function verify(C) {
  let bad = 0;
  const fail = (m) => { bad++; console.log(`  ✗ ${m}`); };
  const OPEN = Object.keys(C.openings);
  const suspects = Object.keys(C.characters).filter((k) => k !== C.owner);
  const facts = (items) => items.flatMap((it) => it.f || []);
  const solve = (items) => {
    const fs = facts(items);
    if (!fs.some((f) => f[0] === 'sensor')) return new Set(suspects);
    let cand = [...OPEN];
    for (const f of fs) {
      if (f[0] === 'after') cand = cand.filter((o) => OPEN.indexOf(o) > OPEN.indexOf(f[1]));
      if (f[0] === 'before') cand = cand.filter((o) => OPEN.indexOf(o) < OPEN.indexOf(f[1]));
    }
    const al = new Set();
    for (const f of fs) if (f[0] === 'alibi') for (const w of f[1]) for (const o of f[2]) al.add(`${w}@${o}`);
    return new Set(suspects.filter((s) => cand.some((o) => !al.has(`${s}@${o}`))));
  };
  const uniq = (s) => s.size === 1 && s.has(C.culprit);
  const chars = [...C.core, ...C.optional];
  if (!C.core.includes(C.culprit)) fail('krivac mora biti osnovni lik (uvek igra)');

  // struktura i prevodi
  for (const ch of chars) {
    const pk = C.packets[ch] || [];
    if (pk.length !== 6) fail(`${ch}: ${pk.length} dokaza (treba 6)`);
    for (const r of [1, 2, 3]) if (pk.filter((it) => it.round === r).length !== 2) fail(`${ch}: runda ${r} nema 2 dokaza`);
    for (const it of pk) {
      if (!it.en || !it.sr) { fail(`${it.id}: fali jezik`); continue; }
      for (const key of ['rows', 'msgs', 'text', 'notes']) {
        if ((it.en[key] || []).length !== (it.sr[key] || []).length) fail(`${it.id}: ${key} se razlikuje EN/SR`);
      }
      for (const f of it.f || []) if (f[0] === 'alibi' && f[1].includes(C.culprit) && f[2].includes(C.theft)) fail(`${it.id}: alibi krivca`);
    }
  }
  for (const L of ['en', 'sr']) {
    if (!C.intro[L] || !C.solution[L] || !C.roles.culprit[L]) fail(`fali ${L} tekst`);
    for (const ch of chars) if (!C.roles.innocent[ch]?.[L]) fail(`fali uloga ${ch} ${L}`);
    for (const k of Object.keys(C.characters)) if (!C.characters[k][L]?.role) fail(`fali opis lika ${k} ${L}`);
  }
  const all = chars.flatMap((c) => C.packets[c]);
  if (!facts(all).some((f) => f[0] === 'herring')) fail('nema lažnog traga');
  if (!facts(all).some((f) => f[0] === 'claim' && f[1] === C.culprit)) fail('krivac nema izjavu');
  if (!facts(all).some((f) => f[0] === 'refute' && f[1] === C.culprit)) fail('izjava krivca nije oborena');
  if (facts(C.packets[C.culprit]).some((f) => ['refute', 'after', 'before', 'sensor'].includes(f[0]))) fail('ključni dokaz protiv krivca je kod njega');

  // za 4, 5 i 6 igrača
  for (let extra = 0; extra <= C.optional.length; extra++) {
    const players = [...C.core, ...C.optional.slice(0, extra)];
    const absent = C.optional.slice(extra);
    const pub = absent.flatMap((c) => C.packets[c]);
    const n = players.length;
    if (!uniq(solve(all))) fail(`${n} igrača: nema jedinstvenog rešenja`);
    for (const p of players) {
      if (uniq(solve([...pub, ...C.packets[p]]))) fail(`${n} igrača: ${p} rešava sam (uz zajedničke dokaze)`);
      const rest = [...pub, ...players.filter((q) => q !== p).flatMap((q) => C.packets[q])];
      if (uniq(solve(rest))) fail(`${n} igrača: paket ${p} nije neophodan`);
    }
    if (!bad) console.log(`  ✓ ${n} igrača: OK`);
  }
  return bad;
}

// ---------------------------------------------------------------------------
if (cmd === 'seal') {
  const C = await loadSource(caseId);
  const rawKey = crypto.getRandomValues(new Uint8Array(32));
  const ck = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['encrypt']);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, ck, enc.encode(JSON.stringify(C)))));
  const wraps = [{ id: 'master', ...(await wrap(MASTER, rawKey)) }];
  for (let i = 1; i <= CODES_PER_CASE; i++) {
    const code = normCode(await codeFor(caseId, i));
    wraps.push({ id: await entryId(code), ...(await wrap(code, rawKey)) });
  }
  const sealed = { id: caseId, version: C.version || 1, iter: ITER, iv: b64(iv), data, wraps };
  writeFileSync(new URL(`../mysteries/cases/${caseId}.js`, import.meta.url),
    `// Šifrovan sadržaj slučaja "${caseId}". Otključava se kodom.\n(window.SEALED_CASES = window.SEALED_CASES || {})[${JSON.stringify(caseId)}] = ${JSON.stringify(sealed)};\n`);
  console.log(`Zapečaćeno: mysteries/cases/${caseId}.js (${CODES_PER_CASE} kodova)`);
} else if (cmd === 'open') {
  const C = await openSealed(caseId);
  writeFileSync(new URL(`../private/${caseId}.json`, import.meta.url), JSON.stringify(C, null, 2));
  console.log(`Otvoreno: private/${caseId}.json`);
} else if (cmd === 'codes') {
  for (let i = 1; i <= CODES_PER_CASE; i++) console.log(await codeFor(caseId, i));
} else if (cmd === 'verify') {
  const C = MASTER && !existsSync(new URL(`../private/${caseId}.mjs`, import.meta.url)) ? await openSealed(caseId) : await loadSource(caseId);
  const bad = verify(C);
  console.log(bad ? 'NEUSPEH' : 'SLUČAJ PROŠAO');
  process.exit(bad ? 1 : 0);
}
