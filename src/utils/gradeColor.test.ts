import { describe, expect, it } from 'vitest';
import type { ConfiguracionSistema } from '../types';
import { getGradeStyle } from './gradeColor';

const config: ConfiguracionSistema = {
  id: 1,
  minNota: 0,
  maxNota: 5,
  notaAprobatoria: 3,
  cantidadPeriodos: 4,
  pesosPeriodos: [25, 25, 25, 25],
};

describe('getGradeStyle', () => {
  it('uses the neutral style for unset scores', () => {
    expect(getGradeStyle(0, config, 'text')).toBe('text-slate-500');
  });

  it('marks low scores as failing', () => {
    expect(getGradeStyle(2, config, 'badge')).toContain('rose');
  });

  it('marks basic (near passing) scores as risk', () => {
    expect(getGradeStyle(3.2, config, 'badge')).toContain('amber');
  });

  it('marks passing scores as success', () => {
    expect(getGradeStyle(4.2, config, 'badge')).toContain('emerald');
  });
});
