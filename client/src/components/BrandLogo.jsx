import { motion } from 'framer-motion';

/**
 * 3D Beveled Glossy Brand Emblem for CodePulse Studio.
 * Supports "pinkBlue" (public website) and "pinkOrange" (admin panels).
 */
export default function BrandLogo({
  size = 'md',
  variant = 'pinkBlue',
  className = '',
}) {
  const sizeClasses = {
    sm: 'h-9 w-9',
    md: 'h-11 w-11',
    lg: 'h-14 w-14',
    xl: 'h-24 w-24',
  };

  const ringGradient =
    variant === 'pinkOrange'
      ? 'from-pink-400 via-rose-200 to-orange-500 shadow-[0_10px_25px_rgba(236,72,153,0.45),0_4px_12px_rgba(249,115,22,0.4)]'
      : 'from-emerald-400 via-teal-200 to-blue-600 shadow-[0_10px_28px_rgba(16,185,129,0.45),0_4px_14px_rgba(29,78,216,0.45)]';

  return (
    <motion.div
      whileHover={{ scale: 1.08, rotateY: 12, rotateX: 8 }}
      transition={{ type: 'spring', stiffness: 280, damping: 18 }}
      style={{ transformStyle: 'preserve-3d', perspective: 600 }}
      className={`logo-3d relative shrink-0 rounded-full bg-gradient-to-br p-[2.5px] ${ringGradient} ${sizeClasses[size] || sizeClasses.md} ${className}`}
    >
      <div className="relative h-full w-full overflow-hidden rounded-full bg-[#090d24] ring-1 ring-white/30">
        <img
          src="/codepulse-logo.jpg"
          alt="CodePulse Studio 3D Logo"
          className="h-full w-full object-cover"
        />
        {/* 3D Specular Glass Dome Sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/35 via-transparent to-black/35"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-1/3 left-1/4 h-1/2 w-1/2 rounded-full bg-white/30 blur-[2px]"
        />
      </div>
    </motion.div>
  );
}
