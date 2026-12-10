import React, { useState, useEffect } from 'react';
import { Curso } from '../types';
import { DatabaseService } from '../services/db';
import { Save, X, Edit3 } from 'lucide-react';
import { ModalBase } from './ModalBase';

interface EditarCursoModalProps {
  isOpen: boolean;
  onClose: () => void;
  curso: Curso | null;
  onSaved: (cursoActualizado: Curso) => void;
}

interface OpcionAnio {
  id: string;
  nombre: string;
}

const ESTILO_CAMPO =
  'w-full px-3 py-2 bg-slate-800 border border-slate-600 rounded-xl text-sm text-slate-100 focus:ring-2 focus:ring-sky-500 outline-none cursor-pointer';

const CabeceraEditarCurso: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-3">
    <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
      <Edit3 className="w-5 h-5 text-sky-400" /> Modificar Curso
    </h2>
    <button onClick={onClose} className="text-slate-500 hover:text-slate-200 p-1 transition">
      <X className="w-5 h-5" />
    </button>
  </div>
);

const CampoNombre: React.FC<{ nombre: string; onCambio: (valor: string) => void }> = ({
  nombre,
  onCambio,
}) => (
  <div>
    <label className="text-xs font-semibold text-slate-400 block mb-1">
      Nombre del Curso / Grado *
    </label>
    <input
      type="text"
      value={nombre}
      onChange={(e) => onCambio(e.target.value)}
      placeholder="Ej: Séptimo A, Octavo B, 10°A..."
      className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-sky-500 outline-none"
      autoFocus
    />
  </div>
);

const CampoAnio: React.FC<{ anioId: string; anios: OpcionAnio[]; onCambio: (valor: string) => void }> = ({
  anioId,
  anios,
  onCambio,
}) => (
  <div>
    <label className="text-xs font-semibold text-slate-400 block mb-1">Año Lectivo</label>
    <select value={anioId} onChange={(e) => onCambio(e.target.value)} className={ESTILO_CAMPO}>
      {anios.map((a) => (
        <option key={a.id} value={a.id} className="bg-slate-800 text-slate-100">
          {a.nombre}
        </option>
      ))}
    </select>
  </div>
);

const CampoPeriodo: React.FC<{
  periodoActual: number;
  cantidadPeriodos: number;
  onCambio: (valor: number) => void;
}> = ({ periodoActual, cantidadPeriodos, onCambio }) => (
  <div>
    <label className="text-xs font-semibold text-slate-400 block mb-1">Periodo Activo</label>
    <select
      value={periodoActual}
      onChange={(e) => onCambio(parseInt(e.target.value))}
      className={ESTILO_CAMPO}
    >
      {Array.from({ length: cantidadPeriodos }, (_, i) => i + 1).map((p) => (
        <option key={p} value={p} className="bg-slate-800 text-slate-100">
          Periodo {p}
        </option>
      ))}
    </select>
  </div>
);

interface FormularioProps {
  nombre: string;
  anioId: string;
  periodoActual: number;
  anios: OpcionAnio[];
  cantidadPeriodos: number;
  onNombre: (valor: string) => void;
  onAnio: (valor: string) => void;
  onPeriodo: (valor: number) => void;
}

const CuerpoEditarCurso: React.FC<FormularioProps> = (props) => (
  <div className="space-y-4">
    <CampoNombre nombre={props.nombre} onCambio={props.onNombre} />
    <div className="grid grid-cols-2 gap-3">
      <CampoAnio anioId={props.anioId} anios={props.anios} onCambio={props.onAnio} />
      <CampoPeriodo
        periodoActual={props.periodoActual}
        cantidadPeriodos={props.cantidadPeriodos}
        onCambio={props.onPeriodo}
      />
    </div>
  </div>
);

const PieEditarCurso: React.FC<{ puedeGuardar: boolean; onGuardar: () => void; onClose: () => void }> = ({
  puedeGuardar,
  onGuardar,
  onClose,
}) => (
  <div className="flex justify-end gap-2 mt-6 pt-4 border-t border-slate-700">
    <button
      onClick={onClose}
      className="px-4 py-2 border border-slate-700 rounded-xl text-sm text-slate-400 hover:bg-slate-700 transition"
    >
      Cancelar
    </button>
    <button
      onClick={onGuardar}
      disabled={!puedeGuardar}
      className="px-5 py-2 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded-xl text-sm font-semibold flex items-center gap-1.5 shadow transition"
    >
      <Save className="w-4 h-4" /> Guardar Cambios
    </button>
  </div>
);

function useDatosCurso(curso: Curso, anios: OpcionAnio[]) {
  const [nombre, setNombre] = useState(curso.nombre);
  const [anioId, setAnioId] = useState(curso.anioId || anios[0]?.id || 'anio_2026');
  const [periodoActual, setPeriodoActual] = useState(curso.periodoActual || 1);

  useEffect(() => {
    setNombre(curso.nombre);
    setAnioId(curso.anioId || anios[0]?.id || 'anio_2026');
    setPeriodoActual(curso.periodoActual || 1);
  }, [curso, anios]);

  return { nombre, setNombre, anioId, setAnioId, periodoActual, setPeriodoActual };
}

function guardarCurso(
  curso: Curso,
  datos: ReturnType<typeof useDatosCurso>,
  onSaved: (cursoActualizado: Curso) => void,
  onClose: () => void
): void {
  if (!datos.nombre.trim()) return;
  const actualizado: Curso = {
    ...curso,
    nombre: datos.nombre.trim(),
    anioId: datos.anioId,
    periodoActual: datos.periodoActual,
  };
  DatabaseService.actualizarCurso(actualizado);
  onSaved(actualizado);
  onClose();
}

interface FormularioPropsCompleto {
  curso: Curso;
  anios: OpcionAnio[];
  cantidadPeriodos: number;
  onSaved: (cursoActualizado: Curso) => void;
  onClose: () => void;
}

const FormularioEditarCurso: React.FC<FormularioPropsCompleto> = ({
  curso,
  anios,
  cantidadPeriodos,
  onSaved,
  onClose,
}) => {
  const datos = useDatosCurso(curso, anios);
  return (
    <ModalBase>
        <CabeceraEditarCurso onClose={onClose} />
        <CuerpoEditarCurso
          nombre={datos.nombre}
          anioId={datos.anioId}
          periodoActual={datos.periodoActual}
          anios={anios}
          cantidadPeriodos={cantidadPeriodos}
          onNombre={datos.setNombre}
          onAnio={datos.setAnioId}
          onPeriodo={datos.setPeriodoActual}
        />
        <PieEditarCurso
          puedeGuardar={Boolean(datos.nombre.trim())}
          onGuardar={() => guardarCurso(curso, datos, onSaved, onClose)}
          onClose={onClose}
        />
    </ModalBase>
  );
};

export const EditarCursoModal: React.FC<EditarCursoModalProps> = ({
  isOpen,
  onClose,
  curso,
  onSaved,
}) => {
  if (!isOpen || !curso) return null;
  return (
    <FormularioEditarCurso
      curso={curso}
      anios={DatabaseService.obtenerAnios()}
      cantidadPeriodos={DatabaseService.obtenerConfiguracion().cantidadPeriodos}
      onSaved={onSaved}
      onClose={onClose}
    />
  );
};
