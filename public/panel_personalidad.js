/* Panel (D3): tarjeta «Personalidad» con los ojos de la personalidad activa y el boton «Cambiar». */
(function () {
  'use strict';
  var panel = document.getElementById('panelHrz');
  var J = window.jarvisPersonaje;
  if (!panel || !J || document.getElementById('hrzPersonalidad')) return;

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  var card = el('div', 'hrzCard');
  card.id = 'hrzPersonalidad';
  var cab = el('div', 'hpCab');
  cab.appendChild(el('div', 'hrzTitulo', 'Personalidad'));
  var cambiar = el('button', 'hpCambiar', 'Cambiar');
  cambiar.type = 'button';
  cambiar.addEventListener('click', function () { J.abrir(); });
  cab.appendChild(cambiar);
  var fila = el('button', 'hpFila');
  fila.type = 'button';
  fila.addEventListener('click', function () { J.abrir(); });
  card.appendChild(cab);
  card.appendChild(fila);

  function pintar() {
    var k = J.actual(), p = J.lista[k];
    fila.textContent = '';
    var escena = el('div', 'hpEscena');
    escena.appendChild(J.ojos(k));
    var txt = el('div', 'hpTxt');
    txt.appendChild(el('b', '', p.titulo));
    txt.appendChild(el('span', '', p.desc));
    fila.appendChild(escena);
    fila.appendChild(txt);
  }
  pintar();
  window.addEventListener('jarvis-personaje', pintar);

  var reloj = document.getElementById('hrzReloj');
  if (reloj && reloj.parentNode === panel) panel.insertBefore(card, reloj.nextSibling);
  else panel.insertBefore(card, panel.firstChild);
})();
