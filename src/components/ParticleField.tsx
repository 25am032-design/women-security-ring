import { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  tone: 'olive' | 'crimson';
}

export function ParticleField({ emergencyActive }: { emergencyActive: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const emergencyRef = useRef(emergencyActive);

  useEffect(() => {
    emergencyRef.current = emergencyActive;
  }, [emergencyActive]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const count = Math.min(34, Math.max(16, Math.floor(width / 46)));
    const particles: Particle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.18,
      vy: -0.12 - Math.random() * 0.2,
      r: 1.2 + Math.random() * 1.8,
      alpha: 0.12 + Math.random() * 0.18,
      tone: i % 6 === 0 ? 'crimson' : 'olive',
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const isAlert = emergencyRef.current;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy * (isAlert ? 1.6 : 1);

        if (p.y < -10) p.y = height + 10;
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        if (isAlert && p.tone === 'crimson') {
          ctx.fillStyle = `rgba(185, 75, 69, ${p.alpha * 1.4})`;
        } else {
          ctx.fillStyle = `rgba(104, 115, 74, ${p.alpha})`;
        }
        ctx.fill();
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-80"
    />
  );
}
