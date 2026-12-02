import React from 'react';
import type { BackgroundAnimationId } from '../../types';
import { ThreeBackgroundCanvas } from './ThreeBackgroundCanvas';

interface TimerBackgroundAnimationProps {
  animation: BackgroundAnimationId;
  isRunning: boolean;
  baseColor: string;
}

export const TimerBackgroundAnimation: React.FC<TimerBackgroundAnimationProps> = ({
  animation,
  isRunning,
  baseColor,
}) => {
  if (animation === 'none') {
    return null;
  }

  // Static (non-animated) soft blurred gradient atmosphere anchored on baseColor
  if (animation === 'static_blur') {
    return (
      <div
        className="absolute inset-0 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        {/* Top-left luminous color wash */}
        <div
          className="absolute -top-[20%] -left-[15%] w-[70vw] h-[70vw] max-w-[820px] max-h-[820px] rounded-full blur-[120px] opacity-55"
          style={{
            background: `radial-gradient(circle, rgba(255,255,255,0.45) 0%, ${baseColor} 55%, transparent 80%)`,
          }}
        />
        {/* Bottom-right warm/deep harmonic accent wash */}
        <div
          className="absolute -bottom-[25%] -right-[15%] w-[75vw] h-[75vw] max-w-[900px] max-h-[900px] rounded-full blur-[140px] opacity-50"
          style={{
            background:
              'radial-gradient(circle, rgba(215, 25, 95, 0.45) 0%, rgba(145, 35, 166, 0.35) 45%, transparent 75%)',
          }}
        />
        {/* Soft center halo behind the timer ring */}
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[55vw] h-[55vw] max-w-[640px] max-h-[640px] rounded-full blur-[100px] opacity-30"
          style={{
            background: 'radial-gradient(circle, rgba(255,255,255,0.6) 0%, transparent 70%)',
          }}
        />
        {/* Subtle depth gradient veil */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/30" />
      </div>
    );
  }

  return (
    <div
      className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity duration-700 ${
        isRunning ? 'opacity-100' : 'opacity-40 [animation-play-state:paused]'
      }`}
      aria-hidden="true"
    >
      {/* 3D WebGL / Three.js GPU-Accelerated Visual Layer */}
      <ThreeBackgroundCanvas
        animation={animation}
        isRunning={isRunning}
        baseColor={baseColor}
      />

      {/* Atmospheric Secondary Ambient Bloom Shaders (Deepens color & mood) */}
      <div className="absolute inset-0 pointer-events-none mix-blend-overlay opacity-30 bg-gradient-to-t from-black/40 via-transparent to-white/10" />
    </div>
  );
};
