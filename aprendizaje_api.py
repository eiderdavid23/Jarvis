"""Aprendizaje automatico de Jarvis: despues de hablar guarda lo importante (diario y perfil)
y, al responder, recupera los recuerdos viejos que vienen al caso (de todos los chats)."""
import json
import re
import unicodedata

from flask import g

import supa

TABLA = 'jarvis_ordenes'      # la misma tabla del diario (tipo 'diario')
MAX_PERFIL = 150              # tope de datos del perfil, para no inflar el prompt
SALTAR = ('TRABAJO EN SEGUNDO PLANO', 'TAREA AUTOMATICA', '[Iniciativa]')

PERSONAL = re.compile(
    r'\b(yo|me|mi|mis|soy|estoy|tengo|tuve|quiero|prefiero|odio|amo|encanta|encantan|gusta|gustan|vivo|trabajo|estudio|'
    r'recuerda|siempre|nunca|ayer|hoy|manana|cumple|cumpleanos|familia|mama|papa|hermano|hermana|novia|novio|esposa|'
    r'esposo|hijo|hija|amigo|amiga|jefe|proyecto|meta|sueno|miedo|problema|logre|termine|empece|extrano|cansado|feliz|triste)\b')
NO_GUARDAR = re.compile(r'no (lo )?(guardes|recuerdes|anotes|apuntes)|olvidalo|olvida eso|entre nosotros')
SECRETO = re.compile(
    r'(api[ _-]?key|apikey|contrasena|password|passwd|token|secreto|\bpin\b|cvv|clave de|llave de|'
    r'sk-[a-z0-9]{10,}|aiza[0-9a-z_\-]{20,}|gsk_[a-z0-9]{10,}|\b\d{9,}\b)')
STOP = set('para pero como esto esta este estos estas esas esos esa eso aqui alli donde cuando porque quien cual cuales '
           'tengo tiene tienen hace hacer haber hay muy mas menos solo todo toda todos todas ahora entonces tambien '
           'sobre desde hasta entre cada otro otra otros otras puede pueden quiero quieres senor jarvis dime dame '
           'puedes favor gracias hola buenas'.split())

PROMPT_APRENDER = (
    'Eres la memoria de Jarvis, el mayordomo de un usuario. Lees un intercambio y decides si vale la pena recordar '
    'algo de la PERSONA (no de la tarea tecnica). Devuelve SOLO un JSON con esta forma: '
    '{"diario":[{"nota":"..."}],"perfil":[{"clave":"...","valor":"..."}]}\n'
    '- diario: hechos o momentos de la vida del usuario que un buen mayordomo recordaria (planes, logros, problemas, '
    'estados de animo, personas importantes, eventos con fecha). Una frase corta en tercera persona ("El usuario ..."), '
    'maximo 180 caracteres, maximo 2 notas.\n'
    '- perfil: gustos, rutinas y datos estables (comida favorita, trabajo, ciudad, como le gusta que le hablen). '
    'clave corta en minusculas con guion bajo, valor corto, maximo 3. Solo si el usuario lo dijo claro en este '
    'mensaje. Si ya esta igual en el PERFIL ACTUAL no lo repitas; si cambio, usa la misma clave con el valor nuevo.\n'
    '- NO guardes: contrasenas, llaves, tokens, PIN, numeros de tarjeta o de documentos, datos de salud delicados, '
    'bromas o hipotesis, preguntas tecnicas sin dato personal, ni nada que ya este en el DIARIO RECIENTE.\n'
    '- Si no hay nada que valga la pena, devuelve {"diario":[],"perfil":[]}.')


def _plano(t):
    t = unicodedata.normalize('NFD', str(t or '').lower())
    return ''.join(c for c in t if unicodedata.category(c) != 'Mn')


def _palabras(t):
    return {w[:5] for w in re.findall(r'[a-z0-9]{4,}', _plano(t)) if w not in STOP}


def vale_la_pena(mensaje, largo_historial=0):
    """Filtro barato (sin IA) para no gastar cuota en mensajes que no dicen nada de la persona."""
    m = (mensaje or '').strip()
    if len(m) < 25 or m.startswith(SALTAR):
        return False
    p = _plano(m)
    if NO_GUARDAR.search(p):
        return False
    return bool(PERSONAL.search(p)) or (largo_historial > 0 and largo_historial % 10 == 0)


def recuerdos_relevantes(mensaje, excluir_ids=(), limite=5):
    """Entradas viejas del diario (de cualquier chat) que comparten palabras con el mensaje."""
    palabras = _palabras(mensaje)
    if not palabras:
        return []
    filas = supa._rest('GET', TABLA, {'select': 'id,texto,creado', 'tipo': 'eq.diario',
                                      'order': 'creado.desc', 'limit': '300'}) or []
    puntos = []
    for f in filas:
        if f['id'] in excluir_ids:
            continue
        comunes = len(palabras & _palabras(f['texto']))
        if comunes:
            puntos.append((comunes, f['creado'], f))
    puntos.sort(key=lambda x: (x[0], x[1]), reverse=True)
    return [p[2] for p in puntos[:limite]]


def _parecida(a, b):
    x, y = _palabras(a), _palabras(b)
    return bool(x and y) and len(x & y) / len(x | y) >= 0.6


def _json(texto):
    t = str(texto or '').strip()
    i, j = t.find('{'), t.rfind('}')
    if i < 0 or j <= i:
        return {}
    try:
        d = json.loads(t[i:j + 1])
    except ValueError:
        return {}
    return d if isinstance(d, dict) else {}


def _limpio(t, largo):
    t = ' '.join(str(t or '').split())[:largo]
    return '' if SECRETO.search(_plano(t)) else t


def aprender(llamar, proveedor, api_key, mensaje, respuesta, recuerdos):
    """Guarda lo importante del intercambio. Devuelve (notas, datos) guardados. Nunca lanza."""
    try:
        return _aprender(llamar, proveedor, api_key, mensaje, respuesta, recuerdos or [])
    except Exception as e:
        print('[APRENDER] No pude aprender de este mensaje:', e)
        return (0, 0)


def _aprender(llamar, proveedor, api_key, mensaje, respuesta, recuerdos):
    recientes = supa._rest('GET', TABLA, {'select': 'texto', 'tipo': 'eq.diario',
                                          'order': 'creado.desc', 'limit': '30'}) or []
    textos = [r['texto'] for r in recientes]
    perfil = {r['clave']: r['valor'] for r in recuerdos}
    entrada = ('PERFIL ACTUAL: ' + ('; '.join(f'{k}: {v}' for k, v in list(perfil.items())[-40:]) or 'vacio') + '\n'
               'DIARIO RECIENTE: ' + (' | '.join(textos[:10]) or 'vacio') + '\n\n'
               'Usuario: ' + str(mensaje)[:900] + '\nJarvis: ' + str(respuesta)[:500])
    d = _json(llamar(PROMPT_APRENDER, entrada, proveedor, api_key))
    notas = datos = 0
    for n in (d.get('diario') or [])[:2]:
        txt = _limpio(n.get('nota') if isinstance(n, dict) else n, 220)
        if len(txt) < 8 or any(_parecida(txt, t) for t in textos):
            continue
        supa._rest('POST', TABLA, cuerpo={'usuario_id': g.usuario_id, 'tipo': 'diario', 'texto': txt})
        textos.insert(0, txt)
        notas += 1
    for p in (d.get('perfil') or [])[:3]:
        if not isinstance(p, dict):
            continue
        clave = re.sub(r'[^a-z0-9_]+', '_', _plano(p.get('clave'))).strip('_')[:40]
        valor = _limpio(p.get('valor'), 200)
        if not clave or not valor or SECRETO.search(clave):
            continue
        if perfil.get(clave, '').strip().lower() == valor.lower():
            continue
        if clave not in perfil and len(perfil) >= MAX_PERFIL:
            continue
        supa.guardar_recuerdo(clave, valor)
        perfil[clave] = valor
        datos += 1
    if notas or datos:
        print(f'[APRENDER] Guardado: {notas} nota(s) de diario y {datos} dato(s) de perfil.')
    return (notas, datos)
