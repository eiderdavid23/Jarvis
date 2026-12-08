package com.david.jarvis;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import android.view.HapticFeedbackConstants;
import android.view.MotionEvent;
import android.view.View;
import android.view.animation.OvershootInterpolator;
import android.widget.FrameLayout;

/**
 * Arco de botones de la burbuja (v1.84): al tocar la esfera pegada al borde se abre una media
 * luna de botones redondos hacia el centro de la pantalla (Hablar, Escribir, Foto, Ocultar,
 * Abrir, Cerrar). Funciona en el borde izquierdo y en el derecho. Todo dibujado a mano.
 */
final class BurbujaArco extends FrameLayout {
    interface Accion {
        void ejecutar(int id);
    }

    static final int HABLAR = 0;
    static final int ESCRIBIR = 1;
    static final int FOTO = 2;
    static final int OCULTAR = 3;
    static final int ABRIR = 4;
    static final int CERRAR = 5;

    /** Tamano de la ventana mientras el arco esta abierto. */
    static final int ANCHO_DP = 190;
    static final int ALTO_DP = 220;

    private static final String[] ETIQUETA = {"Hablar", "Escribir", "Foto", "Ocultar", "Abrir", "Cerrar"};
    private static final int CIAN = Color.parseColor("#00E5FF");
    private static final int TEXTO = Color.parseColor("#E6F7FF");
    private static final float RADIO_DP = 100f;
    private static final float ABERTURA = 32f;
    private static final int N = 2;

    private final float d;
    private final Boton[] botones = new Boton[N];
    private final float[] destX = new float[N];
    private final float[] destY = new float[N];
    private final Paint pista = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF oval = new RectF();
    private boolean der;
    private float cx;
    private float cy;

    BurbujaArco(Context cx, final Accion accion) {
        super(cx);
        d = cx.getResources().getDisplayMetrics().density;
        setWillNotDraw(false);
        for (int i = 0; i < N; i++) {
            final int id = i;
            botones[i] = new Boton(cx, i);
            botones[i].setOnClickListener(v -> accion.ejecutar(id));
            addView(botones[i], new FrameLayout.LayoutParams((int) (58 * d), (int) (64 * d)));
        }
    }

    /** Coloca los botones en media luna alrededor del centro de la esfera (cx, cy, en px dentro de la ventana). */
    void disponer(boolean derecha, float centroX, float centroY) {
        der = derecha;
        cx = centroX;
        cy = centroY;
        float r = RADIO_DP * d;
        for (int i = 0; i < N; i++) {
            float frac = (i / (float) (N - 1)) * 2f - 1f;
            double ang = Math.toRadians(frac * ABERTURA);
            destX[i] = cx + (der ? -1f : 1f) * (float) (r * Math.cos(ang));
            destY[i] = cy + (float) (r * Math.sin(ang));
            FrameLayout.LayoutParams l = (FrameLayout.LayoutParams) botones[i].getLayoutParams();
            l.leftMargin = (int) (destX[i] - 29 * d);
            l.topMargin = (int) (destY[i] - 21 * d);
            botones[i].setLayoutParams(l);
        }
        invalidate();
    }

    /** Animacion de apertura: los botones salen de la esfera uno tras otro. */
    void mostrar() {
        animate().cancel();
        setAlpha(0f);
        animate().alpha(1f).setDuration(160).start();
        for (int i = 0; i < N; i++) {
            Boton b = botones[i];
            b.animate().cancel();
            b.setAlpha(0f);
            b.setScaleX(0.2f);
            b.setScaleY(0.2f);
            b.setTranslationX(cx - destX[i]);
            b.setTranslationY(cy - destY[i]);
            b.animate().alpha(1f).scaleX(1f).scaleY(1f).translationX(0f).translationY(0f)
                    .setStartDelay(30L * i).setDuration(300)
                    .setInterpolator(new OvershootInterpolator(1.3f)).start();
        }
    }

    /** Animacion de cierre: los botones vuelven a la esfera y despues corre «fin». */
    void ocultar(final Runnable fin) {
        animate().cancel();
        animate().alpha(0f).setDuration(150).start();
        for (int i = 0; i < N; i++) {
            Boton b = botones[i];
            b.animate().cancel();
            b.animate().alpha(0f).scaleX(0.3f).scaleY(0.3f)
                    .translationX(cx - destX[i]).translationY(cy - destY[i])
                    .setStartDelay(0).setDuration(150).start();
        }
        postDelayed(fin, 170);
    }

    /** Media luna oscura de fondo con dos filos cian, como en la referencia. */
    @Override
    protected void onDraw(Canvas c) {
        if (cx <= 0f) {
            return;
        }
        float r = RADIO_DP * d;
        float ancho = 60f * d;
        float barrido = ABERTURA + 20f;
        float inicio = der ? 180f - barrido : -barrido;
        pista.setStyle(Paint.Style.STROKE);
        pista.setStrokeCap(Paint.Cap.ROUND);
        pista.setStrokeWidth(ancho);
        pista.setColor(Color.parseColor("#D9061018"));
        oval.set(cx - r, cy - r, cx + r, cy + r);
        c.drawArc(oval, inicio, barrido * 2f, false, pista);
        pista.setStrokeCap(Paint.Cap.BUTT);
        pista.setStrokeWidth(1.2f * d);
        pista.setColor(BurbujaUI.alfa(CIAN, 120));
        float r1 = r + ancho / 2f;
        float r2 = r - ancho / 2f;
        oval.set(cx - r1, cy - r1, cx + r1, cy + r1);
        c.drawArc(oval, inicio, barrido * 2f, false, pista);
        oval.set(cx - r2, cy - r2, cx + r2, cy + r2);
        c.drawArc(oval, inicio, barrido * 2f, false, pista);
    }

    /** Un boton redondo con su icono y su etiqueta debajo. */
    private static final class Boton extends View {
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Paint t = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Path ph = new Path();
        private final RectF r = new RectF();
        private final float d;
        private final int tipo;
        private final int color;

        Boton(Context cx, int tipo) {
            super(cx);
            this.tipo = tipo;
            this.d = cx.getResources().getDisplayMetrics().density;
            this.color = tipo == CERRAR ? TEXTO : CIAN;
            t.setTextAlign(Paint.Align.CENTER);
            t.setTextSize(9.5f * d);
            t.setTypeface(Typeface.DEFAULT_BOLD);
            t.setColor(TEXTO);
            t.setShadowLayer(3f * d, 0f, 0f, Color.BLACK);
            setClickable(true);
            setOnTouchListener((v, e) -> {
                int a = e.getActionMasked();
                if (a == MotionEvent.ACTION_DOWN) {
                    v.animate().scaleX(0.88f).scaleY(0.88f).setStartDelay(0).setDuration(90).start();
                    try {
                        v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
                    } catch (Exception ignorada) {
                    }
                } else if (a == MotionEvent.ACTION_UP || a == MotionEvent.ACTION_CANCEL) {
                    v.animate().scaleX(1f).scaleY(1f).setStartDelay(0).setDuration(240)
                            .setInterpolator(new OvershootInterpolator(3f)).start();
                }
                return false;
            });
        }

        @Override
        protected void onDraw(Canvas c) {
            float w = getWidth();
            float cx = w / 2f;
            float cy = 21f * d;
            float rad = 21f * d;
            p.setShader(null);
            p.setStyle(Paint.Style.FILL);
            p.setColor(Color.parseColor("#F00A1622"));
            c.drawCircle(cx, cy, rad, p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(1.4f * d);
            p.setColor(BurbujaUI.alfa(color, 190));
            c.drawCircle(cx, cy, rad - 0.7f * d, p);
            c.drawText(ETIQUETA[tipo], cx, 21f * d * 2f + 12f * d, t);

            float s = 22f * d;
            c.save();
            c.translate(cx - s / 2f, cy - s / 2f);
            c.scale(s / 24f, s / 24f);
            p.setColor(color);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeCap(Paint.Cap.ROUND);
            p.setStrokeJoin(Paint.Join.ROUND);
            p.setStrokeWidth(2f);
            ph.reset();
            if (tipo == HABLAR) {
                r.set(9f, 2.5f, 15f, 14f);
                c.drawRoundRect(r, 3f, 3f, p);
                r.set(5f, 4f, 19f, 18f);
                c.drawArc(r, 0f, 180f, false, p);
                c.drawLine(12f, 18f, 12f, 21.5f, p);
                c.drawLine(8.5f, 21.5f, 15.5f, 21.5f, p);
            } else if (tipo == ESCRIBIR) {
                r.set(2f, 6f, 22f, 18f);
                c.drawRoundRect(r, 2.5f, 2.5f, p);
                for (int i = 0; i < 4; i++) {
                    c.drawPoint(6f + 4f * i, 9.8f, p);
                    c.drawPoint(6f + 4f * i, 13f, p);
                }
                c.drawLine(8f, 15.6f, 16f, 15.6f, p);
            } else if (tipo == FOTO) {
                r.set(3f, 7f, 21f, 19f);
                c.drawRoundRect(r, 2.5f, 2.5f, p);
                ph.moveTo(8.5f, 7f);
                ph.lineTo(10f, 4.5f);
                ph.lineTo(14f, 4.5f);
                ph.lineTo(15.5f, 7f);
                c.drawPath(ph, p);
                c.drawCircle(12f, 13f, 3.3f, p);
            } else if (tipo == OCULTAR) {
                ph.moveTo(2f, 12f);
                ph.quadTo(12f, 3.5f, 22f, 12f);
                ph.quadTo(12f, 20.5f, 2f, 12f);
                c.drawPath(ph, p);
                c.drawCircle(12f, 12f, 2.6f, p);
                c.drawLine(4.5f, 19.5f, 19.5f, 4.5f, p);
            } else if (tipo == ABRIR) {
                c.drawLine(7f, 17f, 17f, 7f, p);
                ph.moveTo(9f, 7f);
                ph.lineTo(17f, 7f);
                ph.lineTo(17f, 15f);
                c.drawPath(ph, p);
            } else {
                c.drawLine(6f, 6f, 18f, 18f, p);
                c.drawLine(18f, 6f, 6f, 18f, p);
            }
            c.restore();
        }
    }
}
