'use client';

import React from 'react';

const LIGHT_STARS = [
  { top: '8%', left: '14%', size: 2.5, dur: '3.6s', delay: '0.2s', color: '#FFFFFF' },
  { top: '16%', left: '34%', size: 2, dur: '4.4s', delay: '1.1s', color: '#C3A9E0' },
  { top: '11%', left: '62%', size: 2.5, dur: '3.4s', delay: '0.7s', color: '#8EE3FC' },
  { top: '24%', left: '84%', size: 2, dur: '4.2s', delay: '1.6s', color: '#FFFFFF' },
  { top: '38%', left: '12%', size: 2.5, dur: '4.0s', delay: '0.9s', color: '#C3A9E0' },
  { top: '48%', left: '72%', size: 2, dur: '3.8s', delay: '1.4s', color: '#FFFFFF' },
  { top: '66%', left: '24%', size: 2.5, dur: '4.5s', delay: '0.5s', color: '#8EE3FC' },
  { top: '78%', left: '86%', size: 2, dur: '3.7s', delay: '1.9s', color: '#FFFFFF' },
  { top: '88%', left: '46%', size: 2.5, dur: '4.3s', delay: '1.0s', color: '#C3A9E0' },
];

function CelestialBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      style={{
        contain: 'strict',
        background: `
          radial-gradient(circle at 12% 10%, rgba(195, 169, 224, 0.24) 0%, rgba(195, 169, 224, 0) 42%),
          radial-gradient(circle at 90% 28%, rgba(76, 154, 178, 0.22) 0%, rgba(76, 154, 178, 0) 45%),
          radial-gradient(circle at 35% 92%, rgba(65, 60, 143, 0.55) 0%, rgba(25, 18, 82, 0) 50%),
          linear-gradient(135deg, #191252 0%, #281E76 52%, #3A3586 100%)
        `,
      }}
    >
      <style>{`
        @keyframes pgTwinkleLite {
          0%, 100% { opacity: 0.28; }
          50% { opacity: 0.95; }
        }
        @keyframes pgShootLite {
          0% { transform: translate3d(0, 0, 0) rotate(-35deg); opacity: 0; }
          8% { opacity: 0.9; }
          24% { transform: translate3d(-260px, 180px, 0) rotate(-35deg); opacity: 0; }
          100% { transform: translate3d(-260px, 180px, 0) rotate(-35deg); opacity: 0; }
        }
        .pg-star-dot {
          animation: pgTwinkleLite var(--dur, 4s) ease-in-out var(--delay, 0s) infinite;
          will-change: opacity;
        }
        .pg-shoot-lite {
          position: absolute;
          width: 90px;
          height: 1.5px;
          border-radius: 9999px;
          background: linear-gradient(90deg, rgba(255,255,255,0.95), rgba(142,227,252,0.45), transparent);
          animation: pgShootLite var(--sdur, 7s) linear var(--sdelay, 0s) infinite;
          will-change: transform, opacity;
        }
        @media (prefers-reduced-motion: reduce) {
          .pg-star-dot, .pg-shoot-lite { animation: none; }
        }
      `}</style>

      {/* Static Crescent Moon (Zero Repaint Cost) */}
      <div className="absolute top-14 right-6 md:right-14 opacity-25">
        <svg width="76" height="76" viewBox="0 0 100 100" fill="none">
          <path
            d="M68 14C46.5 14 29 31.5 29 53C29 74.5 46.5 92 68 92C75.5 92 82.5 89.8 88.5 86C73 84.5 61 71.4 61 55.5C61 39.6 73 26.5 88.5 25C82.5 18.2 75.5 14 68 14Z"
            fill="#F5F0DC"
          />
        </svg>
      </div>

      {/* Lightweight GPU Twinkling Stars */}
      {LIGHT_STARS.map((star, idx) => (
        <span
          key={idx}
          className="pg-star-dot absolute rounded-full"
          style={
            {
              top: star.top,
              left: star.left,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.color,
              '--dur': star.dur,
              '--delay': star.delay,
            } as React.CSSProperties
          }
        />
      ))}

      {/* 2 Lightweight GPU Shooting Stars */}
      <div
        className="pg-shoot-lite"
        style={{ top: '10%', left: '84%', '--sdur': '7.5s', '--sdelay': '0.8s' } as React.CSSProperties}
      />
      <div
        className="pg-shoot-lite"
        style={{ top: '26%', left: '92%', '--sdur': '9s', '--sdelay': '4.2s' } as React.CSSProperties}
      />
    </div>
  );
}

export default React.memo(CelestialBackground);