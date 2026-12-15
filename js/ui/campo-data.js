/* =====================================================================
 * ui/campo-data.js
 * Cosa fa:   al posto del calendario del browser mostra la data per esteso
 *            in italiano ("mar 15 dic 2026") con ◀ ▶ per il giorno prima e
 *            dopo; toccandola si apre un calendario del mese (da lunedì,
 *            oggi evidenziato, domeniche e feste in rosso). Il campo
 *            originale resta nascosto e tiene il valore 'AAAA-MM-GG'.
 *            Si applica da solo a ogni campo data che compare.
 *            scegli(): lo stesso calendario in una finestra (📅 Vai a data).
 * Dipende:   core/date.js, core/avvisi.js, servizi/festivita.js
 * Usato da:  avvio.js (avvia), ui/barra.js (scegli); vale per tutte le finestre
 * ===================================================================== */
window.App = window.App || {};
App.UI = App.UI || {};

App.UI.CampoData = {
  _valore: Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'),
  _aperto: null,     // pannello del calendario aperto

  avvia: function () {
    var self = this;
    this.migliora(document);
    new MutationObserver(function (cambi) {
      cambi.forEach(function (m) {
        m.addedNodes.forEach(function (n) { if (n.nodeType === 1) self.migliora(n); });
      });
    }).observe(document.body, { childList: true, subtree: true });
    // tocco fuori dal calendario: si chiude
    document.addEventListener('pointerdown', function (e) {
      if (self._aperto && !self._aperto.parentNode.contains(e.target)) self._chiudi();
    }, true);
  },

  migliora: function (radice) {
    var self = this, sel = 'input[type=date]:not(.data-nascosta)';
    var campi = radice.matches && radice.matches(sel) ? [radice] : radice.querySelectorAll(sel);
    Array.prototype.forEach.call(campi, function (i) { self._uno(i); });
  },

  /** 'mar 15 dic' (con l'anno solo se non è quello in corso: 'mar 15 dic 2027') */
  testo: function (s) {
    return App.Date.breve(s) + (s.slice(0, 4) === App.Date.oggi().slice(0, 4) ? '' : ' ' + s.slice(0, 4));
  },

  /** Disegna il calendario del mese 'AAAA-MM' in el; scegli(data) al tocco su un giorno. */
  calendario: function (el, mese, scelto, scegli, senzaData) {
    var D = App.Date, self = this;
    var anno = +mese.slice(0, 4), m = +mese.slice(5, 7);
    var primo = mese + '-01', oggi = D.oggi();
    var inizio = D.lunedi(primo);
    var celle = '';
    for (var i = 0; i < 42; i++) {
      var d = D.aggiungiGiorni(inizio, i);
      if (i >= 35 && d.slice(0, 7) !== mese) break;
      var cl = 'cd-giorno' + (d.slice(0, 7) !== mese ? ' fuori' : '') + (d === oggi ? ' oggi' : '') +
        (d === scelto ? ' scelto' : '') + (App.Festivita.rosso(d) ? ' rosso' : '');
      celle += '<button type="button" class="' + cl + '" data-g="' + d + '" title="' + self.testo(d) + '">' + (+d.slice(8)) + '</button>';
    }
    el.innerHTML =
      '<div class="cd-testa"><button type="button" class="cd-mese" data-m="-1" aria-label="Mese prima">‹</button>' +
      '<b>' + D.MESI[m - 1] + ' ' + anno + '</b>' +
      '<button type="button" class="cd-mese" data-m="1" aria-label="Mese dopo">›</button></div>' +
      '<div class="cd-griglia">' + D.GIORNI_BREVI.map(function (g, k) {
        return '<span class="cd-gs' + (k === 6 ? ' rosso' : '') + '">' + g + '</span>';
      }).join('') + celle + '</div>' +
      '<div class="cd-piede"><button type="button" class="cd-oggi">Oggi</button>' +
      (senzaData ? '<button type="button" class="cd-vuota">Senza data</button>' : '') + '</div>';
    el.onclick = function (e) {
      e.preventDefault();
      e.stopPropagation();
      var b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.g) return scegli(b.dataset.g);
      if (b.classList.contains('cd-oggi')) return scegli(oggi);
      if (b.classList.contains('cd-vuota')) return scegli('');
      if (b.dataset.m) {
        var nm = m + +b.dataset.m, na = anno;
        if (nm < 1) { nm = 12; na--; } else if (nm > 12) { nm = 1; na++; }
        self.calendario(el, na + '-' + (nm < 10 ? '0' : '') + nm, scelto, scegli, senzaData);
      }
    };
  },

  _chiudi: function () {
    if (this._aperto) { this._aperto.hidden = true; this._aperto = null; }
  },

  _uno: function (inp) {
    if (inp.dataset.dataMigliorata) return;
    inp.dataset.dataMigliorata = '1';
    var self = this, V = this._valore, D = App.Date;
    var senzaData = inp.name === 'finoAl';
    var box = document.createElement('span');
    box.className = 'campo-data';
    box.innerHTML = '<button type="button" class="cd-freccia" data-passo="-1" aria-label="Giorno prima">◀</button>' +
      '<button type="button" class="cd-testo"></button>' +
      '<button type="button" class="cd-freccia" data-passo="1" aria-label="Giorno dopo">▶</button>' +
      '<div class="cd-pannello" hidden></div>';
    inp.classList.add('ora-nascosta');
    inp.parentNode.insertBefore(box, inp.nextSibling);
    var testo = box.querySelector('.cd-testo'), pannello = box.querySelector('.cd-pannello');

    var mostra = function () {
      var v = V.get.call(inp);
      testo.textContent = D.valida(v) ? '📅 ' + self.testo(v) : (senzaData ? '📅 Senza data di fine' : '📅 Scegli il giorno');
      box.querySelectorAll('button').forEach(function (b) { b.disabled = inp.disabled; });
      box.classList.toggle('disattivo', inp.disabled);
    };
    var scrivi = function (v) {
      V.set.call(inp, v);
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      mostra();
    };
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b || pannello.contains(b)) return;
      e.preventDefault();
      if (b.dataset.passo) {
        var v = V.get.call(inp);
        scrivi(D.aggiungiGiorni(D.valida(v) ? v : D.oggi(), +b.dataset.passo));
        return;
      }
      if (!pannello.hidden) return self._chiudi();
      self._chiudi();
      // senza data scelta, il calendario parte dal giorno dell'impegno (se c'è) o da oggi
      var v2 = V.get.call(inp), form = inp.closest('form'), rif = form && form.querySelector('input[name="data"]');
      var base = D.valida(v2) ? v2 : (rif && rif !== inp && D.valida(rif.value) ? rif.value : D.oggi());
      self.calendario(pannello, base.slice(0, 7), v2, function (d) { scrivi(d); self._chiudi(); }, senzaData);
      pannello.hidden = false;
      self._aperto = pannello;
      // se esce a destra, si allinea a destra
      pannello.style.left = '0'; pannello.style.right = 'auto';
      var r = pannello.getBoundingClientRect();
      if (r.right > window.innerWidth - 8) { pannello.style.left = 'auto'; pannello.style.right = '0'; }
    });
    Object.defineProperty(inp, 'value', {
      configurable: true,
      get: function () { return V.get.call(this); },
      set: function (v) { V.set.call(this, v); mostra(); }
    });
    new MutationObserver(mostra).observe(inp, { attributes: true, attributeFilter: ['disabled'] });
    mostra();
  },

  /** Calendario in una finestra. Risolve la data scelta, o null. */
  scegli: function (iniziale, titolo) {
    var self = this;
    return App.Avvisi.finestra({
      titolo: titolo || 'Vai a una data', icona: '📅', html: '<div class="cd-pannello in-finestra"></div>',
      aperta: function (f, chiudi) {
        self.calendario(f.querySelector('.cd-pannello'), (iniziale || App.Date.oggi()).slice(0, 7), iniziale,
          function (d) { chiudi(d); });
      }
    });
  }
};
