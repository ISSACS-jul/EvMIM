export interface MapasFusion {
  anios: Map<string, string>;
  categorias: Map<string, string>;
  cursos: Map<string, string>;
  asignaturas: Map<string, string>;
}

export function normalizarTexto(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function firmaNombre(estudiante: { nombre: string; apellido: string }): string {
  return normalizarTexto(`${estudiante.apellido} ${estudiante.nombre}`);
}

export function firmaPalabras(estudiante: { nombre: string; apellido: string }): string {
  return normalizarTexto(`${estudiante.apellido} ${estudiante.nombre}`).split(' ').sort().join(' ');
}
