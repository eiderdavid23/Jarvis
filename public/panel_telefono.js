/* Panel (D4): tarjeta «Teléfono» con Linterna, Brillo −/+, Volumen −/+ y Bloquear.
   Solo en la app de Android: usa las mismas funciones de las Manos que las órdenes de voz. */
(function () {
  'use strict';
  var cap = window.Capacitor;
  var nativo = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  var panel = document.getElementById('panelHrz');
  if (!nativo || !panel || document.getElementById('hrzTelefono')) return;
  var M = (cap.Plugins || {}).Manos || (cap.registerPlugin && cap.registerPlugin('Manos'));
  if (!M) return;

  var SVG = function (c) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + c + '</svg>';
  };
  var VOL = '<path d="M11 5L6 9H2v6h4l5 4z"/>';
  var BOTONES = [
    ['linterna', 'Linterna', SVG('<path d="M9 2h6v4l-1 2v13a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V8L9 6z"/><line x1="12" y1="11" x2="12" y2="14"/>')],
    ['brillo_menos', 'Brillo −', SVG('<circle cx="12" cy="12" r="3"/><line x1="12" y1="3" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="21"/><line x1="3" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="21" y2="12"/>')],
    ['brillo_mas', 'Brillo +', SVG('<circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/><line x1="4.9" y1="4.9" x2="7" y2="7"/><line x1="17" y1="17" x2="19.1" y2="19.1"/><line x1="4.9" y1="19.1" x2="7" y2="17"/><line x1="17" y1="7" x2="19.1" y2="4.9"/>')],
    ['volumen_menos', 'Volumen −', SVG(VOL + '<line x1="16" y1="12" x2="22" y2="12"/>')],
    ['volumen_mas', 'Volumen +', SVG(VOL + '<line x1="16" y1="12" x2="22" y2="12"/><line x1="19" y1="9" x2="19" y2="15"/>')],
    ['bloquear', 'Bloquear', SVG('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>')]
  ];

  var st = document.createElement('style');
  st.textContent =
    '#hrzTelefono .tGrid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}' +
    '#hrzTelefono .tBtn{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;' +
    'padding:16px 4px;background:rgba(var(--pc-rgb),.06);border:1px solid var(--hrz-card-border);border-radius:14px;' +
    'color:var(--hrz-text);font-size:13.5px;font-family:inherit;cursor:pointer}' +
    '#hrzTelefono .tBtn svg{width:26px;height:26px;color:var(--pc)}' +
    '#hrzTelefono .tBtn:active{transform:scale(.96)}' +
    '#hrzTelefono .tBtn.on{background:rgba(var(--pc-rgb),.18);border-color:rgba(var(--pc-rgb),.6)}' +
    '#hrzTelefono .tBtn:disabled{opacity:.6}' +
    '#hrzTelefono .tMsg{min-height:16px;margin-top:10px;font-size:12px;color:var(--hrz-faint);text-align:center}' +
    '#hrzTelefono .tMsg.mal{color:var(--hrz-bad)}';
  document.head.appendChild(st);

  var card = document.createElement('div');
  card.id = 'hrzTelefono';
  card.className = 'hrzCard';
  var tit = document.createElement('h3');
  tit.className = 'hrzTitulo';
  tit.textContent = 'Teléfono';
  var grid = document.createElement('div');
  grid.className = 'tGrid';
  var msg = document.createElement('div');
  msg.className = 'tMsg';
  card.appendChild(tit);
  card.appendChild(grid);
  card.appendChild(msg);

  var reloj = null;
  function aviso(t, mal) {
    msg.textContent = t || '';
    msg.classList.toggle('mal', !!mal);
    clearTimeout(reloj);
    reloj = setTimeout(function () { msg.textContent = ''; msg.classList.remove('mal'); }, 4000);
  }

  function usar(b, tipo) {
    b.disabled = true;
    Promise.resolve(M.telefono({ tipo: tipo })).then(function (r) {
      aviso(r && r.texto ? r.texto : 'Hecho', !(r && r.ok));
      if (tipo === 'linterna' && r && r.ok) b.classList.toggle('on', /encendida/.test(r.texto));
    }).catch(function () {
      aviso('Instala la APK nueva para usar estos botones.', true);
    }).then(function () { b.disabled = false; });
  }

  BOTONES.forEach(function (d) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'tBtn';
    b.innerHTML = d[2] + '<span></span>';
    b.querySelector('span').textContent = d[1];
    b.addEventListener('click', function () { usar(b, d[0]); });
    grid.appendChild(b);
  });

  var pronto = panel.querySelector('.hrzPronto');
  panel.insertBefore(card, pronto || null);
})();
