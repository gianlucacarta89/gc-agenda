/* =====================================================================
 * sw.js — funzionamento senza internet (solo quando l'app è aperta dal web)
 * Cosa fa:   salva una copia dei file dell'app; quando c'è internet usa
 *            sempre la versione aggiornata (prima la rete, poi la copia).
 *            Salva anche le librerie scaricate (PDF, Word, foto) dopo il
 *            primo uso. A ogni nuova versione cambia VERSIONE e, se si
 *            aggiungono file, l'elenco FILE.
 * Dipende:   nessuno.  Usato da: core/installa.js
 * ===================================================================== */
var VERSIONE = 'gc-agenda-v1.21';
var FILE = [
  './',
  './css/agenda.css',
  './css/base.css',
  './css/componenti.css',
  './css/telefono.css',
  './img/apple-touch-icon.png',
  './img/icona-192.png',
  './img/icona-512.png',
  './img/icona-maskable-512.png',
  './img/logo.svg',
  './index.html',
  './js/avvio.js',
  './js/config.js',
  './js/core/archivio.js',
  './js/core/avvisi.js',
  './js/core/date.js',
  './js/core/installa.js',
  './js/core/stato.js',
  './js/core/utils.js',
  './js/dati/backup.js',
  './js/dati/calendari.js',
  './js/dati/leggi-file.js',
  './js/dati/leggi-immagine.js',
  './js/dati/leggi-pdf.js',
  './js/dati/leggi-word.js',
  './js/dati/librerie.js',
  './js/servizi/affiancamento.js',
  './js/servizi/categorie.js',
  './js/servizi/festivita.js',
  './js/servizi/ics.js',
  './js/servizi/impegni.js',
  './js/servizi/note-giorno.js',
  './js/servizi/attivita.js',
  './js/servizi/clienti.js',
  './js/servizi/orario.js',
  './js/servizi/orario-lettura.js',
  './js/servizi/promemoria.js',
  './js/servizi/riconoscimento.js',
  './js/servizi/ricorrenze.js',
  './js/ui/barra.js',
  './js/ui/importa.js',
  './js/ui/impostazioni.js',
  './js/ui/legenda.js',
  './js/ui/modifica-legenda.js',
  './js/ui/note-giorno.js',
  './js/ui/orario-scuola.js',
  './js/ui/scheda-giornata.js',
  './js/ui/scheda-impegno.js',
  './js/ui/scheda-personal.js',
  './js/ui/clienti.js',
  './js/ui/campo-ora.js',
  './js/ui/campo-data.js',
  './js/ui/scorri.js',
  './js/ui/settimana.js',
  './js/ui/suoneria.js',
  './js/ui/trascina.js',
  './manifest.json'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSIONE).then(function (c) { return c.addAll(FILE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (nomi) {
    return Promise.all(nomi.filter(function (n) { return n.indexOf('gc-agenda-v') === 0 && n !== VERSIONE; })
      .map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin === location.origin) {
    // prima la rete (versione aggiornata), poi la copia salvata
    // no-cache: chiede sempre al sito se il file è cambiato (niente versioni vecchie)
    e.respondWith(fetch(req.url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) {
      if (r.ok) { var copia = r.clone(); caches.open(VERSIONE).then(function (c) { c.put(req, copia); }); }
      return r;
    }).catch(function () {
      return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('./index.html'); });
    }));
  } else if (url.hostname === 'cdn.jsdelivr.net') {
    // librerie con versione fissa: prima la copia salvata, poi la rete
    e.respondWith(caches.open('gc-agenda-librerie').then(function (c) {
      return c.match(req).then(function (r) {
        return r || fetch(req).then(function (risp) { if (risp.ok) c.put(req, risp.clone()); return risp; });
      });
    }));
  }
});
