import type React from 'react';
import type { ChangeEvent, RefObject } from 'react';
import { Plus, Calendar, FileText, Paperclip, X, Save, Trash2 } from 'lucide-react';
import type { Actividad, CategoriaEvaluacion } from '../types';

export interface FormularioActividad {
  titulo: string;
  descripcion: string;
  categoriaId: string;
  periodo: number;
  fechaActividad: string;
  fechaCalificacion: string;
  archivoNombre: string;
  archivoBase64: string;
}

const ESTILO_INPUT =
  'w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-sky-500 outline-none';

export const ESTILO_ETIQUETA = 'text-xs font-semibold text-slate-400 block mb-1';

export const CabeceraActividad: React.FC<{
  esEdicion: boolean;
  cursoNombre: string;
  periodo: number;
  onClose: () => void;
}> = ({ esEdicion, cursoNombre, periodo, onClose }) => (
  <div className="flex justify-between items-start mb-5 border-b border-slate-700 pb-3">
    <div>
      <h2 className="text-lg font-bold text-slate-100">
        {esEdicion ? 'Editar Actividad' : 'Nueva Actividad'}
      </h2>
      <p className="text-xs text-slate-500 mt-0.5">
        {cursoNombre} · Periodo {periodo}
      </p>
    </div>
    <button onClick={onClose} className="text-slate-500 hover:text-slate-200 transition p-1">
      <X className="w-5 h-5" />
    </button>
  </div>
);

interface CampoTextoProps {
  etiqueta: string;
  valor: string;
  onCambio: (valor: string) => void;
  placeholder: string;
  autoFocus?: boolean;
}

export const CampoTextoActividad: React.FC<CampoTextoProps> = ({
  etiqueta,
  valor,
  onCambio,
  placeholder,
  autoFocus,
}) => (
  <div>
    <label className={ESTILO_ETIQUETA}>{etiqueta}</label>
    <input
      type="text"
      value={valor}
      onChange={(e) => onCambio(e.target.value)}
      placeholder={placeholder}
      className={ESTILO_INPUT}
      autoFocus={autoFocus}
    />
  </div>
);

export const CampoSelectCategoria: React.FC<{
  categoriaId: string;
  categorias: CategoriaEvaluacion[];
  seleccionada?: CategoriaEvaluacion;
  onCambio: (valor: string) => void;
}> = ({ categoriaId, categorias, seleccionada, onCambio }) => (
  <div>
    <label className={ESTILO_ETIQUETA}>Etiqueta / Categoría</label>
    <select
      value={categoriaId}
      onChange={(e) => onCambio(e.target.value)}
      className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-xl text-sm text-slate-100 focus:ring-2 focus:ring-sky-500 outline-none cursor-pointer"
    >
      {categorias.map((c) => (
        <option key={c.id} value={c.id} className="bg-slate-800 text-slate-100">
          {c.nombre} ({c.pesoPorcentaje}%)
        </option>
      ))}
    </select>
    {seleccionada && (
      <div
        className="mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full"
        style={{ backgroundColor: seleccionada.color + '33', color: seleccionada.color }}
      >
        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: seleccionada.color }} />
        {seleccionada.nombre}
      </div>
    )}
  </div>
);

export const CampoSelectPeriodo: React.FC<{
  periodo: number;
  periodoActual: number;
  cantidadPeriodos: number;
  onCambio: (valor: number) => void;
}> = ({ periodo, periodoActual, cantidadPeriodos, onCambio }) => (
  <div>
    <label className={ESTILO_ETIQUETA}>Periodo</label>
    <select
      value={periodo}
      onChange={(e) => onCambio(parseInt(e.target.value))}
      className="w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-xl text-sm text-slate-100 focus:ring-2 focus:ring-sky-500 outline-none cursor-pointer"
    >
      {Array.from({ length: cantidadPeriodos }, (_, i) => i + 1).map((p) => (
        <option key={p} value={p} className="bg-slate-800 text-slate-100">
          Periodo {p}
          {p === periodoActual ? ' (actual)' : ''}
        </option>
      ))}
    </select>
  </div>
);

export const CampoFecha: React.FC<{
  etiqueta: string;
  valor: string;
  onCambio: (valor: string) => void;
}> = ({ etiqueta, valor, onCambio }) => (
  <div>
    <label className={ESTILO_ETIQUETA + ' flex items-center gap-1'}>
      <Calendar className="w-3 h-3" /> {etiqueta}
    </label>
    <input
      type="date"
      value={valor}
      onChange={(e) => onCambio(e.target.value)}
      className={ESTILO_INPUT}
    />
  </div>
);

export const CampoFechas: React.FC<{
  fechaActividad: string;
  fechaCalificacion: string;
  onFechaActividad: (valor: string) => void;
  onFechaCalificacion: (valor: string) => void;
}> = ({ fechaActividad, fechaCalificacion, onFechaActividad, onFechaCalificacion }) => (
  <div className="grid grid-cols-2 gap-3">
    <CampoFecha etiqueta="Fecha de Actividad" valor={fechaActividad} onCambio={onFechaActividad} />
    <CampoFecha
      etiqueta="Fecha de Calificación"
      valor={fechaCalificacion}
      onCambio={onFechaCalificacion}
    />
  </div>
);

export const CampoDescripcion: React.FC<{
  valor: string;
  onCambio: (valor: string) => void;
}> = ({ valor, onCambio }) => (
  <div>
    <label className={ESTILO_ETIQUETA + ' flex items-center gap-1'}>
      <FileText className="w-3 h-3" /> Descripción
    </label>
    <textarea
      value={valor}
      onChange={(e) => onCambio(e.target.value)}
      rows={2}
      placeholder="Breve descripción de la actividad, temas evaluados..."
      className={ESTILO_INPUT + ' resize-none'}
    />
  </div>
);

export const CampoAdjunto: React.FC<{
  archivoNombre: string;
  fileRef: RefObject<HTMLInputElement | null>;
  onSeleccionarArchivo: (evento: ChangeEvent<HTMLInputElement>) => void;
}> = ({ archivoNombre, fileRef, onSeleccionarArchivo }) => (
  <div>
    <label className={ESTILO_ETIQUETA + ' flex items-center gap-1'}>
      <Paperclip className="w-3 h-3" /> Archivo Adjunto (Rúbrica/Guía)
    </label>
    <div
      onClick={() => fileRef.current?.click()}
      className="cursor-pointer border-2 border-dashed border-slate-600 hover:border-sky-500 hover:bg-sky-500/5 rounded-lg px-4 py-3 text-center transition"
    >
      {archivoNombre ? (
        <div className="text-sm text-sky-400 flex items-center justify-center gap-2">
          <Paperclip className="w-4 h-4" /> {archivoNombre}
        </div>
      ) : (
        <div className="text-sm text-slate-500">
          Clic para seleccionar archivo (PDF, imagen...)
        </div>
      )}
    </div>
    <input
      ref={fileRef}
      type="file"
      className="hidden"
      onChange={onSeleccionarArchivo}
      accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
    />
  </div>
);

interface PieProps {
  esEdicion: boolean;
  puedeGuardar: boolean;
  onEliminar: () => void;
  onClose: () => void;
  onGuardar: () => void;
}

export const PieActividad: React.FC<PieProps> = ({
  esEdicion,
  puedeGuardar,
  onEliminar,
  onClose,
  onGuardar,
}) => (
  <div className="flex justify-between items-center mt-5 pt-4 border-t border-slate-700">
    <div>{esEdicion && <BotonEliminarActividad onEliminar={onEliminar} />}</div>
    <div className="flex gap-2">
      <BotonCancelar onClose={onClose} />
      <BotonGuardarActividad esEdicion={esEdicion} puedeGuardar={puedeGuardar} onGuardar={onGuardar} />
    </div>
  </div>
);

const BotonEliminarActividad: React.FC<{ onEliminar: () => void }> = ({ onEliminar }) => (
  <button
    type="button"
    onClick={onEliminar}
    className="px-3 py-2 text-rose-400 hover:bg-rose-500/20 border border-rose-500/30 rounded-xl text-sm font-medium flex items-center gap-1.5 transition"
  >
    <Trash2 className="w-4 h-4" /> Borrar
  </button>
);

const BotonCancelar: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <button
    onClick={onClose}
    className="px-4 py-2 border border-slate-700 rounded-xl text-sm text-slate-400 hover:bg-slate-700 transition"
  >
    Cancelar
  </button>
);

const BotonGuardarActividad: React.FC<{
  esEdicion: boolean;
  puedeGuardar: boolean;
  onGuardar: () => void;
}> = ({ esEdicion, puedeGuardar, onGuardar }) => (
  <button
    onClick={onGuardar}
    disabled={!puedeGuardar}
    className="px-5 py-2 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-xl text-sm font-medium flex items-center gap-2 shadow transition"
  >
    {esEdicion ? (
      <>
        <Save className="w-4 h-4" /> Guardar Cambios
      </>
    ) : (
      <>
        <Plus className="w-4 h-4" /> Crear Actividad
      </>
    )}
  </button>
);

export { crearFormularioInicial, formularioDesdeActividad, CAMPOS_ACTIVIDAD };

const CAMPOS_ACTIVIDAD = (form: FormularioActividad, cursoId: string) => ({
  cursoId,
  periodo: form.periodo ?? 1,
  categoriaId: form.categoriaId,
  titulo: form.titulo.trim(),
  descripcion: form.descripcion.trim(),
  fechaActividad: form.fechaActividad,
  fechaCalificacion: form.fechaCalificacion,
  archivoAdjuntoNombre: form.archivoNombre || undefined,
  archivoAdjuntoBase64: form.archivoBase64 || undefined,
});

function crearFormularioInicial(
  categorias: CategoriaEvaluacion[],
  periodo: number,
  hoy: string
): FormularioActividad {
  return {
    titulo: '',
    descripcion: '',
    categoriaId: categorias[0]?.id || '',
    periodo,
    fechaActividad: hoy,
    fechaCalificacion: hoy,
    archivoNombre: '',
    archivoBase64: '',
  };
}

function formularioDesdeActividad(actividad: Actividad): FormularioActividad {
  return {
    titulo: actividad.titulo,
    descripcion: actividad.descripcion || '',
    categoriaId: actividad.categoriaId || '',
    periodo: actividad.periodo,
    fechaActividad: actividad.fechaActividad,
    fechaCalificacion: actividad.fechaCalificacion,
    archivoNombre: actividad.archivoAdjuntoNombre || '',
    archivoBase64: actividad.archivoAdjuntoBase64 || '',
  };
}
