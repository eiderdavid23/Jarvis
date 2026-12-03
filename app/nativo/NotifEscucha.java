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
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/**
 * Lee las notificaciones del celular y las anuncia con la voz de Jarvis.
 * Necesita que David active «Acceso a notificaciones» para Jarvis (Ajustes de Android).
 * Guarda las ultimas en memoria (con su boton «Responder», si lo traen) para la Parte 2.
 *
 * v1.73: no repite avisos.
 *  - Cada mensaje se recuerda por conversacion, quien, texto y hora REAL del mensaje, y se guarda
 *    en el disco (sobrevive a que Android cierre la app y a que Jarvis se abra de nuevo).
 *  - En un grupo, como maximo un aviso cada 90 s; los mensajes de en medio se cuentan y se dicen
 *    juntos («tiene 5 mensajes nuevos en el grupo X»).
 */
public class NotifEscucha extends NotificationListenerService {

    static final String PREFS = "avisos";
    static volatile NotifEscucha instancia;
    static final Set<String> POR_DEFECTO = new HashSet<String>(Arrays.asList("com.whatsapp", "com.whatsapp.w4b"));
    private static final int MAX = 40;

    private static final long VIDA = 24L * 3600000L;   // cuanto se recuerda un mensaje ya dicho
    private static final int MAX_VISTAS = 300;
    private static final long ESPERA_GRUPO = 90000L;   // minimo entre dos avisos del mismo grupo

    /** Una notificacion recibida. */
    static final class Item {
        String clave, paquete, app, quien, grupo, texto;
        long hora;
        Notification.Action responder; // null si la notificacion no deja responder
    }

    static final ArrayList<Item> ultimas = new ArrayList<Item>();

    /** Mensajes ya dichos (huella -> cuando). Se guarda en el disco para no repetir tras reiniciar la app. */
    private static final LinkedHashMap<String, Long> vistas = new LinkedHashMap<String, Long>();
    private static boolean cargadas = false;

    /** Mismo remitente y texto hace muy poco (WhatsApp a veces publica dos notificaciones iguales). */
    private static final LinkedHashMap<String, Long> recientes =
            new LinkedHashMap<String, Long>() {
                @Override
                protected boolean removeEldestEntry(Map.Entry<String, Long> e) {
                    return size() > 60;
                }
            };

    /** Por grupo: [ultimo aviso dicho, mensajes callados desde entonces]. */
    private static final HashMap<String, long[]> grupos = new HashMap<String, long[]>();

    private static String huella(String s) {
        return Integer.toHexString(s.hashCode()) + "." + s.length();
    }

    private static void cargar(SharedPreferences p) {
        if (cargadas) return;
        cargadas = true;
        String s = p.getString("vistas", "");
        long ahora = System.currentTimeMillis();
        for (String linea : s.split("\n")) {
            int i = linea.lastIndexOf('\t');
            if (i <= 0) continue;
            try {
                long t = Long.parseLong(linea.substring(i + 1).trim());
                if (ahora - t < VIDA) vistas.put(linea.substring(0, i), t);
            } catch (NumberFormatException ignorada) {
            }
        }
    }

    private static void guardar(SharedPreferences p) {
        StringBuilder b = new StringBuilder();
        for (Map.Entry<String, Long> e : vistas.entrySet()) {
            b.append(e.getKey()).append('\t').append(e.getValue()).append('\n');
        }
        p.edit().putString("vistas", b.toString()).apply();
    }

    /** true si este mensaje ya se dijo (id = huella del mensaje), o si el mismo texto del mismo remitente acaba de decirse. */
    private static synchronized boolean repetida(SharedPreferences p, String id, String contenido, long ahora) {
        cargar(p);
        Long t = vistas.get(id);
        if (t != null && ahora - t < VIDA) return true;
        Long c = recientes.get(contenido);
        if (c != null && ahora - c < 20000L) return true;
        vistas.put(id, ahora);
        recientes.put(contenido, ahora);
        while (vistas.size() > MAX_VISTAS) {
            Iterator<String> it = vistas.keySet().iterator();
            it.next();
            it.remove();
        }
        guardar(p);
        return false;
    }

    /** -1 si este grupo ya avisó hace poco (queda callado y se cuenta); si no, cuantos mensajes se callaron antes. */
    private static synchronized int turnoGrupo(String clave, long ahora) {
        long[] g = grupos.get(clave);
        if (g == null) {
            g = new long[]{0L, 0L};
            grupos.put(clave, g);
        }
        if (g[0] != 0L && ahora - g[0] < ESPERA_GRUPO) {
            g[1]++;
            return -1;
        }
        int pendientes = (int) g[1];
        g[0] = ahora;
        g[1] = 0L;
        return pendientes;
    }

    @Override
    public void onListenerConnected() {
        instancia = this;
        BateriaAvisos.iniciar(this);
        try {
            StatusBarNotification[] activas = getActiveNotifications();
            if (activas != null) {
                for (StatusBarNotification s : activas) {
                    try {
                        procesar(s, false); // solo guardarlas: las que ya estaban no se anuncian
                    } catch (Throwable ignorada) {
                    }
                }
            }
        } catch (Throwable ignorada) {
        }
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
            procesar(sbn, true);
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

    private void procesar(StatusBarNotification sbn, boolean hablar) {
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
        long horaMsg = n.when;
        boolean esGrupo = ex.getBoolean("android.isGroupConversation", false);
        Parcelable[] ms = ex.getParcelableArray(Notification.EXTRA_MESSAGES);
        if (ms != null && ms.length > 0 && ms[ms.length - 1] instanceof Bundle) {
            Bundle u = (Bundle) ms[ms.length - 1];
            String t = txt(u.getCharSequence("text"));
            if (!t.isEmpty()) texto = t;
            long tm = u.getLong("time", 0L);
            if (tm > 0L) horaMsg = tm; // hora real del mensaje: no cambia cuando WhatsApp republica la notificacion
            String s = txt(u.getCharSequence("sender"));
            // En un grupo el titulo es el grupo y el remitente viene aparte.
            if (!s.isEmpty() && !s.equalsIgnoreCase(titulo)) {
                quien = s;
                grupo = titulo;
            }
        }
        quien = quien.replaceAll("\\s*\\(\\d+[^)]*\\)\\s*$", "").trim();
        grupo = grupo.replaceAll("\\s*\\(\\d+[^)]*\\)\\s*$", "").trim();
        titulo = titulo.replaceAll("\\s*\\(\\d+[^)]*\\)\\s*$", "").trim();
        if (quien.isEmpty() && texto.isEmpty()) return;
        if (texto.matches("(?is)^\\d+ (mensajes?|messages?)\\b.*")) return; // «3 mensajes nuevos»

        long ahora = System.currentTimeMillis();
        String id = huella(pk + "|" + titulo + "|" + quien + "|" + texto + "|" + horaMsg);
        String contenido = pk + "|" + quien + "|" + texto;
        if (repetida(p, id, contenido, ahora)) return;

        Item it = new Item();
        it.clave = sbn.getKey();
        it.paquete = pk;
        it.app = etiqueta(pk);
        it.quien = quien;
        it.grupo = grupo;
        it.texto = texto;
        it.hora = sbn.getPostTime() > 0 ? sbn.getPostTime() : ahora;
        it.responder = buscarRespuesta(n);
        synchronized (ultimas) {
            for (int i = ultimas.size() - 1; i >= 0; i--) {
                if (ultimas.get(i).clave.equals(it.clave)) ultimas.remove(i);
            }
            ultimas.add(it);
            while (ultimas.size() > MAX) ultimas.remove(0);
        }

        if (!hablar || !p.getBoolean("voz", true)) return;

        String trato = p.getString("trato", "Señor");
        String nombreGrupo = !grupo.isEmpty() ? grupo : (esGrupo ? titulo : "");
        if (!nombreGrupo.isEmpty() && !p.getBoolean("grupos", true)) return; // grupos apagados en Ajustes
        if (!nombreGrupo.isEmpty()) {
            int callados = turnoGrupo(pk + "|" + nombreGrupo, ahora);
            if (callados < 0) return; // este grupo ya avisó hace poco
            if (callados > 0) {
                AvisosVoz.de(this).decir(fraseGrupo(trato, nombreGrupo, callados + 1));
                return;
            }
        }
        AvisosVoz.de(this).decir(frase(trato, p.getString("modo", "quien"),
                it.app, it.quien, it.grupo, it.texto));
    }

    /** «Señor, tiene 5 mensajes nuevos en el grupo X.» (varios mensajes del mismo grupo juntos). */
    static String fraseGrupo(String trato, String grupo, int cuantos) {
        String t = (trato == null || trato.trim().isEmpty()) ? "Señor" : trato.trim();
        return t + ", tiene " + cuantos + " mensajes nuevos en el grupo " + grupo + ".";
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
