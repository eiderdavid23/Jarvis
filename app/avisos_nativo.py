"""Avisos de notificaciones: copia el servicio, la voz y el plugin al proyecto Android.
Lo llama parches.py al final (cwd = app/, ya existe android/ y ya corrieron manos_nativo y llama_nativo)."""
import os
import shutil

PAQ = 'android/app/src/main/java/com/david/jarvis'
assert os.path.isdir(PAQ), 'avisos: no existe ' + PAQ

for f in ('NotifEscucha.java', 'AvisosVoz.java', 'AvisosPlugin.java', 'BateriaAvisos.java'):
    shutil.copy('nativo/' + f, PAQ + '/' + f)

# MainActivity: registrar el plugin justo despues del de las Manos
a = PAQ + '/MainActivity.java'
s = open(a, encoding='utf-8').read()
viejo = 'registerPlugin(ManosPlugin.class);'
assert viejo in s, 'avisos: MainActivity no tiene registerPlugin(ManosPlugin.class)'
assert 'AvisosPlugin' not in s, 'avisos: el plugin ya estaba registrado'
s = s.replace(viejo, viejo + '\n        registerPlugin(AvisosPlugin.class);')
open(a, 'w', encoding='utf-8').write(s)

# Manifiesto: declarar el servicio que lee las notificaciones
m = 'android/app/src/main/AndroidManifest.xml'
t = open(m, encoding='utf-8').read()
SERVICIO = """
        <service
            android:name=".NotifEscucha"
            android:exported="true"
            android:label="Jarvis"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>
    """
assert t.count('</application>') == 1, 'avisos: manifiesto inesperado'
assert 'NotifEscucha' not in t, 'avisos: el servicio ya estaba declarado'
t = t.replace('</application>', SERVICIO + '</application>')
open(m, 'w', encoding='utf-8').write(t)
print('Avisos de notificaciones listos')
