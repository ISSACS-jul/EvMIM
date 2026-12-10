/**
 * Registro central de errores. Cada catch del app informa por aquí para que
 * los fallos nunca se traguen en silencio (patrón de manejo de errores del proyecto).
 */
export function registrarError(context: string, error: unknown): void {
  const detail = error instanceof Error ? error.message : String(error);
  console.error(`[${context}] ${detail}`, error);
}
