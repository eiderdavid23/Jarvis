/* v1.93: cabecera HUD del Panel (nucleo, cuatro accesos y «En este momento»). */
(function () {
  'use strict';
  var panel = document.getElementById('panelHrz');
  if (!panel || document.getElementById('hud')) return;
  var st = document.createElement('style');
  st.textContent =
    '#hud{order:-99;flex-shrink:0;--l:var(--pc,#5fe3f5)}' +
    '#hud h1{margin:4px 10px 0;font:500 17px "Space Grotesk",sans-serif;color:var(--hrz-text)}' +
    '.hudMapa{position:relative;width:100%;max-width:390px;margin:0 auto;aspect-ratio:390/324}' +
    '.hudMapa svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:var(--l)}' +
    '.hudMapa button{position:absolute;width:30%;min-height:52px;padding:0;border:0;background:none;text-align:left;font:11px Inter,sans-serif;color:var(--hrz-dim);cursor:pointer}' +
    '.hudMapa b{display:block;font:600 11px "Space Grotesk",sans-serif;letter-spacing:2px;color:var(--l)}' +
    '.hudMapa .iz{left:6%}.hudMapa .de{right:6%;text-align:right}.hudMapa .ar{top:2%}.hudMapa .ab{top:83%}' +
    '.hudMapa .nucleo{left:34.6%;top:31.5%;width:30.8%;aspect-ratio:1;border-radius:50%;border:2px solid var(--l);' +
    'background:radial-gradient(circle,#eaffff 0,var(--l) 14%,#0b3a48 42%,#04090e 72%);box-shadow:0 0 50px rgba(var(--pc-rgb,95,227,245),.4)}' +
    '#hud h2{margin:14px 10px 8px;font:600 11px Inter,sans-serif;letter-spacing:3px;color:var(--hrz-dim)}' +
    '.hudFila{display:flex;justify-content:space-between;gap:12px;margin:0 10px;padding:10px 0;border-top:1px solid rgba(var(--pc-rgb),.18);font-size:12px;color:var(--hrz-text)}' +
    '.hudFila span:first-child{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.hudFila span+span{color:var(--l)}' +
    '#panelHrz .hrzPlan{display:none}' +
    'body.hrz-panel #navHrz svg{display:none}body.hrz-panel #navHrz button{border:0;border-top:2px solid transparent;border-radius:0;background:none;letter-spacing:3px;text-transform:uppercase}' +
    'body.hrz-panel #navHrz button.on{border-top-color:var(--pc)}';
  document.head.appendChild(st);

  var hud = document.createElement('section');
  hud.id = 'hud';
  function aro(r, w, dash, op) {
    return '<circle cx="195" cy="162" r="' + r + '" stroke-width="' + w + '" stroke-dasharray="' + dash + '" opacity="' + op + '"/>';
  }
  hud.innerHTML = '<h1>A sus órdenes, señor</h1><div class="hudMapa">' +
    '<svg viewBox="0 0 390 324" aria-hidden="true">' +
    aro(150, 6, '2 8', .35) + aro(128, 1.5, '180 40 60 40', .6) + aro(86, 8, '40 6', .3) + aro(70, 1, 'none', .8) +
    '<path opacity=".55" d="M145 112L112 58H24M245 112L278 58H366M145 212L112 266H24M245 212L278 266H366"/></svg>' +
    '<button class="iz ar" data-a="agentes"><b>AGENTES</b><span id="hudAg">sus trabajos</span></button>' +
    '<button class="de ar" data-a="memoria"><b>MEMORIA</b>lo que aprendo</button>' +
    '<button class="iz ab" data-a="musica"><b>MÚSICA</b>lo que pida</button>' +
    '<button class="de ab" data-a="personas"><b>PERSONAS</b>quién es quién</button>' +
    '<button class="nucleo" data-a="voz" aria-label="Hablar con Jarvis"></button></div>' +
    '<h2>EN ESTE MOMENTO</h2><div id="hudLista"></div>';
  panel.appendChild(hud);

  /* La lista nueva reemplaza a la tarjeta de Agentes anterior. */
  [].forEach.call(panel.querySelectorAll('.pnCard'), function (c) {
    var h = c.querySelector('h2');
    if (h && h.textContent === 'Agentes') c.style.display = 'none';
  });

  function alChat(texto) {
    var nav = document.querySelector('#navHrz [data-tab="chat"]');
    if (nav) nav.click();
    var t = document.getElementById('texto');
    if (t) { t.value = texto; t.dispatchEvent(new Event('input', { bubbles: true })); t.focus(); }
  }
  var acciones = {
    agentes: function () { if (window.modulosJarvis) window.modulosJarvis.abrir('trabajos'); },
    memoria: function () { if (window.inicioOrbital) window.inicioOrbital.abrirAjustesTab('memoria'); },
    musica: function () { alChat('Pon música de '); },
    personas: function () { alChat('¿Qué sabe usted sobre '); },
    voz: function () {
      var nav = document.querySelector('#navHrz [data-tab="voz"]');
      if (nav) nav.click();
      if (typeof entrarVoz === 'function') entrarVoz();
    }
  };
  hud.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]');
    if (b) acciones[b.dataset.a]();
  });

  var TXT = { pendiente: 'en espera', en_curso: 'trabajando', hecho: 'terminó', fallido: 'falló', cancelado: 'cancelado' };
  function fila(a, b) {
    var f = document.createElement('div'); f.className = 'hudFila';
    [a, b].forEach(function (x) { var s = document.createElement('span'); s.textContent = x; f.appendChild(s); });
    return f;
  }
  function cargar() {
    fetch('/trabajos').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      var todos = d.trabajos || [], l = document.getElementById('hudLista');
      var n = todos.filter(function (x) { return x.estado === 'en_curso'; }).length;
      document.getElementById('hudAg').textContent = n ? n + ' trabajando' : 'sin tareas en curso';
      l.textContent = '';
      todos.slice(0, 3).forEach(function (x, i) {
        l.appendChild(fila('Agente ' + (i + 1) + ' · ' + (x.titulo || 'Trabajo'), TXT[x.estado] || x.estado));
      });
      if (!todos.length) l.appendChild(fila('Sin trabajos todavía', ''));
    }).catch(function () {
      var l = document.getElementById('hudLista');
      l.textContent = ''; l.appendChild(fila('No pude cargar los agentes', ''));
    });
  }
  function visible() { return !document.hidden && document.body.classList.contains('hrz-panel'); }
  var antes = false;
  new MutationObserver(function () {
    var v = visible();
    if (v && !antes) cargar();
    antes = v;
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  setInterval(function () { if (visible()) cargar(); }, 5000);
  cargar();
})();
