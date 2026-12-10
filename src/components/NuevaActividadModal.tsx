import React from 'react';
import type { Actividad, Curso } from '../types';
import { FormularioNuevaActividad } from './NuevaActividadFormulario';

interface NuevaActividadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: (actividad: Actividad) => void;
  curso: Curso;
  actividadParaEditar?: Actividad | null;
  onDeleted?: (actividadId: string) => void;
}

export const NuevaActividadModal: React.FC<NuevaActividadModalProps> = ({
  isOpen,
  onClose,
  onSaved,
  curso,
  actividadParaEditar,
  onDeleted,
}) => {
  if (!isOpen) return null;
  return (
    <FormularioNuevaActividad
      curso={curso}
      actividadParaEditar={actividadParaEditar}
      onSaved={onSaved}
      onDeleted={onDeleted}
      onClose={onClose}
    />
  );
};
