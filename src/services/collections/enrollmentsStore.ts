import type { MatriculaEstudiante } from '../../types';
import { obtenerEstudiantes, escribirEstudiantes } from './studentsStore';
import { obtenerCursos } from './coursesStore';
import { obtenerAsignaturas } from './subjectsStore';

export function matricularEstudiante(
  estudianteId: string,
  anioId: string,
  cursoId: string,
  asignaturaIds: string[] = []
): void {
  const estudiantes = obtenerEstudiantes();
  const estudiante = estudiantes.find((candidato) => candidato.id === estudianteId);
  if (!estudiante) return;

  const matriculas = [...(estudiante.matriculas || [])];
  const indiceExistente = matriculas.findIndex(
    (matricula) => matricula.anioId === anioId && matricula.cursoId === cursoId
  );

  const nuevaMatricula = { anioId, cursoId, asignaturaIds };
  if (indiceExistente >= 0) matriculas[indiceExistente] = nuevaMatricula;
  else matriculas.push(nuevaMatricula);

  const cursoIds = Array.from(new Set([...(estudiante.cursoIds || []), cursoId]));
  const asignaturaIdsUnidas = Array.from(
    new Set([...(estudiante.asignaturaIds || []), ...asignaturaIds])
  );

  escribirEstudiantes(
    estudiantes.map((candidato) =>
      candidato.id === estudianteId
        ? { ...candidato, matriculas, cursoIds, asignaturaIds: asignaturaIdsUnidas }
        : candidato
    )
  );
}

export function desmatricularEstudiante(
  estudianteId: string,
  cursoId: string,
  anioId?: string
): void {
  const estudiante = obtenerEstudiantes().find((candidato) => candidato.id === estudianteId);
  if (!estudiante) return;

  const matriculas = (estudiante.matriculas || []).filter(
    (matricula) =>
      !(matricula.cursoId === cursoId && (!anioId || matricula.anioId === anioId))
  );
  const cursoIds = Array.from(
    new Set(matriculas.map((matricula) => matricula.cursoId).filter((id): id is string => Boolean(id)))
  );
  const asignaturaIds = Array.from(
    new Set(matriculas.flatMap((matricula) => matricula.asignaturaIds || []).filter((id): id is string => Boolean(id)))
  );

  escribirEstudiantes(
    obtenerEstudiantes().map((candidato) =>
      candidato.id === estudianteId
        ? { ...candidato, matriculas, cursoIds, asignaturaIds }
        : candidato
    )
  );
}

function actualizarMatricula(
  matriculas: MatriculaEstudiante[],
  anioId: string,
  cursoId: string,
  asignaturaId: string
): void {
  const existente = matriculas.find((m) => m.cursoId === cursoId && m.anioId === anioId);
  if (!existente) {
    matriculas.push({ anioId, cursoId, asignaturaIds: [asignaturaId] });
    return;
  }
  const actuales = existente.asignaturaIds || [];
  if (!actuales.includes(asignaturaId)) {
    existente.asignaturaIds = [...actuales, asignaturaId];
  }
}

export function vincularAsignaturaAEstudiante(
  estudianteId: string,
  anioId: string,
  cursoId: string,
  asignaturaId: string
): void {
  const estudiantes = obtenerEstudiantes();
  const estudiante = estudiantes.find((candidato) => candidato.id === estudianteId);
  if (!estudiante) return;

  const matriculas = [...(estudiante.matriculas || [])];
  actualizarMatricula(matriculas, anioId, cursoId, asignaturaId);
  const cursoIds = Array.from(new Set([...(estudiante.cursoIds || []), cursoId]));
  const asignaturaIds = Array.from(new Set([...(estudiante.asignaturaIds || []), asignaturaId]));

  escribirEstudiantes(
    estudiantes.map((candidato) =>
      candidato.id === estudianteId
        ? { ...candidato, matriculas, cursoIds, asignaturaIds }
        : candidato
    )
  );
}

export function desvincularAsignaturaDeEstudiante(
  estudianteId: string,
  anioId: string,
  cursoId: string,
  asignaturaId: string
): void {
  const estudiante = obtenerEstudiantes().find((candidato) => candidato.id === estudianteId);
  if (!estudiante) return;

  const matriculas = (estudiante.matriculas || []).map((matricula) => {
    if (matricula.cursoId === cursoId && (!anioId || matricula.anioId === anioId)) {
      const asignaturasActuales = matricula.asignaturaIds || [];
      return {
        ...matricula,
        asignaturaIds: asignaturasActuales.filter((id) => id !== asignaturaId),
      };
    }
    return matricula;
  });

  const asignaturaIds = (estudiante.asignaturaIds || []).filter((id) => id !== asignaturaId);
  escribirEstudiantes(
    obtenerEstudiantes().map((candidato) =>
      candidato.id === estudianteId
        ? { ...candidato, matriculas, asignaturaIds }
        : candidato
    )
  );
}

export function agregarCursoAEstudiante(estudianteId: string, cursoId: string): void {
  const curso = obtenerCursos().find((candidato) => candidato.id === cursoId);
  const anioId = curso?.anioId || 'anio_2026';
  const asignaturaIds = obtenerAsignaturas(cursoId).map((asignatura) => asignatura.id);
  matricularEstudiante(estudianteId, anioId, cursoId, asignaturaIds);
}

export function removerCursoDeEstudiante(estudianteId: string, cursoId: string): void {
  desmatricularEstudiante(estudianteId, cursoId);
}

export function vincularAsignatura(estudianteId: string, asignaturaId: string): void {
  const asignatura = obtenerAsignaturas().find((candidata) => candidata.id === asignaturaId);
  const cursoPadreId = asignatura?.cursoId || '';
  const curso = obtenerCursos().find((candidato) => candidato.id === cursoPadreId);
  const anioId = curso?.anioId || 'anio_2026';
  vincularAsignaturaAEstudiante(estudianteId, anioId, cursoPadreId, asignaturaId);
}

export function desvincularAsignatura(estudianteId: string, asignaturaId: string): void {
  const asignatura = obtenerAsignaturas().find((candidata) => candidata.id === asignaturaId);
  const cursoPadreId = asignatura?.cursoId || '';
  const curso = obtenerCursos().find((candidato) => candidato.id === cursoPadreId);
  const anioId = curso?.anioId || 'anio_2026';
  desvincularAsignaturaDeEstudiante(estudianteId, anioId, cursoPadreId, asignaturaId);
}
