/* =====================================================================
 * ui/modifica-legenda.js
 * Cosa fa:   finestra "🎨 Modifica legenda": cambiare nome, gruppo e
 *            colore delle voci, spostarle, aggiungerne o toglierne,
 *            tornare alle voci iniziali. Si salva solo con 💾 Salva.
 * Dipende:   core/*, servizi/categorie.js, ui/settimana.js
 * Usato da:  ui/impostazioni.js, ui/legenda.js (pulsante ✏️ Modifica legenda)
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.ModificaLegenda = {
  _lista: [],

  _righe: function () {
    var U = App.Utils, n = this._lista.length;
    var gruppi = [];
    this._lista.forEach(function (c) { if (c.gruppo && gruppi.indexOf(c.gruppo) < 0) gruppi.push(c.gruppo); });
    return '<datalist id="ml-gruppi">' + gruppi.map(function (g) { return '<option value="' + U.esc(g) + '">'; }).join('') + '</datalist>' +
      this._lista.map(function (c, i) {
        var uso = c.id ? App.Categorie.inUso(c.id) : 0;
        return '<div class="ml-voce" style="--c:' + c.colore + ';--t:' + App.Categorie.testoPer(c.colore) + '">' +
          '<input type="color" data-i="' + i + '" data-c="colore" value="' + c.colore + '" title="Colore">' +
          '<div class="ml-campi">' +
            '<input data-i="' + i + '" data-c="gruppo" list="ml-gruppi" value="' + U.esc(c.gruppo) + '" placeholder="Gruppo (es. Scuola Othoca)">' +
            '<input data-i="' + i + '" data-c="nome" value="' + U.esc(c.nome) + '" placeholder="Nome (es. Lezioni)">' +
            '<div class="ml-sotto"><span class="ml-anteprima">' + (U.esc(c.nome) || 'Anteprima') + '</span>' +
            '<label class="spunta piccola"><input type="checkbox" data-i="' + i + '" data-c="lezione"' + (c.lezione ? ' checked' : '') + '> lezione</label>' +
            '<span class="piccolo">' + (uso ? 'usata da ' + uso + (uso === 1 ? ' impegno' : ' impegni') : 'non usata') + '</span></div>' +
          '</div>' +
          '<div class="ml-azioni">' +
            '<button class="btn-mini neutro" data-su="' + i + '"' + (i === 0 ? ' disabled' : '') + ' title="Sposta su">▲</button>' +
            '<button class="btn-mini neutro" data-giu="' + i + '"' + (i === n - 1 ? ' disabled' : '') + ' title="Sposta giù">▼</button>' +
            '<button class="btn-mini rosso" data-togli="' + i + '" title="Togli">✕</button>' +
          '</div></div>';
      }).join('');
  },

  apri: function () {
    var self = this;
    this._lista = App.Utils.copia(App.Categorie.elenco());
    var iniziale = JSON.stringify(this._lista);
    var html =
      '<p class="piccolo">Cambia nome, gruppo e colore: gli impegni già inseriti, anche degli anni passati, prendono subito il nuovo colore. ' +
      '"Lezione" fa proporre "solo nei periodi di scuola" quando ripeti l\'impegno.</p>' +
      '<div id="ml-elenco">' + this._righe() + '</div>' +
      '<div class="riga-pulsanti"><button class="btn btn-blu" id="ml-nuova">＋ Nuova voce</button>' +
      '<button class="btn btn-neutro" id="ml-iniziali">↺ Torna alle voci iniziali</button></div>';

    App.Avvisi.finestra({
      titolo: 'Modifica legenda', icona: '🎨', html: html, larga: true,
      pulsanti: [{ testo: 'Annulla', classe: 'neutro', valore: 'annulla' }, { testo: '💾 Salva', classe: 'verde', valore: 'salva' }],
      puoChiudere: function () {
        if (JSON.stringify(self._lista) === iniziale) return true;
        return App.Avvisi.conferma('Chiudere senza salvare?', 'Le modifiche alla legenda andranno perse.',
          { si: 'Chiudi senza salvare', classe: 'rosso', no: 'Torna alla legenda', icona: '⚠️' });
      },
      prima: function (valore) {
        if (valore !== 'salva') return true;
        var err = App.Categorie.valida(self._lista);
        if (err) { App.Avvisi.toast(err, 'errore', null, 6000); return false; }
        App.Categorie.salva(self._lista);
        App.UI.Settimana.disegna();
        App.Avvisi.toast('Legenda salvata.', 'ok');
        return true;
      },
      aperta: function (f, chiudi) { self._collega(f, chiudi); }
    });
  },

  _collega: function (f, chiudi) {
    var self = this, box = f.querySelector('#ml-elenco');
    var ridisegna = function () { box.innerHTML = self._righe(); };

    box.addEventListener('input', function (e) {
      var t = e.target, c = self._lista[+t.dataset.i];
      if (!c || !t.dataset.c) return;
      c[t.dataset.c] = t.type === 'checkbox' ? t.checked : t.value;
      var voce = t.closest('.ml-voce');
      if (t.dataset.c === 'colore') {
        voce.style.setProperty('--c', t.value);
        voce.style.setProperty('--t', App.Categorie.testoPer(t.value));
      }
      if (t.dataset.c === 'nome') voce.querySelector('.ml-anteprima').textContent = t.value || 'Anteprima';
    });
    box.addEventListener('change', function (e) { if (e.target.type === 'checkbox') self._lista[+e.target.dataset.i].lezione = e.target.checked; });

    box.addEventListener('click', function (e) {
      var t = e.target.closest('button');
      if (!t) return;
      var L = self._lista, i;
      if (t.dataset.su !== undefined) { i = +t.dataset.su; L.splice(i - 1, 0, L.splice(i, 1)[0]); ridisegna(); }
      else if (t.dataset.giu !== undefined) { i = +t.dataset.giu; L.splice(i + 1, 0, L.splice(i, 1)[0]); ridisegna(); }
      else if (t.dataset.togli !== undefined) {
        i = +t.dataset.togli;
        var uso = L[i].id ? App.Categorie.inUso(L[i].id) : 0;
        if (uso) {
          App.Avvisi.toast('"' + L[i].nome + '" è usata da ' + uso + ' impegni: non si può togliere. Puoi cambiarle nome e colore.', 'errore', null, 7000);
          return;
        }
        if (L.length === 1) { App.Avvisi.toast('La legenda deve avere almeno una voce.', 'errore'); return; }
        L.splice(i, 1); ridisegna();
      }
    });

    f.querySelector('#ml-nuova').onclick = function () {
      var ultimo = self._lista[self._lista.length - 1];
      self._lista.push({ id: App.Utils.id(), gruppo: ultimo ? ultimo.gruppo : 'Altro', nome: '', colore: '#3b82f6', lezione: false });
      ridisegna();
      var campi = box.querySelectorAll('[data-c="nome"]');
      campi[campi.length - 1].focus();
    };

    f.querySelector('#ml-iniziali').onclick = function () {
      var idIniziali = App.Config.categorie.map(function (c) { return c.id; });
      var perse = App.Categorie.elenco().filter(function (c) {
        return idIniziali.indexOf(c.id) < 0 && App.Categorie.inUso(c.id);
      });
      var testo = 'Nomi e colori torneranno quelli di partenza.' + (perse.length
        ? ' Attenzione: gli impegni delle voci che hai aggiunto tu (' + perse.map(function (c) { return c.nome; }).join(', ') + ') resteranno senza colore (grigio).'
        : '');
      App.Avvisi.conferma('Tornare alle voci iniziali?', testo, { si: '↺ Torna alle iniziali', classe: 'rosso', icona: '⚠️' })
        .then(function (si) {
          if (!si) return;
          App.Categorie.ripristina();
          App.UI.Settimana.disegna();
          App.Avvisi.toast('Legenda iniziale ripristinata.', 'ok');
          chiudi(null);
        });
    };
  }
};
