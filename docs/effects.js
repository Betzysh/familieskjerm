// Nedbør (fin, diskret snø / regn / sludd) og et lite konfettidryss – tegnet på ett lerret over bildet.
// Løkka går bare når det faktisk er noe å tegne, så TV-en hviler ellers.
(function () {
  const cv = document.getElementById('partikler');
  const ctx = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const ANTALL = { snow: [0, 45, 80, 140, 260], rain: [0, 70, 130, 210, 300], sleet: [0, 60, 110, 170, 240] };
  const KONFETTI = ['#9b3b2e', '#efe9df', '#2e4466', '#d99a45', '#97a68c'];

  let mode = null, strength = 2, list = [], konfetti = [], running = false, last = 0, paused = false, kant = true;

  function lag(kind, top) {
    const p = { kind, x: rnd(-40, W + 40), y: top ? rnd(-60, -6) : rnd(0, H), phase: rnd(0, 6.3) };
    if (kind === 'snow') { p.r = rnd(1.4, 3.4); p.vy = 22 + p.r * 14 + (strength - 2) * 14; p.sway = rnd(6, 22); p.a = rnd(0.6, 0.95); }
    else { p.len = rnd(12, 22); p.vy = rnd(620, 860); p.a = rnd(0.25, 0.45); }
    return p;
  }
  const kindFor = (i) => (mode === 'sleet' ? (i % 2 ? 'snow' : 'rain') : mode);

  function set(newMode, newStrength = 2) {
    if (reduced) newMode = null;
    if (newMode === mode && newStrength === strength) return;
    mode = newMode; strength = Math.max(1, Math.min(4, newStrength || 2));
    list = [];
    if (mode && ANTALL[mode]) for (let i = 0; i < ANTALL[mode][strength]; i++) list.push(lag(kindFor(i), false));
    kick();
  }

  function burst(n = 70) {
    if (reduced) return;
    for (let i = 0; i < n; i++) {
      konfetti.push({ x: rnd(80, W - 80), y: rnd(-200, -10), vy: rnd(70, 130), sway: rnd(20, 50), phase: rnd(0, 6.3),
        rot: rnd(0, 6.3), spin: rnd(-4, 4), r: rnd(5, 8), c: KONFETTI[i % KONFETTI.length] });
    }
    kick();
  }

  function kick() {
    if (running || paused) return;
    running = true; last = performance.now();
    requestAnimationFrame(frame);
  }
  function frame(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    ctx.clearRect(0, 0, W, H);
    if (paused || (!list.length && !konfetti.length)) { running = false; return; }
    ctx.fillStyle = '#fbf9f4';
    for (let i = 0; i < list.length; i++) {
      let p = list[i];
      p.phase += dt; p.y += p.vy * dt;
      if (p.kind === 'snow') {
        p.x += Math.sin(p.phase) * p.sway * dt;
        ctx.globalAlpha = p.a;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        if (kant) { ctx.globalAlpha = p.a * 0.5; ctx.strokeStyle = 'rgba(70,82,100,.55)'; ctx.lineWidth = 0.8; ctx.stroke(); } // svak kant så snøen synes mot lys himmel
      } else {
        p.x += 60 * dt;
        ctx.globalAlpha = p.a; ctx.strokeStyle = kant ? '#6f8296' : '#dfe6ea'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.len * 0.08, p.y - p.len); ctx.stroke();
      }
      if (p.y > H + 20) list[i] = lag(p.kind, true);
    }
    for (let i = konfetti.length - 1; i >= 0; i--) {
      const p = konfetti[i];
      p.phase += dt; p.rot += p.spin * dt; p.y += p.vy * dt; p.x += Math.sin(p.phase) * p.sway * dt;
      if (p.y > H + 20) { konfetti.splice(i, 1); continue; }
      ctx.globalAlpha = 0.95; ctx.fillStyle = p.c;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(p.phase * 3));
      ctx.fillRect(-p.r / 2, -p.r, p.r, p.r * 2); ctx.restore();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  window.FX = {
    particles: { set, get mode() { return mode; }, get strength() { return strength; } },
    konfetti: { burst, get aktiv() { return konfetti.length > 0; } },
    setLysHimmel(lys) { kant = !!lys; },
    setPaused(p) { paused = p; if (p) ctx.clearRect(0, 0, W, H); else kick(); },
  };
})();
