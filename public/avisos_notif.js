/* Avisos de notificaciones (solo en la app de Android): Jarvis lee las notificaciones de las apps
   que elijas y te avisa con su voz. Tarjeta en Ajustes + ventana de configuracion. */
(function () {
  var cap = window.Capacitor;
  var nativo = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  if (!nativo) return;
  var A = (cap.Plugins || {}).Avisos || (cap.registerPlugin && cap.registerPlugin('Avisos'));
  var MN = (cap.Plugins || {}).Manos || (cap.registerPlugin && cap.registerPlugin('Manos'));
  if (!A) return;

  var est = { acceso: false, voz: true, grupos: true, modo: 'quien', trato: 'Señor' };
  var apps = [];
  var filtro = '';
  var contactos = [], sugeridos = [], respTodos = true;
  var fondo = null, cuerpo = null, guardaT = null;

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }

  function sinTildes(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  function interruptor(on, alCambiar) {
    var b = el('button', 'avSw' + (on ? ' on' : ''));
    b.type = 'button';
    b.setAttribute('role', 'switch');
    b.setAttribute('aria-checked', on ? 'true' : 'false');
    b.addEventListener('click', function () {
      var nuevo = !b.classList.contains('on');
      b.classList.toggle('on', nuevo);
      b.setAttribute('aria-checked', nuevo ? 'true' : 'false');
      alCambiar(nuevo);
    });
    return b;
  }

  function guardarApps() {
    clearTimeout(guardaT);
    guardaT = setTimeout(function () {
      var pk = apps.filter(function (a) { return a.activa; }).map(function (a) { return a.paquete; });
      Promise.resolve(A.guardarApps({ paquetes: pk })).catch(function () {});
    }, 250);
  }

  function ejemplo(modo) {
    var t = est.trato;
    if (modo === 'solo') return '«' + t + ', tiene un nuevo mensaje en WhatsApp.»';
    if (modo === 'quien') return '«' + t + ', tiene un nuevo mensaje de María en WhatsApp.»';
    return '«' + t + ', María le escribe por WhatsApp: ¿vienes a cenar?»';
  }

  function pintar() {
    if (!cuerpo) return;
    var tope = cuerpo.scrollTop;
    cuerpo.textContent = '';

    if (!est.acceso) {
      var av = el('div', 'avAviso');
      av.appendChild(el('div', null, 'Para leer tus notificaciones, Android necesita que le des permiso a Jarvis. ' +
        'Si la app no viene de la Play Store, primero permite los ajustes restringidos.'));
      var b1 = el('button', null, '1. Permitir ajustes restringidos');
      b1.type = 'button';
      b1.addEventListener('click', function () {
        if (!MN) return;
        var r = MN.abrirInfoApp ? MN.abrirInfoApp() : MN.abrirAjustes();
        Promise.resolve(r).catch(function () {});
      });
      var b2 = el('button', null, '2. Dar acceso a notificaciones');
      b2.type = 'button';
      b2.addEventListener('click', function () { Promise.resolve(A.abrirPermiso()).catch(function () {}); });
      av.appendChild(b1);
      av.appendChild(b2);
      cuerpo.appendChild(av);
    }

    var fila = el('div', 'avFila');
    var tx = el('div');
    tx.appendChild(el('div', 'avT', 'Anunciar en voz alta'));
    tx.appendChild(el('div', 'avS', 'Jarvis te avisa con su voz'));
    fila.appendChild(tx);
    fila.appendChild(interruptor(est.voz, function (v) {
      est.voz = v;
      Promise.resolve(A.configurar({ voz: v })).catch(function () {});
    }));
    cuerpo.appendChild(fila);

    var filaG = el('div', 'avFila');
    var txG = el('div');
    txG.appendChild(el('div', 'avT', 'Avisar de grupos'));
    txG.appendChild(el('div', 'avS', 'Apagado: no dice los mensajes de grupos'));
    filaG.appendChild(txG);
    filaG.appendChild(interruptor(est.grupos, function (v) {
      est.grupos = v;
      Promise.resolve(A.configurar({ grupos: v })).catch(function () {});
    }));
    cuerpo.appendChild(filaG);

    cuerpo.appendChild(el('div', 'avSec', 'Cómo te avisa'));
    [['solo', 'Solo avisar'], ['quien', 'Quién la envía'], ['completo', 'Mensaje completo']].forEach(function (m) {
      var o = el('button', 'avOpc' + (est.modo === m[0] ? ' on' : ''));
      o.type = 'button';
      o.appendChild(el('b', null, m[1]));
      o.appendChild(el('i', null, ejemplo(m[0])));
      o.addEventListener('click', function () {
        est.modo = m[0];
        Promise.resolve(A.configurar({ modo: m[0] })).catch(function () {});
        pintar();
      });
      cuerpo.appendChild(o);
    });

    cuerpo.appendChild(el('div', 'avSec', 'Cómo te llama'));
    var esSenor = est.trato === 'Señor', esJefe = est.trato === 'Jefe';
    var personal = !esSenor && !esJefe;
    var chips = el('div', 'avChips');
    [['Señor', esSenor], ['Jefe', esJefe], ['Personalizado', personal]].forEach(function (c) {
      var b = el('button', 'avChip' + (c[1] ? ' on' : ''), c[0]);
      b.type = 'button';
      b.addEventListener('click', function () {
        if (c[0] === 'Personalizado') {
          est.trato = personal ? est.trato : 'Amigo';
        } else {
          est.trato = c[0];
        }
        Promise.resolve(A.configurar({ trato: est.trato })).catch(function () {});
        window.dispatchEvent(new CustomEvent('jarvis-trato', { detail: est.trato }));
        pintar();
      });
      chips.appendChild(b);
    });
    cuerpo.appendChild(chips);
    if (personal) {
      var inp = el('input', 'avTrato');
      inp.type = 'text';
      inp.maxLength = 30;
      inp.value = est.trato;
      inp.placeholder = '¿Cómo quieres que te llame?';
      inp.addEventListener('change', function () {
        var v = inp.value.replace(/\s+/g, ' ').trim();
        if (!v) { inp.value = est.trato; return; }
        est.trato = v;
        Promise.resolve(A.configurar({ trato: v })).catch(function () {});
        window.dispatchEvent(new CustomEvent('jarvis-trato', { detail: v }));
      });
      cuerpo.appendChild(inp);
    }

    pintarContactos();

    var busca = el('div', 'avBusca');
    var q = el('input');
    q.type = 'search';
    q.placeholder = 'Buscar app…';
    q.value = filtro;
    q.addEventListener('input', function () { filtro = q.value; pintarLista(); });
    var todas = el('button', 'avMini', 'Todas');
    todas.type = 'button';
    todas.addEventListener('click', function () { marcar(true); });
    var ninguna = el('button', 'avMini', 'Ninguna');
    ninguna.type = 'button';
    ninguna.addEventListener('click', function () { marcar(false); });
    [q, todas, ninguna].forEach(function (e) { busca.appendChild(e); });
    cuerpo.appendChild(busca);

    var lista = el('div', 'avLista');
    lista.id = 'avLista';
    cuerpo.appendChild(lista);
    pintarLista();
    cuerpo.scrollTop = tope;
  }

  function guardarContactos() {
    Promise.resolve(A.guardarContactos({ lista: contactos })).catch(function () {});
  }

  function agregarContacto(nombre) {
    nombre = String(nombre || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!nombre) return;
    var n = sinTildes(nombre);
    if (contactos.some(function (c) { return sinTildes(c) === n; })) return;
    contactos.push(nombre);
    guardarContactos();
    pintar();
  }

  function pintarContactos() {
    cuerpo.appendChild(el('div', 'avSec', 'Responder por voz a'));
    var fila = el('div', 'avApp');
    var tt = el('div');
    tt.appendChild(el('div', 'avN', 'Todos mis contactos'));
    tt.appendChild(el('div', 'avC', 'Nunca a grupos'));
    fila.appendChild(tt);
    fila.appendChild(interruptor(respTodos, function (v) {
      respTodos = v;
      Promise.resolve(A.guardarRespTodos && A.guardarRespTodos({ valor: v })).catch(function () {});
      pintar();
    }));
    cuerpo.appendChild(fila);
    if (respTodos) {
      cuerpo.appendChild(el('div', 'avS', 'Jarvis podrá responder por WhatsApp a cualquier contacto, ' +
        'cuando se lo pidas, y solo mientras su notificación siga visible. Nunca a grupos.'));
      return;
    }
    cuerpo.appendChild(el('div', 'avS', 'Jarvis solo podrá responder por WhatsApp a estos contactos, ' +
      'cuando se lo pidas, y solo mientras su notificación siga visible. Nunca a grupos.'));
    var chips = el('div', 'avChips');
    if (!contactos.length) chips.appendChild(el('div', 'avVacio', 'Ninguno todavía: no responderé a nadie.'));
    contactos.forEach(function (c) {
      var b = el('button', 'avChip on', c + '  ✕');
      b.type = 'button';
      b.addEventListener('click', function () {
        contactos = contactos.filter(function (x) { return x !== c; });
        guardarContactos();
        pintar();
      });
      chips.appendChild(b);
    });
    cuerpo.appendChild(chips);

    var ya = contactos.map(sinTildes);
    var sug = sugeridos.filter(function (q) { return ya.indexOf(sinTildes(q)) < 0; });
    if (sug.length) {
      cuerpo.appendChild(el('div', 'avS', 'Te escribieron hace poco (toca para permitir):'));
      var cs = el('div', 'avChips');
      sug.forEach(function (q) {
        var b = el('button', 'avChip', '+ ' + q);
        b.type = 'button';
        b.addEventListener('click', function () { agregarContacto(q); });
        cs.appendChild(b);
      });
      cuerpo.appendChild(cs);
    }

    var inp = el('input', 'avTrato');
    inp.type = 'text';
    inp.maxLength = 60;
    inp.placeholder = 'O escribe el nombre como sale en WhatsApp';
    inp.addEventListener('change', function () { agregarContacto(inp.value); });
    cuerpo.appendChild(inp);
  }

  function visibles() {
    var f = sinTildes(filtro.trim());
    return apps.filter(function (a) { return !f || sinTildes(a.nombre).indexOf(f) >= 0; });
  }

  function marcar(v) {
    visibles().forEach(function (a) { a.activa = v; });
    guardarApps();
    pintarLista();
  }

  function pintarLista() {
    var lista = document.getElementById('avLista');
    if (!lista) return;
    lista.textContent = '';
    var vs = visibles();
    if (!vs.length) {
      lista.appendChild(el('div', 'avVacio', apps.length ? 'Ninguna app coincide.' : 'Cargando apps…'));
      return;
    }
    vs.forEach(function (a) {
      var f = el('div', 'avApp');
      var t = el('div');
      t.appendChild(el('div', 'avN', a.nombre));
      if (a.categoria) t.appendChild(el('div', 'avC', a.categoria));
      f.appendChild(t);
      f.appendChild(interruptor(a.activa, function (v) { a.activa = v; guardarApps(); }));
      lista.appendChild(f);
    });
  }

  function cargar() {
    Promise.resolve(A.estado()).then(function (e) {
      if (e) est = { acceso: !!e.acceso, voz: e.voz !== false, grupos: e.grupos !== false, modo: e.modo || 'quien', trato: e.trato || 'Señor' };
      pintar();
    }).catch(pintar);
    Promise.resolve(A.contactos()).then(function (r) {
      contactos = (r && r.contactos) || [];
      pintar();
    }).catch(function () {});
    Promise.resolve(A.respTodos && A.respTodos()).then(function (r) {
      if (r && typeof r.valor === 'boolean') respTodos = r.valor;
      pintar();
    }).catch(function () {});
    Promise.resolve(A.recientes()).then(function (r) {
      var vistos = {}, lista = [];
      ((r && r.notificaciones) || []).forEach(function (n) {
        var q = String(n.quien || '').trim();
        if (!q || n.esGrupo || n.grupo || vistos[sinTildes(q)]) return;
        vistos[sinTildes(q)] = 1;
        lista.push(q);
      });
      sugeridos = lista;
      pintar();
    }).catch(function () {});
    Promise.resolve(A.apps()).then(function (r) {
      apps = (r && r.apps) || [];
      pintarLista();
    }).catch(function () { apps = []; pintarLista(); });
  }

  function cerrar() {
    if (fondo && fondo.parentNode) fondo.parentNode.removeChild(fondo);
    fondo = null; cuerpo = null;
    document.removeEventListener('visibilitychange', alVolver);
  }

  // Al volver de los ajustes de Android, revisa si ya diste el permiso.
  function alVolver() {
    if (document.visibilityState !== 'visible' || !cuerpo) return;
    Promise.resolve(A.estado()).then(function (e) {
      if (e && !!e.acceso !== est.acceso) { est.acceso = !!e.acceso; pintar(); }
    }).catch(function () {});
  }

  function abrir() {
    if (fondo) return;
    fondo = el('div', 'avFondo');
    fondo.addEventListener('click', function (ev) { if (ev.target === fondo) cerrar(); });
    var v = el('div', 'avVent');
    v.setAttribute('role', 'dialog');
    v.setAttribute('aria-label', 'Avisos de notificaciones');
    var cab = el('div', 'avCab');
    cab.appendChild(el('h2', null, 'Avisos de notificaciones'));
    var x = el('button', 'avX');
    x.type = 'button';
    x.setAttribute('aria-label', 'Cerrar');
    x.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    x.addEventListener('click', cerrar);
    cab.appendChild(x);
    cuerpo = el('div', 'avCuerpo');
    var pie = el('div', 'avPie');
    var probar = el('button', 'avProbar', 'Probar aviso');
    probar.type = 'button';
    probar.addEventListener('click', function () { Promise.resolve(A.probar()).catch(function () {}); });
    var listo = el('button', 'avListo', 'Listo');
    listo.type = 'button';
    listo.addEventListener('click', cerrar);
    pie.appendChild(probar);
    pie.appendChild(listo);
    v.appendChild(cab);
    v.appendChild(cuerpo);
    v.appendChild(pie);
    fondo.appendChild(v);
    document.body.appendChild(fondo);
    document.addEventListener('visibilitychange', alVolver);
    pintar();
    cargar();
  }

  function montar() {
    var cont = document.getElementById('hrCont');
    if (!cont || document.getElementById('avCaja')) return !!cont;
    var caja = el('div', 'avCaja');
    caja.id = 'avCaja';
    caja.appendChild(el('b', null, 'Avisos de notificaciones'));
    caja.appendChild(el('div', 'avAyuda', 'Jarvis lee las notificaciones de las apps que elijas (como WhatsApp) y te avisa con su voz.'));
    var b = el('button', 'avBtn0', 'Configurar avisos');
    b.type = 'button';
    b.addEventListener('click', abrir);
    caja.appendChild(b);
    cont.parentNode.insertBefore(caja, cont.nextSibling);
    return true;
  }

  window.jarvisAvisos = { abrir: abrir };

  var intentos = 0;
  var reloj = setInterval(function () {
    if (montar() || ++intentos > 40) clearInterval(reloj);
  }, 300);
})();
