/* =====================================================================
 * servizi/orario-lettura.js
 * Cosa fa:   riempie la griglia dell'orario scolastico da ciò che è stato
 *            letto in un file:
 *            - tabella di Word (celle vere): daGriglia
 *            - foto o PDF con le posizioni delle parole: daParole (ogni
 *              classe va nel giorno della colonna sotto cui si trova, così
 *              le caselle vuote non fanno scivolare le classi)
 *            - solo testo: daTesto (righe che iniziano con un giorno o un'ora)
 *            Corregge gli errori tipici dell'OCR ("12" per 1ª, "SN" per 5N).
 *            Nessuna interfaccia.
 * Dipende:   config.js, core/date.js
 * Usato da:  ui/orario-scuola.js, ui/importa.js (sembraOrario)
 *
 * Esito: { celle: { giorno(1-6): { fascia: 'classe' } }, trovate: numero }
 * ===================================================================== */
window.App = window.App || {};

App.OrarioLettura = {
  RE_GIORNO: /^\W*(lun|mar|mer|gio|ven|sab)/i,
  GIORNI: { lun: 1, mar: 2, mer: 3, gio: 4, ven: 5, sab: 6 },
  // "1", "1ª", "1a", "1°", e "12" / "19" (l'OCR legge ª e ° come 2 o 9)
  RE_ORDINE: /^\W*([1-8])(?:\s*(?:ª|°|º|\^|a|o|2|9))?\s*(?:ora)?\W*$/i,
  RE_ORARIO: /^\W*(\d{1,2})[:.](\d{2})/,

  /** Corregge e riconosce una classe (es. "3G", "SN" -> "5N"). null se non lo è. */
  classe: function (t) {
    t = String(t || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    // correzioni solo su due caratteri (es. "SN"), per non scambiare parole come "SAB" per classi
    if (t.length === 2) t = t.replace(/^S/, '5').replace(/^[IL]/, '1').replace(/^Z/, '2');
    var m = /^([1-5])([A-Z]{1,2})$/.exec(t);
    return m ? m[1] + m[2] : null;
  },

  /** Indice della fascia da un'etichetta di riga ("1ª", "12", "8:00"), o -1. */
  fasciaDa: function (t, fasce) {
    var o = this.RE_ORARIO.exec(t || '');
    if (o) {
      var min = +o[1] * 60 + +o[2], D = App.Date, idx = -1;
      fasce.forEach(function (f, i) { if (D.minuti(f.inizio) === min) idx = i; });
      return idx;
    }
    var m = this.RE_ORDINE.exec(t || '');
    return m && +m[1] <= fasce.length ? +m[1] - 1 : -1;
  },

  /** Classi in una sequenza di pezzi di testo, unendo "1B" + "ALB". */
  _classiDa: function (pezzi) {
    var out = [], self = this;
    pezzi.forEach(function (p) {
      var testo = String(p.t || '').trim();
      if (/^ALB\W*$/i.test(testo) && out.length && !/ALB$/.test(out[out.length - 1].c)) {
        out[out.length - 1].c += ' ALB';
        out[out.length - 1].x1 = p.x1;
        return;
      }
      var c = self.classe(testo);
      if (c) out.push({ c: c, x0: p.x0, x1: p.x1 });
    });
    return out;
  },

  _esito: function (celle) {
    var n = 0;
    Object.keys(celle).forEach(function (g) { n += Object.keys(celle[g]).length; });
    return { celle: celle, trovate: n };
  },

  /** Tabella di celle (righe di testi), es. da Word. */
  daGriglia: function (righe, fasce) {
    var self = this, celle = {}, colonne = null, prossima = 0;
    righe.forEach(function (r) {
      if (!colonne) {
        var c = {};
        r.forEach(function (t, j) { var g = self.RE_GIORNO.exec(t || ''); if (g) c[j] = self.GIORNI[g[1].toLowerCase()]; });
        if (Object.keys(c).length >= 3) colonne = c;
        return;
      }
      var idx = self.fasciaDa(r[0], fasce);
      if (idx < 0) idx = prossima;
      if (idx >= fasce.length) return;
      prossima = idx + 1;
      Object.keys(colonne).forEach(function (j) {
        var cl = self._classiDa(String(r[j] || '').split(/\s+/).map(function (t) { return { t: t }; }));
        if (cl.length) { celle[colonne[j]] = celle[colonne[j]] || {}; celle[colonne[j]][idx] = cl[0].c; }
      });
    });
    return this._esito(celle);
  },

  /**
   * Righe di parole con la posizione orizzontale: [[{ t, x0, x1 }]] (foto, PDF).
   * Serve una riga di intestazione con almeno 3 giorni.
   */
  daParole: function (righe, fasce) {
    var self = this, celle = {}, colonne = null, prossima = 0;
    righe.forEach(function (parole) {
      if (!parole.length) return;
      if (!colonne) {
        var c = parole.filter(function (p) { return self.RE_GIORNO.test(p.t); }).map(function (p) {
          return { g: self.GIORNI[self.RE_GIORNO.exec(p.t)[1].toLowerCase()], x: (p.x0 + p.x1) / 2 };
        });
        if (c.length >= 3) colonne = c;
        return;
      }
      var passo = colonne.length > 1 ? (colonne[colonne.length - 1].x - colonne[0].x) / (colonne.length - 1) : 100;
      var prima = parole[0], resto = parole;
      var idx = -1;
      if ((prima.x0 + prima.x1) / 2 < colonne[0].x - passo / 2) {   // etichetta dell'ora a sinistra
        idx = self.fasciaDa(prima.t, fasce);
        resto = parole.slice(1);
      }
      var classi = self._classiDa(resto);
      if (!classi.length) return;
      if (idx < 0) idx = prossima;
      if (idx >= fasce.length) return;
      prossima = idx + 1;
      classi.forEach(function (k) {
        var x = (k.x0 + k.x1) / 2, migliore = null, dist = Infinity;
        colonne.forEach(function (c) { var d = Math.abs(c.x - x); if (d < dist) { dist = d; migliore = c; } });
        if (migliore && dist <= passo * 0.75) { celle[migliore.g] = celle[migliore.g] || {}; celle[migliore.g][idx] = k.c; }
      });
    });
    return this._esito(celle);
  },

  /** Solo testo: righe che iniziano con un giorno (giorni sulle righe) o con un'ora (in ordine). */
  daTesto: function (testo, fasce) {
    var self = this, nG = App.Config.giorniScuola;
    var perGiorni = {}, perOre = {};
    String(testo || '').split('\n').forEach(function (r) {
      var parole = r.trim().split(/\s+/).filter(function (x) { return x; });
      if (!parole.length) return;
      var g = self.RE_GIORNO.exec(parole[0]);
      if (g && !self.classe(parole[0])) {
        var cl = self._classiDa(parole.slice(1).map(function (t) { return { t: t }; }));
        var giorno = self.GIORNI[g[1].toLowerCase()];
        if (cl.length) { perGiorni[giorno] = {}; cl.slice(0, fasce.length).forEach(function (c, i) { perGiorni[giorno][i] = c.c; }); }
        return;
      }
      var idx = self.fasciaDa(parole[0], fasce);
      if (idx < 0) return;
      self._classiDa(parole.slice(1).map(function (t) { return { t: t }; })).slice(0, nG).forEach(function (c, j) {
        perOre[j + 1] = perOre[j + 1] || {}; perOre[j + 1][idx] = c.c;
      });
    });
    var a = this._esito(perGiorni), b = this._esito(perOre);
    return a.trovate >= b.trovate ? a : b;
  },

  /** Sceglie il modo migliore secondo ciò che è stato letto: { testo, righe?, griglia? } */
  leggi: function (letto, fasce) {
    // le celle vere (Word) e le posizioni (foto, PDF) mettono le classi nel giorno giusto:
    // si preferiscono al solo testo, se trovano quasi tutte le classi
    var testo = this.daTesto(letto.testo, fasce);
    var griglia = letto.griglia ? this.daGriglia(letto.griglia, fasce) : null;
    if (griglia && griglia.trovate) return griglia;
    var parole = letto.righe ? this.daParole(letto.righe, fasce) : null;
    if (parole && parole.trovate && parole.trovate >= testo.trovate * 0.7) return parole;
    return testo;
  },

  /** Il testo sembra un orario scolastico? (giorni della settimana e almeno 4 classi) */
  sembraOrario: function (testo) {
    var t = String(testo || ''), self = this;
    var giorni = (t.match(/\b(luned|marted|mercoled|gioved|venerd)/gi) || []).length;
    var classi = t.split(/\s+/).filter(function (p) { return self.classe(p); }).length;
    return giorni >= 3 && classi >= 4;
  }
};
