import type { ConfiguracionSistema } from '../types';
import { obtenerNivelRendimiento } from '../services/scores';

interface GradeStyle {
  text: string;
  background: string;
  badge: string;
}

const NEUTRAL_STYLE: GradeStyle = {
  text: 'text-slate-500',
  background: 'bg-slate-800 text-slate-500 border-slate-700',
  badge: 'bg-slate-800 text-slate-500',
};

const PASSING_STYLE: GradeStyle = {
  text: 'text-emerald-400',
  background: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  badge: 'bg-emerald-500/20 text-emerald-400',
};

const RISK_STYLE: GradeStyle = {
  text: 'text-amber-400',
  background: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  badge: 'bg-amber-500/20 text-amber-400',
};

const FAILING_STYLE: GradeStyle = {
  text: 'text-rose-400',
  background: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  badge: 'bg-rose-500/20 text-rose-400',
};

const UNSET_SCORE = 0;

/**
 * Shared visual style for every score badge in the app (previously duplicated
 * in 5 components with divergent thresholds).
 */
export function getGradeStyle(
  score: number,
  config: ConfiguracionSistema,
  variant: 'text' | 'background' | 'badge' = 'background'
): string {
  if (score <= UNSET_SCORE) return NEUTRAL_STYLE[variant];
  const level = obtenerNivelRendimiento(score, config);
  if (level === 'bajo') return FAILING_STYLE[variant];
  if (level === 'basico') return RISK_STYLE[variant];
  return PASSING_STYLE[variant];
}
