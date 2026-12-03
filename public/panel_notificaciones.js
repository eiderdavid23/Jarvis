/* Panel (D5): tarjeta «Notificaciones» con las ultimas de las apps elegidas y el boton «Configurar».
   Solo en la app de Android (la APK lee las notificaciones). */
(function () {
  'use strict';
  var cap = window.Capacitor;
  var nativo = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  var P = window.hrzPanel;
  if (!nativo || !P) return;
  var A = (cap.Plugins || {}).Avisos || (cap.registerPlugin && cap.registerPlugin('Avisos'));
  if (!A) return;

  var st = document.createElement('style');
  st.textContent =
    '#hrzNotificaciones .pcN{font-weight:700;font-size:15.5px;color:var(--hrz-text);margin-top:2px;' +
    'overflow:hidden;text-overflow:ellipsis;white-space:nowrap}';
  document.head.appendChild(st);

  var c = P.crear('hrzNotificaciones', 20, 'Notificaciones', 'Configurar', function () {
    if (window.jarvisAvisos && window.jarvisAvisos.abrir) window.jarvisAvisos.abrir();
  });
  if (!c) return;

  function hora(ms) {
    return new Date(ms).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  function pintar(r) {
    var lista = (r && r.notificaciones) || [];
    c.cuerpo.textContent = '';
    if (!lista.length) {
      c.cuerpo.appendChild(P.div('pcVacio', r && r.acceso === false
        ? 'Jarvis aún no puede leer tus notificaciones. Toca «Configurar» y da el permiso.'
        : 'Sin notificaciones por ahora.'));
      return;
    }
    lista.slice(0, 6).forEach(function (n) {
      var f = P.div('pcFila');
      var arriba = P.div('pcT');
      arriba.appendChild(P.div('', n.app || ''));
      arriba.appendChild(P.div('', hora(n.hora)));
      f.appendChild(arriba);
      f.appendChild(P.div('pcN', (n.quien || '') + (n.grupo ? ' · ' + n.grupo : '')));
      if (n.texto) f.appendChild(P.div('pcX', n.texto));
      c.cuerpo.appendChild(f);
    });
  }
  function cargar() {
    Promise.resolve(A.recientes()).then(pintar).catch(function () {
      c.cuerpo.textContent = '';
      c.cuerpo.appendChild(P.div('pcVacio', 'Instala la APK nueva para ver tus notificaciones aquí.'));
    });
  }

  cargar();
  setInterval(function () {
    if (!document.hidden && document.body.classList.contains('hrz-panel')) cargar();
  }, 10000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) cargar(); });
  new MutationObserver(function () {
    if (document.body.classList.contains('hrz-panel')) cargar();
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
