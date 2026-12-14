import { describe, it, expect } from 'vitest';
import {
  calcularMetricasGeneralesPeriodo,
  calcularMetricasPorActividad,
} from './analyticsGraficos';
import { Actividad, Calificacion, CategoriaEvaluacion, ConfiguracionSistema, Estudiante } from '../types';

const config: ConfiguracionSistema = {
  id: 1,
  minNota: 1.0,
  maxNota: 5.0,
  notaAprobatoria: 3.0,
  cantidadPeriodos: 4,
  pesosPeriodos: [25, 25, 25, 25],
  rangoBajoMax: 2.9,
  rangoBasicoMax: 3.9,
  rangoAltoMax: 4.5,
};

const estudiantes: Estudiante[] = [
  { id: 'e1', nombre: 'Ana', apellido: 'Gómez', codigo: '001', cursoIds: ['c1'] },
  { id: 'e2', nombre: 'Luis', apellido: 'Pérez', codigo: '002', cursoIds: ['c1'] },
  { id: 'e3', nombre: 'Sara', apellido: 'Díaz', codigo: '003', cursoIds: ['c1'] },
];

const categorias: CategoriaEvaluacion[] = [
  { id: 'cat1', nombre: 'Talleres', pesoPorcentaje: 40, color: '#38bdf8' },
  { id: 'cat2', nombre: 'Exámenes', pesoPorcentaje: 60, color: '#f59e0b' },
];

const actividades: Actividad[] = [
  { id: 'a1', cursoId: 'c1', categoriaId: 'cat1', titulo: 'Taller 1', descripcion: '', periodo: 1, fechaActividad: '2026-02-10', fechaCalificacion: '2026-02-10' },
  { id: 'a2', cursoId: 'c1', categoriaId: 'cat2', titulo: 'Parcial 1', descripcion: '', periodo: 1, fechaActividad: '2026-02-20', fechaCalificacion: '2026-02-20' },
];

const calificaciones: Calificacion[] = [
  { id: '1', actividadId: 'a1', estudianteId: 'e1', nota: 5.0 },
  { id: '2', actividadId: 'a2', estudianteId: 'e1', nota: 4.5 }, // Definitiva e1 = 4.7 (Superior)
  { id: '3', actividadId: 'a1', estudianteId: 'e2', nota: 3.0 },
  { id: '4', actividadId: 'a2', estudianteId: 'e2', nota: 3.0 }, // Definitiva e2 = 3.0 (Básico)
  { id: '5', actividadId: 'a1', estudianteId: 'e3', nota: 2.0 },
  { id: '6', actividadId: 'a2', estudianteId: 'e3', nota: 2.0 }, // Definitiva e3 = 2.0 (Bajo)
];

describe('analyticsGraficos', () => {
  it('calcula promedio ponderado general, tasa de aprobación y distribución de desempeño', () => {
    const res = calcularMetricasGeneralesPeriodo(
      estudiantes,
      actividades,
      categorias,
      calificaciones,
      config
    );

    expect(res.promedioGeneral).toBeCloseTo((4.7 + 3.0 + 2.0) / 3, 2);
    expect(res.aprobadosCount).toBe(2);
    expect(res.tasaAprobacion).toBe('66.7');
    expect(res.notaMaxima).toBe('5.0');
    expect(res.notaMinima).toBe('2.0');
    expect(res.rangos.map(r => r.value)).toEqual([1, 1, 1]); // Bajo, Básico, Superior
  });

  it('calcula mediana, máxima, mínima y promedio de una actividad específica', () => {
    const actMetrics = calcularMetricasPorActividad('a2', estudiantes, calificaciones);
    expect(actMetrics.mediana).toBe(3.0);
    expect(actMetrics.maxima).toBe(4.5);
    expect(actMetrics.minima).toBe(2.0);
    expect(actMetrics.calificados).toHaveLength(3);
  });
});
