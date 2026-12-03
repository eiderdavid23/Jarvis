/* Acerca de: pone la version real y las ultimas novedades (las lee de /acerca/info). */
(function () {
  'use strict';
  var ver = document.getElementById('acercaVersion');
  var nov = document.getElementById('acercaNovedades');
  if (!ver && !nov) return;
  fetch('/acerca/info').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d) return;
    if (ver && d.version) ver.textContent = String(d.version).replace(/^v/, '');
    if (nov && d.novedades && d.novedades.length) {
      nov.textContent = '';
      d.novedades.forEach(function (x) {
        var li = document.createElement('li');
        li.textContent = x.version + ': ' + x.texto;
        nov.appendChild(li);
      });
    }
  }).catch(function () {});
})();
