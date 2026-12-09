'use client';

import React from 'react';

const SNOWFLAKES = [
  { left: '4%', size: 4, dur: '9s', delay: '0s', opacity: 0.78 },
  { left: '11%', size: 6, dur: '12s', delay: '-3s', opacity: 0.6 },
  { left: '18%', size: 3.5, dur: '8.5s', delay: '-1.5s', opacity: 0.8 },
  { left: '25%', size: 5.5, dur: '11s', delay: '-5s', opacity: 0.55 },
  { left: '32%', size: 4, dur: '10s', delay: '-2s', opacity: 0.72 },
  { left: '39%', size: 6.5, dur: '13s', delay: '-6s', opacity: 0.52 },
  { left: '47%', size: 3.5, dur: '9.5s', delay: '-0.8s', opacity: 0.75 },
  { left: '54%', size: 5, dur: '11.5s', delay: '-4.2s', opacity: 0.65 },
  { left: '61%', size: 4, dur: '8.8s', delay: '-2.6s', opacity: 0.8 },
  { left: '68%', size: 6, dur: '12.5s', delay: '-7s', opacity: 0.55 },
  { left: '75%', size: 3.5, dur: '9.2s', delay: '-1.2s', opacity: 0.75 },
  { left: '82%', size: 5.5, dur: '10.8s', delay: '-3.8s', opacity: 0.65 },
  { left: '89%', size: 4.5, dur: '11.2s', delay: '-5.5s', opacity: 0.7 },
  { left: '95%', size: 3.5, dur: '8.6s', delay: '-0.5s', opacity: 0.8 },
];

const FAIRY_LIGHTS = [
  { color: '#B5141B', delay: '0s' },
  { color: '#C9A04E', delay: '0.4s' },
  { color: '#EFE3C8', delay: '0.8s' },
  { color: '#2E4A30', delay: '1.2s' },
  { color: '#B5141B', delay: '0.2s' },
  { color: '#C9A04E', delay: '0.6s' },
  { color: '#EFE3C8', delay: '1.0s' },
  { color: '#B5141B', delay: '0.5s' },
  { color: '#C9A04E', delay: '0.9s' },
  { color: '#EFE3C8', delay: '0.3s' },
  { color: '#2E4A30', delay: '0.7s' },
  { color: '#C9A04E', delay: '1.1s' },
];

function CelestialBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      style={{
        contain: 'strict',
        background: `
          radial-gradient(circle at 12% 10%, rgba(181, 20, 27, 0.34) 0%, rgba(181, 20, 27, 0) 42%),
          radial-gradient(circle at 88% 16%, rgba(201, 160, 78, 0.24) 0%, rgba(201, 160, 78, 0) 42%),
          radial-gradient(circle at 50% 92%, rgba(46, 74, 48, 0.65) 0%, rgba(46, 74, 48, 0) 56%),
          linear-gradient(155deg, #2B090C 0%, #5A1014 38%, #1C2E1E 100%)
        `,
      }}
    >
      <style>{`
        @keyframes pgSnowFall {
          0% { transform: translate3d(0, -10vh, 0); }
          50% { transform: translate3d(16px, 50vh, 0); }
          100% { transform: translate3d(-10px, 110vh, 0); }
        }
        @keyframes pgBulbTwinkle {
          0%, 100% { opacity: 0.45; }
          50% { opacity: 1; }
        }
        .pg-snowflake {
          position: absolute;
          top: -12px;
          border-radius: 9999px;
          background: radial-gradient(circle, #EFE3C8 25%, rgba(239, 227, 200, 0.35) 100%);
          animation: pgSnowFall var(--sdur, 10s) linear var(--sdelay, 0s) infinite;
          will-change: transform;
        }
        .pg-fairy-bulb {
          animation: pgBulbTwinkle 2.2s ease-in-out var(--bdelay, 0s) infinite;
          will-change: opacity;
        }
        @media (prefers-reduced-motion: reduce) {
          .pg-snowflake, .pg-fairy-bulb { animation: none; }
        }
      `}</style>

      {/* Top Twinkling Christmas Fairy Lights */}
      <div className="absolute top-0 left-0 right-0 flex items-start justify-around px-2">
        <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-[#C9A04E]/35" />
        {FAIRY_LIGHTS.map((bulb, idx) => (
          <div key={idx} className="flex flex-col items-center">
            <span className="w-[1.5px] h-2 bg-[#C9A04E]/45" />
            <span
              className="pg-fairy-bulb w-2 h-2.5 rounded-full"
              style={
                {
                  backgroundColor: bulb.color,
                  boxShadow: `0 0 8px ${bulb.color}`,
                  '--bdelay': bulb.delay,
                } as React.CSSProperties
              }
            />
          </div>
        ))}
      </div>

      {/* Subtle Antique Gold Christmas Star */}
      <div className="absolute top-16 right-6 md:right-14 opacity-30">
        <svg width="68" height="68" viewBox="0 0 100 100" fill="none">
          <path
            d="M50 6L58 38L92 50L58 62L50 94L42 62L8 50L42 38L50 6Z"
            fill="#C9A04E"
          />
        </svg>
      </div>

      {/* Lightweight GPU Falling Champagne Snowflakes */}
      {SNOWFLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="pg-snowflake"
          style={
            {
              left: flake.left,
              width: `${flake.size}px`,
              height: `${flake.size}px`,
              opacity: flake.opacity,
              '--sdur': flake.dur,
              '--sdelay': flake.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

export default React.memo(CelestialBackground);