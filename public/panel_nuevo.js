/* Panel nuevo: hablar, agentes y biblioteca. Para sumar otra tarjeta, ver el final. */
(function () {
  'use strict';
  var panel = document.getElementById('panelHrz');
  if (!panel) return;

  var css = document.createElement('style');
  css.textContent =
    '#panelHrz{gap:14px}#panelHrz>*{flex-shrink:0}' +
    '.pnHola{margin:4px 2px 2px;font:500 27px var(--hrz-hud);color:inherit}' +
    '.pnHablar{display:flex;align-items:center;gap:16px;width:100%;padding:18px;border-radius:24px;text-align:left;color:inherit;font:inherit;border:1px solid rgba(var(--pc-rgb),.45);background:rgba(var(--pc-rgb),.1)}' +
    '.pnNucleo{width:52px;height:52px;flex-shrink:0;border-radius:50%;border:2px solid var(--pc);box-shadow:0 0 22px rgba(var(--pc-rgb),.45),inset 0 0 14px rgba(var(--pc-rgb),.4)}' +
    '.pnHablar b{display:block;font-size:18px}.pnHablar small,.pnGris{font-size:13px;color:var(--hrz-dim)}' +
    '#panelHrz .pnCard{border-radius:22px;padding:16px 18px}' +
    '.pnCab{display:flex;align-items:center;justify-content:space-between;margin-bottom:4px}.pnCab h2{margin:0;font-size:17px}' +
    '.pnBtn{min-height:44px;padding:0 16px;border-radius:999px;background:transparent;color:var(--pc);border:1px solid rgba(var(--pc-rgb),.45);font:600 13px sans-serif}' +
    '.pnFila{display:flex;justify-content:space-between;gap:12px;padding:11px 0 2px;margin-top:8px;border-top:1px solid var(--hrz-card-border);font-size:14px}' +
    '.pnFila span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pnFila span:last-child{flex-shrink:0;color:var(--hrz-dim)}' +
    '.pnLibre{border:1px dashed rgba(var(--pc-rgb),.35);border-radius:22px;padding:16px;text-align:center}';
  document.head.appendChild(css);

  function el(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  }
  function fila(a, b) {
    var f = el('div', 'pnFila');
    f.appendChild(el('span', '', a));
    f.appendChild(el('span', '', b));
    return f;
  }
  function tarjeta(titulo, boton, accion) {
    var c = el('section', 'hrzCard pnCard');
    var cab = el('div', 'pnCab');
    cab.appendChild(el('h2', '', titulo));
    var b = el('button', 'pnBtn', boton);
    b.type = 'button';
    b.addEventListener('click', accion);
    cab.appendChild(b);
    var cuerpo = el('div', '');
    c.appendChild(cab);
    c.appendChild(cuerpo);
    panel.appendChild(c);
    return cuerpo;
  }
  function pedir(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw 0; return r.json(); });
  }
  function aviso(cuerpo, texto) {
    cuerpo.textContent = '';
    cuerpo.appendChild(el('div', 'pnFila pnGris', texto));
  }

  panel.textContent = '';
  var hola = el('h1', 'pnHola');
  panel.appendChild(hola);

  var hablar = el('button', 'pnHablar');
  hablar.type = 'button';
  hablar.appendChild(el('span', 'pnNucleo'));
  var t = el('span', '');
  t.appendChild(el('b', '', 'Hablar con Jarvis'));
  t.appendChild(el('small', '', 'Toque para empezar'));
  hablar.appendChild(t);
  hablar.addEventListener('click', function () {
    var v = document.querySelector('#navHrz button[data-tab="voz"]');
    if (v) v.click();
    if (typeof entrarVoz === 'function') entrarVoz();
  });
  panel.appendChild(hablar);

  var agentes = tarjeta('Agentes', 'Abrir', function () {
    if (window.modulosJarvis) window.modulosJarvis.abrir('trabajos');
  });
  var biblio = tarjeta('Biblioteca', 'Abrir', function () {
    if (window.inicioOrbital) window.inicioOrbital.abrirAjustesTab('memoria');
  });
  panel.appendChild(el('div', 'pnLibre pnGris', 'Espacio para su próxima función'));

  var ESTADOS = { pendiente: 'Pendiente', en_curso: 'Trabajando', hecho: 'Listo', fallido: 'Falló', cancelado: 'Cancelado' };
  var TEMAS = [
    ['Sobre usted', /nombre|apodo|edad|cumple|pais|ciudad|vive|direccion|telefono|correo/],
    ['Personas', /mama|papa|herman|novi|espos|hij|amig|famili|pareja|contacto|mascota|perro|gato/],
    ['Gustos', /gust|favorit|prefer|musica|cancion|artista|comida|pelicula|serie|juego|color|deporte|equipo/],
    ['Trabajo y estudio', /trabaj|estudi|proyecto|empresa|colegio|universidad|curso|carrera|cliente/],
    ['Rutinas y metas', /rutina|horario|meta|objetivo|habito|gimnasio|despierta|duerme/],
    ['Otros', /./]
  ];
  function plano(s) {
    return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/_/g, ' ');
  }
  function cargar() {
    var h = new Date().getHours();
    var saludo = h >= 6 && h < 13 ? 'Buenos días' : h >= 13 && h < 19 ? 'Buenas tardes' : 'Buenas noches';
    var nombre = '';
    try { nombre = localStorage.getItem('jarvisNombre') || ''; } catch (e) {}
    hola.textContent = saludo + ', ' + (nombre || 'señor');

    pedir('/trabajos').then(function (d) {
      var l = (d.trabajos || []).slice(0, 3);
      if (!l.length) return aviso(agentes, 'Todavía no hay trabajos.');
      agentes.textContent = '';
      l.forEach(function (x) { agentes.appendChild(fila(x.titulo || 'Trabajo', ESTADOS[x.estado] || x.estado)); });
    }).catch(function () { aviso(agentes, 'No pude cargar los agentes.'); });

    pedir('/memorias').then(function (filas) {
      if (!filas.length) return aviso(biblio, 'Aún no hay recuerdos guardados.');
      var n = TEMAS.map(function () { return 0; });
      filas.forEach(function (f) {
        var textos = [plano(f.clave), plano(f.valor)];
        for (var j = 0; j < 2; j++) {
          for (var i = 0; i < TEMAS.length - 1; i++) {
            if (TEMAS[i][1].test(textos[j])) { n[i]++; return; }
          }
        }
        n[TEMAS.length - 1]++;
      });
      biblio.textContent = '';
      TEMAS.forEach(function (tema, i) { if (n[i]) biblio.appendChild(fila(tema[0], String(n[i]))); });
    }).catch(function () { aviso(biblio, 'No pude cargar la biblioteca.'); });
  }

  var antes = false;
  new MutationObserver(function () {
    var ahora = document.body.classList.contains('hrz-panel');
    if (ahora && !antes) cargar();
    antes = ahora;
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  cargar();

  /* Otra funcion: var c = tarjeta('Nombre', 'Abrir', function () {}); */
})();
