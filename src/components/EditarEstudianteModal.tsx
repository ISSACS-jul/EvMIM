import React from 'react';
import type { Estudiante } from '../types';
import { FormularioEditarEstudiante } from './EditarEstudianteFormulario';

interface EditarEstudianteModalProps {
  isOpen: boolean;
  estudiante: Estudiante | null;
  onClose: () => void;
  onSaved: (est: Estudiante) => void;
}

export const EditarEstudianteModal: React.FC<EditarEstudianteModalProps> = ({
  isOpen,
  estudiante,
  onClose,
  onSaved,
}) => {
  if (!isOpen || !estudiante) return null;
  return <FormularioEditarEstudiante estudiante={estudiante} onSaved={onSaved} onClose={onClose} />;
};
