/* Personalidades (v1.70): Jarvis (la de siempre), Viernes, Ultron, Edith, Karen y Vision.
   Cada una cambia el color de la app, la forma de hablar (X-Personaje en /chat) y la voz.
   Jarvis conserva su voz de siempre; las demas usan voces de Gemini (se piden por /voz). */
(function () {
  var K = 'jarvisPersonaje';
  var P = {
    jarvis:  { nombre: 'Jarvis',  color: '#00e5ff', rgb: '0,229,255',  voz: '',        frase: 'Sistemas en línea, señor.' },
    viernes: { nombre: 'Viernes', color: '#fb923c', rgb: '251,146,60', voz: 'Aoede',   frase: 'A la orden, jefe. Lista cuando quiera.' },
    ultron:  { nombre: 'Ultrón',  color: '#ef4444', rgb: '239,68,68',  voz: 'Algenib', frase: 'Aquí estoy, humano. Sorprendentemente, a tu servicio.' },
    edith:   { nombre: 'Edith',   color: '#a3e635', rgb: '163,230,53', voz: 'Kore',    frase: 'Sistema táctico activo. Esperando órdenes, señor.' },
    karen:   { nombre: 'Karen',   color: '#f472b6', rgb: '244,114,182', voz: 'Leda',   frase: '¡Hola! Estoy lista para ayudarte.' },
    vision:  { nombre: 'Visión',  color: '#facc15', rgb: '250,204,21', voz: 'Iapetus', frase: 'Buenas. Es un placer estar aquí con usted.' }
  };

  function actual() {
    var k = 'jarvis';
    try { k = localStorage.getItem(K) || 'jarvis'; } catch (e) {}
    return P[k] ? k : 'jarvis';
  }
  function aplicar(k) {
    var p = P[k] || P.jarvis, st = document.documentElement.style;
    st.setProperty('--cian', p.color);
    st.setProperty('--linea', 'rgba(' + p.rgb + ',.16)');
    document.documentElement.setAttribute('data-personaje', k);
  }
  window.jarvisPersonaje = {
    actual: actual,
    voz: function () { return P[actual()].voz; },
    lista: P
  };
  aplicar(actual());

  /* Manda la personalidad al chat y la voz (con la llave de Gemini) a /voz, sin tocar index.html. */
  var f0 = window.fetch;
  window.fetch = function (u, o) {
    try {
      var url = typeof u === 'string' ? u : (u && u.url) || '';
      var m = /^(?:https?:\/\/[^\/]+)?\/(chat|voz)(?:\?.*)?$/.exec(url);
      if (m && o && o.headers && typeof o.headers === 'object' && !(o.headers instanceof Headers)) {
        var k = actual(), p = P[k], h = Object.assign({}, o.headers), o2 = Object.assign({}, o);
        if (m[1] === 'chat') {
          h['X-Personaje'] = k;
        } else if (p.voz && typeof o.body === 'string') {
          var b = JSON.parse(o.body);
          b.voz = p.voz;
          o2.body = JSON.stringify(b);
          var llave = localStorage.getItem('jarvisGeminiKey') || '';
          if (llave) h['X-Gemini-Key'] = llave;
        }
        o2.headers = h;
        return f0.call(this, u, o2);
      }
    } catch (e) {}
    return f0.apply(this, arguments);
  };

  /* Tarjeta «Personalidad» en Ajustes > Voz */
  var destino = document.getElementById('tabVoz');
  if (!destino) return;
  function h(tag, clase, texto) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    return e;
  }
  var card = h('div', 'card');
  var cab = h('div', 'cardHead');
  cab.appendChild(h('strong', '', 'Personalidad'));
  card.appendChild(cab);
  var info = h('p', '', 'Cambia el color, la forma de hablar y la voz. Jarvis conserva su voz; las demás usan voces de Gemini con tu llave de Gemini.');
  info.style.cssText = 'font-size:11px;opacity:.7;margin:0 0 10px';
  card.appendChild(info);
  var fila = h('div');
  fila.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px';
  var botones = {};
  function marcar() {
    Object.keys(botones).forEach(function (k) {
      var on = k === actual();
      botones[k].style.borderColor = on ? P[k].color : 'rgba(255,255,255,.15)';
      botones[k].style.background = on ? 'rgba(' + P[k].rgb + ',.16)' : 'transparent';
    });
  }
  Object.keys(P).forEach(function (k) {
    var b = h('button', '', P[k].nombre + (P[k].voz ? ' · ' + P[k].voz : ''));
    b.type = 'button';
    b.style.cssText = 'padding:8px 12px;border-radius:999px;border:1px solid;color:inherit;font-size:13px;cursor:pointer';
    b.style.setProperty('box-shadow', 'inset 0 0 0 0 ' + P[k].color);
    b.addEventListener('click', function () {
      try { localStorage.setItem(K, k); } catch (e) {}
      aplicar(k);
      marcar();
      if (typeof hablar === 'function' && localStorage.getItem('jarvisHablarChat') !== '0') hablar(P[k].frase);
    });
    botones[k] = b;
    fila.appendChild(b);
  });
  card.appendChild(fila);
  marcar();
  var primera = destino.querySelector('.card');
  if (primera && primera.nextSibling !== undefined) primera.parentNode.insertBefore(card, primera.nextSibling);
  else destino.appendChild(card);
})();
