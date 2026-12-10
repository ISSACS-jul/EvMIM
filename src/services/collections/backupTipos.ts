import type { BackupData } from '../../types';

export interface ResultadoImportacion {
  ok: boolean;
  mensaje: string;
  count?: {
    anios: number;
    cursos: number;
    estudiantes: number;
    actividades: number;
    calificaciones: number;
  };
}

export type ResultadoFusion = ResultadoImportacion;

export function validarBackup(data: unknown): data is BackupData {
  return (
    typeof data === 'object' &&
    data !== null &&
    Array.isArray((data as BackupData).cursos) &&
    Array.isArray((data as BackupData).estudiantes)
  );
}
