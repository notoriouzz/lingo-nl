// ?v=<commit> uit index.html (ingevuld bij deploy) doorgeven, zodat een update nooit uit de browsercache komt.
const V = new URL(import.meta.url).search;
const { tiles, score, mergeKeys, known, dayNumber, dailyAnswer, shareText } = await import(`./logic.js${V}`);
const { unlock, setVolume, setEnabled, sfx } = await import(`./audio.js${V}`);

const TRIES = 5, POINTS = 25, HINT_COST = 5;
const $ = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const darkMq = matchMedia('(prefers-color-scheme: dark)');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LABEL = { correct: 'goed', present: 'verkeerde plek', absent: 'niet in woord' };
const CLASS = { correct: 'hit', present: 'near', absent: 'miss' };

const store = {
  get(k, d) { try { const v = localStorage.getItem('lingo.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('lingo.' + k, JSON.stringify(v)); } catch { /* privémodus of vol: niet opslaan */ } },
};

const settings = {
  mode: store.get('mode', 'free'), len: store.get('len', 5), theme: store.get('theme', 'system'),
  sound: store.get('sound', true), volume: store.get('volume', 0.6),
  level: store.get('level', 0), freeHints: store.get('freeHints', false),
};
const stats = store.get('stats', { played: 0, won: 0, streak: 0, bestStreak: 0, bestScore: 0 });
let sessionScore = 0;
let lists = {}, game, busy = false, lastAnswer;

const up = (t) => t.toUpperCase();

async function loadList(n) {
  if (!lists[n]) {
    const r = await fetch(`words/${n}.json${V}`);
    if (!r.ok) throw new Error('Woordenlijst laden mislukt');
    const d = await r.json();
    lists[n] = { answers: d.answers, valid: new Set(d.valid) };
  }
  return lists[n];
}

async function newGame() {
  busy = true;
  const n = settings.len, list = await loadList(n);
  let answer, day = null, saved = null;
  if (settings.mode === 'daily') {
    day = dayNumber();
    answer = dailyAnswer(list.answers, day);
    saved = store.get(`daily.${n}.${day}`, null);
  } else {
    // answers staat op volgorde van gangbaar naar zeldzaam: niveau 0/1/2 = eerste/middelste/laatste derde
    const third = Math.ceil(list.answers.length / 3);
    const pool = list.answers.slice(settings.level * third, (settings.level + 1) * third);
    do answer = pool[Math.floor(Math.random() * pool.length)];
    while (answer === lastAnswer && pool.length > 1);
    lastAnswer = answer;
  }
  game = { answer, n, day, rows: saved?.rows ?? [], revealed: [], over: saved?.over ?? false, won: saved?.won ?? false };
  resetInput();
  $('board').style.setProperty('--n', n);
  $('after').hidden = true;
  busy = false;
  render();
  if (game.over) {
    toast(game.won ? 'Je hebt het woord van vandaag al geraden!' : `Het woord van vandaag was ${up(answer)}.`, 3000);
    showAfter();
  }
}

/** Lege invoerrij; de gegeven eerste letter staat er alleen als vage hulp, typen begint in vakje 0. */
function resetInput() {
  game.input = Array(game.n).fill(null);
  game.cursor = 0;
}

/* ---------- tekenen ---------- */
function tileEl(letter, cls = '', label = '') {
  const d = document.createElement('div');
  d.className = `tile ${cls}`;
  d.setAttribute('role', 'gridcell');
  if (letter) {
    const s = document.createElement('span');
    s.textContent = up(letter);
    d.append(s);
  }
  d.setAttribute('aria-label', letter ? `${up(letter)}${label ? ', ' + label : ''}` : 'leeg');
  return d;
}

function render(skipRow = -1) {
  const { n, rows, input, over, cursor } = game;
  const hints = known(game.answer, rows, game.revealed);
  const board = $('board');
  board.replaceChildren();
  for (let r = 0; r < TRIES; r++) {
    const row = document.createElement('div');
    row.className = r === rows.length && !over ? 'row current' : 'row';
    row.setAttribute('role', 'row');
    for (let i = 0; i < n; i++) {
      if (r < rows.length) {
        const t = tiles(rows[r].guess)[i], s = rows[r].result[i];
        row.append(tileEl(t, r === skipRow ? '' : CLASS[s], r === skipRow ? '' : LABEL[s]));
      } else if (r === rows.length && !over) {
        const act = i === cursor ? ' active' : '';
        const el = input[i] ? tileEl(input[i], act) : hints[i] ? tileEl(hints[i], 'hint' + act, 'hint') : tileEl('', 'empty' + act);
        el.dataset.i = i;
        if (act) el.setAttribute('aria-current', 'true');
        row.append(el);
      } else row.append(tileEl(''));
    }
    board.append(row);
  }
  renderKeys();
  $('modeLabel').textContent = settings.mode === 'daily' ? `Dag #${game.day}` : 'Vrij spel';
  $('streak').textContent = stats.streak;
  $('score').textContent = sessionScore;
  $('hintBtn').disabled = settings.mode === 'daily' || over;
  $('hintBtn').setAttribute('aria-label', settings.freeHints ? 'Hint: onthul een letter (gratis)' : `Hint: onthul een letter (kost ${HINT_COST} punten)`);
}

const KB = ['qwertyuiop', 'asdfghjkl', [...'zxcvbnm', 'back']];
function buildKeyboard() {
  const kb = $('keyboard');
  KB.forEach((row) => {
    const r = document.createElement('div');
    r.className = 'krow';
    [...row].forEach((k) => {
      const b = document.createElement('button');
      b.className = 'key' + (k.length > 1 ? ' wide' : '');
      b.dataset.k = k;
      b.type = 'button';
      if (k === 'back') { b.innerHTML = '<svg><use href="#i-back"/></svg>'; b.setAttribute('aria-label', 'Wissen'); }
      else b.textContent = up(k);
      r.append(b);
    });
    kb.append(r);
  });
  const enter = document.createElement('button');
  enter.className = 'enter'; enter.type = 'button'; enter.dataset.k = 'enter'; enter.textContent = 'ENTER';
  kb.append(enter);
  // Geen focus op klik, anders herhaalt een fysieke Enter de laatst aangeklikte toets.
  kb.addEventListener('mousedown', (e) => e.preventDefault());
  kb.addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]');
    if (b) press(b.dataset.k);
  });
}

function renderKeys() {
  let keys = {};
  game.rows.forEach((r) => { keys = mergeKeys(keys, r.guess, r.result); });
  document.querySelectorAll('.key[data-k]').forEach((b) => {
    const k = b.dataset.k;
    if (k === 'back') return;
    b.classList.remove('hit', 'near', 'miss');
    if (keys[k]) b.classList.add(CLASS[keys[k]]);
    b.setAttribute('aria-label', up(k) + (keys[k] ? `, ${LABEL[keys[k]]}` : ''));
  });
}

let toastTimer;
function toast(msg, ms = 1800) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

function shakeRow() {
  const row = $('board').children[game.rows.length];
  if (!row) return;
  row.classList.remove('shake'); void row.offsetWidth; row.classList.add('shake');
}

/* ---------- invoer ---------- */
function press(k) {
  unlock();
  if (busy) return;
  if (game.over) { if (k === 'enter' && settings.mode === 'free') newGame(); return; }
  const { input, n } = game;
  if (k === 'enter') return submit();
  if (k === 'back') {
    // wis het gemarkeerde vakje; is dat leeg, ga eerst één terug
    if (game.cursor >= n || !input[game.cursor]) game.cursor = Math.max(0, Math.min(game.cursor, n) - 1);
    input[game.cursor] = null;
    sfx.back(); render();
    return;
  }
  if (game.cursor >= n) return;
  input[game.cursor] = k; // de letter komt in het gemarkeerde vakje
  const next = input.findIndex((t, i) => i > game.cursor && !t);
  game.cursor = next === -1 ? n : next;
  sfx.key();
  render();
}

function selectTile(e) {
  const t = e.target.closest('.row.current .tile');
  if (!t || busy || game.over) return;
  unlock();
  game.cursor = Number(t.dataset.i);
  render();
}

async function submit() {
  const { n, answer, input } = game;
  if (input.some((t) => !t)) { shakeRow(); sfx.back(); toast('Te weinig letters'); return; }
  const word = input.join('');
  if (!lists[n].valid.has(word)) {
    // geen beurt kwijt: rij trilt en begint opnieuw
    resetInput();
    render();
    shakeRow();
    sfx.invalid();
    $('sr').textContent = `${up(word)} is geen geldig woord. Probeer opnieuw.`;
    return;
  }
  busy = true;
  const row = game.rows.length;
  const result = score(word, answer);
  game.rows.push({ guess: word, result });
  resetInput();
  await reveal(row);
  $('sr').textContent = tiles(word).map((t, i) => `${up(t)} ${LABEL[result[i]]}`).join(', ');
  const last = game.rows[game.rows.length - 1];
  if (last.result.every((s) => s === 'correct')) finish(true);
  else if (game.rows.length >= TRIES) finish(false);
  else saveDaily();
  busy = false;
  render();
  if (game.won) $('board').children[row].classList.add('win');
}

async function reveal(row) {
  render(row);
  const cells = [...$('board').children[row].children];
  const { result } = game.rows[row];
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    if (!reduced.matches) { c.classList.add('flip'); await sleep(140); }
    c.classList.add(CLASS[result[i]]);
    c.setAttribute('aria-label', `${c.textContent}, ${LABEL[result[i]]}`);
    ({ correct: sfx.hit, present: sfx.near, absent: sfx.miss })[result[i]]();
    await sleep(reduced.matches ? 90 : 160);
  }
}

function finish(won) {
  game.over = true; game.won = won;
  if (settings.mode === 'free') {
    stats.played++;
    if (won) {
      const pts = POINTS;
      sessionScore += pts;
      stats.won++; stats.streak++;
      stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
      stats.bestScore = Math.max(stats.bestScore, sessionScore);
      toast(`Goed zo! +${pts} punten`, 2500);
    } else {
      stats.streak = 0;
      toast(`Helaas! Het woord was ${up(game.answer)}`, 4000);
    }
    store.set('stats', stats);
  } else {
    toast(won ? 'Woord van de dag geraden!' : `Helaas! Het woord was ${up(game.answer)}`, 4000);
  }
  if (won) { sfx.win(); confetti(); } else sfx.lose();
  $('sr').textContent = won ? 'Geraden!' : `Niet geraden. Het woord was ${up(game.answer)}.`;
  saveDaily();
  showAfter();
}

function saveDaily() {
  if (settings.mode === 'daily') store.set(`daily.${game.n}.${game.day}`, { rows: game.rows, over: game.over, won: game.won });
}

function showAfter() {
  $('after').hidden = false;
  const daily = settings.mode === 'daily';
  $('nextBtn').textContent = daily ? 'Speel vrij spel' : 'Volgend woord';
  $('shareBtn').hidden = !daily;
  (daily ? $('shareBtn') : $('nextBtn')).focus({ preventScroll: true });
}

function hint() {
  unlock();
  if (busy || game.over || settings.mode === 'daily') return;
  const k = known(game.answer, game.rows, game.revealed);
  const open = k.map((t, i) => (t ? -1 : i)).filter((i) => i >= 0);
  if (!open.length) { toast('Alle letters zijn al bekend'); return; }
  const cost = settings.freeHints ? 0 : HINT_COST;
  if (sessionScore < cost) { sfx.back(); toast(`Niet genoeg punten voor een hint (${cost} nodig)`, 2200); return; }
  const pos = open[Math.floor(Math.random() * open.length)];
  game.revealed.push(pos);
  sessionScore -= cost;
  sfx.hint();
  toast(`Hint: ${up(tiles(game.answer)[pos])} op plek ${pos + 1}${cost ? ` (−${cost} punten)` : ''}`, 2500);
  render();
}

function confetti() {
  if (reduced.matches) return;
  const box = $('confetti'), colors = ['#c62828', '#f2b705', '#c98a4b', '#8f5225', '#fff6e8'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = colors[i % colors.length];
    p.style.borderRadius = i % 3 ? '2px' : '50%';
    p.style.setProperty('--dx', (Math.random() * 200 - 100) + 'px');
    p.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg');
    p.style.animationDuration = 1.6 + Math.random() * 1.6 + 's';
    p.style.animationDelay = Math.random() * 0.3 + 's';
    box.append(p);
  }
  setTimeout(() => box.replaceChildren(), 3800);
}

async function share() {
  const text = shareText({ day: game.day, length: game.n, rows: game.rows, won: game.won, maxTries: TRIES }) + '\n' + location.href.split('#')[0];
  try {
    if (navigator.share) await navigator.share({ text });
    else { await navigator.clipboard.writeText(text); toast('Resultaat gekopieerd!'); }
  } catch { /* delen geannuleerd */ }
}

/* ---------- menu & instellingen ---------- */
function applyTheme() {
  const dark = settings.theme === 'dark' || (settings.theme === 'system' && darkMq.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#1a110a' : '#f4e4c8';
}

function renderStats() {
  const rows = [['Gespeeld', stats.played], ['Gewonnen', stats.played ? `${Math.round((stats.won / stats.played) * 100)}%` : '–'],
    ['Huidige reeks', stats.streak], ['Langste reeks', stats.bestStreak], ['Score deze sessie', sessionScore], ['Beste score', stats.bestScore]];
  $('stats').replaceChildren(...rows.flatMap(([k, v]) => {
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = k; dd.textContent = v;
    return [dt, dd];
  }));
}

function setupMenu() {
  const form = $('menu').querySelector('form');
  $('menuBtn').addEventListener('click', () => {
    unlock();
    form.mode.value = settings.mode;
    form.len.value = String(settings.len);
    form.theme.value = settings.theme;
    $('soundOn').checked = settings.sound;
    form.level.value = String(settings.level);
    $('freeHints').checked = settings.freeHints;
    $('volume').value = settings.volume;
    renderStats();
    $('menu').showModal();
  });
  form.addEventListener('change', (e) => {
    const { name, id } = e.target;
    if (name === 'mode' || name === 'len' || name === 'level') {
      settings.mode = form.mode.value;
      settings.len = Number(form.len.value);
      settings.level = Number(form.level.value);
      store.set('mode', settings.mode); store.set('len', settings.len); store.set('level', settings.level);
      newGame();
    } else if (id === 'freeHints') {
      settings.freeHints = e.target.checked; store.set('freeHints', settings.freeHints); render();
    } else if (name === 'theme') {
      settings.theme = form.theme.value; store.set('theme', settings.theme); applyTheme();
    } else if (id === 'soundOn') {
      settings.sound = e.target.checked; store.set('sound', settings.sound); setEnabled(settings.sound);
    }
  });
  $('volume').addEventListener('input', (e) => {
    settings.volume = Number(e.target.value); store.set('volume', settings.volume); setVolume(settings.volume);
  });
  $('volume').addEventListener('change', () => { unlock(); sfx.hit(); });
}

/* ---------- start ---------- */
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || $('menu').open) return;
  if (e.target.closest?.('button') && (e.key === 'Enter' || e.key === ' ')) return; // laat knoppen zelf reageren
  const k = e.key.toLowerCase();
  if (k === 'enter') press('enter');
  else if (k === 'backspace') press('back');
  else if (/^[a-z]$/.test(k)) press(k);
  else return;
  e.preventDefault();
  const b = document.querySelector(`.key[data-k="${k === 'backspace' ? 'back' : k}"]`);
  if (b) { b.classList.add('pressed'); setTimeout(() => b.classList.remove('pressed'), 100); }
});
$('hintBtn').addEventListener('click', hint);
$('board').addEventListener('click', selectTile);
$('nextBtn').addEventListener('click', () => {
  unlock();
  if (settings.mode === 'daily') { settings.mode = 'free'; store.set('mode', 'free'); }
  newGame();
});
$('shareBtn').addEventListener('click', share);
darkMq.addEventListener('change', applyTheme);

applyTheme();
setVolume(settings.volume);
setEnabled(settings.sound);
buildKeyboard();
setupMenu();
newGame().catch(() => toast('Kon de woordenlijst niet laden. Herlaad de pagina.', 8000));
