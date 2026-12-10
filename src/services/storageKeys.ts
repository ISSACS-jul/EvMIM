/** localStorage keys persisted by the app and mirrored into the data file. */
export const STORAGE_KEYS = {
  CONFIGURACION: 'evaluador_config',
  CATEGORIAS: 'evaluador_categorias',
  ANIOS: 'evaluador_anios',
  CURSOS: 'evaluador_cursos',
  ASIGNATURAS: 'evaluador_asignaturas',
  ESTUDIANTES: 'evaluador_estudiantes',
  ACTIVIDADES: 'evaluador_actividades',
  CALIFICACIONES: 'evaluador_calificaciones',
  EVALUACIONES_PROFUNDAS: 'evaluador_evaluaciones_profundas',
  RECUPERACIONES: 'evaluador_recuperaciones',
} as const;

/** Keys with raw (non-JSON) string values that also take part in snapshots. */
export const CLAVES_RAW = ['evaluador_tema_visual', 'evaluador_ui_scale'] as const;

export const CLAVE_ACTUALIZADO = 'evaluador_updated_at';

export function obtenerClavesSincronizacion(): string[] {
  return [...Object.values(STORAGE_KEYS), ...CLAVES_RAW];
}