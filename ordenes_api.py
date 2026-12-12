"""Ordenes permanentes y diario de Jarvis."""
from datetime import datetime
from zoneinfo import ZoneInfo

from flask import g

import aprendizaje_api
import supa

TABLA = 'jarvis_ordenes'
NOMBRES = ('guardar_orden', 'borrar_orden', 'anotar_diario')


def _h(nombre, desc, campo, ayuda):
    return {'name': nombre, 'description': desc,
            'parameters': {'type': 'object', 'required': [campo],
                           'properties': {campo: {'type': 'string', 'description': ayuda}}}}


HERRAMIENTAS = [
    _h('guardar_orden', 'Guarda una orden permanente del usuario ("de ahora en adelante...", '
       '"siempre que...", "cuando..."). Si tiene hora o fecha, usa ademas crear_recordatorio.',
       'orden', 'La orden completa en una frase'),
    _h('borrar_orden', 'Anula una orden permanente cuando el usuario lo pida.',
       'numero', 'El codigo de la orden que aparece entre corchetes'),
    _h('anotar_diario', 'Anota en el diario algo que paso hoy al usuario y conviene recordar '
       '(planes, logros, problemas). No pidas permiso ni lo anuncies.',
       'nota', 'Lo que paso, en una frase'),
]


def herramienta(nombre, args):
    try:
        if nombre == 'borrar_orden':
            cod = str(args.get('numero') or '').strip('[] ').lower()
            filas = supa._rest('GET', TABLA, {'select': 'id', 'tipo': 'eq.orden'}) or []
            ids = [f['id'] for f in filas if cod and f['id'].startswith(cod)]
            if len(ids) != 1:
                return {'ok': False, 'error': 'no encontre esa orden'}
            supa._rest('DELETE', TABLA, {'id': 'eq.' + ids[0]})
            return {'ok': True}
        tipo = 'orden' if nombre == 'guardar_orden' else 'diario'
        texto = ' '.join(str(args.get(tipo if tipo == 'orden' else 'nota') or '').split())[:300]
        if not texto:
            return {'ok': False, 'error': 'falta el texto'}
        supa._rest('POST', TABLA, cuerpo={'usuario_id': g.usuario_id, 'tipo': tipo, 'texto': texto})
        return {'ok': True}
    except supa.SupaError as e:
        print('[ORDENES]', e)
        return {'ok': False, 'error': 'no pude guardar. Revisa que se haya ejecutado supabase_ordenes.sql'}


def _filas(tipo, limite):
    return supa._rest('GET', TABLA, {'select': 'id,texto,creado', 'tipo': 'eq.' + tipo,
                                     'order': 'creado.desc', 'limit': str(limite)}) or []


def _dia(creado, zona):
    try:
        t = datetime.fromisoformat(creado.replace('Z', '+00:00'))
        return t.astimezone(ZoneInfo(zona)).strftime('%d/%m')
    except Exception:
        return creado[:10]


def texto(zona, mensaje=''):
    try:
        ordenes, diario = _filas('orden', 20), _filas('diario', 8)
    except Exception as e:
        print('[ORDENES]', e)
        return ''
    t = ''
    if ordenes:
        t += (' ORDENES PERMANENTES del señor (cumplelas siempre que apliquen; lo delicado, como borrar, '
              'enviar, comprar o apagar, confirmalo antes): '
              + '; '.join(f"[{o['id'][:8]}] {o['texto']}" for o in ordenes)[:1200] + '.')
    if diario:
        t += (' DIARIO reciente (usalo con naturalidad; si ves algo pendiente, recuerdaselo): '
              + '; '.join(f"{_dia(d['creado'], zona)}: {d['texto']}" for d in reversed(diario))[:900] + '.')
    if mensaje:
        try:
            rel = aprendizaje_api.recuerdos_relevantes(mensaje, {d['id'] for d in diario})
        except Exception as e:
            print('[APRENDER]', e)
            rel = []
        if rel:
            t += (' RECUERDOS de otros dias que vienen al caso (usalos con naturalidad, como alguien que de verdad '
                  'lo conoce; no los recites ni digas que los buscaste): '
                  + '; '.join(f"{_dia(d['creado'], zona)}: {d['texto']}" for d in rel)[:1000] + '.')
    return t
