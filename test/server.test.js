// Den lokale testserveren og at siden virker som ren statisk side under en undermappe (GitHub Pages).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'); const path = require('path');
const DOCS = path.join(__dirname, '..', 'docs');

test('lokal server: serverer docs/ og ingenting annet', async (t) => {
  const { server } = require('../server');
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(() => { server.close(); server.closeAllConnections?.(); });
  const idx = await fetch(base + '/');
  assert.strictEqual(idx.status, 200);
  assert.match(await idx.text(), /<title>Familieskjerm<\/title>/);
  assert.strictEqual((await fetch(base + '/config.json')).status, 200);
  assert.strictEqual((await fetch(base + '/luker.json')).status, 200);
  const m = await (await fetch(base + '/scenes/motiver.json')).json();
  assert.ok(m.motiver.length >= 27);
  assert.strictEqual((await fetch(base + '/' + m.motiver[0].fil)).headers.get('content-type'), 'image/svg+xml');
  for (const p of ['/api/vaer', '/api/advent', '/api/hendelser', '/mobil', '/../server.js', '/%2e%2e/package.json']) {
    assert.ok([403, 404].includes((await fetch(base + p)).status), p);
  }
  assert.strictEqual((await fetch(base + '/config.json', { method: 'POST' })).status, 405);
});

test('statisk side: bare relative stier, ingen server-API-er', () => {
  const filer = fs.readdirSync(DOCS).filter((f) => /\.(js|html|css)$/.test(f));
  for (const f of filer) {
    const txt = fs.readFileSync(path.join(DOCS, f), 'utf8');
    assert.doesNotMatch(txt, /\/api\//, `${f}: /api/`);
    assert.doesNotMatch(txt, /EventSource/, `${f}: SSE`);
    assert.doesNotMatch(txt, /fetch\(\s*['"`]\//, `${f}: absolutt fetch-sti`);
    assert.doesNotMatch(txt, /(src|href)="\/(?!\/)/, `${f}: absolutt src/href`);
    assert.doesNotMatch(txt, /url\(\s*['"]?\//, `${f}: absolutt url()`);
  }
  assert.ok(fs.existsSync(path.join(DOCS, '.nojekyll')), '.nojekyll');
  assert.ok(!fs.existsSync(path.join(DOCS, 'mobil.html')), 'mobilsiden er fjernet');
  const config = JSON.parse(fs.readFileSync(path.join(DOCS, 'config.json'), 'utf8'));
  assert.strictEqual(config.motivIntervallMinutter, 15);
  assert.strictEqual(config.nattmodus.fra, '18:00');
  assert.strictEqual(config.nattmodus.til, '06:30');
  JSON.parse(fs.readFileSync(path.join(DOCS, 'luker.json'), 'utf8'));
  const fakta = JSON.parse(fs.readFileSync(path.join(DOCS, 'fakta.json'), 'utf8'));
  for (const sesong of Object.values(fakta)) assert.ok(sesong.length >= 15);
});

test('tre informasjonskolonner og lokale ikoner finnes i statisk HTML', () => {
  const html = fs.readFileSync(path.join(DOCS, 'index.html'), 'utf8');
  assert.strictEqual((html.match(/class="info-kolonne/g) || []).length, 3);
  for (const id of ['vaer-hoved', 'familie-bursdag', 'dagens-fakta', 'advent-apne']) assert.match(html, new RegExp(`id="${id}"`));
  assert.ok((html.match(/<svg /g) || []).length >= 4, 'monokrome inline SVG-ikoner');
  assert.match(html, /id="solbue"/);
  assert.match(html, /class="kake-illustrasjon"/);
  assert.match(html, /class="oppdagelse-bilde"/);
  assert.doesNotMatch(html, /🔆|☀️|🌙|🎂|⭐|🎁/, 'ingen emoji-ikoner');
  assert.match(html, /src="fakta\.js"/);
});
