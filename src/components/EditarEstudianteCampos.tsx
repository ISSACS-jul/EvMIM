import type React from 'react';
import { X, Check, BookOpen, Save, UserCheck, AlertCircle } from 'lucide-react';
import type { Asignatura, Curso } from '../types';

export interface OpcionAnio {
  id: string;
  nombre: string;
}

const ESTILO_INPUT =
  'w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded-xl text-sm text-slate-100 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none';

export interface IdentidadCampos {
  nombre: string;
  setNombre: (valor: string) => void;
  apellido: string;
  setApellido: (valor: string) => void;
  codigo: string;
  setCodigo: (valor: string) => void;
}

interface CampoTextoProps {
  etiqueta: string;
  valor: string;
  onCambio: (valor: string) => void;
  placeholder: string;
  requerido?: boolean;
}

const CampoTexto: React.FC<CampoTextoProps> = ({ etiqueta, valor, onCambio, placeholder, requerido }) => (
  <div>
    <label className="text-xs font-semibold text-slate-300 block mb-1">{etiqueta}</label>
    <input
      type="text"
      value={valor}
      onChange={(e) => onCambio(e.target.value)}
      placeholder={placeholder}
      className={ESTILO_INPUT}
      required={requerido}
    />
  </div>
);

export const CamposIdentidad: React.FC<{ identidad: IdentidadCampos }> = ({ identidad }) => (
  <>
    <div className="grid grid-cols-2 gap-3">
      <CampoTexto
        etiqueta="Nombre *"
        valor={identidad.nombre}
        onCambio={identidad.setNombre}
        placeholder="Nombre del estudiante"
        requerido
      />
      <CampoTexto
        etiqueta="Apellido *"
        valor={identidad.apellido}
        onCambio={identidad.setApellido}
        placeholder="Apellido del estudiante"
        requerido
      />
    </div>
    <CampoTexto
      etiqueta="Código / Matrícula"
      valor={identidad.codigo}
      onCambio={identidad.setCodigo}
      placeholder="Ej: EST-101"
    />
  </>
);

export const CabeceraEstudiante: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-700">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl bg-sky-600/30 border border-sky-500/40 flex items-center justify-center text-sky-400">
        <UserCheck className="w-5 h-5" />
      </div>
      <div>
        <h2 className="text-lg font-bold text-slate-100">Modificar Datos del Estudiante</h2>
        <p className="text-xs text-slate-400">Edita nombres, código y vinculación a cursos y materias</p>
      </div>
    </div>
    <button
      onClick={onClose}
      className="text-slate-400 hover:text-slate-200 transition p-1 rounded-lg hover:bg-slate-700/50"
    >
      <X className="w-5 h-5" />
    </button>
  </div>
);

export const BannerError: React.FC<{ mensaje: string }> = ({ mensaje }) => (
  <div className="mb-4 p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl flex items-center gap-2 text-rose-300 text-xs">
    <AlertCircle className="w-4 h-4 flex-shrink-0" />
    <span>{mensaje}</span>
  </div>
);

interface BotonCursoProps {
  nombre: string;
  anioNombre?: string;
  seleccionado: boolean;
  onToggle: () => void;
}

const BotonCurso: React.FC<BotonCursoProps> = ({ nombre, anioNombre, seleccionado, onToggle }) => (
  <button
    type="button"
    onClick={onToggle}
    className={`text-xs px-3 py-1.5 rounded-xl border font-medium flex items-center gap-1.5 transition ${
      seleccionado
        ? 'bg-sky-600 border-sky-500 text-white shadow'
        : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200'
    }`}
  >
    {seleccionado && <Check className="w-3.5 h-3.5" />}
    <span>
      {anioNombre ? `[${anioNombre}] ` : ''}
      {nombre}
    </span>
  </button>
);

interface SelectorCursosProps {
  cursos: Curso[];
  anios: OpcionAnio[];
  seleccionados: string[];
  onToggle: (cursoId: string) => void;
}

export const SelectorCursos: React.FC<SelectorCursosProps> = ({
  cursos,
  anios,
  seleccionados,
  onToggle,
}) => (
  <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-700/80">
    <label className="text-xs font-semibold text-slate-300 block mb-2 flex items-center gap-1.5">
      <BookOpen className="w-3.5 h-3.5 text-sky-400" />
      Cursos asignados (uno o varios):
    </label>
    {cursos.length === 0 ? (
      <p className="text-xs text-slate-500">No hay cursos creados.</p>
    ) : (
      <div className="flex flex-wrap gap-2">
        {cursos.map((c) => (
          <BotonCurso
            key={c.id}
            nombre={c.nombre}
            anioNombre={anios.find((a) => a.id === c.anioId)?.nombre}
            seleccionado={seleccionados.includes(c.id)}
            onToggle={() => onToggle(c.id)}
          />
        ))}
      </div>
    )}
  </div>
);

interface BotonAsignaturaProps {
  nombre: string;
  activa: boolean;
  onToggle: () => void;
}

const BotonAsignatura: React.FC<BotonAsignaturaProps> = ({ nombre, activa, onToggle }) => (
  <button
    type="button"
    onClick={onToggle}
    className={`text-[11px] px-2.5 py-1 rounded-lg border font-medium flex items-center gap-1 transition ${
      activa
        ? 'bg-emerald-600/30 border-emerald-500/50 text-emerald-200'
        : 'bg-slate-800 border-slate-700 text-slate-500 hover:border-slate-600'
    }`}
  >
    {activa && <Check className="w-2.5 h-2.5 text-emerald-400" />}
    {nombre}
  </button>
);

interface GrupoAsignaturasProps {
  cursoNombre?: string;
  asignaturas: Asignatura[];
  seleccionadas: string[];
  onToggle: (asigId: string) => void;
}

const GrupoAsignaturas: React.FC<GrupoAsignaturasProps> = ({
  cursoNombre,
  asignaturas,
  seleccionadas,
  onToggle,
}) => {
  if (asignaturas.length === 0) return null;
  return (
    <div className="pt-1">
      <div className="text-[11px] font-bold text-sky-400 uppercase tracking-wider mb-1">
        {cursoNombre}:
      </div>
      <div className="flex flex-wrap gap-1.5">
        {asignaturas.map((a) => (
          <BotonAsignatura
            key={a.id}
            nombre={a.nombre}
            activa={seleccionadas.length === 0 || seleccionadas.includes(a.id)}
            onToggle={() => onToggle(a.id)}
          />
        ))}
      </div>
    </div>
  );
};

interface SelectorAsignaturasProps {
  cursosSeleccionados: string[];
  cursos: Curso[];
  todasAsignaturas: Asignatura[];
  seleccionadas: string[];
  onToggle: (asigId: string) => void;
}

export const SelectorAsignaturas: React.FC<SelectorAsignaturasProps> = ({
  cursosSeleccionados,
  cursos,
  todasAsignaturas,
  seleccionadas,
  onToggle,
}) => (
  <div className="bg-slate-900/60 p-3.5 rounded-xl border border-slate-700/80 max-h-48 overflow-y-auto">
    <label className="text-xs font-semibold text-slate-300 block mb-2">
      Asignaturas / Materias inscritas:
    </label>
    <div className="space-y-2">
      {cursosSeleccionados.map((cId) => (
        <GrupoAsignaturas
          key={cId}
          cursoNombre={cursos.find((x) => x.id === cId)?.nombre}
          asignaturas={todasAsignaturas.filter((a) => a.cursoId === cId)}
          seleccionadas={seleccionadas}
          onToggle={onToggle}
        />
      ))}
    </div>
  </div>
);

export const PieEditarEstudiante: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="flex justify-end gap-2 pt-3 border-t border-slate-700/80">
    <button
      type="button"
      onClick={onClose}
      className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-700 rounded-xl transition"
    >
      Cancelar
    </button>
    <button
      type="submit"
      className="px-5 py-2 text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white rounded-xl shadow flex items-center gap-1.5 transition"
    >
      <Save className="w-3.5 h-3.5" /> Guardar Cambios
    </button>
  </div>
);
