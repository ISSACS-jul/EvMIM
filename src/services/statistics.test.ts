import { describe, expect, it } from 'vitest';
import { calcularBoxPlot, cuantil } from './statistics';

describe('cuantil', () => {
  it('devuelve el único valor para arreglos de un elemento', () => {
    expect(cuantil([5], 0.25)).toBe(5);
  });

  it('interpola entre valores (R-7)', () => {
    const ordenados = [1, 2, 3, 4];
    expect(cuantil(ordenados, 0.5)).toBe(2.5);
    expect(cuantil(ordenados, 0.25)).toBe(1.75);
  });
});

describe('calcularBoxPlot', () => {
  it('devuelve null para una entrada vacía', () => {
    expect(calcularBoxPlot([])).toBeNull();
  });

  it('calcula cuartiles y marca atípicos con la regla de Tukey', () => {
    const valores = [1, 2, 3, 4, 5, 6, 7, 8, 9, 100];
    const resumen = calcularBoxPlot(valores);
    expect(resumen).not.toBeNull();
    expect(resumen?.q1).toBe(3.25);
    expect(resumen?.mediana).toBe(5.5);
    expect(resumen?.q3).toBe(7.75);
    expect(resumen?.atipicos).toEqual([100]);
  });

  it('mantiene todos los valores dentro de los bigotes para datos simétricos', () => {
    const resumen = calcularBoxPlot([1, 2, 3, 4, 5]);
    expect(resumen?.atipicos).toEqual([]);
    expect(resumen?.mediana).toBe(3);
  });
});
