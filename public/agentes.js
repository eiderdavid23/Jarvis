/* Pantalla de Agentes: ver sus informes, crear y borrar. */
(function () {
  var nuevo = document.getElementById('sbNuevo');
  if (!nuevo) return;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sbItem';
  btn.textContent = '🤖 Agentes';
  nuevo.parentNode.insertBefore(btn, nuevo.nextSibling);

  var CAMPO = 'width:100%;box-sizing:border-box;margin:0 0 10px;padding:12px;border-radius:14px;border:1px solid #24414d;background:#111a22;color:#eaf6fa;font:16px sans-serif';
  var BOTON = 'width:100%;min-height:48px;border:0;border-radius:14px;background:#00e5ff;color:#04121a;font:600 16px sans-serif';
  var lista;

  function el(tag, css, texto) {
    var x = document.createElement(tag);
    x.style.cssText = css || '';
    if (texto) x.textContent = texto;
    return x;
  }
  function pedir(url, op) {
    return fetch(url, op).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok) throw new Error(d.error || 'No pude conectar.');
        return d;
      });
    });
  }
  function cargar() {
    lista.textContent = 'Cargando…';
    pedir('/agentes').then(function (filas) {
      lista.textContent = filas.length ? '' : 'Todavía no tiene agentes.';
      filas.forEach(function (a) {
        var t = el('div', 'border:1px solid #24414d;border-radius:14px;padding:14px;margin:0 0 10px');
        t.appendChild(el('b', '', a.nombre + ' · ' + a.hora + ':00'));
        t.appendChild(el('p', 'white-space:pre-wrap;margin:8px 0', a.resultado || 'Aún no ha trabajado.'));
        var x = el('button', 'border:0;background:none;color:#ff8a8a;padding:8px 0;font:14px sans-serif', 'Borrar');
        x.onclick = function () {
          if (x.textContent === 'Borrar') { x.textContent = 'Toque otra vez para borrar'; return; }
          pedir('/agentes/' + a.id, { method: 'DELETE' }).then(cargar, fallo);
        };
        t.appendChild(x);
        lista.appendChild(t);
      });
    }, fallo);
  }
  function fallo(e) { lista.textContent = e.message; }

  btn.onclick = function () {
    var caja = el('div', 'position:fixed;inset:0;z-index:99999;overflow:auto;background:#070b10;color:#eaf6fa;font:16px sans-serif;padding:calc(env(safe-area-inset-top,0px) + 12px) 16px 40px');
    var volver = el('button', 'border:0;background:none;color:#eaf6fa;font:600 18px sans-serif;padding:8px 0 16px', '← Agentes');
    volver.onclick = function () { caja.remove(); };
    var nombre = el('input', CAMPO), tarea = el('textarea', CAMPO), hora = el('select', CAMPO);
    nombre.placeholder = 'Nombre (ej. Noticias)';
    tarea.placeholder = '¿Qué debe hacer?';
    tarea.rows = 3;
    for (var h = 0; h < 24; h++) hora.add(new Option('Todos los días a las ' + h + ':00', h));
    hora.value = 7;
    var crear = el('button', BOTON, 'Crear agente');
    crear.onclick = function () {
      crear.disabled = true;
      pedir('/agentes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
        nombre: nombre.value, instruccion: tarea.value, hora: Number(hora.value),
        zona: Intl.DateTimeFormat().resolvedOptions().timeZone }) })
        .then(function () { nombre.value = tarea.value = ''; cargar(); }, function (e) { alert(e.message); })
        .then(function () { crear.disabled = false; });
    };
    lista = el('div', 'margin-top:20px');
    [volver, nombre, tarea, hora, crear, lista].forEach(function (x) { caja.appendChild(x); });
    document.body.appendChild(caja);
    cargar();
  };
})();
