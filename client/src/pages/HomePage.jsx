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
    accent: '#ec4899',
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
    accent: '#38bdf8',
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
    accent: '#f472b6',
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

  const portfolioCategories = ['All', ...Array.from(new Set(portfolios.map((p) => p.domain)))];
  const filteredPortfolios =
    activePortfolioCategory === 'All'
      ? portfolios
      : portfolios.filter((p) => p.domain === activePortfolioCategory);

  const openQuoteModal = (service = null) => {
    setSelectedService(service);
    setModalOpen(true);
  };

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactSending(true);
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
      // handled silently
    } finally {
      setContactSending(false);
    }
  };

  const mode = HERO_MODES[heroModeIdx];

  return (
    <div className="website-bg relative min-h-screen text-white">
      <ParticlePulseBg />
      <Navbar
        onOpenQuote={() => openQuoteModal(null)}
        onOpenClientPortal={() => setPortalOpen(true)}
      />

      {/* HERO SECTION */}
      <section className="relative z-10 mx-auto max-w-7xl px-4 pt-32 pb-20 sm:px-6 lg:pt-36 lg:pb-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2.5 rounded-full border border-pink-400/45 bg-[#101844]/85 px-4 py-1.5 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(4,6,22,0.55),inset_0_1px_1px_rgba(255,255,255,0.2)] backdrop-blur-xl"
            >
              <span className="h-2 w-2 animate-pulse rounded-full bg-pink-400 shadow-[0_0_8px_#f472b6]" />
              {t('hero_badge')}
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08 }}
              className="text-3d mt-5 font-display text-4xl leading-[1.1] font-extrabold tracking-tight text-white sm:text-5xl lg:text-[56px]"
            >
              {t('hero_h1_pre')}{' '}
              <span className="bg-gradient-to-r from-pink-300 via-fuchsia-200 to-sky-300 bg-clip-text text-transparent drop-shadow-[0_4px_18px_rgba(236,72,153,0.45)]">
                {t('hero_h1_highlight')}
              </span>{' '}
              {t('hero_h1_post')}
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16 }}
              className="mt-5 max-w-2xl text-[15px] leading-relaxed font-normal text-slate-100 sm:text-base"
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
                <Sparkles className="h-4 w-4" />
                {t('hero_cta_start')}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.03 }}
                onClick={() => setPortalOpen(true)}
                className="flex items-center gap-2 rounded-2xl border border-sky-300/45 bg-[#101844]/85 px-5 py-3.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(4,6,22,0.5),inset_0_1px_1px_rgba(255,255,255,0.2)] backdrop-blur-xl transition hover:border-pink-300 hover:bg-[#16215a]"
              >
                <CreditCard className="h-4 w-4 text-sky-300" />
                {t('hero_cta_pay')}
              </motion.button>

              <motion.a
                whileHover={{ scale: 1.03 }}
                href="#services"
                className="flex items-center gap-2 rounded-2xl border border-pink-400/35 bg-[#101844]/75 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur-xl transition hover:border-sky-300"
              >
                {t('hero_cta_explore')}
              </motion.a>

              <motion.div whileHover={{ scale: 1.03 }}>
                <Link
                  to="/login"
                  className="flex items-center gap-2 rounded-2xl border border-pink-400/45 bg-[#260e39]/90 px-5 py-3.5 text-sm font-semibold text-white shadow-[0_10px_24px_rgba(4,6,22,0.5),inset_0_1px_1px_rgba(255,255,255,0.2)] transition hover:border-sky-300 hover:bg-[#35134f]"
                >
                  <Crown className="h-4 w-4 text-pink-300" />
                  {t('hero_cta_admin')}
                </Link>
              </motion.div>
            </motion.div>

            {/* Agency Metrics Strip */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.34 }}
              className="mt-10 grid grid-cols-2 gap-4 border-t border-pink-300/25 pt-7 sm:grid-cols-4"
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
                  className="rounded-2xl border border-pink-400/25 bg-[#0e153c]/70 p-3.5 backdrop-blur-md"
                >
                  <div className="text-3d-sm bg-gradient-to-r from-pink-200 via-white to-sky-200 bg-clip-text font-display text-2xl font-extrabold text-transparent sm:text-3xl">
                    {stat.value}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-sky-100/95">{stat.label}</div>
                </motion.div>
              ))}
            </motion.div>
          </div>

          {/* Interactive 3D Studio Telemetry Console (Pink & Blue Card) */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            whileHover={{ y: -4 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="lg:col-span-5"
          >
            <div className="gb-card relative overflow-hidden rounded-3xl p-6">
              <div
                className="pointer-events-none absolute -top-24 -right-24 h-56 w-56 rounded-full opacity-30 blur-3xl transition-colors duration-700"
                style={{ background: mode.accent }}
              />

              <div className="flex items-center justify-between border-b border-pink-400/25 pb-4">
                <div className="flex items-center gap-3">
                  <BrandLogo size="md" variant="pinkBlue" />
                  <div>
                    <div className="font-mono text-xs font-bold text-white">
                      codepulse-studio.live
                    </div>
                    <div className="font-mono text-[10px] text-sky-200">
                      Multi-Domain Delivery Core
                    </div>
                  </div>
                </div>
                <span className="flex items-center gap-1.5 rounded-full border border-pink-400/45 bg-pink-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-pink-100">
                  <Activity className="h-3 w-3 text-pink-300" />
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
                        ? 'bg-gradient-to-r from-pink-500/40 to-blue-500/40 text-white ring-1 ring-pink-300/70 shadow-sm'
                        : 'text-slate-100/85 hover:bg-[#172050] hover:text-white'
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
                className="mt-5 rounded-2xl border border-sky-400/30 bg-[#070c21] p-4 font-mono text-xs shadow-inner"
              >
                <div className="text-sky-200/85">$ {mode.command}</div>
                <div className="mt-3 flex items-center gap-2 font-semibold text-pink-200">
                  <Terminal className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                  <span>{mode.snippet}</span>
                </div>
              </motion.div>

              <div className="mt-5 grid grid-cols-3 gap-3">
                {mode.metrics.map((metric) => (
                  <div
                    key={metric.k}
                    className="rounded-2xl border border-pink-400/25 bg-[#0a1130]/95 p-3 text-center shadow-inner"
                  >
                    <div className="text-3d-sm font-display text-lg font-extrabold text-white">
                      {metric.v}
                    </div>
                    <div className="mt-0.5 text-[11px] font-medium text-sky-100/90">{metric.k}</div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between rounded-2xl border border-sky-400/25 bg-[#0a1130]/90 px-4 py-3 text-xs">
                <span className="font-medium text-white">Dedicated Engineering Squads Available</span>
                <button
                  onClick={() => openQuoteModal(null)}
                  className="font-bold text-pink-200 hover:text-sky-200"
                >
                  Request Scope →
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CAPABILITY MARQUEE */}
      <div className="relative z-10 overflow-hidden border-y border-pink-400/30 bg-[#0b1133]/95 py-3.5 shadow-lg">
        <div className="animate-marquee flex items-center gap-8">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <div key={idx} className="flex items-center gap-3 whitespace-nowrap">
              <Zap className="h-3.5 w-3.5 text-pink-300" />
              <span className="font-mono text-xs font-medium uppercase tracking-wider text-white">
                {item}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* ABOUT US SECTION */}
      <section id="about" className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.55 }}
          className="gb-card rounded-3xl p-8 sm:p-12"
        >
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <motion.div
              variants={textReveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="lg:col-span-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-300/40 bg-sky-500/15 px-3.5 py-1 text-xs font-semibold text-sky-100">
                <Building2 className="h-3.5 w-3.5 text-pink-300" />
                {t('about_badge')}
              </div>
              <h2 className="text-3d mt-4 font-display text-3xl font-bold text-white sm:text-4xl">
                {t('about_title')}
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-100 sm:text-[15px]">
                CodePulse Studio brings together senior software architects, game developers, UI/UX designers, CAD engineers, AI researchers, and quantitative automation specialists inside one unified studio. Instead of coordinating multiple disconnected vendors, our clients gain a single accountable partner from initial concept through production operations.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-sky-100/90">
                Headquartered in Kuthiala Virkan, District Sheikhupura (Tehsil Muridke), Pakistan, we serve global enterprises and founders under strict non-disclosure agreements, clean intellectual property transfer, and transparent agile milestones.
              </p>
            </motion.div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
              {[
                {
                  icon: Award,
                  title: 'End-to-End Accountability',
                  desc: 'Architecture, design, CAD drafting, backend engineering, and deployment managed under one roof.',
                },
                {
                  icon: Lock,
                  title: 'Enterprise Security & IP',
                  desc: '100% source code and CAD ownership transferred to your organization with strict NDA protection.',
                },
                {
                  icon: Globe2,
                  title: 'Global Agile Delivery',
                  desc: 'Structured weekly milestones, live staging previews, and responsive cross-timezone collaboration.',
                },
                {
                  icon: Cpu,
                  title: 'AI-First Automation',
                  desc: 'We embed modern AI agents and Python automation to accelerate workflows and reduce operational overhead.',
                },
              ].map((pillar, i) => {
                const Icon = pillar.icon;
                return (
                  <motion.div
                    key={pillar.title}
                    initial={{ opacity: 0, y: 18 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    whileHover={{ y: -4, scale: 1.02 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: i * 0.08 }}
                    className="rounded-2xl border border-pink-400/25 border-t-white/20 bg-gradient-to-br from-[#131c4a]/90 to-[#2b103a]/90 p-5 shadow-lg transition hover:border-sky-300/60"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-pink-300/30 bg-gradient-to-br from-pink-500/35 to-blue-500/35 text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-3d-sm mt-3 font-display text-base font-bold text-white">
                      {pillar.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-100/90">{pillar.desc}</p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </motion.div>
      </section>

      {/* SERVICES MATRIX */}
      <section id="services" className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <motion.div
          variants={textReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="flex flex-col justify-between gap-6 md:flex-row md:items-end"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-pink-400/40 bg-[#101844]/85 px-3.5 py-1 text-xs font-semibold text-white shadow-sm backdrop-blur-md">
              <Layers className="h-3.5 w-3.5 text-pink-300" />
              {t('services_badge')}
            </div>
            <h2 className="text-3d mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
              {t('services_title')}{' '}
              <span className="bg-gradient-to-r from-pink-300 via-fuchsia-200 to-sky-300 bg-clip-text text-transparent">
                {t('services_highlight')}
              </span>
            </h2>
          </div>
          <p className="max-w-md text-sm font-normal text-slate-100/95">
            Select any discipline below to review deliverables and technical stacks, or configure a custom project proposal tailored to your goals.
          </p>
        </motion.div>

        {/* Category Filter Pills */}
        <div className="mt-8 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <motion.button
              whileTap={{ scale: 0.96 }}
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeCategory === cat
                  ? 'btn-3d-pink-blue'
                  : 'border border-pink-400/35 bg-[#101844]/85 text-white hover:border-sky-300 hover:bg-[#18235c]'
              }`}
            >
              {cat}
            </motion.button>
          ))}
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredServices.map((service, index) => (
            <ServiceCard
              key={service._id}
              service={service}
              index={index}
              onSelect={openQuoteModal}
            />
          ))}
        </div>
      </section>

      {/* DYNAMIC PORTFOLIO SECTION WITH CATEGORY FILTERING */}
      <section id="portfolio" className="relative z-10 mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <motion.div
          variants={textReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mb-10 text-center"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-pink-400/40 bg-[#101844]/85 px-3.5 py-1 text-xs font-semibold text-white shadow-sm backdrop-blur-md">
            <Cpu className="h-3.5 w-3.5 text-sky-300" />
            {t('portfolio_badge')}
          </div>
          <h2 className="text-3d mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
            {t('portfolio_title')}
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm font-normal text-slate-100/95">
            Click any category below to view every project delivered within that discipline.
          </p>
        </motion.div>

        {/* Interactive Category Tabs — Shows ALL works in the selected category */}
        <div className="mb-10 flex flex-wrap items-center justify-center gap-2.5">
          {portfolioCategories.map((cat) => {
            const count =
              cat === 'All'
                ? portfolios.length
                : portfolios.filter((p) => p.domain === cat).length;
            const active = activePortfolioCategory === cat;
            return (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                key={cat}
                onClick={() => setActivePortfolioCategory(cat)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                  active
                    ? 'btn-3d-pink-blue'
                    : 'border border-pink-400/35 bg-[#101844]/85 text-white hover:border-sky-300 hover:bg-[#18235c]'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? 'bg-white/25 text-white' : 'bg-[#1c2866] text-sky-100'
                  }`}
                >
                  {count}
                </span>
              </motion.button>
            );
          })}
        </div>

        <AnimatePresence mode="popLayout">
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
                className="gb-card gb-card-hover group relative min-h-[320px] overflow-hidden rounded-3xl"
              >
                <img
                  src={cs.image || '/images/portfolio-ai.jpg'}
                  alt={cs.title}
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#080d24] via-[#12163b]/82 to-[#2a1033]/45" />

                <div className="relative z-10 flex h-full flex-col justify-between p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full border border-sky-400/35 bg-[#0a1029]/85 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-sky-200 backdrop-blur-md">
                      {cs.domain}
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {cs.projectCost && (
                        <span className="rounded-full border border-sky-400/45 bg-sky-500/20 px-3 py-1 font-mono text-xs font-semibold text-sky-200 backdrop-blur-md">
                          Cost: {cs.projectCost}
                        </span>
                      )}
                      <span className="rounded-full border border-pink-400/40 bg-pink-500/20 px-3 py-1 font-mono text-xs font-semibold text-pink-200 backdrop-blur-md">
                        {cs.metric}
                      </span>
                    </div>
                  </div>

                  <div className="mt-12">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-display text-2xl font-bold text-white">{cs.title}</h3>
                      {cs.liveUrl && (
                        <a
                          href={cs.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-pink-400/40 bg-[#0a1029]/85 text-pink-300 hover:bg-pink-500/25"
                          title="Open Project"
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-200/90">{cs.summary}</p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {(cs.stack || []).map((tech) => (
                        <span
                          key={tech}
                          className="rounded-lg border border-pink-400/30 bg-[#0a1029]/85 px-2.5 py-1 font-mono text-xs text-sky-200 backdrop-blur-sm"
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
        </AnimatePresence>
      </section>

      {/* TEAMS SECTION */}
      <section id="team" className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <motion.div
          variants={textReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-pink-400/40 bg-[#101844]/85 px-3.5 py-1 text-xs font-semibold text-white shadow-sm backdrop-blur-md">
              <Users className="h-3.5 w-3.5 text-pink-300" />
              {t('team_badge')}
            </div>
            <h2 className="text-3d mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
              {t('team_title')}{' '}
              <span className="bg-gradient-to-r from-pink-300 via-fuchsia-200 to-sky-300 bg-clip-text text-transparent">
                CodePulse Studio
              </span>
            </h2>
          </div>
          <p className="max-w-md text-sm font-normal text-slate-100/95">
            Our leadership, project management, and engineering rosters sync directly from our internal administrative platform.
          </p>
        </motion.div>

        {/* Owner / Founder & Co-Founder Leadership Spotlight */}
        {teamMembers.filter((m) => m.role === 'owner' || m.role === 'cofounder').length > 0 && (
          <div className="mb-8 grid gap-6 md:grid-cols-2">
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
                  className="gb-card gb-card-hover flex flex-col items-center gap-6 rounded-3xl p-7 sm:flex-row"
                >
                  <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl border-2 border-pink-300/75 bg-[#0a1029] shadow-xl shadow-pink-500/25">
                    {leader.photoUrl ? (
                      <img
                        src={leader.photoUrl}
                        alt={leader.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-pink-500 to-blue-600 font-display text-3xl font-bold text-white">
                        {leader.name?.charAt(0) || (isCo ? 'C' : 'F')}
                      </div>
                    )}
                  </div>
                  <div className="text-center sm:text-left">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-pink-400/35 bg-gradient-to-r from-pink-500/25 to-sky-500/25 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-white">
                      <Crown className="h-3.5 w-3.5 text-pink-300" />
                      {isCo ? 'Co-Founder' : 'Owner & Founder'}
                    </span>
                    <h3 className="text-3d-sm mt-2.5 font-display text-2xl font-bold text-white">
                      {leader.name}
                    </h3>
                    <div className="text-sm font-semibold text-sky-200">{leader.title}</div>
                    <p className="mt-2 text-xs text-slate-100/90">{leader.specialty}</p>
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
                  className="gb-card gb-card-hover rounded-3xl p-6"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-sky-300/65 bg-[#0a1029]">
                      {member.photoUrl ? (
                        <img
                          src={member.photoUrl}
                          alt={member.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-pink-500 to-blue-600 font-display text-2xl font-bold text-white">
                          {member.name?.charAt(0) || 'C'}
                        </div>
                      )}
                    </div>
                    <div className="min-w-0">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${
                          isPm
                            ? 'bg-pink-500/25 text-pink-100 ring-1 ring-pink-400/40'
                            : 'bg-sky-500/25 text-sky-100 ring-1 ring-sky-400/40'
                        }`}
                      >
                        {isPm ? 'Project Manager' : 'Developer Team'}
                      </span>
                      <h3 className="text-3d-sm mt-1.5 truncate font-display text-lg font-bold text-white">
                        {member.name}
                      </h3>
                      <div className="truncate text-xs text-slate-100/90">{member.title}</div>
                    </div>
                  </div>
                  <div className="mt-4 rounded-xl border border-pink-400/25 bg-[#090f26] px-3.5 py-2 text-xs text-sky-100">
                    {member.specialty}
                  </div>
                </motion.div>
              );
            })}
        </div>
      </section>

      {/* 4 ROLE-BASED ADMIN PANELS ARCHITECTURE */}
      <section id="portals" className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <motion.div
          variants={textReveal}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end"
        >
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-pink-400/40 bg-[#101844]/85 px-3.5 py-1 text-xs font-semibold text-white shadow-sm backdrop-blur-md">
              <Crown className="h-3.5 w-3.5 text-pink-300" />
              {t('portals_badge')}
            </div>
            <h2 className="text-3d mt-3 font-display text-3xl font-bold text-white sm:text-4xl">
              {t('portals_title')}
            </h2>
          </div>
          <Link
            to="/login"
            className="btn-3d-pink-blue inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold"
          >
            Open Admin Portal
            <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              role: 'Developer Team Panel',
              icon: Code2,
              badge: 'Role: Developer Team',
              bullets: [
                'Structured 4-column Sprint Kanban board for active deliverables',
                'Real-time hour logging, Git branch tracking, and engineering notes',
                'Direct profile and team photo updates synced to the live website',
              ],
            },
            {
              role: 'Project Manager Panel',
              icon: Briefcase,
              badge: 'Role: Project Manager',
              bullets: [
                'Multi-manager role-based access for every onboarded Project Manager',
                'Sprint task creation, project assignment, and workload balancing',
                'Client inquiry management with single-click conversion into projects',
              ],
            },
            {
              role: 'Co-Founder Panel',
              icon: Shield,
              badge: 'Role: Co-Founder',
              bullets: [
                'Dedicated Co-Founder & Head of Engineering operations command',
                'Manage Portfolio CMS, Services CMS, delivery pipelines, and client leads',
                'Onboard Developers & PMs and publish live team portraits',
              ],
            },
            {
              role: 'Owner / Founder Panel',
              icon: Crown,
              badge: 'Role: Owner / Founder',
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
                initial={{ opacity: 0, y: 22, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                whileHover={{ y: -6, scale: 1.015 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: i * 0.08 }}
                className="gb-card gb-card-hover flex flex-col justify-between rounded-3xl p-6"
              >
                <div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-pink-300/35 bg-gradient-to-br from-pink-500/35 to-blue-500/35">
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                  <h3 className="text-3d-sm mt-5 font-display text-lg font-bold text-white">{panel.role}</h3>
                  <div className="mt-1 font-mono text-[11px] font-medium text-sky-200">
                    {panel.badge}
                  </div>
                  <ul className="mt-5 space-y-2.5">
                    {panel.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2 text-xs leading-relaxed text-slate-100/95">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pink-300" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  to="/login"
                  className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-sky-200 hover:text-pink-200"
                >
                  Access {panel.role} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* CONTACT SECTION WITH REAL ADDRESS, PHONE & GMAIL */}
      <section id="contact" className="relative z-10 mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.55 }}
          className="gb-card rounded-3xl p-8 sm:p-12"
        >
          <div className="grid gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-pink-400/35 bg-pink-500/10 px-3 py-1 text-xs font-medium text-pink-200">
                <Bot className="h-3.5 w-3.5" />
                {t('contact_badge')}
              </div>
              <h2 className="mt-4 font-display text-3xl font-bold text-white">
                {t('contact_title')}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Share your technical objectives and project timeline below, or reach our office directly by phone, email, or in person.
              </p>

              <div className="mt-6 space-y-4 rounded-2xl border border-pink-400/20 bg-[#0a1029]/90 p-5 text-xs">
                <a
                  href={`tel:${OFFICE_INFO.phone}`}
                  className="flex items-start gap-3 text-slate-200 transition hover:text-pink-300"
                >
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-pink-400" />
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300/80">
                      Direct Phone / WhatsApp
                    </div>
                    <div className="mt-0.5 font-semibold text-white">{OFFICE_INFO.phone}</div>
                  </div>
                </a>

                <a
                  href={`mailto:${OFFICE_INFO.email}`}
                  className="flex items-start gap-3 text-slate-200 transition hover:text-pink-300"
                >
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300/80">
                      Official Email
                    </div>
                    <div className="mt-0.5 break-all font-semibold text-white">
                      {OFFICE_INFO.email}
                    </div>
                  </div>
                </a>

                <div className="flex items-start gap-3 text-slate-200">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-pink-400" />
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-sky-300/80">
                      Head Office Address
                    </div>
                    <div className="mt-0.5 leading-relaxed text-slate-200">
                      {OFFICE_INFO.address}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              {contactDone ? (
                <div className="flex h-full flex-col items-center justify-center rounded-2xl border border-pink-400/35 bg-pink-500/10 p-8 text-center">
                  <CheckCircle2 className="h-12 w-12 text-pink-400" />
                  <h3 className="mt-3 font-display text-xl font-bold text-white">
                    Consultation Request Confirmed
                  </h3>
                  <p className="mt-2 text-sm text-slate-200">
                    Your inquiry has been logged in our Project Manager Leads Inbox. Our team will respond with a tailored technical proposal shortly.
                  </p>
                  <button
                    onClick={() => setContactDone(false)}
                    className="mt-5 rounded-xl border border-pink-400/40 px-4 py-2 text-xs font-semibold text-pink-200"
                  >
                    Submit Another Inquiry
                  </button>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <input
                      required
                      placeholder="Full Name *"
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      className="rounded-xl border border-pink-400/25 bg-[#090f26] px-4 py-3 text-sm text-white outline-none focus:border-sky-400"
                    />
                    <input
                      required
                      type="email"
                      placeholder="Business Email *"
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      className="rounded-xl border border-pink-400/25 bg-[#090f26] px-4 py-3 text-sm text-white outline-none focus:border-sky-400"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <select
                      value={contactForm.serviceInterest}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, serviceInterest: e.target.value })
                      }
                      className="rounded-xl border border-pink-400/25 bg-[#090f26] px-4 py-3 text-sm text-white outline-none focus:border-sky-400"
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
                      className="rounded-xl border border-pink-400/25 bg-[#090f26] px-4 py-3 text-sm text-white outline-none focus:border-sky-400"
                    >
                      <option>$2k - $5k</option>
                      <option>$5k - $15k</option>
                      <option>$15k - $35k</option>
                      <option>$35k - $75k+</option>
                    </select>
                  </div>
                  <textarea
                    required
                    rows={5}
                    placeholder="Outline your project scope, target platforms, CAD requirements, or automation objectives..."
                    value={contactForm.details}
                    onChange={(e) => setContactForm({ ...contactForm, details: e.target.value })}
                    className="w-full rounded-xl border border-pink-400/25 bg-[#090f26] px-4 py-3 text-sm text-white outline-none focus:border-sky-400"
                  />
                  <button
                    disabled={contactSending}
                    type="submit"
                    className="btn-3d-pink-blue flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold disabled:opacity-60"
                  >
                    {contactSending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    {contactSending ? 'Submitting Request...' : 'Send Project Inquiry'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </motion.div>
      </section>

      {/* MULTI-COLUMN EXECUTIVE FOOTER */}
      <footer className="relative z-10 border-t border-pink-300/20 bg-[#0d1538] text-sky-100">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12">
            {/* Brand Column */}
            <div className="lg:col-span-4">
              <div className="flex items-center gap-3.5">
                <BrandLogo size="md" variant="pinkBlue" />
                <div>
                  <div className="text-3d-sm font-display text-lg font-bold text-white">
                    CodePulse <span className="text-pink-300">Studio</span>
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-sky-200">
                    Global IT & AI Engineering
                  </div>
                </div>
              </div>
              <p className="mt-4 max-w-sm text-xs leading-relaxed text-sky-100/80">
                Full-spectrum software, game development, AutoCAD engineering, AI agents, Python automation, and algorithmic trading systems engineered for scale, security, and measurable ROI.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-pink-400/40 bg-pink-500/15 px-4 py-2 text-xs font-semibold text-pink-200 transition hover:bg-pink-500/25"
                >
                  <Crown className="h-3.5 w-3.5" />
                  Access Admin Portals
                </Link>
                <button
                  onClick={() => setPortalOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-sky-400/40 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-100 transition hover:bg-sky-500/25"
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  {t('nav_pay')}
                </button>
              </div>
            </div>

            {/* Quick Navigation */}
            <div className="lg:col-span-2">
              <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                Navigation
              </h4>
              <ul className="mt-4 space-y-2.5 text-xs text-sky-100/80">
                <li>
                  <a href="#about" className="transition hover:text-pink-300">
                    About Us
                  </a>
                </li>
                <li>
                  <a href="#services" className="transition hover:text-pink-300">
                    Services
                  </a>
                </li>
                <li>
                  <a href="#team" className="transition hover:text-pink-300">
                    Teams
                  </a>
                </li>
                <li>
                  <a href="#portfolio" className="transition hover:text-pink-300">
                    Portfolio
                  </a>
                </li>
                <li>
                  <Link to="/login" className="transition hover:text-pink-300">
                    Admin Panel
                  </Link>
                </li>
                <li>
                  <a href="#contact" className="transition hover:text-pink-300">
                    Contact
                  </a>
                </li>
              </ul>
            </div>

            {/* Core Disciplines */}
            <div className="lg:col-span-3">
              <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                Core Disciplines
              </h4>
              <ul className="mt-4 space-y-2.5 text-xs text-sky-100/80">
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
              <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white">
                Head Office & Contact
              </h4>
              <div className="mt-4 space-y-3 text-xs text-sky-100/85">
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-pink-300" />
                  <span className="leading-relaxed">{OFFICE_INFO.address}</span>
                </div>
                <a
                  href={`tel:${OFFICE_INFO.phone}`}
                  className="flex items-center gap-2.5 transition hover:text-pink-300"
                >
                  <Phone className="h-4 w-4 shrink-0 text-sky-300" />
                  <span>{OFFICE_INFO.phone}</span>
                </a>
                <a
                  href={`mailto:${OFFICE_INFO.email}`}
                  className="flex items-center gap-2.5 break-all transition hover:text-pink-300"
                >
                  <Mail className="h-4 w-4 shrink-0 text-pink-300" />
                  <span>{OFFICE_INFO.email}</span>
                </a>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-sky-200/15 pt-7 text-xs text-sky-200/75 sm:flex-row">
            <div>
              © {new Date().getFullYear()} CodePulse Studio. All rights reserved.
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
