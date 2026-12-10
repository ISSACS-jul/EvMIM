import { TemaVisual } from '../types';

export const TEMAS_INFO: {
  id: TemaVisual;
  nombre: string;
  descripcion: string;
  previewFondo: string;
  previewTarjeta: string;
  previewAcento: string;
  esOscuro: boolean;
}[] = [
  {
    id: 'orquidea',
    nombre: 'Orquídea Nocturna (Default)',
    descripcion: 'Azul noche profundo mate con acentos lila y magenta suaves del logo',
    previewFondo: '#050a18',
    previewTarjeta: '#0b1226',
    previewAcento: '#8a307a',
    esOscuro: true,
  },
  {
    id: 'default',
    nombre: 'Oscuro Clásico',
    descripcion: 'Pizarra oscura suave con acentos azul cielo equilibrados',
    previewFondo: '#0f172a',
    previewTarjeta: '#1e293b',
    previewAcento: '#0284c7',
    esOscuro: true,
  },
  {
    id: 'dark-gold',
    nombre: 'Elegante Oscuro',
    descripcion: 'Grafito carbón mate con acentos en bronce champán suave (cero reflejos)',
    previewFondo: '#101319',
    previewTarjeta: '#181c24',
    previewAcento: '#a4804c',
    esOscuro: true,
  },
  {
    id: 'dark-blue',
    nombre: 'Negro & Azul Contraste',
    descripcion: 'Fondo negro puro con tipografía ultra nítida y acentos azul eléctrico',
    previewFondo: '#000000',
    previewTarjeta: '#0f0f11',
    previewAcento: '#0e82e6',
    esOscuro: true,
  },
  {
    id: 'light',
    nombre: 'Tema Claro',
    descripcion: 'Gris perla mate con tarjetas blancas y azul sereno descansado',
    previewFondo: '#f4f6f9',
    previewTarjeta: '#ffffff',
    previewAcento: '#0e74b2',
    esOscuro: false,
  },
  {
    id: 'light-gold',
    nombre: 'Elegante Claro',
    descripcion: 'Marfil cálido y lino con sutiles toques champán (filtra la luz azul)',
    previewFondo: '#f6f3eb',
    previewTarjeta: '#ffffff',
    previewAcento: '#94703c',
    esOscuro: false,
  },
];

export const ESCALAS_UI: { etiqueta: string; desc: string; factor: number }[] = [
  { factor: 0.5, etiqueta: 'x0,5', desc: 'Compacto' },
  { factor: 1, etiqueta: 'x1', desc: 'Normal' },
  { factor: 1.5, etiqueta: 'x1,5', desc: 'Ampliado' },
  { factor: 2, etiqueta: 'x2', desc: 'Grande' },
  { factor: 3, etiqueta: 'x3', desc: 'Extra' },
];

export function aplicarTemaVisual(tema: TemaVisual) {
  document.documentElement.setAttribute('data-theme', tema);
  localStorage.setItem('evaluador_tema_visual', tema);
  const isLight = tema === 'light' || tema === 'light-gold';
  document.documentElement.style.colorScheme = isLight ? 'light' : 'dark';
}

export function aplicarEscalaUI(factor: number) {
  const baseSize = 16;
  const targetPx = Math.round(baseSize * factor);
  document.documentElement.style.fontSize = `${targetPx}px`;
  document.documentElement.style.setProperty('--ui-scale', String(factor));
  localStorage.setItem('evaluador_ui_scale', String(factor));
}

export function inicializarTemaYEscala(defaultTema?: TemaVisual, defaultEscala?: number) {
  const savedTheme =
    (localStorage.getItem('evaluador_tema_visual') as TemaVisual) ||
    defaultTema ||
    'orquidea';
  const savedScale =
    Number(localStorage.getItem('evaluador_ui_scale')) || defaultEscala || 1;

  aplicarTemaVisual(savedTheme);
  aplicarEscalaUI(savedScale);
}