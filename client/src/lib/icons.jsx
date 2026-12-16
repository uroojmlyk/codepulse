import {
  Gamepad2,
  Smartphone,
  Globe,
  Palette,
  Compass,
  Bot,
  Workflow,
  Terminal,
  TrendingUp,
  ShieldCheck,
  Cpu,
  Layers,
} from 'lucide-react';

const ICON_MAP = {
  Gamepad2,
  Smartphone,
  Globe,
  Palette,
  Compass,
  Bot,
  Workflow,
  Terminal,
  TrendingUp,
  ShieldCheck,
  Cpu,
  Layers,
};

export function ServiceIcon({ name, className = 'w-6 h-6', style }) {
  const IconComp = ICON_MAP[name] || Cpu;
  return <IconComp className={className} style={style} />;
}

export function getServiceImage(service) {
  if (service?.image) return service.image;
  const key = `${service?.slug || ''} ${service?.title || ''}`.toLowerCase();
  if (key.includes('game')) return '/images/portfolio-game.jpg';
  if (key.includes('app') || key.includes('mobile')) return '/images/service-app.jpg';
  if (key.includes('web')) return '/images/service-web.svg';
  if (key.includes('ui') || key.includes('ux') || key.includes('design')) return '/images/service-uiux.svg';
  if (key.includes('autocad') || key.includes('cad')) return '/images/portfolio-cad.jpg';
  if (key.includes('agent')) return '/images/portfolio-ai.jpg';
  if (key.includes('ai automation')) return '/images/service-automation.jpg';
  if (key.includes('python')) return '/images/service-python.svg';
  if (key.includes('trading') || key.includes('bot')) return '/images/portfolio-trading.jpg';
  return '/images/service-cloud.svg';
}

export const ROLE_ROUTES = {
  developer: '/admin/developer',
  pm: '/admin/pm',
  cofounder: '/admin/cofounder',
  owner: '/admin/owner',
};

export const ROLE_LABELS = {
  developer: 'Developer Team',
  pm: 'Project Manager',
  cofounder: 'Co-Founder',
  owner: 'Owner / Founder',
};
