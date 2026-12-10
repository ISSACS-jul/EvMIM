import React, { useState, useEffect } from 'react';
import type { Estudiante, Asignatura, Curso } from '../types';
import { DatabaseService } from '../services/db';
import { ModalBase } from './ModalBase';
import {
  BannerError,
  CabeceraEstudiante,
  CamposIdentidad,
  PieEditarEstudiante,
  SelectorAsignaturas,
  SelectorCursos,
} from './EditarEstudianteCampos';

function asignaturasDeCurso(todasAsignaturas: Asignatura[], cursoId: string): string[] {
  return todasAsignaturas.filter((a) => a.cursoId === cursoId).map((a) => a.id);
}

function alternarCurso(
  cursosSeleccionados: string[],
  asignaturasSeleccionadas: string[],
  cursoId: string,
  todasAsignaturas: Asignatura[]
): { cursosSeleccionados: string[]; asignaturasSeleccionadas: string[] } {
  const ids = asignaturasDeCurso(todasAsignaturas, cursoId);
  if (cursosSeleccionados.includes(cursoId)) {
    return {
      cursosSeleccionados: cursosSeleccionados.filter((id) => id !== cursoId),
      asignaturasSeleccionadas: asignaturasSeleccionadas.filter((id) => !ids.includes(id)),
    };
  }
  return {
    cursosSeleccionados: [...cursosSeleccionados, cursoId],
    asignaturasSeleccionadas: Array.from(new Set([...asignaturasSeleccionadas, ...ids])),
  };
}

function useDatosIdentidad(estudiante: Estudiante) {
  const [nombre, setNombre] = useState(estudiante.nombre);
  const [apellido, setApellido] = useState(estudiante.apellido);
  const [codigo, setCodigo] = useState(estudiante.codigo);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setNombre(estudiante.nombre);
    setApellido(estudiante.apellido);
    setCodigo(estudiante.codigo);
    setError(null);
  }, [estudiante]);

  return { nombre, setNombre, apellido, setApellido, codigo, setCodigo, error, setError };
}

function useSeleccionVinculos(estudiante: Estudiante, todasAsignaturas: Asignatura[]) {
  const [cursosSeleccionados, setCursosSeleccionados] = useState<string[]>(
    estudiante.cursoIds || []
  );
  const [asignaturasSeleccionadas, setAsignaturasSeleccionadas] = useState<string[]>(
    estudiante.asignaturaIds || []
  );

  useEffect(() => {
    setCursosSeleccionados(estudiante.cursoIds || []);
    setAsignaturasSeleccionadas(estudiante.asignaturaIds || []);
  }, [estudiante]);

  const toggleCurso = (cursoId: string) => {
    const resultado = alternarCurso(
      cursosSeleccionados,
      asignaturasSeleccionadas,
      cursoId,
      todasAsignaturas
    );
    setCursosSeleccionados(resultado.cursosSeleccionados);
    setAsignaturasSeleccionadas(resultado.asignaturasSeleccionadas);
  };

  const toggleAsignatura = (asigId: string) => {
    setAsignaturasSeleccionadas((prev) =>
      prev.includes(asigId) ? prev.filter((id) => id !== asigId) : [...prev, asigId]
    );
  };

  return { cursosSeleccionados, asignaturasSeleccionadas, toggleCurso, toggleAsignatura };
}

function construirMatriculas(
  cursosSeleccionados: string[],
  cursos: Curso[],
  todasAsignaturas: Asignatura[],
  asignaturasSeleccionadas: string[]
) {
  return cursosSeleccionados.map((cId) => {
    const curso = cursos.find((x) => x.id === cId);
    const asigsDelCurso = asignaturasDeCurso(todasAsignaturas, cId);
    const inscritas = asigsDelCurso.filter((aId) => asignaturasSeleccionadas.includes(aId));
    return {
      anioId: curso?.anioId || 'anio_2026',
      cursoId: cId,
      asignaturaIds: inscritas.length > 0 ? inscritas : asigsDelCurso,
    };
  });
}

type Identidad = ReturnType<typeof useDatosIdentidad>;
type Vinculos = ReturnType<typeof useSeleccionVinculos>;

interface GuardarParams {
  evento: React.FormEvent;
  estudiante: Estudiante;
  identidad: Identidad;
  vinculos: Vinculos;
  cursos: Curso[];
  todasAsignaturas: Asignatura[];
  onSaved: (est: Estudiante) => void;
  onClose: () => void;
}

function ejecutarGuardado(params: GuardarParams): void {
  params.evento.preventDefault();
  const { identidad, vinculos, estudiante, cursos, todasAsignaturas } = params;
  if (!identidad.nombre.trim() || !identidad.apellido.trim()) {
    identidad.setError('El nombre y el apellido son obligatorios');
    return;
  }
  const datosActualizados: Partial<Estudiante> = {
    nombre: identidad.nombre.trim(),
    apellido: identidad.apellido.trim(),
    codigo: identidad.codigo.trim() || estudiante.codigo,
    cursoIds: vinculos.cursosSeleccionados,
    asignaturaIds: vinculos.asignaturasSeleccionadas,
    matriculas: construirMatriculas(
      vinculos.cursosSeleccionados,
      cursos,
      todasAsignaturas,
      vinculos.asignaturasSeleccionadas
    ),
  };
  DatabaseService.actualizarEstudiante(estudiante.id, datosActualizados);
  params.onSaved({ ...estudiante, ...datosActualizados });
  params.onClose();
}

interface FormularioProps {
  estudiante: Estudiante;
  onSaved: (est: Estudiante) => void;
  onClose: () => void;
}

interface CuerpoProps {
  identidad: Identidad;
  vinculos: Vinculos;
  cursos: Curso[];
  anios: { id: string; nombre: string }[];
  todasAsignaturas: Asignatura[];
  onEnviar: (evento: React.FormEvent) => void;
  onClose: () => void;
}

const CuerpoFormularioEstudiante: React.FC<CuerpoProps> = (props) => (
  <form onSubmit={props.onEnviar} className="space-y-4">
    <CamposIdentidad identidad={props.identidad} />
    <SelectorCursos
      cursos={props.cursos}
      anios={props.anios}
      seleccionados={props.vinculos.cursosSeleccionados}
      onToggle={props.vinculos.toggleCurso}
    />
    {props.vinculos.cursosSeleccionados.length > 0 && (
      <SelectorAsignaturas
        cursosSeleccionados={props.vinculos.cursosSeleccionados}
        cursos={props.cursos}
        todasAsignaturas={props.todasAsignaturas}
        seleccionadas={props.vinculos.asignaturasSeleccionadas}
        onToggle={props.vinculos.toggleAsignatura}
      />
    )}
    <PieEditarEstudiante onClose={props.onClose} />
  </form>
);

export const FormularioEditarEstudiante: React.FC<FormularioProps> = ({
  estudiante,
  onSaved,
  onClose,
}) => {
  const cursos = DatabaseService.obtenerCursos();
  const anios = DatabaseService.obtenerAnios();
  const todasAsignaturas = DatabaseService.obtenerAsignaturas();
  const identidad = useDatosIdentidad(estudiante);
  const vinculos = useSeleccionVinculos(estudiante, todasAsignaturas);
  const enviar = (evento: React.FormEvent) =>
    ejecutarGuardado({ evento, estudiante, identidad, vinculos, cursos, todasAsignaturas, onSaved, onClose });
  return (
    <ModalBase ancho="max-w-xl">
      <CabeceraEstudiante onClose={onClose} />
      {identidad.error && <BannerError mensaje={identidad.error} />}
      <CuerpoFormularioEstudiante
        identidad={identidad}
        vinculos={vinculos}
        cursos={cursos}
        anios={anios}
        todasAsignaturas={todasAsignaturas}
        onEnviar={enviar}
        onClose={onClose}
      />
    </ModalBase>
  );
};
