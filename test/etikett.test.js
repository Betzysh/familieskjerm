process.env.TZ = 'Europe/Oslo';
const test = require('node:test');
const assert = require('node:assert');
const A = require('../docs/astro');
const E = require('../docs/etikett');

const KRS = { lat: 58.1467, lon: 7.9956 };
const d = (s) => new Date(s);

test('soltider for Kristiansand stemmer omtrent', () => {
  const s = A.sunTimes(new Date(2026, 11, 15), KRS.lat, KRS.lon);
  const hm = (x) => x.getHours() * 60 + x.getMinutes();
  assert.ok(Math.abs(hm(s.opp) - (9 * 60 + 9)) <= 10, `opp ${s.opp}`);
  assert.ok(Math.abs(hm(s.ned) - (15 * 60 + 37)) <= 10, `ned ${s.ned}`);
  const lys = A.daylightMinutes(new Date(2027, 5, 21), KRS.lat, KRS.lon);
  assert.ok(lys > 18 * 60 && lys < 18 * 60 + 30, `dagslys ${lys}`);
});

test('solverv og slutt på sommertid', () => {
  assert.strictEqual(A.solstice(2026, 12).toISOString().slice(0, 13), '2026-12-21T20');
  assert.strictEqual(A.solstice(2027, 12).toISOString().slice(0, 10), '2027-12-22');
  assert.strictEqual(A.solstice(2027, 6).toISOString().slice(0, 10), '2027-06-21');
  assert.strictEqual(A.dstEnd(2026).getDate(), 25);
  assert.strictEqual(A.dstEnd(2027).getDate(), 31);
});

test('tid på døgnet følger solen (±1 time)', () => {
  const sol = { opp: '2026-12-15T09:10:00+01:00', ned: '2026-12-15T15:30:00+01:00' };
  assert.strictEqual(A.dayPhase(d('2026-12-15T08:20+01:00'), sol), 'morgen');
  assert.strictEqual(A.dayPhase(d('2026-12-15T10:05+01:00'), sol), 'morgen');
  assert.strictEqual(A.dayPhase(d('2026-12-15T10:15+01:00'), sol), 'dag');
  assert.strictEqual(A.dayPhase(d('2026-12-15T14:40+01:00'), sol), 'skumring');
  assert.strictEqual(A.dayPhase(d('2026-12-15T16:25+01:00'), sol), 'skumring');
  assert.strictEqual(A.dayPhase(d('2026-12-15T16:35+01:00'), sol), 'natt');
  assert.strictEqual(A.dayPhase(d('2026-12-15T06:00+01:00'), sol), 'natt');
});

test('månefaser på norsk', () => {
  const navn = [0, 45, 90, 135, 180, 225, 270, 315].map(A.moonPhaseName);
  assert.deepStrictEqual(navn, ['nymåne', 'tiltakende sigd', 'første kvarter', 'tiltakende måne', 'fullmåne', 'avtakende måne', 'siste kvarter', 'avtakende sigd']);
});

test('venstre kolonne: vær, sol og måne', () => {
  const vaer = { naa: { temp: 2.6, symbol: 'fog', nedbor: null }, sum6: 0 };
  const astro = { sol: { opp: '2026-12-15T09:10:00+01:00', ned: '2026-12-15T15:31:00+01:00' }, maane: { fase: 60 } };
  const [l1, l2, l3] = E.venstre({ vaer, astro, kp: 3, now: d('2026-12-15T12:00+01:00'), auroraOn: false });
  assert.strictEqual(l1, '3° tåke');
  assert.strictEqual(l2, 'Opphold neste 6 t · Sol 09:10–15:31 · 6 t 21 min dagslys');
  assert.strictEqual(l3, 'Tiltakende sigd · Nordlys Kp 3 – lite sannsynlig');
  const regn = E.venstre({ vaer: { naa: { temp: -4.2, symbol: 'lightsnow' }, sum6: 1.25 }, astro: null, kp: 6, now: d('2026-06-15T12:00+02:00'), auroraOn: false });
  assert.strictEqual(regn[0], '−4° lett snø');
  assert.strictEqual(regn[1], '1,3 mm nedbør neste 6 t');
  assert.strictEqual(regn[2], '', 'ingen nordlyslinje om sommeren');
});

const config = { sted: KRS, bursdager: [{ navn: 'Mamma', dato: '1989-01-02' }, { navn: 'Bestemor', dato: '11.06' }],
  ferier: [{ navn: 'Vinterferie', fra: '2027-02-22', til: '2027-02-26' }] };

test('høyre kolonne: neste store hendelse og bursdag', () => {
  const h = E.hoyre({ now: d('2026-12-15T12:00+01:00'), config, advent: { apnet: [] } });
  assert.deepStrictEqual(h.linjer, ['Julaften om 9 dager', 'Mamma blir 38 år om 18 dager', 'Adventsluke 15 er klar · trykk OK']);
  assert.strictEqual(h.feiring, null);
  const dagen = E.hoyre({ now: d('2027-01-02T09:00+01:00'), config, advent: null });
  assert.strictEqual(dagen.linjer[1], 'Gratulerer med dagen, Mamma!');
  assert.ok(dagen.bursdagIDag && dagen.feiring && dagen.feiring.type === 'bursdag');
  const ferie = E.hoyre({ now: d('2027-02-23T09:00+01:00'), config, advent: null });
  assert.strictEqual(ferie.linjer[0], 'Vinterferie – til fredag 26. februar');
  const mai = E.hoyre({ now: d('2027-05-17T09:00+02:00'), config, advent: null });
  assert.strictEqual(mai.linjer[0], 'Gratulerer med dagen, Norge!');
  assert.strictEqual(mai.feiring.type, 'mai17');
  const bestemor = E.hoyre({ now: d('2027-06-10T09:00+02:00'), config, advent: null });
  assert.strictEqual(bestemor.linjer[1], 'Bestemor har bursdag i morgen');
});

test('tre kolonner: vær, alltid synlig bursdag og datoavgrenset julaften', () => {
  const now = d('2026-12-15T12:00+01:00');
  const vaer = E.vaerOgNatur({
    vaer: { naa: { temp: 2.6, symbol: 'rain', nedbor: 'rain' }, sum6: 1.25 },
    astro: { sol: { opp: '2026-12-15T09:10:00+01:00', ned: '2026-12-15T15:31:00+01:00' }, maane: { fase: 60 } },
    kp: 3, now, auroraOn: false, sted: KRS,
  });
  assert.strictEqual(vaer.hoved, '3° · Regn');
  assert.strictEqual(vaer.temperatur, '3°');
  assert.strictEqual(vaer.beskrivelse, 'Regn');
  assert.ok(vaer.dagslysProsent >= 0 && vaer.dagslysProsent <= 100);
  assert.strictEqual(vaer.linjer.length, 6);
  assert.match(vaer.linjer[3], /Dagen er .* enn i går/);

  const jul = E.familie({ now, config, advent: { aktiv: true, maks: 15, apnet: [] } });
  assert.match(jul.bursdag, /^Mamma blir 38 år/);
  assert.strictEqual(jul.merkedag, 'Julaften om 9 dager');
  assert.strictEqual(jul.advent, 'Adventsluke 15 er klar');
  assert.ok(jul.adventAktiv);

  const etterJul = E.familie({ now: d('2026-12-25T12:00+01:00'), config, advent: null });
  assert.ok(etterJul.bursdag);
  assert.strictEqual(etterJul.merkedag, '');
  const sommer = E.familie({ now: d('2026-07-15T12:00+02:00'), config, advent: null });
  assert.strictEqual(sommer.merkedag, '');
});

test('sesongens fun fact', () => {
  const f = (s, adv) => E.funFact(d(s), adv, KRS);
  assert.strictEqual(f('2026-12-15T12:00+01:00', { apnet: [15] }), 'Adventsluke 15 er åpnet · ny luke i morgen');
  assert.strictEqual(f('2026-12-24T12:00+01:00', { apnet: [24] }), 'Alle 24 adventsluker er åpnet');
  assert.match(f('2027-01-20T12:00+01:00'), /^Dagene blir lengre · \d+ min mer dagslys siden solverv$/);
  const jan = Number(f('2027-01-20T12:00+01:00').match(/(\d+) min/)[1]);
  assert.ok(jan > 50 && jan < 80, `januar ${jan}`);
  assert.match(f('2027-04-10T12:00+02:00'), /^[45] min mer dagslys enn i går$/);
  assert.strictEqual(f('2027-06-10T12:00+02:00'), 'Lyseste dag om 11 dager');
  assert.strictEqual(f('2027-06-21T12:00+02:00'), 'Sommersolverv i dag – årets lyseste dag');
  assert.strictEqual(f('2026-09-30T12:00+02:00'), 'Sommertid slutter om 25 dager');
  assert.strictEqual(f('2026-10-24T12:00+02:00'), 'Sommertid slutter i natt – klokka stilles en time tilbake');
  assert.strictEqual(f('2026-11-10T12:00+01:00'), 'Vintersolverv om 41 dager');
});

test('bursdag uten fødselsår: ingen alder', () => {
  const now = new Date(2026, 11, 16, 12);
  for (const dato of ['03.01', '01-03', '3.1.']) {
    const h = E.hoyre({ now, config: { bursdager: [{ navn: 'Mamma', dato }] }, advent: null });
    assert.strictEqual(h.linjer[1], 'Mamma har bursdag om 18 dager', dato);
  }
  const medAar = E.hoyre({ now, config: { bursdager: [{ navn: 'Mamma', dato: '1989-01-03' }] }, advent: null });
  assert.strictEqual(medAar.linjer[1], 'Mamma blir 38 år om 18 dager');
  const idag = E.hoyre({ now, config: { bursdager: [{ navn: 'Mamma', dato: '16.12' }] }, advent: null });
  assert.strictEqual(idag.linjer[1], 'Gratulerer med dagen, Mamma!');
});
