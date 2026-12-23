// Pure spellogica (geen DOM), zodat het in de browser én in Node-tests draait.

/** Splitst een woord in vakjes: één letter per vakje ("ij" is gewoon i + j). */
export function tiles(word) {
  return [...word.toLowerCase()];
}

/**
 * Beoordeelt een gok. Geeft per vakje 'correct' (groen), 'present' (gele cirkel)
 * of 'absent'. Een letter wordt nooit vaker gemarkeerd dan hij in het woord voorkomt.
 */
export function score(guess, answer) {
  const g = tiles(guess), a = tiles(answer);
  const res = g.map(() => 'absent');
  const left = {};
  g.forEach((t, i) => {
    if (t === a[i]) res[i] = 'correct';
    else left[a[i]] = (left[a[i]] ?? 0) + 1;
  });
  g.forEach((t, i) => {
    if (res[i] !== 'correct' && left[t] > 0) { res[i] = 'present'; left[t]--; }
  });
  return res;
}

const RANK = { absent: 1, present: 2, correct: 3 };
/** Werkt de toetsenbordstatus bij: een toets kan alleen "beter" worden (fout < geel < groen). */
export function mergeKeys(keys, guess, result) {
  const out = { ...keys };
  tiles(guess).forEach((t, i) => {
    if ((RANK[result[i]] ?? 0) > (RANK[out[t]] ?? 0)) out[t] = result[i];
  });
  return out;
}

/** Vakjes waarvan de juiste letter al bekend is (eerste letter + alle groene), voor voorinvullen. */
export function known(answer, rows, revealed = []) {
  const a = tiles(answer);
  return a.map((t, i) =>
    i === 0 || revealed.includes(i) || rows.some((r) => r.result[i] === 'correct') ? t : null);
}

/** Dagnummer sinds 1 jan 2026 in lokale tijd. */
export function dayNumber(date = new Date()) {
  const start = new Date(2026, 0, 1);
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((d - start) / 86400000);
}

/** Woord van de dag: vaste stap door de lijst, zodat woorden pas na de hele lijst terugkomen. */
export function dailyAnswer(answers, day) {
  const n = answers.length;
  let step = 7919; // priem; bij een lijstlengte die hier deelbaar door is, schuif door
  while (gcd(step, n) !== 1) step++;
  return answers[(((day * step) % n) + n) % n];
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

/** Dagreeks: dagen op rij met minstens één geraden dagwoord (meer lengtes op één dag tellen als één). */
export function addDailyWin({ streak, best, last }, day) {
  if (day <= last) return { streak, best, last };
  const next = day === last + 1 ? streak + 1 : 1;
  return { streak: next, best: Math.max(best, next), last: day };
}
/** De reeks loopt nog zolang gisteren of vandaag is geraden. */
export const currentStreak = ({ streak, last }, today) => (last >= today - 1 ? streak : 0);

/** Deelbaar resultaat zonder het woord te verklappen. */
export function shareText({ day, length, rows, won, maxTries }) {
  const icon = { correct: '🟩', present: '🟡', absent: '⬛' };
  const grid = rows.map((r) => r.result.map((s) => icon[s]).join('')).join('\n');
  return `Woordspel NL #${day} (${length} letters) ${won ? rows.length : 'X'}/${maxTries}\n${grid}`;
}
