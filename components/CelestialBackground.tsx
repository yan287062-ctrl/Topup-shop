'use client';

import React from 'react';

const TWINKLE_DOTS = [
  { top: '8%', left: '14%', size: 2.5, dur: '3.2s', delay: '0.2s', color: '#FFFFFF' },
  { top: '16%', left: '32%', size: 2, dur: '4.1s', delay: '1.1s', color: '#C3A9E0' },
  { top: '11%', left: '58%', size: 2.5, dur: '2.9s', delay: '0.7s', color: '#4C9AB2' },
  { top: '22%', left: '78%', size: 2, dur: '3.8s', delay: '1.8s', color: '#FFFFFF' },
  { top: '34%', left: '43%', size: 2.5, dur: '3.5s', delay: '2.1s', color: '#FFFFFF' },
  { top: '45%', left: '10%', size: 2.5, dur: '4.0s', delay: '0.9s', color: '#FFFFFF' },
  { top: '54%', left: '82%', size: 2.5, dur: '4.6s', delay: '0.5s', color: '#FFFFFF' },
  { top: '66%', left: '24%', size: 2, dur: '3.7s', delay: '2.4s', color: '#4C9AB2' },
  { top: '76%', left: '88%', size: 2.5, dur: '3.4s', delay: '1.9s', color: '#FFFFFF' },
  { top: '85%', left: '55%', size: 2.5, dur: '4.5s', delay: '1.4s', color: '#4C9AB2' },
];

const FOUR_POINT_SPARKLES = [
  { top: '12%', left: '19%', size: 18, dur: '4.2s', delay: '0.3s', color: '#F5F0DC' },
  { top: '25%', left: '72%', size: 15, dur: '5.0s', delay: '1.5s', color: '#C3A9E0' },
  { top: '56%', left: '12%', size: 14, dur: '3.9s', delay: '2.0s', color: '#4C9AB2' },
  { top: '74%', left: '76%', size: 16, dur: '4.8s', delay: '1.1s', color: '#C3A9E0' },
];

const SHOOTING_STARS = [
  { top: '5%', left: '80%', duration: '5.5s', delay: '0.5s' },
  { top: '14%', left: '95%', duration: '6.2s', delay: '3.2s' },
  { top: '22%', left: '68%', duration: '5.8s', delay: '6.0s' },
];

export default function CelestialBackground() {
  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      style={{
        background:
          'radial-gradient(circle at 15% 15%, rgba(195,169,224,0.22) 0%, transparent 45%), radial-gradient(circle at 85% 30%, rgba(76,154,178,0.22) 0%, transparent 48%), linear-gradient(135deg, #191252 0%, #281E76 50%, #413C8F 100%)',
      }}
    >
      {/* Subtle Floating Crescent Moon */}
      <div className="absolute top-20 right-6 md:right-16 opacity-20 animate-float-moon will-change-transform">
        <svg width="80" height="80" viewBox="0 0 100 100" fill="none">
          <path
            d="M68 14C46.5 14 29 31.5 29 53C29 74.5 46.5 92 68 92C75.5 92 82.5 89.8 88.5 86C73 84.5 61 71.4 61 55.5C61 39.6 73 26.5 88.5 25C82.5 18.2 75.5 14 68 14Z"
            fill="#F5F0DC"
          />
        </svg>
      </div>

      {/* Twinkling Small Star Dots */}
      {TWINKLE_DOTS.map((star, idx) => (
        <span
          key={`dot-${idx}`}
          className="absolute rounded-full animate-twinkle will-change-transform"
          style={
            {
              top: star.top,
              left: star.left,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.color,
              '--duration': star.dur,
              '--delay': star.delay,
            } as React.CSSProperties
          }
        />
      ))}

      {/* 4-Point Celestial Sparkles */}
      {FOUR_POINT_SPARKLES.map((sp, idx) => (
        <svg
          key={`sparkle-${idx}`}
          className="absolute animate-sparkle will-change-transform"
          width={sp.size}
          height={sp.size}
          viewBox="0 0 24 24"
          fill="none"
          style={
            {
              top: sp.top,
              left: sp.left,
              '--duration': sp.dur,
              '--delay': sp.delay,
            } as React.CSSProperties
          }
        >
          <path
            d="M12 1L14.3 9.7L23 12L14.3 14.3L12 23L9.7 14.3L1 12L9.7 9.7L12 1Z"
            fill={sp.color}
          />
        </svg>
      ))}

      {/* Falling / Shooting Stars */}
      {SHOOTING_STARS.map((s, idx) => (
        <div
          key={`shoot-${idx}`}
          className="shooting-star will-change-transform"
          style={
            {
              top: s.top,
              left: s.left,
              '--shoot-duration': s.duration,
              '--shoot-delay': s.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}