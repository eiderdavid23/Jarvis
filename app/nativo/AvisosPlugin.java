package com.david.jarvis;

import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Build;
import android.provider.Settings;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.json.JSONException;

/** Puente entre la pagina de Jarvis y los avisos de notificaciones (Ajustes > Avisos de notificaciones). */
@CapacitorPlugin(name = "Avisos")
public class AvisosPlugin extends Plugin {

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(NotifEscucha.PREFS, Context.MODE_PRIVATE);
    }

    private boolean tieneAcceso() {
        return NotificationManagerCompat.getEnabledListenerPackages(getContext())
                .contains(getContext().getPackageName());
    }

    @PluginMethod
    public void estado(PluginCall call) {
        SharedPreferences p = prefs();
        JSObject r = new JSObject();
        r.put("acceso", tieneAcceso());
        r.put("conectado", NotifEscucha.instancia != null);
        r.put("voz", p.getBoolean("voz", true));
        r.put("grupos", p.getBoolean("grupos", true));
        r.put("modo", p.getString("modo", "quien"));
        r.put("trato", p.getString("trato", "Señor"));
        call.resolve(r);
    }

    /** Guarda lo que venga: voz (true/false), modo (solo, quien, completo) y trato (Señor, Jefe o un nombre). */
    @PluginMethod
    public void configurar(PluginCall call) {
        SharedPreferences.Editor e = prefs().edit();
        if (call.hasOption("voz")) e.putBoolean("voz", Boolean.TRUE.equals(call.getBoolean("voz", true)));
        if (call.hasOption("grupos")) e.putBoolean("grupos", Boolean.TRUE.equals(call.getBoolean("grupos", true)));
        String modo = call.getString("modo", "");
        if ("solo".equals(modo) || "quien".equals(modo) || "completo".equals(modo)) e.putString("modo", modo);
        String trato = call.getString("trato", "");
        if (trato != null) {
            trato = trato.replaceAll("\\s+", " ").trim();
            if (trato.length() > 30) trato = trato.substring(0, 30);
            if (!trato.isEmpty()) e.putString("trato", trato);
        }
        e.apply();
        estado(call);
    }

    /** Lista las apps instaladas (las que tienen icono) y cuales estan activadas para avisar. */
    @PluginMethod
    public void apps(PluginCall call) {
        Set<String> activas = prefs().getStringSet("apps", null);
        if (activas == null) activas = NotifEscucha.POR_DEFECTO;
        PackageManager pm = getContext().getPackageManager();
        Intent i = new Intent(Intent.ACTION_MAIN);
        i.addCategory(Intent.CATEGORY_LAUNCHER);
        List<ResolveInfo> lista = pm.queryIntentActivities(i, 0);
        Map<String, String[]> unicas = new HashMap<String, String[]>();
        for (ResolveInfo ri : lista) {
            String pk = ri.activityInfo.packageName;
            if (pk.equals(getContext().getPackageName()) || unicas.containsKey(pk)) continue;
            String nombre = String.valueOf(ri.loadLabel(pm));
            unicas.put(pk, new String[]{pk, nombre, categoria(pk, ri.activityInfo.applicationInfo)});
        }
        List<String[]> filas = new ArrayList<String[]>(unicas.values());
        Collections.sort(filas, new Comparator<String[]>() {
            @Override
            public int compare(String[] a, String[] b) {
                return a[1].compareToIgnoreCase(b[1]);
            }
        });
        JSArray arr = new JSArray();
        for (String[] f : filas) {
            JSObject o = new JSObject();
            o.put("paquete", f[0]);
            o.put("nombre", f[1]);
            o.put("categoria", f[2]);
            o.put("activa", activas.contains(f[0]));
            arr.put(o);
        }
        JSObject r = new JSObject();
        r.put("apps", arr);
        call.resolve(r);
    }

    /** Guarda la lista completa de paquetes activados. */
    @PluginMethod
    public void guardarApps(PluginCall call) {
        JSArray a = call.getArray("paquetes");
        if (a == null) {
            call.reject("faltan los paquetes");
            return;
        }
        Set<String> nuevo = new HashSet<String>();
        try {
            for (int i = 0; i < a.length(); i++) {
                String s = a.getString(i);
                if (s != null && !s.isEmpty()) nuevo.add(s);
            }
        } catch (JSONException e) {
            call.reject("lista no valida");
            return;
        }
        prefs().edit().putStringSet("apps", nuevo).apply();
        JSObject r = new JSObject();
        r.put("guardadas", nuevo.size());
        call.resolve(r);
    }

    /** Estado de los avisos de bateria. Tambien arranca el receptor si aun no estaba. */
    @PluginMethod
    public void bateriaEstado(PluginCall call) {
        BateriaAvisos.iniciar(getContext());
        JSObject r = new JSObject();
        r.put("activo", prefs().getBoolean("bat", true));
        r.put("nivel", BateriaAvisos.nivel(getContext()));
        r.put("notif", BateriaAvisos.puedeNotificar(getContext()));
        call.resolve(r);
    }

    /** Activa o desactiva los avisos de bateria (activo: true/false). */
    @PluginMethod
    public void bateriaConfigurar(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("activo", true));
        SharedPreferences.Editor e = prefs().edit();
        e.putBoolean("bat", on);
        if (on) e.putInt("bat_enchufado", -1);
        e.apply();
        if (on) {
            BateriaAvisos.iniciar(getContext());
            BateriaAvisos.pedirPermiso(getActivity());
        }
        bateriaEstado(call);
    }

    /** Lanza un aviso de bateria de ejemplo (notificacion + voz). */
    @PluginMethod
    public void bateriaProbar(PluginCall call) {
        int pct = BateriaAvisos.probar(getContext());
        JSObject r = new JSObject();
        r.put("nivel", pct);
        call.resolve(r);
    }

    /** Las notificaciones de ahora de las apps elegidas (la mas nueva primero), para la tarjeta del Panel. */
    @PluginMethod
    public void recientes(PluginCall call) {
        JSArray arr = new JSArray();
        synchronized (NotifEscucha.ultimas) {
            int n = 0;
            for (int i = NotifEscucha.ultimas.size() - 1; i >= 0 && n < 15; i--, n++) {
                NotifEscucha.Item it = NotifEscucha.ultimas.get(i);
                JSObject o = new JSObject();
                o.put("app", it.app);
                o.put("quien", it.quien);
                o.put("grupo", it.grupo);
                o.put("esGrupo", it.esGrupo);
                o.put("texto", it.texto);
                o.put("hora", it.hora);
                arr.put(o);
            }
        }
        JSObject r = new JSObject();
        r.put("notificaciones", arr);
        r.put("acceso", tieneAcceso());
        call.resolve(r);
    }

    /** Contactos a los que Jarvis puede responder por voz o chat (nunca a grupos). */
    @PluginMethod
    public void contactos(PluginCall call) {
        JSArray arr = new JSArray();
        List<String> l = new ArrayList<String>(NotifEscucha.contactos(getContext()));
        Collections.sort(l, String.CASE_INSENSITIVE_ORDER);
        for (String s : l) arr.put(s);
        JSObject r = new JSObject();
        r.put("contactos", arr);
        call.resolve(r);
    }

    /** Guarda la lista completa de contactos permitidos (lista: [nombres]). */
    @PluginMethod
    public void guardarContactos(PluginCall call) {
        JSArray a = call.getArray("lista");
        if (a == null) {
            call.reject("falta la lista");
            return;
        }
        Set<String> nuevo = new HashSet<String>();
        try {
            for (int i = 0; i < a.length() && nuevo.size() < 100; i++) {
                String s = a.getString(i);
                if (s == null) continue;
                s = s.replaceAll("\\s+", " ").trim();
                if (s.length() > 60) s = s.substring(0, 60);
                if (!s.isEmpty()) nuevo.add(s);
            }
        } catch (JSONException e) {
            call.reject("lista no valida");
            return;
        }
        prefs().edit().putStringSet("contactos", nuevo).apply();
        JSObject r = new JSObject();
        r.put("guardados", nuevo.size());
        call.resolve(r);
    }

    /** Si Jarvis puede responder a cualquier contacto (nunca a grupos). */
    @PluginMethod
    public void respTodos(PluginCall call) {
        JSObject r = new JSObject();
        r.put("valor", prefs().getBoolean("resp_todos", false));
        call.resolve(r);
    }

    @PluginMethod
    public void guardarRespTodos(PluginCall call) {
        boolean v = Boolean.TRUE.equals(call.getBoolean("valor", false));
        prefs().edit().putBoolean("resp_todos", v).apply();
        JSObject r = new JSObject();
        r.put("valor", v);
        call.resolve(r);
    }

    /** Dice un aviso de ejemplo con la configuracion de ahora. */
    @PluginMethod
    public void probar(PluginCall call) {
        SharedPreferences p = prefs();
        String frase = NotifEscucha.frase(p.getString("trato", "Señor"), p.getString("modo", "quien"),
                "WhatsApp", "María", "", "¿Vienes a cenar?");
        AvisosVoz.de(getContext()).decir(frase);
        JSObject r = new JSObject();
        r.put("frase", frase);
        call.resolve(r);
    }

    /** Abre la pantalla de Android donde se da «Acceso a notificaciones». */
    @PluginMethod
    public void abrirPermiso(PluginCall call) {
        try {
            Intent i = new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("no pude abrir los ajustes: " + e.getMessage());
        }
    }

    private static String categoria(String pk, ApplicationInfo ai) {
        if (pk.equals("com.whatsapp") || pk.equals("com.whatsapp.w4b") || pk.equals("org.telegram.messenger")
                || pk.equals("com.facebook.orca") || pk.equals("com.google.android.apps.messaging")) {
            return "Mensajería";
        }
        if (pk.equals("com.google.android.gm")) return "Correo";
        if (Build.VERSION.SDK_INT >= 26 && ai != null) {
            if (ai.category == ApplicationInfo.CATEGORY_SOCIAL) return "Social";
            if (ai.category == ApplicationInfo.CATEGORY_NEWS) return "Noticias";
            if (ai.category == ApplicationInfo.CATEGORY_PRODUCTIVITY) return "Productividad";
        }
        return "";
    }
}
