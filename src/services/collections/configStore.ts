import type { ConfiguracionSistema, CategoriaEvaluacion } from '../../types';
import { leerColeccion, escribirColeccion } from '../storage';
import { STORAGE_KEYS } from '../storageKeys';

// Valores por defecto para el primer arranque. Los ids de categoría son datos:
// renombrarlos dejaría huérfanas las instalaciones existentes, así que se mantienen.
const CONFIGURACION_POR_DEFECTO: ConfiguracionSistema = {
  id: 1,
  minNota: 0.0,
  maxNota: 5.0,
  notaAprobatoria: 3.0,
  cantidadPeriodos: 4,
  pesosPeriodos: [25, 25, 25, 25],
  rangoBajoMax: 2.9,
  rangoBasicoMax: 3.9,
  rangoAltoMax: 4.5,
  temaVisual: 'orquidea',
  escalaUI: 1,
};

const CATEGORIAS_POR_DEFECTO: CategoriaEvaluacion[] = [
  { id: 'cat_clase', nombre: 'Trabajo en clase', pesoPorcentaje: 20, color: '#3b82f6' },
  { id: 'cat_tareas', nombre: 'Tareas', pesoPorcentaje: 15, color: '#10b981' },
  { id: 'cat_quices', nombre: 'Quices', pesoPorcentaje: 25, color: '#f59e0b' },
  { id: 'cat_auto', nombre: 'Autoevaluación', pesoPorcentaje: 10, color: '#8b5cf6' },
  { id: 'cat_final', nombre: 'Evaluación final', pesoPorcentaje: 30, color: '#ef4444' },
];

export function obtenerConfiguracion(): ConfiguracionSistema {
  return leerColeccion<ConfiguracionSistema>(
    STORAGE_KEYS.CONFIGURACION,
    CONFIGURACION_POR_DEFECTO
  );
}

export function guardarConfiguracion(configuracion: ConfiguracionSistema): void {
  escribirColeccion(STORAGE_KEYS.CONFIGURACION, configuracion);
}

export function obtenerCategorias(): CategoriaEvaluacion[] {
  return leerColeccion<CategoriaEvaluacion[]>(
    STORAGE_KEYS.CATEGORIAS,
    CATEGORIAS_POR_DEFECTO
  );
}

export function guardarCategorias(categorias: CategoriaEvaluacion[]): void {
  escribirColeccion(STORAGE_KEYS.CATEGORIAS, categorias);
}
