/* Modo simple: oculta lo que no se usa (no borra nada). Para recuperar todo, quite este script de index.html. */
(function () {
  var css = document.createElement('style');
  css.textContent = '#sbRecordatorios,#btnApp,#btnFlotar,#btnEngranajeHrz,#listaProyectos,.ajFila.pronto,' +
    '[data-tab="herramientas"],[data-tab="uso"],.simpleNo{display:none!important}' +
    '#sidebar .sbItem{min-height:52px;border-radius:14px;font-size:16px}' +
    '#panelAjustes .btnPanel,#panelAjustes .ajFila,#panelAjustes .tabAjuste{min-height:48px;border-radius:14px}';
  document.head.appendChild(css);

  var FUERA = /^(tareas autom|trabajos en segundo|conectores|proyectos|personalidad)/i;
  function limpiar() {
    document.querySelectorAll('#sidebar .sbItem, #sidebar span, .ajyCab').forEach(function (el) {
      if (!FUERA.test(el.textContent.trim())) return;
      var quitar = el.tagName === 'SPAN' && !el.closest('.sbItem') ? el.parentNode : el;
      quitar.classList.add('simpleNo');
      if (el.classList.contains('ajyCab') && el.nextElementSibling) el.nextElementSibling.classList.add('simpleNo');
    });
  }
  new MutationObserver(limpiar).observe(document.body, { childList: true, subtree: true });
  limpiar();

  /* La IA tampoco carga esas herramientas. */
  var antes = window.herramientasOff;
  window.herramientasOff = function () {
    var lista = (antes ? antes() : '').split(',').concat(['recordatorios', 'tareas', 'manos', 'hack', 'conectores']);
    return lista.filter(function (x, i) { return x && lista.indexOf(x) === i; }).join(',');
  };
})();
