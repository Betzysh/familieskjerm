// Scenemotor: bygger SVG-lag eller videomotiver og blender mykt mellom dem og tider på døgnet.
(function () {
  const A = window.Astro, F = window.Familieskjerm;
  const host = () => document.getElementById('motiver');
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Hvilke mapper hver sesong henter motiver fra (jul og vinter deler motiver).
  const MAPPER = { jul: ['jul', 'vinter'], vinter: ['vinter', 'jul'], paske: ['paaske'], var: ['vaar'], mai17: ['17mai'], sommer: ['sommer'], host: ['host'] };

  // Himmelfarger (topp, midt, horisont) per sesonggruppe og fase.
  const GRUPPE = { jul: 'vinter', vinter: 'vinter', paske: 'vinter', var: 'gronn', mai17: 'gronn', sommer: 'gronn', host: 'host' };
  const HIMMEL = {
    vinter: { morgen: ['#aab9c9', '#e6d3c6', '#efc7a2'], dag: ['#a8bccb', '#d3dde2', '#ece8e0'] },
    gronn: { morgen: ['#a9c4d4', '#ecd9c6', '#f0cfa2'], dag: ['#93b4c9', '#c6dae0', '#eaece2'] },
    host: { morgen: ['#b3b2bd', '#e6cdbb', '#e6b98e'], dag: ['#a9b7bf', '#d6d6cf', '#ebe2d2'] },
    felles: { skumring: ['#22324f', '#655b7a', '#d4995d'], natt: ['#0e1726', '#182540', '#2a3b5a'] },
  };
  const himmelFor = (sesong, fase) => (HIMMEL[GRUPPE[sesong] || 'vinter'][fase] || HIMMEL.felles[fase] || HIMMEL.vinter.dag);

  // Faste stjerner (samme mønster hver gang).
  const STJERNER = (() => {
    let s = '', seed = 7;
    const r = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let i = 0; i < 70; i++) {
      const x = r() * 1600, y = r() * 520, rr = 0.8 + r() * 1.8;
      s += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${rr.toFixed(1)}" fill="#efe9df" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`;
    }
    return s;
  })();

  let liste = [];
  const tekster = new Map();
  let teller = 0, aktiv = null;

  async function init() {
    // Motivlisten er en statisk fil (lages av «npm run motiver» / «npm start»), siden GitHub Pages ikke kan liste mapper.
    const r = await fetch('scenes/motiver.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error('Fant ikke scenes/motiver.json');
    liste = ((await r.json()).motiver || []).map((m) => Object.assign({}, m, {
      type: m.type || 'svg',
      fil: String(m.fil || '').replace(/^\/+/, ''),
      poster: m.poster ? String(m.poster).replace(/^\/+/, '') : '',
    }));
    return liste;
  }
  const alle = () => liste;
  const forSesong = (key, date = null, perioder = {}) => liste.filter((m) => {
    if (!(MAPPER[key] || [key]).includes(m.sesong)) return false;
    if (!date || !m.periode) return true;
    const periode = perioder[m.periode];
    return !!periode && F.isMotifDateActive(date, periode.fra, periode.til);
  });
  const finn = (id) => liste.find((m) => m.id === id);

  function hent(m) {
    if (!tekster.has(m.id)) {
      tekster.set(m.id, fetch(m.fil).then((r) => { if (!r.ok) throw new Error(`Fant ikke ${m.fil}`); return r.text(); })
        .catch((e) => { tekster.delete(m.id); throw e; }));
    }
    return tekster.get(m.id);
  }

  // Gi alle id-er et unikt prefiks, så flere kopier av samme motiv kan ligge i siden samtidig.
  const prefiks = (txt, p) => txt.replace(/\bid="([^"]+)"/g, `id="${p}$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${p}$1)`).replace(/href="#([^"]+)"/g, `href="#${p}$1"`);

  function lag(txt, p, behold) {
    const svg = new DOMParser().parseFromString(prefiks(txt, p), 'image/svg+xml').documentElement;
    if (svg.nodeName !== 'svg') throw new Error('Ugyldig SVG');
    for (const navn of ['himmel', 'land', 'lys']) {
      const g = svg.querySelector(`#${p}${navn}`);
      if (g && navn !== behold) g.remove();
    }
    const t = svg.querySelector('title'); if (t) t.remove();
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    svg.setAttribute('class', 'lag');
    return document.importNode(svg, true);
  }
  const punkt = (s, def) => {
    const m = typeof s === 'string' && s.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
    return m ? [+m[1], +m[2]] : def;
  };
  function kveldsild(rot) {
    const p = (rot.getAttribute('data-kveldsild') || '').split(',').map(Number);
    if (p.length !== 3 || p.some((n) => !Number.isFinite(n))) return null;
    const [x, y, scale] = p;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('transform', `translate(${x} ${y}) scale(${scale})`);
    g.setAttribute('class', 'kveldsild anim');
    g.setAttribute('data-anim', 'kveldsild');
    g.innerHTML = '<circle class="kvelds-glorie" cx="0" cy="-18" r="72" fill="#f0a04a" opacity=".45"/>' +
      '<rect x="-30" y="-4" width="60" height="9" rx="4" fill="#7a4426" transform="rotate(7)"/>' +
      '<rect x="-27" y="-10" width="56" height="8" rx="4" fill="#9a5a34" transform="rotate(-8)"/>' +
      '<g class="flamme f1"><path d="M-24,0 C-30,-24 -10,-34 -14,-58 C5,-40 2,-20 9,-72 C30,-44 33,-14 18,0 Z" fill="#d99a45"/></g>' +
      '<g class="flamme f2"><path d="M-10,0 C-13,-20 4,-27 0,-47 C16,-30 22,-13 13,0 Z" fill="#f3c66f"/></g>' +
      '<g class="anker" data-anker="katt-peis" transform="translate(58 22) scale(.8)" data-fra="70,0"/>';
    return g;
  }

  // Sol eller måne etter fase.
  function himmellegeme(fase, rot, maaneFase) {
    const solPos = { morgen: [1250, 380], dag: [1290, 170], skumring: [1230, 410] }[fase];
    if (solPos) {
      const [x, y] = punkt(rot.getAttribute('data-sol'), solPos);
      const farge = fase === 'dag' ? '#f4e4b8' : fase === 'morgen' ? '#f0c88a' : '#e3a45c';
      const r = fase === 'dag' ? 40 : 52;
      return `<circle cx="${x}" cy="${y}" r="${r * 2.2}" fill="${farge}" opacity=".18"/><circle cx="${x}" cy="${y}" r="${r}" fill="${farge}"/>`;
    }
    const [x, y] = punkt(rot.getAttribute('data-maane'), [1320, 150]);
    const f = maaneFase == null ? 90 : maaneFase;
    return `<g transform="translate(${x} ${y})"><circle r="70" fill="#efe9df" opacity=".06"/><circle r="32" fill="#24314b"/><path d="${A.moonLitPath(f, 32)}" fill="#efe9df"/></g>`;
  }

  // Bygger en ny scene. Returnerer et objekt med ankere og animasjonstyper.
  async function bygg(m, o) {
    if (m.type === 'video') return byggVideo(m, o);
    const txt = await hent(m);
    const n = ++teller, p = `m${n}`;
    const rotInfo = new DOMParser().parseFromString(txt, 'image/svg+xml').documentElement;
    const el = document.createElement('div');
    el.className = `motiv fase-${o.fase} sesong-${o.sesong}` + (o.kveldsmodus ? ' kveldsmodus' : '');
    const [h1, h2, h3] = himmelFor(o.sesong, o.fase);
    el.innerHTML = `<div class="m-himmel" style="background:linear-gradient(180deg, ${h1} 0%, ${h2} 58%, ${h3} 100%)"></div>`;

    const himmel = lag(txt, `${p}h-`, 'himmel');
    const ekstra = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    ekstra.innerHTML = `<g class="stjerner">${STJERNER}</g>${himmellegeme(o.fase, rotInfo, o.maaneFase)}`;
    himmel.insertBefore(ekstra, himmel.querySelector('defs') ? himmel.querySelector('defs').nextSibling : himmel.firstChild);
    const himmelAnkere = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    himmelAnkere.innerHTML = '<g class="anker" data-anker="slede" transform="translate(-440 400)" data-dx="2480" data-dy="-190" data-tid="22"/>' +
      '<g class="anker" data-anker="stjerneskudd" transform="translate(1420 70)" data-dx="-620" data-dy="230" data-tid="1.6"/>' +
      '<g class="anker" data-anker="fyrverkeri" transform="translate(0 0)"/>';
    himmel.appendChild(himmelAnkere);
    el.appendChild(himmel);

    const nl = document.createElement('div');
    nl.className = 'm-nordlys';
    nl.innerHTML = '<div class="nb nb1"></div><div class="nb nb2"></div>';
    el.appendChild(nl);
    el.appendChild(lag(txt, `${p}l-`, 'land'));
    const figurer = document.createElement('div'); figurer.className = 'm-figurer';
    el.appendChild(figurer);
    const skygge = document.createElement('div'); skygge.className = 'm-skygge';
    el.appendChild(skygge);
    const lys = lag(txt, `${p}y-`, 'lys');
    if (o.kveldsmodus) {
      const ild = kveldsild(rotInfo);
      if (ild) lys.appendChild(ild);
    }

    async function byggVideo(m, o) {
      const n = ++teller;
      const el = document.createElement('div');
      el.className = `motiv video-motiv sesong-${o.sesong}`;
      el.dataset.motiv = m.id;
      const poster = document.createElement('img');
      poster.className = 'video-poster';
      poster.alt = '';
      poster.src = m.poster;
      el.appendChild(poster);

      let video = null;
      const fallback = () => {
        if (!video) return;
        video.pause();
        video.hidden = true;
      };
      if (!reduced) {
        video = document.createElement('video');
        video.className = 'motiv-video';
        video.autoplay = true;
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.preload = 'auto';
        video.poster = m.poster;
        video.src = m.fil;
        video.setAttribute('autoplay', '');
        video.setAttribute('muted', '');
        video.setAttribute('loop', '');
        video.setAttribute('playsinline', '');
        video.setAttribute('preload', 'auto');
        video.setAttribute('poster', m.poster);
        video.addEventListener('error', fallback);
        el.appendChild(video);
      }

      const inst = {
        m, el, n, video: true, fase: o.fase, sesong: o.sesong, kveld: !!o.kveldsmodus,
        typer: [], overraskelser: [], ambientPå: 0,
        anker: () => null,
        settAmbient() { this.ambientPå = 0; },
        start() {
          if (!video) return;
          video.hidden = false;
          const p = video.play();
          if (p && typeof p.catch === 'function') p.catch(fallback);
        },
        pause() { if (video) video.pause(); },
        dispose() {
          if (!video) return;
          video.pause();
          video.removeAttribute('src');
          video.load();
        },
      };
      el._motivind = inst;
      return inst;
    }
    el.appendChild(lys);
    const forgrunn = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    forgrunn.setAttribute('viewBox', '0 0 1600 900');
    forgrunn.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    forgrunn.setAttribute('class', 'lag forgrunn');
    forgrunn.innerHTML = '<g class="anker" data-anker="bunn" transform="translate(-300 892)" data-dx="2200" data-tid="22"/>' +
      '<g class="anker" data-anker="bunn-opp" transform="translate(1380 900)" data-fra="0,260"/>';
    el.appendChild(forgrunn);

    // Rolige bakgrunnsanimasjoner (røyk, vinking, lys ...) – i rekkefølgen de står i motivet.
    const typer = [];
    el.querySelectorAll('[data-anim]').forEach((a) => { const t = a.getAttribute('data-anim'); if (!typer.includes(t)) typer.push(t); });
    typer.sort((a, b) => (a === 'kveldsild' ? -1 : 0) - (b === 'kveldsild' ? -1 : 0));

    const ankere = new Map();
    el.querySelectorAll('[data-anker]').forEach((a) => ankere.set(a.getAttribute('data-anker'), a));
    const overraskelser = (rotInfo.getAttribute('data-overraskelser') || '').split(/\s+/).filter(Boolean);

    return {
      m, el, n, fase: o.fase, sesong: o.sesong, kveld: !!o.kveldsmodus, typer, overraskelser,
      anker: (navn) => ankere.get(navn) || null,
      settAmbient(maks) {
        const på = reduced ? [] : typer.slice(0, Math.max(0, maks));
        el.querySelectorAll('[data-anim]').forEach((a) => a.classList.toggle('on', på.includes(a.getAttribute('data-anim'))));
        this.ambientPå = på.length;
      },
      ambientPå: 0,
    };
  }

  // Vis et motiv. Myk overblending fra det forrige.
  let kø = Promise.resolve();
  function vis(m, o) {
    kø = kø.then(async () => {
      const inst = await bygg(m, o);
      inst.settAmbient(o.ambientMaks ?? 2);
      const h = host();
      const gamle = [...h.children];
      gamle.forEach((g) => g._motivind && g._motivind.pause());
      h.appendChild(inst.el);
      const ms = o.straks ? 0 : reduced ? 1200 : (o.blendMs || 2600);
      inst.el.style.transitionDuration = ms + 'ms';
      void inst.el.offsetWidth; // start overgangen
      inst.el.classList.add('synlig');
      aktiv = inst;
      host().parentElement.classList.toggle('video-aktiv', !!inst.video);
      if (inst.start) inst.start();
      if (o.vedBytte) o.vedBytte(inst);
      setTimeout(() => gamle.forEach((g) => { if (g._motivind && g._motivind.dispose) g._motivind.dispose(); g.remove(); }), ms + 300);
      return inst;
    }).catch((e) => { console.error('Motiv:', e); });
    return kø;
  }

  window.Motiver = { init, alle, forSesong, finn, vis, aktiv: () => aktiv, MAPPER, reduced };
})();
