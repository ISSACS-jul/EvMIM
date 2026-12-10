import type { BackupData } from '../../types';
import { escribirColeccion } from '../storage';
import { STORAGE_KEYS } from '../storageKeys';
import { validarBackup, type ResultadoImportacion } from './backupTipos';

function guardarColecciones(datos: BackupData): void {
  if (datos.config) escribirColeccion(STORAGE_KEYS.CONFIGURACION, datos.config);
  const colecciones: [string, unknown[] | undefined][] = [
    [STORAGE_KEYS.CATEGORIAS, datos.categorias],
    [STORAGE_KEYS.ANIOS, datos.anios],
    [STORAGE_KEYS.CURSOS, datos.cursos],
    [STORAGE_KEYS.ASIGNATURAS, datos.asignaturas],
    [STORAGE_KEYS.ESTUDIANTES, datos.estudiantes],
    [STORAGE_KEYS.ACTIVIDADES, datos.actividades],
    [STORAGE_KEYS.CALIFICACIONES, datos.calificaciones],
    [STORAGE_KEYS.EVALUACIONES_PROFUNDAS, datos.evaluacionesProfundas],
    [STORAGE_KEYS.RECUPERACIONES, datos.recuperaciones],
  ];
  for (const [clave, valor] of colecciones) {
    if (Array.isArray(valor)) escribirColeccion(clave, valor);
  }
}

export function importarBackup(json: string): ResultadoImportacion {
  try {
    const datos: unknown = JSON.parse(json);
    if (!validarBackup(datos)) {
      return {
        ok: false,
        mensaje: 'Formato de respaldo inválido (faltan colecciones principales).',
      };
    }

    guardarColecciones(datos);
    return {
      ok: true,
      mensaje: 'Respaldo restaurado exitosamente.',
      count: {
        anios: (datos.anios ?? []).length,
        cursos: datos.cursos.length,
        estudiantes: datos.estudiantes.length,
        actividades: (datos.actividades ?? []).length,
        calificaciones: (datos.calificaciones ?? []).length,
      },
    };
  } catch (error) {
    const detalle = error instanceof Error ? error.message : 'Formato inválido';
    return { ok: false, mensaje: `Error procesando respaldo: ${detalle}` };
  }
}
