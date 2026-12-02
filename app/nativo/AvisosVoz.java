package com.david.jarvis;

import android.content.Context;
import android.media.AudioAttributes;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;

import java.util.ArrayList;
import java.util.Locale;

/** Voz de los avisos de notificaciones: un solo TextToSpeech compartido por el servicio y el plugin. */
final class AvisosVoz {
    private static AvisosVoz uno;
    private TextToSpeech tts;
    private boolean listo = false;
    private boolean fallo = false;
    private final ArrayList<String> cola = new ArrayList<String>();

    static synchronized AvisosVoz de(Context cx) {
        if (uno == null) uno = new AvisosVoz(cx.getApplicationContext());
        return uno;
    }

    private AvisosVoz(final Context cx) {
        // TextToSpeech se crea en el hilo principal para que su aviso de "listo" llegue bien.
        new Handler(Looper.getMainLooper()).post(new Runnable() {
            @Override
            public void run() {
                tts = new TextToSpeech(cx, new TextToSpeech.OnInitListener() {
                    @Override
                    public void onInit(int estado) {
                        iniciada(estado == TextToSpeech.SUCCESS);
                    }
                });
            }
        });
    }

    private synchronized void iniciada(boolean ok) {
        if (!ok || tts == null) {
            fallo = true;
            cola.clear();
            return;
        }
        int r = tts.setLanguage(new Locale("es", "CO"));
        if (r < 0) r = tts.setLanguage(new Locale("es", "US"));
        if (r < 0) tts.setLanguage(new Locale("es"));
        int uso = Build.VERSION.SDK_INT >= 26 ? AudioAttributes.USAGE_ASSISTANT : AudioAttributes.USAGE_MEDIA;
        tts.setAudioAttributes(new AudioAttributes.Builder()
                .setUsage(uso)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build());
        listo = true;
        for (String t : cola) hablar(t);
        cola.clear();
    }

    /** Dice el texto en voz alta. Si la voz aun no esta lista, lo guarda (maximo 5) y lo dice al estar lista. */
    synchronized void decir(String texto) {
        if (texto == null || texto.trim().isEmpty() || fallo) return;
        if (!listo) {
            if (cola.size() < 5) cola.add(texto);
            return;
        }
        hablar(texto);
    }

    private void hablar(String texto) {
        tts.speak(texto, TextToSpeech.QUEUE_ADD, null, "av" + System.nanoTime());
    }
}
