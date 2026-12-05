# CONTEXTO JARVIS — léelo completo antes de responder

> Para la IA que reciba este archivo: este es el contexto del proyecto y las reglas de trabajo de David. Síguelas al pie de la letra. Si algo no está aquí, pregunta; no lo inventes.

Última actualización: 3 dic 2026
Versión actual: 1.81 (ver CAMBIOS.md)
Ubicación: este archivo vive en la raíz del repo (`~/jarvis/CONTEXTO_JARVIS.md`). No poner llaves ni contraseñas aquí: el repo es público.

---

## 1. Reglas estrictas de trabajo

David trabaja **desde un celular Android con Termux** (bash, Python, Node.js) y usa GitHub. Todo debe servirle así.

1. **Código siempre completo y listo para pegar**, en bloques con `cat > archivo << 'EOF' ... EOF` (con `'EOF'` entre comillas). Nunca "edita esta línea a mano" ni "agrega esto en tal parte".
2. **Archivo largo = por partes**: se divide y, entre cada parte, David verifica con `wc -l archivo`. Se continúa solo cuando coincide.
3. **Si algo se rompe por un pegado cortado**: se reescribe el archivo completo. No se sigue parchando.
4. **Parches con script**: si hay que cambiar un archivo existente, se entrega un script Python que lo modifica (con `assert` para detectar si no encontró el texto) y se borra al terminar.
5. **Antes de un cambio grande**, explicar qué se va a hacer y esperar el visto bueno.
6. **Avisar de limitaciones técnicas reales** (qué no funciona en Vercel, en Termux, etc.). No prometer de más.
7. **Respuestas cortas**: se lee en pantalla de celular.
8. **Antes de cada deploy**: `git status` para confirmar que todo está subido (ya falló una vez porque `requirements.txt` no se había subido).
9. **Si algo se corrigió en `.env` y sigue fallando igual**: sospechar primero que el servidor no se reinició (Flask lee el `.env` solo al arrancar).
10. **Cambios grandes en un archivo**: se escribe como archivo nuevo (ej. `public/nuevo.html`) por partes con `cat >>`, con el conteo acumulado de `wc -l` en cada parte. Solo cuando coincide se reemplaza el original, guardando antes una copia fuera del repo (`cp public/index.html ~/index_anterior.html`).
11. **Llaves y secretos**: nunca se piden ni se aceptan en el chat. Si hace falta una llave nueva, se indica dónde crearla y que va solo en `.env` y en Vercel. Si David pega una por error, se le pide rotarla de inmediato.
12. **Cada funcion nueva o quitada**: actualizar `funciones_jarvis.md` (lo que Jarvis sabe de si mismo) y poner la entrada en `CAMBIOS.md` con el formato `- vX.Y (fecha): texto` (de ahi salen las novedades que Jarvis cuenta y el «Acerca de»).

---


## 2. Registro de tareas (marcar cada una al terminarla)

Pedido de David sobre la burbuja y las funciones:

- [x] Jarvis conoce sus funciones y novedades + «Acerca de» con aviso legal (pedido el 2 dic 2026, v1.81, servidor y web): `conocimiento_jarvis.py`, `funciones_jarvis.md`, `public/acerca.js`. Pendiente: probar en el chat «¿que puedes hacer?» y «¿que hay de nuevo?», y que /acerca/info funcione en Vercel (si CAMBIOS.md no llega al despliegue, las novedades salen vacias). Aviso legal: pedir a un abogado que lo revise y agregar un correo de contacto.
- [ ] Sesion que nunca caduca y WhatsApp con el celular bloqueado (pedido el 2 dic 2026):
  - [x] Parte 1 (v1.79, APK): la burbuja renueva sola la sesion (`TareasAuto.accesoFresco`). Requiere APK nueva. Pendiente: probarla tras un rato largo. Si algun dia vuelve a caducar, revisar en Supabase > Authentication > Sessions que no haya limite de tiempo ni de inactividad (en el plan gratis no lo hay).
  - [x] Parte 2 (v1.80, servidor y APK; pendiente probarla con una tarea y el celular bloqueado): «Celular Principal» aparece desconectado con la pantalla bloqueada (Doze). Plan: el servidor espera a que el celular reconecte, la alarma de la tarea despierta las Manos antes de llamar a /chat y el aviso dice «celular dormido». LIMITE REAL: David tiene PIN y huella; con el celular bloqueado las Manos NO pueden tocar WhatsApp (Android no deja desbloquear por codigo). Solo funciona responder desde la notificacion (v1.78) o, a futuro, WhatsApp Business API de Meta (sale de un numero de empresa, no de su WhatsApp).
- [ ] Rediseño estilo HRZ + Panel + avisos con voz (pedido el 2 dic 2026; plan en `PLAN_REDISENO_JARVIS.md`, subirlo al repo):
  - [x] Pantalla de llamada del modo voz (`public/voz_llamada.css` y `.js`). Pendiente: probarla en el celular.
  - [x] D1 (web): base visual, Orbitron, cabecera y barra inferior Voz/Chat/Panel (`public/diseno_hrz.css` y `.js`).
  - [x] D2 (web): Panel con saludo, reloj y clima (`public/panel_reloj.js`). v1.68: el clima usa la ubicacion real (pide permiso; en la APK requiere APK nueva). Pendiente: probarlo en el celular.
  - [x] D3 (web): Personalidad (las 6, todas gratis) con selector de «ojos» (v1.70 y v1.71). Pendiente: probarla en el celular.
  - [x] D4 (web/APK): tarjeta Telefono (v1.75, requiere APK nueva). Pendiente: probarla en el celular.
  - [x] D5 (web): tarjetas Notificaciones y Alarmas y recordatorios (v1.76 y v1.77). Pendiente: probarlas en el celular.
  - [ ] N1 (APK): avisos de bateria con notificacion propia y voz (ya estan `app/nativo/BateriaAvisos.java` y `public/avisos_bateria.js`; falta confirmar que esta probado).
  - [ ] N2 (APK): misma mecanica para alarmas, recordatorios y tareas.
  - [x] D6 (web/APK): Responder WhatsApp (v1.78, junto con la Parte 2). Pendiente: probarlo en el celular.
  - [ ] D7 (APK, opcional): Mi casa (CozyLife).

- [x] Tres arreglos de la app (pedido el 2 dic 2026, v1.65, solo web): pendiente probarlos en el celular.
  - [x] El titulo «JARVIS / En linea» quedaba debajo de la esfera en el chat: ahora esta a la izquierda (`public/diseno_hrz.css`, `left: 58px`).
  - [x] Modo voz: la frase se quedaba en gris y Jarvis no respondia; ahora, tras 1,4 s de silencio, se envia lo ultimo que oyo (`public/index.html`: `pendienteVoz`, `enviarPendienteVoz`).
  - [x] Enviar con un solo toque con el teclado abierto (`public/envio_directo.js`, enlazado al final de `public/index.html`).

- [ ] Leer notificaciones y responder WhatsApp (pedido el 2 dic 2026; David: si dice «Jarvis, respondele a X que...», responde sin pedir confirmacion):
  - [ ] Parte 1 (v1.64, APK + web): avisos por voz de las notificaciones. `app/nativo/NotifEscucha.java` (NotificationListenerService; guarda las ultimas 40 con su boton «Responder»), `AvisosVoz.java`, `AvisosPlugin.java`, `app/avisos_nativo.py` (lo llama `parches.py`), `public/avisos_notif.js` y `.css`. Requiere APK nueva, «Permitir ajustes restringidos» y «Acceso a notificaciones». Pendiente: probarla en el celular.
  - [x] Parte 1b (v1.66, APK, pedido el 2 dic 2026): los avisos hablaban con la voz normal del celular; ahora usan la voz de Jarvis del servidor y, si falla, la del celular (`app/nativo/AvisosVoz.java`, usa `BurbujaVoz`). Pendiente: probarla en el celular.
  - [x] Parte 2 (v1.78, solo a los contactos elegidos en Ajustes > Avisos de notificaciones; requiere APK nueva): responder desde la notificacion (RemoteInput) y herramientas `leer_notificaciones` y `responder_notificacion` en `server.py`, por voz o chat. Solo funciona mientras la notificacion siga visible.
- [ ] JarvisPC, app de escritorio + selector PC/Android en la web (pedido el 23 nov 2026, v1.60, web y GitHub Actions): `jarvis_pc_app.py` (ventana tkinter: vincular, Abrir Jarvis, control automatico, carpeta, inicio con el PC), `agente_pc.py` (motor), `.github/workflows/build-pc.yml` (publica en la Release `pc-latest`), `public/boton_app.js` y `.css` (ventanita Android/PC). Pendiente: correr el workflow (Actions > Compilar JarvisPC > Run workflow), bajar el .exe en un Windows real y probar vincular, Abrir Jarvis, permisos y las ordenes de PC. Mac solo Apple Silicon.
- [ ] Responder a todos los contactos (pedido el 5 dic 2026, v1.85, requiere APK nueva y desplegar): interruptor «Todos mis contactos» en `public/avisos_notif.js`; `AvisosPlugin.java` (`respTodos`, `guardarRespTodos`) y `NotifEscucha.autorizado`. Nunca a grupos. Pendiente: probarlo en el celular.
- [ ] Burbuja lateral con arco de botones (pedido el 5 dic 2026, v1.84, requiere APK nueva): la esfera se pega al borde y al tocarla abre un arco (Hablar, Escribir, Foto, Ocultar, Abrir, Cerrar). `app/nativo/BurbujaArco.java` (nuevo) y cambios en `BurbujaManos.java`. Pendiente: compilar la APK y probar (arco en los bordes, Foto con Gemini en Android 11+, Ocultar). A futuro: Personalidad y Suspender.
- [x] Burbuja flotante con la esfera de Jarvis (pedido el 21 nov 2026, v1.56, requiere APK nueva): `app/nativo/BurbujaEsfera.java` reemplaza la píldora (64 dp, 420 puntos, sin fondo). Pendiente: probarla en el celular (tamaño, fluidez y que el toque abra el panel).
- [x] Animaciones y transiciones en Conectores (pedido el 21 nov 2026, v1.52, solo web): `public/conectores.html` (tarjetas que entran escalonadas, se despliegan suave con flecha que gira, barra de carga al guardar/probar, mensajes con fade, botones y campos con transicion, respeta «reducir movimiento»). Pendiente: probarla en el celular y llevar lo mismo al resto de pantallas.
- [ ] Cambiar las animaciones de la esfera de Jarvis (pedido el 21 nov 2026, referencias de TikTok: esfera de particulas que se eriza al hablar, bola azul organica y barra de voz):
  - [x] Parte 1 (v1.53, solo web): estilo «erizo» de particulas en `public/esfera.js` (1500 puntos, picos segun la voz, color y giro por estado, baja puntos si el celular va lento); `index.html` la llama desde `animar`. Volver al de antes: abrir la app con `?esfera=clasica` (y `?esfera=erizo` para ponerlo). Pendiente: probarla en el celular.
  - [x] Parte 1b (v1.54, solo web): 3200 puntos, picos que crecen con la fuerza de la voz (menos en la orbita), esfera mas grande y mas abajo en el chat (`--sChat` 84, `--yChat` safe+44 en `index.html`) y en la orbita (`--oiEsc` 1.3 en `inicio_orbital.js`); el lienzo se dibuja al 190% del orbe. Pendiente: probarla en el celular.
  - [x] Parte 1c (v1.55, solo web): esfera rehecha para parecerse a la referencia: puntos redondos que brillan, bola con relleno y nucleo claro, picos en racimos que cambian de lugar, y UN SOLO cian fijo (no cambia con el estado ni el tema; en tema claro lleva un fondo oscuro suave). Menos puntos cuando el orbe es chico. Pendiente: probarla en el celular.
  - [ ] Parte 2: estilo organico (bola con borde ondulante), barra de voz junto a «JARVIS» y selector «Estilo de la esfera» en Ajustes.
- [ ] Conectar con Google y agente de correo (v1.49, servidor y web): `gmail_api.py`, `conectores_api.py`, `trabajos_api.py`, `public/conectores.html`, `public/app_android.js`. Pendiente: proyecto en Google Cloud (Gmail API, consentimiento en Producción, enlace `/google/retorno`), `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` en `.env` y Vercel, y probar en el celular.
- [x] Barra lateral fija y buscador de chats (pedido el 21 nov 2026, v1.48, solo web): en pantallas de 900 px o mas (y 600 px de alto) la barra queda anclada a la izquierda y se pliega con el boton de panel, como la de Gemini (la eleccion se guarda en `jarvisSbFija`); en celular sigue siendo el panel que se desliza. Buscador de chats por titulo (sin mayusculas ni tildes, Ctrl+K). Archivos: `public/sidebar_fija.js` y `public/sidebar_fija.css`, enlazados en `public/index.html`. Pendiente: probarla en el navegador real y, si se quiere, buscar tambien dentro de los mensajes.
- [x] La burbuja también habla: lee la respuesta en voz alta (v1.15).
- [x] Activar/desactivar funciones con la voz o el chat («Jarvis, desactiva el modo escucha»):
  - [x] Parte 1: el servidor entiende la orden (`funciones_voz.py`).
  - [x] Parte 2: la burbuja la aplica y confirma con voz.
  - [x] Parte 3: el chat de la app la aplica (`public/ordenes_voz.js`) y los interruptores de Herramientas se sincronizan con la burbuja.
- [x] Poder abrir la burbuja mientras trabaja y botón Detener dentro de la burbuja (v1.17). Requiere APK nueva.
- [x] Pantalla de inicio con saludos variados según la hora, el día, la fecha y los recordatorios de hoy, y sugerencias que cambian (v1.18, `public/saludos.js`). Solo web.
- [x] La burbuja se cierra sola al terminar de hablar (v1.19, `BurbujaManos.java`). Requiere APK nueva.
- [x] Varios celulares con la misma cuenta (v1.20): nombre propio al vincular y campo `dispositivo` en ver_pantalla y controlar_pantalla.
- [x] Modo local sin internet y modelo local: QUITADO en v1.67 (2 dic 2026, pedido de David porque la APK pesaba casi 100 MB). Ya no hay modelo local, motor llama.cpp, descarga de modelos, «Modelos IA» ni modo sin internet; si se retoma, esta en el historial de git (v1.41 a v1.57).
- [x] Resumen de pasos estilo Claude y respuesta por partes (v1.34, solo web): `public/pasos.js` y `public/pasos.css` (linea de tiempo con iconos), `public/revelar.js` y `public/revelar.css` (la respuesta aparece bloque por bloque; la llama `index.html` con `window.jarvisRevelar`). El streaming real del modelo (palabra por palabra) NO esta hecho: haria falta tocar `rotacion_ia.py` y todos los proveedores.
- [x] Crear PDF (v1.37): QUITADO en v1.38 (14 nov 2026). Jarvis ya no crea PDF ni genera imagenes; si se retoma, esta en el historial de git.
- [ ] Pantalla apagada en celulares y PC (v1.22 servidor y web, v1.23 APK):
  - [x] Parte 1: ordenes `encender_pantalla` y `apagar_pantalla` en el servidor y boton de bateria en la web (v1.22).
  - [x] Parte 2: la APK mantiene la CPU despierta, enciende y apaga la pantalla (v1.23). Requiere APK nueva.
  - [x] Parte 3: la palabra «Jarvis» con pantalla apagada.
  - [ ] Parte 4 (PAUSADA, David la dejo para despues): `agente_pc.py` (encender el monitor y evitar la suspension). No retomarla hasta que David lo pida.
- [ ] Controlar la TV desde la APK sin Termux (pedido el 1 nov 2026, v1.26, requiere APK nueva): `TvRemoto.java` (protocolo Android TV Remote v2: certificado propio, emparejamiento con codigo, teclas, volumen, apps), `TvOrdenes.java` (lista fija de ordenes, igual que agente_tv.py) y `TvAgente.java` (lee la cola con el token de la TV y busca TVs por mDNS). La pantalla de vincular esta en `public/vincular_tv.js` (en el navegador queda el metodo de Termux). Pendiente: probarlo en la TV real (MOKA R3GS) y marcar esta tarea.
- [ ] Probar `agente_pc.py` en un PC real (hecho sin poder probarlo): vincular, abrir programa, capturar, volumen, mover archivo. Herramienta `controlar_pc` en server.py; ordenes `pc_*` en la cola de Manos; el PC se vincula con plataforma 'pc'. El agente pide permiso en pantalla salvo con --control; apagar, reiniciar y mover archivos siempre piden permiso.
- [ ] Probar la TV real (MOKA R3GS, Android TV, 10.0.0.43), primero desde la APK (Herramientas > Controlar una TV: buscar, codigo, volumen, abrir YouTube, apagar y encender) y solo si falla, con `agente_tv.py` en Termux. Herramienta `controlar_tv` en server.py; ordenes `tv_*` en la cola de Manos; la TV se vincula con plataforma 'tv'. Requiere `supabase_tv.sql`.
- [ ] Tareas automaticas (pedido el 2 nov 2026): que Jarvis haga algo solo a una hora («manana a las 8 mandale un WhatsApp a Mama»), aunque el celular este bloqueado, con la pantalla apagada o la app cerrada. Con el celular apagado de verdad NO se puede.
  - [x] Parte 1 (v1.31, servidor y web, sin APK nueva): `supabase_tareas.sql`, `tareas_api.py` (herramientas crear_tarea, listar_tareas, cancelar_tarea; reclamar atomico: se ejecuta una sola vez, sin reintentos), `public/tareas.js` (ejecuta con la app abierta) y `public/tareas.html` (modulo Tareas automaticas). Probada el 2 nov 2026: funciona.
  - [ ] Parte 2 (v1.32, APK): que el celular las dispare con la app cerrada (alarma exacta + sesion renovada con el refresh token guardado en la APK + `/chat?tarea=1`). Requiere APK nueva. Codigo entregado el 2 nov 2026 (`app/nativo/TareasAuto.java` + plugin + `auth.js`); pendiente: compilar la APK y probarla. Si la APK renueva la sesion con la app cerrada, el refresh token de la web queda viejo: `auth.js` lo adopta desde la parte nativa antes de renovar. Si se pasa la hora por mas de 30 minutos no se ejecuta (queda fallida). Para mensajes sin que David mire: Manos activas y modo automatico de las Manos.
  - [ ] Parte 3 (v1.33, servidor y web, sin APK nueva): elegir en que dispositivo se hace una tarea («manana a las 8, en el celular 2, mandale un WhatsApp a Mama»). Columna `dispositivo` en `tareas_auto` (`supabase_tareas2.sql`); `crear_tarea` valida el nombre contra las Manos y, si hay varios celulares y no se dijo cual, pregunta. A la hora, el mensaje a `/chat` lleva el dispositivo y la orden va a ESE celular, aunque la alarma suene en otro. Pendiente: probarla.
- [x] Respuestas más rápidas (pedido el 20 nov 2026, v1.44, solo servidor): no se mandan las herramientas de seguridad, Minecraft, PC y TV salvo que el mensaje hable de eso; tiempo máximo por modelo 30 s (antes 85). v1.45 (21 nov 2026): Flash Lite pasa a ser el modelo principal, espera maxima 10 s y un modelo que no responde se descarta 10 min; un hola tardaba 32 s. Pendiente medir en uso real. Ideas siguientes: streaming real, guardar y resumir sin hacer esperar la respuesta.

---
