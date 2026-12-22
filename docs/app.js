// Familieskjermen: klokke, motiv, vær, informasjon, kveldsmodus, overraskelser og testmeny.
(function () {
  const F = window.Familieskjerm, A = window.Astro, E = window.Etikett, FX = window.FX, M = window.Motiver, O = window.Overraskelser;
  const $ = (id) => document.getElementById(id);
  const stage = $('stage'), bilde = $('bilde');
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---- Skalering til skjermen (alt er tegnet for 1920x1080) ----
  function fit() {
    const portrett = innerWidth <= 700 && innerHeight > innerWidth;
    const hoyde = portrett ? 2600 : 1080;
    const s = portrett ? innerWidth / 1920 : Math.min(innerWidth / 1920, innerHeight / 1080);
    stage.classList.toggle('portrett', portrett);
    stage.style.transform = portrett
      ? `translate(0, 0) scale(${s})`
      : `translate(${(innerWidth - 1920 * s) / 2}px, ${(innerHeight - 1080 * s) / 2}px) scale(${s})`;
    stage.style.height = `${hoyde}px`;
  }
  addEventListener('resize', fit);
  fit();

  // ---- Testoverstyringer ----
  const STANDARD = { sesong: 'auto', motiv: 'auto', fase: 'auto', vaer: 'auto', natt: 'auto', peis: false, kp: null, offsetMs: 0 };
  const test = Object.assign({}, STANDARD);
  const tidsSone = () => 'Europe/Oslo';
  const nowInstant = () => new Date(Date.now() + test.offsetMs);
  const now = () => window.Kilder.wallClockDate(tidsSone(), nowInstant());
  const isTesting = () => Object.keys(STANDARD).some((k) => test[k] !== STANDARD[k]);

  // ---- Data: config.json fra samme mappe, vær/sol/måne/Kp direkte fra MET og NOAA (cachet i localStorage) ----
  const data = { config: {}, configError: null, fakta: {}, faktaError: null, vaer: null, vaerError: null,
    astro: null, astroError: null, kp: null, kpError: null };
  const lager = (() => { try { const s = window.localStorage; s.getItem('x'); return s; } catch { return null; } })();
  const kilder = window.Kilder.createKilder({ storage: lager, getConfig: () => data.config });
  async function loadConfig() {
    try {
      const r = await fetch('config.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error(`config.json: HTTP ${r.status}`);
      const txt = await r.text();
      try { data.config = JSON.parse(txt) || {}; data.configError = null; }
      catch (e) { data.configError = `config.json er ikke gyldig JSON: ${e.message}`; } // behold forrige gyldige
    } catch (e) { data.configError = e.message; }
  }
  // Én kilde om gangen: feiler den, beholdes forrige verdi (eller linjen skjules), og resten av siden går videre.
  async function load(key, fn) {
    try { data[key] = await fn(); data[key + 'Error'] = data[key] && data[key].feil ? data[key].feil : null; }
    catch (e) { data[key + 'Error'] = (e && e.message) || String(e); if (key === 'vaer') data.vaer = null; }
  }
  const loadWeather = () => Promise.all([load('vaer', kilder.vaer), load('astro', kilder.astro), load('kp', kilder.nordlys)])
    .then(() => { lastEtikett = ''; tick(); }).catch(() => {});
  async function loadFacts() {
    try {
      const r = await fetch('fakta.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error(`fakta.json: HTTP ${r.status}`);
      data.fakta = await r.json();
      data.faktaError = null;
      lastEtikett = '';
      tick();
    } catch (e) { data.faktaError = e.message; }
  }

  const sted = () => Object.assign({ lat: 58.1467, lon: 7.9956 }, data.config.sted || {});
  function metSol(d) {
    const ms = data.astro && data.astro.dato === ymd(d) && data.astro.sol && Date.parse(data.astro.sol.opp);
    return !!ms && Math.abs(ms - new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime()) < 18 * 3600000;
  }
  // Sol for en dato: ekte MET-tider når de gjelder i dag, ellers utregnet.
  function solFor(d) {
    if (metSol(d)) return data.astro.sol;
    const s = A.sunTimes(d, sted().lat, sted().lon);
    return s.opp ? { opp: s.opp.toISOString(), ned: s.ned.toISOString() } : s;
  }
  const kpNow = () => (test.kp != null ? test.kp : data.kp ? data.kp.kpNaa : null);
  function auroraOn(instant, d, sol) {
    const kp = kpNow(), terskel = data.kp ? data.kp.terskel : (data.config.nordlys || {}).kpTerskel || 5;
    if (!A.isAuroraSeason(d) || kp == null || kp < terskel) return false;
    return test.fase !== 'auto' ? test.fase === 'natt' : A.darkForAurora(instant, sol, 0);
  }

  // ---- Kveldsstemning og manuelt fullskjermsbilde ----
  let eveningOn = false, fullPeis = false;

  // ---- Motivvalg og rotasjon ----
  let motiv = null, motivSesong = null, nesteBytte = 0, sisteNokkel = '';
  function velgMotiv(sesong, unngå, d) {
    const liste = M.forSesong(sesong, d, data.config.motivPerioder || {});
    if (!liste.length) return null;
    if (test.motiv !== 'auto') return M.finn(test.motiv) || liste[0];
    const valg = liste.filter((m) => m.id !== unngå);
    return (valg.length ? valg : liste)[Math.floor(Math.random() * (valg.length || liste.length))];
  }
  const intervallMs = () => Math.max(1, Number(data.config.motivIntervallMinutter) || 60) * 60000;

  // ---- Animasjonsbudsjett: maks 3 samtidig utenom snø/regn ----
  let feiring = null, nordlysPa = false;
  const opptatt = () => (feiring ? 1 : 0) + (nordlysPa ? 1 : 0);
  function oppdaterAmbient() {
    const inst = M.aktiv();
    if (inst) inst.settAmbient(Math.min(2, Math.max(0, 3 - opptatt() - O.antall())));
  }
  O.onEndring(oppdaterAmbient);

  function oppdaterScene(d, sesong, fase) {
    if (!M.alle().length) return;
    const tving = test.motiv !== 'auto' && (!motiv || motiv.id !== test.motiv);
    const periode = motiv && motiv.periode && (data.config.motivPerioder || {})[motiv.periode];
    const uteAvDato = test.motiv === 'auto' && motiv && motiv.periode && (!periode || !F.isMotifDateActive(d, periode.fra, periode.til));
    if (!motiv || sesong !== motivSesong || tving || uteAvDato || (test.motiv === 'auto' && Date.now() >= nesteBytte)) {
      const nytt = velgMotiv(sesong, motiv && motiv.id, d);
      if (nytt) { motiv = nytt; motivSesong = sesong; nesteBytte = Date.now() + intervallMs(); }
    }
    if (!motiv) return;
    const vis = fullPeis ? M.finn('natt/peis') || motiv : motiv;
    const maaneFase = data.astro && data.astro.maane ? data.astro.maane.fase : null;
    const nokkel = [vis.id, fase, sesong, eveningOn, fullPeis, maaneFase == null ? '' : Math.round(maaneFase / 10)].join('|');
    if (nokkel === sisteNokkel) return;
    const forste = !sisteNokkel;
    sisteNokkel = nokkel;
    O.stoppAlle();
    M.vis(vis, { fase, sesong, kveldsmodus: eveningOn, fullPeis, maaneFase, straks: forste, blendMs: 2600,
      ambientMaks: Math.min(2, 3 - opptatt()), vedBytte: () => {
        oppdaterAmbient();
        fyllOverraskelser();
        showStatus();
      } });
  }

  // ---- Klokke og etikett ----
  function fitLine(el) {
    el.style.fontSize = ''; el.style.letterSpacing = '';
    let size = parseFloat(getComputedStyle(el).fontSize), n = 0;
    while (el.scrollWidth > el.clientWidth + 1 && size > 12 && n++ < 30) { size -= 1; el.style.fontSize = size + 'px'; }
  }
  function settLinje(id, tekst, cls, fit = true) {
    const el = $(id);
    if (el.textContent === tekst && (!cls || el.classList.contains(cls))) return;
    el.textContent = tekst;
    el.classList.toggle('fest', cls === 'fest');
    el.hidden = !tekst;
    if (fit) fitLine(el);
  }
  let lastEtikett = '';
  function renderEtikett(d, sesong, sol, aurora) {
    const v = E.vaerOgNatur({ vaer: data.vaer, astro: { sol, maane: data.astro && data.astro.maane }, kp: kpNow(), now: d,
      auroraOn: aurora, vaerFeil: !!data.vaerError, sted: sted() });
    const h = E.familie({ now: d, config: data.config, advent: window.AdventTV.status });
    const fakta = window.Fakta.dagens(d, data.fakta, sesong);
    const nokkel = JSON.stringify([v, h, fakta, d.getMonth(), d.getDate()]);
    if (nokkel !== lastEtikett) {
      lastEtikett = nokkel;
      settLinje('vaer-temp', v.temperatur, '', false);
      settLinje('vaer-beskrivelse', v.beskrivelse || v.hoved, '', false);
      $('vaer-hoved').hidden = !(v.temperatur || v.beskrivelse || v.hoved);
      const solbue = $('solbue');
      solbue.hidden = v.dagslysProsent == null;
      if (v.dagslysProsent != null) {
        const t = v.dagslysProsent / 100, x = 10 + 240 * t, y = 29 - 88 * t * (1 - t);
        $('solbue-prikk').setAttribute('cx', x.toFixed(2));
        $('solbue-prikk').setAttribute('cy', y.toFixed(2));
        $('solbue-sol').setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
        solbue.setAttribute('aria-label', `Dagens lys: ${Math.round(v.dagslysProsent)} prosent gjennomført`);
      }
      ['nedbor', 'sol', 'dagslys', 'endring', 'maane', 'nordlys'].forEach((id, i) => settLinje(`vaer-${id}`, v.linjer[i]));
      settLinje('familie-bursdag', h.bursdag, h.bursdagIDag ? 'fest' : '');
      settLinje('familie-ferie', h.ferie);
      settLinje('familie-merkedag', h.merkedag);
      settLinje('familie-advent', h.advent);
      settLinje('dagens-fakta', fakta, '', false);
      const apne = $('advent-apne');
      apne.hidden = !(d.getMonth() === 11 && d.getDate() <= 24 && h.adventAktiv);
      $('advent-apne-tekst').textContent = h.adventDagApnet ? 'Se dagens luke igjen' : 'Åpne dagens luke';
    }
    return h.feiring;
  }

  // ---- Feiring: flaggranke og litt konfetti i motivet ----
  (function lagFlaggranke() {
    const n = 26, pts = [];
    let s = '<g class="svai"><path d="M-10,8 Q736,90 1482,8" stroke="#2b2723" stroke-width="1.6" fill="none"/>';
    for (let i = 1; i < n; i++) {
      const t = i / n, x = -10 + 1492 * t, y = 8 + (1 - Math.pow(2 * t - 1, 2)) * 41;
      pts.push(x);
      s += `<path d="M${(x - 14).toFixed(1)},${y.toFixed(1)} h28 l-14,34 Z" fill="${['#9b3b2e', '#f2eee6', '#2e4466'][i % 3]}"/>`;
    }
    $('flaggranke').innerHTML = s + '</g>';
  })();
  let feiringNokkel = null, sisteKonfetti = 0;
  function settFeiring(f) {
    const aktiv = f || null;
    const nokkel = aktiv ? aktiv.nokkel : null;
    if (nokkel !== feiringNokkel) {
      feiringNokkel = nokkel; feiring = aktiv;
      $('flaggranke').classList.toggle('pa', !!aktiv);
      if (aktiv) { FX.konfetti.burst(80); sisteKonfetti = Date.now(); }
      oppdaterAmbient();
    } else if (aktiv && Date.now() - sisteKonfetti > 10 * 60000) { FX.konfetti.burst(60); sisteKonfetti = Date.now(); }
  }

  // ---- Nedbør fra Yr (eller testmenyen) ----
  let stormTil = 0;
  function nedbor() {
    if (test.vaer === 'opphold') return null;
    if (test.vaer === 'sno') return { type: 'snow', strength: 2 };
    if (test.vaer === 'regn') return { type: 'rain', strength: 2 };
    const v = data.vaer;
    return v && v.naa && v.naa.nedbor ? { type: v.naa.nedbor, strength: v.naa.styrke || 2 } : null;
  }

  // ---- Hovedløkka (hvert sekund) ----
  let sistMinutt = -1;
  function tick() {
    const instant = nowInstant(), d = now();
    const sesong = test.sesong === 'auto' ? F.themeFor(d) : test.sesong;
    stage.dataset.sesong = sesong;
    const sol = solFor(d);

    const kveld = test.natt === 'on' || (test.natt === 'auto' && F.isNightTime(d, data.config.nattmodus));
    const peis = !!test.peis || test.motiv === 'natt/peis';
    if (kveld !== eveningOn || peis !== fullPeis) {
      eveningOn = kveld;
      fullPeis = peis;
      stage.classList.toggle('kveld', eveningOn);
      stage.classList.toggle('peis', fullPeis);
      FX.setPaused(fullPeis);
      if (fullPeis) O.stoppAlle();
    }
    const fase = fullPeis ? 'natt' : test.fase !== 'auto' ? test.fase : A.dayPhase(instant, sol, d);
    oppdaterScene(d, sesong, fase);

    FX.setLysHimmel(fase === 'dag' || fase === 'morgen');
    bilde.classList.toggle('blekk-mork', fase === 'dag' || fase === 'morgen');
    bilde.classList.toggle('blekk-lys', !(fase === 'dag' || fase === 'morgen'));
    const t = F.formatTime(d);
    if ($('tid').textContent !== t) $('tid').textContent = t;
    const dato = `${F.DAYS[d.getDay()]} ${d.getDate()}. ${F.MONTHS[d.getMonth()]} · uke ${F.isoWeek(d)}`;
    if ($('dato').textContent !== dato) $('dato').textContent = dato;

    const aurora = auroraOn(instant, d, sol) && !fullPeis;
    if (aurora !== nordlysPa || Date.now() < nordlysBlinkTil) {
      nordlysPa = aurora || Date.now() < nordlysBlinkTil;
      stage.classList.toggle('nordlys-pa', nordlysPa);
      oppdaterAmbient();
    }

    if (Date.now() >= stormTil) {
      const pr = fullPeis ? null : nedbor();
      FX.particles.set(pr ? pr.type : null, pr ? pr.strength : 2);
    }

    settFeiring(renderEtikett(d, sesong, sol, aurora));
    if (d.getMinutes() !== sistMinutt) { sistMinutt = d.getMinutes(); showStatus(); }
    $('test-badge').hidden = !isTesting();
  }

  // ---- Overraskelser ----
  const ctx = () => {
    const d = now();
    const c = data.config.overraskelser || {};
    const inst = M.aktiv();
    return {
      inst, sesong: inst ? inst.sesong : null, fase: inst ? inst.fase : null, kveld: eveningOn,
      nyttaar: (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() >= 17) || (d.getMonth() === 0 && d.getDate() === 1 && d.getHours() < 2),
      blokkert: fullPeis || window.AdventTV.isActive() || !inst || inst.video || inst.m.sesong === 'natt',
      ledige: Math.max(0, 3 - opptatt() - Math.min(2, inst ? inst.typer.length : 0)) || 1,
      minMin: c.minMinutter, maksMin: c.maksMinutter,
    };
  };
  // Tvungen overraskelse (testmeny/adventsluke): gjør plass hvis tre animasjoner allerede går.
  function overrask(id) {
    const c = ctx();
    if (!c.inst || c.inst.video) return 0;
    let ids = id && id !== 'tilfeldig' ? [id] : O.mulige(c.inst, c);
    if (!ids.length) ids = O.mulige(c.inst, c, { alle: true });
    if (!ids.length) return 0;
    const valgt = ids[Math.floor(Math.random() * ids.length)];
    while (O.antall() >= Math.max(1, 3 - opptatt())) O.stoppAlle();
    return O.spill(valgt, c.inst);
  }

  // ---- Adventskalender ----
  let nordlysBlinkTil = 0;
  window.AdventTV.init({
    today: () => ymd(now()),
    blocked: () => fullPeis || !$('test-menu').hidden,
    play: (navn) => {
      const n = String(navn || '').toLowerCase().replace('ø', 'o');
      if (n === 'nordlys') { nordlysBlinkTil = Date.now() + 20000; tick(); return 20000; }
      if (n === 'snostorm') { stormTil = Date.now() + 15000; FX.particles.set('snow', 4); return 15000; }
      const id = { nisse: 'slede', fyrverkeri: 'fyrverkeri', 'brøytebil': 'broytebil', broytebil: 'broytebil', 'snømann': 'snomann', snomann: 'snomann' }[n] || n;
      return overrask(O.DEFS[id] ? id : 'tilfeldig') || 8000;
    },
  });

  // ---- Skjult testmeny (T) ----
  const menu = $('test-menu');
  const toLocalInput = (d) => `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const klokke = (ms) => { const d = window.Kilder.wallClockDate(tidsSone(), new Date(ms)); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  function fyllMotiver() {
    const ses = $('t-sesong').value === 'auto' ? F.themeFor(now()) : $('t-sesong').value;
    const valgt = test.motiv;
    $('t-motiv').innerHTML = '<option value="auto">Automatisk (bytter selv)</option>' +
      M.forSesong(ses).map((m) => `<option value="${esc(m.id)}">${esc(m.navn)}</option>`).join('') +
      (M.finn('natt/peis') ? '<option value="natt/peis">Peisen (manuelt fullskjermsbilde)</option>' : '');
    $('t-motiv').value = [...$('t-motiv').options].some((o) => o.value === valgt) ? valgt : 'auto';
  }
  function fyllOverraskelser() {
    const c = ctx();
    const ids = c.inst ? O.mulige(c.inst, c, { alle: true }) : [];
    if (!ids.includes('fyrverkeri')) ids.push('fyrverkeri');
    if (!ids.includes('snomann')) ids.push('snomann');
    const v = $('t-hvem').value;
    $('t-hvem').innerHTML = '<option value="tilfeldig">Tilfeldig overraskelse</option>' + ids.map((id) => `<option value="${id}">${esc(O.DEFS[id].navn)}</option>`).join('');
    $('t-hvem').value = [...$('t-hvem').options].some((o) => o.value === v) ? v : 'tilfeldig';
  }
  function showStatus() {
    if (menu.hidden) return;
    const N = window.Nedtelling, d = now(), lines = [];
    const bad = (t) => `<span class="bad">${esc(t)}</span>`;
    const cfgErr = (data.configError ? [data.configError] : []).concat(N.readConfig(data.config).errors);
    const items = N.readConfig(data.config).items;
    const nm = data.config.nattmodus || {};
    lines.push(cfgErr.length ? bad(`config.json: ${cfgErr.join('; ')}`)
      : `config.json: ${items.filter((i) => i.kind === 'bursdag').length} bursdager, ${items.filter((i) => i.kind === 'ferie').length} ferier, kveldsmodus ${nm.fra || '–'}–${nm.til || '–'}, nytt motiv hvert ${Math.round(intervallMs() / 60000)}. minutt.`);
    const inst = M.aktiv();
    lines.push(inst ? `Motiv: ${esc(inst.m.navn)} (${esc(inst.m.id)}), ${inst.fase}, bakgrunnsanimasjoner: ${inst.ambientPå} av ${inst.typer.length} (${inst.typer.join(', ') || 'ingen'}), overraskelser nå: ${O.antall()}.` : bad('Motiv: ingen lastet (sjekk scenes/motiver.json)'));
    const sol = solFor(d);
    lines.push(`Sol: ${sol.opp ? klokke(Date.parse(sol.opp)) : '–'}–${sol.ned ? klokke(Date.parse(sol.ned)) : '–'} ${metSol(d) ? '(MET)' : '(utregnet)'} · fase etter solen: ${A.dayPhase(nowInstant(), sol, d)}.`);
    const feil = (k) => (data[k + 'Error'] ? ' ' + bad(data[k + 'Error']) : '');
    lines.push(data.vaer ? `Vær (MET): hentet ${klokke(Date.parse(data.vaer.hentet))}${data.vaer.gammel ? ' – viser siste lagrede svar' : ''}, ${esc(data.vaer.naa.symbol)}.${feil('vaer')}` : data.vaerError ? bad(`Vær: ${data.vaerError} – linjen er skjult`) : 'Vær: venter …');
    lines.push(data.astro ? `Sol/måne (MET Sunrise): ${data.astro.gammel ? 'siste lagrede svar' : 'ok'}.${feil('astro')}` : data.astroError ? bad(`Sol/måne: ${data.astroError} – bruker utregnede soltider`) : 'Sol/måne: venter …');
    lines.push(data.kp ? `Kp (NOAA): nå ${data.kp.kpNaa ?? '–'}, maks neste 12 t ${data.kp.kpMaks12t ?? '–'}, terskel ${data.kp.terskel}${data.kp.gammel ? ', siste lagrede svar' : ''}.${feil('kp')}` : data.kpError ? bad(`Kp: ${data.kpError}`) : 'Kp: venter …');
    lines.push(`Neste automatiske omlasting: ${new Date(nesteOmlasting).toLocaleString('nb-NO', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}.`);
    lines.push(`Kveldsmodus: ${eveningOn ? 'på' : 'av'} (${tidsSone()}). Fullskjerms peis: ${fullPeis ? 'på (manuelt)' : 'av'}.`);
    if (data.faktaError) lines.push(bad(`fakta.json: ${data.faktaError} – faktakolonnen er skjult`));
    const adv = window.AdventTV.status;
    if (adv) lines.push(adv.feil ? bad(adv.feil) : `Adventskalender: ${adv.aktiv ? `${adv.apnet.length} av ${adv.maks} luker åpnet` : 'ikke aktiv (bare i desember)'}.`);
    if (M.reduced) lines.push('Nettleseren ber om redusert bevegelse – animasjonene er dempet.');
    $('t-status').innerHTML = lines.join('<br>');
  }
  function openMenu() {
    for (const k of ['sesong', 'fase', 'vaer', 'natt']) $(`t-${k}`).value = test[k];
    $('t-kp').value = test.kp ?? '';
    $('t-peis').checked = test.peis;
    $('t-usetime').checked = test.offsetMs !== 0;
    $('t-time').value = toLocalInput(now());
    fyllMotiver(); fyllOverraskelser();
    menu.hidden = false;
    document.body.classList.add('menu-open');
    loadConfig().then(showStatus); showStatus();
    $('t-sesong').focus();
  }
  function closeMenu() { menu.hidden = true; document.body.classList.remove('menu-open'); }
  function afterChange() { sisteNokkel = ''; lastEtikett = ''; tick(); window.AdventTV.refresh(); fyllOverraskelser(); showStatus(); }

  $('t-sesong').addEventListener('change', fyllMotiver);
  $('t-apply').addEventListener('click', () => {
    for (const k of ['sesong', 'motiv', 'fase', 'vaer', 'natt']) test[k] = $(`t-${k}`).value;
    test.peis = $('t-peis').checked;
    const kp = $('t-kp').value.trim();
    test.kp = kp === '' ? null : Math.max(0, Math.min(9, Number(kp)));
    test.offsetMs = $('t-usetime').checked && $('t-time').value ? window.Kilder.epochFromInput($('t-time').value, tidsSone()) - Date.now() : 0;
    afterChange();
  });
  $('t-time').addEventListener('input', () => { $('t-usetime').checked = true; });
  $('t-reset').addEventListener('click', () => { Object.assign(test, STANDARD); motiv = null; openMenu(); afterChange(); });
  $('t-neste').addEventListener('click', () => { test.motiv = 'auto'; $('t-motiv').value = 'auto'; nesteBytte = 0; afterChange(); });
  $('t-overrask').addEventListener('click', () => { overrask($('t-hvem').value); setTimeout(showStatus, 200); });
  $('advent-apne').addEventListener('click', () => window.AdventTV.openCalendar());
  function simulerKlokke(hm) {
    const d = now();
    $('t-time').value = `${ymd(d)}T${hm}`;
    $('t-usetime').checked = true;
    test.offsetMs = window.Kilder.epochFromInput($('t-time').value, tidsSone()) - Date.now();
    afterChange();
  }
  $('t-1759').addEventListener('click', () => simulerKlokke('17:59'));
  $('t-1800').addEventListener('click', () => simulerKlokke('18:00'));
  $('t-0630').addEventListener('click', () => simulerKlokke('06:30'));
  function simulerJuletorgGrense(dato, hm, visVideo) {
    const aar = now().getFullYear();
    test.sesong = 'jul';
    test.motiv = visVideo ? 'media/juletorg' : 'auto';
    $('t-sesong').value = 'jul';
    fyllMotiver();
    $('t-motiv').value = test.motiv;
    $('t-time').value = `${aar}-${dato}T${hm}`;
    $('t-usetime').checked = true;
    test.offsetMs = window.Kilder.epochFromInput($('t-time').value, tidsSone()) - Date.now();
    afterChange();
  }
  $('t-juletorg-slutt').addEventListener('click', () => simulerJuletorgGrense('12-26', '23:59', true));
  $('t-juletorg-ut').addEventListener('click', () => simulerJuletorgGrense('12-27', '00:00', false));

  addEventListener('keydown', (e) => {
    const inField = /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName);
    if (!menu.hidden) {
      if (e.key === 'Escape' || ((e.key === 't' || e.key === 'T') && !inField)) closeMenu();
      return;
    }
    if ((e.key === 't' || e.key === 'T') && !e.ctrlKey && !e.metaKey && !e.altKey) { openMenu(); return; }
    if (fullPeis) return;
    if (window.AdventTV.onKey(e)) e.preventDefault();
  });

  // ---- Daglig omlasting kl. 04:00, så nye endringer på GitHub Pages kommer fram på TV-en ----
  // Bruker ekte klokke (ikke testklokken) og sjekkes hvert sekund, så det virker også etter at TV-en har sovet.
  function nesteKl4(fra) {
    const d = new Date(fra); d.setHours(4, 0, 0, 0);
    if (d.getTime() <= fra) d.setDate(d.getDate() + 1);
    return d.getTime() + Math.floor(Math.random() * 5 * 60000); // + 0–5 min
  }
  const nesteOmlasting = nesteKl4(Date.now());
  function sjekkOmlasting() {
    if (Date.now() < nesteOmlasting) return;
    if (!navigator.onLine && navigator.onLine !== undefined) return; // vent til nettet er tilbake
    location.reload();
  }

  // ---- Oppstart ----
  // Ingenting her får stoppe resten: hver del fanger sine egne feil.
  const startMotiver = () => M.init().then(() => { sisteNokkel = ''; tick(); })
    .catch((e) => { console.error(e); setTimeout(startMotiver, 5 * 60000); });
  startMotiver();
  loadConfig().then(() => { tick(); O.start({ ctx }); loadWeather(); loadFacts(); });
  setInterval(loadConfig, 5 * 60000);
  setInterval(loadWeather, 30 * 60000); // cachen avgjør om det faktisk blir et nytt kall
  setInterval(() => { try { tick(); } catch (e) { console.error(e); } sjekkOmlasting(); }, 1000);
  tick();
})();
