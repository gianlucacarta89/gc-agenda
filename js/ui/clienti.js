/* =====================================================================
 * ui/clienti.js
 * Cosa fa:   finestra "👥 Clienti personal": aggiungere, rinominare e
 *            togliere i nomi dell'elenco usato nella scheda del nuovo
 *            impegno. Gli impegni già in agenda non cambiano.
 * Dipende:   core/*, servizi/clienti.js
 * Usato da:  ui/impostazioni.js
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.Clienti = {
  _lista: [],

  _righe: function () {
    var U = App.Utils;
    if (!this._lista.length) return '<p class="vuoto">Nessun cliente. Aggiungili qui o direttamente dalla scheda del nuovo impegno.</p>';
    return this._lista.map(function (c, i) {
      return '<div class="cl-riga"><input data-i="' + i + '" value="' + U.esc(c.nome) + '" maxlength="60">' +
        '<button class="btn-mini rosso" data-togli="' + i + '" title="Togli dall\'elenco">✕</button></div>';
    }).join('');
  },

  apri: function () {
    var self = this;
    this._lista = App.Utils.copia(App.Clienti.elenco());
    var iniziale = JSON.stringify(this._lista);
    App.Avvisi.finestra({
      titolo: 'Clienti personal', icona: '👥',
      html: '<p class="piccolo">I nomi compaiono nella scheda del nuovo impegno quando scegli "Lezioni personal". ' +
        'Togliere o rinominare un cliente non cambia gli impegni già in agenda.</p>' +
        '<div id="cl-elenco">' + this._righe() + '</div>' +
        '<div class="pers-nuovo"><input id="cl-nome" maxlength="60" placeholder="Nuovo cliente (nome e cognome)">' +
        '<button type="button" class="btn btn-blu" id="cl-aggiungi">＋ Aggiungi</button></div>',
      pulsanti: [{ testo: 'Annulla', classe: 'neutro', valore: 'annulla' }, { testo: '💾 Salva', classe: 'verde', valore: 'salva' }],
      puoChiudere: function () {
        if (JSON.stringify(self._lista) === iniziale) return true;
        return App.Avvisi.conferma('Chiudere senza salvare?', 'Le modifiche all\'elenco dei clienti andranno perse.',
          { si: 'Chiudi senza salvare', classe: 'rosso', no: 'Torna all\'elenco', icona: '⚠️' });
      },
      prima: function (valore) {
        if (valore !== 'salva') return true;
        App.Clienti.sostituisci(self._lista);
        App.Stato.salva();
        App.Avvisi.toast('Elenco dei clienti salvato.', 'ok');
        return true;
      },
      aperta: function (f) {
        var box = f.querySelector('#cl-elenco');
        box.addEventListener('input', function (e) { if (e.target.dataset.i) self._lista[+e.target.dataset.i].nome = e.target.value; });
        box.addEventListener('click', function (e) {
          if (e.target.dataset.togli === undefined) return;
          self._lista.splice(+e.target.dataset.togli, 1);
          box.innerHTML = self._righe();
        });
        var aggiungi = function () {
          var campo = f.querySelector('#cl-nome'), nome = campo.value.replace(/\s+/g, ' ').trim();
          if (!nome) return;
          if (!self._lista.some(function (c) { return c.nome.toLowerCase() === nome.toLowerCase(); }))
            self._lista.push({ id: App.Utils.id(), nome: nome });
          campo.value = '';
          box.innerHTML = self._righe();
        };
        f.querySelector('#cl-aggiungi').onclick = aggiungi;
        f.querySelector('#cl-nome').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); aggiungi(); } });
      }
    });
  }
};
