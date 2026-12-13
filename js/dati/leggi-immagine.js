/* =====================================================================
 * dati/leggi-immagine.js
 * Cosa fa:   legge il testo di una foto o immagine con l'OCR (Tesseract,
 *            lingua italiana). La prima volta scarica i dati della lingua.
 * Dipende:   config.js, dati/librerie.js
 * Usato da:  dati/leggi-file.js, dati/leggi-pdf.js (PDF scansionati)
 * leggiTabella: per l'orario scolastico (posizione delle parole).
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
      // toglie i tratti lunghi (linee della griglia), anche se la foto è un po' storta:
      // una lettera non ha mai un tratto continuo così lungo
      var lungo = Math.max(110, Math.round(Math.min(W, H) * 0.09)), x, y, k, da;
      var segna = new Uint8Array(W * H);
      for (y = 0; y < H; y++) {
        for (x = 0; x <= W; x++) {
          var dentro = x < W && scuro[y * W + x];
          if (dentro && da === undefined) da = x;
          if (!dentro && da !== undefined) { if (x - da >= lungo) for (k = da; k < x; k++) segna[y * W + k] = 1; da = undefined; }
        }
      }
      for (x = 0; x < W; x++) {
        for (y = 0; y <= H; y++) {
          var dentro2 = y < H && scuro[y * W + x];
          if (dentro2 && da === undefined) da = y;
          if (!dentro2 && da !== undefined) { if (y - da >= lungo) for (k = da; k < y; k++) segna[k * W + x] = 1; da = undefined; }
        }
      }
      // allarga un poco la cancellazione per togliere i bordi sfumati delle linee
      for (i = 0; i < W * H; i++) if (segna[i]) {
        for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) {
          var j = i + dy * W + dx;
          if (j >= 0 && j < W * H) scuro[j] = 0;
        }
      }
      for (i = 0; i < W * H; i++) {
        var v = scuro[i] ? 0 : 255;
        px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v; px[i * 4 + 3] = 255;
      }
      ctx.putImageData(dati, 0, 0);
      return c;
    });
  },

  /** img: File, canvas o immagine. Risolve il testo letto. */
  leggi: function (img, avanzamento) {
    this._avanza = avanzamento;
    return this._prepara(avanzamento).then(function (w) {
      return w.setParameters({ tessedit_pageseg_mode: '3' }).then(function () { return w.recognize(img); });
    }).then(function (r) { return r.data.text || ''; });
  },

  /**
   * Tabella (es. orario): toglie la griglia, legge riga per riga e restituisce
   * anche la posizione di ogni parola: { testo, righe: [[{ t, x0, x1 }]] }
   */
  leggiTabella: function (img, avanzamento) {
    var self = this;
    this._avanza = avanzamento;
    return this._prepara(avanzamento).then(function (w) {
      return self._pulisciTabella(img).then(function (c) {
        return w.setParameters({ tessedit_pageseg_mode: '6' }).then(function () { return w.recognize(c); });
      });
    }).then(function (r) {
      var righe = [];
      (r.data.blocks || []).forEach(function (b) {
        (b.paragraphs || []).forEach(function (p) {
          (p.lines || []).forEach(function (l) {
            righe.push((l.words || []).map(function (w) { return { t: w.text, x0: w.bbox.x0, x1: w.bbox.x1 }; }));
          });
        });
      });
      return { testo: r.data.text || '', righe: righe };
    });
  }
};
