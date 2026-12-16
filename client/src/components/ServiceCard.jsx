import { motion } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, Clock } from 'lucide-react';
import { ServiceIcon, getServiceImage } from '../lib/icons';

export default function ServiceCard({ service, index, onSelect, onViewPortfolio }) {
  const imageSrc = getServiceImage(service);

  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.42, delay: Math.min(index * 0.04, 0.28) }}
      onClick={() => (onViewPortfolio ? onViewPortfolio(service) : onSelect(service))}
      className="gb-card gb-card-hover group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-2xl"
    >
      {/* Service Cover Picture */}
      <div className="relative h-36 w-full shrink-0 overflow-hidden border-b border-lime-400/20 bg-[#080c09]">
        <img
          src={imageSrc}
          alt={service.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c100d] via-[#0c100d]/35 to-transparent" />
        <div className="absolute top-3 left-3 flex h-10 w-10 items-center justify-center rounded-xl border border-lime-400/40 bg-[#0b100b]/90 text-lime-400 shadow-[0_0_20px_rgba(132,204,22,0.22)] backdrop-blur-sm transition group-hover:border-lime-400 group-hover:bg-lime-400 group-hover:text-black">
          <ServiceIcon name={service.icon} className="h-5 w-5" />
        </div>
        <span className="absolute top-3 right-3 rounded-full border border-white/15 bg-[#0b100b]/85 px-2.5 py-1 font-mono text-[10px] font-semibold text-zinc-200 backdrop-blur-sm">
          {service.category}
        </span>
      </div>

      {/* Card Body */}
      <div className="relative z-10 flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="font-display text-lg font-bold text-white transition-colors group-hover:text-lime-300">
            {service.title}
          </h3>
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-zinc-400">{service.tagline}</p>

          <div className="mt-4 space-y-1.5">
            {(service.deliverables || []).slice(0, 3).map((item) => (
              <div key={item} className="flex items-center gap-2 text-[11px] font-medium text-zinc-300">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-lime-400" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 border-t border-white/10 pt-4">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {(service.techStack || []).slice(0, 3).map((tech) => (
              <span
                key={tech}
                className="rounded-md bg-[#111711] px-2 py-0.5 font-mono text-[10px] font-medium text-lime-200 ring-1 ring-lime-400/20"
              >
                {tech}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                From ${Number(service.startingPrice || 0).toLocaleString()}
              </div>
              <div className="flex items-center gap-1 text-[11px] font-medium text-zinc-300">
                <Clock className="h-3 w-3 text-lime-400" />
                {service.timeline}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(service);
                }}
                className="rounded-lg border border-lime-400/35 bg-[#111711] px-2.5 py-1 text-[11px] font-semibold text-lime-300 transition hover:bg-lime-400 hover:text-black"
              >
                Get Quote
              </button>
              <span
                title="View All Projects"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#121712] text-zinc-200 transition group-hover:border-lime-400 group-hover:bg-lime-400 group-hover:text-black"
              >
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
