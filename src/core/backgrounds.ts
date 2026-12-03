import type { ElementType } from 'react';
import {
  Ban,
  Palette,
  Waves,
  CircleDot,
  Sparkle,
  Droplet,
  Sparkles,
} from 'lucide-react';
import type { BackgroundAnimationId } from '../types';

export interface BackgroundOptionConfig {
  id: BackgroundAnimationId;
  label: string;
  desc: string;
  icon: ElementType;
}

export const BACKGROUND_OPTIONS: BackgroundOptionConfig[] = [
  { id: 'none', label: 'None', desc: 'Clean solid color', icon: Ban },
  { id: 'static_blur', label: 'Blurred Gradient', desc: 'Static soft blurred wash', icon: Palette },
  { id: 'aurora', label: 'Silk Aurora', desc: 'Slow flowing silk curtains', icon: Waves },
  { id: 'breathing', label: 'Breathing Glow', desc: 'Meditative expanding halo', icon: CircleDot },
  { id: 'orbs', label: 'Blurred Bokeh', desc: 'Soft out-of-focus light orbs', icon: Sparkle },
  { id: 'liquid', label: 'Liquid Mesh', desc: 'Living silk mesh gradient', icon: Droplet },
  { id: 'stars', label: 'Nebula Mist', desc: 'Dreamy clouds & soft starlight', icon: Sparkles },
];

export const getBackgroundLabel = (id?: BackgroundAnimationId): string =>
  BACKGROUND_OPTIONS.find((opt) => opt.id === id)?.label || 'Silk Aurora';
