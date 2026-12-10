# 01. Cómo funciona la aplicación por dentro

Esta aplicación es un programa de escritorio construido con una arquitectura híbrida llamada **Tauri**. Funciona como si tuviera dos mitades que conversan entre sí:

## 1. La cara visible (Frontend: React + TypeScript)
* **Dónde vive:** Carpeta `src/`
* **Qué hace:** Es todo lo que ves, haces clic y escribes en la pantalla (la planilla, las pestañas de cada curso, las gráficas, los modales y los botones).
* **Por qué usa TypeScript (`.ts` / `.tsx`):** Es JavaScript con reglas estrictas. Obliga a definir qué forma tiene cada dato (por ejemplo, que una `Actividad` siempre tenga título, periodo y categoría) para evitar errores antes de abrir la app.

## 2. El motor de escritorio (Backend: Rust + Tauri)
* **Dónde vive:** Carpeta `src-tauri/src/`
* **Qué hace:** Es el programa nativo que abre la ventana en Linux o Windows, guarda archivos directamente en tu disco duro (como los Excel o respaldos JSON), levanta el mini servidor web local en red y consulta GitHub Releases para descargar actualizaciones automáticas.
* **Cómo se comunican:** Desde React se llama a funciones de Rust usando `invoke('nombre_del_comando')`. Por ejemplo, cuando presionas "Buscar actualizaciones", React le pide a `src-tauri/src/lib.rs` que consulte GitHub y devuelva el resultado.

## 3. Dónde se guardan tus datos
* Toda la información (años, cursos, asignaturas, estudiantes, calificaciones, recuperaciones) se guarda localmente en el almacenamiento del navegador integrado de Tauri (`localStorage`) a través de `src/services/db.ts`.
* No depende de internet ni de servidores externos para funcionar en el aula.
