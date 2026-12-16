// Teksten på etiketten under bildet. Ren logikk – brukes både i nettleseren og i testene (Node).
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const F = node ? require('./themes') : root.Familieskjerm;
  const N = node ? require('./events') : root.Nedtelling;
  const A = node ? require('./astro') : root.Astro;
  const S = node ? require('./symbols') : root.Vaersymboler;

  const pad = (n) => String(n).padStart(2, '0');
  const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const num = (x) => String(x).replace('.', ',');
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const temp = (t) => { const r = Math.round(t); return `${r < 0 ? '−' + Math.abs(r) : r}°`; };
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const daysBetween = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
    Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);
  const om = (n) => (n === 0 ? 'i dag' : n === 1 ? 'i morgen' : `om ${n} dager`);
  const dagMnd = (d) => `${d.getDate()}. ${F.MONTHS[d.getMonth()]}`;
  const navnListe = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} og ${a[a.length - 1]}`);

  // ---- Venstre kolonne: vær og himmel ----
  function venstre({ vaer, astro, kp, now, auroraOn, vaerFeil }) {
    const l1 = vaer && vaer.naa
      ? `${temp(vaer.naa.temp)} ${(S.describe(vaer.naa.symbol).tekst || '').toLowerCase()}`.trim()
      : vaerFeil ? '' : 'Venter på været fra Yr'; // feilet og ingen lagret verdi: skjul linjen
    const l2 = [];
    if (vaer && vaer.naa) l2.push(vaer.sum6 > 0 ? `${num(Math.round(vaer.sum6 * 10) / 10)} mm nedbør neste 6 t` : 'Opphold neste 6 t');
    const sol = astro && astro.sol;
    if (sol && sol.opp && sol.ned) {
      const opp = new Date(sol.opp), ned = new Date(sol.ned);
      const min = Math.round((ned - opp) / 60000);
      l2.push(`Sol ${hm(opp)}–${hm(ned)}`, `${Math.floor(min / 60)} t ${min % 60} min dagslys`);
    }
    const l3 = [];
    if (astro && astro.maane && astro.maane.fase != null) l3.push(cap(A.moonPhaseName(astro.maane.fase)));
    if (A.isAuroraSeason(now)) {
      if (kp == null) { /* ingen prognose (f.eks. NOAA utilgjengelig): vis ingenting */ }
      else l3.push(`Nordlys Kp ${num(Math.round(kp * 10) / 10)} – ${auroraOn ? 'se opp!' : A.auroraText(kp)}`);
    }
    return [l1, l2.join(' · '), l3.join(' · ')];
  }

  // ---- Høyre kolonne: nedtellinger ----
  function storHendelse(e) {
    if (e.kind === 'ferie' && e.ongoing) return `${e.title} – til ${F.DAYS[e.end.getDay()]} ${dagMnd(e.end)}`;
    if (e.days === 0) {
      if (e.kind === 'jul') return 'Julaften i dag – god jul!';
      if (e.kind === 'mai17') return 'Gratulerer med dagen, Norge!';
      return `${e.title} starter i dag`;
    }
    return `${e.title} ${om(e.days)}`;
  }
  function bursdagTekst(list) {
    const idag = list.filter((e) => e.today);
    if (idag.length) return { tekst: `Gratulerer med dagen, ${navnListe(idag.map((e) => e.name))}!`, idag };
    const b = list[0];
    if (!b) return { tekst: '', idag };
    return { tekst: b.age ? `${b.name} blir ${b.age} år ${om(b.days)}` : `${b.name} har bursdag ${om(b.days)}`, idag };
  }

  // Sesongbasert «visste du»-linje.
  function funFact(now, advent, sted) {
    const lat = (sted && sted.lat) || 58.1467, lon = (sted && sted.lon) || 7.9956;
    const m = now.getMonth() + 1, d = now.getDate(), y = now.getFullYear();
    const dl = (dt) => A.daylightMinutes(dt, lat, lon);
    const iGaar = () => { const g = startOfDay(now); g.setDate(g.getDate() - 1); return dl(now) - dl(g); };
    if (m === 12 && d <= 24) {
      const apnet = advent && Array.isArray(advent.apnet) && advent.apnet.includes(d);
      if (apnet) return d === 24 ? 'Alle 24 adventsluker er åpnet' : `Adventsluke ${d} er åpnet · ny luke i morgen`;
      return `Adventsluke ${d} er klar · trykk OK`;
    }
    if (m === 12 || m <= 2) {
      const solverv = A.solstice(m === 12 ? y : y - 1, 12);
      const mer = Math.round(dl(now) - dl(solverv));
      return mer >= 1 ? `Dagene blir lengre · ${mer} min mer dagslys siden solverv` : 'Dagene blir lengre igjen';
    }
    if (m <= 5) {
      const mer = Math.round(iGaar());
      return mer >= 1 ? `${mer} min mer dagslys enn i går` : 'Omtrent like mye dagslys som i går';
    }
    if (m <= 8) {
      const n = daysBetween(now, A.solstice(y, 6));
      if (n > 1) return `Lyseste dag om ${n} dager`;
      if (n === 1) return 'Lyseste dag er i morgen';
      if (n === 0) return 'Sommersolverv i dag – årets lyseste dag';
      const mindre = Math.round(-iGaar());
      return mindre >= 1 ? `${mindre} min mindre dagslys enn i går` : 'Omtrent like mye dagslys som i går';
    }
    const n = daysBetween(now, A.dstEnd(y));
    if (n > 1) return `Sommertid slutter om ${n} dager`;
    if (n === 1) return 'Sommertid slutter i natt – klokka stilles en time tilbake';
    if (n === 0) return 'Vintertid fra i dag';
    const v = daysBetween(now, A.solstice(y, 12));
    return v === 0 ? 'Vintersolverv i dag – årets korteste dag' : v === 1 ? 'Vintersolverv i morgen' : `Vintersolverv om ${v} dager`;
  }

  function hoyre({ now, config, advent }) {
    const alle = N.upcoming(now, config, 200);
    const stor = alle.find((e) => e.kind !== 'bursdag');
    const b = bursdagTekst(alle.filter((e) => e.kind === 'bursdag'));
    let feiring = null;
    if (b.idag.length) feiring = { type: 'bursdag', nokkel: 'b:' + b.idag.map((e) => e.name).join('+') + ':' + startOfDay(now).getTime() };
    else if (stor && stor.kind === 'mai17' && stor.days === 0) feiring = { type: 'mai17', nokkel: 'mai17:' + y(now) };
    return {
      linjer: [stor ? storHendelse(stor) : '', b.tekst, funFact(now, advent, config && config.sted)],
      bursdagIDag: b.idag.length > 0,
      feiring,
    };
  }
  const y = (d) => d.getFullYear();

  const api = { venstre, hoyre, funFact, temp };
  if (node) module.exports = api;
  else root.Etikett = api;
})(typeof window !== 'undefined' ? window : globalThis);
