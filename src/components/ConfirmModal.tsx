import { useEffect, useState, type FC } from 'react';
import { AlertTriangle, HelpCircle, X } from 'lucide-react';

export interface ConfirmOptions {
  titulo?: string;
  mensaje: string;
  textoConfirmar?: string;
  textoCancelar?: string;
  variante?: 'peligro' | 'advertencia' | 'info';
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

type Listener = (req: PendingConfirm) => void;
let activeListener: Listener | null = null;

export function confirmarAccion(opciones: ConfirmOptions | string): Promise<boolean> {
  const opts: ConfirmOptions = typeof opciones === 'string' ? { mensaje: opciones } : opciones;
  return new Promise<boolean>((resolve) => {
    if (activeListener) {
      activeListener({ ...opts, resolve });
    } else {
      resolve(window.confirm(opts.mensaje));
    }
  });
}

const ESTILOS_ICONO: Record<NonNullable<ConfirmOptions['variante']>, string> = {
  peligro: 'bg-rose-500/15 border-rose-500/40 text-rose-400',
  advertencia: 'bg-amber-500/15 border-amber-500/40 text-amber-400',
  info: 'bg-sky-500/15 border-sky-500/40 text-sky-400',
};

const ESTILOS_CONFIRMAR: Record<NonNullable<ConfirmOptions['variante']>, string> = {
  peligro: 'bg-rose-600 hover:bg-rose-500',
  advertencia: 'bg-amber-600 hover:bg-amber-500',
  info: 'bg-sky-600 hover:bg-sky-500',
};

interface CabeceraProps {
  actual: PendingConfirm;
  variante: NonNullable<ConfirmOptions['variante']>;
  onCerrar: () => void;
}

const CabeceraConfirmacion: FC<CabeceraProps> = ({ actual, variante, onCerrar }) => {
  const esAlerta = variante !== 'info';
  const titulo = actual.titulo || (variante === 'peligro' ? 'Confirmar eliminación' : 'Confirmar acción');
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 border ${ESTILOS_ICONO[variante]}`}>
          {esAlerta ? <AlertTriangle className="w-5 h-5" /> : <HelpCircle className="w-5 h-5" />}
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-100">{titulo}</h3>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">{actual.mensaje}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onCerrar}
        className="p-1 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-700/60 transition"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

interface AccionesProps {
  actual: PendingConfirm;
  variante: NonNullable<ConfirmOptions['variante']>;
  onCerrar: (resultado: boolean) => void;
}

const AccionesConfirmacion: FC<AccionesProps> = ({ actual, variante, onCerrar }) => (
  <div className="flex justify-end gap-2 pt-2 border-t border-slate-700/70">
    <button
      type="button"
      onClick={() => onCerrar(false)}
      className="px-4 py-2 rounded-xl border border-slate-700 text-xs font-semibold text-slate-300 hover:bg-slate-700 transition"
    >
      {actual.textoCancelar || 'Cancelar'}
    </button>
    <button
      type="button"
      onClick={() => onCerrar(true)}
      className={`px-4 py-2 rounded-xl text-xs font-bold text-white shadow transition ${ESTILOS_CONFIRMAR[variante]}`}
      autoFocus
    >
      {actual.textoConfirmar || (variante === 'peligro' ? 'Sí, eliminar' : 'Confirmar')}
    </button>
  </div>
);

interface DialogoProps {
  actual: PendingConfirm;
  onCerrar: (resultado: boolean) => void;
}

const DialogoConfirmacion: FC<DialogoProps> = ({ actual, onCerrar }) => {
  const variante = actual.variante || 'peligro';
  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={() => onCerrar(false)}
    >
      <div
        className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl max-w-md w-full p-5 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <CabeceraConfirmacion actual={actual} variante={variante} onCerrar={() => onCerrar(false)} />
        <AccionesConfirmacion actual={actual} variante={variante} onCerrar={onCerrar} />
      </div>
    </div>
  );
};

export const GlobalConfirmDialog: FC = () => {
  const [actual, setActual] = useState<PendingConfirm | null>(null);

  useEffect(() => {
    activeListener = (req) => setActual(req);
    return () => {
      activeListener = null;
    };
  }, []);

  useEffect(() => {
    if (!actual) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      actual.resolve(false);
      setActual(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [actual]);

  if (!actual) return null;

  const cerrar = (resultado: boolean) => {
    actual.resolve(resultado);
    setActual(null);
  };
  return <DialogoConfirmacion actual={actual} onCerrar={cerrar} />;
};
