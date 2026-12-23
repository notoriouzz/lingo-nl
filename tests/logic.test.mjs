import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tiles, score, mergeKeys, known, dailyAnswer, dayNumber, shareText, addDailyWin, currentStreak } from '../js/logic.js';

const S = (g, a) => score(g, a).map((s) => ({ correct: 'R', present: 'Y', absent: '.' })[s]).join('');

test('ij is gewoon twee letters', () => {
  assert.deepEqual(tiles('fijne'), ['f', 'i', 'j', 'n', 'e']);
  assert.equal(tiles('IJzer').length, 5);
});

test('alles goed / alles fout', () => {
  assert.equal(S('paard', 'paard'), 'RRRRR');
  assert.equal(S('xxxxx', 'paard'), '.....');
});

test('verkeerde plek wordt geel', () => {
  assert.equal(S('draap', 'paard'), 'YYRYY');
});

test('dubbele letter in gok, één keer in woord: maar één markering', () => {
  // woord heeft één e; gok heeft er twee, geen op de goede plek
  assert.equal(S('eexxx', 'appel'), 'Y....');
});

test('rood gaat voor geel bij dubbele letters', () => {
  // "appel" heeft één e op plek 4; de e op plek 4 is rood, de vroege e niet geel
  assert.equal(S('exxex', 'appel'), '...R.');
});

test('twee keer in woord, twee keer in gok', () => {
  assert.equal(S('ppxxx', 'appel'), 'YR...');
  assert.equal(S('pppxx', 'appel'), '.RR..');
});

test('drie in gok, twee in woord: hoogstens twee gemarkeerd', () => {
  const r = score('ooxoo', 'boord');
  assert.ok(r.filter((s) => s !== 'absent').length <= 2);
  assert.deepEqual(r, ['present', 'correct', 'absent', 'absent', 'absent']);
});

test('i en j worden los beoordeeld', () => {
  assert.equal(S('fjine', 'fijne'), 'RYYRR');
});

test('toetsen worden alleen beter', () => {
  let k = mergeKeys({}, 'appel', score('appel', 'plaat'));
  assert.equal(k.e, 'absent');
  k = mergeKeys(k, 'plaat', score('plaat', 'plaat'));
  assert.equal(k.p, 'correct');
  k = mergeKeys(k, 'xpxxx', ['absent', 'absent', 'absent', 'absent', 'absent']);
  assert.equal(k.p, 'correct');
});

test('bekende letters voor voorinvullen', () => {
  const rows = [{ result: score('pront', 'print') }];
  assert.deepEqual(known('print', rows), ['p', 'r', null, 'n', 't']);
  assert.deepEqual(known('print', [], [2]), ['p', null, 'i', null, null]);
});

test('woord van de dag is stabiel en herhaalt niet binnen de lijst', () => {
  const list = ['aaaaa', 'bbbbb', 'ccccc', 'ddddd', 'eeeee', 'fffff', 'ggggg'];
  const seen = new Set(Array.from({ length: list.length }, (_, d) => dailyAnswer(list, d)));
  assert.equal(seen.size, list.length);
  assert.equal(dailyAnswer(list, 5), dailyAnswer(list, 5));
  assert.equal(dayNumber(new Date(2026, 0, 1, 23, 59)), 0);
  assert.equal(dayNumber(new Date(2026, 0, 2, 0, 1)), 1);
});

test('deeltekst verklapt het woord niet', () => {
  const rows = [{ result: score('paars', 'paard') }, { result: score('paard', 'paard') }];
  const t = shareText({ day: 3, length: 5, rows, won: true, maxTries: 5 });
  assert.ok(!t.includes('paard'));
  assert.match(t, /2\/5/);
  assert.match(t, /🟩🟩🟩🟩⬛/);
});

test('dagreeks: telt per dag, breekt na een gemiste dag', () => {
  let s = addDailyWin({ streak: 0, best: 0, last: -9 }, 10);
  s = addDailyWin(s, 10); // tweede woordlengte op dezelfde dag
  assert.equal(s.streak, 1);
  s = addDailyWin(s, 11);
  assert.deepEqual(s, { streak: 2, best: 2, last: 11 });
  assert.equal(currentStreak(s, 12), 2); // vandaag nog niet gespeeld
  assert.equal(currentStreak(s, 13), 0);
  assert.deepEqual(addDailyWin(s, 14), { streak: 1, best: 2, last: 14 });
});

test('woordenlijsten: elke oplossing heeft de juiste lengte, is geldig en uniek', () => {
  for (const n of [5, 6, 7]) {
    const { answers, valid } = JSON.parse(readFileSync(new URL(`../words/${n}.json`, import.meta.url)));
    const set = new Set(valid);
    assert.ok(answers.length > 1000);
    assert.equal(new Set(answers).size, answers.length);
    assert.ok(answers.every((w) => w.length === n && set.has(w)));
  }
});
