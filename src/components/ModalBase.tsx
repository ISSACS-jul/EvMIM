import type { ReactNode } from 'react';

interface ModalBaseProps {
  children: ReactNode;
  ancho?: string;
}

export const ModalBase: React.FC<ModalBaseProps> = ({ children, ancho = 'max-w-md' }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
    <div
      className={`bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl w-full ${ancho} p-6 my-6`}
    >
      {children}
    </div>
  </div>
);
