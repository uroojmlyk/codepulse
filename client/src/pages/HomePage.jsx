import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Award,
  Bot,
  Briefcase,
  Building2,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  CreditCard,
  Crown,
  Globe2,
  Layers,
  Lock,
  Mail,
  MapPin,
  Phone,
  Send,
  Shield,
  Sparkles,
  Terminal,
  Users,
  Wallet,
  Zap,
  Loader2,
} from 'lucide-react';
import api from '../lib/api';
import ParticlePulseBg from '../components/ParticlePulseBg';
import Navbar from '../components/Navbar';
import ServiceCard from '../components/ServiceCard';
import InquiryModal from '../components/InquiryModal';
import ClientPortalModal from '../components/ClientPortalModal';
import BrandLogo from '../components/BrandLogo';
import { useLang } from '../context/LanguageContext';

const HERO_MODES = [
  {
    label: 'AI Agent Swarm',
    accent: '#4d0f55',
    command: 'codepulse deploy --agent multi-rag-v4 --tools=crm,sql,slack',
    metrics: [
      { k: 'Response Time', v: '380ms' },
      { k: 'Resolution Rate', v: '98.4%' },
      { k: 'Active Agents', v: '24' },
    ],
    snippet: 'SupervisorAgent -> ToolRouter -> VectorMemory -> Verified Output',
  },
  {
    label: 'Trading Bot Engine',
    accent: '#113904',
    command: 'python quantpulse.py --pair BTC/USDT --mode arb-l2 --risk 1.5%',
    metrics: [
      { k: 'Execution', v: '18ms' },
      { k: 'Sharpe Ratio', v: '2.84' },
      { k: 'Availability', v: '99.99%' },
    ],
    snippet: 'Orderbook Sync -> Signal Matrix -> Risk Circuit -> Execution Confirmed',
  },
  {
    label: 'Unreal 5 & AutoCAD',
    accent: '#34d399',
    command: 'build --target UE5-Dedicated --cad-sync revit-bim-v3',
    metrics: [
      { k: 'Server Tick', v: '60 Hz' },
      { k: 'CAD Precision', v: '0.01mm' },
      { k: 'Rendering', v: 'Nanite' },
    ],
    snippet: 'Parametric CAD Mesh -> Lumen Lighting -> Netcode Replication Ready',
  },
  {
    label: 'MERN & Mobile Apps',
    accent: '#60a5fa',
    command: 'npx codepulse-cli ship --stack mern+react-native --edge-cdn',
    metrics: [
      { k: 'Lighthouse', v: '99/100' },
      { k: 'API Latency', v: '24ms' },
      { k: 'Platforms', v: 'Web/iOS/And' },
    ],
    snippet: 'MongoDB Cluster -> Express API -> React Motion -> Global Edge',
  },
];

const MARQUEE_ITEMS = [
  'Game Development (UE5 / Unity)',
  'Mobile Applications (iOS / Android)',
  'Full-Stack MERN & Next.js Platforms',
  'Product UI/UX & Motion Systems',
  'AutoCAD & 3D BIM Engineering',
  'Autonomous AI Agents',
  'Enterprise AI Workflow Automation',
  'Python Automation & Data Pipelines',
  'Algorithmic Trading Bots',
  'Cloud DevOps & Cybersecurity',
];

const OFFICE_INFO = {
  phone: '+923164832567',
  email: 'kashifkamboh04142@gmail.com',
  address:
    'Kuthiala Virkan, District Sheikhupura, Tehsil Muridke, Near Maki Madni General Store, Pakistan',
};

const textReveal = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } },
};

export default function HomePage() {
  const { t } = useLang();
  const [services, setServices] = useState([]);
  const [portfolios, setPortfolios] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [activePortfolioCategory, setActivePortfolioCategory] = useState('All');
  const [heroModeIdx, setHeroModeIdx] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [portalOpen, setPortalOpen] = useState(false);
  const [selectedService, setSelectedService] = useState(null);

  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    company: '',
    serviceInterest: 'Website Development',
    budgetRange: '$5k - $15k',
    details: '',
  });
  const [contactSending, setContactSending] = useState(false);
  const [contactDone, setContactDone] = useState(false);
  const [contactError, setContactError] = useState('');
  const [bankDetails, setBankDetails] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  const copyAccount = (label, value) => {
    if (!value) return;
    navigator.clipboard?.writeText(value);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  useEffect(() => {
    api
      .get('/services')
      .then((res) => setServices(res.data))
      .catch(() => {});
    api
      .get('/portfolio')
      .then((res) => setPortfolios(res.data))
      .catch(() => {});
    api
      .get('/auth/public-team')
      .then((res) => setTeamMembers(res.data))
      .catch(() => {});
    api
      .get('/invoices/bank-details')
      .then((res) => setBankDetails(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroModeIdx((prev) => (prev + 1) % HERO_MODES.length);
    }, 4200);
    return () => clearInterval(timer);
  }, []);

  const categories = ['All', ...Array.from(new Set(services.map((s) => s.category)))];
  const filteredServices =
    activeCategory === 'All' ? services : services.filter((s) => s.category === activeCategory);

  const STUDIO_PORTFOLIO_CATEGORIES = [
    'Game Development',
    'App Development',
    'Website Development',
    'UI/UX Design',
    'AutoCAD & 3D CAD',
    'AI Agents',
    'AI Automation',
    'Python Automation',
    'Trading Bots',
    'All IT & Cloud Solutions',
  ];

  const resolvePortfolioCategory = (rawDomain = '') => {
    const d = String(rawDomain || '').trim();
    const low = d.toLowerCase();
    if (!d) return 'General';
    if (low.includes('game') || low.includes('gaming') || low.includes('unreal') || low.includes('unity')) {
      return 'Game Development';
    }
    if (low.includes('app') || low.includes('mobile') || low.includes('ios') || low.includes('android') || low.includes('flutter')) {
      return 'App Development';
    }
    if (low.includes('web')) return 'Website Development';
    if (low.includes('ui/ux') || low.includes('uiux') || low.includes('design')) return 'UI/UX Design';
    if (low.includes('cad') || low.includes('bim') || low.includes('3d industrial')) return 'AutoCAD & 3D CAD';
    if (low.includes('trading') || low.includes('quant') || low.includes('fintech') || low.includes('bot')) {
      return 'Trading Bots';
    }
    if (low.includes('python')) return 'Python Automation';
    if (low.includes('agent')) return 'AI Agents';
    if (low.includes('automation')) return 'AI Automation';
    if (low.includes('cloud') || low.includes('it')) return 'All IT & Cloud Solutions';
    return d;
  };

  const normalizedPortfolios = portfolios.map((p) => ({
    ...p,
    canonicalCategory: resolvePortfolioCategory(p.domain),
  }));

  const dynamicExtraCategories = normalizedPortfolios
    .map((p) => p.canonicalCategory)
    .filter((cat) => !STUDIO_PORTFOLIO_CATEGORIES.includes(cat));

  const portfolioCategories = [
    'All',
    ...Array.from(new Set([...STUDIO_PORTFOLIO_CATEGORIES, ...dynamicExtraCategories])),
  ];

  const filteredPortfolios =
    activePortfolioCategory === 'All'
      ? normalizedPortfolios
      : normalizedPortfolios.filter(
          (p) =>
            p.canonicalCategory === activePortfolioCategory ||
            p.domain?.toLowerCase() === activePortfolioCategory.toLowerCase()
        );

  // Group into clickable category summary cards when 'All' is selected
  const portfolioCategoryGroups = Array.from(
    normalizedPortfolios.reduce((map, item) => {
      const key = item.canonicalCategory;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
      return map;
    }, new Map())
  ).map(([category, items]) => ({
    category,
    items,
    cover: items[0],
  }));

  const openQuoteModal = (service = null) => {
    setSelectedService(service);
    setModalOpen(true);
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactSending(true);
    setContactError('');
    try {
      await api.post('/leads', contactForm);
      setContactDone(true);
      setContactForm({
        name: '',
        email: '',
        company: '',
        serviceInterest: 'Website Development',
        budgetRange: '$5k - $15k',
        details: '',
      });
    } catch {
      setContactError(`Message could not be sent. Please try again or email ${OFFICE_INFO.email}`);
    } finally {
      setContactSending(false);
    }
  };

  const mode = HERO_MODES[heroModeIdx];

  return (
    <div className="relative min-h-screen text-white website-bg">
      <ParticlePulseBg />
      <Navbar
        onOpenQuote={() => openQuoteModal(null)}
        onOpenClientPortal={() => setPortalOpen(true)}
      />

      {/* HERO SECTION */}
      <section className="relative z-10 px-4 mx-auto max-w-7xl pt-28 pb-14 sm:px-6 sm:pt-32 sm:pb-20 lg:pt-36 lg:pb-24">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2.5 rounded-full border border-lime-400/35 bg-[#0b100b]/90 px-4 py-1.5 text-xs font-semibold text-lime-200 shadow-[0_8px_24px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.12)] backdrop-blur-xl"
            >
              <span className="h-2 w-2 animate-pulse rounded-full bg-lime-400 shadow-[0_0_8px_#a3e635]" />
              {t('hero_badge')}
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08 }}
              className="text-3d mt-5 font-display text-4xl leading-[1.08] font-extrabold tracking-tight text-white sm:text-5xl lg:text-[56px]"
            >
              {t('hero_h1_pre')}{' '}
              <span className="bg-gradient-to-r from-lime-300 via-emerald-300 to-amber-300 bg-clip-text text-transparent drop-shadow-[0_4px_18px_rgba(132,204,22,0.4)]">
                {t('hero_h1_highlight')}
              </span>{' '}
              {t('hero_h1_post')}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16 }}
              className="mt-5 max-w-2xl text-[15px] leading-relaxed font-normal text-zinc-200 sm:text-base"
            >
              {t('hero_desc')}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24 }}
              className="mt-8 flex flex-wrap items-center gap-3.5"
            >
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => openQuoteModal(null)}
                className="btn-3d-pink-blue group flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-bold"
              >
                <Sparkles className="w-4 h-4" />
                {t('hero_cta_start')}
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03 }}
                onClick={() => setPortalOpen(true)}
                className="flex items-center gap-2 rounded-2xl border border-lime-400/35 bg-[#0c120d]/90 px-5 py-3.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(0,0,0,0.55),inset_0_1px_1px_rgba(255,255,255,0.12)] backdrop-blur-xl transition hover:border-lime-400 hover:bg-[#111912]"
              >
                <CreditCard className="w-4 h-4 text-lime-400" />
                {t('hero_cta_pay')}
              </motion.button>

              <motion.a
                whileHover={{ scale: 1.03 }}
                href="#services"
                className="flex items-center gap-2 rounded-2xl border border-white/15 bg-[#0b100c]/85 px-5 py-3.5 text-sm font-semibold text-zinc-100 backdrop-blur-xl transition hover:border-lime-400/60 hover:text-lime-200"
              >
                {t('hero_cta_explore')}
              </motion.a>

              <motion.div whileHover={{ scale: 1.03 }}>
                <Link
                  to="/login"
                  className="flex items-center gap-2 rounded-2xl border border-amber-400/35 bg-[#12120a]/90 px-5 py-3.5 text-sm font-semibold text-amber-100 shadow-[0_10px_24px_rgba(0,0,0,0.5),inset_0_1px_1px_rgba(255,255,255,0.12)] transition hover:border-lime-400 hover:text-white"
                >
                  <Crown className="w-4 h-4 text-amber-300" />
                  {t('hero_cta_admin')}
                </Link>
              </motion.div>
            </motion.div>

            {/* Agency Metrics Strip */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.34 }}
              className="grid grid-cols-2 gap-4 mt-10 border-t border-lime-400/20 pt-7 sm:grid-cols-4"
            >
              {[
                { value: '140+', label: 'Solutions Delivered' },
                { value: '10+', label: 'Core IT Disciplines' },
                { value: '99.9%', label: 'Production Uptime' },
                { value: '24/7', label: 'Dedicated Engineering' },
              ].map((stat, idx) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.38 + idx * 0.06 }}
                  className="about-stat-3d rounded-2xl p-3.5 backdrop-blur-md"
                >
                  <div className="text-2xl font-extrabold text-transparent bg-gradient-to-r from-lime-300 via-white to-amber-200 bg-clip-text font-display sm:text-3xl">
                    {stat.value}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-zinc-300">{stat.label}</div>
                </motion.div>
              ))}
            </motion.div>
          </div>

          {/* Interactive 3D Agency Telemetry Console */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            whileHover={{ y: -4 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="lg:col-span-5"
          >
            <div className="relative p-4 overflow-hidden gb-card rounded-3xl sm:p-6">
              <div
                className="absolute w-56 h-56 transition-colors duration-700 rounded-full opacity-25 pointer-events-none -top-24 -right-24 blur-3xl"
                style={{ background: '#84cc16' }}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-lime-400/20">
                <div className="flex items-center gap-3">
                  <BrandLogo size="md" variant="pinkBlue" />
                  <div>
                    <div className="font-mono text-xs font-bold text-white">
                      codepulseagency.live
                    </div>
                    <div className="font-mono text-[10px] text-lime-300/80">
                      Multi-Domain Delivery Core
                    </div>
                  </div>
                </div>
                <span className="flex items-center gap-1.5 rounded-full border border-lime-400/40 bg-lime-400/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-lime-200">
                  <Activity className="w-3 h-3 text-lime-400" />
                  OPERATIONAL
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {HERO_MODES.map((m, idx) => (
                  <button
                    key={m.label}
                    onClick={() => setHeroModeIdx(idx)}
                    className={`rounded-lg px-2.5 py-1 font-mono text-[11px] font-medium transition ${
                      idx === heroModeIdx
                        ? 'bg-lime-400 text-black font-bold shadow-[0_0_16px_rgba(163,230,53,0.35)]'
                        : 'text-zinc-300 hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <motion.div
                key={heroModeIdx}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
                className="mt-5 rounded-2xl border border-lime-400/25 bg-[#070a08] p-4 font-mono text-xs shadow-inner"
              >
                <div className="text-zinc-400">$ {mode.command}</div>
                <div className="flex items-center gap-2 mt-3 font-semibold text-lime-300">
                  <Terminal className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>{mode.snippet}</span>
                </div>
              </motion.div>

              <div className="grid grid-cols-3 gap-2 mt-5 sm:gap-3">
                {mode.metrics.map((metric) => (
                  <div
                    key={metric.k}
                    className="rounded-2xl border border-white/10 bg-[#0b0f0c] px-1.5 py-3 text-center sm:p-3 shadow-inner"
                  >
                    <div className="text-sm font-extrabold font-display text-lime-400 sm:text-lg">
                      {metric.v}
                    </div>
                    <div className="mt-0.5 text-[10px] font-medium text-zinc-400 sm:text-[11px]">{metric.k}</div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between rounded-2xl border border-lime-400/20 bg-[#090d0a] px-4 py-3 text-xs">
                <span className="font-medium text-zinc-200">Dedicated Engineering Squads Available</span>
                <button
                  onClick={() => openQuoteModal(null)}
                  className="font-bold text-lime-300 hover:text-amber-300"
                >
                  Request Scope →
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CAPABILITY MARQUEE */}
      <div className="relative z-10 overflow-hidden border-y border-lime-400/20 bg-[#070a08]/95 py-3.5 shadow-lg">
        <div className="flex items-center gap-8 animate-marquee">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <div key={idx} className="flex items-center gap-3 whitespace-nowrap">
              <Zap className="h-3.5 w-3.5 text-lime-400" />
              <span className="font-mono text-xs font-medium tracking-wider uppercase text-zinc-200">
                {item}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ABOUT CODEPULSEAGENCY SECTION — 3D ARCHITECTURAL CARDS */}
      <section id="about" className="relative z-10 px-4 mx-auto about-stage-3d max-w-7xl py-14 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 26, rotateX: 3 }}
          whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.6 }}
          className="relative p-4 overflow-hidden about-card-3d rounded-3xl sm:p-9"
        >
          {/* Subtle 3D Ambient Corner Accents */}
          <div className="absolute w-64 h-64 rounded-full pointer-events-none -top-24 -left-24 bg-lime-400/10 blur-3xl" />
          <div className="absolute w-64 h-64 rounded-full pointer-events-none -right-24 -bottom-24 bg-amber-400/10 blur-3xl" />

          <div className="relative z-10 grid items-stretch gap-7 lg:grid-cols-12 lg:gap-9">
            <motion.div
              variants={textReveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="flex flex-col justify-between lg:col-span-5"
            >
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-lime-400/40 bg-lime-400/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-lime-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                  <Building2 className="h-3.5 w-3.5 text-amber-300" />
                  {t('about_badge')}
                </div>
                <h2 className="text-3d mt-4 font-display text-3xl leading-[1.15] font-extrabold text-white sm:text-4xl">
                  Building the Future{' '}
                  <span className="text-transparent bg-gradient-to-r from-lime-300 via-emerald-300 to-amber-300 bg-clip-text">
                    with Technology
                  </span>
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-zinc-200">
                  <span className="font-semibold text-white">CodePulseAgency</span> unites senior software architects, game developers, UI/UX designers, AutoCAD engineers, AI researchers, and quantitative trading specialists inside one integrated powerhouse.
                </p>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                  Headquartered in Kuthiala Virkan, District Sheikhupura (Tehsil Muridke), Pakistan, we deliver enterprise products worldwide under strict NDAs, 100% client IP ownership, and transparent agile sprints.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-5 mt-6 border-t sm:gap-3 border-lime-400/20">
                {[
                  { k: '10+ Disciplines', v: 'One Agency', tone: 'text-lime-300' },
                  { k: '100% Client IP', v: 'NDA Secured', tone: 'text-amber-300' },
                  { k: '24/7 Access', v: 'Direct Squad', tone: 'text-emerald-300' },
                ].map((tag) => (
                  <motion.div
                    key={tag.k}
                    whileHover={{ y: -3, scale: 1.03 }}
                    className="px-1 py-3 text-center transition about-stat-3d rounded-2xl sm:px-3"
                  >
                    <div className={`text-[10px] font-extrabold sm:text-xs ${tag.tone}`}>{tag.k}</div>
                    <div className="mt-1 font-mono text-[9px] uppercase text-zinc-400 sm:text-[10px] sm:tracking-wider">
                      {tag.v}
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            <div className="grid gap-4 about-stage-3d sm:grid-cols-2 lg:col-span-7">
              {[
                {
                  num: '01',
                  icon: Award,
                  tag: 'Full Lifecycle',
                  title: 'End-to-End Accountability',
                  desc: 'Architecture, UI/UX, AutoCAD drafting, MERN & mobile engineering, and cloud deployment managed under one roof.',
                  accent: 'from-lime-400/25 to-emerald-500/20 text-lime-300 border-lime-400/40',
                },
                {
                  num: '02',
                  icon: Lock,
                  tag: 'Zero Risk',
                  title: 'Enterprise Security & IP',
                  desc: '100% source code, models, and CAD blueprints transferred directly to your company under binding NDA protection.',
                  accent: 'from-amber-400/25 to-lime-500/20 text-amber-300 border-amber-400/40',
                },
                {
                  num: '03',
                  icon: Globe2,
                  tag: 'Agile Precision',
                  title: 'Global Agile Delivery',
                  desc: 'Structured weekly milestones, live staging previews, source review portals, and fast cross-timezone support.',
                  accent: 'from-emerald-400/25 to-lime-500/20 text-emerald-300 border-emerald-400/40',
                },
                {
                  num: '04',
                  icon: Cpu,
                  tag: 'Next-Gen Core',
                  title: 'AI-First Automation',
                  desc: 'Autonomous multi-agent copilots, Python workflows, and quantitative trading engines built for measurable ROI.',
                  accent: 'from-lime-300/25 to-amber-400/20 text-lime-200 border-lime-300/40',
                },
              ].map((pillar, i) => {
                const Icon = pillar.icon;
                return (
                  <motion.div
                    key={pillar.title}
                    initial={{ opacity: 0, y: 20, rotateX: 6 }}
                    whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                    whileHover={{ y: -6, rotateX: 4, rotateY: i % 2 === 0 ? -4 : 4, scale: 1.02 }}
                    viewport={{ once: true }}
                    transition={{ type: 'spring', stiffness: 260, damping: 20, delay: i * 0.06 }}
                    className="relative flex flex-col justify-between h-full p-5 overflow-hidden about-pillar-3d group rounded-2xl"
                  >
                    <span className="pointer-events-none absolute top-3 right-4 font-mono text-2xl font-extrabold text-white/[0.06] transition-colors group-hover:text-lime-400/20">
                      {pillar.num}
                    </span>

                    <div>
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-gradient-to-br shadow-[0_6px_16px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.25)] transition-transform duration-300 group-hover:scale-110 ${pillar.accent}`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-mono text-[10px] font-semibold uppercase tracking-widest text-lime-400/85">
                            {pillar.tag}
                          </div>
                          <h3 className="text-base font-bold text-white transition-colors text-3d-sm font-display group-hover:text-lime-200">
                            {pillar.title}
                          </h3>
                        </div>
                      </div>
                      <p className="mt-3.5 text-xs leading-relaxed text-zinc-300">
                        {pillar.desc}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-2.5">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 group-hover:text-zinc-300">
                        CodePulseAgency Standard
                      </span>
                      <span className="h-1.5 w-8 rounded-full bg-gradient-to-r from-lime-400 to-amber-300 opacity-70 transition-all duration-300 group-hover:w-12 group-hover:opacity-100" />
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </section>

      {/* SERVICES MATRIX */}
      <section id="services" className="relative z-10 px-4 py-16 mx-auto max-w-7xl sm:px-6">
        <motion.div
          variants={textReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="flex flex-col justify-between gap-6 md:flex-row md:items-end"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-lime-400/35 bg-[#0b100b]/90 px-3.5 py-1 text-xs font-semibold text-lime-200 shadow-sm backdrop-blur-md">
              <Layers className="h-3.5 w-3.5 text-lime-400" />
              {t('services_badge')}
            </div>
            <h2 className="mt-3 text-3xl font-bold text-white text-3d font-display sm:text-4xl">
              {t('services_title')}{' '}
              <span className="text-transparent bg-gradient-to-r from-lime-300 via-emerald-300 to-amber-300 bg-clip-text">
                {t('services_highlight')}
              </span>
            </h2>
          </div>
          <p className="max-w-md text-sm font-normal text-zinc-300">
            Select any service card below to explore delivered projects in that discipline or request a custom technical quote.
          </p>
        </motion.div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap gap-2 mt-8">
          {categories.map((cat) => (
            <motion.button
              whileTap={{ scale: 0.96 }}
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeCategory === cat
                  ? 'btn-3d-pink-blue'
                  : 'border border-white/15 bg-[#0b100c] text-zinc-200 hover:border-lime-400/60 hover:text-lime-200'
              }`}
            >
              {cat}
            </motion.button>
          ))}
        </div>

        <div className="grid gap-6 mt-10 sm:grid-cols-2 lg:grid-cols-3">
          {filteredServices.map((service, index) => (
            <ServiceCard
              key={service._id}
              service={service}
              index={index}
              onSelect={openQuoteModal}
              onViewPortfolio={(srv) => {
                setActivePortfolioCategory(resolvePortfolioCategory(srv.title));
                document.getElementById('portfolio')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />
          ))}
        </div>
      </section>

      {/* DYNAMIC PORTFOLIO SECTION WITH CATEGORY FILTERING */}
      <section id="portfolio" className="relative z-10 px-4 py-20 mx-auto max-w-7xl sm:px-6">
        <motion.div
          variants={textReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mb-10 text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-lime-400/35 bg-[#0b100b]/90 px-3.5 py-1 text-xs font-semibold text-lime-200 shadow-sm backdrop-blur-md">
            <Cpu className="h-3.5 w-3.5 text-lime-400" />
            {t('portfolio_badge')}
          </div>
          <h2 className="mt-3 text-3xl font-bold text-white text-3d font-display sm:text-4xl">
            {t('portfolio_title')}
          </h2>
          <p className="max-w-2xl mx-auto mt-3 text-sm font-normal text-zinc-300">
            Click any category below to view every project delivered within that discipline.
          </p>
        </motion.div>

        {/* Interactive Category Tabs — Shows ALL works in the selected category */}
        <div className="mb-8 flex flex-wrap items-center justify-center gap-2 sm:mb-10 sm:gap-2.5">
          {portfolioCategories.map((cat) => {
            const count =
              cat === 'All'
                ? normalizedPortfolios.length
                : normalizedPortfolios.filter((p) => p.canonicalCategory === cat).length;
            const active = activePortfolioCategory === cat;
            return (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                key={cat}
                onClick={() => setActivePortfolioCategory(cat)}
                className={`flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs sm:gap-2 sm:px-4 sm:py-2.5 font-semibold transition ${
                  active
                    ? 'btn-3d-pink-blue'
                    : 'border border-white/15 bg-[#0b100c] text-zinc-200 hover:border-lime-400/60 hover:text-lime-200'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? 'bg-black/25 text-black font-bold' : 'bg-[#141c14] text-lime-300'
                  }`}
                >
                  {count}
                </span>
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence mode="popLayout">
          {activePortfolioCategory === 'All' ? (
            portfolioCategoryGroups.length === 0 ? (
              <div className="p-10 text-sm text-center gb-card rounded-3xl text-zinc-300">
                No portfolio projects published yet.
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {portfolioCategoryGroups.map((group, i) => {
                  const lead = group.cover;
                  const allStacks = Array.from(
                    new Set(group.items.flatMap((it) => it.stack || []))
                  ).slice(0, 6);
                  return (
                    <motion.div
                      layout
                      key={group.category}
                      initial={{ opacity: 0, y: 24, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      whileHover={{ y: -6, scale: 1.015 }}
                      transition={{ duration: 0.38, delay: Math.min(i * 0.06, 0.25) }}
                      onClick={() => setActivePortfolioCategory(group.category)}
                      className="gb-card gb-card-hover group relative min-h-[260px] sm:min-h-[320px] cursor-pointer overflow-hidden rounded-3xl"
                    >
                      <img
                        src={lead?.image || '/images/portfolio-ai.jpg'}
                        alt={group.category}
                        className="absolute inset-0 object-cover w-full h-full transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#050706] via-[#090d0a]/80 to-[#0c120d]/45" />

                      <div className="relative z-10 flex flex-col justify-between h-full p-5 sm:p-7">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-full border border-lime-400/35 bg-[#090d0a]/90 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-lime-200 backdrop-blur-md">
                            {group.category}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {lead?.projectCost && (
                              <span className="px-3 py-1 font-mono text-xs font-semibold border rounded-full border-amber-400/45 bg-amber-500/15 text-amber-200 backdrop-blur-md">
                                From {lead.projectCost}
                              </span>
                            )}
                            <span className="px-3 py-1 font-mono text-xs font-bold border rounded-full border-lime-400/45 bg-lime-400/20 text-lime-200 backdrop-blur-md">
                              {group.items.length} {group.items.length === 1 ? 'Project' : 'Projects'}
                            </span>
                          </div>
                        </div>

                        <div className="mt-12">
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="text-2xl font-bold text-white font-display">
                              {group.category} Portfolio
                            </h3>
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-lime-400/45 bg-[#090d0a]/90 text-lime-300 transition group-hover:border-lime-400 group-hover:bg-lime-400 group-hover:text-black">
                              <ArrowUpRight className="w-4 h-4" />
                            </span>
                          </div>
                          <p className="mt-2.5 text-sm leading-relaxed text-zinc-200/90">
                            {group.items.map((it) => it.title).join(' • ')}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 mt-5">
                            <div className="flex flex-wrap gap-2">
                              {allStacks.map((tech) => (
                                <span
                                  key={tech}
                                  className="rounded-lg border border-lime-400/25 bg-[#090d0a]/90 px-2.5 py-1 font-mono text-xs text-lime-200 backdrop-blur-sm"
                                >
                                  {tech}
                                </span>
                              ))}
                            </div>
                            <span className="text-xs font-bold text-lime-300 group-hover:text-amber-300">
                              Click to open all {group.items.length} →
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )
          ) : (
            <div>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lime-400/25 bg-[#0a0f0b]/90 px-5 py-3 text-xs">
                <div className="font-semibold text-white">
                  {activePortfolioCategory} — {filteredPortfolios.length}{' '}
                  {filteredPortfolios.length === 1 ? 'Project' : 'Projects'}
                </div>
                <button
                  type="button"
                  onClick={() => setActivePortfolioCategory('All')}
                  className="rounded-lg border border-lime-400/35 bg-[#101711] px-3 py-1 text-xs font-semibold text-lime-200 hover:border-lime-400 hover:text-white"
                >
                  ← All Categories
                </button>
              </div>

              {filteredPortfolios.length === 0 ? (
                <div className="p-10 text-sm text-center gb-card rounded-3xl text-zinc-300">
                  No projects published under{' '}
                  <span className="font-bold text-lime-300">{activePortfolioCategory}</span> yet.
                </div>
              ) : (
                <div className="grid gap-6 md:grid-cols-2">
                  {filteredPortfolios.map((cs, i) => (
                    <motion.div
                      layout
                      key={cs._id || cs.title}
                      initial={{ opacity: 0, y: 24, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      whileHover={{ y: -6, scale: 1.015 }}
                      transition={{ duration: 0.38, delay: Math.min(i * 0.06, 0.25) }}
                      className="gb-card gb-card-hover group relative min-h-[260px] sm:min-h-[320px] overflow-hidden rounded-3xl"
                    >
                      <img
                        src={cs.image || '/images/portfolio-ai.jpg'}
                        alt={cs.title}
                        className="absolute inset-0 object-cover w-full h-full transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#050706] via-[#090d0a]/80 to-[#0c120d]/45" />

                      <div className="relative z-10 flex flex-col justify-between h-full p-5 sm:p-7">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-full border border-lime-400/35 bg-[#090d0a]/90 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-lime-200 backdrop-blur-md">
                            {cs.canonicalCategory}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {cs.projectCost && (
                              <span className="px-3 py-1 font-mono text-xs font-semibold border rounded-full border-amber-400/45 bg-amber-500/15 text-amber-200 backdrop-blur-md">
                                Cost: {cs.projectCost}
                              </span>
                            )}
                            <span className="px-3 py-1 font-mono text-xs font-semibold border rounded-full border-lime-400/40 bg-lime-400/15 text-lime-200 backdrop-blur-md">
                              {cs.metric}
                            </span>
                          </div>
                        </div>

                        <div className="mt-12">
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="text-2xl font-bold text-white font-display">{cs.title}</h3>
                            {cs.liveUrl && (
                              <a
                                href={cs.liveUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-lime-400/40 bg-[#090d0a]/90 text-lime-300 hover:bg-lime-400 hover:text-black"
                                title="Open Project"
                              >
                                <ArrowUpRight className="w-4 h-4" />
                              </a>
                            )}
                          </div>
                          <p className="mt-2.5 text-sm leading-relaxed text-zinc-200/90">{cs.summary}</p>
                          <div className="flex flex-wrap gap-2 mt-5">
                            {(cs.stack || []).map((tech) => (
                              <span
                                key={tech}
                                className="rounded-lg border border-lime-400/25 bg-[#090d0a]/90 px-2.5 py-1 font-mono text-xs text-lime-200 backdrop-blur-sm"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          )}
        </AnimatePresence>
      </section>

      {/* TEAMS SECTION */}
      <section id="team" className="relative z-10 px-4 py-16 mx-auto max-w-7xl sm:px-6">
        <motion.div
          variants={textReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="flex flex-col justify-between gap-4 mb-12 md:flex-row md:items-end"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-lime-400/35 bg-[#0b100b]/90 px-3.5 py-1 text-xs font-semibold text-lime-200 shadow-sm backdrop-blur-md">
              <Users className="h-3.5 w-3.5 text-lime-400" />
              {t('team_badge')}
            </div>
            <h2 className="mt-3 text-3xl font-bold text-white text-3d font-display sm:text-4xl">
              {t('team_title')}{' '}
              <span className="text-transparent bg-gradient-to-r from-lime-300 via-emerald-300 to-amber-300 bg-clip-text">
                CodePulseAgency
              </span>
            </h2>
          </div>
          <p className="max-w-md text-sm font-normal text-zinc-300">
            Our leadership, project management, and engineering rosters sync directly from our internal administrative platform.
          </p>
        </motion.div>

        {/* Owner / Founder & Co-Founder Leadership Spotlight */}
        {teamMembers.filter((m) => m.role === 'owner' || m.role === 'cofounder').length > 0 && (
          <div className="grid gap-6 mb-8 md:grid-cols-2">
            {teamMembers
              .filter((m) => m.role === 'owner' || m.role === 'cofounder')
              .sort((a, b) => (a.role === 'owner' ? -1 : b.role === 'owner' ? 1 : 0))
              .map((leader) => {
                const isCo = leader.role === 'cofounder';
                return (
                <motion.div
                  key={leader._id}
                  initial={{ opacity: 0, y: 20, scale: 0.97 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  whileHover={{ y: -5, scale: 1.015 }}
                  viewport={{ once: true }}
                  className="flex flex-col items-center gap-6 p-5 about-pillar-3d rounded-3xl sm:flex-row sm:p-7"
                >
                  <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border-2 border-lime-400/65 bg-[#0a0f0a] shadow-xl shadow-lime-500/15">
                    {leader.photoUrl ? (
                      <img
                        src={leader.photoUrl}
                        alt={leader.name}
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      <div className="flex items-center justify-center w-full h-full text-3xl font-bold text-black bg-gradient-to-br from-lime-500 to-emerald-700 font-display">
                        {leader.name?.charAt(0) || (isCo ? 'C' : 'F')}
                      </div>
                    )}
                  </div>
                  <div className="text-center sm:text-left">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-lime-400/35 bg-gradient-to-r from-lime-400/20 to-amber-400/15 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-lime-200">
                      <Crown className="h-3.5 w-3.5 text-amber-300" />
                      {isCo ? 'Co-Founder' : 'Owner & Founder'}
                    </span>
                    <h3 className="text-3d-sm mt-2.5 font-display text-2xl font-bold text-white">
                      {leader.name}
                    </h3>
                    <div className="text-sm font-semibold text-lime-300">{leader.title}</div>
                    <p className="mt-2 text-xs text-zinc-300">{leader.specialty}</p>
                  </div>
                </motion.div>
              );})}
          </div>
        )}

        {/* Project Managers & Developer Team Cards */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {teamMembers
            .filter((m) => m.role !== 'owner' && m.role !== 'cofounder')
            .map((member, idx) => {
              const isPm = member.role === 'pm';
              return (
                <motion.div
                  key={member._id}
                  initial={{ opacity: 0, y: 20, scale: 0.97 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  whileHover={{ y: -5, scale: 1.02 }}
                  viewport={{ once: true }}
                  transition={{ delay: Math.min(idx * 0.06, 0.3) }}
                  className="p-6 gb-card gb-card-hover rounded-3xl"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-lime-400/45 bg-[#0a0f0a]">
                      {member.photoUrl ? (
                        <img
                          src={member.photoUrl}
                          alt={member.name}
                          className="object-cover w-full h-full"
                        />
                      ) : (
                        <div className="flex items-center justify-center w-full h-full text-2xl font-bold text-black bg-gradient-to-br from-lime-500 to-emerald-700 font-display">
                          {member.name?.charAt(0) || 'C'}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                          isPm
                            ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40'
                            : 'bg-lime-400/20 text-lime-200 ring-1 ring-lime-400/40'
                        }`}
                      >
                        {isPm ? 'Project Manager' : 'Developer Team'}
                      </span>
                      <h3 className="text-3d-sm mt-1.5 truncate font-display text-lg font-bold text-white">
                        {member.name}
                      </h3>
                      <div className="text-xs truncate text-zinc-300">{member.title}</div>
                    </div>
                  </div>
                  <div className="mt-4 rounded-xl border border-lime-400/20 bg-[#090d0a] px-3.5 py-2 text-xs text-zinc-200">
                    {member.specialty}
                  </div>
                </motion.div>
              );
            })}
        </div>
      </section>

      {/* 4 ROLE-BASED ADMIN PANELS ARCHITECTURE */}
      <section id="portals" className="relative z-10 px-4 py-16 mx-auto max-w-7xl sm:px-6">
        <motion.div
          variants={textReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="flex flex-col justify-between gap-4 mb-10 md:flex-row md:items-end"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-lime-400/35 bg-[#0b100b]/90 px-3.5 py-1 text-xs font-semibold text-lime-200 shadow-sm backdrop-blur-md">
              <Crown className="h-3.5 w-3.5 text-amber-300" />
              {t('portals_badge')}
            </div>
            <h2 className="mt-3 text-3xl font-bold text-white text-3d font-display sm:text-4xl">
              {t('portals_title')}
            </h2>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold btn-3d-pink-blue rounded-xl"
          >
            Open Admin Portal
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>

        <div className="grid gap-6 about-stage-3d md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              num: '01',
              role: 'Developer Team Panel',
              icon: Code2,
              badge: 'Role: Developer Team',
              bgImage: '/images/panel-dev.jpg',
              glowAccent: 'from-lime-400/20 via-transparent to-emerald-500/15',
              iconBox: 'border-lime-400/45 bg-lime-400/15 text-lime-300',
              bullets: [
                'Structured 4-column Sprint Kanban board for active deliverables',
                'Real-time hour logging, Git branch tracking, and engineering notes',
                'Direct profile and team photo updates synced to the live website',
              ],
            },
            {
              num: '02',
              role: 'Project Manager Panel',
              icon: Briefcase,
              badge: 'Role: Project Manager',
              bgImage: '/images/panel-pm.jpg',
              glowAccent: 'from-amber-400/20 via-transparent to-lime-500/15',
              iconBox: 'border-amber-400/45 bg-amber-400/15 text-amber-300',
              bullets: [
                'Multi-manager role-based access for every onboarded Project Manager',
                'Sprint task creation, project assignment, and workload balancing',
                'Client inquiry management with single-click conversion into projects',
              ],
            },
            {
              num: '03',
              role: 'Co-Founder Panel',
              icon: Shield,
              badge: 'Role: Co-Founder',
              bgImage: '/images/panel-cofounder.jpg',
              glowAccent: 'from-emerald-400/20 via-transparent to-lime-500/15',
              iconBox: 'border-emerald-400/45 bg-emerald-400/15 text-emerald-300',
              bullets: [
                'Dedicated Co-Founder & Head of Engineering operations command',
                'Manage Portfolio CMS, Services CMS, delivery pipelines, and client leads',
                'Onboard Developers & PMs and publish live team portraits',
              ],
            },
            {
              num: '04',
              role: 'Owner / Founder Panel',
              icon: Crown,
              badge: 'Role: Owner / Founder',
              bgImage: '/images/panel-owner.jpg',
              glowAccent: 'from-amber-300/25 via-transparent to-lime-400/20',
              iconBox: 'border-amber-300/50 bg-gradient-to-br from-amber-400/25 to-lime-400/20 text-amber-200',
              bullets: [
                'Full executive revenue analytics, pipeline telemetry, and audit logs',
                'Complete RBAC governance across Owner, Co-Founder, PM, and Dev roles',
                'Cross-panel oversight, Services & Portfolio CMS, and workspace hygiene',
              ],
            },
          ].map((panel, i) => {
            const Icon = panel.icon;
            return (
              <motion.div
                key={panel.role}
                initial={{ opacity: 0, y: 22, rotateX: 5, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                whileHover={{ y: -7, rotateX: 4, rotateY: i % 2 === 0 ? -3 : 3, scale: 1.02 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: i * 0.08 }}
                className="flex flex-col justify-between p-6 overflow-hidden portal-card-3d group rounded-3xl"
              >
                {/* Creative Role-Specific Background Artwork */}
                <img
                  src={panel.bgImage}
                  alt={panel.role}
                  className="absolute inset-0 object-cover w-full h-full transition-transform duration-700 pointer-events-none opacity-55 group-hover:scale-110 group-hover:opacity-70"
                />
                <div
                  className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${panel.glowAccent}`}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050706]/95 via-[#070b08]/80 to-[#090e0a]/55" />

                {/* Subtle Creative Circuit Grid Overlay */}
                <div
                  className="absolute inset-0 pointer-events-none opacity-20"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle at 1px 1px, rgba(163,230,53,0.35) 1px, transparent 0)',
                    backgroundSize: '18px 18px',
                  }}
                />

                <div className="relative z-10">
                  <div className="flex items-start justify-between">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl border backdrop-blur-md shadow-[0_8px_20px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.25)] transition-transform duration-300 group-hover:scale-110 ${panel.iconBox}`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="rounded-lg border border-white/10 bg-black/45 px-2.5 py-1 font-mono text-[11px] font-bold text-lime-300/90 backdrop-blur-sm">
                      {panel.num}
                    </span>
                  </div>

                  <h3 className="mt-5 text-lg font-bold text-white transition-colors text-3d-sm font-display group-hover:text-lime-200">
                    {panel.role}
                  </h3>
                  <div className="mt-1 font-mono text-[11px] font-semibold text-amber-300">
                    {panel.badge}
                  </div>
                  <ul className="mt-5 space-y-2.5">
                    {panel.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2 text-xs leading-relaxed text-zinc-100">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime-400" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to="/login"
                  className="relative z-10 mt-6 inline-flex items-center justify-between rounded-xl border border-lime-400/30 bg-black/55 px-3.5 py-2.5 text-xs font-bold text-lime-300 backdrop-blur-md transition group-hover:border-lime-400 group-hover:bg-lime-400 group-hover:text-black"
                >
                  <span>Access {panel.role}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* CONTACT SECTION WITH REAL ADDRESS, PHONE & GMAIL */}
      <section id="contact" className="relative z-10 px-4 py-12 mx-auto max-w-7xl sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="p-6 about-card-3d rounded-3xl sm:p-8"
        >
          <div className="grid items-stretch gap-8 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-5">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1 text-xs font-medium border rounded-full border-lime-400/35 bg-lime-400/10 text-lime-200">
                  <Bot className="h-3.5 w-3.5" />
                  {t('contact_badge')}
                </div>
                <h2 className="mt-3 text-3xl font-bold text-white font-display">
                  {t('contact_title')}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                  Share your technical objectives and project timeline, or reach our office directly by phone, email, or in person.
                </p>
              </div>

              <div className="mt-5 space-y-3.5 rounded-2xl border border-lime-400/20 bg-[#090d0a]/95 p-5 text-xs">
                <a
                  href={`tel:${OFFICE_INFO.phone}`}
                  className="flex items-start gap-3 transition text-zinc-200 hover:text-lime-300"
                >
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-amber-300/85">
                      Direct Phone / WhatsApp
                    </div>
                    <div className="mt-0.5 font-semibold text-white">{OFFICE_INFO.phone}</div>
                  </div>
                </a>

                <a
                  href={`mailto:${OFFICE_INFO.email}`}
                  className="flex items-start gap-3 transition text-zinc-200 hover:text-lime-300"
                >
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-amber-300/85">
                      Official Email
                    </div>
                    <div className="mt-0.5 break-all font-semibold text-white">
                      {OFFICE_INFO.email}
                    </div>
                  </div>
                </a>

                <div className="flex items-start gap-3 text-zinc-200">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-amber-300/85">
                      Head Office Address
                    </div>
                    <div className="mt-0.5 leading-relaxed text-zinc-200">
                      {OFFICE_INFO.address}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              {contactDone ? (
                <div className="flex flex-col items-center justify-center h-full p-8 text-center border rounded-2xl border-lime-400/35 bg-lime-400/10">
                  <CheckCircle2 className="w-12 h-12 text-lime-400" />
                  <h3 className="mt-3 text-xl font-bold text-white font-display">
                    Consultation Request Confirmed
                  </h3>
                  <p className="mt-2 text-sm text-zinc-200">
                    Your inquiry has been logged in our Project Manager Leads Inbox. Our team will respond with a tailored technical proposal shortly.
                  </p>
                  <button
                    onClick={() => setContactDone(false)}
                    className="px-4 py-2 mt-5 text-xs font-semibold border rounded-xl border-lime-400/40 text-lime-200"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-3.5">
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <input
                      required
                      placeholder="Full Name *"
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      className="rounded-xl border border-white/15 bg-[#090d0a] px-4 py-3 text-sm text-white outline-none focus:border-lime-400"
                    />
                    <input
                      required
                      type="email"
                      placeholder="Business Email *"
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      className="rounded-xl border border-white/15 bg-[#090d0a] px-4 py-3 text-sm text-white outline-none focus:border-lime-400"
                    />
                  </div>
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <select
                      value={contactForm.serviceInterest}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, serviceInterest: e.target.value })
                      }
                      className="rounded-xl border border-white/15 bg-[#090d0a] px-4 py-3 text-sm text-white outline-none focus:border-lime-400"
                    >
                      {(services.length > 0
                        ? services.map((s) => s.title)
                        : ['Game Development', 'App Development', 'Website Development', 'AI Agents', 'Trading Bots']
                      ).map((title) => (
                        <option key={title} value={title}>
                          {title}
                        </option>
                      ))}
                    </select>
                    <select
                      value={contactForm.budgetRange}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, budgetRange: e.target.value })
                      }
                      className="rounded-xl border border-white/15 bg-[#090d0a] px-4 py-3 text-sm text-white outline-none focus:border-lime-400"
                    >
                      <option>$2k - $5k</option>
                      <option>$5k - $15k</option>
                      <option>$15k - $35k</option>
                      <option>$35k - $75k+</option>
                    </select>
                  </div>
                  <textarea
                    required
                    rows={4}
                    placeholder="Outline your project scope, target platforms, CAD requirements, or automation objectives..."
                    value={contactForm.details}
                    onChange={(e) => setContactForm({ ...contactForm, details: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-[#090d0a] px-4 py-3 text-sm text-white outline-none focus:border-lime-400"
                  />
                  {contactError && (
                    <div
                      role="alert"
                      className="px-4 py-3 text-xs font-medium border rounded-xl border-rose-400/50 bg-rose-500/20 text-rose-100"
                    >
                      {contactError}
                    </div>
                  )}
                  <button
                    disabled={contactSending}
                    type="submit"
                    className="btn-3d-pink-blue flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold disabled:opacity-60"
                  >
                    {contactSending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    {contactSending ? 'Submitting Request...' : 'Send Project Inquiry'}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Direct Crypto Wallet & Payoneer Account Payment Strip */}
          {bankDetails && (
            <div className="pt-5 mt-6 border-t border-lime-400/20">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-wider uppercase text-lime-300">
                  <Wallet className="w-4 h-4" />
                  Crypto Wallet & Payoneer Account
                </div>
                <button
                  type="button"
                  onClick={() => setPortalOpen(true)}
                  className="rounded-lg border border-lime-400/35 bg-[#0c120d] px-3 py-1 text-xs font-bold text-lime-200 hover:border-lime-400"
                >
                  Open Payment Portal
                </button>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5 text-xs">
                {[
                  { k: 'USDT (TRC20)', v: bankDetails.trc20Address },
                  { k: 'Binance Pay ID', v: bankDetails.binanceId },
                  { k: 'Crypto Email', v: bankDetails.cryptoEmail },
                  { k: 'Payoneer Email', v: bankDetails.payoneerEmail },
                  { k: 'Payoneer ID', v: bankDetails.payoneerId },
                ]
                  .filter((x) => x.v)
                  .map((acc) => (
                    <div
                      key={acc.k}
                      className="flex items-center justify-between gap-2 rounded-xl border border-lime-400/20 bg-[#090d0a] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase text-amber-300/85">{acc.k}</div>
                        <div className="font-mono font-semibold text-white truncate">{acc.v}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyAccount(acc.k, acc.v)}
                        className="shrink-0 rounded-lg border border-lime-400/35 px-2 py-1 text-[10px] font-semibold text-lime-200 hover:bg-lime-400/20"
                      >
                        {copiedKey === acc.k ? 'Copied' : <Copy className="w-3 h-3" />}
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </motion.div>
      </section>

      {/* MULTI-COLUMN EXECUTIVE FOOTER */}
      <footer className="relative z-10 border-t border-lime-400/20 bg-[#050706] text-zinc-300">
        <div className="px-4 py-10 mx-auto max-w-7xl sm:px-6">
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-12">
            {/* Brand Column */}
            <div className="lg:col-span-4">
              <div className="flex items-center gap-3.5">
                <BrandLogo size="md" variant="pinkBlue" />
                <div>
                  <div className="text-lg font-bold text-white text-3d-sm font-display">
                    Code<span className="text-lime-400">PulseAgency</span>
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300/85">
                    Global IT & AI Engineering
                  </div>
                </div>
              </div>
              <p className="max-w-sm mt-4 text-xs leading-relaxed text-zinc-400">
                Full-spectrum software, game development, AutoCAD engineering, AI agents, Python automation, and algorithmic trading systems engineered for scale, security, and measurable ROI.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition border rounded-xl border-lime-400/40 bg-lime-400/10 text-lime-200 hover:bg-lime-400/20"
                >
                  <Crown className="h-3.5 w-3.5" />
                  Access Admin Portals
                </Link>
                <button
                  onClick={() => setPortalOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold transition border rounded-xl border-amber-400/40 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20"
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  {t('nav_pay')}
                </button>
              </div>
            </div>

            {/* Quick Navigation */}
            <div className="lg:col-span-2">
              <h4 className="text-sm font-bold tracking-wider text-white uppercase font-display">
                Navigation
              </h4>
              <ul className="mt-4 space-y-2.5 text-xs text-zinc-400">
                <li>
                  <a href="#about" className="transition hover:text-lime-300">
                    About Us
                  </a>
                </li>
                <li>
                  <a href="#services" className="transition hover:text-lime-300">
                    Services
                  </a>
                </li>
                <li>
                  <a href="#team" className="transition hover:text-lime-300">
                    Teams
                  </a>
                </li>
                <li>
                  <a href="#portfolio" className="transition hover:text-lime-300">
                    Portfolio
                  </a>
                </li>
                <li>
                  <Link to="/login" className="transition hover:text-lime-300">
                    Admin Panel
                  </Link>
                </li>
                <li>
                  <a href="#contact" className="transition hover:text-lime-300">
                    Contact
                  </a>
                </li>
              </ul>
            </div>

            {/* Core Disciplines */}
            <div className="lg:col-span-3">
              <h4 className="text-sm font-bold tracking-wider text-white uppercase font-display">
                Core Disciplines
              </h4>
              <ul className="mt-4 space-y-2.5 text-xs text-zinc-400">
                <li>Game & Mobile App Development</li>
                <li>Website & MERN Stack Platforms</li>
                <li>UI/UX Design & Motion Systems</li>
                <li>AutoCAD & 3D CAD Engineering</li>
                <li>AI Agents & AI Automation</li>
                <li>Python Automation & Trading Bots</li>
              </ul>
            </div>

            {/* Office Location & Direct Contact */}
            <div className="lg:col-span-3">
              <h4 className="text-sm font-bold tracking-wider text-white uppercase font-display">
                Head Office & Contact
              </h4>
              <div className="mt-4 space-y-3 text-xs text-zinc-300">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-lime-400" />
                  <span className="leading-relaxed">{OFFICE_INFO.address}</span>
                </div>
                <a
                  href={`tel:${OFFICE_INFO.phone}`}
                  className="flex items-center gap-2.5 transition hover:text-lime-300"
                >
                  <Phone className="w-4 h-4 shrink-0 text-amber-300" />
                  <span>{OFFICE_INFO.phone}</span>
                </a>
                <a
                  href={`mailto:${OFFICE_INFO.email}`}
                  className="flex items-center gap-2.5 break-all transition hover:text-lime-300"
                >
                  <Mail className="w-4 h-4 shrink-0 text-lime-400" />
                  <span>{OFFICE_INFO.email}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 pt-6 mt-8 text-xs border-t border-white/10 text-zinc-400 sm:flex-row">
            <div>
              © {new Date().getFullYear()} CodePulseAgency. All rights reserved.
            </div>
            <div className="flex items-center gap-4">
              <span>NDA Protected Engagements</span>
              <span>•</span>
              <span>100% Client IP Ownership</span>
            </div>
          </div>
        </div>
      </footer>

      <InquiryModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        selectedService={selectedService}
        services={services}
      />

      <ClientPortalModal
        open={portalOpen}
        onClose={() => setPortalOpen(false)}
      />
    </div>
  );
}