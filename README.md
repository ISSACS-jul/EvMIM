# EvMIM — Evaluador Académico

Aplicación de escritorio para gestión de calificaciones, planillas por periodos, análisis estadístico, evaluaciones por aciertos/rúbricas y seguimiento de recuperaciones académicas.

## Documentación del proyecto

Si quieres entender cómo está organizada la aplicación y qué hace cada archivo sin entrar en tecnicismos innecesarios, consulta las guías en la carpeta `docs/`:

1. **[01. Cómo funciona la aplicación](docs/01-COMO-FUNCIONA-LA-APP.md)** — Visión general de cómo conviven la interfaz (React/TypeScript) y el motor de escritorio (Rust/Tauri).
2. **[02. Mapa de carpetas y archivos](docs/02-MAPA-DE-ARCHIVOS.md)** — Inventario comentado de cada pantalla, modal, pestaña y servicio de cálculo.
3. **[03. Flujo de datos](docs/03-FLUJO-DE-DATOS.md)** — Cómo viaja una calificación desde que la escribes hasta las definitivas, gráficas y exportaciones a Excel.
4. **[04. Diccionario básico de código](docs/04-DICCIONARIO-DE-LENGUAJES.md)** — Qué significan las extensiones (`.tsx`, `.ts`, `.rs`), conceptos clave y comandos útiles de terminal.

## Comandos principales

```bash
# Ejecutar pruebas automáticas de fórmulas y lógica
npm test

# Verificar integridad de tipos TypeScript
npx tsc --noEmit

# Iniciar entorno de desarrollo web
npm run dev
```
