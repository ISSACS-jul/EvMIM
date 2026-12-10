import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Estudiante } from '../../types';
import { AnalisisPreguntaItem } from '../../services/evaluadorProfundoCalculo';

interface TablaPreguntasProps {
  estudiantes: Estudiante[];
  totalPreguntasOriginal: number;
  totalPreguntasEvaluadas: number;
  preguntasExcluidas: number[];
  respuestasPorPregunta: Record<string, Record<number, boolean>>;
  analisisPreguntas: AnalisisPreguntaItem[];
  notaAprobatoria: number;
  getAciertosEst: (estId: string) => number;
  calcularNota: (estId: string) => number;
  onToggleExcluirPregunta: (preguntaNum: number) => void;
  onToggleRespuestaPregunta: (estId: string, pregNum: number) => void;
  onMarcarTodasEstudiante: (estId: string, valor: boolean) => void;
}

export const TablaPreguntas: React.FC<TablaPreguntasProps> = ({
  estudiantes,
  totalPreguntasOriginal,
  totalPreguntasEvaluadas,
  preguntasExcluidas,
  respuestasPorPregunta,
  analisisPreguntas,
  notaAprobatoria,
  getAciertosEst,
  calcularNota,
  onToggleExcluirPregunta,
  onToggleRespuestaPregunta,
  onMarcarTodasEstudiante,
}) => {
  return (
    <div className="space-y-4">
      {analisisPreguntas.some(p => !p.excluida && p.porcentaje < 30) && (
        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center justify-between text-xs text-amber-300 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>
              <b>Alerta Pedagógica:</b> Algunas preguntas tienen menos del 30% de aciertos en todo el grupo. Puedes hacer clic en "Anular" en la cabecera para excluirlas de la calificación sin perjudicar al grupo.
            </span>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-700/80 overflow-x-auto shadow-sm">
        <table className="w-full text-xs text-left border-collapse">
          <thead className="bg-slate-800 text-slate-300 uppercase font-bold text-[10px] tracking-wider border-b border-slate-700">
            <tr>
              <th className="py-3 px-4 min-w-[180px] sticky left-0 bg-slate-800 z-10">Estudiante</th>
              {Array.from({ length: totalPreguntasOriginal }, (_, i) => i + 1).map(p => {
                const excluida = preguntasExcluidas.includes(p);
                const stat = analisisPreguntas.find(a => a.numero === p);
                const pct = stat ? stat.porcentaje : 0;

                return (
                  <th
                    key={p}
                    className={`py-2 px-1 text-center min-w-[48px] border-l border-slate-700/60 ${
                      excluida ? 'bg-rose-950/40 text-slate-500 line-through' : ''
                    }`}
                  >
                    <div className="text-[10px] font-bold">P{p}</div>
                    <div
                      className={`text-[9px] font-mono mt-0.5 ${
                        excluida
                          ? 'text-slate-600'
                          : pct >= 60
                          ? 'text-emerald-400'
                          : pct >= 40
                          ? 'text-amber-400'
                          : 'text-rose-400 font-black'
                      }`}
                    >
                      {pct}%
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleExcluirPregunta(p)}
                      className={`mt-1 text-[8px] px-1 py-0.5 rounded transition ${
                        excluida
                          ? 'bg-emerald-600/30 text-emerald-300 hover:bg-emerald-600/50'
                          : 'bg-slate-700 text-slate-400 hover:text-rose-300 hover:bg-rose-950/50'
                      }`}
                      title={excluida ? 'Restaurar pregunta' : 'Anular esta pregunta para el cálculo'}
                    >
                      {excluida ? 'Activar' : 'Anular'}
                    </button>
                  </th>
                );
              })}
              <th className="py-3 px-3 text-center min-w-[70px] border-l border-slate-700">Aciertos</th>
              <th className="py-3 px-3 text-center min-w-[80px]">Nota</th>
              <th className="py-3 px-2 text-center min-w-[70px]">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800 text-slate-300">
            {estudiantes.map(est => {
              const respuestas = respuestasPorPregunta[est.id] || {};
              const aciertos = getAciertosEst(est.id);
              const nota = calcularNota(est.id);
              const aprueba = nota >= notaAprobatoria;

              return (
                <tr key={est.id} className="hover:bg-slate-800/40 transition">
                  <td className="py-2.5 px-4 font-semibold text-slate-200 sticky left-0 bg-slate-900 z-10 border-r border-slate-800 truncate max-w-[200px]">
                    {est.apellido}, {est.nombre}
                  </td>

                  {Array.from({ length: totalPreguntasOriginal }, (_, i) => i + 1).map(p => {
                    const correcta = Boolean(respuestas[p]);
                    const excluida = preguntasExcluidas.includes(p);

                    return (
                      <td
                        key={p}
                        className={`py-2 px-1 text-center border-l border-slate-800 ${
                          excluida ? 'bg-slate-900/60 opacity-40' : ''
                        }`}
                      >
                        <button
                          type="button"
                          disabled={excluida}
                          onClick={() => onToggleRespuestaPregunta(est.id, p)}
                          className={`w-7 h-7 rounded-lg text-xs font-bold transition flex items-center justify-center mx-auto ${
                            excluida
                              ? 'text-slate-600 cursor-not-allowed'
                              : correcta
                              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 shadow-sm'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-600 hover:text-slate-400 border border-slate-700/60'
                          }`}
                          title={excluida ? 'Pregunta anulada' : correcta ? 'Correcta' : 'Incorrecta'}
                        >
                          {correcta ? '✓' : '—'}
                        </button>
                      </td>
                    );
                  })}

                  <td className="py-2.5 px-3 text-center font-bold text-sky-400 border-l border-slate-800">
                    {aciertos} / {totalPreguntasEvaluadas}
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-lg text-xs font-black border ${
                        aprueba
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      }`}
                    >
                      {nota.toFixed(2)}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 text-center">
                    <button
                      type="button"
                      onClick={() => onMarcarTodasEstudiante(est.id, true)}
                      className="p-1 text-slate-400 hover:text-emerald-300 text-[10px] bg-slate-800 rounded"
                      title="Marcar todas correctas"
                    >
                      ✓ Todos
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
