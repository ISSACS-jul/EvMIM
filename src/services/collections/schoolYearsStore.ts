import type { AnioLectivo } from '../../types';
import { leerColeccion, escribirColeccion } from '../storage';
import { STORAGE_KEYS } from '../storageKeys';
import { eliminarCurso, obtenerCursos } from './coursesStore';

export function obtenerAnios(): AnioLectivo[] {
  return leerColeccion<AnioLectivo[]>(STORAGE_KEYS.ANIOS, []);
}

export function agregarAnio(nombre: string): AnioLectivo {
  const anios = obtenerAnios();
  const nuevoAnio: AnioLectivo = { id: 'anio_' + Date.now(), nombre };
  anios.push(nuevoAnio);
  escribirColeccion(STORAGE_KEYS.ANIOS, anios);
  return nuevoAnio;
}

export function actualizarAnio(id: string, nombre: string): void {
  const anios = obtenerAnios().map((anio) =>
    anio.id === id ? { ...anio, nombre } : anio
  );
  escribirColeccion(STORAGE_KEYS.ANIOS, anios);
}

export function eliminarAnio(id: string): void {
  const restantes = obtenerAnios().filter((anio) => anio.id !== id);
  escribirColeccion(STORAGE_KEYS.ANIOS, restantes);
  for (const curso of obtenerCursos(id)) {
    eliminarCurso(curso.id);
  }
}
