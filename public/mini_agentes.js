/* Agentes como mini Jarvis dentro del Panel. */
(function () {
  'use strict';
  var panel = document.getElementById('panelHrz');
  if (!panel) return;
  var caja = [].filter.call(panel.querySelectorAll('.pnCard'), function (c) {
    return c.querySelector('h2').textContent === 'Agentes';
  })[0];
  if (!caja) return;
  caja.lastChild.style.display = 'none';

  var css = document.createElement('style');
  css.textContent =
    '.maRes{font-size:13px;color:var(--hrz-dim);margin:0 0 12px}' +
    '.maRed{display:flex;flex-direction:column}' +
    '.maUno{display:flex;align-items:center;gap:12px;width:100%;padding:10px 0;border:0;border-top:1px solid var(--hrz-card-border);background:none;color:inherit;font:inherit;text-align:left;--c:var(--pc)}' +
    '.maUno svg{width:42px;height:42px;flex-shrink:0;color:var(--c);border-radius:14px;background:rgba(var(--pc-rgb),.08);padding:4px}' +
    '.maTxt{flex:1;min-width:0}.maTxt b,.maTxt span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.maTxt b{font-size:14px}.maTxt span{font-size:12px;color:var(--hrz-dim)}' +
    '.maUno small{font-size:11px;color:var(--c);border:1px solid;border-radius:999px;padding:3px 9px;white-space:nowrap}' +
    '.hecho{--c:#35c878}.fallido{--c:#ff6f6f}.cancelado,.libre{--c:#7f95a3}.pendiente{--c:#e9b949}' +
    '.en_curso .maBot{animation:maFlota 1.6s ease-in-out infinite}' +
    '.en_curso .maAro{animation:maGira 3s linear infinite;transform-origin:32px 36px}' +
    '.en_curso .maOjo{animation:maOjo 1.2s ease-in-out infinite}' +
    '@keyframes maFlota{50%{transform:translateY(-3px)}}@keyframes maGira{to{transform:rotate(360deg)}}@keyframes maOjo{50%{opacity:.3}}' +
    '@media (prefers-reduced-motion:reduce){.en_curso .maBot,.en_curso .maAro,.en_curso .maOjo{animation:none}}';
  document.head.appendChild(css);

  var BOT =
    '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
    '<circle class="maAro" cx="32" cy="36" r="27" stroke-dasharray="34 22" opacity=".35"/>' +
    '<g class="maBot"><path d="M32 18v-7"/><circle cx="32" cy="9" r="2.5" fill="currentColor"/>' +
    '<rect x="14" y="18" width="36" height="28" rx="13" fill="#0b1620"/>' +
    '<g class="maOjo" fill="currentColor" stroke="none"><rect x="22" y="28" width="6" height="8" rx="3"/><rect x="36" y="28" width="6" height="8" rx="3"/></g>' +
    '<path d="M27 41q5 3 10 0"/><path d="M24 51q8 6 16 0"/></g></svg>';
  var TXT = { pendiente: 'En espera', en_curso: 'Trabajando…', hecho: 'Terminó', fallido: 'Falló', cancelado: 'Cancelado', libre: 'Libre' };

  var resumen = document.createElement('p'); resumen.className = 'maRes';
  var red = document.createElement('div'); red.className = 'maRed';
  caja.appendChild(resumen); caja.appendChild(red);
  var lista = [];

  function ultimoPaso(x) {
    var p = x.pasos;
    if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { return p; } }
    if (!p || !p.length) return '';
    var u = p[p.length - 1];
    return typeof u === 'string' ? u : (u.texto || u.paso || u.t || '');
  }
  function agente(nombre, estado, sub) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'maUno ' + estado;
    b.innerHTML = BOT + '<span class="maTxt"><b></b><span></span></span><small></small>';
    b.querySelector('b').textContent = sub || nombre;
    b.querySelector('.maTxt span').textContent = sub ? nombre : 'Listo para trabajar';
    b.querySelector('small').textContent = TXT[estado] || estado;
    b.addEventListener('click', function () { if (window.modulosJarvis) window.modulosJarvis.abrir('trabajos'); });
    return b;
  }
  function pintar() {
    red.textContent = '';
    var activos = lista.filter(function (x) { return x.estado === 'en_curso'; }).length;
    resumen.textContent = activos ? activos + ' trabajando ahora' : 'Sin trabajos en curso';
    if (!lista.length) { red.appendChild(agente('Agente 1', 'libre')); return; }
    lista.slice(0, 3).forEach(function (x, i) { red.appendChild(agente('Agente ' + (i + 1), x.estado, x.titulo)); });
  }
  var ultima = '';
  function cargar() {
    fetch('/trabajos').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      var nueva = (d.trabajos || []).slice(0, 6);
      var firma = JSON.stringify(nueva);
      if (firma === ultima) return;
      ultima = firma; lista = nueva; pintar();
    }).catch(function () { ultima = ''; resumen.textContent = 'No pude cargar los agentes.'; });
  }
  function visible() { return !document.hidden && document.body.classList.contains('hrz-panel'); }
  setInterval(function () { if (visible()) cargar(); }, 5000);
  var antes = false;
  new MutationObserver(function () {
    var ahora = visible();
    if (ahora && !antes) cargar();
    antes = ahora;
  }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  cargar();
})();
