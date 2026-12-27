import { describe, expect, it } from 'vitest';
import { esBotonEliminar } from './mantenerParaEliminar';

function crearBotonSimulado(props: {
  title?: string;
  ariaLabel?: string;
  tieneIconoBasura?: boolean;
}): HTMLButtonElement {
  return {
    getAttribute(nombre: string) {
      if (nombre === 'title') return props.title ?? null;
      if (nombre === 'aria-label') return props.ariaLabel ?? null;
      return null;
    },
    querySelector(selector: string) {
      if (selector === '[class*="lucide-trash"]' && props.tieneIconoBasura) {
        return {};
      }
      return null;
    },
  } as unknown as HTMLButtonElement;
}

describe('esBotonEliminar', () => {
  it('detecta botones cuyo title contiene eliminar o borrar', () => {
    expect(esBotonEliminar(crearBotonSimulado({ title: 'Eliminar curso' }))).toBe(true);
    expect(esBotonEliminar(crearBotonSimulado({ title: 'Borrar nota' }))).toBe(true);
  });

  it('detecta botones cuyo aria-label contiene eliminar o borrar', () => {
    expect(esBotonEliminar(crearBotonSimulado({ ariaLabel: 'Eliminar estudiante' }))).toBe(true);
  });

  it('detecta botones que contienen un ícono lucide-trash', () => {
    expect(esBotonEliminar(crearBotonSimulado({ tieneIconoBasura: true }))).toBe(true);
  });

  it('no marca botones normales', () => {
    expect(esBotonEliminar(crearBotonSimulado({ title: 'Editar curso' }))).toBe(false);
    expect(esBotonEliminar(crearBotonSimulado({}))).toBe(false);
  });
});
