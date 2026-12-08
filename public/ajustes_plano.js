/* Ajustes planos (v1.82, solo web): todas las secciones de Ajustes en una sola pantalla con titulos,
   sin abrir ventanas ni plegarse. Las vistas de siempre siguen donde estaban: aqui solo se ordenan,
   se dejan abiertas y se les pone titulo. Si algo falla, Ajustes queda como antes. */
(function () {
  'use strict';
  var overlay = document.getElementById('overlayAjustes');
  var lista = document.getElementById('ajyLista');
  var ay = window.ajustesYarvex;
  if (!overlay || !lista || !ay || lista.dataset.ajp) return;
  lista.dataset.ajp = '1';

  function card(id) { return lista.querySelector('.ajyCard[data-id="' + id + '"]'); }

  /* [id de la tarjeta, titulo de la seccion (null = sin titulo)] */
  var ORDEN = [
    ['cuenta', null],
    ['personalidad', null],
    ['avisos', null],
    ['apariencia', 'Apariencia'],
    ['voz', 'Voz del asistente'],
    ['cerebro', 'Claves API'],
    ['memoria', 'Memoria'],
    ['herramientas', 'Herramientas'],
    ['permtel', 'Permisos del teléfono'],
    ['permisos', 'Manos de Jarvis'],
    ['rendimiento', 'Rendimiento'],
    ['modulos', 'Módulos'],
    ['recordatorios', null],
    ['acerca', 'Información']
  ];

  var salir = lista.querySelector('.ajyFila.salir');   // «Cerrar sesión» (vive dentro de Cuenta)

  ORDEN.forEach(function (o) {
    var c = card(o[0]);
    if (!c) return;
    if (o[1]) {
      var t = document.createElement('div');
      t.className = 'ajpTit';
      t.textContent = o[1];
      lista.appendChild(t);
    }
    lista.appendChild(c);
  });
  if (salir) { salir.classList.add('ajpSalir'); lista.appendChild(salir); }

  /* Deja todas las secciones abiertas (abrirTarjeta cierra las demas, por eso se fuerza despues) */
  function abrirTodas() {
    if (document.body.classList.contains('ajy-solo')) return;   // atajos de la orbita: una sola seccion
    var m = card('modulos');
    if (m) { m.classList.remove('abierta'); ay.abrirTarjeta('modulos', false); }   // arma la lista de modulos
    lista.querySelectorAll('.ajyCard').forEach(function (c) {
      var cuerpo = c.querySelector(':scope > .ajyCuerpo');
      if (!cuerpo) return;
      c.classList.add('abierta');
      cuerpo.hidden = false;
    });
  }

  new MutationObserver(function () {
    if (overlay.classList.contains('abierto')) setTimeout(abrirTodas, 0);
  }).observe(overlay, { attributes: true, attributeFilter: ['class'] });

  document.body.classList.add('ajp');
  abrirTodas();
})();
