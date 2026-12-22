// Lokal testserver for familieskjermen. Selve siden er statisk og ligger i docs/ (publiseres med GitHub Pages).
// Start med: npm start  →  http://localhost:3000
// Ved oppstart oppdateres docs/scenes/motiver.json fra SVG-filene og registrerte videoer.
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const ROOT = path.join(__dirname, 'docs');
const MANIFEST = path.join(ROOT, 'scenes', 'motiver.json');

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.mp4': 'video/mp4', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
};

// Motivbiblioteket: SVG-filer under docs/scenes/<sesong>/ og registrerte MP4-er.
function listMotiver(root = ROOT) {
  const dir = path.join(root, 'scenes');
  const motiver = [];
  let mapper = [];
  try { mapper = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort(); } catch { return motiver; }
  for (const sesong of mapper) {
    if (!/^[\w-]+$/.test(sesong)) continue;
    for (const fil of fs.readdirSync(path.join(dir, sesong)).filter((f) => f.endsWith('.svg')).sort()) {
      const id = fil.slice(0, -4);
      if (!/^[\w-]+$/.test(id)) continue;
      let navn = id, overraskelser = [];
      try {
        const head = fs.readFileSync(path.join(dir, sesong, fil), 'utf8').slice(0, 4000);
        const n = head.match(/data-navn="([^"]*)"/) || head.match(/<title>([^<]*)<\/title>/);
        if (n) navn = n[1];
        const o = head.match(/data-overraskelser="([^"]*)"/);
        if (o) overraskelser = o[1].split(/\s+/).filter(Boolean);
      } catch { continue; }
      motiver.push({ id: `${sesong}/${id}`, sesong, navn, fil: `scenes/${sesong}/${fil}`, overraskelser });
    }
  }
  const videoMap = {
    juletorg: { sesong: 'jul', navn: 'Juletorg', periode: 'juletorg' },
    smaby: { sesong: 'jul', navn: 'Småby', periode: 'juletorg' },
    rosa_julemarked: { sesong: 'jul', navn: 'Rosa julemarked', periode: 'juletorg' },
    skidalen: { sesong: 'vinter', navn: 'Skidalen', periode: 'skidalen' },
  };
  const media = path.join(root, 'media');
  try {
    for (const fil of fs.readdirSync(media).filter((f) => f.endsWith('.mp4')).sort()) {
      const id = fil.slice(0, -4), meta = videoMap[id], poster = `${id}.png`;
      if (!meta || !fs.existsSync(path.join(media, poster))) continue;
      motiver.push(Object.assign({
        id: `media/${id}`, type: 'video', fil: `media/${fil}`, poster: `media/${poster}`, overraskelser: [],
      }, meta));
    }
  } catch { /* media er valgfritt */ }
  return motiver;
}
const manifestTekst = (motiver = listMotiver()) => JSON.stringify({ motiver }, null, 2) + '\n';

// Skriver docs/scenes/motiver.json bare hvis innholdet er endret. Returnerer true ved endring.
function lagMotivliste() {
  const ny = manifestTekst();
  let gammel = '';
  try { gammel = fs.readFileSync(MANIFEST, 'utf8'); } catch { /* finnes ikke ennå */ }
  if (gammel === ny) return false;
  fs.writeFileSync(MANIFEST, ny);
  return true;
}

function serveStatic(req, res, pathname) {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  if (pathname.endsWith('/')) pathname += 'index.html';
  const file = path.normalize(path.join(ROOT, pathname));
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  // Lokalt serveres motivlisten fersk, så nye motivfiler dukker opp uten omstart.
  if (file === MANIFEST) {
    res.writeHead(200, { 'Content-Type': TYPES['.json'], 'Cache-Control': 'no-cache' });
    return res.end(req.method === 'HEAD' ? undefined : manifestTekst());
  }
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Fant ikke siden'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : body);
  });
}

const server = http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400); return res.end(); }
  serveStatic(req, res, pathname);
});

if (require.main === module) {
  if (process.argv.includes('--motiver')) {
    console.log(lagMotivliste() ? `Oppdaterte ${path.relative(process.cwd(), MANIFEST)} (${listMotiver().length} motiver).` : 'motiver.json er allerede oppdatert.');
    process.exit(0);
  }
  try { if (lagMotivliste()) console.log('Oppdaterte docs/scenes/motiver.json – husk å ta den med i neste commit.'); } catch (e) { console.warn(`Kunne ikke skrive motiver.json: ${e.message}`); }
  server.listen(PORT, HOST, () => {
    console.log(`Familieskjermen (lokal test av docs/) kjører på http://localhost:${PORT}`);
    if (HOST === '0.0.0.0') {
      for (const list of Object.values(os.networkInterfaces())) {
        for (const a of list || []) if (a.family === 'IPv4' && !a.internal) console.log(`  i hjemmenettet: http://${a.address}:${PORT}`);
      }
    }
    console.log('Trykk Ctrl+C for å stoppe.');
  });
}

module.exports = { server, listMotiver, manifestTekst, lagMotivliste };
