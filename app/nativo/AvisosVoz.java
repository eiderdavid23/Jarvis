package com.david.jarvis;

import android.content.Context;
import android.content.SharedPreferences;

import java.util.ArrayList;

/**
 * Voz de los avisos de notificaciones y de bateria.
 * Usa la voz de Jarvis (la del servidor, /voz) igual que la burbuja y, si el servidor no responde,
 * la voz del celular. Un solo hilo de voz compartido: los avisos se dicen uno tras otro.
 */
final class AvisosVoz {
    private static final int MAX_COLA = 5;
    private static final long MAX_OCUPADO = 120000L;
    private static final String SERVIDOR = "https://jarvis-mu-ebon-12.vercel.app";

    private static AvisosVoz uno;
    private final Context cx;
    private final BurbujaVoz voz;
    private final ArrayList<String> cola = new ArrayList<String>();
    private boolean ocupado = false;
    private long desde = 0L;

    static synchronized AvisosVoz de(Context cx) {
        if (uno == null) uno = new AvisosVoz(cx.getApplicationContext());
        return uno;
    }

    private AvisosVoz(Context cx) {
        this.cx = cx;
        this.voz = new BurbujaVoz(cx, new Runnable() {
            @Override
            public void run() {
                siguiente();
            }
        });
    }

    /** Dice el texto en voz alta. Si ya esta diciendo otro aviso, lo deja en cola (maximo 5). */
    synchronized void decir(String texto) {
        if (texto == null || texto.trim().isEmpty()) return;
        if (ocupado && System.currentTimeMillis() - desde > MAX_OCUPADO) ocupado = false;
        if (ocupado) {
            if (cola.size() < MAX_COLA) cola.add(texto);
            return;
        }
        empezar(texto);
    }

    /** true si la voz esta diciendo un aviso ahora mismo (para juntar mensajes mientras tanto). */
    synchronized boolean ocupada() {
        if (ocupado && System.currentTimeMillis() - desde > MAX_OCUPADO) ocupado = false;
        return ocupado;
    }

    private synchronized void siguiente() {
        ocupado = false;
        while (!cola.isEmpty()) {
            String t = cola.remove(0);
            if (empezar(t)) return;
        }
    }

    /** Devuelve true si empezo a hablar (si el texto no tiene nada que leer, lo salta). */
    private boolean empezar(String texto) {
        if (!texto.matches("(?s).*[\\p{L}\\p{N}].*")) return false;
        ocupado = true;
        desde = System.currentTimeMillis();
        final String t = texto;
        new Thread(new Runnable() {
            @Override
            public void run() {
                SharedPreferences p = cx.getSharedPreferences("manos", Context.MODE_PRIVATE);
                String base = p.getString("url", "");
                if (base.isEmpty()) base = SERVIDOR;
                String acceso = TareasAuto.sesionValida(p, base);
                if (acceso.isEmpty()) acceso = p.getString("acceso", "");
                voz.hablar(base, acceso, t);
            }
        }, "avisos-voz").start();
        return true;
    }
}
