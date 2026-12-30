/* Boton "Abrir" en los bloques HTML del chat. La pagina corre aislada: no ve la sesion de Jarvis. */
(function () {
  var chat = document.getElementById('chatInner');
  if (!chat) return;

  function abrir(html) {
    var caja = document.createElement('div');
    caja.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;background:#0b0f16;padding-top:env(safe-area-inset-top,0px)';
    var cerrar = document.createElement('button');
    cerrar.textContent = '← Volver al chat';
    cerrar.style.cssText = 'height:48px;border:0;background:#0b0f16;color:#fff;font:inherit;text-align:left;padding:0 16px';
    cerrar.onclick = function () { caja.remove(); };
    var marco = document.createElement('iframe');
    marco.setAttribute('sandbox', 'allow-scripts');
    marco.style.cssText = 'flex:1;border:0;background:#fff';
    marco.srcdoc = html;
    caja.appendChild(cerrar);
    caja.appendChild(marco);
    document.body.appendChild(caja);
  }

  function poner() {
    chat.querySelectorAll('pre').forEach(function (pre) {
      var cod = pre.querySelector('code');
      if (!cod || pre.querySelector('.vpAbrir')) return;
      if (pre.dataset.lang !== 'html' && !/^\s*<(!doctype|html)/i.test(cod.textContent)) return;
      var b = document.createElement('button');
      b.className = 'vpAbrir';
      b.type = 'button';
      b.textContent = '▶ Abrir';
      b.style.cssText = 'display:block;margin:0 0 8px;padding:10px 16px;border:0;border-radius:10px;background:#00e5ff;color:#04121a;font:600 14px sans-serif';
      b.onclick = function () { abrir(cod.textContent); };
      pre.insertBefore(b, pre.firstChild);
    });
  }

  new MutationObserver(poner).observe(chat, { childList: true, subtree: true });
  poner();
})();
