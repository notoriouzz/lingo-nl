import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tiles, score, mergeKeys, known, dailyAnswer, dayNumber, shareText } from '../js/logic.js';

const S = (g, a) => score(g, a).map((s) => ({ correct: 'R', present: 'Y', absent: '.' })[s]).join('');

test('ij telt als één letter', () => {
  assert.deepEqual(tiles('fijne'), ['f', 'ij', 'n', 'e']);
  assert.deepEqual(tiles('IJzer'), ['ij', 'z', 'e', 'r']);
  assert.equal(tiles('bijten').length, 5);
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

test('ij wordt als geheel vergeleken', () => {
  assert.equal(S('fijn', 'fijn'), 'RRR');
  // losse j en i matchen geen ij
  assert.equal(S('fji', 'fijn'), 'R..');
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
  assert.match(t, /🟥🟥🟥🟥⬛/);
});
