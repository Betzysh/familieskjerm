const test = require('node:test');
const assert = require('node:assert');
const E = require('../docs/events.js');

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const cfg = {
  bursdager: [{ navn: 'Ola', dato: '2016-03-14' }, { navn: 'Kari', dato: '20.12' }, { navn: 'Skudd', dato: '2020-02-29' }],
  ferier: [{ navn: 'Vinterferie', fra: '2027-02-22', til: '2027-02-26' }, { navn: 'Gammel', fra: '2026-10-01', til: '2026-10-05' }],
};

test('datoformater', () => {
  assert.deepStrictEqual(E.parseDate('2016-03-14'), { y: 2016, m: 3, d: 14 });
  assert.deepStrictEqual(E.parseDate('14.03.2016'), { y: 2016, m: 3, d: 14 });
  assert.deepStrictEqual(E.parseDate('03-14'), { y: null, m: 3, d: 14 });
  assert.deepStrictEqual(E.parseDate('14.3'), { y: null, m: 3, d: 14 });
  assert.strictEqual(E.parseDate('31.02.2027'), null);
  assert.strictEqual(E.parseDate('i morgen'), null);
});

test('de tre neste fra 15. desember 2026', () => {
  const up = E.upcoming(new Date(2026, 11, 15, 13), cfg);
  assert.deepStrictEqual(up.map((e) => [e.title, ymd(e.date), e.days]), [
    ['Kari har bursdag', '2026-12-20', 5],
    ['Julaften', '2026-12-24', 9],
    ['Vinterferie', '2027-02-22', 69],
  ]);
  assert.strictEqual(E.countdownText(up[0]), 'om 5 dager');
});

test('I DAG, i morgen, alder og avsluttet ferie', () => {
  const up = E.upcoming(new Date(2027, 2, 14, 8), cfg);
  assert.strictEqual(up[0].title, 'Ola blir 11 år');
  assert.strictEqual(up[0].today, true);
  assert.strictEqual(E.countdownText(up[0]), 'I DAG!');
  assert.strictEqual(up[0].celebrateText, 'Gratulerer med dagen, Ola!');
  const eve = E.upcoming(new Date(2026, 11, 23), cfg)[0];
  assert.strictEqual(E.countdownText(eve), 'I morgen');
  const jul = E.upcoming(new Date(2026, 11, 24, 23, 59), cfg)[0];
  assert.ok(jul.today && jul.title === 'Julaften');
  const titles = E.upcoming(new Date(2026, 9, 3), cfg, 10).map((e) => e.title);
  assert.ok(titles.includes('Gammel'), 'pågående ferie er med');
  assert.ok(!E.upcoming(new Date(2026, 9, 6), cfg, 10).some((e) => e.title === 'Gammel'), 'ferdig ferie er borte');
});

test('ferie som pågår og 29. februar', () => {
  const mid = E.upcoming(new Date(2027, 1, 24), cfg)[0];
  assert.strictEqual(mid.title, 'Vinterferie');
  assert.strictEqual(mid.ongoing, true);
  assert.strictEqual(mid.today, false);
  assert.strictEqual(E.countdownText(mid), 'Nå!');
  const first = E.upcoming(new Date(2027, 1, 22), cfg)[0];
  assert.ok(first.today && first.celebrateText === 'God vinterferie!');
  const skudd = E.upcoming(new Date(2027, 1, 1), cfg, 10).find((e) => e.name === 'Skudd');
  assert.strictEqual(ymd(skudd.date), '2027-02-28');
});

test('ugyldige oppføringer gir feilmelding, ikke krasj', () => {
  const r = E.readConfig({ bursdager: [{ navn: 'X' }], ferier: [{ navn: 'Y', fra: '05.07' }] });
  assert.strictEqual(r.items.length, 0);
  assert.strictEqual(r.errors.length, 2);
  assert.strictEqual(E.upcoming(new Date(2026, 11, 15), null).length, 2);
});
