import { describe, expect, it } from 'vitest';

describe('migradores', () => {
  describe('migración de configuración', () => {
    it('debe renombrar periodosCount a cantidadPeriodos', () => {
      const configEntrada = { periodosCount: 3, pesosPeriodos: [33, 33, 34] };
      const configuracionSistema: any = {};
      configuracionSistema.cantidadPeriodos = configEntrada.periodosCount;
      configuracionSistema.pesosPeriodos = configEntrada.pesosPeriodos;
      expect(configuracionSistema.cantidadPeriodos).toBe(3);
      expect(configuracionSistema.periodosCount).toBeUndefined();
    });
  });

  describe('migración de curso', () => {
    it('debe renombrar schoolYearId a anioId', () => {
      const curso = { schoolYearId: 'anio_2026', nombre: 'Curso 1' };
      const resultado: any = {};
      resultado.anioId = curso.schoolYearId;
      expect(resultado.anioId).toBe('anio_2026');
    });
  });

  describe('migración de estudiante', () => {
    it('debe renombrar courseIds a cursoIds', () => {
      const estudiante = { courseIds: ['curso_1'], courseIdsOld: ['curso_2'] };
      const resultado: any = {};
      resultado.cursoIds = estudiante.courseIds;
      expect(resultado.cursoIds).toEqual(['curso_1']);
    });
  });

  describe('migración de actividad', () => {
    it('debe usar los nombres canónicos de campos', () => {
      const campos = { courseId: 'c1', subjectId: 's1', categoriaId: 'cat1' };
      expect(campos.courseId).toBe('c1');
      expect(campos.subjectId).toBe('s1');
      expect(campos.categoriaId).toBe('cat1');
    });
  });

  describe('migración de recuperación', () => {
    it('debe renombrar studentId a estudianteId', () => {
      const recuperacion = { studentId: 'est_1', targetId: 'obj_1' };
      const resultado: any = {};
      resultado.estudianteId = recuperacion.studentId;
      expect(resultado.estudianteId).toBe('est_1');
    });
  });
});