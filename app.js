import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getDatabase, ref, onValue, set, get, remove, runTransaction, onDisconnect, connectDatabaseEmulator,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';
import { firebaseConfig } from './firebase-config.js';
import {
  VARIANTS, PLAYERS, SUSPECTS, CULPRITS, CHARACTERS, INTRO, ROLE_INNOCENT,
} from './cases/galerija.js';

// ---------------------------------------------------------------------------
// Podešavanja
// ---------------------------------------------------------------------------
const ROUNDS = 3;
const params = new URLSearchParams(location.search);
const EMU = params.get('emu');
const ROUND_MS = (Number(params.get('runda')) || 300) * 1000; // ?runda=20 za brzo testiranje
const CODE_LETTERS = 'ABCDEFGHJKLMNPRSTUVZ';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nameOf = (k) => CHARACTERS[k]?.name || k;

// ---------------------------------------------------------------------------
// Stanje klijenta
// ---------------------------------------------------------------------------
let db;
let serverOffset = 0;
const now = () => Date.now() + serverOffset;

const cid = (() => {
  let c = localStorage.getItem('galerija.cid');
  if (!c) { c = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('galerija.cid', c); }
  return c;
})();

let roomCode = null;
let room = null;
let me = null; // lik ovog igrača
let unsubRoom = null;
let unsubPresence = null;
let currentScreen = null;
let currentTab = 'dokazi';
let rendered = { gameNo: null, round: null, phase: null, voteRound: null, endKey: null };
let lastAdvanceTry = 0;
let wakeLock = null;

function saveSession() { localStorage.setItem('galerija.session', JSON.stringify({ code: roomCode, char: me })); }
function loadSession() { try { return JSON.parse(localStorage.getItem('galerija.session')); } catch { return null; } }
function clearSession() { localStorage.removeItem('galerija.session'); }

// Krivac se u bazi ne čuva kao čist tekst (da ne iskoči slučajno).
function encV(key) {
  const salt = Math.random().toString(36).slice(2, 8);
  return btoa(`${salt}|${key}|${salt.split('').reverse().join('')}`).split('').reverse().join('');
}
function decV(v) {
  try { return atob(String(v).split('').reverse().join('')).split('|')[1]; } catch { return null; }
}

// ---------------------------------------------------------------------------
// Ekrani i pomoćne stvari
// ---------------------------------------------------------------------------
function show(id) {
  if (currentScreen === id) return;
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === `screen-${id}`));
  currentScreen = id;
  window.scrollTo(0, 0);
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}

function openModal(html, { dismissable = true } = {}) {
  $('#modal-card').innerHTML = html;
  $('#modal').hidden = false;
  $('#modal').dataset.dismissable = dismissable ? '1' : '';
  document.body.classList.add('no-scroll');
}
function closeModal() {
  $('#modal').hidden = true;
  $('#modal-card').innerHTML = '';
  document.body.classList.remove('no-scroll');
}
$('#modal').addEventListener('click', (e) => {
  if (e.target.id === 'modal' && $('#modal').dataset.dismissable) closeModal();
  const btn = e.target.closest('[data-close]');
  if (btn) closeModal();
});

async function keepAwake(on) {
  try {
    if (on && !wakeLock && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { /* nije podržano */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && room?.game && ['round', 'vote'].includes(room.game.phase)) keepAwake(true);
});

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------
async function boot() {
  if (!EMU && (!firebaseConfig.apiKey || String(firebaseConfig.apiKey).startsWith('TODO'))) { show('config'); return; }
  const cfg = EMU
    ? { apiKey: 'emu', projectId: 'galerija-test', databaseURL: 'https://galerija-test-default-rtdb.firebaseio.com' }
    : firebaseConfig;
  const app = initializeApp(cfg);
  db = getDatabase(app);
  if (EMU) connectDatabaseEmulator(db, location.hostname, Number(EMU) > 1 ? Number(EMU) : 9000);
  onValue(ref(db, '.info/serverTimeOffset'), (s) => { serverOffset = s.val() || 0; });

  const s = loadSession();
  if (s?.code) {
    try {
      const snap = await get(ref(db, `rooms/${s.code}`));
      const r = snap.val();
      if (r) {
        roomCode = s.code;
        if (s.char && r.players?.[s.char]?.cid === cid) me = s.char;
        watchRoom();
        return;
      }
    } catch (e) { console.error(e); }
    clearSession();
  }
  showHome();
}

function showHome(err = '') {
  if (unsubRoom) { unsubRoom(); unsubRoom = null; }
  stopPresence();
  roomCode = null; room = null; me = null;
  rendered = { gameNo: null, round: null, phase: null, voteRound: null, endKey: null };
  keepAwake(false);
  $('#home-error').textContent = err;
  show('home');
}

// ---------------------------------------------------------------------------
// Početni ekran: napravi / uđi
// ---------------------------------------------------------------------------
function randomCode() {
  let c = '';
  for (let i = 0; i < 4; i++) c += CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)];
  return c;
}

$('#btn-create').addEventListener('click', async () => {
  const btn = $('#btn-create');
  btn.disabled = true;
  try {
    for (let attempt = 0; attempt < 8; attempt++) {
      const code = randomCode();
      const res = await runTransaction(ref(db, `rooms/${code}`), (r) => {
        if (r) return; // zauzeto
        return { createdAt: Date.now(), game: { phase: 'lobby', no: 0 } };
      });
      if (res.committed) {
        roomCode = code; me = null; saveSession(); watchRoom();
        return;
      }
    }
    $('#home-error').textContent = 'Nisam uspeo da napravim sobu. Probaj ponovo.';
  } catch (e) {
    console.error(e);
    $('#home-error').textContent = 'Greška u vezi sa bazom. Proveri internet.';
  } finally { btn.disabled = false; }
});

$('#join-code').addEventListener('input', (e) => {
  e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
});

$('#join-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const code = $('#join-code').value.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) { $('#home-error').textContent = 'Kod ima 4 slova.'; return; }
  try {
    const snap = await get(ref(db, `rooms/${code}`));
    if (!snap.exists()) { $('#home-error').textContent = `Soba ${code} ne postoji.`; return; }
    roomCode = code; me = null; saveSession(); watchRoom();
  } catch (err) {
    console.error(err);
    $('#home-error').textContent = 'Greška u vezi sa bazom. Proveri internet.';
  }
});

// ---------------------------------------------------------------------------
// Soba
// ---------------------------------------------------------------------------
function watchRoom() {
  if (unsubRoom) unsubRoom();
  unsubRoom = onValue(ref(db, `rooms/${roomCode}`), (snap) => {
    room = snap.val();
    onRoom();
  }, (err) => { console.error(err); showHome('Izgubljena veza sa sobom.'); });
}

function onRoom() {
  if (!room) { clearSession(); showHome('Soba više ne postoji.'); return; }
  if (me && room.players?.[me]?.cid !== cid) {
    // neko drugi je preuzeo lik ili smo izbačeni
    stopPresence();
    me = null; saveSession();
    toast('Tvoj lik je preuzet. Izaberi ponovo.');
  }
  if (me && !unsubPresence) startPresence();
  if (me && room.host == null) setTimeout(() => runTransaction(ref(db, `rooms/${roomCode}/host`), (h) => (h ? undefined : me)).catch(() => {}), 0);

  if (!me) { renderPick(); show('pick'); return; }
  const phase = room.game?.phase || 'lobby';
  if (phase === 'lobby') { renderLobby(); show('lobby'); keepAwake(false); }
  else if (phase === 'round') { renderGame(); show('game'); keepAwake(true); }
  else if (phase === 'vote') { renderVote(); show('vote'); keepAwake(true); }
  else if (phase === 'end') { renderEnd(); show('end'); keepAwake(false); }
}

function startPresence() {
  const onlineRef = ref(db, `rooms/${roomCode}/online/${me}`);
  unsubPresence = onValue(ref(db, '.info/connected'), (s) => {
    if (s.val() === true) {
      onDisconnect(onlineRef).remove().then(() => set(onlineRef, true)).catch(() => {});
    }
  });
}
function stopPresence() {
  if (unsubPresence) { unsubPresence(); unsubPresence = null; }
}

// ---------------------------------------------------------------------------
// Izbor lika
// ---------------------------------------------------------------------------
function renderPick() {
  $('#pick-code').textContent = roomCode;
  const players = room.players || {};
  const online = room.online || {};
  const started = room.game && room.game.phase !== 'lobby';
  $('#pick-list').innerHTML = PLAYERS.map((k) => {
    const c = CHARACTERS[k];
    const taken = !!players[k];
    const away = taken && !online[k];
    let action;
    if (!taken) action = started ? '<span class="pill">igra je počela</span>' : '<span class="pill pill-ok">slobodan</span>';
    else if (away) action = '<span class="pill pill-warn">van mreže – vrati se kao on</span>';
    else action = '<span class="pill">zauzet</span>';
    const disabled = (taken && !away) || (!taken && started);
    return `<button class="pick-card" data-char="${k}" ${disabled ? 'disabled' : ''}>
      <span class="pick-emoji">${c.emoji}</span>
      <span class="pick-text"><span class="pick-name">${esc(c.name)}</span><span class="pick-role">${esc(c.role)}</span></span>
      ${action}
    </button>`;
  }).join('');
}

$('#pick-list').addEventListener('click', async (e) => {
  const btn = e.target.closest('.pick-card');
  if (!btn || btn.disabled) return;
  const k = btn.dataset.char;
  const wasAway = !!room?.players?.[k] && !room?.online?.[k];
  if (wasAway && !confirm(`${nameOf(k)} je već u sobi, ali nije na mreži. Da li si to ti (npr. sa drugog pregledača)?`)) return;
  btn.disabled = true;
  try {
    const res = await runTransaction(ref(db, `rooms/${roomCode}/players/${k}`), (p) => {
      if (p && p.cid !== cid && !wasAway) return; // zauzet
      return { cid, at: Date.now() };
    });
    if (!res.committed) { $('#pick-error').textContent = `${nameOf(k)} je već zauzet.`; return; }
    $('#pick-error').textContent = '';
    me = k;
    saveSession();
    startPresence();
    await runTransaction(ref(db, `rooms/${roomCode}/host`), (h) => (h ? undefined : k));
    onRoom();
  } catch (err) {
    console.error(err);
    $('#pick-error').textContent = 'Greška. Probaj ponovo.';
  } finally { btn.disabled = false; }
});

$('#pick-back').addEventListener('click', () => { clearSession(); showHome(); });

// ---------------------------------------------------------------------------
// Lobi
// ---------------------------------------------------------------------------
function hostCanStart() {
  const host = room.host;
  return host === me || !host || !room.online?.[host];
}

function renderLobby() {
  $('#lobby-code').textContent = roomCode;
  const players = room.players || {};
  const online = room.online || {};
  const count = PLAYERS.filter((k) => players[k]).length;
  $('#lobby-players').innerHTML = PLAYERS.map((k) => {
    const c = CHARACTERS[k];
    const inRoom = !!players[k];
    const dot = inRoom ? `<span class="dot ${online[k] ? 'on' : 'off'}" title="${online[k] ? 'na mreži' : 'van mreže'}"></span>` : '';
    return `<div class="lobby-slot ${inRoom ? 'in' : ''} ${k === me ? 'me' : ''}">
      <span class="pick-emoji">${c.emoji}</span>
      <span class="pick-text"><span class="pick-name">${esc(c.name)} ${k === me ? '<small>(ti)</small>' : ''} ${room.host === k ? '<span title="domaćin">👑</span>' : ''}</span>
      <span class="pick-role">${inRoom ? 'u sobi' : 'čeka se…'}</span></span>
      ${dot}
    </div>`;
  }).join('');
  const missing = 3 - count;
  const btn = $('#btn-start');
  const canStart = hostCanStart();
  btn.hidden = !canStart;
  btn.disabled = missing > 0;
  if (missing > 0) $('#lobby-status').textContent = `Čekamo još ${missing === 1 ? 'jednog' : missing === 2 ? 'dvojicu' : 'trojicu'}.`;
  else $('#lobby-status').textContent = canStart ? 'Svi su tu! Pritisni „Počni”.' : `Svi su tu. Čekamo da ${nameOf(room.host)} pritisne „Počni”.`;
}

function newGame(no, prevKey) {
  const pool = CULPRITS.filter((c) => c !== prevKey);
  const key = pool[Math.floor(Math.random() * pool.length)];
  return { no, phase: 'round', round: 1, endsAt: now() + ROUND_MS, v: encV(key) };
}

$('#btn-start').addEventListener('click', async () => {
  if (!PLAYERS.every((k) => room.players?.[k])) return;
  await runTransaction(ref(db, `rooms/${roomCode}/game`), (g) => {
    if (g && g.phase !== 'lobby') return;
    return newGame((g?.no || 0) + 1, null);
  });
});

$('#btn-leave').addEventListener('click', async () => {
  if (!confirm('Napuštaš sobu?')) return;
  const code = roomCode; const k = me;
  stopPresence();
  try {
    await onDisconnect(ref(db, `rooms/${code}/online/${k}`)).cancel();
    await remove(ref(db, `rooms/${code}/online/${k}`));
    await remove(ref(db, `rooms/${code}/players/${k}`));
    if (room?.host === k) {
      const other = PLAYERS.find((p) => p !== k && room.players?.[p]);
      await set(ref(db, `rooms/${code}/host`), other || null);
    }
  } catch (e) { console.error(e); }
  clearSession();
  showHome();
});

$('#btn-share').addEventListener('click', async () => {
  const url = location.origin + location.pathname;
  const text = `Galerija – detektivska igra. Kod sobe: ${roomCode}`;
  try {
    if (navigator.share) { await navigator.share({ title: 'Galerija', text, url }); return; }
    await navigator.clipboard.writeText(`${text}\n${url}`);
    toast('Kopirano!');
  } catch { /* otkazano */ }
});

// ---------------------------------------------------------------------------
// Igra
// ---------------------------------------------------------------------------
function myVariant() {
  const key = decV(room?.game?.v);
  return VARIANTS[key] ? { key, V: VARIANTS[key] } : null;
}

function renderGame() {
  const g = room.game;
  const mv = myVariant();
  if (!mv) return;
  if (rendered.gameNo !== g.no) {
    rendered.gameNo = g.no;
    rendered.round = null;
    renderCaseTab();
    renderRoleTab(mv.V);
    loadNotes();
    setTab('dokazi');
    maybeShowRoleModal(mv.V);
  }
  if (rendered.round !== g.round) {
    const isNewRound = rendered.round !== null;
    rendered.round = g.round;
    renderEvidenceTab(mv.V, g.round);
    if (isNewRound) {
      toast(`Runda ${g.round}: novi dokazi!`);
      if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
      if (currentTab !== 'dokazi') $('#badge-dokazi').hidden = false;
    }
  }
  $('#round-label').textContent = `Runda ${g.round}/${ROUNDS}`;
  const ready = g.ready || {};
  const readyCount = PLAYERS.filter((p) => ready[p] === g.round).length;
  const iAmReady = ready[me] === g.round;
  const rb = $('#btn-ready');
  rb.classList.toggle('is-ready', iAmReady);
  rb.textContent = iAmReady ? `Spreman ✓ (${readyCount}/3)` : `Spreman (${readyCount}/3)`;
  $('#ready-strip').innerHTML = PLAYERS.map((p) => `<span class="rs ${ready[p] === g.round ? 'ok' : ''}">${CHARACTERS[p].emoji} ${esc(nameOf(p))}${ready[p] === g.round ? ' ✓' : ''}</span>`).join('');
  if (readyCount === 3) setTimeout(tryAdvance, 0);
  setTimeout(tick, 0);
}

function tick() {
  const g = room?.game;
  if (!g || g.phase !== 'round') return;
  const left = Math.max(0, g.endsAt - now());
  const m = Math.floor(left / 60000);
  const s = Math.floor((left % 60000) / 1000);
  const t = $('#timer');
  t.textContent = `${m}:${String(s).padStart(2, '0')}`;
  t.classList.toggle('low', left < 60000);
  if (left <= 0) tryAdvance();
}
setInterval(tick, 500);

function tryAdvance() {
  const g = room?.game;
  if (!g || g.phase !== 'round') return;
  if (Date.now() - lastAdvanceTry < 1500) return;
  lastAdvanceTry = Date.now();
  const r = g.round;
  runTransaction(ref(db, `rooms/${roomCode}/game`), (cur) => {
    if (!cur) return cur;
    if (cur.phase !== 'round' || cur.round !== r) return;
    const all = PLAYERS.every((p) => cur.ready?.[p] === cur.round);
    if (!all && now() < cur.endsAt) return;
    if (cur.round < ROUNDS) {
      cur.round += 1;
      cur.endsAt = now() + ROUND_MS;
    } else {
      cur.phase = 'vote';
      cur.voteRound = 1;
    }
    cur.ready = null;
    return cur;
  }).catch((e) => console.error(e));
}

$('#btn-ready').addEventListener('click', async () => {
  const g = room?.game;
  if (!g || g.phase !== 'round') return;
  const iAmReady = g.ready?.[me] === g.round;
  await set(ref(db, `rooms/${roomCode}/game/ready/${me}`), iAmReady ? null : g.round);
  lastAdvanceTry = 0;
  tryAdvance();
});

function setTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
  document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  if (tab === 'dokazi') $('#badge-dokazi').hidden = true;
  $('.game-main').scrollTop = 0;
  window.scrollTo(0, 0);
}
document.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));

// --- Slučaj ---
function introHTML() {
  return `
    <div class="case-head">
      <div class="neon small-neon">GALERIJA</div>
      <h1 class="title">${esc(INTRO.title)}</h1>
    </div>
    <article class="ev phone viber">
      <div class="viber-head"><span class="avatar">K</span><div><b>${esc(nameOf('kuridja'))}</b><small>Grupa „GALERIJA 🍺”</small></div></div>
      <div class="viber-chat">
        ${INTRO.message.map((m) => `<div class="bubble them"><span class="sender">Kuriđa</span>${esc(m)}<span class="btime">${esc(INTRO.time)}</span></div>`).join('')}
      </div>
    </article>
    <section class="rules">
      <h3>Činjenice (proverene)</h3>
      <ol>${INTRO.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>
    </section>`;
}

function charactersHTML() {
  return `<section class="cast"><h3>Likovi</h3>${['kuridja', ...SUSPECTS].map((k) => {
    const c = CHARACTERS[k];
    return `<div class="cast-row"><span class="pick-emoji">${c.emoji}</span><div><b>${esc(c.name)}</b> <span class="muted small">· ${esc(c.role)}</span><div class="small">${esc(c.desc)}</div></div></div>`;
  }).join('')}</section>`;
}

function renderCaseTab() {
  $('#tab-slucaj').innerHTML = `<div class="pad">${introHTML()}${charactersHTML()}</div>`;
}

// --- Uloga ---
function roleHTML(V) {
  const amCulprit = V.culprit === me;
  if (amCulprit) {
    const cs = V.culpritScreen;
    return `<div class="role-card culprit">
      <div class="role-stamp">TAJNO</div>
      <h2 class="role-title">TI SI KRIVAC</h2>
      <p class="role-sub">${esc(nameOf(me))}, ti si uzeo Kuriđinu „bombonjeru”. Niko ne sme da sazna.</p>
      <h3>Šta si uradio</h3>
      ${cs.what.map((w) => `<p>${esc(w)}</p>`).join('')}
      <h3>Kako da se izvučeš</h3>
      <ul>${cs.tips.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    </div>`;
  }
  return `<div class="role-card innocent">
    <div class="role-stamp">TAJNO</div>
    <h2 class="role-title">NISI TI</h2>
    <p class="role-sub">${esc(ROLE_INNOCENT[me])}</p>
    <h3>Tvoj cilj</h3>
    <ul>
      <li>Poredi svoje dokaze sa drugima. Niko nema sve.</li>
      <li>Pazi: neko za stolom možda laže.</li>
      <li>Na kraju svi tajno glasaju. Većina (2 od 3) odlučuje.</li>
    </ul>
  </div>`;
}

function renderRoleTab(V) {
  $('#tab-uloga').innerHTML = `<div class="pad">${roleHTML(V)}</div>`;
}

function maybeShowRoleModal(V) {
  const key = `galerija.seen.${roomCode}.${room.game.no}.${me}`;
  if (localStorage.getItem(key)) return;
  openModal(`
    <div class="secret-gate">
      <div class="logo-badge">🤫</div>
      <h2 class="h2">Tajni ekran</h2>
      <p class="muted">Okreni telefon od drugih. Ono što sledi vidiš samo ti.</p>
      <button class="btn btn-primary btn-xl" id="reveal-role">Prikaži moju ulogu</button>
    </div>`, { dismissable: false });
  $('#reveal-role').addEventListener('click', () => {
    $('#modal-card').innerHTML = `${roleHTML(V)}<button class="btn btn-primary btn-xl" data-close>Razumem</button>`;
    localStorage.setItem(key, '1');
  });
}

// --- Beleške ---
function notesKey() { return `galerija.notes.${roomCode}.${room?.game?.no}.${me}`; }
function loadNotes() { $('#notes').value = localStorage.getItem(notesKey()) || ''; $('#notes-saved').textContent = ''; }
let notesTimer;
$('#notes').addEventListener('input', () => {
  clearTimeout(notesTimer);
  notesTimer = setTimeout(() => {
    localStorage.setItem(notesKey(), $('#notes').value);
    $('#notes-saved').textContent = 'Sačuvano ✓';
  }, 300);
});

// --- Dokazi ---
function renderEvidenceTab(V, round) {
  const packet = V.packets[me] || [];
  const unlocked = packet.filter((it) => it.round <= round);
  const locked = packet.filter((it) => it.round > round);
  const byRound = [1, 2, 3].map((r) => locked.filter((it) => it.round === r).length);
  $('#tab-dokazi').innerHTML = `<div class="pad">
    <h2 class="h2">Moji dokazi <span class="muted small">(${unlocked.length}/${packet.length})</span></h2>
    <p class="muted small">Ove dokaze vidiš samo ti. Možeš da ih čitaš naglas, prepričaš… ili prećutiš.</p>
    ${unlocked.map((it, i) => evidenceHTML(it, i + 1, it.round === round && round > 1)).join('')}
    ${[2, 3].filter((r) => byRound[r - 1]).map((r) => `<div class="locked">🔒 ${byRound[r - 1]} ${byRound[r - 1] === 1 ? 'dokaz' : 'dokaza'} se otključava${byRound[r - 1] === 1 ? '' : 'ju'} u rundi ${r}</div>`).join('')}
  </div>`;
}

function photoHTML(desc) {
  return `<div class="photo"><div class="photo-icon">📷</div><div class="photo-desc">${esc(desc)}</div></div>`;
}

function evidenceHTML(it, n, isNew) {
  const tag = `<div class="ev-tag">Dokaz #${n}${isNew ? ' <span class="new">NOVO</span>' : ''}</div>`;
  switch (it.type) {
    case 'izjava':
      return `<article class="ev paper izjava">${tag}
        <div class="stamp">IZJAVA</div>
        <h3 class="ev-title">${esc(it.title)}</h3>
        <div class="ev-meta">Zapisao: Kuriđa · posle ponoći</div>
        <div class="typewriter">${it.text.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
        <div class="signature">${esc(nameOf(it.who))}</div>
      </article>`;
    case 'viber': {
      return `<article class="ev phone viber">${tag}
        <div class="viber-head"><span class="avatar">${esc(it.contact[0])}</span><div><b>${esc(it.contact)}</b><small>${esc(it.subtitle || '')}</small></div></div>
        <div class="viber-chat">
          ${it.msgs.map((m) => {
            const mine = m.from === it.owner;
            return `<div class="bubble ${mine ? 'mine' : 'them'}">${mine ? '' : `<span class="sender">${esc(m.from)}</span>`}${m.photo ? photoHTML(m.photo) : ''}${m.text ? `<span>${esc(m.text)}</span>` : ''}<span class="btime">${esc(m.t)}</span></div>`;
          }).join('')}
        </div>
        <div class="ev-caption">${esc(it.title)}</div>
      </article>`;
    }
    case 'log':
      return `<article class="ev log log-${it.style}">${tag}
        <div class="log-head">${it.style === 'kamera' ? '<span class="rec">● REC</span>' : ''}<b>${esc(it.title)}</b><small>${esc(it.subtitle || '')}</small></div>
        <table class="log-table">${it.rows.map((r) => `<tr><td class="lt">${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</table>
        ${it.photo ? photoHTML(it.photo) : ''}
        ${it.note ? `<div class="log-note">${esc(it.note)}</div>` : ''}
      </article>`;
    case 'kasa':
      return `<article class="ev receipt">${tag}
        <div class="rc-head">KAFIĆ GALERIJA<br>— ${esc(it.title.toUpperCase())} —<br><small>${esc(it.subtitle || '')}</small></div>
        <table class="rc-table"><tr><th>Vreme</th><th>Kasir</th><th>Stavka</th></tr>
        ${it.rows.map((r) => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</table>
        ${it.note ? `<div class="rc-foot">${esc(it.note)}</div>` : ''}
      </article>`;
    case 'racun':
      return `<article class="ev receipt">${tag}
        <div class="rc-head">${esc(it.header)}<br><small>${esc(it.title)} · ${esc(it.subtitle || '')}</small></div>
        <table class="rc-table">${it.rows.map((r) => `<tr><td>${esc(r[0])}</td><td class="num">${esc(r[1])}</td></tr>`).join('')}
        <tr class="total"><td>UKUPNO</td><td class="num">${esc(it.total)}</td></tr></table>
        <div class="rc-foot">${esc(it.footer)}</div>
      </article>`;
    case 'insta':
      return `<article class="ev insta">${tag}
        <div class="story">
          <div class="story-bars"><span></span><span class="on"></span><span></span></div>
          <div class="story-user"><span class="avatar ig">${esc(it.user[0].toUpperCase())}</span><b>${esc(it.user)}</b><span class="story-time">${esc(it.time)}</span></div>
          ${photoHTML(it.photo)}
          <div class="story-caption">${esc(it.caption)}</div>
        </div>
        <div class="ev-caption">${esc(it.title)} · objavljeno u ${esc(it.time)}</div>
      </article>`;
    case 'beleska':
      return `<article class="ev note-paper">${tag}
        <h3 class="ev-title hand">${esc(it.title)}</h3>
        <div class="ev-meta">${esc(it.subtitle || '')}</div>
        <div class="hand">${it.text.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
      </article>`;
    case 'plan':
      return `<article class="ev paper plan">${tag}
        <h3 class="ev-title">${esc(it.title)}</h3>
        <div class="ev-meta">${esc(it.subtitle || '')}</div>
        ${PLAN_SVG}
        <ul class="plan-notes">${it.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
      </article>`;
    default:
      return `<article class="ev paper">${tag}<h3>${esc(it.title)}</h3></article>`;
  }
}

const PLAN_SVG = `
<svg class="plan-svg" viewBox="0 0 360 430" role="img" aria-label="Plan kafića i podruma">
  <defs>
    <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="#8a7a5c" stroke-width="1.2"/></pattern>
  </defs>
  <g font-family="Special Elite, Courier New, monospace" font-size="11" fill="#2b2418">
    <text x="10" y="16" font-size="13" font-weight="bold">PRIZEMLJE</text>
    <rect x="10" y="24" width="340" height="210" fill="none" stroke="#2b2418" stroke-width="3"/>
    <!-- hodnik -->
    <rect x="250" y="24" width="100" height="80" fill="url(#hatch)" opacity=".35"/>
    <line x1="250" y1="24" x2="250" y2="84" stroke="#2b2418" stroke-width="2"/>
    <text x="262" y="42">HODNIK</text>
    <rect x="300" y="50" width="44" height="30" fill="#f6eedb" stroke="#2b2418"/>
    <text x="311" y="69">WC</text>
    <rect x="256" y="78" width="38" height="8" fill="#b23a2b"/>
    <text x="252" y="100" font-size="9">VRATA PODRUMA</text>
    <text x="252" y="111" font-size="9">(senzor)</text>
    <!-- zadnja vrata -->
    <rect x="345" y="30" width="8" height="18" fill="#2b2418"/>
    <text x="270" y="18" font-size="9">zadnja vrata 🔒</text>
    <!-- šank -->
    <rect x="200" y="130" width="40" height="95" fill="#d9c9a3" stroke="#2b2418" stroke-width="2"/>
    <text x="205" y="182" transform="rotate(-90 214 178)">ŠANK</text>
    <text x="245" y="150">🔑 kukica</text>
    <text x="245" y="172">💶 kasa</text>
    <text x="245" y="194">🚰 točionik</text>
    <!-- stolovi -->
    <circle cx="70" cy="80" r="16" fill="none" stroke="#2b2418"/><text x="64" y="84">1</text>
    <circle cx="140" cy="80" r="16" fill="none" stroke="#2b2418"/><text x="134" y="84">2</text>
    <circle cx="70" cy="140" r="16" fill="none" stroke="#2b2418"/><text x="64" y="144">4</text>
    <circle cx="140" cy="140" r="16" fill="none" stroke="#2b2418"/><text x="134" y="144">5</text>
    <circle cx="95" cy="196" r="16" fill="none" stroke="#2b2418" stroke-width="2"/><text x="89" y="200">3</text>
    <text x="22" y="226" font-size="10">🎯 pikado</text>
    <!-- ulaz -->
    <rect x="140" y="228" width="50" height="10" fill="#f6eedb" stroke="#2b2418" stroke-width="2"/>
    <text x="142" y="252">ULAZ</text>
    <text x="194" y="252" font-size="10">📹 kamera</text>
    <!-- podrum -->
    <text x="10" y="290" font-size="13" font-weight="bold">PODRUM</text>
    <rect x="10" y="298" width="340" height="122" fill="none" stroke="#2b2418" stroke-width="3"/>
    <g stroke="#2b2418">
      <line x1="20" y1="306" x2="20" y2="350"/><line x1="70" y1="306" x2="70" y2="350"/>
      ${Array.from({ length: 7 }, (_, i) => `<line x1="20" y1="${308 + i * 6}" x2="70" y2="${308 + i * 6}"/>`).join('')}
    </g>
    <text x="22" y="364" font-size="9">stepenice (12)</text>
    <text x="22" y="375" font-size="9">↑ do vrata</text>
    <circle cx="100" cy="320" r="10" fill="#c9b48a" stroke="#2b2418"/><circle cx="124" cy="320" r="10" fill="#c9b48a" stroke="#2b2418"/>
    <text x="90" y="345" font-size="9">burad</text>
    <rect x="20" y="388" width="60" height="26" fill="#e8eef0" stroke="#2b2418"/>
    <text x="24" y="405" font-size="9">zamrzivač</text>
    <rect x="265" y="350" width="80" height="64" fill="#d9c9a3" stroke="#2b2418"/>
    <text x="272" y="368" font-size="9">gajbe piva</text>
    <text x="272" y="384" font-size="9">★ ćošak</text>
    <text x="150" y="410" font-size="9">← 15 koraka →</text>
  </g>
</svg>`;

// ---------------------------------------------------------------------------
// Glasanje
// ---------------------------------------------------------------------------
let pendingVote = null;

function renderVote() {
  const g = room.game;
  const vr = g.voteRound || 1;
  const votes = g.votes?.[`r${vr}`] || {};
  const myVote = votes[me];
  const votedCount = PLAYERS.filter((p) => votes[p]).length;
  if (votedCount === 3) setTimeout(tally, 0); // ne pozivati transakciju usred renderovanja
  const key = `${g.no}:${vr}:${myVote || ''}:${votedCount}`;
  if (rendered.voteKey === key) return;
  rendered.voteKey = key;
  if (rendered.gameNo !== g.no) { rendered.gameNo = g.no; rendered.round = null; }
  $('#vote-title').textContent = vr === 1 ? 'Glasanje' : 'Ponovno glasanje';

  let banner = '';
  if (vr === 2) {
    const prev = g.votes?.r1 || {};
    const names = [...new Set(PLAYERS.map((p) => prev[p]).filter(Boolean))].map(nameOf).join(', ');
    banner = `<div class="banner warn"><b>Nerešeno 1–1–1!</b> Glasove su dobili: ${esc(names)}. Popričajte još jednom – ovo je poslednje glasanje.</div>`;
  }

  if (myVote) {
    $('#vote-body').innerHTML = `${banner}
      <div class="center-stack">
        <div class="logo-badge">🗳️</div>
        <h2 class="h2">Glasao si za: ${esc(nameOf(myVote))}</h2>
        <p class="muted">Čekamo ostale (${votedCount}/3)…</p>
        <div class="ready-strip static">${PLAYERS.map((p) => `<span class="rs ${votes[p] ? 'ok' : ''}">${CHARACTERS[p].emoji} ${esc(nameOf(p))}${votes[p] ? ' ✓' : ''}</span>`).join('')}</div>
      </div>`;
    return;
  }
  pendingVote = null;
  $('#vote-body').innerHTML = `${banner}
    <h2 class="h2">Ko je uzeo bombonjeru?</h2>
    <p class="muted small">Glasaš tajno. Odlučuje većina (2 od 3). Glas se ne može promeniti.</p>
    <div class="suspect-grid">
      ${SUSPECTS.map((k) => {
        const c = CHARACTERS[k];
        return `<button class="suspect" data-s="${k}"><span class="pick-emoji">${c.emoji}</span><b>${esc(c.name)}</b><small>${esc(c.role)}</small></button>`;
      }).join('')}
    </div>
    <button class="btn btn-danger btn-xl" id="btn-vote" disabled>Izaberi osumnjičenog</button>
    <p class="muted small center">Glasalo: ${votedCount}/3</p>`;
}

$('#vote-body').addEventListener('click', async (e) => {
  const s = e.target.closest('.suspect');
  if (s) {
    pendingVote = s.dataset.s;
    document.querySelectorAll('.suspect').forEach((b) => b.classList.toggle('sel', b === s));
    const b = $('#btn-vote');
    b.disabled = false;
    b.textContent = `Optužujem: ${nameOf(pendingVote)}`;
    return;
  }
  if (e.target.id === 'btn-vote' && pendingVote) {
    const g = room.game;
    const vr = g.voteRound || 1;
    e.target.disabled = true;
    await set(ref(db, `rooms/${roomCode}/game/votes/r${vr}/${me}`), pendingVote);
    tally();
  }
});

function tally() {
  runTransaction(ref(db, `rooms/${roomCode}/game`), (g) => {
    if (!g) return g;
    if (g.phase !== 'vote') return;
    const vr = g.voteRound || 1;
    const vs = g.votes?.[`r${vr}`] || {};
    if (!PLAYERS.every((p) => vs[p])) return;
    const counts = {};
    PLAYERS.forEach((p) => { counts[vs[p]] = (counts[vs[p]] || 0) + 1; });
    const top = Object.keys(counts).find((k) => counts[k] >= 2);
    if (top) { g.phase = 'end'; g.accused = top; }
    else if (vr === 1) { g.voteRound = 2; }
    else { g.phase = 'end'; g.accused = 'niko'; }
    return g;
  }).catch((e) => console.error(e));
}

$('#vote-to-evidence').addEventListener('click', () => {
  const mv = myVariant();
  if (!mv) return;
  const packet = mv.V.packets[me] || [];
  const notes = localStorage.getItem(notesKey()) || '';
  openModal(`
    <div class="modal-top"><h2 class="h2">Moji dokazi</h2><button class="icon-btn" data-close aria-label="Zatvori">✕</button></div>
    ${notes ? `<article class="ev note-paper"><h3 class="ev-title hand">Moje beleške</h3><div class="hand pre">${esc(notes)}</div></article>` : ''}
    ${packet.map((it, i) => evidenceHTML(it, i + 1, false)).join('')}
    <button class="btn btn-secondary btn-xl" data-close>Nazad na glasanje</button>`);
});

// ---------------------------------------------------------------------------
// Kraj
// ---------------------------------------------------------------------------
function renderEnd() {
  const g = room.game;
  const mv = myVariant();
  if (!mv) return;
  const endKey = `${g.no}`;
  if (rendered.endKey === endKey) return;
  rendered.endKey = endKey;
  closeModal();
  const { V } = mv;
  const culprit = V.culprit;
  const accused = g.accused && g.accused !== 'niko' ? g.accused : null;
  const caught = accused === culprit;
  const culpritIsPlayer = PLAYERS.includes(culprit);

  let headline; let iWin;
  if (culpritIsPlayer) {
    if (caught) { headline = `Nevini pobeđuju! ${nameOf(culprit)} je uhvaćen.`; iWin = me !== culprit; }
    else { headline = `${nameOf(culprit)} se izvukao! Krivac pobeđuje.`; iWin = me === culprit; }
  } else if (caught) { headline = `Svi pobeđujete! ${nameOf(culprit)} je uhvaćen.`; iWin = true; }
  else { headline = `${nameOf(culprit)} se izvukao. Svi ste izgubili.`; iWin = false; }

  const verdict = accused
    ? `Većina je optužila: <b>${esc(nameOf(accused))}</b>`
    : 'Ni posle ponovnog glasanja nije bilo većine.';

  const voteTable = ['r1', 'r2'].filter((r) => g.votes?.[r]).map((r) => `
    <div class="vote-round"><div class="muted small">${r === 'r1' ? 'Glasanje' : 'Ponovno glasanje'}</div>
    ${PLAYERS.map((p) => `<div class="vote-row"><span>${CHARACTERS[p].emoji} ${esc(nameOf(p))}</span><span class="arrow">→</span><b>${esc(nameOf(g.votes[r][p]))}</b></div>`).join('')}</div>`).join('');

  const confession = V.culpritScreen
    ? `<section class="paper ev"><div class="stamp red">PRIZNANJE</div><h3 class="ev-title">Šta je ${esc(nameOf(culprit))} uradio</h3><div class="typewriter">${V.culpritScreen.what.map((w) => `<p>${esc(w)}</p>`).join('')}</div></section>`
    : '';

  $('#end-body').innerHTML = `
    <div class="end-hero ${iWin ? 'win' : 'lose'}">
      <div class="end-badge">${iWin ? '🏆' : '💀'}</div>
      <div class="end-you">${iWin ? 'POBEDIO SI' : 'IZGUBIO SI'}</div>
      <div class="end-headline">${esc(headline)}</div>
    </div>
    <div class="reveal">
      <div class="muted small">Pravi krivac</div>
      <div class="reveal-name">${CHARACTERS[culprit].emoji} ${esc(nameOf(culprit))}</div>
      <div class="muted small">${verdict}</div>
    </div>
    <section class="votes">${voteTable}</section>
    <section class="paper ev solution">
      <div class="stamp">REŠENJE</div>
      <h3 class="ev-title">Kako se dolazi do krivca</h3>
      <div class="typewriter">${V.solution.map((s) => `<p>${esc(s)}</p>`).join('')}</div>
    </section>
    ${confession}
    <button class="btn btn-primary btn-xl" id="btn-new">Nova partija</button>
    <button class="btn btn-ghost" id="btn-end-leave">Izađi iz sobe</button>`;

  $('#btn-new').addEventListener('click', () => {
    if (!PLAYERS.every((k) => room.players?.[k])) { toast('Za novu partiju trebaju sva trojica u sobi.'); return; }
    runTransaction(ref(db, `rooms/${roomCode}/game`), (cur) => {
      if (!cur) return cur;
      if (cur.phase !== 'end') return;
      const prev = decV(cur.v);
      return newGame((cur.no || 0) + 1, prev);
    }).catch((e) => console.error(e));
  });
  $('#btn-end-leave').addEventListener('click', () => $('#btn-leave').click());
}

if (EMU) window.__dbg = () => ({ room, me, rendered, currentScreen });

boot();
