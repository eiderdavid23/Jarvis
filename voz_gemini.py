"""Voz de Gemini (TTS) para las personalidades distintas de Jarvis.
Devuelve audio WAV, o None para que server.py use la voz de siempre."""
import base64
import io
import os
import re
import time
import wave

import requests

MODELO = os.environ.get('GEMINI_TTS_MODEL', 'gemini-2.5-flash-preview-tts')
MAX_LETRAS = 500
VOCES = {'Aoede', 'Algenib', 'Kore', 'Leda', 'Iapetus', 'Charon', 'Fenrir', 'Puck', 'Zephyr', 'Orus'}
_bloqueado_hasta = 0.0   # si se acaba la cuota o falla la llave, se descansa un rato


def generar(texto, voz, api_key, estilo=''):
    """Audio WAV (24 kHz, mono) con la voz de Gemini, o None si no se pudo."""
    global _bloqueado_hasta
    if os.environ.get('VOZ_GEMINI', '1') == '0' or time.time() < _bloqueado_hasta:
        return None
    if voz not in VOCES or not api_key or not texto or len(texto) > MAX_LETRAS:
        return None
    pedido = ('Di en español, ' + estilo + ': ' if estilo else 'Di en español: ') + texto
    cuerpo = {
        'contents': [{'parts': [{'text': pedido}]}],
        'generationConfig': {
            'responseModalities': ['AUDIO'],
            'speechConfig': {'voiceConfig': {'prebuiltVoiceConfig': {'voiceName': voz}}},
        },
    }
    url = 'https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent' % MODELO
    try:
        r = requests.post(url, json=cuerpo, headers={'x-goog-api-key': api_key}, timeout=20)
        if r.status_code == 200:
            partes = r.json()['candidates'][0]['content']['parts']
            for p in partes:
                datos = p.get('inlineData') or p.get('inline_data')
                if datos and datos.get('data'):
                    mime = datos.get('mimeType') or datos.get('mime_type') or ''
                    m = re.search(r'rate=(\d+)', mime)
                    return _wav(base64.b64decode(datos['data']), int(m.group(1)) if m else 24000)
            print('[GEMINI-TTS] respuesta sin audio')
        else:
            print('[GEMINI-TTS] error', r.status_code, r.text[:200])
            if r.status_code in (400, 401, 403):
                _bloqueado_hasta = time.time() + 600     # llave mala o sin permiso
            elif r.status_code == 429:
                _bloqueado_hasta = time.time() + 90      # sin cuota por ahora
            else:
                _bloqueado_hasta = time.time() + 30
    except Exception as e:
        print('[GEMINI-TTS] en pausa 30 s:', e)
        _bloqueado_hasta = time.time() + 30
    return None


def _wav(pcm, tasa):
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(tasa)
        w.writeframes(pcm)
    return buf.getvalue()
