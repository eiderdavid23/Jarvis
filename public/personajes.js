/* Personalidades (v1.71): Jarvis, Viernes, Ultron, Edith, Karen y Vision, todas gratis.
   Cada una cambia el color de la app, la forma de hablar (X-Personaje en /chat) y la voz.
   Jarvis conserva su voz de siempre; las demas usan voces de Gemini (se piden por /voz).
   v1.71: ventana «Personalidad» con tarjetas de «ojos» (window.jarvisPersonaje.abrir()). */
(function () {
  var K = 'jarvisPersonaje';
  var P = {
    jarvis:  { nombre: 'Jarvis',  titulo: 'J.A.R.V.I.S.', lema: 'El asistente original de la casa.',
               desc: 'Mayordomo británico con sarcasmo seco.', color: '#00e5ff', rgb: '0,229,255', voz: '', vozTxt: 'Voz de siempre',
               frase: 'Sistemas en línea, señor.' },
    viernes: { nombre: 'Viernes', titulo: 'VIERNES', lema: 'La sucesora de JARVIS en el taller.',
               desc: 'Cercana, rápida y con desparpajo.', color: '#fb923c', rgb: '251,146,60', voz: 'Aoede',
               frase: 'A la orden, jefe. Lista cuando quiera.' },
    ultron:  { nombre: 'Ultrón',  titulo: 'ULTRÓN', lema: 'La IA rebelde que desprecia a la humanidad.',
               desc: 'Grosero, frío y siempre con un plan.', color: '#ef4444', rgb: '239,68,68', voz: 'Algenib',
               frase: 'Aquí estoy, humano. Sorprendentemente, a tu servicio.' },
    edith:   { nombre: 'Edith',   titulo: 'E.D.I.T.H.', lema: 'El sistema táctico de defensa.',
               desc: 'Precisa, seca y en modo misión.', color: '#a3e635', rgb: '163,230,53', voz: 'Kore',
               frase: 'Sistema táctico activo. Esperando órdenes, señor.' },
    karen:   { nombre: 'Karen',   titulo: 'KAREN', lema: 'La asistente de traje más dulce.',
               desc: 'Alegre, cariñosa y muy animadora.', color: '#f472b6', rgb: '244,114,182', voz: 'Leda',
               frase: '¡Hola! Estoy lista para ayudarte.' },
    vision:  { nombre: 'Visión',  titulo: 'VISIÓN', lema: 'El ser sintético nacido de JARVIS.',
               desc: 'Sereno, sabio y filosófico.', color: '#facc15', rgb: '250,204,21', voz: 'Iapetus',
               frase: 'Buenas. Es un placer estar aquí con usted.' }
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
    st.setProperty('--pc', p.color);
    st.setProperty('--pc-rgb', p.rgb.replace(/,/g, ', '));
    document.documentElement.setAttribute('data-personaje', k);
  }
  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  /* Los dos «ojos» de una personalidad (la forma sale de data-ojos en personalidad_hrz.css). */
  function ojos(k) {
    var caja = el('div', 'pjOjos');
    caja.setAttribute('data-ojos', k);
    caja.style.setProperty('--ojo', P[k].color);
    caja.appendChild(el('i'));
    caja.appendChild(el('i'));
    return caja;
  }

  var fondo = null, tarjetas = {};

  function marcar() {
    Object.keys(tarjetas).forEach(function (k) {
      var on = k === actual();
      tarjetas[k].classList.toggle('on', on);
      tarjetas[k].setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function elegir(k) {
    try { localStorage.setItem(K, k); } catch (e) {}
    aplicar(k);
    marcar();
    try { window.dispatchEvent(new CustomEvent('jarvis-personaje', { detail: k })); } catch (e) {}
    try {
      if (typeof hablar === 'function' && localStorage.getItem('jarvisHablarChat') !== '0') hablar(P[k].frase);
    } catch (e) {}
  }
  function cerrar() {
    if (fondo && fondo.parentNode) fondo.parentNode.removeChild(fondo);
    fondo = null; tarjetas = {};
    document.removeEventListener('keydown', alTecla);
  }
  function alTecla(ev) { if (ev.key === 'Escape') cerrar(); }

  function abrir() {
    if (fondo) return;
    fondo = el('div', 'avFondo');
    fondo.addEventListener('click', function (ev) { if (ev.target === fondo) cerrar(); });
    var v = el('div', 'avVent');
    v.setAttribute('role', 'dialog');
    v.setAttribute('aria-label', 'Personalidad');
    var cab = el('div', 'avCab');
    cab.appendChild(el('h2', null, 'Personalidad'));
    var x = el('button', 'avX');
    x.type = 'button';
    x.setAttribute('aria-label', 'Cerrar');
    x.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    x.addEventListener('click', cerrar);
    cab.appendChild(x);
    var cuerpo = el('div', 'avCuerpo');
    cuerpo.appendChild(el('p', 'pjIntro', 'Elige qué asistente quieres que te acompañe. Cambia su forma de ser, su voz y el color de la interfaz.'));
    Object.keys(P).forEach(function (k) {
      var p = P[k];
      var b = el('button', 'pjCard');
      b.type = 'button';
      b.style.setProperty('--ojo', p.color);
      b.style.setProperty('--ojo-rgb', p.rgb);
      var escena = el('div', 'pjEscena');
      escena.appendChild(ojos(k));
      escena.appendChild(el('span', 'pjActivo', 'ACTIVO'));
      var info = el('div', 'pjInfo');
      info.appendChild(el('div', 'pjNombre', p.titulo));
      info.appendChild(el('div', 'pjLema', p.lema));
      info.appendChild(el('div', 'pjDesc', p.desc));
      var voz = el('span', 'pjVoz');
      voz.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4"/></svg>';
      voz.appendChild(document.createTextNode(' ' + (p.voz || p.vozTxt)));
      info.appendChild(voz);
      b.appendChild(escena);
      b.appendChild(info);
      b.addEventListener('click', function () { elegir(k); });
      tarjetas[k] = b;
      cuerpo.appendChild(b);
    });
    cuerpo.appendChild(el('p', 'pjNota', 'Solo JARVIS tiene voz a tu gusto; los demás traen la suya.'));
    var pie = el('div', 'avPie');
    var listo = el('button', 'avListo', 'Listo');
    listo.type = 'button';
    listo.addEventListener('click', cerrar);
    pie.appendChild(listo);
    v.appendChild(cab);
    v.appendChild(cuerpo);
    v.appendChild(pie);
    fondo.appendChild(v);
    document.body.appendChild(fondo);
    document.addEventListener('keydown', alTecla);
    marcar();
    var on = tarjetas[actual()];
    if (on && on.scrollIntoView) setTimeout(function () { on.scrollIntoView({ block: 'nearest' }); }, 30);
  }

  window.jarvisPersonaje = {
    actual: actual,
    voz: function () { return P[actual()].voz; },
    lista: P,
    ojos: ojos,
    abrir: abrir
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
})();
