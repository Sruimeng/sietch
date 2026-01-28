import {
  defineConfig,
  presetIcons,
  presetWind3,
  transformerCompileClass,
  transformerDirectives,
  transformerVariantGroup,
} from 'unocss';
import presetAnimations from 'unocss-preset-animations';

export default defineConfig({
  presets: [
    presetWind3({
      breakpoints: {
        sm: '768px',
      },
    }),
    presetAnimations(),
    presetIcons({
      autoInstall: true,
    }),
  ],
  transformers: [transformerDirectives(), transformerVariantGroup(), transformerCompileClass()],
  theme: {
    colors: {
      background: 'rgba(var(--color-background) / <alpha-value>)',
      foreground: 'rgba(var(--color-foreground) / <alpha-value>)',
      primary: 'rgba(var(--color-primary) / <alpha-value>)',
      secondary: 'rgba(var(--color-secondary) / <alpha-value>)',
      accent: 'rgba(var(--color-accent) / <alpha-value>)',
      muted: 'rgba(var(--color-muted) / <alpha-value>)',
      border: 'rgba(var(--color-border) / <alpha-value>)',
    },
  },
  shortcuts: [
    // Glassmorphism Base Layers (from holtzman-engine)
    ['glass-base', 'bg-slate-950/80 backdrop-blur-2xl'],
    [
      'glass-card',
      'bg-gradient-to-br from-slate-900/90 via-slate-950/95 to-slate-900/90 backdrop-blur-xl border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.05)]',
    ],
    [
      'glass-card-hover',
      'hover:border-white/[0.12] hover:shadow-[0_12px_40px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-300',
    ],
    ['glass-panel', 'bg-slate-900/60 backdrop-blur-xl border border-white/5 shadow-lg'],

    // Material Legacy (keep for compatibility)
    ['material-deep-glass', 'glass-card rounded-xl'],
    ['material-obsidian', 'glass-card rounded-xl'],

    // Surface Variants
    ['surface-elevated', 'bg-slate-800/50 backdrop-blur-md border border-white/[0.06] shadow-xl'],
    ['surface-sunken', 'bg-slate-950/60 border border-black/20 shadow-inner'],

    // Interactive States
    [
      'btn-glass',
      'glass-card px-4 py-2 text-white/90 hover:text-white hover:bg-slate-800/60 active:scale-[0.98] transition-all duration-200',
    ],
    [
      'btn-glow',
      'relative overflow-hidden before:absolute before:inset-0 before:bg-gradient-to-r before:from-transparent before:via-white/10 before:to-transparent before:translate-x-[-200%] hover:before:translate-x-[200%] before:transition-transform before:duration-700',
    ],

    // Progress & Bars
    [
      'bar-hp',
      'bg-gradient-to-r from-red-600 via-red-500 to-red-600 shadow-[0_0_12px_rgba(239,68,68,0.4)]',
    ],
    [
      'bar-mp',
      'bg-gradient-to-r from-blue-600 via-blue-500 to-blue-600 shadow-[0_0_12px_rgba(59,130,246,0.4)]',
    ],
    [
      'bar-xp',
      'bg-gradient-to-r from-amber-600 via-amber-500 to-amber-600 shadow-[0_0_12px_rgba(245,158,11,0.4)]',
    ],
    ['bar-track', 'bg-slate-800/80 border border-white/5 shadow-inner'],

    // Text Variants
    ['text-glow', 'text-shadow-[0_0_20px_currentColor]'],
    ['text-gradient', 'bg-clip-text text-transparent bg-gradient-to-r'],

    // Depth Layers
    ['layer-background', 'z-0'],
    ['layer-particles', 'z-[1]'],
    ['layer-content', 'z-10'],
    ['layer-ui', 'z-20'],
    ['layer-trigger', 'z-30'],
    ['layer-overlay', 'z-40'],
    ['layer-modal', 'z-50'],

    // Ambient Effects
    ['glow-pulse', 'animate-pulse shadow-[0_0_30px_currentColor]'],
    [
      'border-glow',
      'border border-current shadow-[0_0_10px_currentColor,inset_0_0_10px_currentColor]',
    ],
  ],
  rules: [
    // 安全距离相关的工具类
    ['safe-area-pt', { 'padding-top': 'env(safe-area-inset-top, 0px)' }],
    ['safe-area-pb', { 'padding-bottom': 'env(safe-area-inset-bottom, 0px)' }],
    [
      'safe-area-px',
      {
        'padding-left': 'env(safe-area-inset-left, 0px)',
        'padding-right': 'env(safe-area-inset-right, 0px)',
      },
    ],
    [
      'safe-area-py',
      {
        'padding-top': 'env(safe-area-inset-top, 0px)',
        'padding-bottom': 'env(safe-area-inset-bottom, 0px)',
      },
    ],
    [
      'scrollbar-thin',
      {
        'scrollbar-width': 'thin',
        'border-radius': '30px',
        'scrollbar-color': 'rgba(153, 153, 153, 1) rgba(32, 32, 32, 1)',
      },
    ],
  ],
});
