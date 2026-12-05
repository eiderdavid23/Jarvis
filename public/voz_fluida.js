/* Voz fluida (v1.69): Jarvis empieza a hablar mientras la respuesta todavia se escribe y pide
   el audio de las siguientes frases con adelanto, para que no haya pausas ni tirones.
   Se apoya en lo que ya hay: /voz, audioPlayer, dividirFrases y hablar() de index.html.
   Si algo falla, vuelve a la voz de siempre (la funcion hablar original). */
(function () {
  var ADELANTE = 3;          // frases que se piden por adelantado
  var MIN_PRIMERA = 14;      // letras minimas para arrancar a hablar
  var MIN_RESTO = 50;        // letras minimas por trozo despues de la primera
  var original = window.hablar;
  if (typeof original !== 'function') return;
  var sesion = null;
  var MIN_COMA = 22;         // la primera frase puede salir en una coma si ya lleva estas letras

  /* Tiempos del modo voz: se ven arriba en la pantalla de llamada (para saber que paso tarda). */
  var T = null;
  var ahora = function () { return (window.performance || Date).now(); };
  var envBase = window.enviarMensaje;
  if (typeof envBase === 'function') {
    window.enviarMensaje = function (desdeVoz) {
      if (desdeVoz) T = { ini: ahora() };
      return envBase.apply(this, arguments);
    };
  }
  function mostrarTiempos(t) {
    var seg = function (a, b) { return ((b - a) / 1000).toFixed(1) + ' s'; };
    var txt = 'Modelo ' + seg(t.ini, t.cola) + ' \u00b7 Voz ' + seg(t.pedir, t.audio) + ' \u00b7 Total ' + seg(t.ini, t.play);
    window.jarvisTiempos = txt;
    try { console.log('[Jarvis voz] ' + txt); } catch (e) {}
    var el = document.getElementById('vzTiempos');
    if (!el) {
      el = document.createElement('div');
      el.id = 'vzTiempos';
      el.style.cssText = 'position:fixed;left:0;right:0;top:calc(env(safe-area-inset-top,0px) + 2px);z-index:30;' +
        'text-align:center;font-size:11px;letter-spacing:.5px;color:#8fb4bf;opacity:.7;pointer-events:none;display:none';
      document.body.appendChild(el);
      var st = document.createElement('style');
      st.textContent = 'body.m-voz #vzTiempos{display:block !important}';
      document.head.appendChild(st);
    }
    el.textContent = txt;
  }

  function plano(t) { return window.mdPlano ? window.mdPlano(t) : String(t || ''); }
  function clave(t) { return plano(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); }
  function sinAcciones(t) { return String(t || '').replace(/\[ACCION:[^\]]*\]/g, ''); }
  function dividir(t) {
    var p = typeof dividirFrases === 'function' ? dividirFrases(t) : [plano(t)];
    return p.filter(function (x) { return x && x.trim(); });
  }
  function quiereHablar() {
    try {
      return !!((typeof hablarChat === 'function' && hablarChat()) || (typeof vozActiva !== 'undefined' && vozActiva));
    } catch (e) { return false; }
  }
  function servidorOK() { return typeof vozServidorOK === 'undefined' || vozServidorOK; }

  /* Lo que queda por decir del texto final, sabiendo lo que ya se dijo (comparado sin signos). */
  function resto(finalTxt, key) {
    var p = plano(finalTxt).replace(/\s+/g, ' ').trim();
    if (!key) return p;
    if (clave(finalTxt).indexOf(key) !== 0) return null;
    var pl = p.toLowerCase(), cnt = 0, i = 0, re = /[\p{L}\p{N}]/u;
    for (; i < pl.length && cnt < key.length; i++) if (re.test(pl[i])) cnt++;
    return p.slice(i).replace(/^[^\p{L}\p{N}]+/u, '').trim();   // sin el punto que quedo de la frase anterior
  }

  function pedir(s, it) {
    if (it.p) return it.p;
    var cab = { 'Content-Type': 'application/json' };
    if (s.premium) cab.Authorization = 'Bearer ' + (localStorage.getItem('jarvisAcceso') || '');
    var v = window.jarvisVoz;
    if (T && !T.pedir && s.items[0] === it) T.pedir = ahora();
    it.p = fetch('/voz', {
      method: 'POST',
      headers: cab,
      body: JSON.stringify({ texto: it.texto, premium: s.premium, tono: v && v.tono ? v.tono() : 1, vel: v && v.vel ? v.vel() : 1 })
    }).then(function (res) {
      if (!res.ok) throw new Error('voz');
      var eleven = res.headers.get('X-Voz-Motor') === 'eleven';
      return res.blob().then(function (b) { b.eleven = eleven; return b; });
    });
    it.p.catch(function () {});
    return it.p;
  }

  function empujar(s) {
    for (var k = 0; k <= ADELANTE; k++) {
      var it = s.items[s.actual + k];
      if (it) pedir(s, it);
    }
    if (s.despertar) { var d = s.despertar; s.despertar = null; d(); }
  }

  function reproducir(s, blob) {
    return new Promise(function (ok, mal) {
      var url = URL.createObjectURL(blob);
      function limpiar() { audioPlayer.onended = null; audioPlayer.onerror = null; URL.revokeObjectURL(url); s.liberar = null; }
      s.liberar = function () { limpiar(); ok(); };
      audioPlayer.onended = function () { limpiar(); ok(); };
      audioPlayer.onerror = function () { limpiar(); mal(new Error('audio')); };
      var v = window.jarvisVoz;
      if (v) { if (blob.eleven && v.normal) v.normal(audioPlayer); else if (v.aplicar) v.aplicar(audioPlayer); }
      audioPlayer.src = url;
      audioPlayer.play().catch(function (e) { limpiar(); mal(e); });
    });
  }

  function terminar(s, conFallo) {
    if (s.terminado) return;
    s.terminado = true;
    s.fin = true;
    if (conFallo) s.fallo = true;
    else if (sesion === s) sesion = null;
    if (finHablaActual === s.miFin) finHablaActual = null;
    hablando = false;
    if (estadoActual === 'hablando' || estadoActual === 'pensando') setEstado('reposo', 'En reposo');
    s.resolver();
  }

  function abortar(s) {
    if (s.terminado) return;
    s.fin = true;
    try { audioPlayer.pause(); } catch (e) {}
    if (s.liberar) s.liberar();
    if (s.despertar) { var d = s.despertar; s.despertar = null; d(); }
    terminar(s, false);
  }

  async function bucle(s) {
    try {
      while (!s.fin) {
        if (s.actual >= s.items.length) {
          if (s.cerrado) break;
          await new Promise(function (r) { s.despertar = r; });
          continue;
        }
        var it = s.items[s.actual];
        empujar(s);
        var blob = await pedir(s, it);
        if (s.fin) return;
        if (T && s.items[0] === it && !T.play && T.cola && T.pedir) { T.audio = ahora(); T.play = T.audio; mostrarTiempos(T); }
        await reproducir(s, blob);
        if (s.fin) return;
        s.keyHablado += clave(it.texto);
        s.actual++;
      }
      if (!s.fin) terminar(s, false);
    } catch (e) {
      if (s.fin) return;
      vozServidorOK = false;   // igual que la funcion original: el resto sale con la voz de respaldo
      terminar(s, true);
    }
  }

  function nueva(primero) {
    if (finHablaActual) { try { finHablaActual(); } catch (e) {} }
    var v = window.jarvisVoz;
    var s = {
      raw: '', pos: 0, items: [], actual: 0, cerrado: false, fin: false, fallo: false, terminado: false,
      keyEncolado: '', keyHablado: '', claveFinal: null, streamCerrado: false,
      premium: !!(v && v.premium && v.premium([primero])),
      despertar: null, liberar: null, resolver: null
    };
    s.promesa = new Promise(function (r) { s.resolver = r; });
    s.miFin = function () { abortar(s); };
    finHablaActual = s.miFin;
    sesion = s;
    bucle(s);
    return s;
  }

  function encolar(s, texto) {
    if (T && !T.cola && s.items.length === 0) T.cola = ahora();
    dividir(texto).forEach(function (p) {
      s.items.push({ texto: p, p: null });
      s.keyEncolado += clave(p);
    });
    empujar(s);
  }

  /* Corta lo que ya esta completo (frases terminadas) y lo manda a la cola de voz. */
  function cortar(s) {
    var buf = s.raw.slice(s.pos);
    var seguro = buf;
    if ((buf.match(/```/g) || []).length % 2) seguro = buf.slice(0, buf.lastIndexOf('```'));
    var a = seguro.lastIndexOf('[ACCION');
    if (a >= 0 && seguro.indexOf(']', a) < 0) seguro = seguro.slice(0, a);
    var primera = s.items.length === 0;
    var re = primera ? /[.!?\u2026]+(?=\s)|\n|[,;:](?=\s)/g : /[.!?\u2026]+(?=\s)|\n/g, m, fin = -1;
    while ((m = re.exec(seguro))) fin = m.index + m[0].length;
    if (fin < 0) return;
    var trozo = sinAcciones(buf.slice(0, fin));
    var util = clave(trozo).length;
    if (util < (primera ? MIN_PRIMERA : MIN_RESTO)) return;
    /* la primera frase solo corta en coma si ya lleva suficiente: asi empieza a hablar antes */
    if (primera && util < MIN_COMA && !/[.!?\u2026]\s*$/.test(trozo) && !/\n\s*$/.test(trozo)) return;
    s.pos += fin;
    encolar(s, trozo);
  }

  function vivo(t) {
    var s = sesion;
    if (s && s.fallo) { if (s.streamCerrado) { sesion = null; s = null; } else return; }
    if (!s) {
      if (!quiereHablar() || !servidorOK()) return;
      s = nueva(t);
    }
    if (s.cerrado || s.fin) return;
    s.raw += String(t);
    cortar(s);
  }

  function cerrarSesion(finalTxt) {
    var s = sesion;
    if (!s) return;
    s.claveFinal = clave(finalTxt);
    s.streamCerrado = true;
    if (s.fallo || s.cerrado || s.fin) return;
    var r = resto(finalTxt, s.keyEncolado);
    if (r === null) r = plano(sinAcciones(s.raw.slice(s.pos))).replace(/\s+/g, ' ').trim();
    s.cerrado = true;
    if (r) encolar(s, r); else empujar(s);
  }

  var deltaBase = window.jarvisDelta;
  window.jarvisDelta = function (t) {
    if (deltaBase) deltaBase.apply(this, arguments);
    try { if (t) vivo(t); } catch (e) {}
  };
  var cerrarBase = window.jarvisDeltaCerrar;
  window.jarvisDeltaCerrar = function (finalTxt) {
    var r = cerrarBase ? cerrarBase.apply(this, arguments) : null;
    try { cerrarSesion(finalTxt); } catch (e) {}
    return r;
  };
  var limpiarBase = window.jarvisDeltaLimpiar;
  window.jarvisDeltaLimpiar = function () {
    if (limpiarBase) limpiarBase.apply(this, arguments);
    try { var s = sesion; sesion = null; if (s) abortar(s); } catch (e) {}
  };

  /* hablar(): si ya hay una sesion hablando esta misma respuesta, se une a ella; si no, la de siempre. */
  window.hablar = function (txt) {
    var s = sesion;
    if (s && s.claveFinal && clave(txt) === s.claveFinal) {
      return s.promesa.then(function () {
        if (!s.fallo) return;
        if (sesion === s) sesion = null;
        var r = resto(txt, s.keyHablado);
        if (r === null) r = plano(txt);
        if (r) return original(r);
      });
    }
    return original(txt);
  };
})();
