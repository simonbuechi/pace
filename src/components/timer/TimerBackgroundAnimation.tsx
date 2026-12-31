import React from 'react';
import type { BackgroundAnimationId } from '../../types';
import { WebGLBackgroundCanvas } from './WebGLBackgroundCanvas';

interface TimerBackgroundAnimationProps {
  animation: BackgroundAnimationId;
  isRunning: boolean;
  baseColor: string;
  progress?: number;
}

export const TimerBackgroundAnimation: React.FC<TimerBackgroundAnimationProps> = ({
  animation,
  isRunning,
  baseColor,
  progress = 0,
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
        <div
          className="absolute -top-[20%] -left-[15%] w-[70vw] h-[70vw] max-w-[820px] max-h-[820px] rounded-full blur-[120px] opacity-55"
          style={{
            background: `radial-gradient(circle, rgba(255,255,255,0.45) 0%, ${baseColor} 55%, transparent 80%)`,
          }}
        />
        <div
          className="absolute -bottom-[25%] -right-[15%] w-[75vw] h-[75vw] max-w-[900px] max-h-[900px] rounded-full blur-[140px] opacity-50"
          style={{
            background:
              'radial-gradient(circle, rgba(215, 25, 95, 0.45) 0%, rgba(145, 35, 166, 0.35) 45%, transparent 75%)',
          }}
        />
        <div
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[55vw] h-[55vw] max-w-[640px] max-h-[640px] rounded-full blur-[100px] opacity-30"
          style={{
            background: 'radial-gradient(circle, rgba(255,255,255,0.6) 0%, transparent 70%)',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-white/10 via-transparent to-black/30" />
      </div>
    );
  }

  return (
    <div
      className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity duration-1000 ${
        isRunning ? 'opacity-100' : 'opacity-65'
      }`}
      aria-hidden="true"
    >
      {/* Full-screen WebGL GLSL fragment shader layer */}
      <WebGLBackgroundCanvas
        animation={animation}
        isRunning={isRunning}
        baseColor={baseColor}
        progress={progress}
      />
    </div>
  );
};
