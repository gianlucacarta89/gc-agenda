/* =====================================================================
 * servizi/ricorrenze.js
 * Cosa fa:   anni scolastici e vacanze; calcola in quali giorni cade un
 *            impegno ripetuto; restituisce tutti gli eventi di un periodo
 *            (impegni singoli + giorni delle serie). Nessuna interfaccia.
 * Dipende:   config.js, core/date.js, core/stato.js, servizi/festivita.js
 * Usato da:  servizi/impegni.js, ui/settimana.js, ui/scheda-impegno.js
 * ===================================================================== */
window.App = window.App || {};

App.Ricorrenze = {
  /** Anno scolastico che contiene la data, o null. */
  annoDi: function (data) {
    var anni = App.Stato.dati.impostazioni.anniScolastici;
    for (var i = 0; i < anni.length; i++)
      if (data >= anni[i].inizio && data <= anni[i].fine) return anni[i];
    return null;
  },

  /** Scuola ('othoca', 'deodato'…) a cui appartiene una categoria, o '' se nessuna. */
  scuolaDiCategoria: function (categoria) {
    var sc = App.Config.riconoscimento.scuole;
    for (var i = 0; i < sc.length; i++)
      if ([sc[i].lezioni, sc[i].cdc, sc[i].coll].indexOf(categoria) >= 0) return sc[i].id;
    return '';
  },

  /**
   * Vacanza che contiene la data, o null. Una vacanza con "scuola" vale solo
   * per quella scuola; senza scuola vale per tutte. Senza "scuola" richiesta
   * si considerano tutte le vacanze.
   */
  vacanzaDi: function (data, scuola) {
    var anno = this.annoDi(data);
    if (!anno) return null;
    var v = anno.vacanze || [];
    for (var i = 0; i < v.length; i++)
      if (data >= v[i].dal && data <= v[i].al && (scuola === undefined || !v[i].scuola || v[i].scuola === scuola)) return v[i];
    return null;
  },

  /** Vacanze del giorno per l'intestazione: tutte, con la scuola. */
  vacanzeDel: function (data) {
    var anno = this.annoDi(data);
    return anno ? (anno.vacanze || []).filter(function (v) { return data >= v.dal && data <= v.al; }) : [];
  },

  giornoDiScuola: function (data, scuola) {
    return !!this.annoDi(data) && !this.vacanzaDi(data, scuola || '') && !App.Festivita.festaDi(data);
  },

  /** La serie cade in quella data? (giorno della settimana, periodo, scuola, eccezioni) */
  cadeIl: function (s, data, ignoraEccezioni) {
    if (App.Date.giornoSett(data) !== s.giorno) return false;
    if (data < s.dal) return false;
    if (s.al && data > s.al) return false;
    if (s.soloScuola && !this.giornoDiScuola(data, this.scuolaDiCategoria(s.categoria))) return false;
    if (!ignoraEccezioni && (s.eccezioni || []).indexOf(data) >= 0) return false;
    return true;
  },

  /** Esiste almeno un giorno della serie (eccezioni comprese) nel suo periodo? */
  haGiorni: function (s) {
    if (s.al && s.al < s.dal) return false;
    if (!s.al) return true;
    var d = s.dal;
    while (d <= s.al) {
      if (this.cadeIl(s, d, true)) return true;
      d = App.Date.aggiungiGiorni(d, 1);
    }
    return false;
  },

  /** Tutti gli eventi tra due date (comprese), pronti da disegnare. */
  eventiPeriodo: function (dal, al) {
    var out = [];
    App.Stato.dati.impegni.forEach(function (i) {
      if (i.data >= dal && i.data <= al)
        out.push({ chiave: 'i:' + i.id, tipo: 'singolo', rif: i.id, data: i.data, inizio: i.inizio, fine: i.fine,
                   titolo: i.titolo, categoria: i.categoria, note: i.note || '', link: i.link || '',
                   avviso: i.avviso == null ? null : i.avviso });
    });
    var self = this;
    App.Stato.dati.serie.forEach(function (s) {
      var d = dal;
      while (d <= al) {
        if (self.cadeIl(s, d))
          out.push({ chiave: 's:' + s.id + '@' + d, tipo: 'serie', rif: s.id, data: d, inizio: s.inizio, fine: s.fine,
                     titolo: s.titolo, categoria: s.categoria, note: s.note || '', link: s.link || '',
                     avviso: s.avviso == null ? null : s.avviso });
        d = App.Date.aggiungiGiorni(d, 1);
      }
    });
    return out;
  }
};
