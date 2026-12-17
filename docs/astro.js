// Sol, måne, nordlys og tid på døgnet – delt mellom nettleser og tester.
(function (root) {
  const RAD = Math.PI / 180;

  // Månefase i grader (MET: 0 = nymåne, 180 = fullmåne) → norsk navn.
  function moonPhaseName(deg) {
    const p = ((deg % 360) + 360) % 360;
    if (p < 11.25 || p >= 348.75) return 'nymåne';
    if (p < 78.75) return 'tiltakende sigd';
    if (p < 101.25) return 'første kvarter';
    if (p < 168.75) return 'tiltakende måne';
    if (p < 191.25) return 'fullmåne';
    if (p < 258.75) return 'avtakende måne';
    if (p < 281.25) return 'siste kvarter';
    return 'avtakende sigd';
  }
  const illumination = (deg) => Math.round(((1 - Math.cos(deg * RAD)) / 2) * 100);

  // SVG-sti for den opplyste delen av månen (nordlige halvkule: tiltakende lyser til høyre).
  function moonLitPath(deg, r) {
    const p = ((deg % 360) + 360) % 360;
    const cos = Math.cos(p * RAD);
    const rx = Math.abs(cos) * r;
    const waxing = p < 180, crescent = cos > 0;
    const outer = waxing ? 1 : 0;
    const inner = waxing ? (crescent ? 0 : 1) : (crescent ? 1 : 0);
    return `M0 ${-r} A${r} ${r} 0 0 ${outer} 0 ${r} A${rx.toFixed(2)} ${r} 0 0 ${inner} 0 ${-r} Z`;
  }

  const isAuroraSeason = (date) => { const m = date.getMonth() + 1; return m >= 10 || m <= 3; };
  function auroraText(kp) {
    if (kp == null) return 'ukjent';
    if (kp >= 7) return 'svært gode sjanser';
    if (kp >= 5) return 'gode sjanser';
    if (kp >= 4) return 'mulig lavt i nord';
    return 'lite sannsynlig';
  }

  // 0 = full dag, 1 = full natt. Bruker ekte soloppgang/-nedgang når vi har dem.
  function darknessFromSun(date, sun) {
    if (!sun || !sun.opp || !sun.ned) return null;
    const t = date.getTime(), rise = Date.parse(sun.opp), set = Date.parse(sun.ned);
    const ramp = 45 * 60000;
    if (t <= rise - ramp || t >= set + ramp) return 1;
    if (t < rise + ramp) return 1 - (t - (rise - ramp)) / (2 * ramp);
    if (t > set - ramp) return (t - (set - ramp)) / (2 * ramp);
    return 0;
  }
  // Mørkt nok for nordlys: minst en time etter solnedgang / før soloppgang.
  function darkForAurora(date, sun, fallbackDark) {
    if (!sun || !sun.opp || !sun.ned) return fallbackDark >= 0.95;
    const t = date.getTime();
    return t >= Date.parse(sun.ned) + 3600000 || t <= Date.parse(sun.opp) - 3600000;
  }

  // Omtrentlig soloppgang/-nedgang (soloppgangslikningen, ±2 min). Brukes når MET-data mangler
  // og til å regne ut endring i dagslys. lon er positiv mot øst.
  function sunTimes(date, lat, lon) {
    const noonUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12);
    const n = Math.round(noonUtc / 86400000 + 2440587.5 - 2451545 + 0.0008);
    const Jstar = n - lon / 360;
    const M = (357.5291 + 0.98560028 * Jstar) % 360;
    const Cc = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
    const lam = (M + Cc + 180 + 102.9372) % 360;
    const Jtransit = 2451545 + Jstar + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * lam * RAD);
    const sinDec = Math.sin(lam * RAD) * Math.sin(23.4397 * RAD);
    const cosDec = Math.cos(Math.asin(sinDec));
    const cosW = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * sinDec) / (Math.cos(lat * RAD) * cosDec);
    const toDate = (J) => new Date((J - 2440587.5) * 86400000);
    if (cosW <= -1) return { opp: null, ned: null, midnattssol: true };
    if (cosW >= 1) return { opp: null, ned: null, mørketid: true };
    const w = Math.acos(cosW) / RAD;
    return { opp: toDate(Jtransit - w / 360), ned: toDate(Jtransit + w / 360) };
  }
  function daylightMinutes(date, lat, lon) {
    const s = sunTimes(date, lat, lon);
    if (s.midnattssol) return 1440;
    if (!s.opp) return 0;
    return (s.ned - s.opp) / 60000;
  }

  // Solverv (Meeus, middelverdier – nøyaktig til noen minutter). month: 6 eller 12.
  function solstice(year, month) {
    const Y = (year - 2000) / 1000;
    const jde = month === 6
      ? 2451716.56767 + 365241.62603 * Y + 0.00325 * Y * Y + 0.00888 * Y ** 3 - 0.0003 * Y ** 4
      : 2451900.05952 + 365242.74049 * Y - 0.06223 * Y * Y - 0.00823 * Y ** 3 + 0.00032 * Y ** 4;
    return new Date((jde - 2440587.5) * 86400000 - 69000); // TT → UT
  }
  // Sommertiden slutter siste søndag i oktober (Norge/EU).
  function dstEnd(year) {
    const d = new Date(year, 9, 31);
    d.setDate(31 - d.getDay());
    return d;
  }

  // Tid på døgnet ut fra solen: morgen = ±1 t rundt soloppgang, skumring = ±1 t rundt solnedgang.
  function dayPhase(date, sun, wallDate) {
    if (!sun || !sun.opp || !sun.ned) {
      if (sun && sun.midnattssol) return 'dag';
      if (sun && sun.mørketid) return 'natt';
      const h = (wallDate || date).getHours();
      return h < 7 ? 'natt' : h < 9 ? 'morgen' : h < 15 ? 'dag' : h < 17 ? 'skumring' : 'natt';
    }
    const t = date.getTime(), H = 3600000;
    const rise = new Date(sun.opp).getTime(), set = new Date(sun.ned).getTime();
    if (Math.abs(t - rise) <= H) return 'morgen';
    if (Math.abs(t - set) <= H) return 'skumring';
    if (t > rise && t < set) return 'dag';
    return 'natt';
  }

  const api = { moonPhaseName, illumination, moonLitPath, isAuroraSeason, auroraText, darknessFromSun, darkForAurora,
    sunTimes, daylightMinutes, solstice, dstEnd, dayPhase };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Astro = api;
})(typeof window !== 'undefined' ? window : globalThis);
