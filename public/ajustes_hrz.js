/* Ajustes en ventanas (v1.71, solo web): cada fila de Ajustes abre su propia ventana, como «Avisos de notificaciones»,
   en vez de desplegarse dentro de la lista. Las vistas de siempre se MUEVEN a la ventana (no se copian), asi que sus
   botones e ids siguen funcionando. Arriba se agregan las filas Personalidad y Avisos. Si algo falla, Ajustes queda como estaba. */
(function () {
  'use strict';
  var overlay = document.getElementById('overlayAjustes');
  var lista = document.getElementById('ajyLista');
  var ay = window.ajustesYarvex;
  if (!overlay || !lista || !ay || lista.dataset.ahx) return;
  lista.dataset.ahx = '1';

  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function svg(paths, w, cls) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('width', w); s.setAttribute('height', w);
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none');
    s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '1.9');
    s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round');
    if (cls) s.setAttribute('class', cls);
    paths.forEach(function (d) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d); s.appendChild(p);
    });
    return s;
  }

  /* ---- Filas nuevas (abren su ventana propia) ---- */
  function fila(id, icono, titulo, sub, accion) {
    var raiz = el('div', 'ajyCard');
    raiz.dataset.id = id;
    raiz.dataset.accion = '1';
    var cab = el('button', 'ajyCab');
    cab.type = 'button';
    var ico = el('span', 'ajyIco');
    ico.appendChild(svg(icono, 22));
    var txt = el('span', 'ajyTxt');
    txt.appendChild(el('b', '', titulo));
    var s = el('small', '', sub);
    txt.appendChild(s);
    cab.appendChild(ico); cab.appendChild(txt);
    cab.appendChild(svg(['M9 6l6 6-6 6'], 20, 'ajyFlecha'));
    cab.addEventListener('click', accion);
    raiz.appendChild(cab);
    return { raiz: raiz, sub: s };
  }
  var cuenta = lista.querySelector('.ajyCard[data-id="cuenta"]');
  var ancla = cuenta ? cuenta.nextSibling : lista.firstChild;
  var J = window.jarvisPersonaje;
  if (J) {
    var fp = fila('personalidad',
      ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M9 10h.01', 'M15 10h.01', 'M9.5 15c1.4 1 3.6 1 5 0'],
      'Personalidad', '', function () { J.abrir(); });
    var pintarPers = function () { fp.sub.textContent = J.lista[J.actual()].titulo; };
    pintarPers();
    window.addEventListener('jarvis-personaje', pintarPers);
    lista.insertBefore(fp.raiz, ancla);
  }
  if (window.jarvisAvisos) {
    var fa = fila('avisos',
      ['M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9', 'M13.7 21a2 2 0 0 1-3.4 0'],
      'Avisos de notificaciones', 'Jarvis te avisa con su voz', function () { window.jarvisAvisos.abrir(); });
    lista.insertBefore(fa.raiz, ancla);
  }

  /* ---- Ventana de una seccion ---- */
  var fondo = null, abierta = null;

  function cerrarVentana() {
    if (!fondo) return;
    var a = abierta;
    fondo.parentNode.removeChild(fondo);
    fondo = null; abierta = null;
    document.removeEventListener('keydown', alTecla);
    if (a) {
      a.card.appendChild(a.cuerpo);           // la vista vuelve a su tarjeta
      ay.abrirTarjeta(a.id, false);           // y la tarjeta se pliega (estaba abierta)
    }
  }
  function alTecla(ev) { if (ev.key === 'Escape') cerrarVentana(); }

  function abrirVentana(card) {
    if (fondo) return;
    var id = card.dataset.id;
    if (card.classList.contains('abierta')) ay.abrirTarjeta(id, false);   // por si quedo abierta
    ay.abrirTarjeta(id, false);                                           // abre y corre su alAbrir
    var cuerpo = card.querySelector('.ajyCuerpo');
    if (!cuerpo) return;
    var nombre = (card.querySelector('.ajyTxt b') || {}).textContent || 'Ajustes';

    fondo = el('div', 'ahFondo');
    fondo.addEventListener('click', function (ev) { if (ev.target === fondo) cerrarVentana(); });
    var v = el('div', 'ahVent');
    v.setAttribute('role', 'dialog');
    v.setAttribute('aria-label', nombre);
    var cab = el('div', 'ahCab');
    cab.appendChild(el('h2', '', nombre));
    var x = el('button', 'ahX');
    x.type = 'button';
    x.setAttribute('aria-label', 'Cerrar');
    x.appendChild(svg(['M5 5l14 14', 'M19 5L5 19'], 22));
    x.addEventListener('click', cerrarVentana);
    cab.appendChild(x);
    var cont = el('div', 'ahCuerpo');
    cont.appendChild(cuerpo);
    var pie = el('div', 'ahPie');
    var listo = el('button', 'ahListo', 'Listo');
    listo.type = 'button';
    listo.addEventListener('click', cerrarVentana);
    pie.appendChild(listo);
    v.appendChild(cab); v.appendChild(cont); v.appendChild(pie);
    fondo.appendChild(v);
    overlay.appendChild(fondo);
    abierta = { id: id, card: card, cuerpo: cuerpo };
    document.addEventListener('keydown', alTecla);
  }

  /* Se intercepta el toque en la cabecera ANTES de que la tarjeta se despliegue sola */
  lista.addEventListener('click', function (ev) {
    var cab = ev.target.closest && ev.target.closest('.ajyCab');
    if (!cab) return;
    var card = cab.parentNode;
    if (!card || card.dataset.accion || card.classList.contains('ajySolo')) return;
    if (document.body.classList.contains('ajy-solo')) return;   // atajos de la orbita: se ve inline como antes
    ev.stopPropagation();
    abrirVentana(card);
  }, true);

  /* Si se cierra Ajustes con la ventana abierta, la vista vuelve a su sitio */
  new MutationObserver(function () {
    if (!overlay.classList.contains('abierto')) cerrarVentana();
  }).observe(overlay, { attributes: true, attributeFilter: ['class'] });

  document.body.classList.add('ahx');
})();
