const DURACION_PULSACION_MS = 900;
const CLASE_MANTENIENDO = 'mim-manteniendo';
const PATRON_ACCION_BORRAR = /eliminar|borrar/i;
const EVENTOS_CANCELACION = ['pointerup', 'pointercancel', 'pointerleave'] as const;

export function esBotonEliminar(boton: HTMLButtonElement): boolean {
  const textoAccesible = `${boton.getAttribute('title') ?? ''}${boton.getAttribute('aria-label') ?? ''}`;
  if (PATRON_ACCION_BORRAR.test(textoAccesible)) {
    return true;
  }
  return Boolean(boton.querySelector('[class*="lucide-trash"]'));
}

function obtenerBotonEliminarDesdeEvento(evento: Event): HTMLButtonElement | null {
  const objetivo = evento.target;
  if (!(objetivo instanceof Element)) return null;
  const boton = objetivo.closest('button');
  if (!(boton instanceof HTMLButtonElement)) return null;
  return esBotonEliminar(boton) ? boton : null;
}

function manejarClick(evento: MouseEvent): void {
  if (evento.detail > 0 && obtenerBotonEliminarDesdeEvento(evento)) {
    evento.preventDefault();
    evento.stopImmediatePropagation();
  }
}

function manejarPointerDown(evento: PointerEvent): void {
  const boton = obtenerBotonEliminarDesdeEvento(evento);
  if (!boton || boton.disabled || evento.button !== 0) return;

  boton.classList.add(CLASE_MANTENIENDO);

  const limpiar = () => {
    clearTimeout(temporizador);
    boton.classList.remove(CLASE_MANTENIENDO);
    for (const nombreEvento of EVENTOS_CANCELACION) {
      boton.removeEventListener(nombreEvento, limpiar);
    }
  };

  const temporizador = window.setTimeout(() => {
    limpiar();
    boton.click();
  }, DURACION_PULSACION_MS);

  for (const nombreEvento of EVENTOS_CANCELACION) {
    boton.addEventListener(nombreEvento, limpiar);
  }
}

export function inicializarMantenerParaEliminar(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('click', manejarClick, true);
  window.addEventListener('pointerdown', manejarPointerDown, true);
}
