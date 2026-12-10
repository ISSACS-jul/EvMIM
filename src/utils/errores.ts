/**
 * Helper único para extraer mensaje de un error, según el patrón fijo del proyecto
 * (definido en logger.ts). Evita `err: any` en cascada y garantiza que el mensaje
 * nunca sea undefined.
 */
export function obtenerMensajeError(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  if (error && typeof error === 'object' && 'message' in error) {
    const msg = error.message;
    return typeof msg === 'string' ? msg : String(msg);
  }
  return String(error);
}
