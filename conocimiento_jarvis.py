"""Lo que Jarvis sabe de si mismo: lee funciones_jarvis.md y CAMBIOS.md.
Se usa en el prompt (texto_prompt) y en «Acerca de» (/acerca/info). Si falta un archivo, no rompe nada."""
import os
import re
import unicodedata

from flask import Blueprint, jsonify

bp = Blueprint('conocimiento', __name__)
CARPETA = os.path.dirname(os.path.abspath(__file__))
_cache = {}

PIDE_DETALLE = re.compile(
    r'que (puedes|sabes|haces|funciones|tienes|eres|mas puedes)|funciones|\bpanel\b|tarjeta|capacidades|'
    r'para que sirve|como (se )?(usa|activa|configura|funciona)|novedad|actualizaci|\bversion\b|'
    r'que hay de nuevo|que cambio|que cambios')
PIDE_NOVEDADES = re.compile(r'novedad|actualizaci|\bversion\b|que hay de nuevo|que cambio|que cambios|que trae')


def _leer(nombre):
    ruta = os.path.join(CARPETA, nombre)
    try:
        mt = os.path.getmtime(ruta)
        if _cache.get(nombre, (None, ''))[0] != mt:
            with open(ruta, encoding='utf-8') as f:
                _cache[nombre] = (mt, f.read())
        return _cache[nombre][1]
    except OSError:
        return ''


def _norm(t):
    t = unicodedata.normalize('NFD', str(t or '').lower())
    return ''.join(c for c in t if unicodedata.category(c) != 'Mn')


def _clave(v):
    return tuple(int(x) for x in re.findall(r'\d+', v))


def _corto(t, n=240):
    t = ' '.join(str(t).split()).split(' Archivos:')[0]
    if len(t) <= n:
        return t
    return t[:n].rsplit(' ', 1)[0] + '…'


def cambios():
    """Lista [(version, texto)] de CAMBIOS.md, la mas nueva primero."""
    salida = []
    for linea in _leer('CAMBIOS.md').splitlines():
        m = re.match(r'^- (v\d+(?:\.\d+)*)\b[^:]*:\s*(.+)$', linea.strip())
        if m:
            salida.append((m.group(1), m.group(2)))
    return sorted(salida, key=lambda x: _clave(x[0]), reverse=True)


def version():
    c = cambios()
    return c[0][0] if c else ''


def _seccion(cual):
    partes = _leer('funciones_jarvis.md').split('## DETALLE')
    if cual == 'resumen':
        cuerpo = partes[0].split('## RESUMEN', 1)[-1] if '## RESUMEN' in partes[0] else ''
    else:
        cuerpo = partes[1] if len(partes) > 1 else ''
    return cuerpo.strip().replace('{version}', (version() or '?').lstrip('v'))


def texto_prompt(mensaje=''):
    """Siempre el resumen; el detalle y las novedades solo cuando el mensaje las pide (para no gastar de mas)."""
    res = _seccion('resumen')
    if not res:
        return ''
    salida = ' SOBRE TUS FUNCIONES: ' + ' '.join(res.split())
    m = _norm(mensaje)
    if PIDE_DETALLE.search(m):
        salida += ' DETALLE DE TUS FUNCIONES (responde breve y natural): ' + ' '.join(_seccion('detalle').split())
    if PIDE_NOVEDADES.search(m):
        nov = ' | '.join('%s: %s' % (v, _corto(t)) for v, t in cambios()[:8])
        if nov:
            salida += ' ULTIMAS ACTUALIZACIONES (la mas nueva primero): ' + nov
    return salida


@bp.route('/acerca/info')
def info():
    return jsonify({'version': version(),
                    'novedades': [{'version': v, 'texto': _corto(t, 200)} for v, t in cambios()[:6]]})
