/* =====================================================================
 * servizi/attivita.js
 * Cosa fa:   attività di tutta la giornata (senza orario): es. "Consigli
 *            di classe – programmazioni", "Collegio n.3", "Scrutini".
 *            Si vedono come etichette colorate sotto la data. Carica anche
 *            i calendari scolastici pronti (dati/calendari.js).
 *            Nessuna interfaccia.
 * Dipende:   core/utils.js, core/date.js, core/stato.js, servizi/categorie.js,
 *            servizi/ricorrenze.js, dati/calendari.js
 * Usato da:  ui/settimana.js, ui/scheda-impegno.js, ui/importa.js,
 *            ui/impostazioni.js, avvio.js (allineaCalendari)
 *
 * attivita[]: { id, data, titolo, categoria, note, fonte? }
 *   fonte: calendario pronto da cui arriva (es. 'othoca-2026'), per poterlo ricaricare
 * ===================================================================== */
window.App = window.App || {};

App.Attivita = {
  delGiorno: function (data) {
    return App.Stato.dati.attivita.filter(function (a) { return a.data === data; });
  },

  trova: function (id) {
    return App.Stato.dati.attivita.filter(function (a) { return a.id === id; })[0] || null;
  },

  valida: function (v) {
    if (!String(v.titolo || '').trim()) return 'Scrivi il titolo dell\'attività (es. "Collegio docenti").';
    if (!App.Categorie.trova(v.categoria)) return 'Scegli una categoria: è il colore dell\'attività.';
    if (!App.Date.valida(v.data)) return 'Scegli il giorno dell\'attività.';
    return null;
  },

  crea: function (v) {
    var a = { id: App.Utils.id(), data: v.data, titolo: String(v.titolo).trim(), categoria: v.categoria,
              note: String(v.note || '').trim() };
    if (v.fonte) a.fonte = v.fonte;
    App.Stato.dati.attivita.push(a);
    return a;
  },

  modifica: function (id, v) {
    var a = this.trova(id);
    if (!a) return;
    a.data = v.data; a.titolo = String(v.titolo).trim(); a.categoria = v.categoria; a.note = String(v.note || '').trim();
  },

  elimina: function (id) {
    App.Stato.dati.attivita = App.Stato.dati.attivita.filter(function (a) { return a.id !== id; });
  },

  giaPresente: function (data, titolo) {
    var t = String(titolo).trim().toLowerCase();
    return this.delGiorno(data).some(function (a) { return a.titolo.toLowerCase() === t; });
  },

  /**
   * Carica un calendario pronto: anno scolastico (allarga inizio e fine se
   * serve), chiusure della scuola e attività. Ricaricarlo non crea doppioni:
   * sostituisce ciò che era arrivato dallo stesso calendario.
   * Restituisce { chiusure, attivita }.
   */
  caricaCalendario: function (cal) {
    var anni = App.Stato.dati.impostazioni.anniScolastici;
    var anno = anni.filter(function (a) { return a.inizio <= cal.anno.fine && cal.anno.inizio <= a.fine; })[0];
    if (!anno) {
      anno = { id: App.Utils.id(), nome: cal.anno.nome, inizio: cal.anno.inizio, fine: cal.anno.fine, vacanze: [] };
      anni.push(anno);
    } else {
      if (cal.anno.inizio < anno.inizio) anno.inizio = cal.anno.inizio;
      if (cal.anno.fine > anno.fine) anno.fine = cal.anno.fine;
      anno.vacanze = (anno.vacanze || []).filter(function (v) { return v.fonte !== cal.id; });
    }
    cal.chiusure.forEach(function (c) {
      anno.vacanze.push({ nome: c.nome, dal: c.dal, al: c.al || c.dal, scuola: c.tutte ? '' : cal.scuola, fonte: cal.id });
    });
    App.Stato.dati.attivita = App.Stato.dati.attivita.filter(function (a) { return a.fonte !== cal.id; });
    var self = this, n = 0;
    cal.attivita.forEach(function (a) {
      var dal = a.dal || a.data, al = a.al || dal, d = dal;
      var cat = App.Categorie.trova(a.categoria) ? a.categoria : App.Categorie.elenco()[0].id;
      while (d <= al) {
        if (App.Date.giornoSett(d) !== 7) { self.crea({ data: d, titolo: a.titolo, categoria: cat, fonte: cal.id }); n++; }
        d = App.Date.aggiungiGiorni(d, 1);
      }
    });
    return { chiusure: cal.chiusure.length, attivita: n };
  },

  /**
   * All'avvio: le chiusure arrivate da un calendario pronto prendono la scuola
   * giusta della versione attuale del calendario (es. Natale per tutte le
   * scuole). Restituisce true se ha cambiato qualcosa.
   */
  allineaCalendari: function () {
    var cambiato = false;
    App.Stato.dati.impostazioni.anniScolastici.forEach(function (anno) {
      (anno.vacanze || []).forEach(function (v) {
        if (!v.fonte) return;
        var cal = App.Calendari.filter(function (c) { return c.id === v.fonte; })[0];
        var c = cal && cal.chiusure.filter(function (x) { return x.dal === v.dal; })[0];
        if (!c) return;
        var giusta = c.tutte ? '' : cal.scuola;
        if ((v.scuola || '') !== giusta) { v.scuola = giusta; cambiato = true; }
      });
    });
    return cambiato;
  }
};
