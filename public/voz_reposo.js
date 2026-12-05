/* Pantalla de Voz en reposo (v1.82). Al tocar «Voz» en la barra de abajo ya no se activa el micro:
   sale esta pantalla (body.hrz-voz) y la llamada empieza solo al tocar el nucleo o «Hablar».
   «Con voz» = que Jarvis responda hablando en el chat (es el mismo interruptor de la bocina de arriba). */
(function () {
  'use strict';
  var body = document.body;
  if (document.getElementById('vozReposo')) return;

  var svg = function (d) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  };
  var BOCINA = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>';
  var BOCINA_OFF = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>';
  var MIC = '<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/>';
  var LAPIZ = '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>';
  var PISTA = 'Toque el núcleo para hablar con Jarvis';

  var caja = document.createElement('div');
  caja.id = 'vozReposo';
  caja.innerHTML =
    '<div id="vrTop"><div id="vrHora"></div><div id="vrFecha"></div></div>' +
    '<div id="vrAbajo"><div id="vrPista">' + PISTA + '</div>' +
    '<div id="vrBotones">' +
    '<div class="vrB" id="vrVozB"><button type="button" id="vrVoz">' + svg(BOCINA) + '</button><span id="vrVozTxt">Con voz</span></div>' +
    '<div class="vrB grande"><button type="button" id="vrHablar" aria-label="Hablar">' + svg(MIC) + '</button><span>Hablar</span></div>' +
    '<div class="vrB"><button type="button" id="vrEscribir" aria-label="Escribir">' + svg(LAPIZ) + '</button><span>Escribir</span></div>' +
    '</div></div>';
  body.appendChild(caja);

  var $ = function (id) { return document.getElementById(id); };
  var tAviso = 0, relojId = 0, bocinaOn = null;

  function dos(n) { return String(n).padStart(2, '0'); }
  function pintarReloj() {
    var d = new Date();
    $('vrHora').innerHTML = dos(d.getHours()) + '<i>:</i>' + dos(d.getMinutes());
    var dia = d.toLocaleDateString('es', { weekday: 'long' }).toUpperCase();
    var mes = d.toLocaleDateString('es', { month: 'short' }).replace('.', '').toUpperCase();
    $('vrFecha').textContent = dia + ' \u2022 ' + d.getDate() + ' ' + mes;
  }

  function hablaChat() { return localStorage.getItem('jarvisHablarChat') !== '0'; }
  function pintarBocina() {
    var on = hablaChat();
    if (on === bocinaOn) return;
    bocinaOn = on;
    $('vrVoz').innerHTML = svg(on ? BOCINA : BOCINA_OFF);
    $('vrVozTxt').textContent = on ? 'Con voz' : 'Sin voz';
    $('vrVozB').classList.toggle('apagado', !on);
    $('vrVoz').setAttribute('aria-label', on ? 'Jarvis responde hablando. Toca para silenciar' : 'Jarvis responde en texto. Toca para activar la voz');
  }

  function aviso(t) {
    $('vrPista').textContent = t;
    clearTimeout(tAviso);
    tAviso = setTimeout(function () { $('vrPista').textContent = PISTA; }, 3000);
  }

  function empezar() {
    if (typeof recognition !== 'undefined' && !recognition) { aviso('Este navegador no tiene reconocimiento de voz'); return; }
    body.classList.remove('hrz-voz');
    if (typeof entrarVoz === 'function') entrarVoz();
  }

  $('vrHablar').addEventListener('click', empezar);
  $('vrEscribir').addEventListener('click', function () {
    body.classList.remove('hrz-voz');
    if (typeof cambiarModo === 'function') cambiarModo('chat');
    setTimeout(function () { var t = document.getElementById('texto'); if (t) t.focus(); }, 350);
  });
  $('vrVoz').addEventListener('click', function () {
    var b = document.getElementById('btnSilencio');   // el mismo interruptor de la bocina de arriba
    if (b) b.click(); else localStorage.setItem('jarvisHablarChat', hablaChat() ? '0' : '1');
    pintarBocina();
  });

  /* Tocar el nucleo (la esfera) empieza la llamada, pero solo en esta pantalla */
  var orb = document.getElementById('orbWrap');
  if (orb) {
    orb.addEventListener('click', function (e) {
      if (!body.classList.contains('hrz-voz')) return;
      e.stopImmediatePropagation();
      empezar();
    }, true);
  }

  /* El reloj solo corre mientras la pantalla se ve */
  function vigilar() {
    var visible = body.classList.contains('hrz-voz');
    if (visible && !relojId) { pintarReloj(); pintarBocina(); relojId = setInterval(pintarReloj, 1000); }
    if (!visible && relojId) { clearInterval(relojId); relojId = 0; }
  }
  new MutationObserver(vigilar).observe(body, { attributes: true, attributeFilter: ['class'] });
  var sil = document.getElementById('btnSilencio');
  if (sil) new MutationObserver(pintarBocina).observe(sil, { attributes: true, attributeFilter: ['class'] });
  pintarBocina();
  vigilar();
})();
