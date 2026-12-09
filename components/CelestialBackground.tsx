'use client';

import React, { useEffect, useRef } from 'react';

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

interface SnowParticle {
  x: number;
  y: number;
  size: number;
  speedY: number;
  speedX: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  rotation: number;
  rotSpeed: number;
  opacity: number;
  spriteIdx: number;
}

function createCrystalSprite(variant: number): HTMLCanvasElement {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const cx = size / 2;
  const cy = size / 2;

  if (variant === 0) {
    // Soft out-of-focus snow puff (background depth layer)
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 24);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.45, 'rgba(239, 227, 200, 0.55)');
    grad.addColorStop(1, 'rgba(239, 227, 200, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    return c;
  }

  // Real 6-point intricate crystal snowflake
  ctx.translate(cx, cy);
  ctx.strokeStyle = variant === 1 ? '#FFFFFF' : '#EFE3C8';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(255, 255, 255, 0.55)';
  ctx.shadowBlur = 4;

  const arms = 6;
  const radius = variant === 1 ? 24 : 21;

  for (let i = 0; i < arms; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / arms);

    // Main crystal spine
    ctx.lineWidth = variant === 1 ? 2.2 : 1.9;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -radius);
    ctx.stroke();

    // Outer V-branches
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.65);
    ctx.lineTo(-6.5, -radius * 0.88);
    ctx.moveTo(0, -radius * 0.65);
    ctx.lineTo(6.5, -radius * 0.88);
    ctx.stroke();

    // Inner V-branches
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.36);
    ctx.lineTo(-5, -radius * 0.56);
    ctx.moveTo(0, -radius * 0.36);
    ctx.lineTo(5, -radius * 0.56);
    ctx.stroke();

    if (variant === 2) {
      // Delicate diamond tip accent
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.2);
      ctx.lineTo(-2.8, -radius * 0.3);
      ctx.lineTo(0, -radius * 0.4);
      ctx.lineTo(2.8, -radius * 0.3);
      ctx.closePath();
      ctx.stroke();
    }

    ctx.restore();
  }

  // Glowing crystal center
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

function CelestialBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sprites = [createCrystalSprite(0), createCrystalSprite(1), createCrystalSprite(2)];

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let particles: SnowParticle[] = [];
    let rafId = 0;
    let lastTime = performance.now();

    const makeParticle = (randomY: boolean): SnowParticle => {
      const layer = Math.random();
      // 0..0.42 background soft snow, 0.42..0.78 mid crystal, 0.78..1.0 foreground big crystal
      if (layer < 0.42) {
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : -20 - Math.random() * 40,
          size: 7 + Math.random() * 7,
          speedY: 18 + Math.random() * 18,
          speedX: (Math.random() - 0.5) * 8,
          swayAmp: 10 + Math.random() * 14,
          swaySpeed: 0.6 + Math.random() * 0.6,
          phase: Math.random() * Math.PI * 2,
          rotation: 0,
          rotSpeed: 0,
          opacity: 0.28 + Math.random() * 0.32,
          spriteIdx: 0,
        };
      }

      if (layer < 0.78) {
        return {
          x: Math.random() * width,
          y: randomY ? Math.random() * height : -24 - Math.random() * 50,
          size: 13 + Math.random() * 9,
          speedY: 28 + Math.random() * 24,
          speedX: (Math.random() - 0.5) * 12,
          swayAmp: 16 + Math.random() * 20,
          swaySpeed: 0.7 + Math.random() * 0.7,
          phase: Math.random() * Math.PI * 2,
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.9,
          opacity: 0.52 + Math.random() * 0.3,
          spriteIdx: Math.random() > 0.5 ? 1 : 2,
        };
      }

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -32 - Math.random() * 60,
        size: 21 + Math.random() * 11,
        speedY: 42 + Math.random() * 30,
        speedX: (Math.random() - 0.5) * 16,
        swayAmp: 22 + Math.random() * 26,
        swaySpeed: 0.8 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 1.2,
        opacity: 0.72 + Math.random() * 0.25,
        spriteIdx: Math.random() > 0.45 ? 1 : 2,
      };
    };

    const initSize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = width < 640 ? 46 : 78;
      if (particles.length === 0) {
        particles = Array.from({ length: targetCount }, () => makeParticle(true));
      } else if (particles.length < targetCount) {
        while (particles.length < targetCount) particles.push(makeParticle(true));
      } else if (particles.length > targetCount) {
        particles = particles.slice(0, targetCount);
      }
    };

    initSize();

    const drawFrame = (now: number) => {
      rafId = requestAnimationFrame(drawFrame);
      if (document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Gentle shifting winter breeze
      const globalWind = Math.sin(now * 0.00035) * 18;

      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.phase += p.swaySpeed * dt;
        p.y += p.speedY * dt;
        p.x += (p.speedX + globalWind * (p.size / 22)) * dt + Math.cos(p.phase) * p.swayAmp * dt * 0.7;
        p.rotation += p.rotSpeed * dt;

        // Wrap smoothly around screen edges
        if (p.y > height + p.size) {
          particles[i] = makeParticle(false);
          continue;
        }
        if (p.x > width + p.size) p.x = -p.size;
        if (p.x < -p.size) p.x = width + p.size;

        const sprite = sprites[p.spriteIdx];
        ctx.globalAlpha = p.opacity;

        if (p.spriteIdx === 0) {
          ctx.drawImage(sprite, p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.drawImage(sprite, -p.size / 2, -p.size / 2, p.size, p.size);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
    };

    if (!prefersReduced) {
      rafId = requestAnimationFrame(drawFrame);
    } else {
      drawFrame(performance.now());
      cancelAnimationFrame(rafId);
    }

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(initSize, 150);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      if (resizeTimer) clearTimeout(resizeTimer);
    };
  }, []);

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
        @keyframes pgBulbTwinkle {
          0%, 100% { opacity: 0.45; }
          50% { opacity: 1; }
        }
        .pg-fairy-bulb {
          animation: pgBulbTwinkle 2.2s ease-in-out var(--bdelay, 0s) infinite;
          will-change: opacity;
        }
        @media (prefers-reduced-motion: reduce) {
          .pg-fairy-bulb { animation: none; }
        }
      `}</style>

      {/* Top Twinkling Christmas Fairy Lights */}
      <div className="absolute top-0 left-0 right-0 flex items-start justify-around px-2 z-10">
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
      <div className="absolute top-16 right-6 md:right-14 opacity-30 z-10">
        <svg width="68" height="68" viewBox="0 0 100 100" fill="none">
          <path
            d="M50 6L58 38L92 50L58 62L50 94L42 62L8 50L42 38L50 6Z"
            fill="#C9A04E"
          />
        </svg>
      </div>

      {/* Realistic 60fps Crystal Snowfall Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
    </div>
  );
}

export default React.memo(CelestialBackground);