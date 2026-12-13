/* =====================================================================
 * core/avvisi.js — core 1.1
 * Cosa fa:   avvisi a comparsa (toast) e finestre dell'app, al posto di
 *            alert/confirm del browser. Le finestre si possono impilare.
 * Dipende:   core/utils.js
 * Usato da:  tutti i moduli ui/*, dati/backup.js, core/stato.js
 *
 * App.Avvisi.finestra({ titolo, icona, html, larga,
 *     pulsanti: [{ testo, classe: 'verde'|'rosso'|'neutro'|'blu', valore }],
 *     prima(valore, el)  -> false per tenere aperta la finestra (validazione)
 *     puoChiudere(el)    -> Promise<bool> se chiusa con ✕, sfondo o Esc
 *     aperta(el)         -> chiamata dopo la creazione (per collegare eventi)
 * }) -> Promise del valore scelto (null se chiusa senza scegliere)
 * ===================================================================== */
window.App = window.App || {};

App.Avvisi = {
  _livello: 0,

  /** tipo: 'info' | 'ok' | 'errore'. azione: { testo, fn } facoltativa. */
  toast: function (testo, tipo, azione, durata) {
    var box = document.getElementById('toast-box');
    if (!box) { box = document.createElement('div'); box.id = 'toast-box'; document.body.appendChild(box); }
    // un solo "Annulla" alla volta: quello vecchio annullerebbe anche le modifiche successive
    if (azione) box.querySelectorAll('.toast-azione').forEach(function (b) { b.closest('.toast').remove(); });
    var icone = { info: 'ℹ️', ok: '✅', errore: '⚠️' };
    var t = document.createElement('div');
    t.className = 'toast toast-' + (tipo || 'info');
    t.innerHTML = '<span class="toast-icona">' + (icone[tipo] || icone.info) + '</span>' +
      '<span class="toast-testo">' + App.Utils.esc(testo) + '</span>';
    if (azione) {
      var b = document.createElement('button');
      b.className = 'toast-azione';
      b.textContent = azione.testo;
      b.onclick = function () { togli(); azione.fn(); };
      t.appendChild(b);
    }
    box.appendChild(t);
    var timer = setTimeout(togli, durata || (azione ? 7000 : 3500));
    function togli() { clearTimeout(timer); t.classList.add('via'); setTimeout(function () { t.remove(); }, 250); }
  },

  finestra: function (o) {
    var self = this;
    return new Promise(function (risolvi) {
      self._livello++;
      var sfondo = document.createElement('div');
      sfondo.className = 'finestra-sfondo';
      sfondo.style.zIndex = 100 + self._livello * 2;
      var f = document.createElement('div');
      f.className = 'finestra' + (o.larga ? ' larga' : '');
      f.setAttribute('role', 'dialog');
      var piede = (o.pulsanti || []).map(function (p, i) {
        return '<button class="btn btn-' + (p.classe || 'neutro') + '" data-i="' + i + '">' + p.testo + '</button>';
      }).join('');
      f.innerHTML =
        '<div class="finestra-testa"><span class="finestra-icona">' + (o.icona || '') + '</span>' +
        '<h2>' + App.Utils.esc(o.titolo || '') + '</h2>' +
        '<button class="finestra-chiudi" aria-label="Chiudi">✕</button></div>' +
        '<div class="finestra-corpo">' + (o.html || '') + '</div>' +
        (piede ? '<div class="finestra-piede">' + piede + '</div>' : '');
      sfondo.appendChild(f);
      document.body.appendChild(sfondo);

      var chiusa = false;
      function chiudi(valore) {
        if (chiusa) return;
        chiusa = true;
        self._livello--;
        document.removeEventListener('keydown', tasto);
        sfondo.remove();
        risolvi(valore);
      }
      function tentaChiusura() {
        var p = o.puoChiudere ? o.puoChiudere(f) : Promise.resolve(true);
        Promise.resolve(p).then(function (si) { if (si) chiudi(null); });
      }
      function tasto(e) {
        if (e.key === 'Escape' && +sfondo.style.zIndex === 100 + self._livello * 2) tentaChiusura();
      }
      document.addEventListener('keydown', tasto);
      f.querySelector('.finestra-chiudi').onclick = tentaChiusura;
      sfondo.addEventListener('mousedown', function (e) { if (e.target === sfondo) tentaChiusura(); });
      f.querySelectorAll('.finestra-piede .btn').forEach(function (b) {
        b.onclick = function () {
          var p = o.pulsanti[+b.dataset.i];
          if (p.valore === 'annulla' && o.puoChiudere) return tentaChiusura();
          var r = o.prima ? o.prima(p.valore, f) : true;
          Promise.resolve(r).then(function (va) { if (va !== false) chiudi(p.valore); });
        };
      });
      if (o.aperta) o.aperta(f, chiudi);
    });
  },

  /** Finestra di conferma. Risolve true/false. */
  conferma: function (titolo, testo, o) {
    o = o || {};
    return this.finestra({
      titolo: titolo, icona: o.icona || '❓',
      html: '<p>' + App.Utils.esc(testo) + '</p>',
      pulsanti: [
        { testo: o.no || 'Annulla', classe: 'neutro', valore: false },
        { testo: o.si || 'Conferma', classe: o.classe || 'verde', valore: true }
      ]
    }).then(function (v) { return v === true; });
  },

  /** Scelta fra più opzioni [{ testo, valore, classe }]. Risolve il valore o null. */
  scelta: function (titolo, testo, opzioni, icona) {
    return this.finestra({
      titolo: titolo, icona: icona || '❓',
      html: '<p>' + App.Utils.esc(testo) + '</p>',
      pulsanti: opzioni
    });
  }
};
