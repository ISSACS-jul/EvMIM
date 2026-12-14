import { describe, it, expect } from 'vitest';
import {
  calcularTotalPreguntasEvaluadas,
  obtenerAciertosEstudiante,
  calcularAciertosReferencia,
  calcularNotaEstudianteProfunda,
  analizarPreguntasGrupo,
} from './evaluadorProfundoCalculo';
import { ConfiguracionSistema, Estudiante } from '../types';

const configBase: ConfiguracionSistema = {
  id: 1,
  minNota: 1.0,
  maxNota: 5.0,
  notaAprobatoria: 3.0,
  cantidadPeriodos: 4,
  pesosPeriodos: [25, 25, 25, 25],
};

const estudiantesMock: Estudiante[] = [
  { id: 'e1', nombre: 'Ana', apellido: 'Gómez', codigo: '001', cursoIds: ['c1'] },
  { id: 'e2', nombre: 'Luis', apellido: 'Pérez', codigo: '002', cursoIds: ['c1'] },
];

describe('evaluadorProfundoCalculo', () => {
  it('descuenta preguntas anuladas dentro del rango original', () => {
    expect(calcularTotalPreguntasEvaluadas(20, [3, 15, 25])).toBe(18);
    expect(calcularTotalPreguntasEvaluadas(2, [1, 2])).toBe(1); // mínimo 1
  });

  it('calcula nota lineal por aciertos y aplica bonificación sin pasar el máximo', () => {
    const params = {
      modo: 'aciertos' as const,
      totalPreguntasOriginal: 20,
      preguntasExcluidas: [],
      normalizacionActiva: false,
      estudianteReferenciaId: 'auto',
      bonificacionPuntos: 0.5,
      criteriosRubrica: [],
      aciertosPorEstudiante: { e1: 10, e2: 20 },
      respuestasPorPregunta: {},
      notasRubrica: {},
      config: configBase,
    };

    // 10/20 en escala 1..5 = 3.0 + 0.5 bono = 3.5
    expect(calcularNotaEstudianteProfunda('e1', 20, params)).toBe(3.5);
    // 20/20 = 5.0 + 0.5 bono -> tope 5.0
    expect(calcularNotaEstudianteProfunda('e2', 20, params)).toBe(5.0);
  });

  it('normaliza notas tomando al mejor estudiante del grupo como referencia (curva)', () => {
    const params = {
      modo: 'aciertos' as const,
      totalPreguntasOriginal: 20,
      preguntasExcluidas: [],
      normalizacionActiva: true,
      estudianteReferenciaId: 'auto',
      bonificacionPuntos: 0,
      criteriosRubrica: [],
      aciertosPorEstudiante: { e1: 16, e2: 8 },
      respuestasPorPregunta: {},
      notasRubrica: {},
      config: configBase,
    };

    const ref = calcularAciertosReferencia(estudiantesMock, params);
    expect(ref).toBe(16);
    expect(calcularNotaEstudianteProfunda('e1', ref, params)).toBe(5.0);
    expect(calcularNotaEstudianteProfunda('e2', ref, params)).toBe(3.0);
  });

  it('calcula nota ponderada en modo rúbrica y analiza porcentaje de acierto por pregunta', () => {
    const paramsRubrica = {
      modo: 'rubrica' as const,
      totalPreguntasOriginal: 10,
      preguntasExcluidas: [],
      normalizacionActiva: false,
      estudianteReferenciaId: 'auto',
      bonificacionPuntos: 0,
      criteriosRubrica: [
        { id: 'c1', nombre: 'Orden', pesoPorcentaje: 40 },
        { id: 'c2', nombre: 'Contenido', pesoPorcentaje: 60 },
      ],
      aciertosPorEstudiante: {},
      respuestasPorPregunta: {},
      notasRubrica: { e1: { c1: 5.0, c2: 3.0 } },
      config: configBase,
    };

    // 5.0*0.4 + 3.0*0.6 = 2.0 + 1.8 = 3.8
    expect(calcularNotaEstudianteProfunda('e1', 10, paramsRubrica)).toBe(3.8);

    const analisis = analizarPreguntasGrupo(
      estudiantesMock,
      2,
      { e1: { 1: true, 2: false }, e2: { 1: true, 2: true } },
      [2]
    );
    expect(analisis[0]).toMatchObject({ numero: 1, aciertos: 2, porcentaje: 100, excluida: false });
    expect(analisis[1]).toMatchObject({ numero: 2, aciertos: 1, porcentaje: 50, excluida: true });
    expect(
      obtenerAciertosEstudiante('e2', {
        modo: 'preguntas',
        totalPreguntasOriginal: 2,
        preguntasExcluidas: [2],
        aciertosPorEstudiante: {},
        respuestasPorPregunta: { e2: { 1: true, 2: true } },
      })
    ).toBe(1);
  });
});
