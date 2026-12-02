package com.david.jarvis;

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.BatteryManager;
import android.os.Build;

/**
 * Avisos de bateria con notificacion propia (canal de importancia alta) y voz.
 * Avisa una sola vez al bajar de 20, 15, 10, 5 y 3 %, al conectar/desconectar el cargador y al llegar a carga completa.
 * El receptor vive mientras viva el proceso de la app (lo arrancan NotifEscucha, EscuchaServicio y la pagina).
 */
final class BateriaAvisos {
    static final String CANAL = "jarvis_alertas";
    private static final int ID = 7301;
    private static final int[] UMBRALES = {20, 15, 10, 5, 3};
    private static BroadcastReceiver rx;
    private static Context app;

    private BateriaAvisos() {
    }

    static synchronized void iniciar(Context c) {
        if (rx != null || c == null) return;
        try {
            app = c.getApplicationContext();
            rx = new BroadcastReceiver() {
                @Override
                public void onReceive(Context cx, Intent i) {
                    try {
                        alCambiar(i);
                    } catch (Throwable ignorada) {
                    }
                }
            };
            IntentFilter f = new IntentFilter(Intent.ACTION_BATTERY_CHANGED);
            if (Build.VERSION.SDK_INT >= 33) {
                app.registerReceiver(rx, f, Context.RECEIVER_NOT_EXPORTED);
            } else {
                app.registerReceiver(rx, f);
            }
        } catch (Throwable e) {
            rx = null;
        }
    }

    private static SharedPreferences prefs() {
        return app.getSharedPreferences(NotifEscucha.PREFS, Context.MODE_PRIVATE);
    }

    private static void alCambiar(Intent i) {
        SharedPreferences p = prefs();
        if (!p.getBoolean("bat", true)) return;
        int nivel = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
        int escala = i.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
        int estado = i.getIntExtra(BatteryManager.EXTRA_STATUS, -1);
        boolean enchufado = i.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0;
        if (nivel < 0 || escala <= 0) return;
        int pct = Math.round(nivel * 100f / escala);
        int antes = p.getInt("bat_enchufado", -1);
        String trato = p.getString("trato", "Señor");
        SharedPreferences.Editor e = p.edit();
        e.putInt("bat_enchufado", enchufado ? 1 : 0);
        if (pct < 95) e.putBoolean("bat_llena", false);

        if (antes != -1 && antes != (enchufado ? 1 : 0)) {
            if (enchufado) {
                e.putInt("bat_ultimo", 101);
                avisar("Cargador conectado", trato + ", el cargador está conectado. La batería está al " + pct + " por ciento.");
            } else {
                e.putBoolean("bat_llena", false);
                avisar("Cargador desconectado", trato + ", se ha desconectado el cargador. La batería está al " + pct + " por ciento.");
            }
        }

        if (enchufado) {
            boolean llena = estado == BatteryManager.BATTERY_STATUS_FULL || pct >= 100;
            if (llena && !p.getBoolean("bat_llena", false)) {
                e.putBoolean("bat_llena", true);
                avisar("Carga completa", trato + ", la batería está completamente cargada.");
            }
        } else if (pct > 20) {
            e.putInt("bat_ultimo", 101);
        } else if (pct > 0) {
            int ultimo = p.getInt("bat_ultimo", 101);
            int t = -1;
            for (int u : UMBRALES) {
                if (pct <= u) t = u; // el umbral mas bajo que ya se cruzo
            }
            if (t != -1 && t < ultimo) {
                e.putInt("bat_ultimo", t);
                String frase;
                if (pct <= 5) {
                    frase = trato + ", la batería está al " + pct + " por ciento. Queda muy poca, conecte el cargador.";
                } else if (pct <= 10) {
                    frase = trato + ", la batería ha bajado al " + pct + " por ciento. Conecte el cargador pronto.";
                } else {
                    frase = trato + ", la batería ha bajado al " + pct + " por ciento.";
                }
                avisar("Batería al " + pct + " %", frase);
            }
        }
        e.apply();
    }

    /** Publica la notificacion y, si los avisos con voz estan activos, la dice en voz alta. */
    static void avisar(String titulo, String frase) {
        if (app == null) return;
        publicar(titulo, frase);
        try {
            if (prefs().getBoolean("voz", true)) AvisosVoz.de(app).decir(frase);
        } catch (Throwable ignorada) {
        }
    }

    static boolean puedeNotificar(Context c) {
        if (Build.VERSION.SDK_INT >= 33) {
            return c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED;
        }
        return true;
    }

    static void pedirPermiso(Activity a) {
        try {
            if (a != null && Build.VERSION.SDK_INT >= 33 && !puedeNotificar(a)) {
                a.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS}, 7302);
            }
        } catch (Throwable ignorada) {
        }
    }

    private static void publicar(String titulo, String texto) {
        try {
            if (!puedeNotificar(app)) return;
            NotificationManager nm = (NotificationManager) app.getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            if (Build.VERSION.SDK_INT >= 26) {
                nm.createNotificationChannel(new NotificationChannel(CANAL, "Alertas de Jarvis",
                        NotificationManager.IMPORTANCE_HIGH));
            }
            Intent abrir = app.getPackageManager().getLaunchIntentForPackage(app.getPackageName());
            PendingIntent pi = abrir == null ? null : PendingIntent.getActivity(app, 0, abrir,
                    PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            Notification.Builder b = Build.VERSION.SDK_INT >= 26
                    ? new Notification.Builder(app, CANAL) : new Notification.Builder(app);
            b.setContentTitle(titulo)
                    .setContentText(texto)
                    .setStyle(new Notification.BigTextStyle().bigText(texto))
                    .setSmallIcon(android.R.drawable.ic_lock_idle_low_battery)
                    .setAutoCancel(true);
            if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_HIGH);
            if (pi != null) b.setContentIntent(pi);
            nm.notify(ID, b.build());
        } catch (Throwable ignorada) {
        }
    }

    /** Porcentaje actual de bateria (-1 si no se pudo leer). */
    static int nivel(Context c) {
        try {
            Intent i = c.getApplicationContext().registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
            if (i == null) return -1;
            int n = i.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
            int s = i.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
            return (n < 0 || s <= 0) ? -1 : Math.round(n * 100f / s);
        } catch (Throwable e) {
            return -1;
        }
    }

    /** Aviso de ejemplo con el nivel real (el boton «Probar aviso»). */
    static int probar(Context c) {
        iniciar(c);
        int pct = nivel(c);
        if (pct < 0 || app == null) return -1;
        String trato = prefs().getString("trato", "Señor");
        avisar("Batería al " + pct + " %", trato + ", la batería ha bajado al " + pct + " por ciento.");
        return pct;
    }
}
