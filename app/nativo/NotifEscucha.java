package com.david.jarvis;

import android.app.Notification;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Parcelable;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

/**
 * Lee las notificaciones del celular y las anuncia con la voz de Jarvis.
 * Necesita que David active «Acceso a notificaciones» para Jarvis (Ajustes de Android).
 * Guarda las ultimas en memoria (con su boton «Responder», si lo traen) para la Parte 2.
 */
public class NotifEscucha extends NotificationListenerService {

    static final String PREFS = "avisos";
    static volatile NotifEscucha instancia;
    static final Set<String> POR_DEFECTO = new HashSet<String>(Arrays.asList("com.whatsapp", "com.whatsapp.w4b"));
    private static final int MAX = 40;

    /** Una notificacion recibida. */
    static final class Item {
        String clave, paquete, app, quien, grupo, texto;
        long hora;
        Notification.Action responder; // null si la notificacion no deja responder
    }

    static final ArrayList<Item> ultimas = new ArrayList<Item>();

    /** Avisos ya dichos (para no repetir cuando la app vuelve a publicar la misma notificacion). */
    private static final java.util.LinkedHashMap<String, Long> vistas =
            new java.util.LinkedHashMap<String, Long>() {
                @Override
                protected boolean removeEldestEntry(java.util.Map.Entry<String, Long> e) {
                    return size() > 150;
                }
            };

    /** true si este aviso ya se dijo: misma notificacion y mismo mensaje y hora, o repetida hace poco. */
    private static synchronized boolean repetida(String exacta, String claveKey, String clave, long ahora) {
        String e1 = "e|" + exacta;
        String e2 = "k|" + claveKey;
        String e3 = "c|" + clave;
        boolean rep = vistas.containsKey(e1);
        Long b = vistas.get(e2);
        if (b != null && ahora - b < 120000L) rep = true;
        Long c = vistas.get(e3);
        if (c != null && ahora - c < 20000L) rep = true;
        if (!rep) {
            vistas.put(e1, ahora);
            vistas.put(e2, ahora);
            vistas.put(e3, ahora);
        }
        return rep;
    }

    @Override
    public void onListenerConnected() {
        instancia = this;
        BateriaAvisos.iniciar(this);
    }

    @Override
    public void onListenerDisconnected() {
        instancia = null;
    }

    @Override
    public void onDestroy() {
        instancia = null;
        super.onDestroy();
    }

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        try {
            procesar(sbn);
        } catch (Throwable e) {
            // Una notificacion rara nunca debe tumbar el servicio.
        }
    }

    @Override
    public void onNotificationRemoved(StatusBarNotification sbn) {
        if (sbn == null) return;
        synchronized (ultimas) {
            for (int i = ultimas.size() - 1; i >= 0; i--) {
                if (ultimas.get(i).clave.equals(sbn.getKey())) ultimas.remove(i);
            }
        }
    }

    private void procesar(StatusBarNotification sbn) {
        if (sbn == null) return;
        Notification n = sbn.getNotification();
        if (n == null || n.extras == null) return;
        String pk = sbn.getPackageName();
        if (pk == null || pk.equals(getPackageName())) return;
        if ((n.flags & Notification.FLAG_GROUP_SUMMARY) != 0) return;
        if ((n.flags & Notification.FLAG_ONGOING_EVENT) != 0) return;

        SharedPreferences p = getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        Set<String> activas = p.getStringSet("apps", null);
        if (activas == null) activas = POR_DEFECTO;
        if (!activas.contains(pk)) return;

        Bundle ex = n.extras;
        String titulo = txt(ex.getCharSequence(Notification.EXTRA_TITLE));
        String texto = txt(ex.getCharSequence(Notification.EXTRA_TEXT));
        String quien = titulo;
        String grupo = "";
        Parcelable[] ms = ex.getParcelableArray(Notification.EXTRA_MESSAGES);
        if (ms != null && ms.length > 0 && ms[ms.length - 1] instanceof Bundle) {
            Bundle u = (Bundle) ms[ms.length - 1];
            String t = txt(u.getCharSequence("text"));
            if (!t.isEmpty()) texto = t;
            String s = txt(u.getCharSequence("sender"));
            // En un grupo el titulo es el grupo y el remitente viene aparte.
            if (!s.isEmpty() && !s.equalsIgnoreCase(titulo)) {
                quien = s;
                grupo = titulo;
            }
        }
        quien = quien.replaceAll("\\s*\\(\\d+[^)]*\\)\\s*$", "").trim();
        grupo = grupo.replaceAll("\\s*\\(\\d+[^)]*\\)\\s*$", "").trim();
        if (quien.isEmpty() && texto.isEmpty()) return;
        if (texto.matches("(?is)^\\d+ (mensajes?|messages?)\\b.*")) return; // «3 mensajes nuevos»

        long ahora = System.currentTimeMillis();
        String clave = pk + "|" + quien + "|" + texto;
        String llave = sbn.getKey() + "|" + texto;
        if (repetida(llave + "|" + n.when, llave, clave, ahora)) return;

        Item it = new Item();
        it.clave = sbn.getKey();
        it.paquete = pk;
        it.app = etiqueta(pk);
        it.quien = quien;
        it.grupo = grupo;
        it.texto = texto;
        it.hora = ahora;
        it.responder = buscarRespuesta(n);
        synchronized (ultimas) {
            for (int i = ultimas.size() - 1; i >= 0; i--) {
                if (ultimas.get(i).clave.equals(it.clave)) ultimas.remove(i);
            }
            ultimas.add(it);
            while (ultimas.size() > MAX) ultimas.remove(0);
        }

        if (!p.getBoolean("voz", true)) return;
        AvisosVoz.de(this).decir(frase(p.getString("trato", "Señor"), p.getString("modo", "quien"),
                it.app, it.quien, it.grupo, it.texto));
    }

    /** Arma la frase que dice Jarvis, segun el modo elegido (solo / quien / completo). */
    static String frase(String trato, String modo, String app, String quien, String grupo, String texto) {
        String t = (trato == null || trato.trim().isEmpty()) ? "Señor" : trato.trim();
        String de = quien == null ? "" : quien.trim();
        String g = grupo == null ? "" : grupo.trim();
        String cuerpo = limpiar(texto);
        if ("solo".equals(modo) || de.isEmpty()) {
            return t + ", tiene un nuevo mensaje en " + app + ".";
        }
        if ("completo".equals(modo) && !cuerpo.isEmpty()) {
            return t + ", " + de + (g.isEmpty() ? "" : ", del grupo " + g + ",") + " le escribe por " + app + ": " + cuerpo;
        }
        return t + ", tiene un nuevo mensaje de " + de + (g.isEmpty() ? "" : ", del grupo " + g + ",") + " en " + app + ".";
    }

    /** Para leer en voz alta: enlaces largos pasan a «un enlace» y el texto se recorta. */
    private static String limpiar(String s) {
        if (s == null) return "";
        s = s.replaceAll("https?://\\S+", "un enlace").replaceAll("\\s+", " ").trim();
        if (s.length() > 240) {
            int c = s.lastIndexOf(' ', 240);
            s = s.substring(0, c > 120 ? c : 240) + "…";
        }
        return s;
    }

    private static Notification.Action buscarRespuesta(Notification n) {
        if (n.actions == null) return null;
        for (Notification.Action a : n.actions) {
            if (a != null && a.getRemoteInputs() != null && a.getRemoteInputs().length > 0) return a;
        }
        return null;
    }

    private String etiqueta(String pk) {
        try {
            PackageManager pm = getPackageManager();
            return String.valueOf(pm.getApplicationLabel(pm.getApplicationInfo(pk, 0)));
        } catch (Exception e) {
            return pk;
        }
    }

    private static String txt(CharSequence c) {
        return c == null ? "" : c.toString().trim();
    }
}
