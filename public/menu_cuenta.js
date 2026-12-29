/* Pie del sidebar: al tocar tu nombre se abre Ajustes directo (sin menu flotante).
   "Mi memoria" vive dentro de Ajustes (#tabMemoria, #mmLista, #mmTodo). */
(function () {
  var pie = document.getElementById('sbPie');
  if (!pie) return;

  var CHEV = '<svg class="mcChev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18"/></svg>';
  function ponerChev() {
    if (pie.querySelector('.mcChev')) return;
    pie.insertAdjacentHTML('beforeend', CHEV);
  }
  ponerChev();
  new MutationObserver(ponerChev).observe(pie, { childList: true });

  pie.addEventListener('click', function (e) {
    if (e.target.closest('.syBtn')) return; /* el click de Cerrar sesion no debe reabrir Ajustes */
    if (typeof cerrarSidebar === 'function') cerrarSidebar();
    if (typeof abrirAjustes === 'function') abrirAjustes();
  });

  /* ---------- Mi memoria (dentro de Ajustes) ---------- */
  var lista = document.getElementById('mmLista');
  var btnTodo = document.getElementById('mmTodo');
  var tabMem = document.querySelector('.tabAjuste[data-tab="memoria"]');
  if (!lista || !btnTodo) return;
  var confirmando = null;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
  }
  /* ---------- Biblioteca: los recuerdos ordenados por estantes, con buscador ---------- */
  var ESTANTES = [
    ['👤 Sobre usted', /nombre|apodo|edad|cumple|pais|ciudad|vive|direccion|telefono|correo/],
    ['👨‍👩‍👧 Personas', /mama|papa|herman|novi|espos|hij|amig|famili|pareja|contacto|mascota|perro|gato/],
    ['❤️ Gustos', /gust|favorit|prefer|musica|cancion|artista|comida|pelicula|serie|juego|color|deporte|equipo/],
    ['💼 Trabajo y estudio', /trabaj|estudi|proyecto|empresa|colegio|universidad|curso|carrera|cliente/],
    ['📅 Rutinas y metas', /rutina|horario|meta|objetivo|habito|gimnasio|despierta|duerme/],
    ['📦 Otros', /./]
  ];
  var todas = [], abiertos = {};
  var buscador = document.createElement('input');
  buscador.type = 'search';
  buscador.className = 'mmBuscar';
  buscador.placeholder = 'Buscar en su biblioteca…';
  lista.parentNode.insertBefore(buscador, lista);
  buscador.addEventListener('input', dibujar);

  function plano(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/_/g, ' ');
  }
  function estante(f) {
    /* primero manda el tema; si no dice nada, se mira el dato */
    var textos = [plano(f.clave), plano(f.valor)];
    for (var t = 0; t < textos.length; t++) {
      for (var i = 0; i < ESTANTES.length - 1; i++) {
        if (ESTANTES[i][1].test(textos[t])) return i;
      }
    }
    return ESTANTES.length - 1;
  }
  function fila(f) {
    return '<div class="mmFila"><div class="mmTxt"><b>' + esc(String(f.clave).replace(/_/g, ' ')) + '</b><span>' + esc(f.valor) + '</span></div>'
      + '<button class="mmDel" data-clave="' + esc(f.clave) + '" aria-label="Borrar">&times;</button></div>';
  }
  function dibujar() {
    buscador.hidden = !todas.length;
    btnTodo.hidden = !todas.length;
    if (!todas.length) {
      lista.innerHTML = '<div class="mmVacio">Aún no recuerdo nada de usted. Cuénteme algo en un chat y lo guardaré.</div>';
      return;
    }
    var q = plano(buscador.value).trim();
    var grupos = ESTANTES.map(function () { return []; });
    todas.forEach(function (f) {
      if (!q || (plano(f.clave) + ' ' + plano(f.valor)).indexOf(q) >= 0) grupos[estante(f)].push(f);
    });
    var html = grupos.map(function (g, i) {
      if (!g.length) return '';
      return '<details class="mmEstante" data-i="' + i + '"' + (q || abiertos[i] ? ' open' : '') + '><summary>' + ESTANTES[i][0]
        + '<i>' + g.length + '</i></summary>' + g.map(fila).join('') + '</details>';
    }).join('');
    lista.innerHTML = html || '<div class="mmVacio">No encontré nada con esa búsqueda.</div>';
  }
  lista.addEventListener('click', function (e) {
    var t = e.target.closest('summary');
    if (t) abiertos[t.parentNode.dataset.i] = !t.parentNode.open;
  });
  function pintar(filas) {
    todas = filas;
    dibujar();
  }
  function cargar() {
    reiniciarTodo();
    lista.innerHTML = '<div class="mmVacio">Cargando…</div>';
    btnTodo.hidden = true;
    fetch('/memorias').then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(pintar)
      .catch(function () { lista.innerHTML = '<div class="mmVacio">No pude cargar su memoria. Intente de nuevo.</div>'; });
  }
  function borrar(cuerpo) {
    return fetch('/memorias', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) })
      .then(function (r) { if (!r.ok) throw 0; });
  }
  lista.addEventListener('click', function (e) {
    var b = e.target.closest('.mmDel');
    if (!b) return;
    borrar({ clave: b.dataset.clave }).then(function () {
      pintar(todas.filter(function (f) { return f.clave !== b.dataset.clave; }));
    }).catch(cargar);
  });

  function reiniciarTodo() {
    clearTimeout(confirmando);
    confirmando = null;
    btnTodo.textContent = 'Borrar todo';
  }
  btnTodo.addEventListener('click', function () {
    if (!confirmando) {
      btnTodo.textContent = 'Toque otra vez para confirmar';
      confirmando = setTimeout(reiniciarTodo, 3500);
      return;
    }
    reiniciarTodo();
    borrar({ todo: true }).then(function () { pintar([]); }).catch(cargar);
  });
  if (tabMem) tabMem.addEventListener('click', cargar);
})();
