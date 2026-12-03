/* Panel (D2): saludo, reloj Orbitron con segundos, fecha en español y clima (Open-Meteo, sin llave).
   La ciudad se escribe a mano y se busca con el geocodificador gratuito de Open-Meteo. */
(function () {
  var panel = document.getElementById('panelHrz');
  if (!panel || document.getElementById('hrzReloj')) return;
  var KC = 'hrzCiudad', KW = 'hrzClima', KG = 'hrzUbic';
  var DEF = { nombre: 'Curumaní, Colombia', lat: 9.2, lon: -73.54 };

  var st = document.createElement('style');
  st.textContent =
    '#hrzReloj .rSal{font-size:13px;color:var(--hrz-dim);margin-bottom:4px}' +
    '#hrzReloj .rSal b{color:var(--pc);font-weight:600}' +
    '#hrzReloj .rHora{font-family:var(--hrz-hud);font-weight:700;font-size:44px;letter-spacing:.04em;color:var(--hrz-text);line-height:1.1}' +
    '#hrzReloj .rHora small{font-size:18px;color:var(--hrz-dim);margin-left:4px}' +
    '#hrzReloj .rFecha{font-size:13px;color:var(--hrz-dim);margin-top:2px}' +
    '#hrzReloj .rClima{display:flex;align-items:center;gap:10px;margin-top:12px;padding-top:12px;border-top:1px solid var(--hrz-card-border)}' +
    '#hrzReloj .rIco{font-size:30px;line-height:1}' +
    '#hrzReloj .rTemp{font-family:var(--hrz-hud);font-weight:700;font-size:24px;color:var(--pc)}' +
    '#hrzReloj .rCiudad{margin-left:auto;background:transparent;border:0;color:var(--hrz-dim);font-size:12.5px;text-align:right;padding:4px 0}' +
    '#hrzReloj .rForm{display:none;gap:8px;margin-top:10px}' +
    '#hrzReloj .rForm.on{display:flex}' +
    '#hrzReloj .rForm input{flex:1;min-width:0;background:rgba(255,255,255,.06);border:1px solid var(--hrz-card-border);border-radius:10px;color:var(--hrz-text);padding:8px 10px;font-size:14px}' +
    '#hrzReloj .rForm button{background:var(--pc);color:#04070d;border:0;border-radius:10px;padding:0 14px;font-family:var(--hrz-hud);font-size:10px;letter-spacing:.1em}' +
    '#hrzReloj .rMsg{font-size:12px;color:var(--hrz-bad);margin-top:6px;display:none}' +
    '#hrzReloj .rForm{flex-wrap:wrap}' +
    '#hrzReloj .rForm .rGps{flex:1 1 100%;padding:10px 0;background:transparent;color:var(--pc);border:1px solid var(--pc)}';
  document.head.appendChild(st);

  var card = document.createElement('div');
  card.id = 'hrzReloj';
  card.className = 'hrzCard';
  card.innerHTML =
    '<div class="rSal"></div>' +
    '<div class="rHora"><span class="rHM">--:--</span><small class="rS">00</small></div>' +
    '<div class="rFecha"></div>' +
    '<div class="rClima"><span class="rIco">…</span><span class="rTemp">--°</span>' +
    '<button type="button" class="rCiudad"></button></div>' +
    '<div class="rForm"><input type="text" placeholder="Ciudad, por ejemplo Bogotá" autocomplete="off">' +
    '<button type="button">GUARDAR</button><button type="button" class="rGps">USAR MI UBICACIÓN</button></div><div class="rMsg"></div>';
  panel.insertBefore(card, panel.firstChild);

  var $ = function (s) { return card.querySelector(s); };
  var trato = 'señor';
  try {
    var cap = window.Capacitor, A = cap && cap.Plugins && cap.Plugins.Avisos;
    if (A && A.estado) A.estado().then(function (r) { if (r && r.trato) { trato = r.trato; saludo(); } }).catch(function () {});
  } catch (e) {}

  window.addEventListener('jarvis-trato', function (e) { if (e.detail) { trato = e.detail; saludo(); } });

  function leer(k, def) { try { return JSON.parse(localStorage.getItem(k)) || def; } catch (e) { return def; } }
  function guardar(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var ciudad = leer(KC, DEF);

  function dos(n) { return (n < 10 ? '0' : '') + n; }
  function saludo() {
    var h = new Date().getHours();
    var s = h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
    $('.rSal').innerHTML = s + ', <b></b>';
    $('.rSal b').textContent = trato;
  }
  function tic() {
    var d = new Date();
    $('.rHM').textContent = dos(d.getHours()) + ':' + dos(d.getMinutes());
    $('.rS').textContent = dos(d.getSeconds());
    var f = d.toLocaleDateString('es', { weekday: 'long', day: 'numeric', month: 'long' });
    $('.rFecha').textContent = f.charAt(0).toUpperCase() + f.slice(1);
    if (d.getSeconds() === 0) saludo();
  }
  function icono(c, dia) {
    if (c === 0) return dia ? '☀️' : '🌙';
    if (c <= 2) return dia ? '🌤️' : '☁️';
    if (c === 3) return '☁️';
    if (c === 45 || c === 48) return '🌫️';
    if (c >= 51 && c <= 57) return '🌦️';
    if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return '🌧️';
    if ((c >= 71 && c <= 77) || c === 85 || c === 86) return '❄️';
    if (c >= 95) return '⛈️';
    return '🌡️';
  }
  function pintarClima(w) {
    $('.rCiudad').textContent = ciudad.nombre;
    if (!w) { $('.rIco').textContent = '…'; $('.rTemp').textContent = '--°'; return; }
    $('.rIco').textContent = icono(w.codigo, w.dia);
    $('.rTemp').textContent = Math.round(w.temp) + '°';
  }
  function clima(forzar) {
    var c = leer(KW, null);
    var mismo = c && c.lat === ciudad.lat && c.lon === ciudad.lon;
    if (mismo) pintarClima(c);
    else pintarClima(null);
    if (!forzar && mismo && Date.now() - c.t < 10 * 60 * 1000) return;
    var u = 'https://api.open-meteo.com/v1/forecast?latitude=' + ciudad.lat + '&longitude=' + ciudad.lon +
      '&current=temperature_2m,weather_code,is_day&timezone=auto';
    fetch(u).then(function (r) { return r.json(); }).then(function (j) {
      var cu = j && j.current;
      if (!cu) return;
      var w = { lat: ciudad.lat, lon: ciudad.lon, t: Date.now(), temp: cu.temperature_2m, codigo: cu.weather_code, dia: cu.is_day === 1 };
      guardar(KW, w); pintarClima(w);
    }).catch(function () {});
  }

  var form = $('.rForm'), inp = form.querySelector('input'), msg = $('.rMsg');
  $('.rCiudad').addEventListener('click', function () { form.classList.toggle('on'); msg.style.display = 'none'; if (form.classList.contains('on')) inp.focus(); });
  form.querySelector('button').addEventListener('click', function () {
    var q = inp.value.trim();
    if (!q) return;
    msg.style.display = 'none';
    fetch('https://geocoding-api.open-meteo.com/v1/search?count=1&language=es&name=' + encodeURIComponent(q))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var x = j && j.results && j.results[0];
        if (!x) { msg.textContent = 'No encontré esa ciudad.'; msg.style.display = 'block'; return; }
        ciudad = { nombre: x.name + (x.country ? ', ' + x.country : ''), lat: x.latitude, lon: x.longitude };
        guardar(KC, ciudad); guardar(KG, 'manual'); inp.value = ''; form.classList.remove('on'); clima(true);
      })
      .catch(function () { msg.textContent = 'Sin conexión para buscarla.'; msg.style.display = 'block'; });
  });

  /* Ubicacion real: pide permiso, toma la posicion y busca el nombre del lugar.
     Modos guardados en hrzUbic: 'auto' (por defecto), 'manual' (David eligio una ciudad) y 'no' (nego el permiso). */
  var buscando = false;
  function aviso(t) { msg.textContent = t; msg.style.display = t ? 'block' : 'none'; }
  function nombreLugar(lat, lon) {
    return fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + lat + '&longitude=' + lon + '&localityLanguage=es')
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var c = j && (j.city || j.locality || j.principalSubdivision);
        return c ? c + (j.countryName ? ', ' + j.countryName : '') : '';
      })
      .catch(function () { return ''; });
  }
  function ubicar(forzar) {
    if (!forzar && leer(KG, 'auto') !== 'auto') return;
    if (!navigator.geolocation) { aviso('Este dispositivo no da la ubicación.'); return; }
    if (buscando) return;
    buscando = true;
    navigator.geolocation.getCurrentPosition(function (pos) {
      buscando = false;
      var lat = Math.round(pos.coords.latitude * 1000) / 1000;
      var lon = Math.round(pos.coords.longitude * 1000) / 1000;
      guardar(KG, 'auto');
      aviso('');
      var cerca = ciudad.gps && Math.abs(ciudad.lat - lat) < 0.02 && Math.abs(ciudad.lon - lon) < 0.02;
      if (!cerca) {
        ciudad = { nombre: 'Tu ubicación', lat: lat, lon: lon, gps: true };
        guardar(KC, ciudad);
        nombreLugar(lat, lon).then(function (n) {
          if (n && ciudad.gps && ciudad.lat === lat && ciudad.lon === lon) {
            ciudad.nombre = n; guardar(KC, ciudad); $('.rCiudad').textContent = n;
          }
        });
      }
      clima(!cerca);
    }, function (e) {
      buscando = false;
      if (e && e.code === 1) { guardar(KG, 'no'); aviso('No tengo permiso de ubicación. Escribe una ciudad o activa el permiso en el celular.'); }
      else aviso('No pude obtener tu ubicación ahora; uso la ciudad guardada.');
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
  }
  form.querySelector('.rGps').addEventListener('click', function () {
    form.classList.remove('on'); aviso(''); guardar(KG, 'auto'); ubicar(true);
  });

  var timer = null;
  function activo() { return document.body.classList.contains('hrz-panel'); }
  function revisar() {
    if (activo() && !timer) { saludo(); tic(); clima(false); ubicar(false); timer = setInterval(tic, 1000); }
    else if (!activo() && timer) { clearInterval(timer); timer = null; }
  }
  new MutationObserver(revisar).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  pintarClima(null); saludo(); tic(); revisar();
})();
