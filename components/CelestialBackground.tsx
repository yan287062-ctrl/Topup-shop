'use client';

import React from 'react';

const TWINKLE_DOTS = [
  { top: '6%', left: '12%', size: 3, dur: '3.2s', delay: '0.2s', color: '#FFFFFF' },
  { top: '14%', left: '28%', size: 2, dur: '4.1s', delay: '1.1s', color: '#C3A9E0' },
  { top: '9%', left: '54%', size: 3, dur: '2.9s', delay: '0.7s', color: '#4C9AB2' },
  { top: '18%', left: '76%', size: 2.5, dur: '3.8s', delay: '1.8s', color: '#FFFFFF' },
  { top: '26%', left: '18%', size: 2, dur: '4.4s', delay: '0.4s', color: '#C3A9E0' },
  { top: '31%', left: '43%', size: 3, dur: '3.5s', delay: '2.1s', color: '#FFFFFF' },
  { top: '28%', left: '88%', size: 2.5, dur: '3.1s', delay: '1.3s', color: '#4C9AB2' },
  { top: '42%', left: '8%', size: 3, dur: '4.0s', delay: '0.9s', color: '#FFFFFF' },
  { top: '47%', left: '65%', size: 2, dur: '3.3s', delay: '1.6s', color: '#C3A9E0' },
  { top: '53%', left: '82%', size: 3, dur: '4.6s', delay: '0.5s', color: '#FFFFFF' },
  { top: '61%', left: '22%', size: 2.5, dur: '3.7s', delay: '2.4s', color: '#4C9AB2' },
  { top: '68%', left: '49%', size: 2, dur: '4.2s', delay: '1.0s', color: '#C3A9E0' },
  { top: '74%', left: '91%', size: 3, dur: '3.4s', delay: '1.9s', color: '#FFFFFF' },
  { top: '81%', left: '15%', size: 2.5, dur: '3.9s', delay: '0.3s', color: '#C3A9E0' },
  { top: '86%', left: '61%', size: 3, dur: '4.5s', delay: '1.4s', color: '#4C9AB2' },
  { top: '91%', left: '37%', size: 2, dur: '3.1s', delay: '2.2s', color: '#FFFFFF' },
];

const FOUR_POINT_SPARKLES = [
  { top: '11%', left: '19%', size: 20, dur: '4.2s', delay: '0.3s', color: '#F5F0DC' },
  { top: '22%', left: '68%', size: 16, dur: '5.0s', delay: '1.5s', color: '#C3A9E0' },
  { top: '38%', left: '84%', size: 22, dur: '4.6s', delay: '0.8s', color: '#F5F0DC' },
  { top: '57%', left: '11%', size: 15, dur: '3.9s', delay: '2.0s', color: '#4C9AB2' },
  { top: '72%', left: '74%', size: 18, dur: '4.8s', delay: '1.1s', color: '#C3A9E0' },
  { top: '84%', left: '29%', size: 14, dur: '4.3s', delay: '1.7s', color: '#F5F0DC' },
];

const SHOOTING_STARS = [
  { top: '4%', left: '78%', duration: '5.5s', delay: '0.5s' },
  { top: '12%', left: '95%', duration: '6.2s', delay: '2.8s' },
  { top: '2%', left: '52%', duration: '5.8s', delay: '5.1s' },
  { top: '24%', left: '88%', duration: '6.5s', delay: '7.4s' },
  { top: '18%', left: '64%', duration: '5.2s', delay: '9.6s' },
];

export default function CelestialBackground() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-gradient-to-br from-[#191252] via-[#281E76] to-[#413C8F]">
      {/* Ambient Nebula Glows (#C3A9E0 & #4C9AB2) */}
      <div className="absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full bg-[#C3A9E0]/25 blur-[135px]" />
      <div className="absolute top-[25%] right-[-10%] w-[480px] h-[480px] rounded-full bg-[#4C9AB2]/25 blur-[140px]" />
      <div className="absolute bottom-[-12%] left-[20%] w-[460px] h-[460px] rounded-full bg-[#413C8F]/60 blur-[130px]" />

      {/* Subtle Floating Crescent Moon */}
      <div className="absolute top-20 right-6 md:right-16 opacity-20 animate-float-moon">
        <svg width="86" height="86" viewBox="0 0 100 100" fill="none">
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
          className="absolute rounded-full animate-twinkle"
          style={
            {
              top: star.top,
              left: star.left,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.color,
              boxShadow: `0 0 8px ${star.color}`,
              '--duration': star.dur,
              '--delay': star.delay,
            } as React.CSSProperties
          }
        />
      ))}

      {/* 4-Point Celestial Sparkles (✦) */}
      {FOUR_POINT_SPARKLES.map((sp, idx) => (
        <svg
          key={`sparkle-${idx}`}
          className="absolute animate-sparkle"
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

      {/* Falling / Shooting Stars (ကြယ်ကြွေ Animation) */}
      {SHOOTING_STARS.map((s, idx) => (
        <div
          key={`shoot-${idx}`}
          className="shooting-star"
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