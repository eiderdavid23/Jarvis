/* Ajustes por categorias: menu ordenado, buscador y cada seccion en su propia pantalla.
   Reutiliza las tarjetas de siempre; si algo falla, Ajustes queda como antes. */
(function () {
  'use strict';
  var overlay = document.getElementById('overlayAjustes');
  var lista = document.getElementById('ajyLista');
  var ay = window.ajustesYarvex;
  if (!overlay || !lista || !ay || lista.dataset.ajp) return;
  lista.dataset.ajp = '1';

  var GRUPOS = [
    ['', ['cuenta']],
    ['Tu asistente', ['personalidad', 'voz', 'memoria', 'cerebro']],
    ['Tu celular', ['permisos', 'permtel', 'herramientas', 'avisos', 'recordatorios']],
    ['La aplicación', ['apariencia', 'modulos', 'rendimiento', 'acerca']]
  ];
  function card(id) { return lista.querySelector('.ajyCard[data-id="' + id + '"]'); }
  function crear(tag, cls, txt) {
    var e = document.createElement(tag);
    e.className = cls;
    if (txt) e.textContent = txt;
    return e;
  }

  var buscar = crear('input', 'ajpBuscar');
  buscar.type = 'search';
  buscar.placeholder = 'Buscar en Ajustes';
  buscar.setAttribute('aria-label', 'Buscar en Ajustes');
  var barra = crear('div', 'ajpBarra');
  var volver = crear('button', 'ajpVolver', '‹ Ajustes');
  volver.type = 'button';
  var nombre = crear('span', 'ajpNombre');
  barra.appendChild(volver);
  barra.appendChild(nombre);

  var salir = lista.querySelector('.ajyFila.salir');
  lista.appendChild(barra);
  lista.appendChild(buscar);
  GRUPOS.forEach(function (g) {
    var cs = g[1].map(card).filter(function (c) { return c && !c.hidden; });
    if (!cs.length) return;
    if (g[0]) lista.appendChild(crear('div', 'ajpTit', g[0]));
    cs.forEach(function (c, i) {
      if (i === 0) c.classList.add('ajpPri');
      if (i === cs.length - 1) c.classList.add('ajpUlt');
      lista.appendChild(c);
    });
  });
  if (salir) { salir.classList.add('ajpSalir'); lista.appendChild(salir); }

  function menu() {
    lista.classList.remove('ajpDentro');
    lista.querySelectorAll('.ajyCard').forEach(function (c) {
      c.classList.remove('ajpActiva', 'ajpNo', 'abierta');
      var b = c.querySelector(':scope > .ajyCuerpo');
      if (b) b.hidden = true;
    });
    buscar.value = '';
  }
  function entrar(c) {
    menu();
    if (c.dataset.id === 'modulos') ay.abrirTarjeta('modulos', false);
    var t = c.querySelector(':scope > .ajyCab');
    nombre.textContent = t ? t.innerText.split('\n')[0] : '';
    lista.classList.add('ajpDentro');
    c.classList.add('ajpActiva', 'abierta');
    c.querySelector(':scope > .ajyCuerpo').hidden = false;
    lista.scrollTop = 0;
    barra.scrollIntoView({ block: 'start' });
  }

  lista.addEventListener('click', function (e) {
    if (document.body.classList.contains('ajy-solo')) return;
    var cab = e.target.closest('.ajyCab');
    var c = cab && cab.parentNode;
    if (!c || c.dataset.accion) return;
    e.stopPropagation();
    e.preventDefault();
    if (c.dataset.id !== 'cuenta' && c.querySelector(':scope > .ajyCuerpo')) entrar(c);
  }, true);
  volver.addEventListener('click', menu);
  buscar.addEventListener('input', function () {
    var q = buscar.value.trim().toLowerCase();
    lista.querySelectorAll('.ajyCard').forEach(function (c) {
      c.classList.toggle('ajpNo', !!q && c.textContent.toLowerCase().indexOf(q) < 0);
    });
  });
  var abierto = false;
  new MutationObserver(function () {
    var ahora = overlay.classList.contains('abierto');
    if (ahora && !abierto && !document.body.classList.contains('ajy-solo')) setTimeout(menu, 0);
    abierto = ahora;
  }).observe(overlay, { attributes: true, attributeFilter: ['class'] });

  document.body.classList.add('ajp');
  menu();
})();
