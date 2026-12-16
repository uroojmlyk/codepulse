import { useEffect, useRef } from 'react';

const GLYPHS = ['</>', '{ }', 'AI', '01', 'λ', '⚡'];

export default function ParticlePulseBg() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;
    let time = 0;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const mouse = { x: width * 0.5, y: height * 0.4, active: false };

    const nodeCount = Math.min(48, Math.max(24, Math.floor((width * height) / 32000)));
    const nodes = Array.from({ length: nodeCount }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.48,
      vy: -Math.random() * 0.28 - 0.08,
      r: Math.random() * 2.5 + 1.5,
      isRed: idx % 2 === 0,
      phase: Math.random() * Math.PI * 2,
    }));

    const glyphs = Array.from({ length: 12 }, (_, idx) => ({
      text: GLYPHS[idx % GLYPHS.length],
      x: Math.random() * width,
      y: Math.random() * height,
      vy: -(Math.random() * 0.26 + 0.14),
      drift: (Math.random() - 0.5) * 0.2,
      alpha: Math.random() * 0.12 + 0.06,
      size: Math.floor(Math.random() * 4) + 11,
      isRed: idx % 2 === 0,
    }));

    const ripples = [];

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const handleMouseMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };

    const handleClick = (e) => {
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 8,
        maxRadius: 220,
        alpha: 0.6,
      });
      if (ripples.length > 6) ripples.shift();
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('mousedown', handleClick, { passive: true });

    // CodePulse heartbeat + harmonic wave height
    const getPulseOffset = (x, baseY, speed, amp, freq) => {
      const wave = Math.sin(x * freq + time * speed) * amp;
      const beatCycle = ((x * 0.0045 - time * 0.7) % 1 + 1) % 1;
      let spike = 0;
      if (beatCycle > 0.42 && beatCycle < 0.47) {
        spike = -Math.sin(((beatCycle - 0.42) / 0.05) * Math.PI) * amp * 1.45;
      } else if (beatCycle >= 0.47 && beatCycle < 0.52) {
        spike = Math.sin(((beatCycle - 0.47) / 0.05) * Math.PI) * amp * 2.1;
      } else if (beatCycle >= 0.52 && beatCycle < 0.56) {
        spike = -Math.sin(((beatCycle - 0.52) / 0.04) * Math.PI) * amp * 0.85;
      }
      return baseY + wave + spike;
    };

    const drawPulseRibbon = (baseY, speed, amp, freq, strokeStyle, glowColor, beadSpeed) => {
      ctx.save();
      ctx.beginPath();
      const step = 10;
      for (let x = 0; x <= width; x += step) {
        const y = getPulseOffset(x, baseY, speed, amp, freq);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = 1.75;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 14;
      ctx.stroke();

      // Traveling photon bead along the Red/Blue CodePulse wave
      const beadX = ((time * beadSpeed) % (width + 180)) - 90;
      const beadY = getPulseOffset(beadX, baseY, speed, amp, freq);
      ctx.beginPath();
      ctx.arc(beadX, beadY, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 20;
      ctx.fill();
      ctx.restore();
    };

    const render = () => {
      time += 0.016;
      ctx.clearRect(0, 0, width, height);

      // 1. Cursor ambient Red + Blue dual glow halo
      if (mouse.active) {
        const halo = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 250);
        halo.addColorStop(0, 'rgba(59, 130, 246, 0.14)');
        halo.addColorStop(0.5, 'rgba(239, 68, 68, 0.08)');
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(mouse.x - 250, mouse.y - 250, 500, 500);
      }

      // 2. Dual signature Red & Blue CodePulse heartbeat waveforms
      drawPulseRibbon(
        height * 0.28,
        1.35,
        16,
        0.0085,
        'rgba(59, 130, 246, 0.28)',
        'rgba(56, 189, 248, 0.85)',
        235
      );
      drawPulseRibbon(
        height * 0.72,
        -1.05,
        14,
        0.007,
        'rgba(239, 68, 68, 0.26)',
        'rgba(244, 63, 94, 0.85)',
        180
      );

      // 3. Neural Red & Blue constellation connections + magnetic nodes
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx;
        a.y += a.vy;
        a.phase += 0.03;

        if (a.y < -20) {
          a.y = height + 20;
          a.x = Math.random() * width;
        }
        if (a.x < -20) a.x = width + 20;
        if (a.x > width + 20) a.x = -20;

        if (mouse.active) {
          const dx = mouse.x - a.x;
          const dy = mouse.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 170 && dist > 1) {
            a.x -= (dx / dist) * 0.65;
            a.y -= (dy / dist) * 0.65;
          }
          if (dist < 190) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = a.isRed
              ? `rgba(239, 68, 68, ${(1 - dist / 190) * 0.3})`
              : `rgba(59, 130, 246, ${(1 - dist / 190) * 0.3})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < 140) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            const alpha = (1 - d / 140) * 0.2;
            ctx.strokeStyle =
              a.isRed && b.isRed
                ? `rgba(239, 68, 68, ${alpha})`
                : !a.isRed && !b.isRed
                ? `rgba(59, 130, 246, ${alpha})`
                : `rgba(168, 85, 247, ${alpha})`;
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }
        }

        const pulseAlpha = 0.42 + Math.sin(a.phase) * 0.24;
        const color = a.isRed ? '239, 68, 68' : '59, 130, 246';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${color}, ${pulseAlpha})`;
        ctx.shadowColor = `rgba(${color}, 0.85)`;
        ctx.shadowBlur = 11;
        ctx.fill();
      }
      ctx.shadowBlur = 0;

      // 4. Drifting Red & Blue micro code glyphs
      ctx.textAlign = 'center';
      for (let i = 0; i < glyphs.length; i++) {
        const g = glyphs[i];
        g.y += g.vy;
        g.x += g.drift;
        if (g.y < -25) {
          g.y = height + 25;
          g.x = Math.random() * width;
        }
        ctx.font = `600 ${g.size}px "JetBrains Mono", monospace`;
        ctx.fillStyle = g.isRed
          ? `rgba(248, 113, 113, ${g.alpha})`
          : `rgba(96, 165, 250, ${g.alpha})`;
        ctx.fillText(g.text, g.x, g.y);
      }

      // 5. Dual Red & Blue interactive click shockwave rings
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += 4.2;
        rp.alpha *= 0.94;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(59, 130, 246, ${rp.alpha})`;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        if (rp.radius > 16) {
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.radius * 0.68, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(239, 68, 68, ${rp.alpha * 0.9})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        if (rp.radius >= rp.maxRadius || rp.alpha < 0.02) {
          ripples.splice(i, 1);
        }
      }

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleClick);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Flowing Red & Blue Ambient Glow Orbs */}
      <div className="float-orb absolute -top-32 right-[8%] h-[560px] w-[560px] rounded-full bg-blue-600/24 blur-[150px]" />
      <div
        className="float-orb absolute top-1/3 -left-36 h-[540px] w-[540px] rounded-full bg-red-600/22 blur-[155px]"
        style={{ animationDelay: '-4s' }}
      />
      <div
        className="float-orb absolute -bottom-36 right-1/4 h-[500px] w-[500px] rounded-full bg-blue-500/20 blur-[145px]"
        style={{ animationDelay: '-8s' }}
      />

      {/* Holographic Rotating Red & Blue Orbital Telemetry Rings with Light CODEPULSE AGENCY Circle */}
      <div
        aria-hidden="true"
        className="orbit-ring-slow absolute top-[46%] left-[50%] h-[760px] w-[760px] rounded-full border border-dashed border-blue-400/18"
      >
        <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-blue-400/75 shadow-[0_0_16px_#3b82f6]" />
        <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-red-500/75 shadow-[0_0_16px_#ef4444]" />

        {/* Very Light Smooth Circular CODEPULSE AGENCY Typography */}
        <svg viewBox="0 0 760 760" className="h-full w-full opacity-[0.14]">
          <defs>
            <path
              id="codepulseOrbitPath"
              d="M 380, 380 m -328, 0 a 328,328 0 1,1 656,0 a 328,328 0 1,1 -656,0"
            />
            <linearGradient id="orbitTextGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#93c5fd" />
              <stop offset="50%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#fca5a5" />
            </linearGradient>
          </defs>
          <text
            fill="url(#orbitTextGrad)"
            fontSize="16"
            fontWeight="700"
            letterSpacing="9"
            className="font-mono uppercase"
          >
            <textPath href="#codepulseOrbitPath" startOffset="0%">
              CODEPULSE AGENCY • INNOVATE • DEVELOP • GROW • CODEPULSE AGENCY • AI &amp; ENGINEERING •
            </textPath>
          </text>
        </svg>
      </div>

      <div
        aria-hidden="true"
        className="orbit-ring-reverse absolute top-[46%] left-[50%] h-[520px] w-[520px] rounded-full border border-red-400/16"
      >
        <span className="absolute top-1/2 -right-1 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-red-400/75 shadow-[0_0_14px_#ef4444]" />
        <span className="absolute top-1/2 -left-1 h-2 w-2 -translate-y-1/2 rounded-full bg-sky-400/75 shadow-[0_0_14px_#38bdf8]" />

        {/* Counter-Rotating Inner Circular CODEPULSE AGENCY Ring */}
        <svg viewBox="0 0 520 520" className="h-full w-full opacity-[0.12]">
          <defs>
            <path
              id="codepulseInnerOrbitPath"
              d="M 260, 260 m -216, 0 a 216,216 0 1,1 432,0 a 216,216 0 1,1 -432,0"
            />
            <linearGradient id="orbitInnerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fca5a5" />
              <stop offset="50%" stopColor="#f1f5f9" />
              <stop offset="100%" stopColor="#93c5fd" />
            </linearGradient>
          </defs>
          <text
            fill="url(#orbitInnerGrad)"
            fontSize="12"
            fontWeight="700"
            letterSpacing="6.5"
            className="font-mono uppercase"
          >
            <textPath href="#codepulseInnerOrbitPath" startOffset="0%">
              • CODEPULSE AGENCY • FULL-STACK STUDIO • CODEPULSE AGENCY • GAME, AI &amp; WEB •
            </textPath>
          </text>
        </svg>
      </div>

      {/* Very Light Smooth Circular-Drifting Center CODEPULSE AGENCY Watermark */}
      <div
        aria-hidden="true"
        className="pulse-watermark-light pointer-events-none absolute top-[46%] left-[50%] flex flex-col items-center justify-center text-center select-none"
      >
        <div className="bg-gradient-to-r from-blue-300 via-white to-red-300 bg-clip-text font-display text-3xl font-black tracking-[0.38em] text-transparent sm:text-5xl">
          CODEPULSE AGENCY
        </div>
        <div className="mt-2 font-mono text-[10px] tracking-[0.55em] text-blue-200/70 uppercase sm:text-xs">
          INNOVATE • DEVELOP • GROW
        </div>
      </div>

      {/* Animated Red & Blue Aurora Light Waves */}
      <div
        aria-hidden="true"
        className="aurora-sweep pointer-events-none absolute -top-24 -right-32 h-[560px] w-[960px] rounded-full blur-3xl"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(59,130,246,0.34) 0%, rgba(239,68,68,0.16) 46%, transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="aurora-sweep pointer-events-none absolute top-[46%] -left-44 h-[460px] w-[780px] rounded-full blur-3xl"
        style={{
          animationDelay: '-7s',
          background:
            'radial-gradient(ellipse at center, rgba(239,68,68,0.32) 0%, rgba(37,99,235,0.16) 48%, transparent 72%)',
        }}
      />

      {/* 3D Perspective Red & Blue Cyber Floor Grid + Laser Horizon Scan Beam */}
      <div className="perspective-grid-3d absolute inset-x-0 bottom-0 h-[44vh] overflow-hidden opacity-75">
        <div
          aria-hidden="true"
          className="grid-scan-beam pointer-events-none absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-blue-500/35 to-red-500/25"
        />
      </div>

      {/* Interactive Dual Red & Blue CodePulse Waveform + Constellation + Shockwave Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 opacity-95" />
    </div>
  );
}
