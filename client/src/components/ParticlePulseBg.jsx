import { useEffect, useRef } from 'react';

export default function ParticlePulseBg() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const mouse = { x: width / 2, y: height / 2, active: false };
    const count = Math.min(60, Math.floor((width * height) / 24000));
    const bubbles = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.42,
      vy: -Math.random() * 0.35 - 0.12,
      r: Math.random() * 3.2 + 1.4,
      hue: Math.random() > 0.48 ? '52, 211, 153' : '56, 189, 248',
      alpha: Math.random() * 0.4 + 0.2,
    }));

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        b.x += b.vx;
        b.y += b.vy;

        if (b.y < -10) {
          b.y = height + 10;
          b.x = Math.random() * width;
        }
        if (b.x < -10) b.x = width + 10;
        if (b.x > width + 10) b.x = -10;

        if (mouse.active) {
          const dx = mouse.x - b.x;
          const dy = mouse.y - b.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 160) {
            b.x -= dx * 0.004;
            b.y -= dy * 0.004;
          }
        }

        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${b.hue}, ${b.alpha})`;
        ctx.shadowColor = `rgba(${b.hue}, 0.65)`;
        ctx.shadowBlur = 10;
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Deep Emerald Green & Sapphire Blue Volumetric Ambient Orbs */}
      <div className="float-orb absolute -top-36 -left-24 h-[520px] w-[520px] rounded-full bg-emerald-500/28 blur-[140px]" />
      <div
        className="float-orb absolute top-1/4 -right-32 h-[560px] w-[560px] rounded-full bg-blue-700/38 blur-[145px]"
        style={{ animationDelay: '-4s' }}
      />
      <div
        className="float-orb absolute -bottom-36 left-1/4 h-[480px] w-[480px] rounded-full bg-teal-500/25 blur-[135px]"
        style={{ animationDelay: '-8s' }}
      />

      {/* 3D Shaded Floating Glossy Spheres */}
      <div
        aria-hidden="true"
        className="sphere-3d absolute top-24 right-[12%] hidden h-28 w-28 rounded-full opacity-75 lg:block"
        style={{
          background:
            'radial-gradient(circle at 30% 28%, rgba(255,255,255,0.75) 0%, rgba(16,185,129,0.58) 28%, rgba(29,78,216,0.72) 70%, rgba(3,19,33,0.92) 100%)',
          boxShadow:
            '0 24px 48px rgba(16,185,129,0.32), inset -8px -10px 22px rgba(4,24,54,0.78)',
        }}
      />
      <div
        aria-hidden="true"
        className="sphere-3d absolute bottom-28 left-[6%] hidden h-20 w-20 rounded-full opacity-65 lg:block"
        style={{
          animationDelay: '-5s',
          background:
            'radial-gradient(circle at 30% 28%, rgba(255,255,255,0.75) 0%, rgba(56,189,248,0.6) 30%, rgba(5,150,105,0.68) 72%, rgba(3,19,33,0.92) 100%)',
          boxShadow:
            '0 18px 36px rgba(56,189,248,0.32), inset -6px -8px 18px rgba(4,24,54,0.78)',
        }}
      />

      {/* Subtle 3D Perspective Floor Grid */}
      <div className="perspective-grid-3d absolute inset-x-0 bottom-0 h-[44vh] opacity-60" />

      <canvas ref={canvasRef} className="absolute inset-0 opacity-90" />
    </div>
  );
}
