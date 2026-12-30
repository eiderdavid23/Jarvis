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
    '.maRed{display:grid;grid-template-columns:1fr 1fr;gap:10px}' +
    '.maUno{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;padding:12px 8px;border-radius:18px;border:1px solid var(--hrz-card-border);background:rgba(var(--pc-rgb),.05);color:inherit;font:inherit;--c:var(--pc)}' +
    '.maUno.on{border-color:var(--c);background:rgba(var(--pc-rgb),.13)}' +
    '.maUno b{font-size:13px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.maUno small{font-size:12px;color:var(--c)}.maUno svg{width:66px;height:66px;color:var(--c)}' +
    '.hecho{--c:#35e07a}.fallido{--c:#ff7d7d}.cancelado,.libre{--c:#7f95a3}.pendiente{--c:#f2c14e}' +
    '.en_curso .maBot{animation:maFlota 1.6s ease-in-out infinite}' +
    '.en_curso .maAro{animation:maGira 3s linear infinite;transform-origin:32px 36px}' +
    '.en_curso .maOjo{animation:maOjo 1.2s ease-in-out infinite}' +
    '.maDet{margin-top:12px;padding:12px 14px;border-radius:14px;border:1px solid var(--hrz-card-border);font-size:13px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere;max-height:220px;overflow:auto}' +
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
  var det = document.createElement('div'); det.className = 'maDet'; det.hidden = true;
  caja.appendChild(resumen); caja.appendChild(red); caja.appendChild(det);
  var lista = [], elegido = null;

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
    b.innerHTML = BOT;
    var n = document.createElement('b'); n.textContent = nombre;
    var s = document.createElement('small'); s.textContent = TXT[estado] || estado;
    b.appendChild(n); b.appendChild(s);
    if (sub) {
      var t = document.createElement('b'); t.textContent = sub;
      t.style.cssText = 'font-weight:400;opacity:.7';
      b.appendChild(t);
    }
    return b;
  }
  function pintar() {
    red.textContent = '';
    det.hidden = true;
    var activos = lista.filter(function (x) { return x.estado === 'en_curso'; }).length;
    resumen.textContent = lista.length ? activos + ' trabajando ahora' : 'Sus agentes están libres. Toque «Abrir» para darles un trabajo.';
    if (!lista.length) { red.appendChild(agente('Agente 1', 'libre')); return; }
    lista.forEach(function (x, i) {
      var b = agente('Agente ' + (i + 1), x.estado, x.titulo);
      if (x.id === elegido) {
        b.classList.add('on');
        det.hidden = false;
        det.textContent = (x.titulo || 'Trabajo') + '\n\n' + (x.resultado || ultimoPaso(x) || 'Aún no hay avances.');
      }
      b.addEventListener('click', function () { elegido = elegido === x.id ? null : x.id; pintar(); });
      red.appendChild(b);
    });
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
