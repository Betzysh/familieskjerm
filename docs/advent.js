// Adventskalender-logikk: innhold fra luker.json, åpnede luker lagres i nettleserens localStorage.
// Ren logikk med valgfri lagring – brukes både i nettleseren og i testene (Node).
(function (root) {
  const KEY = 'familieskjerm.advent';

  function lukeInnhold(luker, n) {
    const l = luker && luker[String(n)];
    if (!l || typeof l !== 'object') return { type: 'tom', tekst: 'Denne luka er tom – spør en voksen!' };
    const type = ['vits', 'oppgave', 'animasjon'].includes(l.type) ? l.type : 'oppgave';
    return {
      type,
      tekst: typeof l.tekst === 'string' ? l.tekst : '',
      svar: typeof l.svar === 'string' ? l.svar : undefined,
      animasjon: type === 'animasjon' && typeof l.animasjon === 'string' ? l.animasjon : undefined,
    };
  }

  // storage: localStorage (eller en erstatning i testene). getLuker: () => { luker, feil }.
  function createAdvent({ storage, getLuker }) {
    let mem = {};
    function readState() {
      try { const v = storage && storage.getItem(KEY); return v ? JSON.parse(v) || {} : mem; } catch { return mem; }
    }
    function writeState(s) {
      mem = s;
      try { if (storage) storage.setItem(KEY, JSON.stringify(s)); } catch { /* lagres bare i minnet */ }
    }
    const innhold = () => (getLuker && getLuker()) || { luker: {}, feil: null };

    // dateStr = "YYYY-MM-DD" (lokal dato). Kalenderen gjelder hele desember; luker kan åpnes t.o.m. dagens dato.
    function status(dateStr) {
      const [y, m, d] = dateStr.split('-').map(Number);
      const aktiv = m === 12;
      const maks = aktiv ? Math.min(d, 24) : 0;
      const raw = readState()[y];
      const apnet = (Array.isArray(raw) ? raw : []).filter((n) => Number.isInteger(n) && n >= 1 && n <= 24).sort((a, b) => a - b);
      const { luker, feil } = innhold();
      const inn = {};
      for (const n of apnet) inn[n] = lukeInnhold(luker, n);
      return { aar: y, aktiv, dag: aktiv ? d : 0, maks, apnet, innhold: inn, feil };
    }

    function open(dateStr, nr) {
      const [y, m, d] = dateStr.split('-').map(Number);
      const n = Number(nr);
      if (!Number.isInteger(n) || n < 1 || n > 24) return { ok: false, kode: 400, feil: 'Luka finnes ikke' };
      if (m !== 12) return { ok: false, kode: 403, feil: 'Adventskalenderen er bare åpen i desember' };
      if (n > d) return { ok: false, kode: 403, feil: `Luke ${n} kan åpnes ${n}. desember`, last: true };
      const state = readState();
      const list = new Set(Array.isArray(state[y]) ? state[y] : []);
      const ny = !list.has(n);
      list.add(n);
      if (ny) writeState(Object.assign({}, state, { [y]: [...list].sort((a, b) => a - b) }));
      return { ok: true, nr: n, ny, innhold: lukeInnhold(innhold().luker, n) };
    }

    return { status, open };
  }

  const api = { createAdvent, lukeInnhold, KEY };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Advent = api;
})(typeof window !== 'undefined' ? window : globalThis);
