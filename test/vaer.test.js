const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'); const os = require('os'); const path = require('path');
const V = require('../docs/kilder');
const S = require('../docs/symbols.js');
const A = require('../docs/astro.js');
const fx = require('./fixtures');

test('værsymboler til norsk tekst og nedbørstype', () => {
  assert.deepStrictEqual(S.describe('lightsnowshowers_day'), { tekst: 'Lette snøbyger', nedbor: 'snow', styrke: 1, torden: false, himmel: 'partly', natt: false });
  assert.strictEqual(S.describe('heavyrainandthunder').tekst, 'Kraftig regn og torden');
  assert.strictEqual(S.describe('sleet').nedbor, 'sleet');
  assert.strictEqual(S.describe('clearsky_night').natt, true);
  assert.strictEqual(S.describe('fair_day').nedbor, null);
  assert.strictEqual(S.describe('fog').tekst, 'Tåke');
  for (const c of ['clearsky_day', 'partlycloudy_night', 'heavysleetshowersandthunder_day', 'fog', 'snow']) assert.match(S.icon(c), /^<svg/);
});

test('værvarsel: nå, 6 timer og sum', () => {
  const now = new Date();
  const v = V.parseForecast(fx.forecast(now), now);
  assert.strictEqual(v.timer.length, 6);
  assert.strictEqual(v.naa.symbol, 'lightsnow');
  assert.strictEqual(v.naa.nedbor, 'snow');
  assert.strictEqual(v.naa.styrke, 1);
  assert.strictEqual(v.naa.temp, -2.4);
  assert.strictEqual(v.sum6, 0.4 + 0.7 + 1.0);
  // Stopper når timesoppløsningen tar slutt
  const kort = V.parseForecast(fx.forecast(now, ['rain', 'rain']), now);
  assert.strictEqual(kort.timer.length, 2);
});

test('sol, måne og Kp (nytt og gammelt NOAA-format)', () => {
  assert.deepStrictEqual(V.parseSun(fx.sun), { opp: '2026-12-15T09:16+01:00', ned: '2026-12-15T15:29+01:00' });
  assert.strictEqual(V.parseMoon(fx.moon).fase, 75.2);
  const now = new Date();
  const k = V.parseKp(fx.kp(now), now);
  assert.strictEqual(k.kpNaa, 2.3);
  assert.strictEqual(k.kpMaks12t, 6);
  const old = [['time_tag', 'kp', 'observed', 'noaa_scale'], ...fx.kp(now).map((r) => [r.time_tag.replace('T', ' '), String(r.kp), r.observed, null])];
  assert.strictEqual(V.parseKp(old, now).kpMaks12t, 6);
});

test('tidssone og sted', () => {
  assert.strictEqual(V.tzOffset('Europe/Oslo', new Date('2026-12-15T12:00:00Z')), '+01:00');
  assert.strictEqual(V.tzOffset('Europe/Oslo', new Date('2026-07-01T12:00:00Z')), '+02:00');
  assert.strictEqual(V.localDate('Europe/Oslo', new Date('2026-12-15T23:30:00Z')), '2026-12-16');
  assert.deepStrictEqual(V.sted({ sted: { lat: 58.146712345, lon: 7.99561 } }), { navn: 'Kristiansand', lat: 58.1467, lon: 7.9956, tidssone: 'Europe/Oslo' });
  assert.strictEqual(V.wallClockDate('Europe/Oslo', new Date('2026-12-17T17:00:00Z')).getHours(), 18);
  assert.strictEqual(V.epochFromInput('2026-12-17T18:00', 'Europe/Oslo'), Date.parse('2026-12-17T17:00:00Z'));
  assert.strictEqual(V.epochFromInput('2026-07-15T18:00', 'Europe/Oslo'), Date.parse('2026-07-15T16:00:00Z'));
});

test('månefase, nordlys og mørke', () => {
  assert.strictEqual(A.moonPhaseName(0), 'nymåne');
  assert.strictEqual(A.moonPhaseName(75), 'tiltakende sigd');
  assert.strictEqual(A.moonPhaseName(180), 'fullmåne');
  assert.strictEqual(A.moonPhaseName(288.5), 'avtakende sigd');
  assert.strictEqual(A.illumination(180), 100);
  assert.strictEqual(A.illumination(90), 50);
  assert.strictEqual(A.auroraText(5.3), 'gode sjanser');
  assert.ok(A.isAuroraSeason(new Date(2026, 9, 1)) && A.isAuroraSeason(new Date(2027, 2, 31)) && !A.isAuroraSeason(new Date(2027, 3, 1)));
  const sol = { opp: '2026-12-15T09:16+01:00', ned: '2026-12-15T15:29+01:00' };
  assert.strictEqual(A.darknessFromSun(new Date('2026-12-15T12:00+01:00'), sol), 0);
  assert.strictEqual(A.darknessFromSun(new Date('2026-12-15T20:00+01:00'), sol), 1);
  assert.ok(A.darkForAurora(new Date('2026-12-15T17:00+01:00'), sol, 0));
  assert.ok(!A.darkForAurora(new Date('2026-12-15T16:00+01:00'), sol, 1));
});

function fakeFetch(handler) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init });
    const r = handler(calls.length, url);
    if (r instanceof Error) throw r;
    return { status: r.status, ok: r.status >= 200 && r.status < 300, headers: new Map(Object.entries(r.headers || {})), json: async () => r.body };
  };
  fn.calls = calls;
  return fn;
}
function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), map: m };
}
const MIN = 60000;
const upstream = (url, t) => {
  if (url.includes('locationforecast')) return { status: 200, body: fx.forecast(new Date(t)) };
  if (url.includes('/sun?')) return { status: 200, body: fx.sun };
  if (url.includes('/moon?')) return { status: 200, body: fx.moon };
  if (url.includes('noaa-planetary-k-index-forecast')) return { status: 200, body: fx.kp(new Date(t)) };
  return { status: 404 };
};

test('kilder: riktige URL-er, ingen egne headere (enkel CORS) og cache i localStorage', async () => {
  let t = Date.parse('2026-12-15T12:10:00Z');
  const storage = fakeStorage();
  const f = fakeFetch((n, url) => upstream(url, t));
  const k = V.createKilder({ storage, fetchFn: f, now: () => t, getConfig: () => ({ sted: { lat: 58.146712345, lon: 7.99561 } }) });
  const v = await k.vaer();
  assert.strictEqual(v.timer.length, 6);
  assert.strictEqual(v.naa.nedbor, 'snow');
  assert.match(f.calls[0].url, /^https:\/\/api\.met\.no\/weatherapi\/locationforecast\/2\.0\/compact\?lat=58\.1467&lon=7\.9956$/);
  for (const c of f.calls) assert.strictEqual(c.init.headers, undefined, 'ingen egne headere → ingen preflight');
  const a = await k.astro();
  assert.strictEqual(a.dato, '2026-12-15');
  assert.strictEqual(a.maane.fase, 75.2);
  assert.match(f.calls.find((c) => c.url.includes('/sun?')).url, /sunrise\/3\.0\/sun\?lat=58\.1467&lon=7\.9956&date=2026-12-15&offset=%2B01%3A00$/);
  const kp = await k.nordlys();
  assert.strictEqual(kp.kpMaks12t, 6);
  assert.strictEqual(kp.terskel, 5);
  assert.strictEqual(f.calls.length, 4);

  // Innen levetiden: ingen nye kall – heller ikke fra en ny side (omlasting) som deler localStorage.
  t += 25 * MIN;
  const k2 = V.createKilder({ storage, fetchFn: f, now: () => t, getConfig: () => ({}) });
  await k2.vaer(); await k2.astro(); await k2.nordlys();
  assert.strictEqual(f.calls.length, 4);
  // Vær utløper etter 30 min, Kp etter 3 t, sol/måne etter et døgn (eller ny dato).
  t += 6 * MIN;
  await k2.vaer(); await k2.astro(); await k2.nordlys();
  assert.strictEqual(f.calls.length, 5);
  t += 3 * 60 * MIN;
  await k2.nordlys(); await k2.astro();
  assert.strictEqual(f.calls.length, 6, 'Kp hentes på nytt etter 3 t');
  t = Date.parse('2026-12-16T00:30:00Z');
  await k2.astro();
  assert.strictEqual(f.calls.length, 8, 'ny dato gir nye sol- og månekall');
  assert.ok([...storage.map.keys()].every((x) => x.startsWith('familieskjerm.cache.')));
});

test('kilder: Expires fra MET forlenger cachen', async () => {
  let t = 1e12;
  const f = fakeFetch(() => ({ status: 200, body: fx.forecast(new Date(t)), headers: { expires: new Date(t + 45 * MIN).toUTCString() } }));
  const k = V.createKilder({ storage: fakeStorage(), fetchFn: f, now: () => t });
  await k.vaer();
  t += 40 * MIN;
  await k.vaer();
  assert.strictEqual(f.calls.length, 1, 'ingen nytt kall før Expires');
  t += 6 * MIN;
  await k.vaer();
  assert.strictEqual(f.calls.length, 2);
});

test('kilder: ved feil (f.eks. CORS) brukes siste lagrede svar, og nytt forsøk venter 10 min', async () => {
  let t = Date.parse('2026-12-15T12:00:00Z');
  const storage = fakeStorage();
  let nede = false;
  const f = fakeFetch((n, url) => (nede ? new TypeError('Failed to fetch') : upstream(url, t)));
  const k = V.createKilder({ storage, fetchFn: f, now: () => t });
  await k.vaer(); await k.nordlys();
  nede = true;
  t += 31 * MIN;
  const v = await k.vaer();
  assert.strictEqual(v.gammel, true);
  assert.match(v.feil, /fikk ikke kontakt med api\.met\.no \(nett eller CORS\)/);
  assert.strictEqual(v.naa.temp > -10, true);
  const n = f.calls.length;
  t += 5 * MIN;
  await k.vaer();
  assert.strictEqual(f.calls.length, n, 'venter minst 10 min etter feil');
  t += 6 * MIN;
  await k.vaer();
  assert.strictEqual(f.calls.length, n + 1);
  // Ingen lagret verdi: kaster en forståelig feil (appen skjuler da linjen)
  const k3 = V.createKilder({ storage: fakeStorage(), fetchFn: fakeFetch(() => ({ status: 500 })), now: () => t });
  await assert.rejects(k3.nordlys(), /HTTP 500 fra services\.swpc\.noaa\.gov/);
  // Sol fra en annen dag regnes som gammel: dato = null, så appen bruker utregnede soltider.
  t = Date.parse('2026-12-17T12:00:00Z');
  const a = await k.astro().catch((e) => e);
  assert.ok(a instanceof Error || a.dato === null);
});

test('kilder: lagring som feiler (privat modus / full kvote) stopper ikke noe', async () => {
  const t = 1e12;
  const broken = { getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('QuotaExceededError'); } };
  const f = fakeFetch(() => ({ status: 200, body: fx.forecast(new Date(t)) }));
  const k = V.createKilder({ storage: broken, fetchFn: f, now: () => t });
  assert.strictEqual((await k.vaer()).timer.length, 6);
  await k.vaer();
  assert.strictEqual(f.calls.length, 1, 'faller tilbake til minnet');
});

test('kilder: nytt NOAA-format med «Kp» og tidssone i time_tag', () => {
  const now = new Date('2026-12-15T13:00:00Z');
  const k = V.parseKp([{ time_tag: '2026-12-15T12:00:00Z', Kp: 4.33 }, { time_tag: '2026-12-15T15:00:00', Kp: 5.67 }], now);
  assert.strictEqual(k.kpNaa, 4.3);
  assert.strictEqual(k.kpMaks12t, 5.7);
  assert.deepStrictEqual(V.parseKp({ feil: 'ikke en liste' }, now), { kpNaa: null, kpMaks12t: null, prognose: [] });
});
