/* Avisos de bateria (solo en la app de Android): tarjeta en el Panel con interruptor y boton «Probar aviso».
   La notificacion y la voz las hace el codigo nativo (BateriaAvisos.java). */
(function () {
  var cap = window.Capacitor;
  var nativo = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  if (!nativo) return;
  var A = (cap.Plugins || {}).Avisos || (cap.registerPlugin && cap.registerPlugin('Avisos'));
  if (!A || !A.bateriaEstado) return;
  var panel = document.getElementById('panelHrz');
  if (!panel || document.getElementById('hrzBateria')) return;

  var st = document.createElement('style');
  st.textContent =
    '#hrzBateria .bFila{display:flex;align-items:center;gap:12px}' +
    '#hrzBateria .bTxt{flex:1;font-size:12.5px;color:var(--hrz-dim);line-height:1.45}' +
    '#hrzBateria .bTxt b{display:block;color:var(--hrz-text);font-size:14px;margin-bottom:2px}' +
    '#hrzBateria .bSw{width:46px;height:26px;border-radius:999px;border:1px solid var(--hrz-card-border);background:rgba(255,255,255,.08);position:relative;padding:0;flex-shrink:0;transition:background .2s}' +
    '#hrzBateria .bSw::after{content:"";position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:#9db3c6;transition:transform .2s,background .2s}' +
    '#hrzBateria .bSw.on{background:rgba(var(--pc-rgb),.35);border-color:var(--pc)}' +
    '#hrzBateria .bSw.on::after{transform:translateX(20px);background:var(--pc)}' +
    '#hrzBateria .bPie{display:flex;align-items:center;justify-content:space-between;margin-top:12px;gap:10px}' +
    '#hrzBateria .bEst{font-size:12px;color:var(--hrz-faint)}' +
    '#hrzBateria .bEst.mal{color:var(--hrz-bad)}' +
    '#hrzBateria .bProbar{background:transparent;border:1px solid rgba(var(--pc-rgb),.45);color:var(--pc);border-radius:999px;padding:7px 14px;font-family:var(--hrz-hud);font-size:10px;letter-spacing:.12em}';
  document.head.appendChild(st);

  var card = document.createElement('div');
  card.id = 'hrzBateria';
  card.className = 'hrzCard';
  card.innerHTML =
    '<h3 class="hrzTitulo">Avisos de batería</h3>' +
    '<div class="bFila"><div class="bTxt"><b>Notificación y voz</b>' +
    'Al bajar a 20, 15, 10, 5 y 3 %, y al conectar o desconectar el cargador.</div>' +
    '<button type="button" class="bSw" role="switch" aria-checked="false" aria-label="Avisos de batería"></button></div>' +
    '<div class="bPie"><span class="bEst">…</span><button type="button" class="bProbar">PROBAR AVISO</button></div>';
  var pronto = panel.querySelector('.hrzPronto');
  panel.insertBefore(card, pronto || null);

  var sw = card.querySelector('.bSw');
  var est = card.querySelector('.bEst');
  var probar = card.querySelector('.bProbar');

  function pintar(r) {
    var on = !!(r && r.activo);
    sw.classList.toggle('on', on);
    sw.setAttribute('aria-checked', on ? 'true' : 'false');
    est.classList.remove('mal');
    if (r && r.activo && r.notif === false) {
      est.textContent = 'Falta permitir las notificaciones de Jarvis en Android.';
      est.classList.add('mal');
    } else {
      est.textContent = (r && r.nivel >= 0) ? 'Batería ahora: ' + r.nivel + ' %' : 'Batería: sin dato';
    }
  }
  function refrescar() {
    A.bateriaEstado().then(pintar).catch(function () { est.textContent = 'Sin dato'; });
  }
  sw.addEventListener('click', function () {
    var nuevo = !sw.classList.contains('on');
    A.bateriaConfigurar({ activo: nuevo }).then(pintar).catch(function () {});
  });
  probar.addEventListener('click', function () {
    A.bateriaProbar().then(function () { setTimeout(refrescar, 600); }).catch(function () {});
  });
  new MutationObserver(function () {
    if (document.body.classList.contains('hrz-panel')) refrescar();
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  refrescar(); /* tambien arranca el receptor de bateria en el celular */
})();
