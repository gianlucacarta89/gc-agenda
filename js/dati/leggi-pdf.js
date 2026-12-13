/* =====================================================================
 * dati/leggi-pdf.js
 * Cosa fa:   estrae il testo da un PDF, riga per riga. Se il PDF è una
 *            scansione (senza testo), trasforma le prime pagine in
 *            immagini e le passa all'OCR.
 * Dipende:   config.js, dati/librerie.js, dati/leggi-immagine.js
 * Usato da:  dati/leggi-file.js
 * ===================================================================== */
window.App = window.App || {};

App.LeggiPdf = {
  /** Righe di parole con la posizione orizzontale (per le tabelle). */
  _righePagina: function (contenuto) {
    var righe = [];
    contenuto.items.forEach(function (it) {
      if (!it.str || !it.str.trim()) return;
      var y = Math.round(it.transform[5]), x = it.transform[4], w = it.width || it.str.length * 5;
      var r = righe.filter(function (q) { return Math.abs(q.y - y) <= 3; })[0];
      if (!r) { r = { y: y, parole: [] }; righe.push(r); }
      var pezzi = it.str.split(/(\s+)/), pos = 0, n = it.str.length || 1;
      pezzi.forEach(function (p) {
        if (p.trim()) r.parole.push({ t: p, x0: x + w * pos / n, x1: x + w * (pos + p.length) / n });
        pos += p.length;
      });
    });
    righe.sort(function (a, b) { return b.y - a.y; });
    return righe.map(function (r) { return r.parole.sort(function (a, b) { return a.x0 - b.x0; }); });
  },

  /** Testo di una pagina: unisce i pezzi della stessa riga (stessa altezza). */
  _testoPagina: function (contenuto) {
    var righe = [];
    contenuto.items.forEach(function (it) {
      if (!it.str) return;
      var y = Math.round(it.transform[5]), x = it.transform[4];
      var r = righe.filter(function (q) { return Math.abs(q.y - y) <= 3; })[0];
      if (!r) { r = { y: y, pezzi: [] }; righe.push(r); }
      r.pezzi.push({ x: x, s: it.str });
    });
    righe.sort(function (a, b) { return b.y - a.y; });
    return righe.map(function (r) {
      return r.pezzi.sort(function (a, b) { return a.x - b.x; }).map(function (p) { return p.s; }).join(' ');
    }).join('\n');
  },

  /** Risolve il testo; con opz.tabella risolve { testo, righe } (righe con le posizioni). */
  leggi: function (file, avanzamento, opz) {
    var self = this, L = App.Config.librerie.pdf, tabella = opz && opz.tabella, righe = [];
    return App.Librerie.carica('pdf').then(function (pdfjs) {
      pdfjs.GlobalWorkerOptions.workerSrc = L.worker;
      return file.arrayBuffer().then(function (buf) { return pdfjs.getDocument({ data: buf }).promise; });
    }).then(function (doc) {
      var n = Math.min(doc.numPages, L.maxPagine), testi = [], catena = Promise.resolve();
      for (var i = 1; i <= n; i++) (function (i) {
        catena = catena.then(function () {
          avanzamento('Leggo la pagina ' + i + ' di ' + n + '…');
          return doc.getPage(i).then(function (pg) { return pg.getTextContent(); })
            .then(function (c) { testi.push(self._testoPagina(c)); if (tabella) righe = righe.concat(self._righePagina(c)); });
        });
      })(i);
      return catena.then(function () {
        var testo = testi.join('\n');
        if (testo.replace(/\s/g, '').length >= 20) return tabella ? { testo: testo, righe: righe } : testo;
        return self._scansione(doc, avanzamento, tabella);   // PDF fatto di immagini
      });
    });
  },

  _scansione: function (doc, avanzamento, tabella) {
    var n = Math.min(doc.numPages, App.Config.librerie.pdf.maxPagineOcr), testi = [], righe = [], catena = Promise.resolve();
    for (var i = 1; i <= n; i++) (function (i) {
      catena = catena.then(function () {
        avanzamento('Il PDF è una scansione: leggo la pagina ' + i + ' di ' + n + ' come foto…');
        return doc.getPage(i).then(function (pg) {
          var vista = pg.getViewport({ scale: 2 });
          var c = document.createElement('canvas');
          c.width = vista.width; c.height = vista.height;
          return pg.render({ canvasContext: c.getContext('2d'), viewport: vista }).promise.then(function () {
            return tabella ? App.LeggiImmagine.leggiTabella(c, avanzamento) : App.LeggiImmagine.leggi(c, avanzamento);
          });
        }).then(function (t) {
          if (tabella) { testi.push(t.testo); righe = righe.concat(t.righe); } else testi.push(t);
        });
      });
    })(i);
    return catena.then(function () { return tabella ? { testo: testi.join('\n'), righe: righe } : testi.join('\n'); });
  }
};
