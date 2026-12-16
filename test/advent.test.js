const test = require('node:test');
const assert = require('node:assert');
const { createAdvent, KEY } = require('../docs/advent');

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
}
function setup(luker = { 1: { type: 'vits', tekst: 'Hei', svar: 'Hå' }, 3: { type: 'animasjon', animasjon: 'nisse', tekst: 'Se!' } }) {
  const storage = fakeStorage();
  const kilde = { luker, feil: null };
  return { storage, kilde, adv: createAdvent({ storage, getLuker: () => kilde }) };
}

test('bare luker til og med dagens dato kan åpnes', () => {
  const { adv } = setup();
  assert.strictEqual(adv.open('2026-12-02', 3).ok, false);
  assert.strictEqual(adv.open('2026-12-02', 3).kode, 403);
  assert.strictEqual(adv.open('2026-11-30', 1).ok, false);
  assert.strictEqual(adv.open('2026-12-02', 25).kode, 400);
  const r = adv.open('2026-12-02', 1);
  assert.ok(r.ok && r.ny);
  assert.deepStrictEqual(r.innhold, { type: 'vits', tekst: 'Hei', svar: 'Hå', animasjon: undefined });
  assert.strictEqual(adv.open('2026-12-02', 1).ny, false);
});

test('åpnede luker lagres per år i localStorage og overlever omlasting', () => {
  const { storage, kilde, adv } = setup();
  adv.open('2026-12-05', 3); adv.open('2026-12-05', 1);
  assert.deepStrictEqual(JSON.parse(storage.getItem(KEY)), { 2026: [1, 3] });
  const again = createAdvent({ storage, getLuker: () => kilde });
  const s = again.status('2026-12-05');
  assert.deepStrictEqual(s.apnet, [1, 3]);
  assert.strictEqual(s.maks, 5);
  assert.strictEqual(s.innhold[3].animasjon, 'nisse');
  assert.deepStrictEqual(again.status('2027-12-01').apnet, [], 'nytt år starter tomt');
  assert.strictEqual(again.status('2026-12-28').maks, 24);
  assert.strictEqual(again.status('2027-01-02').aktiv, false);
});

test('manglende innhold, feil i luker.json og ødelagt/sperret lagring', () => {
  const { storage, kilde, adv } = setup();
  assert.strictEqual(adv.open('2026-12-10', 7).innhold.type, 'tom');
  kilde.feil = 'luker.json er ikke gyldig JSON';
  assert.match(adv.status('2026-12-10').feil, /luker\.json/);
  storage.setItem(KEY, '{ ødelagt');
  assert.deepStrictEqual(createAdvent({ storage, getLuker: () => kilde }).status('2026-12-10').apnet, [], 'ødelagt lagring gir tom kalender');
  const sperret = createAdvent({ storage: { getItem() { throw new Error('nei'); }, setItem() { throw new Error('nei'); } }, getLuker: () => kilde });
  assert.ok(sperret.open('2026-12-10', 2).ok);
  assert.deepStrictEqual(sperret.status('2026-12-10').apnet, [2], 'husker i minnet');
});
