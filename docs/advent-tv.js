// Adventskalender på TV-en: piltaster + OK (Enter), Tilbake/Esc lukker.
// Åpnede luker lagres i localStorage på denne TV-en/nettleseren (se advent.js).
(function () {
  const $ = (id) => document.getElementById(id);
  const TYPE = { vits: 'Vits', oppgave: 'Oppgave', animasjon: 'Animasjon', tom: 'Tom luke' };
  let opts, status = null, focus = 1, idleTimer = null, viewTimer = null, svarTimer = null;

  const isOpen = () => !$('advent').hidden;
  const viewOpen = () => !$('luke-view').hidden;

  let adv = null, luker = { luker: {}, feil: null };
  async function lastLuker() {
    try {
      const r = await fetch('luker.json', { cache: 'no-cache' });
      if (!r.ok) throw new Error(`luker.json: HTTP ${r.status}`);
      luker = { luker: await r.json(), feil: null };
    } catch (e) {
      luker = { luker: luker.luker, feil: /JSON/i.test(e.message) || e instanceof SyntaxError ? `luker.json er ikke gyldig JSON: ${e.message}` : e.message };
    }
  }
  function refresh() {
    try { status = adv.status(opts.today()); } catch { /* beholder forrige status */ }
    syncOpenButton();
    render();
  }
  function syncOpenButton() {
    const button = $('advent-apne');
    if (!button || !status) return;
    const synlig = status.aktiv && status.dag <= 24;
    button.hidden = !synlig;
    const dag = $('advent-dag');
    if (dag) dag.textContent = status.dag || '';
    $('advent-apne-tekst').textContent = status.apnet.includes(status.maks) ? 'Se dagens luke igjen' : 'Åpne dagens luke';
  }

  function render() {
    const s = status;
    if (!isOpen() || !s) return;
    const grid = $('advent-grid');
    if (!grid.children.length) {
      grid.innerHTML = Array.from({ length: 24 }, (_, i) => `<button type="button" class="door" data-nr="${i + 1}" aria-label="Luke ${i + 1}">${i + 1}</button>`).join('');
    }
    for (const el of grid.children) {
      const n = Number(el.dataset.nr);
      el.className = 'door' + (n > s.maks ? ' locked' : '') + (s.apnet.includes(n) ? ' opened' : '') +
        (n === s.maks && s.dag <= 24 ? ' today' : '') + (n === focus ? ' focus' : '');
      el.setAttribute('aria-label', `Luke ${n}${n > s.maks ? ', låst til ' + n + '. desember' : s.apnet.includes(n) ? ', allerede åpnet' : ''}`);
    }
  }

  function openCalendar() {
    if (!status || !status.aktiv) return false;
    focus = Math.max(1, Math.min(24, status.maks || 1));
    $('advent').hidden = false;
    document.body.classList.add('advent-open');
    $('advent-msg').textContent = '';
    render(); bumpIdle(); refresh();
    const current = $('advent-grid').querySelector(`[data-nr="${focus}"]`);
    if (current) current.focus();
    return true;
  }
  function closeCalendar() {
    closeView();
    $('advent').hidden = true;
    document.body.classList.remove('advent-open');
    clearTimeout(idleTimer); render();
    const opener = $('advent-apne');
    if (opener && !opener.hidden) opener.focus();
  }
  function bumpIdle() { clearTimeout(idleTimer); idleTimer = setTimeout(() => { closeView(); closeCalendar(); }, 90000); }

  function move(dx, dy) {
    const col = (focus - 1) % 6, row = Math.floor((focus - 1) / 6);
    const c = Math.max(0, Math.min(5, col + dx)), r = Math.max(0, Math.min(3, row + dy));
    focus = r * 6 + c + 1;
    $('advent-msg').textContent = '';
    render();
  }

  async function openDoor(n) {
    const el = document.querySelector(`.door[data-nr="${n}"]`);
    if (n > status.maks) {
      if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
      $('advent-msg').textContent = `Luke ${n} kan åpnes ${n}. desember – ikke jukse!`;
      return;
    }
    const r = adv.open(opts.today(), n);
    if (!r.ok) { $('advent-msg').textContent = r.feil || 'Kunne ikke åpne luka'; return; }
    if (el && r.ny) { el.classList.add('swing'); await new Promise((res) => setTimeout(res, 700)); }
    showLuke(n, r.innhold);
    refresh();
  }

  function showLuke(n, innhold) {
    clearTimeout(viewTimer); clearTimeout(svarTimer);
    const v = $('luke-view');
    $('lv-nr').textContent = `Luke ${n}`;
    $('lv-type').textContent = TYPE[innhold.type] || '';
    $('lv-text').textContent = innhold.tekst || '';
    const svar = $('lv-svar');
    svar.hidden = true; svar.textContent = innhold.svar || '';
    $('lv-hint').textContent = innhold.svar ? 'Trykk OK for svaret' : 'Trykk OK eller Tilbake for å lukke';
    let ms = 60000;
    if (innhold.type === 'animasjon') {
      $('advent').hidden = true; // la animasjonen synes
      v.classList.add('banner');
      ms = Math.max(12000, opts.play(innhold.animasjon) + 2000);
    } else {
      v.classList.remove('banner');
      if (innhold.svar) svarTimer = setTimeout(() => { svar.hidden = false; $('lv-hint').textContent = 'Trykk OK for å lukke'; }, 12000);
    }
    v.hidden = false;
    viewTimer = setTimeout(closeView, ms);
  }
  function closeView() {
    clearTimeout(viewTimer); clearTimeout(svarTimer);
    $('luke-view').hidden = true;
    render();
  }

  // Returnerer true hvis tasten ble brukt av kalenderen.
  function onKey(e) {
    const k = e.key;
    if (viewOpen()) {
      if (k === 'Enter' || k === ' ') {
        const svar = $('lv-svar');
        if (svar.hidden && svar.textContent) { svar.hidden = false; $('lv-hint').textContent = 'Trykk OK for å lukke'; }
        else closeView();
        return true;
      }
      if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || k === 'BrowserBack') { closeView(); return true; }
      if (k.startsWith('Arrow')) { closeView(); if (isOpen()) return onKey(e); return true; }
      return false;
    }
    if (isOpen()) {
      bumpIdle();
      if (k === 'ArrowLeft') move(-1, 0); else if (k === 'ArrowRight') move(1, 0);
      else if (k === 'ArrowUp') move(0, -1); else if (k === 'ArrowDown') move(0, 1);
      else if (k === 'Enter' || k === ' ') openDoor(focus);
      else if (k === 'Escape' || k === 'Backspace' || k === 'GoBack' || k === 'BrowserBack') closeCalendar();
      else return false;
      return true;
    }
    if (k.startsWith('Arrow') || k === 'Enter') return openCalendar();
    return false;
  }

  function init(o) {
    opts = o;
    adv = window.Advent.createAdvent({ storage: (() => { try { return window.localStorage; } catch { return null; } })(), getLuker: () => luker });
    refresh();
    $('advent-lukk').addEventListener('click', closeCalendar);
    $('luke-lukk').addEventListener('click', closeCalendar);
    $('advent-grid').addEventListener('click', (e) => {
      const door = e.target.closest('.door');
      if (door) { focus = Number(door.dataset.nr); openDoor(focus); }
    });
    lastLuker().then(refresh);
    setInterval(() => lastLuker().then(refresh), 60 * 60000); // nye luker.json kommer fram innen en time
    setInterval(refresh, 60000); // ny dato ved midnatt
  }

  window.AdventTV = { init, onKey, refresh, openCalendar, closeCalendar, openDoor, isActive: () => isOpen() || viewOpen(), get status() { return status; } };
})();
