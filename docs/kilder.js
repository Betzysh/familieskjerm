// Datakilder direkte fra nettleseren: MET Locationforecast 2.0, MET Sunrise 3.0 og NOAA SWPC Kp.
// Svarene caches i localStorage, så TV-en ikke spør API-ene oftere enn nødvendig.
// Ren logikk med valgfri lagring/fetch – brukes både i nettleseren og i testene (Node).
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const S = node ? require('./symbols') : root.Vaersymboler;

  const MET = 'https://api.met.no/weatherapi';
  const NOAA_KP = 'https://services.swpc.noaa.gov/products/noaa-planetary-k-index-forecast.json';
  const MIN = 60000;
  // Levetid i cachen (krav fra oppgaven) og minste pause før nytt forsøk etter en feil.
  const TTL = { vaer: 30 * MIN, astro: 24 * 60 * MIN, kp: 3 * 60 * MIN };
  const RETRY_ETTER_FEIL = 10 * MIN;
  const PREFIX = 'familieskjerm.cache.';

  // ---- Tidssone-hjelpere ----
  function tzOffset(timeZone, date = new Date()) {
    const s = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' }).format(date);
    const m = s.match(/GMT([+-]\d{2}):?(\d{2})?/);
    return m ? `${m[1]}:${m[2] || '00'}` : '+00:00';
  }
  function localDate(timeZone, date = new Date()) {
    return new Intl.DateTimeFormat('sv-SE', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  }
  function wallClockDate(timeZone, date = new Date()) {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    }).formatToParts(date).filter((x) => x.type !== 'literal').map((x) => [x.type, Number(x.value)]));
    return new Date(p.year, p.month - 1, p.day, p.hour, p.minute, p.second, 0);
  }
  function epochFromInput(value, timeZone) {
    const m = typeof value === 'string' && value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
    if (!m) return NaN;
    const target = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    let guess = target;
    for (let i = 0; i < 3; i++) {
      const wall = wallClockDate(timeZone, new Date(guess));
      const represented = Date.UTC(wall.getFullYear(), wall.getMonth(), wall.getDate(), wall.getHours(), wall.getMinutes());
      guess += target - represented;
    }
    return guess;
  }

  function sted(cfg) {
    const s = (cfg && cfg.sted) || {};
    const num = (v, d) => (Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : d);
    return {
      navn: s.navn || 'Kristiansand',
      lat: Math.round(num(s.lat, 58.1467) * 10000) / 10000, // MET: maks 4 desimaler
      lon: Math.round(num(s.lon, 7.9956) * 10000) / 10000,
      tidssone: s.tidssone || 'Europe/Oslo',
    };
  }

  // ---- Tolking ----
  function parseForecast(json, now = new Date()) {
    const ts = (json && json.properties && json.properties.timeseries) || [];
    const t = now.getTime();
    let i = ts.findIndex((e) => { const s = Date.parse(e.time); return s <= t && t < s + 3600000; });
    if (i < 0) i = ts.findIndex((e) => Date.parse(e.time) > t);
    if (i < 0) throw new Error('Værvarselet inneholder ingen fremtidige tider');
    const hours = [];
    for (let k = i; k < ts.length && hours.length < 6; k++) {
      const e = ts[k];
      const n1 = e.data.next_1_hours;
      if (!n1) break; // timesoppløsningen er slutt
      hours.push({
        tid: e.time,
        temp: e.data.instant.details.air_temperature,
        symbol: n1.summary.symbol_code,
        nedbor: n1.details ? n1.details.precipitation_amount ?? 0 : 0,
      });
    }
    const cur = ts[i];
    const symbol = hours[0] ? hours[0].symbol : ((cur.data.next_6_hours || {}).summary || {}).symbol_code;
    const d = S.describe(symbol);
    return {
      oppdatert: json.properties.meta && json.properties.meta.updated_at,
      naa: {
        temp: cur.data.instant.details.air_temperature,
        vind: cur.data.instant.details.wind_speed,
        symbol, tekst: d.tekst, nedbor: d.nedbor, styrke: d.styrke,
      },
      timer: hours,
      sum6: Math.round(hours.reduce((s, h) => s + h.nedbor, 0) * 10) / 10,
    };
  }
  // Bare de nærmeste timene lagres, så localStorage ikke fylles opp.
  function trimForecast(json) {
    const p = (json && json.properties) || {};
    return { properties: { meta: p.meta, timeseries: (p.timeseries || []).slice(0, 48) } };
  }
  function parseSun(json) {
    const p = (json && json.properties) || {};
    return { opp: p.sunrise ? p.sunrise.time : null, ned: p.sunset ? p.sunset.time : null };
  }
  function parseMoon(json) {
    const p = (json && json.properties) || {};
    return { fase: p.moonphase ? p.moonphase.value : null, opp: p.moonrise ? p.moonrise.time : null, ned: p.moonset ? p.moonset.time : null };
  }
  // NOAA: liste med objekter {time_tag, kp|Kp, observed} (eldre: liste med lister + overskriftsrad).
  function parseKp(json, now = new Date()) {
    const rows = (Array.isArray(json) ? json : []).map((r) => {
      if (Array.isArray(r)) return { time: r[0], kp: parseFloat(r[1]), type: r[2] };
      return { time: r && r.time_tag, kp: Number(r && (r.kp ?? r.Kp)), type: r && r.observed };
    }).filter((r) => typeof r.time === 'string' && Number.isFinite(r.kp));
    const slots = rows.map((r) => {
      const s = Date.parse(/Z$|[+-]\d\d:\d\d$/.test(r.time) ? r.time : r.time.replace(' ', 'T') + 'Z');
      return { start: s, slutt: s + 3 * 3600000, kp: r.kp, type: r.type };
    }).filter((r) => Number.isFinite(r.start)).sort((a, b) => a.start - b.start);
    const t = now.getTime();
    const cur = slots.find((s) => s.start <= t && t < s.slutt);
    const next12 = slots.filter((s) => s.slutt > t && s.start < t + 12 * 3600000);
    const round = (x) => Math.round(x * 10) / 10;
    return {
      kpNaa: cur ? round(cur.kp) : null,
      kpMaks12t: next12.length ? round(Math.max(...next12.map((s) => s.kp))) : null,
      prognose: next12.map((s) => ({ start: new Date(s.start).toISOString(), kp: round(s.kp), type: s.type })),
    };
  }

  // ---- Lagring: localStorage, med minne som reserve (privat modus, full kvote o.l.) ----
  function memoryStorage() {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  }
  function safeStorage(storage) {
    const mem = memoryStorage();
    const parse = (v) => { try { return v ? JSON.parse(v) : null; } catch { return null; } };
    return {
      get(k) {
        if (storage) { try { const v = storage.getItem(PREFIX + k); if (v != null) return parse(v); } catch { /* sperret */ } }
        return parse(mem.getItem(k));
      },
      set(k, v) {
        const s = JSON.stringify(v);
        mem.setItem(k, s);
        try { if (storage) storage.setItem(PREFIX + k, s); } catch { /* full eller sperret: minnet holder */ }
      },
    };
  }

  // ---- Henting med cache ----
  // Bare «enkle» GET-kall uten egne headere: MET støtter ikke CORS-preflight, og nettleseren
  // identifiserer siden selv med Origin-headeren (MET-vilkårene for JavaScript i nettleser).
  function createKilder({ storage, fetchFn, now = () => Date.now(), getConfig = () => ({}), timeoutMs = 15000 } = {}) {
    const store = safeStorage(storage);
    const doFetch = fetchFn || ((...a) => fetch(...a));
    const inflight = new Map();

    async function hent(key, url, ttlMs, transform) {
      const e = store.get(key);
      const gyldig = e && e.url === url;
      const t = now();
      if (gyldig && t < e.utloper) return { data: e.data, status: 'cache', hentet: e.hentet };
      if (e && t - (e.forsok || 0) < RETRY_ETTER_FEIL && e.feil) {
        if (gyldig || e.data != null) return { data: e.data, status: 'gammel', hentet: e.hentet, feil: e.feil };
        throw new Error(e.feil);
      }
      if (inflight.has(key)) return inflight.get(key);
      const p = (async () => {
        let ctrl = null, timer = null;
        try {
          if (typeof AbortController !== 'undefined') { ctrl = new AbortController(); timer = setTimeout(() => ctrl.abort(), timeoutMs); }
          const res = await doFetch(url, { cache: 'no-cache', signal: ctrl ? ctrl.signal : undefined });
          if (!res.ok) throw new Error(`HTTP ${res.status} fra ${new URL(url).host}`);
          if (res.status === 203 && typeof console !== 'undefined') console.warn(`${new URL(url).host}: API-versjonen er foreldet (203) – se README`);
          const data = transform ? transform(await res.json()) : await res.json();
          // MET: aldri spør igjen før Expires. Bruk det som er lengst av Expires og vår egen levetid.
          const exp = Date.parse((res.headers && res.headers.get && res.headers.get('expires')) || '');
          const utloper = Math.max(t + ttlMs, Number.isFinite(exp) ? exp : 0);
          store.set(key, { url, data, hentet: t, utloper, forsok: t });
          return { data, status: 'fersk', hentet: t };
        } catch (err) {
          const feil = err && err.name === 'AbortError' ? `tidsavbrudd mot ${new URL(url).host}`
            : err && err.name === 'TypeError' ? `fikk ikke kontakt med ${new URL(url).host} (nett eller CORS)` : (err && err.message) || String(err);
          // Behold siste gode svar (selv om det gjaldt en annen dag/sted) og vent før neste forsøk.
          store.set(key, Object.assign({}, e || {}, { forsok: t, feil }));
          if (e && e.data != null) return { data: e.data, status: 'gammel', hentet: e.hentet, feil };
          throw new Error(feil);
        } finally {
          if (timer) clearTimeout(timer);
          inflight.delete(key);
        }
      })();
      inflight.set(key, p);
      return p;
    }

    async function vaer() {
      const s = sted(getConfig());
      const url = `${MET}/locationforecast/2.0/compact?lat=${s.lat}&lon=${s.lon}`;
      const r = await hent('vaer', url, TTL.vaer, trimForecast);
      return Object.assign({ sted: s.navn }, parseForecast(r.data, new Date(now())), { hentet: new Date(r.hentet).toISOString(), gammel: r.status === 'gammel', feil: r.feil || null });
    }
    // Sol og måne for i dag. Svaret gjelder én dato, så det caches i ett døgn (og byttes ved ny dato).
    async function astro() {
      const s = sted(getConfig());
      const d = new Date(now());
      const dato = localDate(s.tidssone, d);
      const q = `lat=${s.lat}&lon=${s.lon}&date=${dato}&offset=${encodeURIComponent(tzOffset(s.tidssone, d))}`;
      const [sun, moon] = await Promise.all([
        hent('sol', `${MET}/sunrise/3.0/sun?${q}`, TTL.astro),
        hent('maane', `${MET}/sunrise/3.0/moon?${q}`, TTL.astro).catch(() => null),
      ]);
      const solDato = sun.status === 'gammel' ? null : dato; // gammel sol gjelder kanskje en annen dag
      return { dato: solDato, sol: parseSun(sun.data), maane: moon ? parseMoon(moon.data) : null, gammel: sun.status === 'gammel', feil: sun.feil || null };
    }
    async function nordlys() {
      const cfg = getConfig();
      const r = await hent('kp', NOAA_KP, TTL.kp);
      const n = cfg && cfg.nordlys && Number(cfg.nordlys.kpTerskel);
      return Object.assign(parseKp(r.data, new Date(now())), { terskel: Number.isFinite(n) && n > 0 ? n : 5, hentet: new Date(r.hentet).toISOString(), gammel: r.status === 'gammel', feil: r.feil || null });
    }
    return { vaer, astro, nordlys, hent };
  }

  const api = { MET, NOAA_KP, TTL, tzOffset, localDate, wallClockDate, epochFromInput, sted, parseForecast, trimForecast, parseSun, parseMoon, parseKp, createKilder };
  if (node) module.exports = api;
  else root.Kilder = api;
})(typeof window !== 'undefined' ? window : globalThis);
