import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  calcularPromedioAnual,
  calcularNotaNecesariaParaAnio,
  notaAprobada,
} from './analyticsPeriodo';
import * as configStore from './collections/configStore';
import * as activitiesStore from './collections/activitiesStore';
import * as scoresStore from './collections/scoresStore';
import * as recoveriesStore from './collections/recoveriesStore';

vi.mock('./collections/configStore', () => ({
  obtenerConfiguracion: vi.fn(),
  obtenerCategorias: vi.fn(),
}));

vi.mock('./collections/activitiesStore', () => ({
  obtenerActividades: vi.fn(),
}));

vi.mock('./collections/scoresStore', () => ({
  obtenerCalificaciones: vi.fn(),
}));

vi.mock('./collections/recoveriesStore', () => ({
  obtenerRecuperacion: vi.fn(),
}));

const configMock = {
  id: 1,
  minNota: 1.0,
  maxNota: 5.0,
  notaAprobatoria: 3.0,
  cantidadPeriodos: 4,
  pesosPeriodos: [25, 25, 25, 25],
};

const categoriasMock = [
  { id: 'cat1', nombre: 'Talleres', pesoPorcentaje: 40, color: '#38bdf8' },
  { id: 'cat2', nombre: 'Exámenes', pesoPorcentaje: 60, color: '#f59e0b' },
];

const actividadesMock = [
  { id: 'a1', cursoId: 'asig1', categoriaId: 'cat1', titulo: 'T1', descripcion: '', periodo: 1, fechaActividad: '2026-02-01', fechaCalificacion: '2026-02-01' },
  { id: 'a2', cursoId: 'asig1', categoriaId: 'cat2', titulo: 'E1', descripcion: '', periodo: 1, fechaActividad: '2026-02-10', fechaCalificacion: '2026-02-10' },
  { id: 'a3', cursoId: 'asig1', categoriaId: 'cat1', titulo: 'T2', descripcion: '', periodo: 2, fechaActividad: '2026-04-01', fechaCalificacion: '2026-04-01' },
  { id: 'a4', cursoId: 'asig1', categoriaId: 'cat1', titulo: 'T3', descripcion: '', periodo: 3, fechaActividad: '2026-07-01', fechaCalificacion: '2026-07-01' },
];

describe('analyticsPeriodo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(configStore.obtenerConfiguracion).mockReturnValue(configMock);
    vi.mocked(configStore.obtenerCategorias).mockReturnValue(categoriasMock);
    vi.mocked(activitiesStore.obtenerActividades).mockReturnValue(actividadesMock);
    vi.mocked(recoveriesStore.obtenerRecuperacion).mockReturnValue(null);
  });

  it('valida notaAprobada solo cuando presenta y aprueba con nota válida', () => {
    expect(notaAprobada(undefined)).toBeNull();
    expect(notaAprobada({ presenta: false, aprobo: true, nota: 3.5 })).toBeNull();
    expect(notaAprobada({ presenta: true, aprobo: false, nota: 3.5 })).toBeNull();
    expect(notaAprobada({ presenta: true, aprobo: true, nota: 3.25 })).toBe(3.25);
  });

  it('calcula promedio anual asumiendo minNota en períodos sin calificaciones', () => {
    vi.mocked(scoresStore.obtenerCalificaciones).mockImplementation((actId?: string) => {
      if (actId === 'a1') return [{ id: '1', actividadId: 'a1', estudianteId: 'e1', nota: 4.0 }];
      if (actId === 'a2') return [{ id: '2', actividadId: 'a2', estudianteId: 'e1', nota: 4.0 }];
      if (actId === 'a3') return [{ id: '3', actividadId: 'a3', estudianteId: 'e1', nota: 3.2 }];
      return [];
    });

    // P1 = 4.0, P2 = 3.2, P3 = 1.0 (vacío), P4 = 1.0 (vacío) -> (4.0 + 3.2 + 1.0 + 1.0) * 0.25 = 2.3
    expect(calcularPromedioAnual('e1', 'asig1')).toBe(2.3);
  });

  it('reemplaza la nota del período cuando tiene Plan de Mejora aprobado y lo ignora si reprobó', () => {
    vi.mocked(scoresStore.obtenerCalificaciones).mockImplementation((actId?: string) => {
      if (actId === 'a1') return [{ id: '1', actividadId: 'a1', estudianteId: 'e1', nota: 2.0 }];
      if (actId === 'a3') return [{ id: '2', actividadId: 'a3', estudianteId: 'e1', nota: 3.2 }];
      return [];
    });

    // Plan de mejora aprobado en P1 con 3.0 -> (3.0 + 3.2 + 1.0 + 1.0) * 0.25 = 2.05 -> 2.1
    vi.mocked(recoveriesStore.obtenerRecuperacion).mockReturnValue({
      id: 'rec1',
      estudianteId: 'e1',
      objetivoId: 'asig1',
      planesMejora: {
        1: { presenta: true, aprobo: true, nota: 3.0 },
      },
    });
    expect(calcularPromedioAnual('e1', 'asig1')).toBe(2.05);

    // Plan de mejora no aprobado conserva el 2.0 original -> (2.0 + 3.2 + 1.0 + 1.0) * 0.25 = 1.8
    vi.mocked(recoveriesStore.obtenerRecuperacion).mockReturnValue({
      id: 'rec1',
      estudianteId: 'e1',
      objetivoId: 'asig1',
      planesMejora: {
        1: { presenta: true, aprobo: false, nota: 3.0 },
      },
    });
    expect(calcularPromedioAnual('e1', 'asig1')).toBe(1.8);
  });

  it('prioriza la habilitación anual aprobada por encima de todos los períodos', () => {
    vi.mocked(scoresStore.obtenerCalificaciones).mockReturnValue([]);
    vi.mocked(recoveriesStore.obtenerRecuperacion).mockReturnValue({
      id: 'rec1',
      estudianteId: 'e1',
      objetivoId: 'asig1',
      planesMejora: {},
      habilitacion: { presenta: true, aprobo: true, nota: 3.0 },
    });

    expect(calcularPromedioAnual('e1', 'asig1')).toBe(3.0);
  });

  it('calcula la nota necesaria en el último período para aprobar el año', () => {
    vi.mocked(scoresStore.obtenerCalificaciones).mockImplementation((actId?: string) => {
      if (actId === 'a1' || actId === 'a3' || actId === 'a4') {
        return [{ id: actId, actividadId: actId, estudianteId: 'e1', nota: 3.0 }];
      }
      return [];
    });

    // Antes del último período retorna null
    expect(calcularNotaNecesariaParaAnio('e1', 'asig1', 3)).toBeNull();

    // Con 3.0 en P1, P2 y P3 (25% c/u), necesita 3.0 en P4 para llegar a 3.0
    expect(calcularNotaNecesariaParaAnio('e1', 'asig1', 4)).toEqual({
      notaNecesariaAnio: 3.0,
      yaAproboAnio: false,
    });

    // Si ya acumuló suficiente (4.5 en P1, P2 y P3 -> 3.375), ya aprobó el año
    vi.mocked(scoresStore.obtenerCalificaciones).mockImplementation((actId?: string) => {
      if (actId === 'a1' || actId === 'a3' || actId === 'a4') {
        return [{ id: actId, actividadId: actId, estudianteId: 'e1', nota: 4.5 }];
      }
      return [];
    });

    expect(calcularNotaNecesariaParaAnio('e1', 'asig1', 4)).toEqual({
      notaNecesariaAnio: 1.0,
      yaAproboAnio: true,
    });
  });
});
