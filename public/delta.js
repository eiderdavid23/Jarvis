/* Pinta la respuesta mientras se escribe, con ritmo parejo (como Claude).
   v1.69: se muestra de a palabras (nunca una palabra cortada), se repinta menos veces por
   segundo y el formato a medias (negrita, codigo) se cierra solo para que no salte ni parpadee. */
(function () {
  var cur = null;
  var BASE = 7;       // caracteres por tick (~100 por segundo)
  var TICK = 70;      // ms entre ticks (antes 30: repintaba el doble de veces)

  function crear() {
    var e = document.querySelector('#chatInner .puntos');
    if (e && e.closest('.fila')) e.closest('.fila').remove();
    var fila = document.createElement('div');
    fila.className = 'fila jarvis';
    var av = document.createElement('div');
    av.className = 'avatar';
    var burbuja = document.createElement('div');
    burbuja.className = 'burbuja md';
    fila.appendChild(av);
    fila.appendChild(burbuja);
    document.getElementById('chatInner').appendChild(fila);
    return { fila: fila, burbuja: burbuja, visto: '', pend: '', timer: null, cerrando: false, final: '', hecho: false, ultimo: null };
  }

  /* Cierra lo que quedo abierto para que el formato no salte mientras llega el texto. */
  function cerrarAbiertos(txt) {
    var t = txt;
    if ((t.match(/```/g) || []).length % 2) return t + '\n```';
    var sinCodigo = t.replace(/`[^`\n]*`/g, '');
    if ((sinCodigo.match(/`/g) || []).length % 2) t += '`';
    var negritas = (t.replace(/`[^`\n]*`/g, '').match(/\*\*/g) || []).length;
    if (negritas % 2) t += '**';
    return t;
  }

  function pintar(c, txt) {
    var html = window.mdHtml ? window.mdHtml(cerrarAbiertos(txt)) : txt;
    if (html === c.ultimo) return;       // nada nuevo que mostrar: no se toca la pantalla
    c.ultimo = html;
    c.burbuja.innerHTML = html;
    if (window.bajarChat) window.bajarChat();
  }

  function terminar(c) {
    if (c.hecho) return;
    c.hecho = true;
    clearInterval(c.timer);
    c.burbuja.innerHTML = window.mdHtml ? window.mdHtml(c.final) : c.final;
    c.fila.dataset.raw = c.final;
    if (window.accionesMsg) window.accionesMsg(c.fila, c.burbuja, c.final);
    if (window.bajarChat) window.bajarChat();
  }

  function tick(c) {
    if (c.hecho) return;
    if (document.hidden) { c.pend = ''; terminar(c); return; }
    if (!c.pend) {
      if (c.cerrando) terminar(c);
      return;
    }
    var n = Math.max(BASE, Math.ceil(c.pend.length / (c.cerrando ? 6 : 25)));
    if (n < c.pend.length) {
      var sp = c.pend.slice(n, n + 14).search(/\s/);   // avanzar hasta el final de la palabra
      if (sp >= 0) n += sp + 1;
    }
    n = Math.min(n, c.pend.length);
    var code = c.pend.charCodeAt(n - 1);
    if (code >= 0xD800 && code <= 0xDBFF && n < c.pend.length) n++;   // no partir un emoji
    c.visto += c.pend.slice(0, n);
    c.pend = c.pend.slice(n);
    pintar(c, c.visto);
    if (!c.pend && c.cerrando) terminar(c);
  }

  function arrancar(c) {
    if (c.timer) return;
    c.timer = setInterval(function () { tick(c); }, TICK);
  }

  window.jarvisDelta = function (txt) {
    if (!txt) return;
    if (!cur) cur = crear();
    cur.pend += txt;
    arrancar(cur);
  };

  window.jarvisDeltaCerrar = function (finalTxt) {
    if (!cur) return null;
    var c = cur;
    cur = null;
    c.final = finalTxt;
    c.cerrando = true;
    arrancar(c);
    setTimeout(function () { terminar(c); }, 2500);   // seguro: nunca se queda a medias
    return c.fila;
  };

  window.jarvisDeltaLimpiar = function () {
    if (cur) { clearInterval(cur.timer); cur.hecho = true; }
    cur = null;
  };
})();
