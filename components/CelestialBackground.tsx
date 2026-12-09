'use client';

import React from 'react';

const SNOWFLAKES = [
  { left: '4%', size: 4, dur: '9s', delay: '0s', opacity: 0.75 },
  { left: '11%', size: 6, dur: '12s', delay: '-3s', opacity: 0.6 },
  { left: '18%', size: 3.5, dur: '8.5s', delay: '-1.5s', opacity: 0.8 },
  { left: '25%', size: 5.5, dur: '11s', delay: '-5s', opacity: 0.55 },
  { left: '32%', size: 4, dur: '10s', delay: '-2s', opacity: 0.7 },
  { left: '39%', size: 6.5, dur: '13s', delay: '-6s', opacity: 0.5 },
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
  { color: '#EF4444', delay: '0s' },
  { color: '#F7D774', delay: '0.4s' },
  { color: '#10B981', delay: '0.8s' },
  { color: '#38BDF8', delay: '1.2s' },
  { color: '#EF4444', delay: '0.2s' },
  { color: '#F7D774', delay: '0.6s' },
  { color: '#10B981', delay: '1.0s' },
  { color: '#EF4444', delay: '0.5s' },
  { color: '#F7D774', delay: '0.9s' },
  { color: '#38BDF8', delay: '0.3s' },
  { color: '#10B981', delay: '0.7s' },
  { color: '#F7D774', delay: '1.1s' },
];

function CelestialBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      style={{
        contain: 'strict',
        background: `
          radial-gradient(circle at 12% 8%, rgba(220, 38, 38, 0.24) 0%, rgba(220, 38, 38, 0) 40%),
          radial-gradient(circle at 88% 14%, rgba(247, 215, 116, 0.2) 0%, rgba(247, 215, 116, 0) 42%),
          radial-gradient(circle at 50% 95%, rgba(16, 94, 72, 0.42) 0%, rgba(7, 22, 21, 0) 55%),
          linear-gradient(150deg, #071615 0%, #0D2522 50%, #191224 100%)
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
          background: radial-gradient(circle, #FFFFFF 20%, rgba(224, 242, 254, 0.45) 100%);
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
        <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-[#F7D774]/25" />
        {FAIRY_LIGHTS.map((bulb, idx) => (
          <div key={idx} className="flex flex-col items-center">
            <span className="w-[1.5px] h-2 bg-[#F7D774]/35" />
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

      {/* Subtle Golden Christmas Star at Top-Right */}
      <div className="absolute top-16 right-6 md:right-14 opacity-30">
        <svg width="68" height="68" viewBox="0 0 100 100" fill="none">
          <path
            d="M50 6L58 38L92 50L58 62L50 94L42 62L8 50L42 38L50 6Z"
            fill="#F7D774"
          />
        </svg>
      </div>

      {/* Lightweight GPU Falling Snowflakes */}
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