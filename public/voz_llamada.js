/* Pantalla de llamada: reloj, cronometro, transcripcion en vivo y botones.
   Se engancha a los elementos que ya existen en index.html (no lo reescribe). */
(function () {
  'use strict';
  const body = document.body;
  const vu = document.getElementById('vozUsuario');
  const vj = document.getElementById('vozJarvis');
  const est = document.getElementById('estado');
  if (!vu || !vj || !est) return;

  const svg = (d) => '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  const MIC = '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/>';
  const MIC_OFF = '<line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V4a3 3 0 0 0-5.9-.8"/><path d="M19 10v2a7 7 0 0 1-.9 3.4M5 10v2a7 7 0 0 0 11.5 5.4"/><line x1="12" y1="19" x2="12" y2="23"/>';
  const STOP = '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>';
  const COLGAR = '<path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"/><line x1="23" y1="1" x2="1" y2="23"/>';
  const CHAT = '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>';

  const caja = document.createElement('div');
  caja.innerHTML =
    '<div id="vozTop"><div id="vozHora"></div><div id="vozFecha"></div>' +
    '<div id="vozPildora"><span class="pto"></span><span>En conversación</span><b id="vozCrono">00:00</b></div></div>' +
    '<div id="vozTexto"><div id="vozLista"></div></div>' +
    '<div id="vozEstado"></div>' +
    '<div id="vozBotones">' +
      '<div class="vzB"><button id="vzSil" aria-label="Silenciar micrófono">' + svg(MIC) + '</button><span id="vzSilTxt">Silenciar</span></div>' +
      '<div class="vzB"><button id="vzDet" class="off" aria-label="Detener a Jarvis">' + svg(STOP) + '</button><span>Detener</span></div>' +
      '<div class="vzB"><button id="vzFin" class="rojo" aria-label="Finalizar">' + svg(COLGAR) + '</button><span>Finalizar</span></div>' +
    '</div>' +
    '<nav id="vozTabs"><button class="on">' + svg(MIC).replace(/26/g, '22') + 'Voz</button>' +
    '<button id="vzChat">' + svg(CHAT).replace(/26/g, '22') + 'Chat</button></nav>';
  while (caja.firstChild) body.appendChild(caja.firstChild);

  const $ = (id) => document.getElementById(id);
  const cont = $('vozTexto'), lista = $('vozLista');
  let pintadoSil = false, silenciado = false, vivo = null, tipeo = null, crono = null, t0 = 0, activo = false;

  /* Reloj y cronometro */
  const dos = (n) => String(n).padStart(2, '0');
  function pintarReloj() {
    const d = new Date();
    $('vozHora').innerHTML = dos(d.getHours()) + '<i>:</i>' + dos(d.getMinutes());
    const dia = d.toLocaleDateString('es', { weekday: 'long' }).toUpperCase();
    const mes = d.toLocaleDateString('es', { month: 'short' }).replace('.', '').toUpperCase();
    $('vozFecha').textContent = dia + ' • ' + d.getDate() + ' ' + mes;
    const s = Math.floor((Date.now() - t0) / 1000), h = Math.floor(s / 3600);
    $('vozCrono').textContent = (h ? dos(h) + ':' : '') + dos(Math.floor(s / 60) % 60) + ':' + dos(s % 60);
  }

  /* Transcripcion: ultimas 6 frases, con scroll al final */
  function abajo() { cont.scrollTop = cont.scrollHeight; }
  function nuevo(clase, txt) {
    const p = document.createElement('p');
    p.className = clase; p.textContent = txt;
    lista.appendChild(p);
    while (lista.children.length > 6) lista.firstChild.remove();
    abajo();
    return p;
  }
  let cierre = null;
  function terminarTipeo() { clearInterval(tipeo); tipeo = null; if (cierre) { cierre(); cierre = null; } }
  function escribir(t) {
    terminarTipeo();
    const p = nuevo('vzJ', '');
    const pal = t.split(/(\s+)/);
    let i = 0;
    cierre = () => { p.textContent = t; abajo(); };
    tipeo = setInterval(() => {
      i += 2;
      p.textContent = pal.slice(0, i).join('');
      abajo();
      if (i >= pal.length) terminarTipeo();
    }, 330);
  }
  const opc = { childList: true, characterData: true, subtree: true };
  new MutationObserver(() => {
    const t = vu.textContent.trim();
    if (!t || !activo) return;
    if (!vivo) { terminarTipeo(); vivo = nuevo('vzU', t); } else { vivo.textContent = t; abajo(); }
  }).observe(vu, opc);
  new MutationObserver(() => {
    vivo = null;
    const t = vj.textContent.trim();
    if (t && activo) escribir(t);
  }).observe(vj, opc);

  /* Estado y botones */
  function pintarEstado() {
    const e = typeof estadoActual === 'string' ? estadoActual : 'reposo';
    const m = { pensando: 'Pensando…', hablando: 'Hablando…' };
    $('vozEstado').textContent = silenciado ? 'Micrófono silenciado' : (m[e] || 'Le escucho · hable cuando quiera');
    $('vzDet').classList.toggle('off', !(typeof hablando !== 'undefined' && hablando));
    $('vzSil').classList.toggle('on', silenciado);
    if (pintadoSil !== silenciado) { pintadoSil = silenciado; $('vzSil').innerHTML = svg(silenciado ? MIC_OFF : MIC); }
    $('vzSilTxt').textContent = silenciado ? 'Activar' : 'Silenciar';
  }
  new MutationObserver(pintarEstado).observe(est, opc);

  /* Con el micro silenciado, el modo voz no vuelve a escuchar */
  const escucharOriginal = window.escucharVoz;
  if (typeof escucharOriginal === 'function') {
    window.escucharVoz = function () { if (silenciado) return; return escucharOriginal.apply(this, arguments); };
  }
  $('vzSil').addEventListener('click', () => {
    silenciado = !silenciado;
    if (silenciado) { try { recognition.abort(); } catch (e) {} } else if (typeof vozActiva !== 'undefined' && vozActiva) window.escucharVoz();
    pintarEstado();
  });
  $('vzDet').addEventListener('click', () => { terminarTipeo(); $('orbWrap').click(); });
  $('vzFin').addEventListener('click', () => salirVoz());
  $('vzChat').addEventListener('click', () => salirVoz());

  /* Empieza y termina la llamada (el modo cambia con la clase m-voz del body) */
  new MutationObserver(() => {
    const on = body.classList.contains('m-voz');
    if (on === activo) return;
    activo = on;
    clearInterval(crono);
    if (on) {
      t0 = Date.now(); silenciado = false; vivo = null; lista.innerHTML = '';
      pintarReloj(); pintarEstado();
      crono = setInterval(() => { pintarReloj(); pintarEstado(); }, 1000);
    } else terminarTipeo();
  }).observe(body, { attributes: true, attributeFilter: ['class'] });
  setInterval(() => { if (activo) pintarEstado(); }, 300);
})();
