/* Ajustes > Permisos del teléfono (v1.83, solo en la app de Android): interruptores que muestran si cada permiso
   está dado y que se prenden y apagan desde aquí. Android no deja cambiar un permiso por código: al tocar se abre
   su pantalla del sistema y, al volver a la app, el interruptor se actualiza solo. La burbuja sí se prende sola. */
(function () {
  'use strict';
  var cap = window.Capacitor;
  var nativo = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  var lista = document.getElementById('ajyLista');
  var overlay = document.getElementById('overlayAjustes');
  if (!nativo || !lista || !overlay || document.getElementById('apmCaja')) return;
  var M = (cap.Plugins || {}).Manos || (cap.registerPlugin && cap.registerPlugin('Manos'));
  var A = (cap.Plugins || {}).Avisos || (cap.registerPlugin && cap.registerPlugin('Avisos'));
  if (!M) return;

  function abrirInfo() { return M.abrirInfoApp(); }
  function burbuja(on) { return M.burbuja({ activa: on }); }

  /* leer: saca el estado de lo que devuelven Manos.estado() y Avisos.estado(); si no hay dato, no se muestra */
  var FILAS = [
    { id: 'burbuja', t: 'Burbuja flotante', s: 'Aparece al salir de la app: tócala para hablar', real: true,
      leer: function (e) { return e.burbuja; }, encender: function () { return burbuja(true); }, apagar: function () { return burbuja(false); } },
    { id: 'servicio', t: 'Manos de Jarvis', s: 'Accesibilidad: tocar, escribir y bloquear la pantalla',
      leer: function (e) { return e.servicio; }, encender: function () { return M.abrirAccesibilidad(); }, apagar: function () { return M.abrirAccesibilidad(); } },
    { id: 'brillo', t: 'Modificar ajustes del sistema', s: 'Subir y bajar el brillo por voz',
      leer: function (e) { return e.brillo; }, encender: function () { return M.pedirBrillo(); }, apagar: function () { return M.pedirBrillo(); } },
    { id: 'acceso', t: 'Acceso a notificaciones', s: 'Que te lea WhatsApp, Gmail y demás',
      leer: function (e, a) { return a.acceso; }, encender: function () { return A.abrirPermiso(); }, apagar: function () { return A.abrirPermiso(); } },
    { id: 'notif', t: 'Notificaciones', s: 'Mostrar los avisos y alarmas de Jarvis',
      leer: function (e) { return e.notif; }, encender: function () { return M.pedirTodo(); }, apagar: abrirInfo },
    { id: 'mic', t: 'Micrófono', s: 'Para hablarle a Jarvis',
      leer: function (e) { return e.mic; }, encender: function () { return M.pedirMicrofono(); }, apagar: abrirInfo },
    { id: 'llamadas', t: 'Llamadas y contactos', s: 'Llamar a tus contactos por voz',
      leer: function (e) { return e.llamadas; }, encender: function () { return M.pedirLlamadas(); }, apagar: abrirInfo },
    { id: 'noMolestar', t: 'No molestar', s: 'Prender y apagar No molestar por voz',
      leer: function (e) { return e.noMolestar; }, encender: function () { return M.pedirNoMolestar(); }, apagar: function () { return M.pedirNoMolestar(); } },
    { id: 'bateriaLibre', t: 'Batería sin límites', s: 'Que Android no duerma a Jarvis',
      leer: function (e) { return e.bateriaLibre; }, encender: function () { return M.pedirBateria(); }, apagar: abrirInfo }
  ];

  var st = document.createElement('style');
  st.textContent =
    '#apmCaja .apmFila{display:flex;align-items:center;gap:14px;padding:14px 4px;border-top:1px solid var(--linea,rgba(0,229,255,.16))}' +
    '#apmCaja .apmFila:first-child{border-top:0}' +
    '#apmCaja .apmTxt{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}' +
    '#apmCaja .apmTxt b{font-size:15.5px;font-weight:700}' +
    '#apmCaja .apmTxt small{font-size:12.5px;line-height:1.35;color:var(--aj-suave,#a9c7d0)}' +
    '#apmCaja .apmSw{flex:0 0 auto;position:relative;width:54px;height:32px;border-radius:16px;border:1px solid rgba(255,255,255,.14);' +
    'background:rgba(255,255,255,.08);cursor:pointer;padding:0;transition:background .2s,border-color .2s}' +
    '#apmCaja .apmSw::after{content:"";position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#9fb2bd;transition:transform .2s,background .2s}' +
    '#apmCaja .apmSw[aria-checked="true"]{background:rgba(0,229,255,.28);border-color:var(--cian,#00e5ff)}' +
    '#apmCaja .apmSw[aria-checked="true"]::after{transform:translateX(22px);background:#fff}' +
    '#apmCaja .apmSw:disabled{opacity:.5}' +
    '#apmCaja .apmNota{margin:10px 4px 0;font-size:12px;line-height:1.45;color:var(--aj-suave,#a9c7d0)}';
  document.head.appendChild(st);

  var card = document.createElement('div');
  card.className = 'ajyCard';
  card.dataset.id = 'permtel';
  var cuerpo = document.createElement('div');
  cuerpo.className = 'ajyCuerpo';
  cuerpo.id = 'apmCaja';
  card.appendChild(cuerpo);

  var sw = {};   // id -> boton interruptor
  FILAS.forEach(function (f) {
    var fila = document.createElement('div');
    fila.className = 'apmFila';
    var txt = document.createElement('div');
    txt.className = 'apmTxt';
    var b = document.createElement('b'); b.textContent = f.t;
    var s = document.createElement('small'); s.textContent = f.s;
    txt.appendChild(b); txt.appendChild(s);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'apmSw';
    btn.setAttribute('role', 'switch');
    btn.setAttribute('aria-checked', 'false');
    btn.setAttribute('aria-label', f.t);
    btn.addEventListener('click', function () { tocar(f); });
    fila.appendChild(txt); fila.appendChild(btn);
    fila.hidden = true;                       // se muestra cuando se sabe su estado
    cuerpo.appendChild(fila);
    sw[f.id] = { btn: btn, fila: fila, on: false };
  });
  var nota = document.createElement('p');
  nota.className = 'apmNota';
  nota.textContent = 'Android no deja cambiar un permiso desde la app: al tocar se abre su pantalla. Cambia el interruptor ahí y vuelve; aquí se actualiza solo.';
  cuerpo.appendChild(nota);
  lista.appendChild(card);

  var ocupado = false;
  function leer() {
    return Promise.all([
      Promise.resolve(M.estado()).catch(function () { return {}; }),
      A ? Promise.resolve(A.estado()).catch(function () { return {}; }) : Promise.resolve({})
    ]).then(function (r) { return { e: r[0] || {}, a: r[1] || {} }; });
  }
  function pintar() {
    return leer().then(function (d) {
      FILAS.forEach(function (f) {
        var v = f.leer(d.e, d.a), x = sw[f.id];
        x.fila.hidden = (typeof v !== 'boolean');
        x.on = !!v;
        x.btn.setAttribute('aria-checked', v ? 'true' : 'false');
      });
    });
  }
  function tocar(f) {
    if (ocupado) return;
    ocupado = true;
    var x = sw[f.id];
    x.btn.disabled = true;
    Promise.resolve(x.on ? f.apagar() : f.encender()).catch(function (e) { console.error('permisos:', e); })
      .then(function () { return f.real ? pintar() : new Promise(function (r) { setTimeout(r, 400); }).then(pintar); })
      .then(function () { x.btn.disabled = false; ocupado = false; },
            function () { x.btn.disabled = false; ocupado = false; });
  }

  /* Se actualiza al abrir Ajustes y al volver de una pantalla de Android */
  new MutationObserver(function () {
    if (overlay.classList.contains('abierto')) pintar();
  }).observe(overlay, { attributes: true, attributeFilter: ['class'] });
  var App = (cap.Plugins || {}).App;
  if (App && App.addListener) App.addListener('appStateChange', function (s) {
    if (s && s.isActive && overlay.classList.contains('abierto')) { pintar(); setTimeout(pintar, 900); }
  });
  pintar();
})();
