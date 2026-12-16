import { useState } from 'react';
import { motion } from 'framer-motion';

/**
 * Sleek Brand Emblem for CodePulseAgency with a 3D Red Diamond
 * that circularly orbits around the logo when the cursor is on it.
 */
function OrbitingRedDiamond3D({ active }) {
  return (
    <motion.div
      aria-hidden="true"
      animate={active ? { rotate: 360 } : { rotate: 0 }}
      transition={
        active
          ? { repeat: Infinity, duration: 2.1, ease: 'linear' }
          : { type: 'spring', stiffness: 180, damping: 18 }
      }
      className={`pointer-events-none absolute -inset-[5px] rounded-full border transition-all duration-300 ${
        active
          ? 'border-red-500/75 shadow-[0_0_18px_rgba(239,68,68,0.55)]'
          : 'border-red-500/30 shadow-[0_0_8px_rgba(239,68,68,0.2)]'
      }`}
    >
      <motion.span
        animate={
          active
            ? { scale: [1.05, 1.32, 1.05], rotateY: [0, 180, 360] }
            : { scale: 1, rotateY: 0 }
        }
        transition={
          active
            ? { repeat: Infinity, duration: 1.4, ease: 'easeInOut' }
            : { duration: 0.3 }
        }
        style={{
          transformStyle: 'preserve-3d',
          filter: active
            ? 'drop-shadow(0 0 10px rgba(239, 68, 68, 1)) drop-shadow(0 2px 4px rgba(0, 0, 0, 0.9))'
            : 'drop-shadow(0 0 6px rgba(239, 68, 68, 0.85)) drop-shadow(0 2px 3px rgba(0, 0, 0, 0.85))',
        }}
        className="absolute -top-[7px] left-1/2 -translate-x-1/2"
      >
        {/* Faceted 3D Ruby Red Diamond SVG */}
        <svg width="15" height="15" viewBox="0 0 32 32" fill="none">
          {/* Outer Rim & Deep 3D Shadow Base */}
          <polygon
            points="16,1 30,13 16,31 2,13"
            fill="#991b1b"
            stroke="#fecaca"
            strokeWidth="1.4"
          />
          {/* Top-Left Bright Specular Facet */}
          <polygon points="16,2 16,13 4,13" fill="#fca5a5" />
          {/* Top-Right Vivid Scarlet Facet */}
          <polygon points="16,2 28,13 16,13" fill="#ef4444" />
          {/* Inner 3D Table */}
          <polygon points="16,6 23,13 16,20 9,13" fill="#dc2626" />
          {/* Inner White-Rose Glint */}
          <polygon points="16,6 20,13 16,13 12,13" fill="#fee2e2" opacity="0.85" />
          {/* Bottom-Left Mid Crimson Facet */}
          <polygon points="4,13 16,13 16,29" fill="#b91c1c" />
          {/* Bottom-Right Deep Ruby Shadow Facet */}
          <polygon points="16,13 28,13 16,29" fill="#7f1d1d" />
        </svg>
      </motion.span>
    </motion.div>
  );
}

export default function BrandLogo({
  size = 'md',
  variant = 'pinkBlue',
  className = '',
}) {
  const [hovered, setHovered] = useState(false);

  const sizeClasses = {
    sm: 'h-9 w-9',
    md: 'h-11 w-11',
    lg: 'h-14 w-14',
    xl: 'h-24 w-24',
  };

  if (variant === 'pinkOrange') {
    return (
      <motion.div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        whileHover={{ scale: 1.09, rotateY: 14, rotateX: -8 }}
        transition={{ type: 'spring', stiffness: 280, damping: 18 }}
        style={{ transformStyle: 'preserve-3d', perspective: 600 }}
        className={`logo-3d relative shrink-0 cursor-pointer rounded-full bg-gradient-to-br from-pink-400 via-rose-200 to-orange-500 p-[2.5px] shadow-[0_10px_25px_rgba(236,72,153,0.45),0_4px_12px_rgba(249,115,22,0.4)] ${sizeClasses[size] || sizeClasses.md} ${className}`}
      >
        <OrbitingRedDiamond3D active={hovered} />
        <div className="relative h-full w-full overflow-hidden rounded-full bg-[#090d24] ring-1 ring-white/30">
          <img
            src="/codepulse-logo.jpg"
            alt="CodePulseAgency Logo"
            className="h-full w-full object-cover"
          />
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      whileHover={{ scale: 1.09, rotateY: 14, rotateX: -8 }}
      transition={{ type: 'spring', stiffness: 280, damping: 18 }}
      style={{ transformStyle: 'preserve-3d', perspective: 600 }}
      className={`relative shrink-0 cursor-pointer rounded-full border bg-[#050806] p-[2px] transition-shadow duration-300 ${
        hovered
          ? 'border-red-400/75 shadow-[0_0_28px_rgba(239,68,68,0.45),0_0_16px_rgba(132,204,22,0.3)]'
          : 'border-lime-400/50 shadow-[0_0_24px_rgba(132,204,22,0.32)]'
      } ${sizeClasses[size] || sizeClasses.md} ${className}`}
    >
      <OrbitingRedDiamond3D active={hovered} />
      <div className="relative h-full w-full overflow-hidden rounded-full bg-black">
        <img
          src="/codepulse-logo.jpg"
          alt="CodePulseAgency Logo"
          className="h-full w-full object-cover"
        />
      </div>
    </motion.div>
  );
}
