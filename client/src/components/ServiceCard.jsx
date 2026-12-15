import { motion } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, Clock } from 'lucide-react';
import { ServiceIcon, getServiceImage } from '../lib/icons';

export default function ServiceCard({ service, index, onSelect }) {
  const imageSrc = getServiceImage(service);

  return (
    <motion.div
      initial={{ opacity: 0, y: 26, scale: 0.97 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.35) }}
      onClick={() => onSelect(service)}
      className="gb-card gb-card-hover group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-3xl"
    >
      {/* Professional Field Image Header */}
      <div className="relative h-44 w-full overflow-hidden border-b border-emerald-400/25">
        <img
          src={imageSrc}
          alt={service.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b1232] via-[#0b1232]/55 to-transparent" />

        <div className="absolute top-3.5 right-3.5 rounded-full border border-sky-300/45 bg-[#031827]/90 px-3 py-1 font-mono text-[11px] font-semibold text-sky-100 shadow-md backdrop-blur-md">
          {service.category}
        </div>

        <div className="absolute bottom-3.5 left-5 flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-300/50 bg-gradient-to-br from-emerald-500/45 to-blue-700/45 shadow-lg backdrop-blur-md">
          <ServiceIcon name={service.icon} className="h-5 w-5 text-white" />
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-6">
        <div>
          <h3 className="text-3d-sm font-display text-xl font-bold text-white transition-colors group-hover:text-emerald-200">
            {service.title}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-100/90">{service.tagline}</p>

          <div className="mt-4 space-y-1.5">
            {(service.deliverables || []).slice(0, 3).map((item) => (
              <div key={item} className="flex items-center gap-2 text-xs font-medium text-sky-100">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 border-t border-emerald-400/20 pt-4">
          <div className="mb-3 flex flex-wrap gap-1.5">
            {(service.techStack || []).slice(0, 3).map((tech) => (
              <span
                key={tech}
                className="rounded-md bg-[#031827] px-2.5 py-0.5 font-mono text-[10px] font-medium text-sky-100 ring-1 ring-sky-400/35"
              >
                {tech}
              </span>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] font-medium uppercase tracking-wider text-sky-200/85">
                Starting Investment
              </div>
              <div className="text-3d-sm font-display text-lg font-extrabold text-white">
                ${Number(service.startingPrice || 0).toLocaleString()}
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-100">
              <span className="flex items-center gap-1 text-slate-100">
                <Clock className="h-3.5 w-3.5 text-emerald-300" />
                {service.timeline}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-400/45 bg-[#031827] transition group-hover:border-sky-300 group-hover:bg-gradient-to-r group-hover:from-emerald-500/40 group-hover:to-blue-600/40">
                <ArrowUpRight className="h-4 w-4 text-white" />
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
