import React, { useState, useMemo } from 'react';
import { BarChart2, ClipboardList, Activity, Layers } from 'lucide-react';
import {
  Curso,
  Actividad,
  Asignatura,
  Estudiante,
  CategoriaEvaluacion,
  ConfiguracionSistema,
} from '../../types';
import { DatabaseService } from '../../services/db';
import {
  calcularMetricasGeneralesPeriodo,
  calcularMetricasPorCategoria,
  calcularMetricasPorActividad,
} from '../../services/analyticsGraficos';
import { BoxPlotChart, PieChart, RadarChart, BarChartSimple } from '../Charts';

interface CursoTabAnaliticaProps {
  curso: Curso;
  activeAsignatura: Asignatura | null;
  periodo: number;
  config: ConfiguracionSistema;
  categorias: CategoriaEvaluacion[];
  estudiantes: Estudiante[];
  actividades: Actividad[];
}

export const CursoTabAnalitica: React.FC<CursoTabAnaliticaProps> = ({
  curso,
  activeAsignatura,
  periodo,
  config,
  categorias,
  estudiantes,
  actividades,
}) => {
  const [analiticaModo, setAnaliticaModo] = useState<'general' | 'categoria' | 'actividad'>('general');
  const [analiticaCatId, setAnaliticaCatId] = useState<string>('');
  const [analiticaActId, setAnaliticaActId] = useState<string>('');

  const calificaciones = DatabaseService.obtenerCalificaciones();

  const general = useMemo(
    () => calcularMetricasGeneralesPeriodo(estudiantes, actividades, categorias, calificaciones, config),
    [estudiantes, actividades, categorias, calificaciones, config]
  );

  const currentCatId = analiticaCatId || categorias[0]?.id || '';
  const catActiva = categorias.find(c => c.id === currentCatId) || categorias[0];
  const datosCat = useMemo(
    () => calcularMetricasPorCategoria(currentCatId, estudiantes, actividades, calificaciones),
    [currentCatId, estudiantes, actividades, calificaciones]
  );

  const currentActId = analiticaActId || actividades[0]?.id || '';
  const actividadActiva = actividades.find(a => a.id === currentActId) || actividades[0];
  const datosAct = useMemo(
    () => calcularMetricasPorActividad(actividadActiva?.id || '', estudiantes, calificaciones),
    [actividadActiva?.id, estudiantes, calificaciones]
  );

  if (general.todasLasNotas.length === 0) {
    return (
      <div className="text-center py-16 text-slate-600">
        <BarChart2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="font-medium text-slate-500">
          Sin datos para analizar en {activeAsignatura?.nombre || curso.nombre} (Periodo {periodo})
        </p>
        <p className="text-xs text-slate-600 mt-1">
          Ingresa calificaciones en las actividades para desbloquear las métricas y gráficos.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-slate-700/80 pb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">Modo de Análisis:</span>
          <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700">
            {[
              { id: 'general', label: 'General y Resumen', icon: Layers },
              { id: 'categoria', label: 'Por Tipo de Trabajo', icon: Activity },
              { id: 'actividad', label: 'Por Actividad Específica', icon: ClipboardList },
            ].map(m => {
              const Icon = m.icon;
              const activo = analiticaModo === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setAnaliticaModo(m.id as 'general' | 'categoria' | 'actividad')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                    activo
                      ? 'bg-sky-600 text-white shadow'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="text-xs text-slate-400 flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700">
            Periodo <b className="text-sky-400">{periodo}</b>
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700">
            {activeAsignatura?.nombre || curso.nombre}
          </span>
        </div>
      </div>

      {/* VISTA 1: GENERAL */}
      {analiticaModo === 'general' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl">
              <div className="text-xs text-slate-400 mb-1 flex items-center justify-between">
                <span>Promedio General</span>
                <span className="text-[10px] text-emerald-400 font-semibold bg-emerald-500/10 px-1.5 py-0.5 rounded">
                  Planilla
                </span>
              </div>
              <div className="text-2xl font-black text-sky-400">{general.promedioGeneral.toFixed(2)}</div>
              <div className="text-[11px] text-slate-500 mt-1">
                Ponderado exacto de {general.estudiantesConNota.length} estudiantes
              </div>
            </div>

            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl">
              <div className="text-xs text-slate-400 mb-1">Tasa de Aprobación</div>
              <div className="text-2xl font-black text-emerald-400">{general.tasaAprobacion}%</div>
              <div className="text-[11px] text-slate-500 mt-1">
                {general.aprobadosCount} de {general.estudiantesConNota.length} aprobados (≥ {config.notaAprobatoria})
              </div>
            </div>

            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl">
              <div className="text-xs text-slate-400 mb-1">Rango de Notas</div>
              <div className="text-2xl font-black text-slate-100">
                {general.notaMinima} — {general.notaMaxima}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                Escala: {config.minNota} a {config.maxNota}
              </div>
            </div>

            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl">
              <div className="text-xs text-slate-400 mb-1">Actividades Calificadas</div>
              <div className="text-2xl font-black text-slate-100">
                {general.actividadesCalificadasCount} / {actividades.length}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {general.todasLasNotas.length} calificaciones registradas
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl shadow-sm">
              <RadarChart
                titulo="Desempeño Promedio por Tipo de Trabajo (Telaraña)"
                indicadores={general.radarIndicadores}
                datos={general.radarDatos}
              />
            </div>
            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl shadow-sm">
              <PieChart titulo="Distribución de Rendimiento Académico" datos={general.rangos} />
            </div>
          </div>

          <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl shadow-sm">
            <BoxPlotChart
              titulo="Diagrama de Caja y Bigotes: Dispersión por Tipo de Actividad"
              nombresCategorias={general.nombresCategoriasBoxPlot}
              datos={general.datosBoxPlotCategorias}
              minNota={config.minNota}
              maxNota={config.maxNota}
            />
          </div>
        </div>
      )}

      {/* VISTA 2: POR CATEGORÍA */}
      {analiticaModo === 'categoria' && (
        <div className="space-y-5">
          <div className="flex gap-2 flex-wrap items-center">
            <span className="text-xs text-slate-400 font-semibold mr-1">Seleccionar Tipo:</span>
            {categorias.map(cat => {
              const activa = cat.id === currentCatId;
              return (
                <button
                  key={cat.id}
                  onClick={() => setAnaliticaCatId(cat.id)}
                  className={`text-xs px-3 py-1.5 rounded-xl border font-semibold flex items-center gap-1.5 transition ${
                    activa
                      ? 'bg-sky-600 border-sky-500 text-white shadow'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                  {cat.nombre} ({cat.pesoPorcentaje}%)
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl">
              <div className="text-xs text-slate-400 mb-1">Promedio en {catActiva?.nombre}</div>
              <div className="text-2xl font-black text-sky-400">{datosCat.promedio.toFixed(2)}</div>
            </div>
            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl">
              <div className="text-xs text-slate-400 mb-1">Peso en el Periodo</div>
              <div className="text-2xl font-black text-slate-100">{catActiva?.pesoPorcentaje}%</div>
            </div>
            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl">
              <div className="text-xs text-slate-400 mb-1">Actividades de este Tipo</div>
              <div className="text-2xl font-black text-slate-100">{datosCat.totalActividades}</div>
            </div>
            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl">
              <div className="text-xs text-slate-400 mb-1">Estudiantes Evaluados</div>
              <div className="text-2xl font-black text-slate-100">{datosCat.estudiantesConNotaCat.length}</div>
            </div>
          </div>

          {datosCat.actsDeCatConNotas.length === 0 ? (
            <div className="text-center py-12 text-slate-500 bg-slate-800 rounded-xl border border-slate-700">
              Sin actividades calificadas en {catActiva?.nombre} para el Periodo {periodo}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl shadow-sm">
                <BoxPlotChart
                  titulo={`Caja y Bigotes de Actividades en ${catActiva?.nombre}`}
                  nombresCategorias={datosCat.actsDeCatConNotas.map(x => x.titulo.slice(0, 14) + '…')}
                  datos={datosCat.actsDeCatConNotas.map(x => x.notas)}
                  minNota={config.minNota}
                  maxNota={config.maxNota}
                />
              </div>
              <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl shadow-sm">
                <BarChartSimple
                  titulo={`Promedio por Estudiante en ${catActiva?.nombre}`}
                  categorias={datosCat.estudiantesConNotaCat.map(e => e.estudiante.apellido)}
                  valores={datosCat.estudiantesConNotaCat.map(e => Number(e.nota.toFixed(2)))}
                  color={catActiva?.color || '#38bdf8'}
                  min={config.minNota}
                  max={config.maxNota}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* VISTA 3: POR ACTIVIDAD ESPECÍFICA */}
      {analiticaModo === 'actividad' && (
        <div className="space-y-5">
          <div className="flex gap-2 flex-wrap items-center">
            <span className="text-xs text-slate-400 font-semibold mr-1">Seleccionar Actividad:</span>
            {actividades.map(act => {
              const activa = act.id === (actividadActiva?.id || '');
              return (
                <button
                  key={act.id}
                  onClick={() => setAnaliticaActId(act.id)}
                  className={`text-xs px-3 py-1.5 rounded-xl border font-semibold transition truncate max-w-xs ${
                    activa
                      ? 'bg-sky-600 border-sky-500 text-white shadow'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {act.titulo}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl">
              <div className="text-xs text-slate-400 mb-1">Promedio</div>
              <div className="text-2xl font-black text-sky-400">{datosAct.promedio.toFixed(2)}</div>
            </div>
            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl">
              <div className="text-xs text-slate-400 mb-1">Mediana (Q2)</div>
              <div className="text-2xl font-black text-amber-400">{datosAct.mediana.toFixed(1)}</div>
            </div>
            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl">
              <div className="text-xs text-slate-400 mb-1">Nota Máxima</div>
              <div className="text-2xl font-black text-emerald-400">{datosAct.maxima.toFixed(1)}</div>
            </div>
            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl">
              <div className="text-xs text-slate-400 mb-1">Nota Mínima</div>
              <div className="text-2xl font-black text-rose-400">{datosAct.minima.toFixed(1)}</div>
            </div>
            <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl">
              <div className="text-xs text-slate-400 mb-1">Estudiantes Calificados</div>
              <div className="text-2xl font-black text-slate-100">
                {datosAct.calificados.length} / {estudiantes.length}
              </div>
            </div>
          </div>

          {datosAct.notas.length === 0 ? (
            <div className="text-center py-12 text-slate-500 bg-slate-800 rounded-xl border border-slate-700">
              Sin notas registradas para esta actividad
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl shadow-sm">
                <BoxPlotChart
                  titulo={`Caja y Bigotes: ${actividadActiva?.titulo}`}
                  nombresCategorias={[actividadActiva?.titulo || 'Actividad']}
                  datos={[datosAct.notas]}
                  minNota={config.minNota}
                  maxNota={config.maxNota}
                />
              </div>
              <div className="bg-slate-800 border border-slate-700 p-4 rounded-xl shadow-sm">
                <BarChartSimple
                  titulo="Notas Individuales de Estudiantes"
                  categorias={datosAct.calificados.map(c => c.estudiante.apellido)}
                  valores={datosAct.calificados.map(c => c.nota)}
                  color="#38bdf8"
                  min={config.minNota}
                  max={config.maxNota}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
