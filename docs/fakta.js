// Dagsfakta: velger én stabil fakta per lokal dato og sesong.
(function (root) {
  function dagNokkel(date) {
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
  }
  function dagens(date, data, sesong) {
    const liste = data && Array.isArray(data[sesong]) ? data[sesong].filter((x) => typeof x === 'string' && x.trim()) : [];
    if (!liste.length) return '';
    const dag = Math.floor(dagNokkel(date));
    return liste[((dag % liste.length) + liste.length) % liste.length];
  }
  const api = { dagens, dagNokkel };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Fakta = api;
})(typeof window !== 'undefined' ? window : globalThis);
