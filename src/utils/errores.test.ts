import { describe, expect, it } from 'vitest';
import { obtenerMensajeError } from './errores';

describe('obtenerMensajeError', () => {
  it('debe retornar el mensaje de un Error', () => {
    const error = new Error('Something went wrong');
    expect(obtenerMensajeError(error)).toBe('Something went wrong');
  });

  it('debe retornar el string si se pasa un string', () => {
    expect(obtenerMensajeError('Error personalizado')).toBe('Error personalizado');
  });

  it('debe retornar String(error) para null/undefined', () => {
    expect(obtenerMensajeError(null)).toBe('null');
    expect(obtenerMensajeError(undefined)).toBe('undefined');
  });
});