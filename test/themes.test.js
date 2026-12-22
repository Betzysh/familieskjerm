const test = require('node:test');
const assert = require('node:assert');
const T = require('../docs/themes.js');

const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

test('påskedag beregnes riktig', () => {
  const known = { 2008: '2008-03-23', 2019: '2019-04-21', 2024: '2024-03-31', 2025: '2025-04-20',
    2026: '2026-04-05', 2027: '2027-03-28', 2028: '2028-04-16', 2038: '2038-04-25' };
  for (const [y, exp] of Object.entries(known)) assert.strictEqual(ymd(T.easterSunday(+y)), exp);
});

test('tema etter dato', () => {
  const cases = [
    ['2026-12-01', 'jul'], ['2026-12-15', 'jul'], ['2027-01-06', 'jul'], ['2027-01-07', 'vinter'],
    ['2027-02-28', 'vinter'], ['2027-03-01', 'var'], ['2027-03-20', 'var'], ['2027-03-21', 'paske'],
    ['2027-03-29', 'paske'], ['2027-03-30', 'var'], ['2027-05-16', 'var'], ['2027-05-17', 'mai17'],
    ['2027-05-18', 'var'], ['2027-06-01', 'sommer'], ['2027-08-31', 'sommer'], ['2027-09-01', 'host'],
    ['2027-11-30', 'host'], ['2026-03-29', 'paske'], ['2026-04-06', 'paske'], ['2026-04-07', 'var'],
  ];
  for (const [s, exp] of cases) {
    const [y, m, d] = s.split('-').map(Number);
    assert.strictEqual(T.themeFor(new Date(y, m - 1, d, 12)), exp, s);
  }
});

test('norsk dato, uke og tekster', () => {
  const d = new Date(2026, 11, 15, 7, 5);
  assert.strictEqual(T.formatDateLong(d), 'Tirsdag 15. desember 2026');
  assert.strictEqual(T.formatTime(d), '07:05');
  assert.strictEqual(T.isoWeek(d), 51);
  assert.strictEqual(T.isoWeek(new Date(2027, 0, 1)), 53);
  assert.strictEqual(T.greeting(d), 'God morgen');
  assert.strictEqual(T.message(d, 'jul'), 'Snart jul!');
  assert.strictEqual(T.message(new Date(2026, 11, 23), 'jul'), 'Lille julaften');
  assert.strictEqual(T.message(new Date(2026, 11, 24), 'jul'), 'God jul!');
});

test('kveldsmodus følger grensene 18:00 og 06:30', () => {
  const cfg = { fra: '18:00', til: '06:30' };
  assert.strictEqual(T.isNightTime(new Date(2026, 11, 17, 17, 59), cfg), false);
  assert.strictEqual(T.isNightTime(new Date(2026, 11, 17, 18, 0), cfg), true);
  assert.strictEqual(T.isNightTime(new Date(2026, 11, 18, 6, 29), cfg), true);
  assert.strictEqual(T.isNightTime(new Date(2026, 11, 18, 6, 30), cfg), false);
});

test('videomotiv kan begrenses til deler av en sesong', () => {
  assert.strictEqual(T.isMotifDateActive(new Date(2026, 10, 30, 23, 59), '12-01', '12-26'), false);
  assert.strictEqual(T.isMotifDateActive(new Date(2026, 11, 1, 0, 0), '12-01', '12-26'), true);
  assert.strictEqual(T.isMotifDateActive(new Date(2026, 11, 24, 12), '12-01', '12-26'), true);
  assert.strictEqual(T.isMotifDateActive(new Date(2026, 11, 26, 23, 59), '12-01', '12-26'), true);
  assert.strictEqual(T.isMotifDateActive(new Date(2026, 11, 27, 0, 0), '12-01', '12-26'), false);
  assert.strictEqual(T.isMotifDateActive(new Date(2027, 0, 2, 12), '12-01', '12-26'), false);
  assert.strictEqual(T.isMotifDateActive(new Date(2027, 11, 26, 23, 59), '12-01', '12-26'), true);
});

test('vintervideo gjelder over nyttår og inkluderer skuddagen', () => {
  assert.strictEqual(T.isMotifDateActive(new Date(2026, 10, 30, 23, 59), '12-01', '02-28'), false);
  assert.strictEqual(T.isMotifDateActive(new Date(2026, 11, 1, 0, 0), '12-01', '02-28'), true);
  assert.strictEqual(T.isMotifDateActive(new Date(2027, 1, 28, 23, 59), '12-01', '02-28'), true);
  assert.strictEqual(T.isMotifDateActive(new Date(2027, 2, 1, 0, 0), '12-01', '02-28'), false);
  assert.strictEqual(T.isMotifDateActive(new Date(2028, 1, 29, 23, 59), '12-01', '02-28'), true);
  assert.strictEqual(T.isMotifDateActive(new Date(2028, 2, 1, 0, 0), '12-01', '02-28'), false);
});
