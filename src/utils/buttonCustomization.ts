export type ButtonPresetId =
  | 'coral-ember'
  | 'midnight-coral'
  | 'obsidian-navy'
  | 'crimson-flare';

export type ButtonShapeId = 'sharp' | 'modern' | 'soft' | 'pill';

export type ButtonFinishId = 'gradient' | 'glow-rim' | 'sheen';

export type ButtonMotionId = 'spring' | 'magnetic' | 'crisp';

export interface ButtonStyleConfig {
  preset: ButtonPresetId;
  shape: ButtonShapeId;
  finish: ButtonFinishId;
  motion: ButtonMotionId;
}

export const BUTTON_STYLE_STORAGE_KEY = 'skillswap_button_style_v1';

export const DEFAULT_BUTTON_STYLE: ButtonStyleConfig = {
  preset: 'coral-ember',
  shape: 'modern',
  finish: 'sheen',
  motion: 'spring',
};

export interface ButtonPresetMeta {
  id: ButtonPresetId;
  label: string;
  gradient: string;
  hoverGradient: string;
  rimColor: string;
  glowShadow: string;
  swatch: string;
}

export const BUTTON_PRESETS: ButtonPresetMeta[] = [
  {
    id: 'coral-ember',
    label: 'Coral Ember',
    gradient: 'linear-gradient(135deg, #E24E3B 0%, #BF3525 100%)',
    hoverGradient: 'linear-gradient(135deg, #D2412F 0%, #AD2D1E 100%)',
    rimColor: '#FF7D66',
    glowShadow: '0 6px 20px -4px rgba(226, 78, 59, 0.45)',
    swatch: 'linear-gradient(135deg, #E24E3B, #BF3525)',
  },
  {
    id: 'midnight-coral',
    label: 'Navy to Coral',
    gradient: 'linear-gradient(135deg, #0B1933 0%, #B83526 100%)',
    hoverGradient: 'linear-gradient(135deg, #12264B 0%, #9E2B1E 100%)',
    rimColor: '#FF8570',
    glowShadow: '0 6px 20px -4px rgba(184, 53, 38, 0.42)',
    swatch: 'linear-gradient(135deg, #0B1933, #B83526)',
  },
  {
    id: 'obsidian-navy',
    label: 'Black & Navy',
    gradient: 'linear-gradient(135deg, #05080F 0%, #152E57 100%)',
    hoverGradient: 'linear-gradient(135deg, #0B1324 0%, #1E3E73 100%)',
    rimColor: '#5B87D1',
    glowShadow: '0 6px 20px -4px rgba(21, 46, 87, 0.5)',
    swatch: 'linear-gradient(135deg, #05080F, #152E57)',
  },
  {
    id: 'crimson-flare',
    label: 'Crimson Coral',
    gradient: 'linear-gradient(135deg, #D92B47 0%, #991B36 100%)',
    hoverGradient: 'linear-gradient(135deg, #C4233E 0%, #83142C 100%)',
    rimColor: '#FF6B81',
    glowShadow: '0 6px 20px -4px rgba(217, 43, 71, 0.45)',
    swatch: 'linear-gradient(135deg, #D92B47, #991B36)',
  },
];

export const BUTTON_SHAPES: { id: ButtonShapeId; label: string; radius: string }[] = [
  { id: 'sharp', label: 'Sharp', radius: '4px' },
  { id: 'modern', label: 'Modern', radius: '8px' },
  { id: 'soft', label: 'Soft', radius: '14px' },
  { id: 'pill', label: 'Capsule', radius: '9999px' },
];

export const BUTTON_FINISHES: { id: ButtonFinishId; label: string; detail: string }[] = [
  { id: 'sheen', label: 'Glass Sheen', detail: 'Gradient + hover light sweep' },
  { id: 'gradient', label: 'Matte Gradient', detail: 'Clean flat gradient fill' },
  { id: 'glow-rim', label: 'Coral Glow Rim', detail: 'Crisp rim border + soft glow' },
];

export const BUTTON_MOTIONS: { id: ButtonMotionId; label: string; detail: string }[] = [
  { id: 'spring', label: 'Spring Lift', detail: 'Bouncy elevation on hover' },
  { id: 'magnetic', label: 'Magnetic Pull', detail: 'Follows pointer movement' },
  { id: 'crisp', label: 'Crisp Tactile', detail: 'Instant zero-float press' },
];

export function resolveButtonStyleVars(config: ButtonStyleConfig): Record<string, string> {
  const preset =
    BUTTON_PRESETS.find((p) => p.id === config.preset) ?? BUTTON_PRESETS[0];
  const shape =
    BUTTON_SHAPES.find((s) => s.id === config.shape) ?? BUTTON_SHAPES[1];

  const isGlow = config.finish === 'glow-rim';

  return {
    '--btn-bg': isGlow
      ? `linear-gradient(135deg, #060A14 0%, #0F2142 100%)`
      : preset.gradient,
    '--btn-bg-hover': isGlow ? preset.gradient : preset.hoverGradient,
    '--btn-border': isGlow ? `1.5px solid ${preset.rimColor}` : '1px solid transparent',
    '--btn-shadow': isGlow ? preset.glowShadow : '0 2px 10px -2px rgba(4, 6, 11, 0.35)',
    '--btn-shadow-hover': preset.glowShadow,
    '--btn-radius': shape.radius,
  };
}

export function applyButtonStyleToRoot(config: ButtonStyleConfig): void {
  if (typeof document === 'undefined') return;
  const vars = resolveButtonStyleVars(config);
  const root = document.documentElement;
  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }
  root.dataset.btnFinish = config.finish;
  root.dataset.btnMotion = config.motion;
}

export function loadButtonStyle(): ButtonStyleConfig {
  if (typeof window === 'undefined') return DEFAULT_BUTTON_STYLE;
  try {
    const raw = window.localStorage.getItem(BUTTON_STYLE_STORAGE_KEY);
    if (!raw) return DEFAULT_BUTTON_STYLE;
    const parsed = JSON.parse(raw) as Partial<ButtonStyleConfig>;
    return {
      preset: BUTTON_PRESETS.some((p) => p.id === parsed.preset)
        ? (parsed.preset as ButtonPresetId)
        : DEFAULT_BUTTON_STYLE.preset,
      shape: BUTTON_SHAPES.some((s) => s.id === parsed.shape)
        ? (parsed.shape as ButtonShapeId)
        : DEFAULT_BUTTON_STYLE.shape,
      finish: BUTTON_FINISHES.some((f) => f.id === parsed.finish)
        ? (parsed.finish as ButtonFinishId)
        : DEFAULT_BUTTON_STYLE.finish,
      motion: BUTTON_MOTIONS.some((m) => m.id === parsed.motion)
        ? (parsed.motion as ButtonMotionId)
        : DEFAULT_BUTTON_STYLE.motion,
    };
  } catch {
    return DEFAULT_BUTTON_STYLE;
  }
}

export function saveButtonStyle(config: ButtonStyleConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(BUTTON_STYLE_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}
