/* =====================================================================
 * dati/leggi-immagine.js
 * Cosa fa:   legge il testo di una foto o immagine con l'OCR (Tesseract,
 *            lingua italiana). La prima volta scarica i dati della lingua.
 * Dipende:   config.js, dati/librerie.js
 * Usato da:  dati/leggi-file.js, dati/leggi-pdf.js (PDF scansionati)
 * ===================================================================== */
window.App = window.App || {};

App.LeggiImmagine = {
  _worker: null,

  _prepara: function (avanzamento) {
    var L = App.Config.librerie.ocr, self = this;
    if (this._worker) return this._worker;
    avanzamento('Preparo il lettore di foto (la prima volta può volerci un minuto)…');
    this._worker = App.Librerie.carica('ocr').then(function (T) {
      return T.createWorker(L.lingua, 1, {
        workerPath: L.worker, corePath: L.core, langPath: L.dati,
        logger: function (m) {
          if (m.status === 'recognizing text') self._avanza('Leggo il testo della foto… ' + Math.round(m.progress * 100) + '%');
          else if (/loading/.test(m.status)) self._avanza('Scarico i dati della lingua italiana… ' + Math.round((m.progress || 0) * 100) + '%');
        }
      });
    }).catch(function (e) { self._worker = null; throw e; });
    return this._worker;
  },

  _avanza: function () {},

  /**
   * Per le tabelle (es. orario): immagine ingrandita, in bianco e nero e
   * senza le linee della griglia, che confondono la lettura.
   */
  _pulisciTabella: function (img) {
    var fonte = img instanceof HTMLCanvasElement ? Promise.resolve(img) : createImageBitmap(img);
    return fonte.then(function (bm) {
      var scala = Math.max(1, 1800 / bm.width);
      var c = document.createElement('canvas');
      c.width = Math.round(bm.width * scala); c.height = Math.round(bm.height * scala);
      var ctx = c.getContext('2d');
      ctx.drawImage(bm, 0, 0, c.width, c.height);
      var dati = ctx.getImageData(0, 0, c.width, c.height), px = dati.data, W = c.width, H = c.height;
      var scuro = new Uint8Array(W * H);
      for (var i = 0; i < W * H; i++) {
        var l = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
        scuro[i] = l < 140 ? 1 : 0;
      }
      var righe = [], colonne = [], x, y, n;
      for (y = 0; y < H; y++) { n = 0; for (x = 0; x < W; x++) n += scuro[y * W + x]; if (n > W * 0.5) righe.push(y); }
      for (x = 0; x < W; x++) { n = 0; for (y = 0; y < H; y++) n += scuro[y * W + x]; if (n > H * 0.5) colonne.push(x); }
      var togli = function (ix) { if (ix >= 0 && ix < W * H) scuro[ix] = 0; };
      righe.forEach(function (y) { for (var d = -2; d <= 2; d++) for (var x = 0; x < W; x++) togli((y + d) * W + x); });
      colonne.forEach(function (x) { for (var d = -2; d <= 2; d++) for (var y = 0; y < H; y++) togli(y * W + x + d); });
      for (i = 0; i < W * H; i++) {
        var v = scuro[i] ? 0 : 255;
        px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v; px[i * 4 + 3] = 255;
      }
      ctx.putImageData(dati, 0, 0);
      return c;
    });
  },

  /** img: File, canvas o immagine. opz.tabella: pulisce la griglia e legge riga per riga. */
  leggi: function (img, avanzamento, opz) {
    var self = this, tabella = opz && opz.tabella;
    this._avanza = avanzamento;
    return this._prepara(avanzamento).then(function (w) {
      if (!tabella) return w.setParameters({ tessedit_pageseg_mode: '3' }).then(function () { return w.recognize(img); });
      return self._pulisciTabella(img).then(function (c) {
        return w.setParameters({ tessedit_pageseg_mode: '6' }).then(function () { return w.recognize(c); });
      });
    }).then(function (r) { return r.data.text || ''; });
  }
};
