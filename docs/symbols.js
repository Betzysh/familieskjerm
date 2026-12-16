// MET-værsymboler (symbol_code) → norsk tekst, nedbørstype og et enkelt SVG-ikon.
(function (root) {
  function describe(code) {
    const c = String(code || '');
    const natt = /_night$/.test(c) || /_polartwilight$/.test(c);
    let base = c.replace(/_(day|night|polartwilight)$/, '');
    const torden = base.includes('andthunder');
    base = base.replace('andthunder', '');
    let styrke = 2;
    if (base.startsWith('light')) { styrke = 1; base = base.slice(5); }
    else if (base.startsWith('heavy')) { styrke = 3; base = base.slice(5); }
    const byger = base.endsWith('showers');
    const kind = base.replace('showers', '');
    const nedbor = ['rain', 'sleet', 'snow'].includes(kind) ? kind : null;
    const ord = { rain: 'regn', sleet: 'sludd', snow: 'snø' };
    let tekst, himmel;
    if (nedbor) {
      tekst = byger
        ? ({ 1: 'lette ', 2: '', 3: 'kraftige ' }[styrke]) + ({ rain: 'regnbyger', sleet: 'sluddbyger', snow: 'snøbyger' }[nedbor])
        : ({ 1: 'lett ', 2: '', 3: 'kraftig ' }[styrke]) + ord[nedbor];
      himmel = byger ? 'partly' : 'cloudy';
    } else {
      ({ tekst, himmel } = ({
        clearsky: { tekst: 'klarvær', himmel: 'clear' }, fair: { tekst: 'lettskyet', himmel: 'fair' },
        partlycloudy: { tekst: 'delvis skyet', himmel: 'partly' }, cloudy: { tekst: 'skyet', himmel: 'cloudy' },
        fog: { tekst: 'tåke', himmel: 'fog' },
      }[base] || { tekst: '', himmel: 'cloudy' }));
    }
    if (torden) tekst += ' og torden';
    tekst = tekst.charAt(0).toUpperCase() + tekst.slice(1);
    return { tekst, nedbor, styrke: nedbor ? styrke : 0, torden, himmel, natt };
  }

  function icon(code) {
    const d = describe(code);
    const parts = [];
    const sun = '<g><g stroke="#ffc928" stroke-width="5" stroke-linecap="round">' +
      [0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
        const r = (a * Math.PI) / 180;
        return `<line x1="${32 + Math.cos(r) * 21}" y1="${32 + Math.sin(r) * 21}" x2="${32 + Math.cos(r) * 28}" y2="${32 + Math.sin(r) * 28}"/>`;
      }).join('') + '</g><circle cx="32" cy="32" r="15" fill="#ffd23f"/></g>';
    const moon = '<path d="M40 10 A22 22 0 1 0 54 44 A17 17 0 1 1 40 10 Z" fill="#f3f0c8"/>';
    const cloud = (x, y, s, fill) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M14 46 H52 A12 12 0 0 0 52 22 A17 17 0 0 0 20 20 A13 13 0 0 0 14 46 Z" fill="${fill}" stroke="rgba(0,0,0,.15)" stroke-width="1.5"/></g>`;
    const celestial = d.natt ? moon : sun;
    if (d.himmel === 'clear') parts.push(celestial);
    else if (d.himmel === 'fair') parts.push(celestial, cloud(28, 36, 0.6, '#f4f6fa'));
    else if (d.himmel === 'partly') parts.push(`<g transform="translate(-8 -10) scale(.85)">${celestial}</g>`, cloud(10, 14, 0.95, '#eef1f6'));
    else if (d.himmel === 'cloudy') parts.push(cloud(4, 6, 1.05, d.nedbor || d.torden ? '#c5ccd8' : '#eef1f6'));
    else if (d.himmel === 'fog') parts.push(cloud(4, 0, 1, '#dfe3ea'), '<g stroke="#dfe3ea" stroke-width="5" stroke-linecap="round"><line x1="8" y1="56" x2="56" y2="56"/><line x1="14" y1="64" x2="50" y2="64"/></g>');
    const xs = d.styrke === 1 ? [30] : d.styrke === 2 ? [22, 38] : [16, 30, 44];
    const drop = (x) => `<line x1="${x + 3}" y1="58" x2="${x - 2}" y2="70" stroke="#4fb3ff" stroke-width="5" stroke-linecap="round"/>`;
    const flake = (x) => `<g stroke="#fff" stroke-width="3" stroke-linecap="round" transform="translate(${x} 64)"><line x1="-6" y1="0" x2="6" y2="0"/><line x1="-3" y1="-5" x2="3" y2="5"/><line x1="-3" y1="5" x2="3" y2="-5"/></g>`;
    if (d.nedbor === 'rain') parts.push(xs.map(drop).join(''));
    if (d.nedbor === 'snow') parts.push(xs.map(flake).join(''));
    if (d.nedbor === 'sleet') parts.push(xs.map((x, i) => (i % 2 ? flake(x) : drop(x))).join(''));
    if (d.torden) parts.push('<path d="M36 44 L26 60 H34 L28 74 L44 54 H36 L42 44 Z" fill="#ffd23f" stroke="#c79100" stroke-width="1.5"/>');
    return `<svg viewBox="-4 -4 72 82" xmlns="http://www.w3.org/2000/svg">${parts.join('')}</svg>`;
  }

  const api = { describe, icon };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Vaersymboler = api;
})(typeof window !== 'undefined' ? window : globalThis);
