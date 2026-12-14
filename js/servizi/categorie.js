/* =====================================================================
 * servizi/categorie.js
 * Cosa fa:   elenco delle categorie (voci della legenda) in uso: quelle
 *            modificate dall'utente, salvate nelle impostazioni, oppure
 *            quelle iniziali di config.js. Controlli e colore del testo
 *            calcolato in automatico. Nessuna interfaccia.
 * Dipende:   config.js, core/utils.js, core/stato.js
 * Usato da:  servizi/impegni.js, ui/settimana.js, ui/scheda-impegno.js,
 *            ui/legenda.js, ui/modifica-legenda.js
 * ===================================================================== */
window.App = window.App || {};

App.Categorie = {
  /** Voci in uso, nell'ordine della legenda. */
  elenco: function () {
    var personali = App.Stato.dati.impostazioni.categorie;
    return (Array.isArray(personali) && personali.length) ? personali : App.Config.categorie;
  },

  /** Voce con quell'id, o null. */
  trova: function (id) {
    var l = this.elenco();
    for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i];
    return null;
  },

  /** Raggruppa per "gruppo", mantenendo l'ordine: [{ gruppo, voci: [] }] */
  perGruppo: function () {
    var out = [], idx = {};
    this.elenco().forEach(function (c) {
      if (idx[c.gruppo] === undefined) { idx[c.gruppo] = out.length; out.push({ gruppo: c.gruppo, voci: [] }); }
      out[idx[c.gruppo]].voci.push(c);
    });
    return out;
  },

  /** Colore delle scritte adatto allo sfondo: bianco sugli scuri, quasi nero sui chiari. */
  testoPer: function (colore) {
    var m = /^#([0-9a-f]{6})$/i.exec(colore || '');
    if (!m) return '#ffffff';
    var n = parseInt(m[1], 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    var lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return lum > 0.6 ? '#1f2328' : '#ffffff';
  },

  /** Quanti impegni (singoli e ripetuti) usano quella categoria. */
  inUso: function (id) {
    var d = App.Stato.dati;
    return d.impegni.filter(function (i) { return i.categoria === id; }).length +
           d.serie.filter(function (s) { return s.categoria === id; }).length;
  },

  /** Controlla una lista modificata. Restituisce l'errore o null. */
  valida: function (lista) {
    if (!lista.length) return 'La legenda deve avere almeno una voce.';
    for (var i = 0; i < lista.length; i++) {
      var c = lista[i];
      if (!String(c.nome || '').trim()) return 'Voce n. ' + (i + 1) + ': scrivi il nome (es. "Lezioni").';
      if (!/^#[0-9a-f]{6}$/i.test(c.colore || '')) return 'Voce "' + c.nome + '": scegli un colore.';
    }
    return null;
  },

  /** Salva la lista (pulita, con il colore del testo calcolato). */
  salva: function (lista) {
    var self = this;
    App.Stato.dati.impostazioni.categorie = lista.map(function (c) {
      return { id: c.id || App.Utils.id(), gruppo: String(c.gruppo || '').trim() || 'Altro', nome: String(c.nome).trim(),
               colore: c.colore.toLowerCase(), testo: self.testoPer(c.colore), lezione: !!c.lezione };
    });
    return App.Stato.salva();
  },

  /** Torna alle voci iniziali di config.js. */
  ripristina: function () {
    delete App.Stato.dati.impostazioni.categorie;
    return App.Stato.salva();
  },

  /**
   * All'avvio: nelle legende modificate prima della v1.15, "Lavoro e salute"
   * si divide in "Lezioni personal" e "Visite e analisi mediche" (menu Tipo).
   * Restituisce true se ha cambiato qualcosa.
   */
  allinea: function () {
    var l = App.Stato.dati.impostazioni.categorie, cambiato = false;
    if (!Array.isArray(l)) return false;
    l.forEach(function (c) {
      if (c.gruppo !== 'Lavoro e salute') return;
      if (c.id === 'personal') { c.gruppo = 'Lezioni personal'; cambiato = true; }
      if (c.id === 'medico') { c.gruppo = 'Visite e analisi mediche'; cambiato = true; }
    });
    return cambiato;
  }
};
