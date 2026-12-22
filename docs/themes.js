// Ren logikk for tema, dato og tekster. Brukes både i nettleseren og i testene (Node).
(function (root) {
  const DAYS = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
  const MONTHS = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli',
    'august', 'september', 'oktober', 'november', 'desember'];

  const THEMES = {
    jul:    { label: 'Jul',     particles: 'snow',     winter: true,  sky: ['#0b1d3a', '#1e3a6e', '#5b2a4e'], ground: '#f4f8ff', text: '#ffffff', accent: '#ff5a5a' },
    vinter: { label: 'Vinter',  particles: 'snow',     winter: true,  sky: ['#0f2a4a', '#3b6a9a', '#9cc3e6'], ground: '#eef5fc', text: '#ffffff', accent: '#bfe3ff' },
    paske:  { label: 'Påske',   particles: 'feathers', winter: false, sky: ['#2f6fb0', '#79b4e6', '#ffe79a'], ground: '#f6fbff', text: '#ffffff', accent: '#ffd23f' },
    var:    { label: 'Vår',     particles: 'petals',   winter: false, sky: ['#2b7bbd', '#7cc1ea', '#c9ecd2'], ground: '#5fb85a', text: '#ffffff', accent: '#ffc1dc' },
    mai17:  { label: '17. mai', particles: 'confetti', winter: false, sky: ['#123a8a', '#3f78d0', '#a9d1ff'], ground: '#4caf50', text: '#ffffff', accent: '#ef2b2d' },
    sommer: { label: 'Sommer',  particles: 'motes',    winter: false, sky: ['#0d6fb8', '#3fa9e8', '#9fe0ff'], ground: '#3e9e3e', text: '#ffffff', accent: '#ffd23f' },
    host:   { label: 'Høst',    particles: 'leaves',   winter: false, sky: ['#3a2f4f', '#8a4f3a', '#e0974a'], ground: '#7a5a2e', text: '#ffffff', accent: '#ffb347' },
  };

  // Første påskedag (gregoriansk kalender, «anonym» algoritme / Meeus).
  function easterSunday(year) {
    const a = year % 19, b = Math.floor(year / 100), c = year % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const n = h + l - 7 * m + 114;
    return new Date(year, Math.floor(n / 31) - 1, (n % 31) + 1);
  }

  function dayDiff(a, b) {
    return Math.round((Date.UTC(a.getFullYear(), a.getMonth(), a.getDate()) -
      Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 86400000);
  }

  // Rekkefølge: jul > påske (palmesøndag–2. påskedag) > 17. mai > årstid.
  function themeFor(date) {
    const m = date.getMonth() + 1, d = date.getDate();
    if (m === 12 || (m === 1 && d <= 6)) return 'jul';
    const fromEaster = dayDiff(date, easterSunday(date.getFullYear()));
    if (fromEaster >= -7 && fromEaster <= 1) return 'paske';
    if (m === 5 && d === 17) return 'mai17';
    if (m <= 2) return 'vinter';
    if (m <= 5) return 'var';
    if (m <= 8) return 'sommer';
    return 'host';
  }

  function isoWeek(date) {
    const t = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return Math.ceil(((t - yearStart) / 86400000 + 1) / 7);
  }

  const pad = (n) => String(n).padStart(2, '0');
  const formatTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const formatDate = (d) => `${DAYS[d.getDay()]} ${d.getDate()}. ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
  const formatDateLong = (d) => {
    const s = formatDate(d);
    return s.charAt(0).toUpperCase() + s.slice(1);
  };

  function greeting(date) {
    const h = date.getHours();
    if (h >= 5 && h < 10) return 'God morgen';
    if (h >= 10 && h < 17) return 'God dag';
    if (h >= 17 && h < 23) return 'God kveld';
    return 'God natt';
  }

  function message(date, theme) {
    const m = date.getMonth() + 1, d = date.getDate();
    switch (theme) {
      case 'jul':
        if (m === 12 && d < 23) return 'Snart jul!';
        if (m === 12 && d === 23) return 'Lille julaften';
        if (m === 12 && d <= 30) return 'God jul!';
        if (m === 12 && d === 31) return 'Nyttårsaften i dag!';
        if (m === 1 && d <= 6) return 'Godt nytt år!';
        return 'God jul!';
      case 'vinter': return 'Vinterkos';
      case 'paske': return 'God påske!';
      case 'var': return 'Våren er her';
      case 'mai17': return 'Hipp hipp hurra!';
      case 'sommer': return 'God sommer!';
      case 'host': return 'Høstkos';
      default: return '';
    }
  }

  // 0 = full dag, 1 = full natt. Myke overganger morgen og kveld.
  function darkness(date) {
    const h = date.getHours() + date.getMinutes() / 60;
    if (h >= 22 || h < 6) return 1;
    if (h < 8) return 1 - (h - 6) / 2;
    if (h >= 20) return (h - 20) / 2;
    return 0;
  }

  // Nattmodus: "fra"–"til" som HH:MM, kan gå over midnatt (f.eks. 21:00–06:30).
  function parseHM(s) {
    const m = typeof s === 'string' && s.trim().match(/^(\d{1,2})[:.](\d{2})$/);
    if (!m || +m[1] > 23 || +m[2] > 59) return null;
    return +m[1] * 60 + +m[2];
  }
  function isNightTime(date, cfg) {
    const fra = parseHM(cfg && cfg.fra), til = parseHM(cfg && cfg.til);
    if (fra == null || til == null || fra === til) return false;
    const t = date.getHours() * 60 + date.getMinutes();
    return fra < til ? t >= fra && t < til : t >= fra || t < til;
  }

  function isMotifDateActive(date, from, to) {
    if (!date || !from || !to) return true;
    const parse = (s) => {
      const m = typeof s === 'string' && s.match(/^(\d{2})-(\d{2})$/);
      return m ? +m[1] * 100 + +m[2] : null;
    };
    const fra = parse(from), til = parse(to);
    if (fra == null || til == null) return true;
    const idag = (date.getMonth() + 1) * 100 + date.getDate();
    if (from !== to && to === '02-28') {
      const leap = new Date(date.getFullYear(), 1, 29).getMonth() === 1;
      const skuddDag = date.getMonth() === 1 && date.getDate() === 29 && leap;
      return idag >= fra || idag <= til || skuddDag;
    }
    return fra <= til ? idag >= fra && idag <= til : idag >= fra || idag <= til;
  }

  const api = { DAYS, MONTHS, THEMES, easterSunday, themeFor, isoWeek, formatTime,
    formatDate, formatDateLong, greeting, message, darkness, parseHM, isNightTime, isMotifDateActive };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Familieskjerm = api;
})(typeof window !== 'undefined' ? window : globalThis);
