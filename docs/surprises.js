// Overraskelser som «sniker seg frem» i motivene. Hver figur er en gjenbrukbar komponent:
//   svg      – figuren tegnet rundt (0,0) = føttene, vendt mot høyre
//   spill    – animasjonen (Web Animations = CSS-animasjoner på SVG), returnerer varighet i ms
//   sesonger – (valgfritt) bare i disse temaene, f.eks. ['jul']
//   faser    – (valgfritt) bare i disse tidene på døgnet
//   global   – vises i alle motiver (ankeret lages av scenemotoren)
//   reserve  – anker som brukes hvis motivet ikke har et eget
// Motivet bestemmer hvor figuren dukker opp med et anker: <g class="anker" data-anker="navn" ...>.
(function (root) {
  const P = { ink: '#2b2723', lin: '#efe9df', hvit: '#f2eee6', falu: '#9b3b2e', faluD: '#7a2d24', rav: '#d99a45', oker: '#c9a24a',
    salvie: '#97a68c', salvieD: '#73846c', blaa: '#2e4466', blaaL: '#5f7590', eik: '#b48a5c', eikD: '#8f6a43', cognac: '#9a5a34',
    cognacD: '#7a4426', stein: '#8f8a83', steinD: '#716c66', hud: '#e8cdb6', rosa: '#e6c3bd' };

  // ---------- Figurer ----------
  const nisse = `<path d="M-30,0 L-26,-58 Q0,-70 26,-58 L30,0 Z" fill="${P.falu}"/><rect x="-28" y="-30" width="56" height="7" fill="${P.ink}"/>` +
    `<path d="M-30,-58 Q0,-48 30,-58 L30,-52 Q0,-42 -30,-52 Z" fill="${P.hvit}"/><circle cx="0" cy="-80" r="18" fill="${P.hud}"/>` +
    `<path d="M-19,-78 Q0,-38 19,-78 Q0,-66 -19,-78 Z" fill="${P.hvit}"/><path d="M-19,-86 Q-4,-124 34,-108 L20,-88 Z" fill="${P.falu}"/>` +
    `<circle cx="35" cy="-107" r="6" fill="${P.hvit}"/><rect x="-21" y="-91" width="42" height="7" rx="3" fill="${P.hvit}"/>` +
    `<g class="oyne"><circle cx="-6" cy="-82" r="2.2" fill="${P.ink}"/><circle cx="6" cy="-82" r="2.2" fill="${P.ink}"/></g><circle cx="0" cy="-76" r="3" fill="#d9a08e"/>`;
  const katt = `<path d="M-18,0 Q-21,-22 -14,-30 L-16,-46 L-6,-35 Q0,-37 6,-35 L16,-46 L14,-30 Q21,-22 18,0 Z" fill="${P.ink}"/>` +
    `<g class="oyne"><ellipse cx="-6" cy="-22" rx="3" ry="3.4" fill="${P.rav}"/><ellipse cx="6" cy="-22" rx="3" ry="3.4" fill="${P.rav}"/></g>`;
  const kattPeis = `<ellipse cx="-2" cy="-11" rx="40" ry="12" fill="${P.ink}"/><path d="M25,-12 Q57,-25 45,-45 Q42,-58 36,-42 Q42,-21 18,-20 Z" fill="${P.ink}"/>` +
    `<circle cx="-34" cy="-16" r="16" fill="${P.ink}"/><path d="M-45,-27 l5,-17 l10,14 M-37,-29 l10,-14 l2,17" fill="${P.ink}"/>` +
    `<g class="oyne"><ellipse cx="-39" cy="-18" rx="2.5" ry="3" fill="${P.rav}"/><ellipse cx="-29" cy="-18" rx="2.5" ry="3" fill="${P.rav}"/></g>`;
  const broytebil = `<g class="kropp"><rect x="-110" y="-78" width="128" height="52" fill="${P.oker}"/><path d="M18,-96 h52 l22,32 v38 h-74 Z" fill="${P.oker}"/>` +
    `<rect x="28" y="-88" width="34" height="22" fill="${P.blaaL}"/><rect x="-110" y="-30" width="210" height="8" fill="${P.ink}"/>` +
    `<circle cx="-78" cy="-14" r="16" fill="${P.ink}"/><circle cx="-38" cy="-14" r="16" fill="${P.ink}"/><circle cx="62" cy="-14" r="16" fill="${P.ink}"/>` +
    `<circle cx="-78" cy="-14" r="6" fill="${P.stein}"/><circle cx="-38" cy="-14" r="6" fill="${P.stein}"/><circle cx="62" cy="-14" r="6" fill="${P.stein}"/>` +
    `<path d="M96,-40 l46,-12 l10,52 h-46 Z" fill="${P.steinD}"/><rect class="blinklys" x="34" y="-106" width="16" height="10" rx="4" fill="${P.rav}"/></g>` +
    `<g class="sprut" fill="${P.hvit}"><circle cx="160" cy="-26" r="10"/><circle cx="174" cy="-44" r="7"/><circle cx="168" cy="-60" r="5"/><circle cx="182" cy="-30" r="6"/></g>`;
  const person = (jakke, lue) => `<rect x="-11" y="-46" width="9" height="46" fill="${P.ink}" class="ben1"/><rect x="2" y="-46" width="9" height="46" fill="${P.ink}" class="ben2"/>` +
    `<path d="M-18,-40 L-14,-110 Q0,-118 14,-110 L18,-40 Z" fill="${jakke}"/><circle cx="0" cy="-126" r="15" fill="${P.hud}"/>` +
    `<path d="M-16,-128 A16,16 0 0 1 16,-128 Z" fill="${lue}"/><rect x="-14" y="-112" width="28" height="7" fill="${P.falu}"/>`;
  const hund = `<path d="M-30,-30 Q-10,-40 20,-36 L28,-50 L40,-48 L44,-38 L36,-30 L30,-14 L30,0 L24,0 L22,-16 L-18,-18 L-20,0 L-26,0 L-28,-18 Q-38,-26 -46,-40 Q-34,-32 -30,-30 Z" fill="${P.cognacD}"/>`;
  const hundelufter = `<g class="kropp">${person(P.cognac, P.blaa)}</g><path d="M14,-80 Q40,-40 70,-34" stroke="${P.ink}" stroke-width="2" fill="none"/>` +
    `<g transform="translate(96 0)"><g class="kropp2">${hund}</g></g>`;
  const rev = `<path d="M-48,-24 Q-90,-30 -98,-8 Q-80,-2 -50,-14 Z" fill="${P.cognac}"/><path d="M-98,-8 Q-92,-18 -84,-17 Q-86,-6 -98,-8 Z" fill="${P.hvit}"/>` +
    `<path d="M-50,-20 Q-30,-42 10,-38 L30,-50 L34,-64 L42,-52 L52,-48 L64,-34 L44,-28 L36,-12 L36,0 L28,0 L26,-14 L-26,-14 L-28,0 L-36,0 L-38,-16 Z" fill="${P.cognac}"/>` +
    `<path d="M50,-34 L64,-34 L46,-26 Z" fill="${P.hvit}"/><circle cx="46" cy="-42" r="2.4" fill="${P.ink}"/>`;
  const hare = (farge, kant) => `<g class="kropp"><ellipse cx="0" cy="-18" rx="26" ry="16" fill="${farge}" stroke="${kant}" stroke-width="1.5"/>` +
    `<circle cx="22" cy="-32" r="11" fill="${farge}" stroke="${kant}" stroke-width="1.5"/><path d="M16,-40 l-6,-28 l9,0 Z M24,-41 l3,-27 l8,3 Z" fill="${farge}" stroke="${kant}" stroke-width="1.5"/>` +
    `<circle cx="-26" cy="-22" r="6" fill="${P.hvit}" stroke="${kant}" stroke-width="1.5"/><circle cx="27" cy="-34" r="2" fill="${P.ink}"/></g>`;
  const aking = `<g class="kropp"><path d="M-46,-6 h86 q10,0 12,-10" stroke="${P.ink}" stroke-width="3" fill="none"/><rect x="-44" y="-18" width="84" height="10" rx="3" fill="${P.cognac}"/>` +
    `<path d="M-20,-18 L-14,-56 L10,-56 L18,-18 Z" fill="${P.salvieD}"/><path d="M8,-48 L26,-72 M-10,-48 L-26,-72" stroke="${P.salvieD}" stroke-width="7" stroke-linecap="round"/>` +
    `<circle cx="0" cy="-68" r="12" fill="${P.hud}"/><path d="M-13,-70 A13,13 0 0 1 13,-70 Z" fill="${P.falu}"/><circle cx="0" cy="-84" r="4" fill="${P.lin}"/></g>`;
  const ugle = `<path d="M-22,0 Q-30,-40 -16,-58 L-18,-72 L-6,-62 Q0,-64 6,-62 L18,-72 L16,-58 Q30,-40 22,0 Z" fill="${P.eikD}"/>` +
    `<path d="M-14,-6 Q0,-38 14,-6 Z" fill="${P.eik}"/><circle cx="-8" cy="-48" r="9" fill="${P.lin}"/><circle cx="8" cy="-48" r="9" fill="${P.lin}"/>` +
    `<circle cx="-8" cy="-48" r="4.5" fill="${P.ink}"/><circle cx="8" cy="-48" r="4.5" fill="${P.ink}"/><path d="M-3,-40 L0,-34 L3,-40 Z" fill="${P.rav}"/>` +
    `<g class="lokk" fill="${P.eikD}"><rect x="-18" y="-58" width="20" height="20"/><rect x="-2" y="-58" width="20" height="20"/></g>` +
    `<path d="M-30,2 H30" stroke="${P.eikD}" stroke-width="6" stroke-linecap="round"/>`;
  const reinsdyr = (f = P.eikD) => `<g class="kropp"><path d="M-40,-70 C-20,-80 20,-80 36,-72 L44,-96 L58,-92 L50,-66 L40,-40 L42,0 L34,0 L30,-38 L-26,-40 L-28,0 L-36,0 L-40,-44 Z" fill="${f}"/>` +
    `<path d="M48,-94 C44,-118 34,-124 28,-120 M44,-112 l-10,-4 M50,-94 C62,-118 74,-120 78,-114 M66,-116 l4,-10" stroke="${f}" stroke-width="4" fill="none" stroke-linecap="round"/>` +
    `<path d="M-40,-66 l-8,8" stroke="${P.hvit}" stroke-width="5" stroke-linecap="round"/></g>`;
  const sel = `<path d="M-30,30 Q-34,-20 0,-34 Q30,-38 36,-14 Q44,-6 34,0 Q20,4 24,30 Z" fill="${P.steinD}"/>` +
    `<circle cx="14" cy="-20" r="3.4" fill="${P.ink}"/><circle cx="28" cy="-18" r="3" fill="${P.ink}"/><circle cx="36" cy="-10" r="3" fill="${P.ink}"/>` +
    `<path d="M32,-6 l16,-4 M32,-4 l16,2" stroke="${P.lin}" stroke-width="1.2"/>`;
  const slede = `<g class="kropp"><path d="M-150,-10 L-60,-10 Q-40,-10 -40,-30" stroke="${P.oker}" stroke-width="4" fill="none"/>` +
    `<path d="M-150,-24 L-140,-60 L-70,-60 L-60,-24 Z" fill="${P.falu}"/><path d="M-150,-24 h90" stroke="${P.oker}" stroke-width="4"/>` +
    `<circle cx="-110" cy="-72" r="11" fill="${P.hud}"/><path d="M-120,-72 Q-110,-52 -100,-72 Z" fill="${P.hvit}"/><path d="M-121,-78 Q-112,-100 -92,-92 L-100,-78 Z" fill="${P.falu}"/>` +
    `<path d="M-125,-62 h30 v-6 h-30 Z" fill="${P.falu}"/><path d="M-60,-40 L20,-50 M-60,-34 L100,-50" stroke="${P.oker}" stroke-width="1.5"/>` +
    `<g transform="translate(40 -20) scale(.55)">${reinsdyr(P.cognacD)}</g><g transform="translate(120 -26) scale(.55)">${reinsdyr(P.cognacD)}</g>` +
    `<circle cx="152" cy="-72" r="3" fill="${P.falu}"/></g>`;
  const stjerneskudd = `<path d="M0,0 L180,-70 L182,-64 Z" fill="${P.lin}" opacity=".45"/><circle cx="0" cy="0" r="4" fill="${P.hvit}"/>`;
  const snomann = `<circle cx="0" cy="-38" r="40" fill="${P.hvit}"/><circle cx="0" cy="-102" r="30" fill="${P.hvit}"/><circle cx="0" cy="-150" r="22" fill="${P.hvit}"/>` +
    `<path d="M-8,-165 h16 l2,-24 h-20 Z" fill="${P.ink}"/><rect x="-14" y="-168" width="28" height="5" fill="${P.ink}"/><path d="M-22,-130 q22,10 44,0 v8 q-22,10 -44,0 Z" fill="${P.falu}"/>` +
    `<path d="M2,-150 l18,4 l-18,3 Z" fill="${P.rav}"/><circle cx="-7" cy="-156" r="2.6" fill="${P.ink}"/><circle cx="8" cy="-156" r="2.6" fill="${P.ink}"/>` +
    `<path d="M-26,-108 L-62,-128" stroke="${P.eikD}" stroke-width="4" stroke-linecap="round"/><g class="arm"><path d="M26,-108 L54,-150 M47,-139 l12,-2" stroke="${P.eikD}" stroke-width="4" stroke-linecap="round" fill="none"/></g>`;
  const kylling = `<g class="kylling"><circle cx="0" cy="-30" r="16" fill="${P.oker}"/><circle cx="2" cy="-48" r="11" fill="${P.oker}"/><path d="M12,-50 l9,3 l-9,3 Z" fill="${P.rav}"/><circle cx="5" cy="-51" r="1.8" fill="${P.ink}"/></g>` +
    `<path d="M-22,-26 L-14,-34 L-6,-26 L2,-34 L10,-26 L18,-34 L22,-26 Q24,0 0,2 Q-24,0 -22,-26 Z" fill="${P.hvit}"/>` +
    `<g class="topp"><path d="M-22,-26 Q-20,-62 0,-64 Q20,-62 22,-26 L18,-34 L10,-26 L2,-34 L-6,-26 L-14,-34 Z" fill="${P.hvit}"/></g>`;
  const paaskehare = hare(P.eik, P.eikD);
  const egg = (c) => `<ellipse cx="0" cy="-12" rx="9" ry="12" fill="${c}"/><path d="M-8,-14 h16" stroke="${P.hvit}" stroke-width="2.5"/>`;
  const fugl = (c) => `<g class="kropp"><ellipse cx="0" cy="-10" rx="12" ry="9" fill="${c}"/><circle cx="10" cy="-18" r="6" fill="${c}"/><path d="M15,-19 l7,2 l-7,2 Z" fill="${P.rav}"/>` +
    `<path class="vinge" d="M-6,-14 L-18,-28 L4,-16 Z" fill="${c}"/><path d="M-12,-8 l-10,-2 l10,6 Z" fill="${c}"/><path d="M20,-14 l12,6" stroke="${P.eikD}" stroke-width="2"/></g>`;
  const rede = `<ellipse cx="0" cy="-8" rx="30" ry="12" fill="${P.eikD}"/><path d="M-30,-10 Q0,-2 30,-10 M-26,-4 Q0,4 26,-4" stroke="${P.cognacD}" stroke-width="2" fill="none"/>`;
  const blomster = [-170, -110, -50, 10, 70, 130, 190].map((x, i) => `<g transform="translate(${x} 0)"><g class="stilk"><path d="M0,0 v-${40 + (i % 3) * 12}" stroke="${P.salvieD}" stroke-width="3"/>` +
    `<circle cx="0" cy="-${40 + (i % 3) * 12}" r="11" fill="${[P.rosa, P.oker, P.hvit, P.falu][i % 4]}"/><circle cx="0" cy="-${40 + (i % 3) * 12}" r="4" fill="${P.rav}"/>` +
    `<path d="M0,-14 q-12,-4 -14,-14 q10,2 14,10" fill="${P.salvie}"/></g></g>`).join('');
  const flaggduk = (w) => { const h = w * 0.73; return `<rect width="${w}" height="${h}" fill="${P.falu}"/><rect x="${w * 0.27}" width="${w * 0.18}" height="${h}" fill="${P.hvit}"/><rect y="${h * 0.38}" width="${w}" height="${h * 0.24}" fill="${P.hvit}"/><rect x="${w * 0.315}" width="${w * 0.09}" height="${h}" fill="${P.blaa}"/><rect y="${h * 0.44}" width="${w}" height="${h * 0.12}" fill="${P.blaa}"/>`; };
  const barnMedFlagg = (x, jakke, lue, i) => `<g transform="translate(${x} 0) scale(.62)"><g class="kropp${i % 2 ? '2' : ''}">${person(jakke, lue)}<path d="M14,-100 v-80" stroke="${P.eikD}" stroke-width="3"/><g transform="translate(15 -180)">${flaggduk(40)}</g></g></g>`;
  const barnetog = barnMedFlagg(0, P.blaa, P.falu, 0) + barnMedFlagg(-70, P.salvieD, P.oker, 1) + barnMedFlagg(-140, P.falu, P.blaa, 0) + barnMedFlagg(-210, P.oker, P.salvieD, 1) +
    `<g transform="translate(-300 0) scale(.7)"><g class="kropp2">${person(P.blaa, P.ink)}</g></g><path d="M-320,-150 h80 v34 h-80 Z" fill="${P.lin}"/><path d="M-318,-148 h76 v4 h-76 Z" fill="${P.falu}"/>`;
  const musiker = (x, instrument, i) => `<g transform="translate(${x} 0) scale(.72)"><g class="kropp${i % 2 ? '2' : ''}">${person(P.blaa, P.blaa)}<rect x="-16" y="-148" width="32" height="10" fill="${P.oker}"/>${instrument}</g></g>`;
  const korps = musiker(0, `<path d="M20,-150 l40,-30" stroke="${P.hvit}" stroke-width="3"/>`, 0) +
    musiker(-90, `<circle cx="22" cy="-80" r="26" fill="${P.oker}"/><circle cx="22" cy="-80" r="14" fill="#a8843a"/>`, 1) +
    musiker(-180, `<rect x="-26" y="-96" width="52" height="36" rx="6" fill="${P.lin}"/><path d="M-26,-90 l52,24 M-26,-66 l52,-24" stroke="${P.falu}" stroke-width="3"/>`, 0) +
    musiker(-270, `<path d="M16,-104 l34,-6 l0,12 Z" fill="${P.oker}"/>`, 1) +
    `<g transform="translate(-330 -150)">${flaggduk(54)}</g><path d="M-332,-150 v150" stroke="${P.eikD}" stroke-width="3"/>`;
  const maake = (x, y) => `<g transform="translate(${x} ${y})"><g class="vinge"><path d="M-24,0 Q-12,-12 0,0 Q12,-12 24,0" stroke="${P.hvit}" stroke-width="4" fill="none" stroke-linecap="round"/></g><ellipse cx="0" cy="1" rx="5" ry="3" fill="${P.hvit}"/></g>`;
  const maaker = maake(0, 0) + maake(-70, 30) + maake(-150, -10);
  const hval = `<path d="M-90,0 Q-60,-40 10,-38 Q60,-36 80,0 Z" fill="${P.blaa}"/><path d="M80,0 l26,-22 l-6,22 Z" fill="${P.blaa}"/>` +
    `<g class="sprut" fill="${P.hvit}"><path d="M-30,-40 Q-40,-80 -60,-96 M-30,-40 Q-30,-90 -30,-108 M-30,-40 Q-20,-80 0,-96" stroke="${P.hvit}" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="-60" cy="-98" r="5"/><circle cx="0" cy="-98" r="5"/><circle cx="-30" cy="-110" r="5"/></g>`;
  const is = `<ellipse class="pytt" cx="6" cy="0" rx="16" ry="4" fill="${P.rosa}"/><path d="M-14,-40 L0,0 L14,-40 Z" fill="${P.eik}"/><path d="M-10,-30 l18,-8 M-6,-18 l14,-6" stroke="${P.eikD}" stroke-width="1.5"/>` +
    `<g class="kule"><circle cx="0" cy="-50" r="17" fill="${P.rosa}"/><circle cx="6" cy="-58" r="5" fill="${P.hvit}" opacity=".5"/></g><g class="drypp"><path d="M10,-38 q3,10 0,18 q-4,-8 0,-18 Z" fill="${P.rosa}"/></g>`;
  const ekorn = `<g class="kropp"><path d="M-20,-14 Q-60,-20 -54,-60 Q-40,-80 -24,-56 Q-34,-40 -16,-26 Z" fill="${P.cognac}"/>` +
    `<ellipse cx="0" cy="-16" rx="18" ry="13" fill="${P.cognac}"/><circle cx="18" cy="-30" r="10" fill="${P.cognac}"/><path d="M14,-38 l2,-12 l6,10 Z" fill="${P.cognac}"/>` +
    `<circle cx="22" cy="-32" r="2" fill="${P.ink}"/><path d="M-6,-4 l-4,4 M8,-4 l4,4" stroke="${P.cognacD}" stroke-width="4"/><g class="not"><ellipse cx="28" cy="-22" rx="6" ry="7" fill="${P.eikD}"/></g></g>`;
  const lov = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<g transform="translate(${-i * 60} ${(i * 37) % 90 - 40})"><g class="blad"><path d="M-14,0 Q0,-12 14,0 Q0,12 -14,0 Z" fill="${[P.rav, P.oker, P.cognac, P.falu][i % 4]}"/><path d="M-14,0 H14" stroke="${P.cognacD}" stroke-width="1"/></g></g>`).join('');
  const drage = `<g class="drage"><path d="M0,-60 L34,0 L0,60 L-34,0 Z" fill="${P.falu}"/><path d="M0,-60 L0,60 M-34,0 H34" stroke="${P.lin}" stroke-width="3"/><path d="M0,-60 L34,0 L0,0 Z" fill="${P.oker}"/>` +
    `<path d="M0,60 q-14,30 0,60 q14,30 0,60" stroke="${P.ink}" stroke-width="1.5" fill="none"/><path d="M-8,90 l16,-8 v16 Z M-8,140 l16,-8 v16 Z" fill="${P.blaa}"/>` +
    `<path d="M0,0 Q120,220 160,420" stroke="${P.ink}" stroke-width="1.2" fill="none" opacity=".6"/></g>`;
  const fyrverkeri = [[820, 200, P.rav], [1120, 150, P.lin], [1380, 240, P.falu], [980, 300, P.salvie]].map(([x, y, c]) =>
    `<g transform="translate(${x} ${y})"><g class="smell">${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<path d="M${(Math.cos(a) * 14).toFixed(1)},${(Math.sin(a) * 14).toFixed(1)} L${(Math.cos(a) * 60).toFixed(1)},${(Math.sin(a) * 60).toFixed(1)}" stroke="${c}" stroke-width="4" stroke-linecap="round"/>`; }).join('')}</g></g>`).join('');

  // ---------- Animasjonshjelpere ----------
  const tr = (x, y, rest = '') => `translate(${x}px, ${y}px)${rest}`;
  const parse = (s) => (s || '').split(/\s+/).filter(Boolean).map((p) => p.split(',').map(Number));
  function sti(a) {
    if (a.sti) return parse(a.sti);
    return [[0, 0], [a.dx || 0, a.dy || 0]];
  }
  function kfStier(pts) {
    let tot = 0; const len = [0];
    for (let i = 1; i < pts.length; i++) { tot += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); len.push(tot); }
    return pts.map((p, i) => ({ transform: tr(p[0], p[1]), offset: tot ? len[i] / tot : i / (pts.length - 1) }));
  }
  // Figurer som krysser skjermen ligger i et eget lite SVG-lag (se spill()). Da flyttes hele laget
  // med en CSS-transform som skjermkortet gjør alene, uten at landskapet tegnes på nytt.
  function flytt(g, pts, ms, easing = 'linear') {
    const f = g._flyt;
    if (!f) { g.animate(kfStier(pts), { duration: ms, easing, fill: 'both' }); return; }
    const px = pts.map(([x, y]) => [(f.m.a * x + f.m.c * y) * f.k, (f.m.b * x + f.m.d * y) * f.k]);
    f.el.animate(kfStier(px), { duration: ms, easing, fill: 'both' });
  }
  const loop = (el, frames, ms, easing = 'ease-in-out') => el && el.animate(frames, { duration: ms, iterations: Infinity, easing });
  const gå = (g) => {
    g.querySelectorAll('.kropp').forEach((k) => loop(k, [{ transform: tr(0, 0) }, { transform: tr(0, -4) }, { transform: tr(0, 0) }], 520));
    g.querySelectorAll('.kropp2').forEach((k) => loop(k, [{ transform: tr(0, -4) }, { transform: tr(0, 0) }, { transform: tr(0, -4) }], 520));
  };
  const tone = (g, ms, inn = 600, ut = 800) => g.animate([{ opacity: 0 }, { opacity: 1, offset: inn / ms }, { opacity: 1, offset: 1 - ut / ms }, { opacity: 0 }], { duration: ms, fill: 'both' });
  const boks = (el, origin = '50% 100%') => { if (el) { el.style.transformBox = 'fill-box'; el.style.transformOrigin = origin; } return el; };

  function titt(g, a, { fra = [0, 60], hold = 5200, inn = 1400 } = {}) {
    const [fx, fy] = a.fra ? a.fra.split(',').map(Number) : fra;
    const ms = inn * 2 + hold;
    g.animate([{ transform: tr(fx, fy) }, { transform: tr(0, 0), offset: inn / ms }, { transform: tr(0, 0), offset: (inn + hold) / ms }, { transform: tr(fx, fy) }],
      { duration: ms, easing: 'ease-in-out', fill: 'both' });
    return ms;
  }
  function kryss(g, a, { tid = 20, flipp = true } = {}) {
    const pts = sti(a);
    const ms = (Number(a.tid) || tid) * 1000;
    const slutt = pts[pts.length - 1];
    if (flipp && slutt[0] < 0) g.firstElementChild && g.firstElementChild.setAttribute('transform', 'scale(-1 1)');
    flytt(g, pts, ms);
    return ms;
  }

  // ---------- Definisjonene ----------
  const DEFS = {
    'nisse-tre': { navn: 'Nissen titter fram bak et tre', sesonger: ['jul'], svg: nisse,
      spill: (g, a) => titt(g, a, { fra: [60, 0] }) },
    'katt-vindu': { navn: 'Katten titter ut av vinduet', svg: katt,
      spill: (g, a) => { const ms = titt(g, a, { fra: [0, 30], hold: 6000 }); blunk(g, 2500); return ms; } },
    'katt-peis': { navn: 'Katten strekker seg ved varmen', global: true, kveld: true, svg: kattPeis,
      spill: (g) => { const ms = 8500; tone(g, ms); boks(g, '20% 100%').animate(
        [{ transform: 'scaleX(1)' }, { transform: 'scaleX(1.12)', offset: 0.42 }, { transform: 'scaleX(1)', offset: 0.7 }, { transform: 'scaleX(1)' }],
        { duration: ms, easing: 'ease-in-out', fill: 'both' }); return ms; } },
    broytebil: { navn: 'Brøytebilen kjører forbi', flyt: true, svg: broytebil, reserve: 'bunn',
      spill: (g, a) => { const ms = kryss(g, a, { tid: 22 }); g.querySelectorAll('.blinklys').forEach((b) => loop(b, [{ opacity: 1 }, { opacity: 0.25 }], 700, 'steps(2, jump-none)')); loop(g.querySelector('.sprut'), [{ transform: tr(0, 0) }, { transform: tr(6, -6) }, { transform: tr(0, 0) }], 400); return ms; } },
    'nisse-pipe': { navn: 'Nissen titter opp av pipa', sesonger: ['jul'], svg: nisse,
      spill: (g, a) => titt(g, a, { fra: [0, 62], hold: 4500 }) },
    hundelufter: { navn: 'Noen lufter hunden', flyt: true, svg: hundelufter,
      spill: (g, a) => { gå(g); return kryss(g, a, { tid: 30 }); } },
    sel: { navn: 'Selen dukker opp', svg: sel,
      spill: (g, a) => titt(g, a, { fra: [0, 58], hold: 6000, inn: 1800 }) },
    'rev-tre': { navn: 'Reven titter fram', svg: rev,
      spill: (g, a) => titt(g, a, { fra: [-72, 0], hold: 5000 }) },
    hare: { navn: 'Haren hopper forbi', flyt: true, svg: hare(P.hvit, P.steinD),
      spill: (g, a) => { loop(g.querySelector('.kropp'), [{ transform: tr(0, 0) }, { transform: tr(0, -34), easing: 'ease-in' }, { transform: tr(0, 0) }], 560); return kryss(g, a, { tid: 13 }); } },
    aking: { navn: 'Barn aker ned bakken', flyt: true, svg: aking,
      spill: (g, a) => kryss(g, a, { tid: 9 }) },
    'nisse-bakke': { navn: 'Nissen titter over bakkekanten', sesonger: ['jul'], svg: nisse,
      spill: (g, a) => titt(g, a, { fra: [0, 74] }) },
    ugle: { navn: 'Ugla blunker', svg: ugle,
      spill: (g) => { const ms = 9000; tone(g, ms); blunk(g, 2200, '.lokk'); blunk(g, 5200, '.lokk'); return ms; } },
    rein: { navn: 'Reinsdyr vandrer forbi', flyt: true, svg: reinsdyr(),
      spill: (g, a) => { gå(g); return kryss(g, a, { tid: 34 }); } },
    slede: { navn: 'Julenissen i slede', flyt: true, global: true, sesonger: ['jul'], faser: ['skumring', 'natt'], svg: slede,
      spill: (g, a) => { loop(g.querySelector('.kropp'), [{ transform: tr(0, 0) }, { transform: tr(0, -16) }, { transform: tr(0, 0) }], 2600); return kryss(g, a, { tid: 22 }); } },
    stjerneskudd: { navn: 'Stjerneskudd', flyt: true, global: true, faser: ['natt'], svg: stjerneskudd,
      spill: (g, a) => { const ms = 1800, ox = Math.round(-Math.random() * 500), oy = Math.round(Math.random() * 80); flytt(g, [[ox, oy], [ox + (a.dx || -620), oy + (a.dy || 230)]], ms); tone(g, ms, 200, 600); return ms; } },
    fyrverkeri: { navn: 'Fyrverkeri', flyt: true, global: true, spesiell: true, svg: fyrverkeri,
      spill: (g) => { g.querySelectorAll('.smell').forEach((s, i) => { boks(s, '50% 50%'); s.animate([{ transform: 'scale(.1)', opacity: 0 }, { transform: 'scale(.2)', opacity: 1, offset: 0.1 }, { transform: 'scale(1)', opacity: 1, offset: 0.5 }, { transform: 'scale(1.15)', opacity: 0 }], { duration: 2600, delay: i * 900, iterations: 2, fill: 'both', easing: 'ease-out' }); }); return 9000; } },
    snomann: { navn: 'Snømannen vinker', svg: snomann, reserve: 'bunn-opp',
      spill: (g, a) => { const ms = titt(g, a, { fra: [0, 260], hold: 7000, inn: 1600 }); const arm = boks(g.querySelector('.arm'), '0% 100%'); arm.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-28deg)' }, { transform: 'rotate(0deg)' }], { duration: 900, iterations: 9, delay: 1400 }); return ms; } },
    // Påske
    kylling: { navn: 'Kyllingen klekkes', svg: kylling,
      spill: (g) => {
        const ms = 11000; tone(g, ms, 500, 900);
        boks(g, '50% 100%').animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(0deg)' }], { duration: 1600, delay: 600, iterations: 2 });
        boks(g.querySelector('.topp'), '50% 100%').animate([{ transform: tr(0, 0) }, { transform: tr(-18, -40, ' rotate(-35deg)') }], { duration: 700, delay: 3900, fill: 'forwards', easing: 'ease-out' });
        g.querySelector('.kylling').animate([{ transform: tr(0, 26) }, { transform: tr(0, 0) }], { duration: 700, delay: 4200, fill: 'both', easing: 'ease-out' });
        return ms; } },
    paaskehare: { navn: 'Påskeharen gjemmer et egg', svg: '',
      spill: (g, a) => {
        const dx = Number(a.dx) || -1000, mid = Math.round(dx * 0.5), ms = (Number(a.tid) || 9) * 1000 + 3000;
        g.innerHTML = `<g class="egg" transform="translate(${mid + (dx < 0 ? -30 : 30)} 0)">${egg(P.oker)}</g><g class="h"><g${dx < 0 ? ' transform="scale(-1 1)"' : ''}>${paaskehare}</g></g>`;
        const h = g.querySelector('.h');
        h.animate([{ transform: tr(0, 0) }, { transform: tr(mid, 0), offset: 0.4 }, { transform: tr(mid, 0), offset: 0.6 }, { transform: tr(dx, 0) }], { duration: ms - 2000, fill: 'both' });
        loop(h.querySelector('.kropp'), [{ transform: tr(0, 0) }, { transform: tr(0, -26) }, { transform: tr(0, 0) }], 520);
        g.querySelector('.egg').animate([{ opacity: 0 }, { opacity: 0, offset: 0.45 }, { opacity: 1, offset: 0.5 }, { opacity: 1, offset: 0.9 }, { opacity: 0 }], { duration: ms, fill: 'both' });
        return ms; } },
    // Vår
    fuglerede: { navn: 'Fugler bygger rede', svg: `<g class="rede">${rede}</g><g class="f1">${fugl(P.blaa)}</g><g class="f2"><g transform="scale(-1 1)">${fugl(P.falu)}</g></g>`,
      spill: (g) => {
        const ms = 13000; tone(g, ms, 400, 900);
        boks(g.querySelector('.rede'), '50% 100%').animate([{ transform: 'scale(0)' }, { transform: 'scale(.35)', offset: 0.3 }, { transform: 'scale(.7)', offset: 0.5 }, { transform: 'scale(1)', offset: 0.7 }, { transform: 'scale(1)' }], { duration: ms, fill: 'both' });
        g.querySelector('.f1').animate([{ transform: tr(-320, -140) }, { transform: tr(-38, -12), offset: 0.15 }, { transform: tr(-38, -12), offset: 0.8 }, { transform: tr(-360, -200) }], { duration: ms, fill: 'both' });
        g.querySelector('.f2').animate([{ transform: tr(320, -160) }, { transform: tr(40, -12), offset: 0.2 }, { transform: tr(40, -12), offset: 0.85 }, { transform: tr(360, -220) }], { duration: ms, fill: 'both' });
        return ms; } },
    blomster: { navn: 'Blomster spretter opp', svg: blomster,
      spill: (g) => { const ms = 11000; g.querySelectorAll('.stilk').forEach((s, i) => boks(s, '50% 100%').animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1.1)', offset: 0.12 }, { transform: 'scaleY(1)', offset: 0.16 }, { transform: 'scaleY(1)', offset: 0.85 }, { transform: 'scaleY(0)' }], { duration: ms - i * 250, delay: i * 250, fill: 'both' })); return ms; } },
    // 17. mai
    barnetog: { navn: 'Barnetog med flagg', flyt: true, svg: barnetog,
      spill: (g, a) => { gå(g); return kryss(g, a, { tid: 30 }); } },
    korps: { navn: 'Korpset marsjerer forbi', flyt: true, svg: korps,
      spill: (g, a) => { gå(g); return kryss(g, a, { tid: 34 }); } },
    // Sommer
    maaker: { navn: 'Måker flyr forbi', flyt: true, svg: maaker,
      spill: (g, a) => { g.querySelectorAll('.vinge').forEach((v, i) => { boks(v, '50% 50%'); v.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(-.5)' }, { transform: 'scaleY(1)' }], { duration: 640 + i * 60, iterations: Infinity }); }); return kryss(g, a, { tid: 18 }); } },
    hval: { navn: 'Hvalen spruter', svg: hval,
      spill: (g) => { const ms = 9000; g.animate([{ transform: tr(0, 40) }, { transform: tr(0, 0), offset: 0.2 }, { transform: tr(0, 0), offset: 0.75 }, { transform: tr(0, 44) }], { duration: ms, fill: 'both', easing: 'ease-in-out' }); boks(g.querySelector('.sprut'), '50% 100%').animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(0)', opacity: 0, offset: 0.25 }, { transform: 'scale(1)', opacity: 1, offset: 0.4 }, { transform: 'scale(1.1)', opacity: 0, offset: 0.6 }, { transform: 'scale(0)', opacity: 0 }], { duration: ms, fill: 'both' }); return ms; } },
    is: { navn: 'Isen smelter', svg: is,
      spill: (g) => { const ms = 13000; tone(g, ms, 700, 1200); boks(g.querySelector('.kule'), '50% 100%').animate([{ transform: 'scale(1)' }, { transform: 'scale(.85, .7)' }], { duration: ms, fill: 'both' }); boks(g.querySelector('.drypp'), '50% 0%').animate([{ transform: 'scaleY(.2)' }, { transform: 'scaleY(1.6)' }], { duration: ms, fill: 'both' }); boks(g.querySelector('.pytt'), '50% 50%').animate([{ transform: 'scale(0)' }, { transform: 'scale(0)', offset: 0.3 }, { transform: 'scale(1.6, 1.3)' }], { duration: ms, fill: 'both' }); return ms; } },
    // Høst
    ekorn: { navn: 'Ekornet samler nøtter', svg: '',
      spill: (g, a) => {
        const dx = Number(a.dx) || -1300, mid = Math.round(dx * 0.5), ms = (Number(a.tid) || 10) * 1000;
        g.innerHTML = `<g class="nott" transform="translate(${mid + (dx < 0 ? -28 : 28)} 0)"><ellipse cx="0" cy="-7" rx="6" ry="7" fill="${P.eikD}"/></g><g class="e"><g${dx < 0 ? ' transform="scale(-1 1)"' : ''}>${ekorn}</g></g>`;
        const e = g.querySelector('.e');
        e.animate([{ transform: tr(0, 0) }, { transform: tr(mid, 0), offset: 0.4 }, { transform: tr(mid, 0), offset: 0.55 }, { transform: tr(dx, 0) }], { duration: ms, fill: 'both' });
        loop(e.querySelector('.kropp'), [{ transform: tr(0, 0) }, { transform: tr(0, -14) }, { transform: tr(0, 0) }], 300);
        g.querySelector('.nott').animate([{ opacity: 1 }, { opacity: 1, offset: 0.47 }, { opacity: 0, offset: 0.48 }, { opacity: 0 }], { duration: ms, fill: 'both' });
        e.querySelector('.not').animate([{ opacity: 0 }, { opacity: 0, offset: 0.47 }, { opacity: 1, offset: 0.48 }, { opacity: 1 }], { duration: ms, fill: 'both' });
        return ms; } },
    lov: { navn: 'Løv som blåser', flyt: true, svg: lov,
      spill: (g, a) => { g.querySelectorAll('.blad').forEach((b, i) => { boks(b, '50% 50%'); b.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${i % 2 ? 360 : -360}deg)` }], { duration: 1600 + i * 230, iterations: Infinity }); }); flytt(g, [[0, 0], [(a.dx || 1950) * 0.5, (a.dy || 0) * 0.5 + 60], [a.dx || 1950, a.dy || 0]], (Number(a.tid) || 12) * 1000); return (Number(a.tid) || 12) * 1000; } },
    drage: { navn: 'Dragen flyr', flyt: true, svg: drage,
      spill: (g) => { const ms = 14000; tone(g, ms, 1200, 1500); flytt(g, [[80, 220], [-60, -300], [-30, -330], [200, -460]], ms, 'ease-in-out'); g.firstElementChild.animate([{ transform: 'scale(.4)' }, { transform: 'scale(1)', offset: 0.3 }, { transform: 'scale(1)', offset: 0.7 }, { transform: 'scale(.8)' }], { duration: ms, fill: 'both' }); boks(g.querySelector('.drage'), '50% 50%').animate([{ transform: 'rotate(-8deg)' }, { transform: 'rotate(8deg)' }, { transform: 'rotate(-8deg)' }], { duration: 2400, iterations: Infinity }); return ms; } },
  };
  function blunk(g, delay, sel = '.oyne') {
    const o = g.querySelector(sel); if (!o) return;
    boks(o, '50% 50%');
    o.animate(sel === '.lokk'
      ? [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }]
      : [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.1)' }, { transform: 'scaleY(1)' }], { duration: 260, delay, iterations: 2 });
  }
  // Lokk på ugla skal være åpne (skalert til 0) når den ikke blunker.
  const forbered = (id, g) => { if (id === 'ugle') { const l = boks(g.querySelector('.lokk'), '50% 50%'); l.style.transform = 'scaleY(0)'; } };

  // ---------- Avspilling og planlegging (bare i nettleseren) ----------
  const aktive = [];
  let lytter = () => {};
  const reduced = typeof window !== 'undefined' && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function ankerInfo(el) {
    const d = el.dataset || {};
    return { fra: d.fra, dx: d.dx != null ? Number(d.dx) : undefined, dy: d.dy != null ? Number(d.dy) : undefined, tid: d.tid, sti: d.sti };
  }
  function passer(def, ctx) {
    if (def.sesonger && !def.sesonger.includes(ctx.sesong)) return false;
    if (def.faser && !def.faser.includes(ctx.fase)) return false;
    if (def.kveld && !ctx.kveld) return false;
    return true;
  }
  // Hvilke overraskelser kan vises i dette motivet nå?
  function mulige(inst, ctx, { alle = false } = {}) {
    if (!inst) return [];
    const ids = inst.overraskelser.filter((id) => DEFS[id] && (inst.anker(id) || (DEFS[id].reserve && inst.anker(DEFS[id].reserve))));
    for (const [id, def] of Object.entries(DEFS)) {
      const anker = inst.anker(id) || (def.reserve && inst.anker(def.reserve));
      if (def.global && !def.spesiell && !ids.includes(id) && anker) ids.push(id);
    }
    if (ctx.nyttaar && !ids.includes('fyrverkeri')) ids.push('fyrverkeri');
    return alle ? ids : ids.filter((id) => id === 'fyrverkeri' || passer(DEFS[id], ctx));
  }

  function spill(id, inst) {
    const def = DEFS[id];
    if (!def || !inst) return 0;
    const anker = inst.anker(id) || (def.reserve && inst.anker(def.reserve));
    if (!anker) return 0;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'overraskelse');
    const inner = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    inner.innerHTML = def.svg;
    g.appendChild(inner);
    const lag = def.flyt && !reduced && inst.el.querySelector('.m-figurer');
    if (lag && anker.getScreenCTM && anker.ownerSVGElement) {
      const rot = anker.ownerSVGElement;
      const m = rot.getScreenCTM().inverse().multiply(anker.getScreenCTM());
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 1600 900'); svg.setAttribute('preserveAspectRatio', 'xMidYMid slice'); svg.setAttribute('class', 'lag figur');
      const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      wrap.setAttribute('transform', `matrix(${m.a} ${m.b} ${m.c} ${m.d} ${m.e} ${m.f})`);
      const ytre = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      wrap.appendChild(g); ytre.appendChild(wrap); svg.appendChild(ytre); lag.appendChild(svg);
      const width = lag.clientWidth || 1472, height = lag.clientHeight || 828;
      const k = Math.max(width / 1600, height / 900);
      const cropX = (1600 * k - width) / 2;
      const cropY = (900 * k - height) / 2;
      // Laget gjøres bare så stort som figuren (+ litt luft), så det er billig å flytte.
      try {
        const bb = ytre.getBBox(), pad = 70;
        const x = bb.x - pad, y = bb.y - pad, w = bb.width + 2 * pad, h = bb.height + 2 * pad;
        const synligBunn = 900 - cropY / k;
        const bunnKorreksjon = bb.y + bb.height > synligBunn ? cropY : 0;
        svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`); svg.setAttribute('preserveAspectRatio', 'none');
        Object.assign(svg.style, { inset: 'auto', left: `${x * k - cropX}px`, top: `${y * k - cropY - bunnKorreksjon}px`, width: `${w * k}px`, height: `${h * k}px` });
      } catch { /* behold fullt lag */ }
      g._flyt = { el: svg, m, k };
    } else anker.appendChild(g);
    forbered(id, g);
    let ms;
    const a = ankerInfo(anker);
    if (reduced) {
      // Redusert bevegelse: figuren tones rolig inn og ut uten å flytte seg.
      const pts = sti(a); const mid = pts[Math.floor(pts.length / 2)] || [0, 0];
      if (def.svg && (a.dx || a.sti)) g.style.transform = `translate(${mid[0] * 0.5}px, ${mid[1] * 0.5}px)`;
      if (!def.svg) { g.remove(); return 0; }
      ms = 6000; tone(g, ms, 1000, 1000);
    } else {
      ms = def.spill(g, a);
    }
    const rec = { id, g, slutt: Date.now() + ms };
    rec.timer = setTimeout(() => fjern(rec), ms + 150);
    aktive.push(rec);
    lytter();
    return ms;
  }
  function fjern(rec) {
    clearTimeout(rec.timer);
    rec.g.getAnimations && rec.g.getAnimations({ subtree: true }).forEach((x) => x.cancel());
    if (rec.g._flyt) rec.g._flyt.el.remove(); else rec.g.remove();
    const i = aktive.indexOf(rec); if (i >= 0) aktive.splice(i, 1);
    lytter();
  }
  const stoppAlle = () => [...aktive].forEach(fjern);
  const antall = () => aktive.length;

  // Planlegger: en tilfeldig overraskelse hvert 1.–5. minutt (fra config).
  let planTimer = null, sist = null;
  function start(opts) {
    const neste = () => {
      const c = opts.ctx();
      const min = Math.max(0.2, c.minMin || 1), maks = Math.max(min, c.maksMin || 5);
      planTimer = setTimeout(kjør, (min + Math.random() * (maks - min)) * 60000);
    };
    const kjør = () => {
      const c = opts.ctx();
      if (c.blokkert || reduced || antall() >= c.ledige) { planTimer = setTimeout(kjør, 30000); return; }
      const ids = mulige(c.inst, c).filter((id) => id !== sist);
      if (ids.length) { sist = ids[Math.floor(Math.random() * ids.length)]; spill(sist, c.inst); }
      neste();
    };
    clearTimeout(planTimer);
    neste();
  }

  const api = { DEFS, mulige, spill, stoppAlle, antall, start, onEndring: (fn) => { lytter = fn; }, passer };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Overraskelser = api;
})(typeof window !== 'undefined' ? window : globalThis);
