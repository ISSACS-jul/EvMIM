import React from 'react';
import { Trash2, Plus } from 'lucide-react';
import { CategoriaEvaluacion } from '../../types';

interface AjustesCategoriasProps {
  categorias: CategoriaEvaluacion[];
  setCategorias: (c: CategoriaEvaluacion[]) => void;
}

export const AjustesCategorias: React.FC<AjustesCategoriasProps> = ({
  categorias,
  setCategorias,
}) => {
  const sumaPesos = categorias.reduce((sum, c) => sum + Number(c.pesoPorcentaje || 0), 0);

  return (
    <section className="bg-slate-900/60 p-4 rounded-xl border border-slate-700">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
          5. Etiquetas y Pesos
        </h3>
        <span
          className={`text-xs font-bold px-2 py-1 rounded ${
            sumaPesos === 100 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'
          }`}
        >
          Total: {sumaPesos}% {sumaPesos === 100 ? '✓' : '(debe ser 100%)'}
        </span>
      </div>
      <div className="space-y-2">
        {categorias.map((cat, idx) => (
          <div
            key={cat.id}
            className="flex items-center gap-2 bg-slate-800 p-2.5 rounded-lg border border-slate-700"
          >
            <input
              type="color"
              value={cat.color}
              onChange={e =>
                setCategorias(categorias.map(c => (c.id === cat.id ? { ...c, color: e.target.value } : c)))
              }
              className="w-8 h-8 rounded border-none cursor-pointer flex-shrink-0 bg-transparent"
            />
            <input
              type="text"
              value={cat.nombre}
              onChange={e =>
                setCategorias(categorias.map(c => (c.id === cat.id ? { ...c, nombre: e.target.value } : c)))
              }
              className="flex-1 px-2 py-1 bg-slate-700 border border-slate-600 rounded text-sm text-slate-100 outline-none focus:ring-2 focus:ring-sky-500"
            />
            <input
              type="number"
              value={cat.pesoPorcentaje}
              onChange={e =>
                setCategorias(
                  categorias.map(c =>
                    c.id === cat.id ? { ...c, pesoPorcentaje: parseFloat(e.target.value) || 0 } : c
                  )
                )
              }
              className="w-16 px-2 py-1 bg-slate-700 border border-slate-600 rounded text-sm text-slate-100 text-center outline-none"
            />
            <span className="text-xs text-slate-500">%</span>
            <button
              type="button"
              onClick={() => {
                if (categorias.length > 1) setCategorias(categorias.filter((_, i) => i !== idx));
              }}
              className="text-slate-600 hover:text-rose-400 transition p-1"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() =>
          setCategorias([
            ...categorias,
            { id: 'cat_' + Date.now(), nombre: 'Nueva categoría', pesoPorcentaje: 10, color: '#6366f1' },
          ])
        }
        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300 bg-sky-500/10 hover:bg-sky-500/20 px-3 py-1.5 rounded-lg transition"
      >
        <Plus className="w-4 h-4" /> Agregar Categoría
      </button>
    </section>
  );
};
