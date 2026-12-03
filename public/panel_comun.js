/* Panel: piezas comunes de las tarjetas (titulo + boton, estilo y orden fijo).
   Cada tarjeta nueva llama a hrzPanel.crear(id, orden, titulo, textoBoton, alClic). */
(function () {
  'use strict';
  if (window.hrzPanel) return;
  var st = document.createElement('style');
  st.textContent =
    '#panelHrz .pcCab{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}' +
    '#panelHrz .pcCab .hrzTitulo{margin:0}' +
    '#panelHrz .pcBtn{background:transparent;border:1px solid rgba(var(--pc-rgb),.55);color:var(--pc);border-radius:999px;' +
    'padding:8px 18px;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer}' +
    '#panelHrz .pcBtn:active{transform:scale(.96)}' +
    '#panelHrz .pcVacio{text-align:center;color:var(--hrz-dim);font-size:14px;line-height:1.5;padding:12px 6px}' +
    '#panelHrz .pcFila{background:rgba(255,255,255,.04);border:1px solid var(--hrz-card-border);border-radius:14px;padding:10px 14px;margin-top:8px}' +
    '#panelHrz .pcT{font-size:12px;color:var(--hrz-dim);display:flex;justify-content:space-between;gap:8px}' +
    '#panelHrz .pcX{font-size:15px;color:var(--hrz-text);margin-top:2px;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}' +
    '#panelHrz .pcMas{text-align:center;font-size:12px;color:var(--hrz-faint);margin-top:8px}';
  document.head.appendChild(st);

  function div(clase, texto) {
    var e = document.createElement('div');
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    return e;
  }

  /* Devuelve { card, cuerpo, boton } o null si el Panel no existe o la tarjeta ya esta. */
  function crear(id, orden, titulo, textoBoton, alClic) {
    var panel = document.getElementById('panelHrz');
    if (!panel || document.getElementById(id)) return null;
    var card = div('hrzCard');
    card.id = id;
    card.dataset.orden = String(orden);
    var cab = div('pcCab');
    var h = document.createElement('h3');
    h.className = 'hrzTitulo';
    h.textContent = titulo;
    cab.appendChild(h);
    var boton = null;
    if (textoBoton) {
      boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'pcBtn';
      boton.textContent = textoBoton;
      boton.addEventListener('click', function () { if (alClic) alClic(); });
      cab.appendChild(boton);
    }
    var cuerpo = div('pcCuerpo');
    card.appendChild(cab);
    card.appendChild(cuerpo);
    var sig = null, hijos = panel.children;
    for (var i = 0; i < hijos.length; i++) {
      var o = parseInt(hijos[i].dataset ? hijos[i].dataset.orden : '', 10);
      if (!isNaN(o) && o > orden) { sig = hijos[i]; break; }
    }
    if (!sig) sig = panel.querySelector('.hrzPronto');
    panel.insertBefore(card, sig);
    return { card: card, cuerpo: cuerpo, boton: boton };
  }

  window.hrzPanel = { crear: crear, div: div };
})();
