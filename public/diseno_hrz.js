/* Diseno HRZ (D1): marca en la cabecera, barra inferior Voz/Chat/Panel y pantalla Panel (esqueleto).
   Todo plan es gratis: el Panel muestra «Plan Plus» con todo desbloqueado. */
(function () {
  'use strict';
  var body = document.body;
  var barra = document.getElementById('barra');
  if (!barra || document.getElementById('navHrz')) return;

  /* ---------- Cabecera ---------- */
  var marca = document.createElement('div');
  marca.className = 'hrzMarca';
  marca.innerHTML =
    '<svg class="hrzLogo" viewBox="0 0 32 32" fill="none" stroke="currentColor" style="color:var(--pc)">' +
    '<circle cx="16" cy="16" r="13" stroke-width="1.4" opacity=".55"/>' +
    '<circle cx="16" cy="16" r="8.5" stroke-width="1.6"/>' +
    '<circle cx="16" cy="16" r="3.4" fill="currentColor" stroke="none"/></svg>' +
    '<div><div class="hrzNombre">JARVIS</div>' +
    '<div class="hrzLinea" id="hrzLinea"><i></i><span>En línea</span></div></div>';
  barra.appendChild(marca);

  function actualizarLinea() {
    var l = document.getElementById('hrzLinea');
    if (!l) return;
    var on = navigator.onLine !== false;
    l.classList.toggle('off', !on);
    l.lastChild.textContent = on ? 'En línea' : 'Sin conexión';
  }
  window.addEventListener('online', actualizarLinea);
  window.addEventListener('offline', actualizarLinea);
  actualizarLinea();

  var grupo = barra.querySelector('.grupoBarra');
  if (grupo) {
    var eng = document.createElement('button');
    eng.id = 'btnEngranajeHrz';
    eng.className = 'btnIcono';
    eng.setAttribute('aria-label', 'Ajustes');
    eng.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
    eng.addEventListener('click', function () {
      if (typeof abrirAjustes === 'function') abrirAjustes();
    });
    grupo.insertBefore(eng, grupo.firstChild);
  }

  /* ---------- Pantalla Panel (esqueleto; D2 la llena) ---------- */
  var panel = document.createElement('div');
  panel.id = 'panelHrz';
  panel.innerHTML =
    '<div class="hrzCard hrzPlan">' +
    '<div><b>PLAN PLUS</b><span>Todo desbloqueado · sin límites</span></div>' +
    '<div class="ins">ACTIVO</div></div>' +
    '<div class="hrzPronto">Aquí irán el reloj, el clima, la personalidad y el teléfono.</div>';
  body.appendChild(panel);

  /* ---------- Barra inferior ---------- */
  var nav = document.createElement('nav');
  nav.id = 'navHrz';
  var ICO = {
    voz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    panel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>'
  };
  var NOM = { voz: 'Voz', chat: 'Chat', panel: 'Panel' };
  ['voz', 'chat', 'panel'].forEach(function (k) {
    var b = document.createElement('button');
    b.type = 'button'; b.dataset.tab = k;
    b.innerHTML = ICO[k] + '<span>' + NOM[k] + '</span>';
    b.addEventListener('click', function () { ir(k); });
    nav.appendChild(b);
  });
  body.appendChild(nav);

  function colgar() {
    /* Decision de David: al salir del modo voz, la llamada cuelga. */
    try { if (typeof vozActiva !== 'undefined' && vozActiva) salirVoz(); } catch (e) {}
  }
  function ir(k) {
    if (k === 'panel') {
      colgar();
      body.classList.remove('hrz-voz');
      body.classList.add('hrz-panel');
    } else if (k === 'chat') {
      body.classList.remove('hrz-panel', 'hrz-voz');
      colgar();
    } else if (k === 'voz') {
      /* v1.83: solo se muestra la pantalla de Voz en reposo; el micro se activa al tocar el nucleo o «Hablar». */
      body.classList.remove('hrz-panel');
      body.classList.add('hrz-voz');
    }
    marcar();
  }
  function marcar() {
    var act = body.classList.contains('hrz-panel') ? 'panel' : (body.classList.contains('m-voz') || body.classList.contains('hrz-voz')) ? 'voz' : 'chat';
    Array.prototype.forEach.call(nav.children, function (b) { b.classList.toggle('on', b.dataset.tab === act); });
  }
  new MutationObserver(function () {
    /* Si algo entra al modo voz (boton de la esfera, orden hablada), se cierra el Panel.
       Solo se toca el body si sobra alguna clase: si no, se dispara a si mismo y la app se congela. */
    if (body.classList.contains('m-voz') && (body.classList.contains('hrz-panel') || body.classList.contains('hrz-voz'))) {
      body.classList.remove('hrz-panel', 'hrz-voz');
    }
    marcar();
  }).observe(body, { attributes: true, attributeFilter: ['class'] });
  marcar();
})();
