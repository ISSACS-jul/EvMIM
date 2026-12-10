import { invoke } from '@tauri-apps/api/core';
import { registrarError } from './logger';
import {
  STORAGE_KEYS,
  CLAVES_RAW,
  CLAVE_ACTUALIZADO,
  obtenerClavesSincronizacion,
} from './storageKeys';

export interface InstantaneaBaseDatos {
  [key: string]: unknown;
}

const DEBOUNCE_SINCRONIZACION_MS = 120;
const CONJUNTO_CLAVES_RAW = new Set<string>(CLAVES_RAW);

const cacheMemoria = new Map<string, unknown>();
let indiceCalificacionesPorActividad: Map<string, unknown[]> | null = null;
let modoServidorWeb = false;
let timerSincronizacion: ReturnType<typeof setTimeout> | null = null;

function parsearJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function construirInstantanea(): InstantaneaBaseDatos {
  const snapshot: InstantaneaBaseDatos = {
    [CLAVE_ACTUALIZADO]: Number(localStorage.getItem(CLAVE_ACTUALIZADO) || Date.now()),
  };
  for (const key of obtenerClavesSincronizacion()) {
    const raw = localStorage.getItem(key);
    if (raw === null) continue;
    const parsed = parsearJson(raw);
    snapshot[key] = parsed ?? raw;
  }
  return snapshot;
}

function aplicarInstantanea(snapshot: InstantaneaBaseDatos): void {
  const validKeys = new Set<string>(obtenerClavesSincronizacion());
  for (const [key, value] of Object.entries(snapshot)) {
    if (key === CLAVE_ACTUALIZADO) {
      localStorage.setItem(CLAVE_ACTUALIZADO, String(value));
      continue;
    }
    if (!validKeys.has(key)) continue;
    if (CONJUNTO_CLAVES_RAW.has(key) && typeof value === 'string') {
      localStorage.setItem(key, value);
    } else {
      localStorage.setItem(key, JSON.stringify(value));
      cacheMemoria.set(key, value);
    }
  }
  indiceCalificacionesPorActividad = null;
}

async function sincronizarArchivo(): Promise<void> {
  try {
    const json = JSON.stringify(construirInstantanea());
    if (esEntornoTauri()) {
      await invoke('guardar_db_archivo', { json });
    } else {
      await fetch('/api/storage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: json,
      });
    }
  } catch (error) {
    // Data stays in localStorage; a later write retries the sync.
    registrarError('storage.syncToFile', error);
  }
}

function programarSincronizacionArchivo(): void {
  if (!esEntornoTauri() && !modoServidorWeb) return;
  if (timerSincronizacion) clearTimeout(timerSincronizacion);
  timerSincronizacion = setTimeout(() => void sincronizarArchivo(), DEBOUNCE_SINCRONIZACION_MS);
}

export function esEntornoTauri(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export function esModoServidorWeb(): boolean {
  return modoServidorWeb;
}

function localTieneDatos(): boolean {
  return Object.values(STORAGE_KEYS).some((key) => localStorage.getItem(key) !== null);
}

function instantaneaTieneDatos(snapshot: InstantaneaBaseDatos): boolean {
  return Object.keys(snapshot).some((key) => key !== CLAVE_ACTUALIZADO);
}

function debePreferirArchivo(
  fileHasData: boolean,
  localHasData: boolean,
  fileUpdatedAt: number,
  localUpdatedAt: number
): boolean {
  return fileHasData && (!localHasData || fileUpdatedAt > localUpdatedAt);
}

function debePreferirLocal(
  localHasData: boolean,
  fileHasData: boolean,
  localUpdatedAt: number,
  fileUpdatedAt: number
): boolean {
  return localHasData && (!fileHasData || localUpdatedAt > fileUpdatedAt);
}

async function inicializarDesdeTauri(): Promise<void> {
  const raw = await invoke<string>('leer_db_archivo');
  const snapshot: InstantaneaBaseDatos = (JSON.parse(raw || '{}') || {}) as InstantaneaBaseDatos;
  const fileUpdatedAt = Number(snapshot[CLAVE_ACTUALIZADO] ?? 0);
  const localUpdatedAt = Number(localStorage.getItem(CLAVE_ACTUALIZADO) || 0);
  const fileHasData = instantaneaTieneDatos(snapshot);
  const localHasData = localTieneDatos();

  if (debePreferirArchivo(fileHasData, localHasData, fileUpdatedAt, localUpdatedAt)) {
    aplicarInstantanea(snapshot);
    return;
  }
  if (debePreferirLocal(localHasData, fileHasData, localUpdatedAt, fileUpdatedAt)) {
    await invoke('guardar_db_archivo', { json: JSON.stringify(construirInstantanea()) });
  }
}

async function inicializarDesdeServidor(): Promise<void> {
  const response = await fetch('/api/storage');
  if (!response.ok) return;
  modoServidorWeb = true;
  const snapshot = (await response.json()) as InstantaneaBaseDatos;
  if (instantaneaTieneDatos(snapshot)) aplicarInstantanea(snapshot);
}

export async function inicializarAlmacenamiento(): Promise<void> {
  try {
    if (esEntornoTauri()) {
      await inicializarDesdeTauri();
      return;
    }
    if (typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
      await inicializarDesdeServidor();
    }
  } catch (error) {
    // localStorage alone remains usable; report instead of failing silently.
    registrarError('storage.initialize', error);
  }
}

export function leerColeccion<T>(key: string, fallback: T): T {
  if (cacheMemoria.has(key)) return cacheMemoria.get(key) as T;
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  const parsed = parsearJson(raw);
  if (parsed === null || parsed === undefined) return fallback;
  cacheMemoria.set(key, parsed);
  return parsed as T;
}

export function escribirColeccion<T>(key: string, value: T): void {
  cacheMemoria.set(key, value);
  if (key === STORAGE_KEYS.CALIFICACIONES) indiceCalificacionesPorActividad = null;
  localStorage.setItem(key, JSON.stringify(value));
  localStorage.setItem(CLAVE_ACTUALIZADO, String(Date.now()));
  programarSincronizacionArchivo();
}

export function obtenerCalificacionesCacheadasPorActividad<T>(): Map<string, T[]> | null {
  return indiceCalificacionesPorActividad as Map<string, T[]> | null;
}

export function establecerCalificacionesCacheadasPorActividad<T>(index: Map<string, T[]>): void {
  indiceCalificacionesPorActividad = index;
}
