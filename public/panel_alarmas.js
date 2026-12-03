/* Panel (D5): tarjeta «Alarmas y recordatorios». Muestra los pendientes y abre la ventana de recordatorios con «Nueva». */
(function () {
  'use strict';
  var P = window.hrzPanel;
  if (!P) return;
  function R() { return window.jarvisRecordatorios; }
  var c = P.crear('hrzAlarmas', 40, 'Alarmas y recordatorios', 'Nueva', function () {
    if (R() && R().abrir) R().abrir();
  });
  if (!c) return;

  function cuando(f) {
    return f.toLocaleString('es', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }
  function pintar() {
    var lista = (R() && R().pendientes) ? R().pendientes() : [];
    c.cuerpo.textContent = '';
    if (!lista.length) {
      c.cuerpo.appendChild(P.div('pcVacio',
        'Ninguna programada. Dile a Jarvis: «pon una alarma a las 6:30» o «recuérdame en 20 minutos sacar la ropa».'));
      return;
    }
    lista.slice(0, 3).forEach(function (r) {
      var f = P.div('pcFila');
      f.appendChild(P.div('pcT', cuando(new Date(r.cuando))));
      f.appendChild(P.div('pcX', r.texto));
      c.cuerpo.appendChild(f);
    });
    if (lista.length > 3) c.cuerpo.appendChild(P.div('pcMas', '+' + (lista.length - 3) + ' más'));
  }
  window.addEventListener('jarvis-recordatorios', pintar);
  pintar();
})();
