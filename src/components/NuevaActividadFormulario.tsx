import React, { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import type { Actividad, CategoriaEvaluacion, Curso } from '../types';
import { DatabaseService } from '../services/db';
import { confirmarAccion } from './ConfirmModal';
import { ModalBase } from './ModalBase';
import {
  CabeceraActividad,
  CampoAdjunto,
  CampoDescripcion,
  CampoFechas,
  CampoSelectCategoria,
  CampoSelectPeriodo,
  CampoTextoActividad,
  PieActividad,
  type FormularioActividad,
  crearFormularioInicial,
  formularioDesdeActividad,
} from './NuevaActividadCampos';

function useFormularioActividad(
  actividadParaEditar: Actividad | null | undefined,
  categorias: CategoriaEvaluacion[],
  periodo: number,
  hoy: string
) {
  const [form, setForm] = useState<FormularioActividad>(() =>
    actividadParaEditar
      ? formularioDesdeActividad(actividadParaEditar)
      : crearFormularioInicial(categorias, periodo, hoy)
  );

  useEffect(() => {
    setForm(
      actividadParaEditar
        ? formularioDesdeActividad(actividadParaEditar)
        : crearFormularioInicial(categorias, periodo, hoy)
    );
  }, [actividadParaEditar, categorias, periodo, hoy]);

  const actualizar = (cambio: Partial<FormularioActividad>) =>
    setForm((prev) => ({ ...prev, ...cambio }));

  return { form, actualizar };
}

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

function construirActividadActualizada(
  original: Actividad,
  form: FormularioActividad
): Actividad {
  return { ...original, ...CAMPOS_ACTIVIDAD(form, original.cursoId) };
}

function leerArchivoComoBase64(
  file: File,
  onLeido: (base64: string) => void
): void {
  const reader = new FileReader();
  reader.onload = (evt) => {
    const resultado = evt.target?.result;
    onLeido(typeof resultado === 'string' ? resultado : '');
  };
  reader.readAsDataURL(file);
}

function seleccionarArchivo(
  evento: ChangeEvent<HTMLInputElement>,
  actualizar: (cambio: Partial<FormularioActividad>) => void
): void {
  const file = evento.target.files?.[0];
  if (!file) return;
  leerArchivoComoBase64(file, (archivoBase64) =>
    actualizar({ archivoNombre: file.name, archivoBase64 })
  );
}

interface AccionesParams {
  form: FormularioActividad;
  esEdicion: boolean;
  actividadParaEditar?: Actividad | null;
  cursoId: string;
  onSaved: (actividad: Actividad) => void;
  onClose: () => void;
  onDeleted?: (actividadId: string) => void;
}

function useAccionesActividad(params: AccionesParams) {
  const guardar = () => {
    const { form, esEdicion, actividadParaEditar, cursoId, onSaved } = params;
    if (!form.titulo.trim()) return;
    if (esEdicion && actividadParaEditar) {
      const actualizada = construirActividadActualizada(actividadParaEditar, form);
      DatabaseService.actualizarActividad(actualizada);
      onSaved(actualizada);
      return;
    }
    const nueva = DatabaseService.agregarActividad(CAMPOS_ACTIVIDAD(form, cursoId));
    onSaved(nueva);
  };

  const eliminar = async () => {
    const { actividadParaEditar, onDeleted, onClose } = params;
    if (!actividadParaEditar) return;
    const ok = await confirmarAccion({
      titulo: 'Eliminar actividad',
      mensaje: `¿Eliminar la actividad "${actividadParaEditar.titulo}"? Sus calificaciones asociadas se borrarán permanentemente.`,
    });
    if (!ok) return;
    DatabaseService.eliminarActividad(actividadParaEditar.id);
    onDeleted?.(actividadParaEditar.id);
    onClose();
  };

  return { guardar, eliminar };
}

interface CuerpoProps {
  form: FormularioActividad;
  categorias: CategoriaEvaluacion[];
  categoriaSeleccionada?: CategoriaEvaluacion;
  periodoActual: number;
  cantidadPeriodos: number;
  fileRef: React.RefObject<HTMLInputElement | null>;
  actualizar: (cambio: Partial<FormularioActividad>) => void;
}

const CuerpoActividad: React.FC<CuerpoProps> = (props) => (
  <div className="space-y-4">
    <CamposPrincipalesActividad {...props} />
    <CamposSecundariosActividad {...props} />
  </div>
);

const CamposPrincipalesActividad: React.FC<CuerpoProps> = (props) => (
  <>
    <CampoTextoActividad
      etiqueta="Título *"
      valor={props.form.titulo}
      onCambio={(titulo) => props.actualizar({ titulo })}
      placeholder="Ej: Quiz #1 — Fracciones, Tarea Capítulo 3..."
      autoFocus
    />
    <div className="grid grid-cols-2 gap-3">
      <CampoSelectCategoria
        categoriaId={props.form.categoriaId}
        categorias={props.categorias}
        seleccionada={props.categoriaSeleccionada}
        onCambio={(categoriaId) => props.actualizar({ categoriaId })}
      />
      <CampoSelectPeriodo
        periodo={props.form.periodo}
        periodoActual={props.periodoActual}
        cantidadPeriodos={props.cantidadPeriodos}
        onCambio={(periodo) => props.actualizar({ periodo })}
      />
    </div>
  </>
);

const CamposSecundariosActividad: React.FC<CuerpoProps> = (props) => (
  <>
    <CampoFechas
      fechaActividad={props.form.fechaActividad}
      fechaCalificacion={props.form.fechaCalificacion}
      onFechaActividad={(fechaActividad) => props.actualizar({ fechaActividad })}
      onFechaCalificacion={(fechaCalificacion) => props.actualizar({ fechaCalificacion })}
    />
    <CampoDescripcion
      valor={props.form.descripcion}
      onCambio={(descripcion) => props.actualizar({ descripcion })}
    />
    <CampoAdjunto
      archivoNombre={props.form.archivoNombre}
      fileRef={props.fileRef}
      onSeleccionarArchivo={(evento) => seleccionarArchivo(evento, props.actualizar)}
    />
  </>
);

interface FormularioProps {
  curso: Curso;
  actividadParaEditar?: Actividad | null;
  onSaved: (actividad: Actividad) => void;
  onDeleted?: (actividadId: string) => void;
  onClose: () => void;
}

interface ContenidoProps {
  curso: Curso;
  esEdicion: boolean;
  form: FormularioActividad;
  categorias: CategoriaEvaluacion[];
  cantidadPeriodos: number;
  fileRef: React.RefObject<HTMLInputElement | null>;
  actualizar: (cambio: Partial<FormularioActividad>) => void;
  onGuardar: () => void;
  onEliminar: () => void;
  onClose: () => void;
}

const ContenidoFormularioActividad: React.FC<ContenidoProps> = (props) => (
  <ModalBase ancho="max-w-lg">
    <CabeceraActividad
      esEdicion={props.esEdicion}
      cursoNombre={props.curso.nombre}
      periodo={props.form.periodo}
      onClose={props.onClose}
    />
    <CuerpoActividad
      form={props.form}
      categorias={props.categorias}
      categoriaSeleccionada={props.categorias.find((c) => c.id === props.form.categoriaId)}
      periodoActual={props.curso.periodoActual}
      cantidadPeriodos={props.cantidadPeriodos}
      fileRef={props.fileRef}
      actualizar={props.actualizar}
    />
    <PieActividad
      esEdicion={props.esEdicion}
      puedeGuardar={Boolean(props.form.titulo.trim())}
      onEliminar={props.onEliminar}
      onClose={props.onClose}
      onGuardar={props.onGuardar}
    />
  </ModalBase>
);

function useDatosFormularioActividad(
  curso: Curso,
  actividadParaEditar: Actividad | null | undefined,
  onSaved: (actividad: Actividad) => void,
  onDeleted: ((actividadId: string) => void) | undefined,
  onClose: () => void
) {
  const categorias = useMemo(() => DatabaseService.obtenerCategorias(), []);
  const config = useMemo(() => DatabaseService.obtenerConfiguracion(), []);
  const fileRef = useRef<HTMLInputElement>(null);
  const hoy = new Date().toISOString().split('T')[0];
  const esEdicion = Boolean(actividadParaEditar);
  const { form, actualizar } = useFormularioActividad(
    actividadParaEditar,
    categorias,
    curso.periodoActual,
    hoy
  );
  const { guardar, eliminar } = useAccionesActividad({
    form,
    esEdicion,
    actividadParaEditar,
    cursoId: curso.id,
    onSaved,
    onClose,
    onDeleted,
  });
  return { categorias, config, fileRef, esEdicion, form, actualizar, guardar, eliminar };
}

export const FormularioNuevaActividad: React.FC<FormularioProps> = ({
  curso,
  actividadParaEditar,
  onSaved,
  onDeleted,
  onClose,
}) => {
  const datos = useDatosFormularioActividad(
    curso,
    actividadParaEditar,
    onSaved,
    onDeleted,
    onClose
  );
  return (
    <ContenidoFormularioActividad
      curso={curso}
      esEdicion={datos.esEdicion}
      form={datos.form}
      categorias={datos.categorias}
      cantidadPeriodos={datos.config.cantidadPeriodos}
      fileRef={datos.fileRef}
      actualizar={datos.actualizar}
      onGuardar={datos.guardar}
      onEliminar={() => void datos.eliminar()}
      onClose={onClose}
    />
  );
};
