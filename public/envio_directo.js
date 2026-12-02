/* Enviar con un solo toque: si el teclado esta abierto, el boton envia sin quitarlo primero.
   En el celular, tocar un boton con el teclado abierto le quita el foco al cuadro de texto, el teclado
   se cierra, la pantalla se acomoda y el toque se pierde. Aqui el envio se hace al soltar el dedo
   (touchend), antes de que el foco cambie, y se cancela el clic nativo para que no haya doble envio. */
(function () {
  'use strict';
  var b = document.getElementById('btnAccion');
  var t = document.getElementById('texto');
  if (!b || !t) return;

  function hayAlgo() {
    var adj = (typeof adjuntos !== 'undefined' && adjuntos && adjuntos.length) ? true : false;
    return !!(t.value.trim() || adj);
  }

  /* Con raton (o lapiz) el foco tampoco debe salirse del cuadro de texto */
  b.addEventListener('mousedown', function (e) {
    if (document.activeElement === t) e.preventDefault();
  });

  b.addEventListener('touchend', function (e) {
    if (document.activeElement !== t) return;      /* sin teclado: flujo normal */
    if (!hayAlgo()) return;                        /* sin texto es el modo voz: flujo normal */
    var p = e.changedTouches && e.changedTouches[0];
    var r = b.getBoundingClientRect();
    if (p && (p.clientX < r.left - 6 || p.clientX > r.right + 6 || p.clientY < r.top - 6 || p.clientY > r.bottom + 6)) return;
    if (e.cancelable) e.preventDefault();          /* sin clic nativo ni cambio de foco */
    b.click();                                     /* mismo camino de siempre (envia o cancela) */
  }, { passive: false });
})();
