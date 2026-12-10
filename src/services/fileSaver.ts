import { invoke } from '@tauri-apps/api/core';
import { save } from '@tauri-apps/plugin-dialog';
import { obtenerMensajeError } from '../utils/errores';

interface FlujoEscritura {
  write(data: Uint8Array): Promise<void>;
  close(): Promise<void>;
}

interface ManejadorArchivo {
  createWritable(): Promise<FlujoEscritura>;
}

interface OpcionesSelector {
  suggestedName?: string;
  types?: { description: string; accept: Record<string, string[]> }[];
}

interface VentanaConSelector extends Window {
  showSaveFilePicker?: (opciones: OpcionesSelector) => Promise<ManejadorArchivo>;
}

async function aUint8Array(data: Uint8Array | ArrayBuffer | Blob | string): Promise<Uint8Array> {
  if (data instanceof Uint8Array) return data;
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  if (data instanceof Blob) {
    const buf = await data.arrayBuffer();
    return new Uint8Array(buf);
  }
  return new TextEncoder().encode(data);
}

async function guardarEnTauri(
  bytes: Uint8Array,
  nombreSugerido: string,
  extension: string,
  filtroNombre: string
): Promise<boolean> {
  const selectedPath = await save({
    defaultPath: nombreSugerido,
    filters: [{ name: filtroNombre, extensions: [extension] }],
  });
  if (!selectedPath) return false;

  const finalPath = selectedPath.toLowerCase().endsWith(`.${extension.toLowerCase()}`)
    ? selectedPath
    : `${selectedPath}.${extension}`;

  await invoke('escribir_archivo_binario', { path: finalPath, bytes: Array.from(bytes) });
  return true;
}

async function guardarConSelector(
  win: VentanaConSelector,
  bytes: Uint8Array,
  nombreSugerido: string,
  extension: string,
  filtroNombre: string
): Promise<boolean> {
  if (!win.showSaveFilePicker) return false;
  try {
    const handle = await win.showSaveFilePicker({
      suggestedName: nombreSugerido,
      types: [
        {
          description: filtroNombre,
          accept: { 'application/octet-stream': [`.${extension}`] },
        },
      ],
    });
    const writable = await handle.createWritable();
    await writable.write(bytes);
    await writable.close();
    return true;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') return false;
    console.error('Error al guardar archivo:', obtenerMensajeError(err));
    return false;
  }
}

function descargarClasico(data: unknown, bytes: Uint8Array, nombreSugerido: string): void {
  const blob = data instanceof Blob ? data : new Blob([new Uint8Array(bytes)]);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreSugerido;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Abre un diálogo nativo "Guardar como" para que el usuario elija la carpeta y el nombre
 * del archivo tanto en Tauri (Linux AppImage / Windows / macOS) como en navegadores modernos.
 * Retorna `true` si el archivo se guardó o `false` si el usuario canceló.
 */
export async function guardarArchivoConDialogo(
  data: Uint8Array | ArrayBuffer | Blob | string,
  nombreSugerido: string,
  extension: string,
  filtroNombre: string
): Promise<boolean> {
  const bytes = await aUint8Array(data);
  const esTauri = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  if (esTauri) return guardarEnTauri(bytes, nombreSugerido, extension, filtroNombre);

  const win = window as VentanaConSelector;
  const guardado = await guardarConSelector(win, bytes, nombreSugerido, extension, filtroNombre);
  if (guardado || typeof win.showSaveFilePicker === 'function') return guardado;

  descargarClasico(data, bytes, nombreSugerido);
  return true;
}
