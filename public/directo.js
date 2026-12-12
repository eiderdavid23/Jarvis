/* Control directo: este celular ejecuta sus ordenes sin pasar por la cola. */
(function () {
  var C = window.Capacitor;
  var h = C && (C.PluginHeaders || []).filter(function (p) { return p.name === 'Manos'; })[0];
  if (!h || !h.methods.some(function (m) { return m.name === 'directo'; })) return;
  var original = window.fetch;
  var equipo = '';
  C.nativePromise('Manos', 'estado', {}).then(function (r) { equipo = r.equipo || ''; }).catch(function () {});

  async function ejecutar(texto) {
    var lineas = texto.split('\n');
    for (var i = 0; i < lineas.length; i++) {
      var j;
      try { j = JSON.parse(lineas[i]); } catch (e) { continue; }
      var lista = (j.data || j).directas || [];
      for (var k = 0; k < lista.length; k++) {
        try { await C.nativePromise('Manos', 'directo', lista[k]); }
        catch (e) { aviso('No pude hacerlo, señor: ' + (e.message || e)); }
      }
    }
  }
  function aviso(t) {
    var d = document.createElement('div');
    d.textContent = t;
    d.style.cssText = 'position:fixed;left:16px;right:16px;bottom:90px;z-index:99999;padding:12px;border-radius:12px;background:#1b2233;color:#fff;font-size:14px';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 6000);
  }
  window.fetch = function (url, op) {
    if (url !== '/chat' || !op) return original.apply(this, arguments);
    op = Object.assign({}, op, { headers: Object.assign({}, op.headers, { 'X-Directo': '1', 'X-Equipo': equipo }) });
    return original.call(this, url, op).then(function (r) {
      r.clone().text().then(ejecutar).catch(function () {});
      return r;
    });
  };
})();
