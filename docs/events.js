// Nedtelling: julaften, 17. mai, bursdager og ferier fra config.json.
// Ren logikk – brukes både i nettleseren og i testene (Node).
(function (root) {
  const KIND_ORDER = { jul: 0, mai17: 1, bursdag: 2, ferie: 3 };

  // Godtar 2016-03-14, 14.03.2016, 03-14 og 14.03 (uten år = hvert år).
  function parseDate(str) {
    if (typeof str !== 'string') return null;
    const s = str.trim();
    let y = null, m, d, r;
    if ((r = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) [y, m, d] = [+r[1], +r[2], +r[3]];
    else if ((r = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/))) [d, m, y] = [+r[1], +r[2], +r[3]];
    else if ((r = s.match(/^(\d{1,2})-(\d{1,2})$/))) [m, d] = [+r[1], +r[2]];
    else if ((r = s.match(/^(\d{1,2})\.(\d{1,2})\.?$/))) [d, m] = [+r[1], +r[2]];
    else return null;
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    const check = new Date(y ?? 2024, m - 1, d); // 2024 er skuddår, så 29.02 er lov uten år
    if (check.getMonth() !== m - 1) return null;
    return { y, m, d };
  }

  const startOfDay = (dt) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const daysBetween = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
    Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86400000);

  // Dato i et gitt år; 29. februar blir 28. februar i år som ikke er skuddår.
  function inYear(year, m, d) {
    const dt = new Date(year, m - 1, d);
    return dt.getMonth() === m - 1 ? dt : new Date(year, m - 1, d - 1);
  }
  function nextYearly(today, m, d) {
    const t = startOfDay(today);
    const thisYear = inYear(t.getFullYear(), m, d);
    return thisYear >= t ? thisYear : inYear(t.getFullYear() + 1, m, d);
  }

  // Leser config og returnerer liste med hendelser + feilmeldinger (på norsk).
  function readConfig(cfg) {
    const items = [], errors = [];
    const c = cfg && typeof cfg === 'object' ? cfg : {};
    (Array.isArray(c.bursdager) ? c.bursdager : []).forEach((b, i) => {
      const navn = b && typeof b.navn === 'string' ? b.navn.trim() : '';
      const dato = parseDate(b && b.dato);
      if (!navn || !dato) return errors.push(`bursdager[${i}]: trenger "navn" og gyldig "dato"`);
      items.push({ kind: 'bursdag', navn, m: dato.m, d: dato.d, born: dato.y });
    });
    (Array.isArray(c.ferier) ? c.ferier : []).forEach((f, i) => {
      const navn = f && typeof f.navn === 'string' ? f.navn.trim() : '';
      const fra = parseDate(f && f.fra), til = parseDate((f && f.til) || (f && f.fra));
      if (!navn || !fra || !til || fra.y == null || til.y == null)
        return errors.push(`ferier[${i}]: trenger "navn" og "fra" (og gjerne "til") med årstall`);
      const from = new Date(fra.y, fra.m - 1, fra.d), to = new Date(til.y, til.m - 1, til.d);
      if (to < from) return errors.push(`ferier[${i}]: "til" er før "fra"`);
      items.push({ kind: 'ferie', navn, from, to });
    });
    if (c.bursdager != null && !Array.isArray(c.bursdager)) errors.push('"bursdager" må være en liste [ ... ]');
    if (c.ferier != null && !Array.isArray(c.ferier)) errors.push('"ferier" må være en liste [ ... ]');
    return { items, errors };
  }

  // De n neste hendelsene fra og med i dag.
  function upcoming(now, cfg, n = 3) {
    const today = startOfDay(now);
    const list = [];
    const add = (e) => { e.days = daysBetween(today, e.date); list.push(e); };

    add({ kind: 'jul', title: 'Julaften', date: nextYearly(today, 12, 24), celebrateText: 'God jul!' });
    add({ kind: 'mai17', title: '17. mai', date: nextYearly(today, 5, 17), celebrateText: 'Hipp hipp hurra for 17. mai!' });

    for (const it of readConfig(cfg).items) {
      if (it.kind === 'bursdag') {
        const date = nextYearly(today, it.m, it.d);
        const age = it.born ? date.getFullYear() - it.born : null;
        const valid = age == null || age >= 0;
        if (!valid) continue;
        add({ kind: 'bursdag', name: it.navn, date, age,
          title: age ? `${it.navn} blir ${age} år` : `${it.navn} har bursdag`,
          celebrateText: `Gratulerer med dagen, ${it.navn}!` });
      } else if (it.kind === 'ferie') {
        if (it.to < today) continue; // ferdig
        const ongoing = it.from < today;
        add({ kind: 'ferie', title: it.navn, date: ongoing ? today : it.from, end: it.to, ongoing,
          celebrateText: `God ${it.navn.toLowerCase()}!` });
      }
    }

    list.sort((a, b) => a.days - b.days || (a.ongoing ? 1 : 0) - (b.ongoing ? 1 : 0) ||
      KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.title.localeCompare(b.title, 'nb'));
    return list.slice(0, n).map((e) => Object.assign(e, { today: e.days === 0 && !e.ongoing }));
  }

  function countdownText(e) {
    if (e.ongoing) return 'Nå!';
    if (e.days === 0) return 'I DAG!';
    if (e.days === 1) return 'I morgen';
    return `om ${e.days} dager`;
  }

  const api = { parseDate, readConfig, upcoming, countdownText, nextYearly };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Nedtelling = api;
})(typeof window !== 'undefined' ? window : globalThis);
