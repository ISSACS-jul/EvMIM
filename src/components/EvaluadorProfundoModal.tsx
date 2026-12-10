import React, { useState, useEffect, useMemo } from 'react';
import { X, CheckCircle, HelpCircle, Save, Sparkles, RefreshCw, Info } from 'lucide-react';
import { Actividad, Curso, EvaluacionProfundaDetalle, CriterioRubrica } from '../types';
import { DatabaseService } from '../services/db';
import { confirmarAccion } from './ConfirmModal';
import {
  ModoEvaluacionProfunda,
  calcularTotalPreguntasEvaluadas,
  obtenerAciertosEstudiante,
  calcularMejorAciertoGrupo,
  calcularAciertosReferencia,
  calcularNotaEstudianteProfunda,
  analizarPreguntasGrupo,
} from '../services/evaluadorProfundoCalculo';
import { EvaluadorProfundoConfig } from './evaluador/EvaluadorProfundoConfig';
import { TablaAciertos } from './evaluador/TablaAciertos';
import { TablaRubrica } from './evaluador/TablaRubrica';
import { TablaPreguntas } from './evaluador/TablaPreguntas';

interface EvaluadorProfundoModalProps {
  isOpen: boolean;
  onClose: () => void;
  actividadInicial?: Actividad | null;
  cursoInicial?: Curso | null;
  onSaved?: () => void;
}

export const EvaluadorProfundoModal: React.FC<EvaluadorProfundoModalProps> = ({
  isOpen,
  onClose,
  actividadInicial,
  cursoInicial,
  onSaved,
}) => {
  const config = DatabaseService.obtenerConfiguracion();
  const anios = DatabaseService.obtenerAnios();
  const todosCursos = DatabaseService.obtenerCursos();
  const todasAsignaturas = DatabaseService.obtenerAsignaturas();

  const [selectedAnioId, setSelectedAnioId] = useState<string>(
    cursoInicial ? cursoInicial.anioId || anios[0]?.id || '' : anios[0]?.id || ''
  );
  const cursosDelAnio = todosCursos.filter(c => c.anioId === selectedAnioId);

  const [selectedCursoId, setSelectedCursoId] = useState<string>(
    cursoInicial ? cursoInicial.id : cursosDelAnio[0]?.id || ''
  );
  const cursoActivo = todosCursos.find(c => c.id === selectedCursoId) || cursosDelAnio[0];

  const asignaturasDelCurso = todasAsignaturas.filter(a => a.cursoId === selectedCursoId);
  const [selectedAsignaturaId, setSelectedAsignaturaId] = useState<string>(
    asignaturasDelCurso[0]?.id || ''
  );

  const actividadesDisponibles = DatabaseService.obtenerActividades(
    selectedAsignaturaId || selectedCursoId
  );

  const [selectedActividadId, setSelectedActividadId] = useState<string>(
    actividadInicial?.id || actividadesDisponibles[0]?.id || ''
  );
  const actividadActiva =
    DatabaseService.obtenerActividades().find(a => a.id === selectedActividadId) ||
    actividadInicial ||
    actividadesDisponibles[0];

  const estudiantes = useMemo(() => {
    if (!cursoActivo) return [];
    return DatabaseService.obtenerEstudiantes(selectedAsignaturaId || cursoActivo.id);
  }, [cursoActivo?.id, selectedAsignaturaId]);

  const [modo, setModo] = useState<ModoEvaluacionProfunda>('aciertos');
  const [totalPreguntasOriginal, setTotalPreguntasOriginal] = useState<number>(20);
  const [preguntasExcluidas, setPreguntasExcluidas] = useState<number[]>([]);
  const [normalizacionActiva, setNormalizacionActiva] = useState<boolean>(false);
  const [estudianteReferenciaId, setEstudianteReferenciaId] = useState<string>('auto');
  const [bonificacionPuntos, setBonificacionPuntos] = useState<number>(0);

  const [criteriosRubrica, setCriteriosRubrica] = useState<CriterioRubrica[]>([
    { id: 'crit_1', nombre: 'Presentación y orden', pesoPorcentaje: 20 },
    { id: 'crit_2', nombre: 'Desarrollo y contenido', pesoPorcentaje: 50 },
    { id: 'crit_3', nombre: 'Argumentación / Conclusiones', pesoPorcentaje: 30 },
  ]);

  const [aciertosPorEstudiante, setAciertosPorEstudiante] = useState<Record<string, number>>({});
  const [respuestasPorPregunta, setRespuestasPorPregunta] = useState<
    Record<string, Record<number, boolean>>
  >({});
  const [notasRubrica, setNotasRubrica] = useState<Record<string, Record<string, number>>>({});
  const [mensajeExito, setMensajeExito] = useState<string | null>(null);

  useEffect(() => {
    if (!actividadActiva) return;
    const guardado = DatabaseService.obtenerEvaluacionProfunda(actividadActiva.id);
    if (guardado) {
      setModo(guardado.modo);
      setTotalPreguntasOriginal(guardado.totalPreguntasOriginal || 20);
      setPreguntasExcluidas(guardado.preguntasExcluidas || []);
      setNormalizacionActiva(Boolean(guardado.normalizacionActiva));
      setEstudianteReferenciaId(guardado.estudianteReferenciaId || 'auto');
      setBonificacionPuntos(guardado.bonificacionPuntos || 0);
      if (guardado.criteriosRubrica && guardado.criteriosRubrica.length > 0) {
        setCriteriosRubrica(guardado.criteriosRubrica);
      }

      const aciertosMap: Record<string, number> = {};
      const respuestasMap: Record<string, Record<number, boolean>> = {};
      const rubricaMap: Record<string, Record<string, number>> = {};

      for (const [eId, datos] of Object.entries(guardado.estudiantesDatos || {})) {
        if (datos.aciertosDirectos !== undefined) aciertosMap[eId] = datos.aciertosDirectos;
        if (datos.respuestasPorPregunta) respuestasMap[eId] = datos.respuestasPorPregunta;
        if (datos.notasRubrica) rubricaMap[eId] = datos.notasRubrica;
      }

      setAciertosPorEstudiante(aciertosMap);
      setRespuestasPorPregunta(respuestasMap);
      setNotasRubrica(rubricaMap);
    } else {
      const calificacionesExistentes = DatabaseService.obtenerCalificaciones(actividadActiva.id);
      if (calificacionesExistentes.length > 0) {
        const map: Record<string, number> = {};
        calificacionesExistentes.forEach(c => {
          const ratio = (c.nota - config.minNota) / (config.maxNota - config.minNota);
          map[c.estudianteId] = Math.round(Math.max(0, Math.min(20, ratio * 20)));
        });
        setAciertosPorEstudiante(map);
      }
    }
  }, [actividadActiva?.id]);

  const paramsCalculo = useMemo(
    () => ({
      modo,
      totalPreguntasOriginal,
      preguntasExcluidas,
      normalizacionActiva,
      estudianteReferenciaId,
      bonificacionPuntos,
      criteriosRubrica,
      aciertosPorEstudiante,
      respuestasPorPregunta,
      notasRubrica,
      config,
    }),
    [
      modo,
      totalPreguntasOriginal,
      preguntasExcluidas,
      normalizacionActiva,
      estudianteReferenciaId,
      bonificacionPuntos,
      criteriosRubrica,
      aciertosPorEstudiante,
      respuestasPorPregunta,
      notasRubrica,
      config,
    ]
  );

  const totalPreguntasEvaluadas = calcularTotalPreguntasEvaluadas(
    totalPreguntasOriginal,
    preguntasExcluidas
  );
  const mejorAciertoGrupo = useMemo(
    () => calcularMejorAciertoGrupo(estudiantes, paramsCalculo),
    [estudiantes, paramsCalculo]
  );
  const aciertosReferencia = useMemo(
    () => calcularAciertosReferencia(estudiantes, paramsCalculo),
    [estudiantes, paramsCalculo]
  );
  const sumaPesosRubrica = useMemo(
    () => criteriosRubrica.reduce((acc, c) => acc + (Number(c.pesoPorcentaje) || 0), 0),
    [criteriosRubrica]
  );

  const getAciertosEst = (estId: string) => obtenerAciertosEstudiante(estId, paramsCalculo);
  const calcularNota = (estId: string) =>
    calcularNotaEstudianteProfunda(estId, aciertosReferencia, paramsCalculo);

  const notasCalculadas = useMemo(
    () => estudiantes.map(e => ({ estudiante: e, nota: calcularNota(e.id) })),
    [estudiantes, aciertosReferencia, paramsCalculo]
  );

  const promedioGrupo =
    notasCalculadas.length > 0
      ? Number((notasCalculadas.reduce((a, b) => a + b.nota, 0) / notasCalculadas.length).toFixed(2))
      : 0;
  const aprobadosCount = notasCalculadas.filter(n => n.nota >= config.notaAprobatoria).length;

  const analisisPreguntas = useMemo(
    () =>
      modo === 'preguntas'
        ? analizarPreguntasGrupo(
            estudiantes,
            totalPreguntasOriginal,
            respuestasPorPregunta,
            preguntasExcluidas
          )
        : [],
    [modo, estudiantes, totalPreguntasOriginal, respuestasPorPregunta, preguntasExcluidas]
  );

  const handleGuardarBorrador = () => {
    if (!actividadActiva) return;
    const estudiantesDatos: EvaluacionProfundaDetalle['estudiantesDatos'] = {};
    for (const est of estudiantes) {
      estudiantesDatos[est.id] = {
        aciertosDirectos: aciertosPorEstudiante[est.id] || 0,
        respuestasPorPregunta: respuestasPorPregunta[est.id] || {},
        notasRubrica: notasRubrica[est.id] || {},
        notaCalculada: calcularNota(est.id),
      };
    }

    DatabaseService.guardarEvaluacionProfunda({
      id: 'ep_' + actividadActiva.id,
      actividadId: actividadActiva.id,
      modo,
      totalPreguntasOriginal,
      totalPreguntasEvaluadas,
      preguntasExcluidas,
      criteriosRubrica,
      normalizacionActiva,
      estudianteReferenciaId,
      bonificacionPuntos,
      estudiantesDatos,
      fechaModificacion: new Date().toISOString(),
    });
    setMensajeExito('¡Borrador de análisis guardado con éxito!');
    setTimeout(() => setMensajeExito(null), 2500);
  };

  const handlePublicarCalificaciones = () => {
    if (!actividadActiva) return;
    handleGuardarBorrador();

    const lote = estudiantes.map(e => ({
      actividadId: actividadActiva.id,
      estudianteId: e.id,
      nota: calcularNota(e.id),
      observaciones:
        modo === 'rubrica'
          ? `Evaluador Profundo (Rúbrica: ${criteriosRubrica.length} apartados)`
          : normalizacionActiva
          ? `Evaluador Profundo (${getAciertosEst(e.id)}/${totalPreguntasEvaluadas} aciertos con curva normalizada)`
          : `Evaluador Profundo (${getAciertosEst(e.id)}/${totalPreguntasEvaluadas} aciertos)`,
    }));

    DatabaseService.guardarLoteCalificaciones(lote);
    setMensajeExito('¡Calificaciones oficiales publicadas en la Planilla con éxito!');
    setTimeout(() => {
      onSaved?.();
      onClose();
    }, 1200);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-2 md:p-5 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl max-w-6xl w-full max-h-[94vh] flex flex-col my-auto overflow-hidden">
        {/* Encabezado */}
        <div className="bg-gradient-to-r from-sky-900 via-slate-800 to-slate-900 px-6 py-4 border-b border-slate-700 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-100">Evaluador Profundo</h2>
                <span className="text-[10px] uppercase font-bold tracking-wider bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-md">
                  Análisis & Normalización
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Calificación analítica por aciertos, reactivos pregunta por pregunta, ajuste de curvas y anulación de preguntas
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-700/60 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {mensajeExito && (
          <div className="bg-emerald-500/20 border-b border-emerald-500/40 px-6 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <CheckCircle className="w-4 h-4 flex-shrink-0" />
            <span>{mensajeExito}</span>
          </div>
        )}

        <EvaluadorProfundoConfig
          anios={anios}
          selectedAnioId={selectedAnioId}
          onSelectAnio={id => {
            setSelectedAnioId(id);
            const cursos = todosCursos.filter(c => c.anioId === id);
            if (cursos.length > 0) setSelectedCursoId(cursos[0].id);
          }}
          cursosDelAnio={cursosDelAnio}
          selectedCursoId={selectedCursoId}
          onSelectCurso={id => {
            setSelectedCursoId(id);
            const asigs = todasAsignaturas.filter(a => a.cursoId === id);
            if (asigs.length > 0) setSelectedAsignaturaId(asigs[0].id);
          }}
          asignaturasDelCurso={asignaturasDelCurso}
          selectedAsignaturaId={selectedAsignaturaId}
          onSelectAsignatura={setSelectedAsignaturaId}
          actividadesDisponibles={actividadesDisponibles}
          selectedActividadId={selectedActividadId}
          onSelectActividad={setSelectedActividadId}
          estudiantes={estudiantes}
          modo={modo}
          onChangeModo={setModo}
          totalPreguntasOriginal={totalPreguntasOriginal}
          onChangeTotalPreguntas={setTotalPreguntasOriginal}
          totalPreguntasEvaluadas={totalPreguntasEvaluadas}
          preguntasExcluidasCount={preguntasExcluidas.length}
          bonificacionPuntos={bonificacionPuntos}
          onChangeBonificacion={setBonificacionPuntos}
          normalizacionActiva={normalizacionActiva}
          onChangeNormalizacion={setNormalizacionActiva}
          estudianteReferenciaId={estudianteReferenciaId}
          onChangeEstudianteReferencia={setEstudianteReferenciaId}
          mejorAciertoGrupo={mejorAciertoGrupo}
          getAciertosEst={getAciertosEst}
          criteriosRubrica={criteriosRubrica}
          onChangeCriteriosRubrica={setCriteriosRubrica}
          sumaPesosRubrica={sumaPesosRubrica}
          config={config}
        />

        {/* Resumen KPI en Vivo */}
        <div className="bg-slate-850 px-6 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs flex-wrap gap-3 flex-shrink-0">
          <div className="flex items-center gap-4">
            <span className="text-slate-400">
              Promedio Resultante: <b className="text-sky-400 text-sm">{promedioGrupo.toFixed(2)}</b>
            </span>
            <span className="text-slate-400">
              Aprobados: <b className="text-emerald-400 text-sm">{aprobadosCount}</b> de {estudiantes.length} (
              {estudiantes.length > 0 ? Math.round((aprobadosCount / estudiantes.length) * 100) : 0}%)
            </span>
            <span className="text-slate-400">
              Fórmula activa:{' '}
              <code className="text-slate-300 bg-slate-900 px-1.5 py-0.5 rounded text-[11px] font-mono">
                {modo === 'rubrica'
                  ? `∑(Nota_i × Peso_i) / ${sumaPesosRubrica}%${bonificacionPuntos > 0 ? ` + ${bonificacionPuntos}` : ''}`
                  : `((${config.maxNota} - ${config.minNota}) / ${normalizacionActiva ? aciertosReferencia : totalPreguntasEvaluadas}) × Aciertos + ${config.minNota}`}
              </code>
            </span>
          </div>

          <button
            onClick={async () => {
              const ok = await confirmarAccion({
                titulo: 'Restablecer evaluación',
                mensaje: '¿Restablecer todas las respuestas a cero?',
                textoConfirmar: 'Sí, restablecer',
                variante: 'advertencia',
              });
              if (ok) {
                setAciertosPorEstudiante({});
                setRespuestasPorPregunta({});
                setNotasRubrica({});
              }
            }}
            className="text-slate-400 hover:text-rose-300 text-xs flex items-center gap-1 transition"
          >
            <RefreshCw className="w-3 h-3" /> Limpiar Todo
          </button>
        </div>

        {/* Contenido Central */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {estudiantes.length === 0 ? (
            <div className="text-center py-20 text-slate-500">
              <HelpCircle className="w-12 h-12 mx-auto mb-2 opacity-30" />
              <p className="font-semibold text-slate-400">No hay estudiantes en este curso/materia.</p>
            </div>
          ) : modo === 'aciertos' ? (
            <TablaAciertos
              estudiantes={estudiantes}
              aciertosPorEstudiante={aciertosPorEstudiante}
              totalPreguntasOriginal={totalPreguntasOriginal}
              totalPreguntasEvaluadas={totalPreguntasEvaluadas}
              notaAprobatoria={config.notaAprobatoria}
              calcularNota={calcularNota}
              onChangeAciertos={(estId, aciertos) =>
                setAciertosPorEstudiante(prev => ({ ...prev, [estId]: aciertos }))
              }
            />
          ) : modo === 'rubrica' ? (
            <TablaRubrica
              estudiantes={estudiantes}
              criteriosRubrica={criteriosRubrica}
              notasRubrica={notasRubrica}
              config={config}
              calcularNota={calcularNota}
              onChangeNotaCriterio={(estId, critId, nota) =>
                setNotasRubrica(prev => ({
                  ...prev,
                  [estId]: { ...(prev[estId] || {}), [critId]: nota },
                }))
              }
            />
          ) : (
            <TablaPreguntas
              estudiantes={estudiantes}
              totalPreguntasOriginal={totalPreguntasOriginal}
              totalPreguntasEvaluadas={totalPreguntasEvaluadas}
              preguntasExcluidas={preguntasExcluidas}
              respuestasPorPregunta={respuestasPorPregunta}
              analisisPreguntas={analisisPreguntas}
              notaAprobatoria={config.notaAprobatoria}
              getAciertosEst={getAciertosEst}
              calcularNota={calcularNota}
              onToggleExcluirPregunta={p =>
                setPreguntasExcluidas(prev =>
                  prev.includes(p) ? prev.filter(item => item !== p) : [...prev, p]
                )
              }
              onToggleRespuestaPregunta={(estId, pregNum) =>
                setRespuestasPorPregunta(prev => {
                  const estResp = { ...(prev[estId] || {}) };
                  estResp[pregNum] = !estResp[pregNum];
                  return { ...prev, [estId]: estResp };
                })
              }
              onMarcarTodasEstudiante={(estId, valor) =>
                setRespuestasPorPregunta(prev => {
                  const estResp: Record<number, boolean> = {};
                  for (let i = 1; i <= totalPreguntasOriginal; i++) estResp[i] = valor;
                  return { ...prev, [estId]: estResp };
                })
              }
            />
          )}
        </div>

        {/* Barra de Acciones */}
        <div className="bg-slate-800/90 px-6 py-3.5 border-t border-slate-700 flex items-center justify-between flex-wrap gap-3 flex-shrink-0">
          <div className="text-xs text-slate-400 flex items-center gap-2">
            <Info className="w-4 h-4 text-sky-400" />
            <span>Al publicar, las notas calculadas se sincronizan de inmediato con la Planilla y Fichas.</span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleGuardarBorrador}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition border border-slate-600"
            >
              <Save className="w-3.5 h-3.5" /> Guardar Borrador
            </button>

            <button
              type="button"
              onClick={handlePublicarCalificaciones}
              className="px-5 py-2 bg-gradient-to-r from-sky-600 to-sky-500 hover:from-sky-500 hover:to-sky-400 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-sky-600/20 transition"
            >
              <CheckCircle className="w-4 h-4" /> Aplicar y Publicar en Planilla
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
