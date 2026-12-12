/* Modo voz vivo: no se queda sordo y a veces toma la iniciativa. */
(function () {
  if (typeof recognition === 'undefined' || !recognition) return;
  var ultima = Date.now(), espera = 0, veces = 0, dentro = false;
  function nuevaEspera() { espera = 40000 + Math.random() * 30000; }

  var oir = recognition.onresult;
  recognition.onresult = function (ev) {
    ultima = Date.now(); veces = 0;
    return oir.apply(this, arguments);
  };

  setInterval(function () {
    if (!vozActiva) { dentro = false; return; }
    if (!dentro) { dentro = true; ultima = Date.now(); veces = 0; nuevaEspera(); }
    if (procesando || hablando) { ultima = Date.now(); return; }
    var mudo = document.getElementById('vzSil');
    if (document.hidden || (mudo && mudo.classList.contains('on'))) return;
    if (veces < 2 && !pendienteVoz && Date.now() - ultima > espera) {
      veces++; ultima = Date.now(); nuevaEspera();
      try { recognition.abort(); } catch (e) {}
      texto.value = '[Iniciativa] Llevo un rato callado. Háblame tú, en una o dos frases: ' +
        'un pendiente de mi diario o una pregunta. No ejecutes ninguna acción.';
      enviarMensaje(true);
      return;
    }
    if (!escuchando) window.escucharVoz();
  }, 2500);
})();
