import { describe, expect, it } from 'vitest';
import type { ConfiguracionSistema } from '../types';
import {
  acotarNota,
  obtenerEscalaNotas,
  obtenerNivelRendimiento,
  obtenerUmbralesRendimiento,
  promedio,
  promedioPonderado,
  redondearNota,
} from './scores';

const configuracionBase: ConfiguracionSistema = {
  id: 1,
  minNota: 0,
  maxNota: 5,
  notaAprobatoria: 3,
  cantidadPeriodos: 4,
  pesosPeriodos: [25, 25, 25, 25],
};

describe('redondearNota', () => {
  it('redondea a dos decimales', () => {
    expect(redondearNota(4.556)).toBe(4.56);
    expect(redondearNota(3)).toBe(3);
  });
});

describe('acotarNota', () => {
  it('acota dentro de la escala configurada', () => {
    const escala = obtenerEscalaNotas(configuracionBase);
    expect(acotarNota(6, escala)).toBe(5);
    expect(acotarNota(-1, escala)).toBe(0);
    expect(acotarNota(4.2, escala)).toBe(4.2);
  });
});

describe('promedioPonderado', () => {
  it('normaliza por el peso evaluado', () => {
    // 4.0 * 50% + 3.0 * 25% = 2.75 evaluado sobre 75% del peso -> 3.67
    expect(promedioPonderado(4.0 * 0.5 + 3.0 * 0.25, 75)).toBe(3.67);
  });

  it('devuelve null cuando no se evaluó peso', () => {
    expect(promedioPonderado(10, 0)).toBeNull();
    expect(promedioPonderado(10, -5)).toBeNull();
  });
});

describe('promedio', () => {
  it('devuelve null para una entrada vacía', () => {
    expect(promedio([])).toBeNull();
  });

  it('calcula la media aritmética', () => {
    expect(promedio([2, 4])).toBe(3);
  });
});

describe('obtenerUmbralesRendimiento', () => {
  it('deriva respaldos consistentes desde la nota aprobatoria', () => {
    const umbrales = obtenerUmbralesRendimiento(configuracionBase);
    expect(umbrales).toEqual({ maxBajo: 2.9, maxBasico: 3.9, maxAlto: 4.5 });
  });

  it('usa los umbrales configurados cuando existen', () => {
    const config = { ...configuracionBase, rangoBasicoMax: 4 };
    expect(obtenerUmbralesRendimiento(config).maxBasico).toBe(4);
  });
});

describe('obtenerNivelRendimiento', () => {
  it('clasifica con límites consistentes', () => {
    expect(obtenerNivelRendimiento(2.9, configuracionBase)).toBe('bajo');
    expect(obtenerNivelRendimiento(3, configuracionBase)).toBe('basico');
    expect(obtenerNivelRendimiento(4, configuracionBase)).toBe('alto');
    expect(obtenerNivelRendimiento(4.6, configuracionBase)).toBe('superior');
  });
});
