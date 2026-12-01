import { invoke } from '@tauri-apps/api/core';
import {
  ConfiguracionSistema,
  CategoriaEvaluacion,
  AnioLectivo,
  Curso,
  Asignatura,
  Estudiante,
  Actividad,
  Calificacion,
  ResumenEstudiante,
  ExpedienteEstudiante,
  HistorialAnioEstudiante,
  ResumenMateriaHistorial,
  EvaluacionProfundaDetalle,
  BackupData,
  RecuperacionAcademica,
  PlanMejoraPeriodo,
  HabilitacionAnual,
} from '../types';

const STORAGE_KEYS = {
  CONFIG: 'evaluador_config',
  CATEGORIAS: 'evaluador_categorias',
  ANIOS: 'evaluador_anios',
  CURSOS: 'evaluador_cursos',
  ASIGNATURAS: 'evaluador_asignaturas',
  ESTUDIANTES: 'evaluador_estudiantes',
  ACTIVIDADES: 'evaluador_actividades',
  CALIFICACIONES: 'evaluador_calificaciones',
  EVALUACIONES_PROFUNDAS: 'evaluador_evaluaciones_profundas',
  RECUPERACIONES: 'evaluador_recuperaciones',
};

// Datos iniciales por defecto si está vacío
const DEFAULT_CONFIG: ConfiguracionSistema = {
  id: 1,
  minNota: 0.0,
  maxNota: 5.0,
  notaAprobatoria: 3.0,
  periodosCount: 4,
  pesosPeriodos: [25, 25, 25, 25],
  rangoBajoMax: 2.9,
  rangoBasicoMax: 3.9,
  rangoAltoMax: 4.5,
  temaVisual: 'orquidea',
  escalaUI: 1,
};

const DEFAULT_CATEGORIAS: CategoriaEvaluacion[] = [
  { id: 'cat_clase', nombre: 'Trabajo en clase', pesoPorcentaje: 20, color: '#3b82f6' },
  { id: 'cat_tareas', nombre: 'Tareas', pesoPorcentaje: 15, color: '#10b981' },
  { id: 'cat_quices', nombre: 'Quices', pesoPorcentaje: 25, color: '#f59e0b' },
  { id: 'cat_auto', nombre: 'Autoevaluación', pesoPorcentaje: 10, color: '#8b5cf6' },
  { id: 'cat_final', nombre: 'Evaluación final', pesoPorcentaje: 30, color: '#ef4444' },
];

export class DatabaseService {
  private static memoryCache = new Map<string, any>();
  private static califsByActCache: Map<string, Calificacion[]> | null = null;
  private static webServerMode = false;
  private static syncTimeout: ReturnType<typeof setTimeout> | null = null;

  private static isTauriEnv(): boolean {
    return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
  }

  private static construirSnapshot(): Record<string, any> {
    const snap: Record<string, any> = {
      _updatedAt: Number(localStorage.getItem('evaluador_updated_at') || Date.now()),
    };
    const keys = [
      ...Object.values(STORAGE_KEYS),
      'evaluador_tema_visual',
      'evaluador_ui_scale',
    ];
    for (const k of keys) {
      const raw = localStorage.getItem(k);
      if (raw !== null) {
        try {
          snap[k] = JSON.parse(raw);
        } catch {
          snap[k] = raw;
        }
      }
    }
    return snap;
  }

  private static aplicarSnapshot(snap: Record<string, any>): void {
    const keysValidas = new Set<string>([
      ...Object.values(STORAGE_KEYS),
      'evaluador_tema_visual',
      'evaluador_ui_scale',
    ]);
    for (const [k, val] of Object.entries(snap)) {
      if (k === '_updatedAt') {
        localStorage.setItem('evaluador_updated_at', String(val));
        continue;
      }
      if (!keysValidas.has(k)) continue;
      if (typeof val === 'string' && (k === 'evaluador_tema_visual' || k === 'evaluador_ui_scale')) {
        localStorage.setItem(k, val);
      } else {
        localStorage.setItem(k, JSON.stringify(val));
        this.memoryCache.set(k, val);
      }
    }
    this.califsByActCache = null;
  }

  private static programarSincronizacionArchivo(): void {
    if (!this.isTauriEnv() && !this.webServerMode) return;
    if (this.syncTimeout) clearTimeout(this.syncTimeout);
    this.syncTimeout = setTimeout(async () => {
      try {
        const json = JSON.stringify(this.construirSnapshot());
        if (this.isTauriEnv()) {
          await invoke('guardar_db_archivo', { json });
        } else if (this.webServerMode) {
          await fetch('/api/storage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: json,
          });
        }
      } catch {
        // Ignorar errores transitorios de sincronización
      }
    }, 120);
  }

  static async inicializarAlmacenamiento(): Promise<void> {
    try {
      if (this.isTauriEnv()) {
        const raw = await invoke<string>('leer_db_archivo');
        const snap = JSON.parse(raw || '{}') as Record<string, any>;
        const fileUpdated = Number(snap?._updatedAt || 0);
        const localUpdated = Number(localStorage.getItem('evaluador_updated_at') || 0);
        const hasFileKeys = Object.keys(snap).some(k => k !== '_updatedAt');
        const hasLocalKeys = Object.values(STORAGE_KEYS).some(k => localStorage.getItem(k) !== null);

        if (hasFileKeys && (!hasLocalKeys || fileUpdated > localUpdated)) {
          this.aplicarSnapshot(snap);
        } else if (hasLocalKeys && (!hasFileKeys || localUpdated > fileUpdated)) {
          await invoke('guardar_db_archivo', { json: JSON.stringify(this.construirSnapshot()) });
        }
      } else if (typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
        const resp = await fetch('/api/storage');
        if (resp.ok) {
          this.webServerMode = true;
          const snap = (await resp.json()) as Record<string, any>;
          if (snap && Object.keys(snap).some(k => k !== '_updatedAt')) {
            this.aplicarSnapshot(snap);
          }
        }
      }
    } catch {
      // Continuar con localStorage estándar si no hay servidor
    }
  }

  private static get<T>(key: string, defaultValue: T): T {
    if (this.memoryCache.has(key)) {
      return this.memoryCache.get(key) as T;
    }
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;
    try {
      const parsed = JSON.parse(raw) as T;
      this.memoryCache.set(key, parsed);
      return parsed;
    } catch {
      return defaultValue;
    }
  }

  private static set<T>(key: string, value: T): void {
    this.memoryCache.set(key, value);
    if (key === STORAGE_KEYS.CALIFICACIONES) {
      this.califsByActCache = null;
    }
    localStorage.setItem(key, JSON.stringify(value));
    localStorage.setItem('evaluador_updated_at', String(Date.now()));
    this.programarSincronizacionArchivo();
  }

  // --- CONFIGURACIÓN ---
  static getConfiguracion(): ConfiguracionSistema {
    return this.get<ConfiguracionSistema>(STORAGE_KEYS.CONFIG, DEFAULT_CONFIG);
  }

  static saveConfiguracion(config: ConfiguracionSistema): void {
    this.set(STORAGE_KEYS.CONFIG, config);
  }

  // --- CATEGORÍAS ---
  static getCategorias(): CategoriaEvaluacion[] {
    return this.get<CategoriaEvaluacion[]>(STORAGE_KEYS.CATEGORIAS, DEFAULT_CATEGORIAS);
  }

  static saveCategorias(cats: CategoriaEvaluacion[]): void {
    this.set(STORAGE_KEYS.CATEGORIAS, cats);
  }

  // --- AÑOS LECTIVOS ---
  static getAnios(): AnioLectivo[] {
    return this.get<AnioLectivo[]>(STORAGE_KEYS.ANIOS, []);
  }

  static addAnio(nombre: string): AnioLectivo {
    const anios = this.getAnios();
    const nuevo: AnioLectivo = {
      id: 'anio_' + Date.now(),
      nombre,
    };
    anios.push(nuevo);
    this.set(STORAGE_KEYS.ANIOS, anios);
    return nuevo;
  }

  static updateAnio(id: string, nombre: string): void {
    const anios = this.getAnios().map(a => a.id === id ? { ...a, nombre } : a);
    this.set(STORAGE_KEYS.ANIOS, anios);
  }

  static deleteAnio(id: string): void {
    const anios = this.getAnios().filter(a => a.id !== id);
    this.set(STORAGE_KEYS.ANIOS, anios);
    const cursosDelAnio = this.getCursos(id);
    for (const c of cursosDelAnio) {
      this.deleteCurso(c.id);
    }
  }

  // --- CURSOS (GRADOS / NIVELES) ---
  static getCursos(anioId?: string): Curso[] {
    let cursos = this.get<Curso[]>(STORAGE_KEYS.CURSOS, []);
    // Normalizar cursos existentes que tengan anio numérico y no anioId
    cursos = cursos.map(c => {
      if (!c.anioId) {
        c.anioId = 'anio_2026';
      }
      return c;
    });
    if (anioId) {
      return cursos.filter(c => c.anioId === anioId);
    }
    return cursos;
  }

  static addCurso(nombre: string, anioIdOrNumber: string | number): Curso {
    const cursos = this.getCursos();
    const anios = this.getAnios();
    let anioId = typeof anioIdOrNumber === 'string' ? anioIdOrNumber : ('anio_' + anioIdOrNumber);
    if (!anios.some(a => a.id === anioId)) {
      if (anios.length > 0) anioId = anios[0].id;
    }
    const newCurso: Curso = {
      id: 'c_' + Date.now(),
      nombre,
      anioId,
      anio: typeof anioIdOrNumber === 'number' ? anioIdOrNumber : parseInt(anios.find(a => a.id === anioId)?.nombre || '2026') || 2026,
      periodoActual: 1,
    };
    cursos.push(newCurso);
    this.set(STORAGE_KEYS.CURSOS, cursos);
    return newCurso;
  }

  static updateCurso(curso: Curso): void {
    const cursos = this.getCursos().map(c => c.id === curso.id ? curso : c);
    this.set(STORAGE_KEYS.CURSOS, cursos);
  }

  static deleteCurso(id: string): void {
    // 1. Eliminar el curso
    const cursos = this.getCursos().filter(c => c.id !== id);
    this.set(STORAGE_KEYS.CURSOS, cursos);

    // 2. Eliminar asignaturas del curso
    const asignaturas = this.getAsignaturas(id);
    for (const a of asignaturas) {
      this.deleteAsignatura(a.id);
    }

    // 3. Desvincular el curso de todos los estudiantes
    const estudiantes = this.getEstudiantes().map(e => {
      if (e.cursoIds.includes(id)) {
        return {
          ...e,
          cursoIds: e.cursoIds.filter(cId => cId !== id),
        };
      }
      return e;
    });
    this.set(STORAGE_KEYS.ESTUDIANTES, estudiantes);

    // 4. Obtener actividades de este curso para limpiar sus notas
    const actividades = this.get<Actividad[]>(STORAGE_KEYS.ACTIVIDADES, []);
    const actividadesDelCurso = actividades.filter(a => a.cursoId === id);
    const idsActividadesDelCurso = new Set(actividadesDelCurso.map(a => a.id));

    // 5. Eliminar las actividades del curso
    const restantesActividades = actividades.filter(a => a.cursoId !== id);
    this.set(STORAGE_KEYS.ACTIVIDADES, restantesActividades);

    // 6. Eliminar calificaciones asociadas a las actividades del curso
    const calificaciones = this.get<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, []);
    const restantesCalificaciones = calificaciones.filter(c => !idsActividadesDelCurso.has(c.actividadId));
    this.set(STORAGE_KEYS.CALIFICACIONES, restantesCalificaciones);
  }

  // --- ASIGNATURAS / MATERIAS ---
  static getAsignaturas(cursoId?: string): Asignatura[] {
    const list = this.get<Asignatura[]>(STORAGE_KEYS.ASIGNATURAS, []);
    if (cursoId) {
      return list.filter(a => a.cursoId === cursoId);
    }
    return list;
  }

  static addAsignatura(cursoId: string, nombre: string): Asignatura {
    const list = this.getAsignaturas();
    const nueva: Asignatura = {
      id: 'asig_' + Date.now(),
      cursoId,
      nombre,
      periodoActual: 1,
    };
    list.push(nueva);
    this.set(STORAGE_KEYS.ASIGNATURAS, list);
    return nueva;
  }

  static updateAsignatura(asig: Asignatura): void {
    const list = this.getAsignaturas().map(a => a.id === asig.id ? asig : a);
    this.set(STORAGE_KEYS.ASIGNATURAS, list);
  }

  static deleteAsignatura(id: string): void {
    const list = this.getAsignaturas().filter(a => a.id !== id);
    this.set(STORAGE_KEYS.ASIGNATURAS, list);

    // Desvincular de estudiantes
    const estudiantes = this.getEstudiantes().map(e => ({
      ...e,
      asignaturaIds: (e.asignaturaIds || []).filter(aId => aId !== id),
    }));
    this.set(STORAGE_KEYS.ESTUDIANTES, estudiantes);

    // Eliminar actividades de esta asignatura
    const actividades = this.get<Actividad[]>(STORAGE_KEYS.ACTIVIDADES, []);
    const actividadesDeAsig = actividades.filter(a => a.asignaturaId === id || a.cursoId === id);
    const idsActs = new Set(actividadesDeAsig.map(a => a.id));

    const restantesActs = actividades.filter(a => a.asignaturaId !== id && a.cursoId !== id);
    this.set(STORAGE_KEYS.ACTIVIDADES, restantesActs);

    const calificaciones = this.get<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, []);
    const restantesCalifs = calificaciones.filter(c => !idsActs.has(c.actividadId));
    this.set(STORAGE_KEYS.CALIFICACIONES, restantesCalifs);
  }

  // --- ESTUDIANTES ---
  static getEstudiantes(cursoId?: string, anioId?: string): Estudiante[] {
    let list = this.get<Estudiante[]>(STORAGE_KEYS.ESTUDIANTES, []);

    // Normalizar estudiantes para asegurar estructura de historial/matrículas
    const cursosList = this.get<Curso[]>(STORAGE_KEYS.CURSOS, []);
    const asignaturasList = this.get<Asignatura[]>(STORAGE_KEYS.ASIGNATURAS, []);

    list = list.map(e => {
      let cursoIds = e.cursoIds;
      if (!Array.isArray(cursoIds)) {
        cursoIds = (e as any).cursoId ? [(e as any).cursoId] : [];
      }

      let matriculas = Array.isArray(e.matriculas) ? [...e.matriculas] : [];

      // Si no tiene matrículas pero tiene cursos, reconstruir su trayectoria histórica
      if (matriculas.length === 0 && cursoIds.length > 0) {
        for (const cId of cursoIds) {
          const c = cursosList.find(x => x.id === cId);
          const anio = c?.anioId || 'anio_2026';
          const materiasCurso = asignaturasList.filter(a => a.cursoId === cId).map(a => a.id);
          const materiasInscritas = materiasCurso.filter(mId => (e.asignaturaIds || []).includes(mId));
          matriculas.push({
            anioId: anio,
            cursoId: cId,
            materiaIds: materiasInscritas.length > 0 ? materiasInscritas : materiasCurso,
          });
        }
      }

      // Asegurar sincronización bidireccional
      const allCursos = Array.from(new Set([...cursoIds, ...matriculas.map(m => m.cursoId)]));
      const allAsigs = Array.from(new Set([...(e.asignaturaIds || []), ...matriculas.flatMap(m => m.materiaIds)]));

      return {
        ...e,
        cursoIds: allCursos,
        asignaturaIds: allAsigs,
        matriculas,
      };
    });

    // Ordenar siempre alfabéticamente por apellido y luego nombre
    list.sort((a, b) => {
      const cmp = (a.apellido || '').localeCompare(b.apellido || '', 'es', { sensitivity: 'base' });
      if (cmp !== 0) return cmp;
      return (a.nombre || '').localeCompare(b.nombre || '', 'es', { sensitivity: 'base' });
    });

    if (cursoId && anioId) {
      return list.filter(e =>
        e.matriculas?.some(m => m.cursoId === cursoId && m.anioId === anioId) ||
        (e.cursoIds.includes(cursoId) && (!e.matriculas || e.matriculas.length === 0))
      );
    }

    if (cursoId) {
      // Verificar si es un ID de Asignatura / Materia
      const asig = asignaturasList.find(a => a.id === cursoId);
      if (asig) {
        const estsCurso = list.filter(e => e.cursoIds.includes(asig.cursoId));
        return estsCurso.filter(
          e => !e.asignaturaIds || e.asignaturaIds.length === 0 || e.asignaturaIds.includes(asig.id)
        );
      }
      return list.filter(e => e.cursoIds.includes(cursoId));
    }

    if (anioId) {
      return list.filter(e => e.matriculas?.some(m => m.anioId === anioId));
    }

    return list;
  }

  static addEstudiante(e: Omit<Estudiante, 'id'>): Estudiante {
    const list = this.getEstudiantes();
    let cursoIds = e.cursoIds;
    if (!Array.isArray(cursoIds)) {
      cursoIds = (e as any).cursoId ? [(e as any).cursoId] : [];
    }
    const nuevo: Estudiante = {
      ...e,
      id: 'est_' + Date.now(),
      cursoIds,
      asignaturaIds: Array.isArray(e.asignaturaIds) ? e.asignaturaIds : [],
      matriculas: Array.isArray(e.matriculas) ? e.matriculas : [],
    };
    list.push(nuevo);
    this.set(STORAGE_KEYS.ESTUDIANTES, list);
    return nuevo;
  }

  static updateEstudiante(id: string, cambios: Partial<Omit<Estudiante, 'id'>>): void {
    const list = this.getEstudiantes().map(e => {
      if (e.id !== id) return e;
      const updated = { ...e, ...cambios };
      if (!Array.isArray(updated.cursoIds)) {
        updated.cursoIds = (updated as any).cursoId ? [(updated as any).cursoId] : [];
      }
      if (!Array.isArray(updated.asignaturaIds)) {
        updated.asignaturaIds = [];
      }
      if (!Array.isArray(updated.matriculas)) {
        updated.matriculas = [];
      }
      return updated;
    });
    this.set(STORAGE_KEYS.ESTUDIANTES, list);
  }

  // --- GESTIÓN DE TRAYECTORIA ACADÉMICA (ESTUDIANTE -> AÑO -> CURSO -> MATERIAS) ---
  static inscribirEstudiante(
    estudianteId: string,
    anioId: string,
    cursoId: string,
    materiaIds: string[] = []
  ): void {
    const estudiantes = this.getEstudiantes();
    const estudiante = estudiantes.find(e => e.id === estudianteId);
    if (!estudiante) return;

    let matriculas = [...(estudiante.matriculas || [])];
    const idx = matriculas.findIndex(m => m.anioId === anioId && m.cursoId === cursoId);

    if (idx >= 0) {
      matriculas[idx] = { anioId, cursoId, materiaIds };
    } else {
      matriculas.push({ anioId, cursoId, materiaIds });
    }

    const cursoIds = Array.from(new Set([...estudiante.cursoIds, cursoId]));
    const asignaturaIds = Array.from(new Set([...(estudiante.asignaturaIds || []), ...materiaIds]));

    this.updateEstudiante(estudianteId, {
      matriculas,
      cursoIds,
      asignaturaIds,
    });
  }

  static desvincularEstudiante(estudianteId: string, cursoId: string, anioId?: string): void {
    const estudiante = this.getEstudiantes().find(e => e.id === estudianteId);
    if (!estudiante) return;

    const matriculas = (estudiante.matriculas || []).filter(
      m => !(m.cursoId === cursoId && (!anioId || m.anioId === anioId))
    );
    const cursoIds = Array.from(new Set(matriculas.map(m => m.cursoId)));
    const asignaturaIds = Array.from(new Set(matriculas.flatMap(m => m.materiaIds)));

    this.updateEstudiante(estudianteId, {
      matriculas,
      cursoIds,
      asignaturaIds,
    });
  }

  static vincularMateriaEstudiante(
    estudianteId: string,
    anioId: string,
    cursoId: string,
    materiaId: string
  ): void {
    const estudiante = this.getEstudiantes().find(e => e.id === estudianteId);
    if (!estudiante) return;

    let matriculas = [...(estudiante.matriculas || [])];
    let mat = matriculas.find(m => m.cursoId === cursoId && m.anioId === anioId);
    if (!mat) {
      mat = { anioId, cursoId, materiaIds: [materiaId] };
      matriculas.push(mat);
    } else if (!mat.materiaIds.includes(materiaId)) {
      mat.materiaIds = [...mat.materiaIds, materiaId];
    }

    const cursoIds = Array.from(new Set([...estudiante.cursoIds, cursoId]));
    const asignaturaIds = Array.from(new Set([...(estudiante.asignaturaIds || []), materiaId]));

    this.updateEstudiante(estudianteId, { matriculas, cursoIds, asignaturaIds });
  }

  static desvincularMateriaEstudiante(
    estudianteId: string,
    anioId: string,
    cursoId: string,
    materiaId: string
  ): void {
    const estudiante = this.getEstudiantes().find(e => e.id === estudianteId);
    if (!estudiante) return;

    const matriculas = (estudiante.matriculas || []).map(m => {
      if (m.cursoId === cursoId && (!anioId || m.anioId === anioId)) {
        return { ...m, materiaIds: m.materiaIds.filter(id => id !== materiaId) };
      }
      return m;
    });

    const asignaturaIds = (estudiante.asignaturaIds || []).filter(id => id !== materiaId);
    this.updateEstudiante(estudianteId, { matriculas, asignaturaIds });
  }

  static agregarCursoEstudiante(estudianteId: string, cursoId: string): void {
    const curso = this.getCursos().find(c => c.id === cursoId);
    const anioId = curso?.anioId || 'anio_2026';
    const materias = this.getAsignaturas(cursoId).map(a => a.id);
    this.inscribirEstudiante(estudianteId, anioId, cursoId, materias);
  }

  static removerCursoEstudiante(estudianteId: string, cursoId: string): void {
    this.desvincularEstudiante(estudianteId, cursoId);
  }

  static vincularAsignatura(estudianteId: string, asignaturaId: string): void {
    const asig = this.getAsignaturas().find(a => a.id === asignaturaId);
    const curso = this.getCursos().find(c => c.id === asig?.cursoId);
    const anioId = curso?.anioId || 'anio_2026';
    const cursoId = asig?.cursoId || '';
    this.vincularMateriaEstudiante(estudianteId, anioId, cursoId, asignaturaId);
  }

  static desvincularAsignatura(estudianteId: string, asignaturaId: string): void {
    const asig = this.getAsignaturas().find(a => a.id === asignaturaId);
    const curso = this.getCursos().find(c => c.id === asig?.cursoId);
    const anioId = curso?.anioId || 'anio_2026';
    const cursoId = asig?.cursoId || '';
    this.desvincularMateriaEstudiante(estudianteId, anioId, cursoId, asignaturaId);
  }

  static deleteEstudiante(id: string): void {
    const list = this.getEstudiantes().filter(e => e.id !== id);
    this.set(STORAGE_KEYS.ESTUDIANTES, list);
    // Eliminar calificaciones del estudiante
    const califs = this.get<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, []).filter(c => c.estudianteId !== id);
    this.set(STORAGE_KEYS.CALIFICACIONES, califs);
  }

  // --- ACTIVIDADES ---
  static getActividades(cursoOrAsignaturaId?: string, periodo?: number): Actividad[] {
    let list = this.get<Actividad[]>(STORAGE_KEYS.ACTIVIDADES, []);
    if (cursoOrAsignaturaId) {
      const asignaturas = this.getAsignaturas();
      const asigIdsDelCurso = asignaturas.filter(a => a.cursoId === cursoOrAsignaturaId).map(a => a.id);

      list = list.filter(a =>
        a.cursoId === cursoOrAsignaturaId ||
        a.asignaturaId === cursoOrAsignaturaId ||
        asigIdsDelCurso.includes(a.cursoId) ||
        (a.asignaturaId ? asigIdsDelCurso.includes(a.asignaturaId) : false)
      );
    }
    if (periodo) list = list.filter(a => a.periodo === periodo);
    return list;
  }

  static addActividad(a: Omit<Actividad, 'id'>): Actividad {
    const list = this.get<Actividad[]>(STORAGE_KEYS.ACTIVIDADES, []);
    const nueva: Actividad = { ...a, id: 'act_' + Date.now() };
    list.push(nueva);
    this.set(STORAGE_KEYS.ACTIVIDADES, list);
    return nueva;
  }

  static updateActividad(actividad: Actividad): void {
    const list = this.get<Actividad[]>(STORAGE_KEYS.ACTIVIDADES, []).map(a =>
      a.id === actividad.id ? actividad : a
    );
    this.set(STORAGE_KEYS.ACTIVIDADES, list);
  }

  static deleteActividad(id: string): void {
    const list = this.get<Actividad[]>(STORAGE_KEYS.ACTIVIDADES, []).filter(a => a.id !== id);
    this.set(STORAGE_KEYS.ACTIVIDADES, list);
    const califs = this.get<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, []).filter(c => c.actividadId !== id);
    this.set(STORAGE_KEYS.CALIFICACIONES, califs);
  }

  // --- CALIFICACIONES ---
  static getCalificaciones(actividadId?: string): Calificacion[] {
    const list = this.get<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, []);
    if (!actividadId) return list;
    if (!this.califsByActCache) {
      const map = new Map<string, Calificacion[]>();
      for (const c of list) {
        let arr = map.get(c.actividadId);
        if (!arr) {
          arr = [];
          map.set(c.actividadId, arr);
        }
        arr.push(c);
      }
      this.califsByActCache = map;
    }
    return this.califsByActCache.get(actividadId) || [];
  }

  static saveCalificacionesLote(califs: { estudianteId: string; actividadId: string; nota: number; observaciones?: string }[]): void {
    const existing = this.get<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, []);
    // Map existing by composite key
    const map = new Map<string, Calificacion>();
    for (const c of existing) {
      map.set(`${c.actividadId}_${c.estudianteId}`, c);
    }

    for (const item of califs) {
      const key = `${item.actividadId}_${item.estudianteId}`;
      const found = map.get(key);
      if (found) {
        found.nota = item.nota;
        found.observaciones = item.observaciones;
      } else {
        map.set(key, {
          id: 'cal_' + Math.random().toString(36).substring(2, 9),
          actividadId: item.actividadId,
          estudianteId: item.estudianteId,
          nota: item.nota,
          observaciones: item.observaciones,
        });
      }
    }

    this.set(STORAGE_KEYS.CALIFICACIONES, Array.from(map.values()));
  }

  // --- PLANES DE MEJORA POR PERIODO Y HABILITACIONES ANUALES ---
  static getRecuperaciones(): RecuperacionAcademica[] {
    return this.get<RecuperacionAcademica[]>(STORAGE_KEYS.RECUPERACIONES, []);
  }

  static getRecuperacion(estudianteId: string, targetId: string): RecuperacionAcademica | null {
    if (!estudianteId || !targetId) return null;
    const list = this.getRecuperaciones();
    return list.find(r => r.estudianteId === estudianteId && r.targetId === targetId) || null;
  }

  static savePlanMejora(
    estudianteId: string,
    targetId: string,
    periodo: number,
    plan: PlanMejoraPeriodo
  ): void {
    const list = this.getRecuperaciones();
    const id = `${estudianteId}__${targetId}`;
    const idx = list.findIndex(r => r.estudianteId === estudianteId && r.targetId === targetId);
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        planesMejora: { ...(list[idx].planesMejora || {}), [periodo]: plan },
      };
    } else {
      list.push({
        id,
        estudianteId,
        targetId,
        planesMejora: { [periodo]: plan },
      });
    }
    this.set(STORAGE_KEYS.RECUPERACIONES, list);
  }

  static saveHabilitacion(
    estudianteId: string,
    targetId: string,
    habilitacion: HabilitacionAnual
  ): void {
    const list = this.getRecuperaciones();
    const id = `${estudianteId}__${targetId}`;
    const idx = list.findIndex(r => r.estudianteId === estudianteId && r.targetId === targetId);
    if (idx >= 0) {
      list[idx] = { ...list[idx], habilitacion };
    } else {
      list.push({
        id,
        estudianteId,
        targetId,
        planesMejora: {},
        habilitacion,
      });
    }
    this.set(STORAGE_KEYS.RECUPERACIONES, list);
  }

  // --- CÁLCULO PONDERADO DE UN PERIODO Y META ANUAL ---
  static calcularPromedioPeriodoEstudiante(
    estudianteId: string,
    targetCursoId: string,
    periodo: number
  ): number | null {
    // Si presentó y aprobó Plan de Mejora en este periodo, su nota definitiva es la del plan de mejora
    const rec = this.getRecuperacion(estudianteId, targetCursoId);
    const pm = rec?.planesMejora?.[periodo];
    if (pm?.presenta && pm.aprobo && pm.nota !== undefined && !isNaN(pm.nota)) {
      return Number(pm.nota.toFixed(2));
    }

    const categorias = this.getCategorias();
    const actividadesCurso = targetCursoId ? this.getActividades(targetCursoId, periodo) : [];
    if (actividadesCurso.length === 0) return null;

    // Usar índice por actividad en O(1) en vez de escanear todas las calificaciones
    const notaPorAct = new Map<string, number>();
    for (const act of actividadesCurso) {
      const califsAct = this.getCalificaciones(act.id);
      for (const c of califsAct) {
        if (c.estudianteId === estudianteId) {
          notaPorAct.set(act.id, c.nota);
          break;
        }
      }
    }

    if (notaPorAct.size === 0) return null;

    let sumaPonderada = 0;
    let pesoTotal = 0;
    for (const cat of categorias) {
      let sumaCat = 0;
      let countCat = 0;
      for (const act of actividadesCurso) {
        if (act.categoriaId === cat.id) {
          const nota = notaPorAct.get(act.id);
          if (nota !== undefined) {
            sumaCat += nota;
            countCat++;
          }
        }
      }
      if (countCat > 0) {
        const promCat = sumaCat / countCat;
        sumaPonderada += promCat * (cat.pesoPorcentaje / 100);
        pesoTotal += cat.pesoPorcentaje;
      }
    }

    if (pesoTotal === 0) return null;
    return Number((sumaPonderada / (pesoTotal / 100)).toFixed(2));
  }

  static calcularPromedioAcumuladoAnio(
    estudianteId: string,
    targetCursoId: string
  ): number {
    const config = this.getConfiguracion();
    const rec = this.getRecuperacion(estudianteId, targetCursoId);
    if (
      rec?.habilitacion?.presenta &&
      rec.habilitacion.aprobo &&
      rec.habilitacion.nota !== undefined &&
      !isNaN(rec.habilitacion.nota)
    ) {
      return Number(rec.habilitacion.nota.toFixed(2));
    }

    const totalPeriodos = Math.max(1, config.periodosCount || 4);
    const pesos = config.pesosPeriodos || [];

    let sumaPonderada = 0;
    let pesoTotal = 0;
    for (let p = 1; p <= totalPeriodos; p++) {
      const pesoP = pesos[p - 1] ?? 100 / totalPeriodos;
      const promP = this.calcularPromedioPeriodoEstudiante(estudianteId, targetCursoId, p);
      const notaPeriodo = promP !== null ? promP : config.minNota;
      sumaPonderada += notaPeriodo * (pesoP / 100);
      pesoTotal += pesoP;
    }

    if (pesoTotal <= 0) return config.minNota;
    return Number((sumaPonderada / (pesoTotal / 100)).toFixed(2));
  }

  static calcularNotaNecesariaAnio(
    estudianteId: string,
    targetCursoId: string,
    periodoActual: number
  ): { notaNecesariaAnio: number; yaAproboAnio: boolean; periodosRestantes: number } | null {
    const config = this.getConfiguracion();
    const totalPeriodos = Math.max(1, config.periodosCount || 4);
    if (periodoActual < totalPeriodos) return null;

    const pesos = config.pesosPeriodos || [];

    let acumPrevio = 0;
    for (let p = 1; p < periodoActual; p++) {
      const pesoP = pesos[p - 1] ?? 100 / totalPeriodos;
      const promP = this.calcularPromedioPeriodoEstudiante(estudianteId, targetCursoId, p);
      const notaPeriodo = promP !== null ? promP : config.minNota;
      acumPrevio += notaPeriodo * (pesoP / 100);
    }

    const pesoUltimo = pesos[totalPeriodos - 1] ?? 100 / totalPeriodos;
    if (pesoUltimo <= 0) return null;

    const req = (config.notaAprobatoria - acumPrevio) / (pesoUltimo / 100);
    const yaAproboAnio = req <= config.minNota;
    const notaNecesariaAnio = Number(Math.max(config.minNota, req).toFixed(2));

    return { notaNecesariaAnio, yaAproboAnio, periodosRestantes: 1 };
  }

  // --- MODELADO ORIENTADO A OBJETOS: CÁLCULOS ESTADÍSTICOS Y PREDICTIVOS ---
  static getResumenEstudiante(
    estudianteId: string,
    cursoId?: string,
    periodoOverride?: number
  ): ResumenEstudiante | null {
    const estudiantes = this.getEstudiantes();
    const estudiante = estudiantes.find(e => e.id === estudianteId);
    if (!estudiante) return null;

    const config = this.getConfiguracion();
    const categorias = this.getCategorias();
    const todosCursos = this.getCursos();
    const todasAsignaturas = this.getAsignaturas();

    const targetCursoId =
      cursoId ||
      (estudiante.cursoIds && estudiante.cursoIds.length > 0 ? estudiante.cursoIds[0] : (estudiante.cursoId || ''));
    let curso = todosCursos.find(c => c.id === targetCursoId);
    if (!curso) {
      const asig = todasAsignaturas.find(a => a.id === targetCursoId);
      if (asig) {
        curso = todosCursos.find(c => c.id === asig.cursoId);
      }
    }
    const periodoActual = periodoOverride || curso?.periodoActual || 1;

    const actividadesCurso = targetCursoId ? this.getActividades(targetCursoId) : [];
    const todasCalificaciones = this.get<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, [])
      .filter(c => c.estudianteId === estudianteId && actividadesCurso.some(a => a.id === c.actividadId));

    const promediosPorPeriodo: { [p: number]: number } = {};
    const promediosPorCategoria: { [catId: string]: number } = {};

    // Calificaciones del periodo actual
    let sumaPonderadaPeriodoActual = 0;
    let pesoTotalEvaluadoActual = 0;

    for (const cat of categorias) {
      const actsCat = actividadesCurso.filter(a => a.periodo === periodoActual && a.categoriaId === cat.id);
      if (actsCat.length > 0) {
        const califsCat = todasCalificaciones.filter(c => actsCat.some(a => a.id === c.actividadId));
        if (califsCat.length > 0) {
          const promCat = califsCat.reduce((acc, curr) => acc + curr.nota, 0) / califsCat.length;
          promediosPorCategoria[cat.id] = Number(promCat.toFixed(2));
          sumaPonderadaPeriodoActual += promCat * (cat.pesoPorcentaje / 100);
          pesoTotalEvaluadoActual += cat.pesoPorcentaje;
        }
      }
    }

    // Promedio del periodo actual normalizado a lo calificado (o nota de Plan de Mejora si aprobó)
    const rec = this.getRecuperacion(estudianteId, targetCursoId);
    const planMejoraActivo = rec?.planesMejora?.[periodoActual];
    const promBasePeriodo = pesoTotalEvaluadoActual > 0
      ? Number(((sumaPonderadaPeriodoActual / (pesoTotalEvaluadoActual / 100))).toFixed(2))
      : 0;
    const promPeriodoActual =
      planMejoraActivo?.presenta &&
      planMejoraActivo.aprobo &&
      planMejoraActivo.nota !== undefined &&
      !isNaN(planMejoraActivo.nota)
        ? Number(planMejoraActivo.nota.toFixed(2))
        : promBasePeriodo;

    // Calcular periodos pasados usando promedio ponderado por categorías
    for (let p = 1; p <= config.periodosCount; p++) {
      if (p === periodoActual) {
        promediosPorPeriodo[p] = promPeriodoActual;
      } else {
        const promP = this.calcularPromedioPeriodoEstudiante(estudianteId, targetCursoId, p);
        promediosPorPeriodo[p] = promP ?? 0;
      }
    }

    // Cálculo predictivo: ¿Cuánto necesita para aprobar el periodo?
    let notaNecesaria: number | undefined = undefined;
    const pesoFaltante = 100 - pesoTotalEvaluadoActual;
    if (pesoFaltante > 0) {
      const objetivo = config.notaAprobatoria;
      const req = (objetivo - sumaPonderadaPeriodoActual) / (pesoFaltante / 100);
      notaNecesaria = Number(Math.max(0, req).toFixed(2));
    }

    // Promedio acumulado anual (asumiendo nota mínima en periodos vacíos) y meta en último periodo
    const promedioAcumuladoAnio = this.calcularPromedioAcumuladoAnio(estudianteId, targetCursoId);
    const metaAnio = this.calcularNotaNecesariaAnio(estudianteId, targetCursoId, periodoActual);
    const habilitacion = rec?.habilitacion;

    // Estado
    let estado: 'aprobado' | 'en_riesgo' | 'reprobado' = 'aprobado';
    if (promPeriodoActual < config.notaAprobatoria) {
      estado = (notaNecesaria && notaNecesaria > config.maxNota) ? 'reprobado' : 'en_riesgo';
    }

    return {
      estudiante,
      cursoId: targetCursoId,
      cursoNombre: curso?.nombre,
      promedioGeneral: promPeriodoActual,
      promedioPeriodoActual: promPeriodoActual,
      promediosPorPeriodo,
      promediosPorCategoria,
      calificacionesCount: todasCalificaciones.length,
      estadoAprobacion: estado,
      notaNecesariaEstimada: notaNecesaria,
      promedioAcumuladoAnio,
      notaNecesariaAnio: metaAnio?.notaNecesariaAnio,
      yaAproboAnio: metaAnio?.yaAproboAnio || Boolean(habilitacion?.presenta && habilitacion?.aprobo),
      planMejoraActivo,
      habilitacion,
    };
  }

  // --- EXPEDIENTE ACADÉMICO GLOBAL (MULTIANUAL A LO LARGO DE TODOS LOS AÑOS) ---
  static getExpedienteEstudiante(estudianteId: string): ExpedienteEstudiante | null {
    const estudiantes = this.getEstudiantes();
    const estudiante = estudiantes.find(e => e.id === estudianteId);
    if (!estudiante) return null;

    const anios = this.getAnios();
    const cursos = this.getCursos();
    const asignaturas = this.getAsignaturas();
    const config = this.getConfiguracion();
    const categorias = this.getCategorias();
    const todasCalificaciones = this.get<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, [])
      .filter(c => c.estudianteId === estudianteId);

    // Identificar todos los cursos en los que ha estado matriculado el estudiante
    const cursosIds = estudiante.cursoIds || [];
    const aniosCursados: HistorialAnioEstudiante[] = [];

    for (const cId of cursosIds) {
      const curso = cursos.find(c => c.id === cId);
      if (!curso) continue;

      const anio = anios.find(a => a.id === curso.anioId) || {
        id: curso.anioId || 'anio',
        nombre: `${curso.anio || ''}`,
      };

      // Materias vinculadas al estudiante en este curso
      const materiasDelCurso = asignaturas.filter(a => a.cursoId === cId);
      const materiasInscritas = materiasDelCurso.filter(
        m =>
          !estudiante.asignaturaIds ||
          estudiante.asignaturaIds.length === 0 ||
          estudiante.asignaturaIds.includes(m.id)
      );

      const materiasResumen: ResumenMateriaHistorial[] = [];

      for (const mat of materiasInscritas.length > 0 ? materiasInscritas : materiasDelCurso) {
        const actsMat = this.getActividades(mat.id);
        const califsMat = todasCalificaciones.filter(c => actsMat.some(a => a.id === c.actividadId));
        const rec = this.getRecuperacion(estudianteId, mat.id);

        const promediosPeriodo: { [p: number]: number } = {};
        const periodosConNota: number[] = [];

        for (let p = 1; p <= config.periodosCount; p++) {
          const pm = rec?.planesMejora?.[p];
          if (pm?.presenta && pm.aprobo && pm.nota !== undefined && !isNaN(pm.nota)) {
            const notaPm = Number(pm.nota.toFixed(2));
            promediosPeriodo[p] = notaPm;
            periodosConNota.push(notaPm);
            continue;
          }

          const actsP = actsMat.filter(a => a.periodo === p);
          let sumaP = 0;
          let pesoP = 0;

          for (const cat of categorias) {
            const actsCat = actsP.filter(a => a.categoriaId === cat.id);
            if (actsCat.length > 0) {
              const califsCat = califsMat.filter(c => actsCat.some(a => a.id === c.actividadId));
              if (califsCat.length > 0) {
                const promCat = califsCat.reduce((acc, curr) => acc + curr.nota, 0) / califsCat.length;
                sumaP += promCat * (cat.pesoPorcentaje / 100);
                pesoP += cat.pesoPorcentaje;
              }
            }
          }

          if (pesoP > 0) {
            const promPeriodo = Number((sumaP / (pesoP / 100)).toFixed(2));
            promediosPeriodo[p] = promPeriodo;
            periodosConNota.push(promPeriodo);
          } else {
            promediosPeriodo[p] = 0;
          }
        }

        const hab = rec?.habilitacion;
        const promBaseMateria =
          periodosConNota.length > 0
            ? Number((periodosConNota.reduce((a, b) => a + b, 0) / periodosConNota.length).toFixed(2))
            : 0;
        const promFinalMateria =
          hab?.presenta && hab.aprobo && hab.nota !== undefined && !isNaN(hab.nota)
            ? Number(hab.nota.toFixed(2))
            : promBaseMateria;

        materiasResumen.push({
          asignaturaId: mat.id,
          asignaturaNombre: mat.nombre,
          promedioFinal: promFinalMateria,
          promediosPeriodo,
          calificacionesCount: califsMat.length,
          estado:
            promFinalMateria >= config.notaAprobatoria
              ? 'aprobado'
              : promFinalMateria > 0
              ? 'reprobado'
              : 'en_riesgo',
          planesMejora: rec?.planesMejora,
          habilitacion: hab,
        });
      }

      // Promedio del año (promedio de las definitivas de sus materias)
      const materiasConNota = materiasResumen.filter(m => m.promedioFinal > 0);
      const promAnio =
        materiasConNota.length > 0
          ? Number(
              (
                materiasConNota.reduce((a, b) => a + b.promedioFinal, 0) / materiasConNota.length
              ).toFixed(2)
            )
          : 0;

      aniosCursados.push({
        anioId: anio.id,
        anioNombre: anio.nombre,
        cursoId: curso.id,
        cursoNombre: curso.nombre,
        promedioAnio: promAnio,
        materias: materiasResumen,
        estado:
          promAnio >= config.notaAprobatoria
            ? 'aprobado'
            : promAnio > 0
            ? 'reprobado'
            : 'en_riesgo',
      });
    }

    // Promedio histórico global
    const aniosConNota = aniosCursados.filter(a => a.promedioAnio > 0);
    const promGlobal =
      aniosConNota.length > 0
        ? Number(
            (aniosConNota.reduce((a, b) => a + b.promedioAnio, 0) / aniosConNota.length).toFixed(2)
          )
        : 0;

    const totalMaterias = aniosCursados.reduce((acc, a) => acc + a.materias.length, 0);

    return {
      estudiante,
      promedioHistoricoGlobal: promGlobal,
      totalMateriasCursadas: totalMaterias,
      aniosCursados,
    };
  }

  // --- EVALUACIONES PROFUNDAS (ANÁLISIS DE PREGUNTAS Y CURVAS) ---
  static getEvaluacionProfunda(actividadId: string): EvaluacionProfundaDetalle | null {
    const list = this.get<EvaluacionProfundaDetalle[]>(STORAGE_KEYS.EVALUACIONES_PROFUNDAS, []);
    return list.find(e => e.actividadId === actividadId) || null;
  }

  static saveEvaluacionProfunda(evaluacion: EvaluacionProfundaDetalle): void {
    const list = this.get<EvaluacionProfundaDetalle[]>(STORAGE_KEYS.EVALUACIONES_PROFUNDAS, []);
    const idx = list.findIndex(e => e.actividadId === evaluacion.actividadId);
    if (idx >= 0) {
      list[idx] = evaluacion;
    } else {
      list.push(evaluacion);
    }
    this.set(STORAGE_KEYS.EVALUACIONES_PROFUNDAS, list);
  }

  static deleteEvaluacionProfunda(actividadId: string): void {
    const list = this.get<EvaluacionProfundaDetalle[]>(STORAGE_KEYS.EVALUACIONES_PROFUNDAS, []);
    this.set(STORAGE_KEYS.EVALUACIONES_PROFUNDAS, list.filter(e => e.actividadId !== actividadId));
  }

  // --- COPIA DE SEGURIDAD Y RESTAURACIÓN (BACKUP & RESTORE) ---
  static getAdjuntos(): { actividadId: string; tituloActividad: string; nombre: string; base64: string }[] {
    const acts = this.get<Actividad[]>(STORAGE_KEYS.ACTIVIDADES, []);
    return acts
      .filter(a => a.archivoAdjuntoNombre && a.archivoAdjuntoBase64)
      .map(a => ({
        actividadId: a.id,
        tituloActividad: a.titulo,
        nombre: a.archivoAdjuntoNombre!,
        base64: a.archivoAdjuntoBase64!,
      }));
  }

  static exportarBackup(incluirAdjuntos: boolean = false): BackupData {
    const rawActividades = this.get<Actividad[]>(STORAGE_KEYS.ACTIVIDADES, []);
    const actividadesParaExportar = incluirAdjuntos
      ? rawActividades
      : rawActividades.map(a => {
          const copia = { ...a };
          delete copia.archivoAdjuntoBase64;
          return copia;
        });

    return {
      version: '0.1.0',
      fechaExportacion: new Date().toISOString(),
      sistema: 'Evaluador - Sistema de Gestión Académica',
      config: this.getConfiguracion(),
      categorias: this.getCategorias(),
      anios: this.getAnios(),
      cursos: this.getCursos(),
      asignaturas: this.getAsignaturas(),
      estudiantes: this.getEstudiantes(),
      actividades: actividadesParaExportar,
      calificaciones: this.get<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, []),
      evaluacionesProfundas: this.get<EvaluacionProfundaDetalle[]>(STORAGE_KEYS.EVALUACIONES_PROFUNDAS, []),
      recuperaciones: this.getRecuperaciones(),
    };
  }

  static exportarBackupEspecifico(opciones: {
    cursoIds?: string[];
    asignaturaIds?: string[];
    incluirAdjuntos?: boolean;
  }): BackupData {
    const todosCursos = this.getCursos();
    const todasAsignaturas = this.getAsignaturas();
    const todosAnios = this.getAnios();
    const todosEstudiantes = this.getEstudiantes();
    const todasActividades = this.get<Actividad[]>(STORAGE_KEYS.ACTIVIDADES, []);
    const todasCalificaciones = this.get<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, []);
    const todasEvalProf = this.get<EvaluacionProfundaDetalle[]>(STORAGE_KEYS.EVALUACIONES_PROFUNDAS, []);

    const cursoIdsSet = new Set(opciones.cursoIds || []);
    const asigIdsSet = new Set(opciones.asignaturaIds || []);

    // Determinar asignaturas seleccionadas (directamente o por pertenecer a un curso seleccionado)
    const asignaturasFiltradas = todasAsignaturas.filter(
      a => asigIdsSet.has(a.id) || (asigIdsSet.size === 0 && cursoIdsSet.has(a.cursoId)) || (cursoIdsSet.has(a.cursoId) && asigIdsSet.has(a.id))
    );

    // Si hay cursos seleccionados y asignaturas seleccionadas de otros cursos, incluir los cursos de las asignaturas filtradas
    const cursosIdsFinal = new Set<string>(cursoIdsSet);
    asignaturasFiltradas.forEach(a => cursosIdsFinal.add(a.cursoId));

    const cursosFiltrados = todosCursos.filter(c => cursosIdsFinal.has(c.id));
    const aniosIdsFinal = new Set(cursosFiltrados.map(c => c.anioId));
    const aniosFiltrados = todosAnios.filter(a => aniosIdsFinal.has(a.id));

    const asigFiltradasIds = new Set(asignaturasFiltradas.map(a => a.id));

    // Actividades: si se especificaron asignaturas, filtrar por ellas (o por cursoId si no hay asignaturaId)
    const actividadesFiltradasRaw = todasActividades.filter(act => {
      if (asigIdsSet.size > 0) {
        return (act.asignaturaId && asigFiltradasIds.has(act.asignaturaId)) || asigFiltradasIds.has(act.cursoId);
      }
      return cursosIdsFinal.has(act.cursoId) || (act.asignaturaId && asigFiltradasIds.has(act.asignaturaId));
    });

    const actividadesFiltradas = opciones.incluirAdjuntos
      ? actividadesFiltradasRaw
      : actividadesFiltradasRaw.map(a => {
          const copia = { ...a };
          delete copia.archivoAdjuntoBase64;
          return copia;
        });

    const actIdsSet = new Set(actividadesFiltradas.map(a => a.id));
    const calificacionesFiltradas = todasCalificaciones.filter(c => actIdsSet.has(c.actividadId));
    const evalProfFiltradas = todasEvalProf.filter(e => actIdsSet.has(e.actividadId));

    // Estudiantes vinculados a esos cursos/asignaturas
    const estudiantesFiltrados = todosEstudiantes.filter(est => {
      const cIds = est.cursoIds || (est.cursoId ? [est.cursoId] : []);
      const enCurso = cIds.some(cid => cursosIdsFinal.has(cid));
      if (!enCurso) return false;
      if (asigIdsSet.size > 0 && est.asignaturaIds && est.asignaturaIds.length > 0) {
        return est.asignaturaIds.some(aid => asigFiltradasIds.has(aid));
      }
      return true;
    });

    return {
      version: '0.1.0',
      fechaExportacion: new Date().toISOString(),
      sistema: 'EvMIM - Exportación Específica',
      config: this.getConfiguracion(),
      categorias: this.getCategorias(),
      anios: aniosFiltrados,
      cursos: cursosFiltrados,
      asignaturas: asignaturasFiltradas,
      estudiantes: estudiantesFiltrados,
      actividades: actividadesFiltradas,
      calificaciones: calificacionesFiltradas,
      evaluacionesProfundas: evalProfFiltradas,
    };
  }

  static importarBackup(jsonString: string): {
    ok: boolean;
    mensaje: string;
    count?: {
      anios: number;
      cursos: number;
      estudiantes: number;
      actividades: number;
      calificaciones: number;
    };
  } {
    try {
      const data = JSON.parse(jsonString);

      if (!data || typeof data !== 'object') {
        return { ok: false, mensaje: 'El archivo no contiene un JSON válido.' };
      }

      // Validar presencia mínima de colecciones
      if (!Array.isArray(data.cursos) || !Array.isArray(data.estudiantes)) {
        return {
          ok: false,
          mensaje: 'El archivo no tiene el formato de copia de seguridad de Evaluador (faltan colecciones principales).',
        };
      }

      if (data.config) this.set(STORAGE_KEYS.CONFIG, data.config);
      if (Array.isArray(data.categorias)) this.set(STORAGE_KEYS.CATEGORIAS, data.categorias);
      if (Array.isArray(data.anios)) this.set(STORAGE_KEYS.ANIOS, data.anios);
      if (Array.isArray(data.cursos)) this.set(STORAGE_KEYS.CURSOS, data.cursos);
      if (Array.isArray(data.asignaturas)) this.set(STORAGE_KEYS.ASIGNATURAS, data.asignaturas);
      if (Array.isArray(data.estudiantes)) this.set(STORAGE_KEYS.ESTUDIANTES, data.estudiantes);
      if (Array.isArray(data.actividades)) this.set(STORAGE_KEYS.ACTIVIDADES, data.actividades);
      if (Array.isArray(data.calificaciones)) this.set(STORAGE_KEYS.CALIFICACIONES, data.calificaciones);
      if (Array.isArray(data.evaluacionesProfundas)) {
        this.set(STORAGE_KEYS.EVALUACIONES_PROFUNDAS, data.evaluacionesProfundas);
      }
      if (Array.isArray(data.recuperaciones)) {
        this.set(STORAGE_KEYS.RECUPERACIONES, data.recuperaciones);
      }

      return {
        ok: true,
        mensaje: 'Copia de seguridad restaurada exitosamente.',
        count: {
          anios: Array.isArray(data.anios) ? data.anios.length : 0,
          cursos: data.cursos.length,
          estudiantes: data.estudiantes.length,
          actividades: Array.isArray(data.actividades) ? data.actividades.length : 0,
          calificaciones: Array.isArray(data.calificaciones) ? data.calificaciones.length : 0,
        },
      };
    } catch (err: any) {
      return {
        ok: false,
        mensaje: `Error al procesar el archivo de respaldo: ${err.message || 'Formato inválido'}`,
      };
    }
  }

  static fusionarBackup(jsonString: string): {
    ok: boolean;
    mensaje: string;
    count?: {
      anios: number;
      cursos: number;
      estudiantes: number;
      actividades: number;
      calificaciones: number;
    };
  } {
    try {
      const data = JSON.parse(jsonString);
      if (!data || typeof data !== 'object' || !Array.isArray(data.cursos) || !Array.isArray(data.estudiantes)) {
        return { ok: false, mensaje: 'El archivo no tiene un formato válido de EvMIM / Evaluador.' };
      }

      const aniosActuales = this.getAnios();
      const cursosActuales = this.getCursos();
      const asigsActuales = this.getAsignaturas();
      const catsActuales = this.getCategorias();
      const estsActuales = this.getEstudiantes();
      const actsActuales = this.get<Actividad[]>(STORAGE_KEYS.ACTIVIDADES, []);
      const califsActuales = this.get<Calificacion[]>(STORAGE_KEYS.CALIFICACIONES, []);
      const evalsActuales = this.get<EvaluacionProfundaDetalle[]>(STORAGE_KEYS.EVALUACIONES_PROFUNDAS, []);

      // 1. Mapear y unir Años
      const anioMap = new Map<string, string>();
      let aniosNuevos = 0;
      for (const a of (data.anios || []) as AnioLectivo[]) {
        const existe = aniosActuales.find(
          x => x.id === a.id || x.nombre.trim().toLowerCase() === a.nombre.trim().toLowerCase()
        );
        if (existe) {
          anioMap.set(a.id, existe.id);
        } else {
          aniosActuales.push(a);
          anioMap.set(a.id, a.id);
          aniosNuevos++;
        }
      }

      // 2. Mapear y unir Categorías
      const catMap = new Map<string, string>();
      for (const c of (data.categorias || []) as CategoriaEvaluacion[]) {
        const existe = catsActuales.find(
          x => x.id === c.id || x.nombre.trim().toLowerCase() === c.nombre.trim().toLowerCase()
        );
        if (existe) {
          catMap.set(c.id, existe.id);
        } else {
          catsActuales.push(c);
          catMap.set(c.id, c.id);
        }
      }

      // 3. Mapear y unir Cursos
      const cursoMap = new Map<string, string>();
      let cursosNuevos = 0;
      for (const c of data.cursos as Curso[]) {
        const mappedAnioId = anioMap.get(c.anioId) || c.anioId;
        const existe = cursosActuales.find(
          x =>
            x.id === c.id ||
            (x.anioId === mappedAnioId && x.nombre.trim().toLowerCase() === c.nombre.trim().toLowerCase())
        );
        if (existe) {
          cursoMap.set(c.id, existe.id);
        } else {
          cursosActuales.push({ ...c, anioId: mappedAnioId });
          cursoMap.set(c.id, c.id);
          cursosNuevos++;
        }
      }

      // 4. Mapear y unir Asignaturas
      const asigMap = new Map<string, string>();
      for (const a of (data.asignaturas || []) as Asignatura[]) {
        const mappedCursoId = cursoMap.get(a.cursoId) || a.cursoId;
        const existe = asigsActuales.find(
          x =>
            x.id === a.id ||
            (x.cursoId === mappedCursoId && x.nombre.trim().toLowerCase() === a.nombre.trim().toLowerCase())
        );
        if (existe) {
          asigMap.set(a.id, existe.id);
        } else {
          asigsActuales.push({ ...a, cursoId: mappedCursoId });
          asigMap.set(a.id, a.id);
        }
      }

      // 5. Mapear y unir Estudiantes (por ID, por Código o por Nombre+Apellido normalizados)
      const normTxt = (s: string) =>
        (s || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/\s+/g, ' ')
          .trim();

      const firmaNombre = (e: { nombre: string; apellido: string }) =>
        normTxt(`${e.apellido} ${e.nombre}`);

      const firmaPalabrasOrdenadas = (e: { nombre: string; apellido: string }) =>
        normTxt(`${e.apellido} ${e.nombre}`).split(' ').filter(Boolean).sort().join(' ');

      const estMap = new Map<string, string>();
      let estsNuevos = 0;
      for (const e of data.estudiantes as Estudiante[]) {
        const mappedCursos = (e.cursoIds || (e.cursoId ? [e.cursoId] : [])).map(cid => cursoMap.get(cid) || cid);
        const mappedAsigs = (e.asignaturaIds || []).map(aid => asigMap.get(aid) || aid);

        const eFirma = firmaNombre(e);
        const ePalabras = firmaPalabrasOrdenadas(e);

        const existe =
          estsActuales.find(x => x.id === e.id) ||
          estsActuales.find(
            x => e.codigo && x.codigo && normTxt(x.codigo) === normTxt(e.codigo)
          ) ||
          estsActuales.find(x => {
            const mismosCursos = (x.cursoIds || []).some(cid => mappedCursos.includes(cid));
            return mismosCursos && (firmaNombre(x) === eFirma || firmaPalabrasOrdenadas(x) === ePalabras);
          }) ||
          estsActuales.find(x => firmaNombre(x) === eFirma);

        if (existe) {
          estMap.set(e.id, existe.id);
          const mergedCursos = Array.from(new Set([...(existe.cursoIds || []), ...mappedCursos]));
          const mergedAsigs = Array.from(new Set([...(existe.asignaturaIds || []), ...mappedAsigs]));
          existe.cursoIds = mergedCursos;
          if (mergedAsigs.length > 0) existe.asignaturaIds = mergedAsigs;
        } else {
          estsActuales.push({
            ...e,
            cursoIds: mappedCursos,
            asignaturaIds: mappedAsigs.length > 0 ? mappedAsigs : undefined,
          });
          estMap.set(e.id, e.id);
          estsNuevos++;
        }
      }

      // 6. Mapear y unir Actividades
      const actMap = new Map<string, string>();
      let actsNuevas = 0;
      for (const act of (data.actividades || []) as Actividad[]) {
        const mappedCursoId = cursoMap.get(act.cursoId) || asigMap.get(act.cursoId) || act.cursoId;
        const mappedAsigId = act.asignaturaId ? (asigMap.get(act.asignaturaId) || act.asignaturaId) : undefined;
        const mappedCatId = catMap.get(act.categoriaId) || act.categoriaId;

        const existeIdx = actsActuales.findIndex(x => x.id === act.id);
        const actNormalizada: Actividad = {
          ...act,
          cursoId: mappedCursoId,
          asignaturaId: mappedAsigId,
          categoriaId: mappedCatId,
        };
        if (existeIdx >= 0) {
          actsActuales[existeIdx] = actNormalizada;
          actMap.set(act.id, act.id);
        } else {
          actsActuales.push(actNormalizada);
          actMap.set(act.id, act.id);
          actsNuevas++;
        }
      }

      // 7. Mapear y unir Calificaciones
      let califsNuevas = 0;
      for (const cal of (data.calificaciones || []) as Calificacion[]) {
        const mappedActId = actMap.get(cal.actividadId) || cal.actividadId;
        const mappedEstId = estMap.get(cal.estudianteId) || cal.estudianteId;
        const idx = califsActuales.findIndex(
          x => x.actividadId === mappedActId && x.estudianteId === mappedEstId
        );
        if (idx >= 0) {
          califsActuales[idx] = { ...califsActuales[idx], nota: cal.nota, observaciones: cal.observaciones };
        } else {
          califsActuales.push({
            ...cal,
            actividadId: mappedActId,
            estudianteId: mappedEstId,
          });
          califsNuevas++;
        }
      }

      // 8. Mapear y unir Evaluaciones Profundas
      for (const ep of (data.evaluacionesProfundas || []) as EvaluacionProfundaDetalle[]) {
        const mappedActId = actMap.get(ep.actividadId) || ep.actividadId;
        const nuevosEstDatos: EvaluacionProfundaDetalle['estudiantesDatos'] = {};
        for (const [eId, datos] of Object.entries(ep.estudiantesDatos || {})) {
          nuevosEstDatos[estMap.get(eId) || eId] = datos;
        }
        const epNorm: EvaluacionProfundaDetalle = {
          ...ep,
          actividadId: mappedActId,
          estudiantesDatos: nuevosEstDatos,
        };
        const idx = evalsActuales.findIndex(x => x.actividadId === mappedActId);
        if (idx >= 0) evalsActuales[idx] = epNorm;
        else evalsActuales.push(epNorm);
      }

      this.set(STORAGE_KEYS.ANIOS, aniosActuales);
      this.set(STORAGE_KEYS.CATEGORIAS, catsActuales);
      this.set(STORAGE_KEYS.CURSOS, cursosActuales);
      this.set(STORAGE_KEYS.ASIGNATURAS, asigsActuales);
      this.set(STORAGE_KEYS.ESTUDIANTES, estsActuales);
      this.set(STORAGE_KEYS.ACTIVIDADES, actsActuales);
      this.set(STORAGE_KEYS.CALIFICACIONES, califsActuales);
      this.set(STORAGE_KEYS.EVALUACIONES_PROFUNDAS, evalsActuales);

      return {
        ok: true,
        mensaje: 'Datos combinados exitosamente con tu base de datos actual.',
        count: {
          anios: aniosNuevos,
          cursos: cursosNuevos,
          estudiantes: estsNuevos,
          actividades: actsNuevas,
          calificaciones: califsNuevas,
        },
      };
    } catch (err: any) {
      return {
        ok: false,
        mensaje: `Error al combinar los datos: ${err.message || 'Formato inválido'}`,
      };
    }
  }
}
