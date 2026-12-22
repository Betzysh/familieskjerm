const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { listMotiver, manifestTekst } = require('../server');
const O = require('../docs/surprises');

const ROOT = path.join(__dirname, '..', 'docs');
const motiver = listMotiver();

test('motivbiblioteket har nok motiver per sesong', () => {
  const tell = (s) => motiver.filter((m) => m.sesong === s).length;
  assert.ok(tell('jul') + tell('vinter') >= 6, 'minst 6 vinter/jul-motiver');
  for (const s of ['paaske', 'vaar', '17mai', 'sommer', 'host']) assert.ok(tell(s) >= 4, `${s}: ${tell(s)}`);
  assert.ok(motiver.find((m) => m.id === 'natt/peis'), 'peisen for nattmodus');
  for (const navn of ['Huset i lia', 'Fyret ved fjorden', 'Elgen ved vannet', 'Akebakken', 'Julegata', 'Nordlys over fjellet']) {
    assert.ok(motiver.find((m) => m.navn === navn), navn);
  }
});

test('hvert motiv er gyldig og har ankere for overraskelsene sine', () => {
  for (const m of motiver) {
    if (m.type === 'video') {
      assert.strictEqual(path.extname(m.fil), '.mp4', `${m.id}: mp4`);
      assert.ok(fs.existsSync(path.join(ROOT, m.poster)), `${m.id}: poster`);
      assert.deepStrictEqual(m.overraskelser, [], `${m.id}: ingen SVG-overraskelser`);
      continue;
    }
    const txt = fs.readFileSync(path.join(ROOT, m.fil), 'utf8');
    assert.match(txt, /^<svg [^>]*viewBox="0 0 1600 900"/, `${m.id}: viewBox`);
    assert.match(txt, /<g id="land">/, `${m.id}: land`);
    assert.match(txt, /<g id="lys">/, `${m.id}: lys`);
    assert.strictEqual((txt.match(/<g\b/g) || []).length, (txt.match(/<\/g>|<g\b[^>]*\/>/g) || []).length, `${m.id}: balanserte <g>`);
    assert.doesNotMatch(txt, /<script|on\w+=/i, `${m.id}: ingen skript`);
    for (const id of m.overraskelser) {
      assert.ok(O.DEFS[id], `${m.id}: ukjent overraskelse ${id}`);
      const harAnker = txt.includes(`data-anker="${id}"`) || O.DEFS[id].reserve;
      assert.ok(harAnker, `${m.id}: mangler anker for ${id}`);
    }
    // Bakgrunnsanimasjoner: maks 2 typer per motiv (+ 1 overraskelse = 3 samtidig).
    const typer = new Set([...txt.matchAll(/data-anim="([^"]+)"/g)].map((x) => x[1]));
    assert.ok(typer.size <= 2, `${m.id}: ${[...typer]}`);
  }
});

test('overraskelsene som er bestilt for hver sesong finnes', () => {
  const alle = new Set(motiver.flatMap((m) => m.overraskelser));
  for (const id of ['nisse-tre', 'katt-vindu', 'broytebil', 'sel', 'rev-tre', 'hare', 'aking', 'nisse-bakke', 'nisse-pipe', 'hundelufter', 'ugle', 'rein',
    'kylling', 'paaskehare', 'fuglerede', 'blomster', 'barnetog', 'korps', 'maaker', 'hval', 'is', 'ekorn', 'lov', 'drage']) {
    assert.ok(alle.has(id), id);
  }
  assert.deepStrictEqual(O.DEFS.slede.sesonger, ['jul']);
  assert.deepStrictEqual(O.DEFS.slede.faser, ['skumring', 'natt']);
  assert.deepStrictEqual(O.DEFS.stjerneskudd.faser, ['natt']);
  assert.ok(O.passer(O.DEFS['nisse-tre'], { sesong: 'jul', fase: 'dag' }));
  assert.ok(!O.passer(O.DEFS['nisse-tre'], { sesong: 'vinter', fase: 'dag' }));
  assert.ok(O.DEFS['katt-peis'].kveld);
  assert.ok(!O.passer(O.DEFS['katt-peis'], { kveld: false }));
  assert.ok(O.passer(O.DEFS['katt-peis'], { kveld: true }));
});

test('kveldsild finnes bare i utvalgte motiver', () => {
  const medIld = motiver.filter((m) => m.type !== 'video' && fs.readFileSync(path.join(ROOT, m.fil), 'utf8').includes('data-kveldsild='));
  assert.ok(medIld.length >= 4);
  assert.ok(medIld.length < motiver.length / 2);
  for (const m of medIld) {
    const txt = fs.readFileSync(path.join(ROOT, m.fil), 'utf8');
    assert.match(txt, /data-kveldsild="\d+,\d+,(?:\d+(?:\.\d+)?|\.\d+)"/, m.id);
  }
});

test('alle videomotiver finnes med riktig sesong, periode og lokal poster', () => {
  const forventet = [
    ['juletorg', 'jul', 'juletorg'],
    ['smaby', 'jul', 'juletorg'],
    ['rosa_julemarked', 'jul', 'juletorg'],
    ['skidalen', 'vinter', 'skidalen'],
  ];
  for (const [id, sesong, periode] of forventet) {
    const video = motiver.find((m) => m.id === `media/${id}`);
    assert.ok(video, id);
    assert.strictEqual(video.type, 'video', id);
    assert.strictEqual(video.sesong, sesong, id);
    assert.strictEqual(video.periode, periode, id);
    assert.strictEqual(video.fil, `media/${id}.mp4`, id);
    assert.strictEqual(video.poster, `media/${id}.png`, id);
    assert.ok(fs.statSync(path.join(ROOT, video.fil)).size > 0, id);
    assert.ok(fs.statSync(path.join(ROOT, video.poster)).size > 0, id);
  }
});

test('docs/scenes/motiver.json er oppdatert (kjør «npm run motiver» etter nye SVG-er)', () => {
  assert.strictEqual(fs.readFileSync(path.join(ROOT, 'scenes', 'motiver.json'), 'utf8'), manifestTekst(motiver));
  for (const m of motiver) {
    assert.ok(!m.fil.startsWith('/'), `${m.id}: relativ sti`);
    if (m.poster) assert.ok(!m.poster.startsWith('/'), `${m.id}: relativ poster`);
  }
});
