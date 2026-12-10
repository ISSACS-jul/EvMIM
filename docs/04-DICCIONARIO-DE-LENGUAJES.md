# 04. Diccionario básico para entender el código

No necesitas saber programar para leer los archivos del proyecto si tienes presentes estas 6 ideas:

## Extensiones de archivo
* **`.tsx` (TypeScript + XML/HTML):** Archivo que contiene interfaz visual (botones, tablas, textos). Siempre devuelve etiquetas parecidas a HTML (`<div>`, `<button>`) estilizadas con clases de **Tailwind CSS** (por ejemplo `bg-slate-800 text-white`).
* **`.ts` (TypeScript puro):** Archivo de lógica, cálculos o almacenamiento. No tiene botones ni colores; solo recibe datos y devuelve resultados.
* **`.test.ts`:** Archivo de pruebas automáticas. Contiene casos de ejemplo para verificar que las fórmulas matemáticas no se hayan dañado.
* **`.rs` (Rust):** Código nativo del sistema operativo dentro de `src-tauri/src/`.

## Conceptos que verás dentro de los archivos
* **Componente (`export const Nombre = ...`)**: Un bloque visual independiente (un modal, una pestaña, una tarjeta).
* **Props (`interface NombreProps`)**: Los "parámetros" o datos que un componente padre le entrega a un componente hijo para que sepa qué mostrar (por ejemplo, `curso`, `periodo` o `onClose`).
* **Estado (`useState`)**: La memoria temporal de una pantalla mientras está abierta (por ejemplo, qué pestaña está activa o qué texto estás escribiendo en un campo antes de darle a "Guardar").
* **Efecto (`useEffect`)**: Una acción automática que se dispara cuando cambia algún dato (por ejemplo, recargar las notas cuando cambias de Periodo 1 a Periodo 2).
* **Memorización (`useMemo`)**: Un atajo de rendimiento para que los cálculos pesados (como las estadísticas de todo un grupo) solo se recalculen si cambiaron las notas, y no cada vez que mueves el mouse.

## Comandos útiles en la terminal
* `npm run dev`: Abre la aplicación en modo desarrollo para probar cambios al instante.
* `npm test`: Ejecuta los 37 tests automáticos y verifica en menos de 1 segundo que todas las fórmulas estén bien.
* `npx tsc --noEmit`: Revisa que no haya errores de tipos o variables mal escritas en todo el proyecto.
* `git status`: Muestra qué archivos has modificado desde el último guardado.
