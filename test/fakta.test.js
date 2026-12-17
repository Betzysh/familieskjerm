const test = require('node:test');
const assert = require('node:assert');
const fakta = require('../docs/fakta.json');
const F = require('../docs/fakta');

test('minst 15 korte fakta per sesong', () => {
  for (const sesong of ['jul', 'vinter', 'paske', 'var', 'mai17', 'sommer', 'host']) {
    assert.ok(Array.isArray(fakta[sesong]), sesong);
    assert.ok(fakta[sesong].length >= 15, sesong);
    assert.ok(fakta[sesong].every((x) => typeof x === 'string' && x.length >= 30 && x.length <= 130), sesong);
  }
});

test('dagsfakta er stabil gjennom dagen og skifter bare med dato', () => {
  const morgen = new Date(2026, 11, 17, 8);
  const kveld = new Date(2026, 11, 17, 22);
  assert.strictEqual(F.dagens(morgen, fakta, 'jul'), F.dagens(kveld, fakta, 'jul'));
  assert.strictEqual(F.dagens(new Date(2026, 11, 18, 8), fakta, 'jul'),
    fakta.jul[(F.dagNokkel(new Date(2026, 11, 18)) % fakta.jul.length + fakta.jul.length) % fakta.jul.length]);
});
