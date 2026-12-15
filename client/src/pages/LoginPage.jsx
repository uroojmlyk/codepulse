import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Briefcase,
  Code2,
  Crown,
  Globe,
  Loader2,
  Lock,
  Mail,
  Shield,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import { ROLE_ROUTES } from '../lib/icons';
import ParticlePulseBg from '../components/ParticlePulseBg';
import BrandLogo from '../components/BrandLogo';

const ROLE_PORTALS = [
  {
    role: 'developer',
    label: 'Developer Team Panel',
    subtitle: 'Sprint Kanban, Code Reviews, Hours & Artifacts',
    route: '/admin/developer',
    icon: Code2,
    color: '#f472b6',
  },
  {
    role: 'pm',
    label: 'Project Manager Panel',
    subtitle: 'Projects, Client Leads Inbox & Squad Assignment',
    route: '/admin/pm',
    icon: Briefcase,
    color: '#fb923c',
  },
  {
    role: 'cofounder',
    label: 'Co-Founder Panel',
    subtitle: 'Engineering Oversight, Portfolio CMS & Team Access',
    route: '/admin/cofounder',
    icon: Shield,
    color: '#ec4899',
  },
  {
    role: 'owner',
    label: 'Owner / Founder Panel',
    subtitle: 'Revenue Analytics, Services CMS, RBAC & Audit',
    route: '/admin/owner',
    icon: Crown,
    color: '#f97316',
  },
];

export default function LoginPage() {
  const [selectedRole, setSelectedRole] = useState('owner');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const { lang, toggleLang, t } = useLang();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(email, password);
      navigate(ROLE_ROUTES[user.role] || '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="website-bg relative flex min-h-screen items-center justify-center px-4 py-12">
      <ParticlePulseBg />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-10 w-full max-w-5xl"
      >
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-[#042136]/80 px-3.5 py-2 text-xs font-semibold text-white shadow-md backdrop-blur-md transition hover:border-sky-300 hover:text-emerald-200"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('login_back')}
          </Link>

          <button
            type="button"
            onClick={toggleLang}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-[#042136]/85 px-3.5 py-2 font-mono text-xs font-bold text-white shadow-md backdrop-blur-md transition hover:border-emerald-300"
          >
            <Globe className="h-3.5 w-3.5 text-emerald-300" />
            {lang.toUpperCase()}
          </button>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Role Portal Overview */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex items-center gap-4">
              <BrandLogo size="lg" variant="pinkBlue" />
              <div>
                <h1 className="text-3d font-display text-2xl font-extrabold text-white sm:text-3xl">
                  {t('login_title')}
                </h1>
                <p className="mt-1 text-xs font-medium text-sky-100/90">
                  {t('login_subtitle')}
                </p>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              {ROLE_PORTALS.map((portal) => {
                const Icon = portal.icon;
                const selected = selectedRole === portal.role;
                return (
                  <div
                    key={portal.role}
                    onClick={() => setSelectedRole(portal.role)}
                    className={`gb-card gb-card-hover cursor-pointer rounded-2xl p-5 transition ${
                      selected
                        ? 'border-emerald-300 ring-2 ring-emerald-400/60'
                        : 'hover:border-sky-300/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/15 shadow-inner"
                          style={{ background: `${portal.color}28` }}
                        >
                          <Icon className="h-6 w-6" style={{ color: portal.color }} />
                        </div>
                        <div>
                          <div className="text-3d-sm font-display text-lg font-bold text-white">
                            {portal.label}
                          </div>
                          <div className="text-xs text-slate-100/90">{portal.subtitle}</div>
                          <div className="mt-1 font-mono text-[11px] font-medium text-sky-200">
                            Route: {portal.route}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`rounded-xl border px-3 py-1.5 font-mono text-[11px] font-semibold ${
                          selected
                            ? 'border-emerald-300/60 bg-emerald-500/25 text-white'
                            : 'border-sky-400/35 bg-[#041d2e] text-sky-200'
                        }`}
                      >
                        {selected ? 'Selected' : 'Role Protected'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Credential Form */}
          <div className="lg:col-span-5">
            <div className="gb-card rounded-3xl p-7 sm:p-8">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-200">
                <ShieldCheck className="h-4 w-4 text-sky-300" />
                JWT Role-Based Auth
              </div>
              <h2 className="text-3d-sm mt-2 font-display text-2xl font-bold text-white">{t('login_signin')}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-100/90">
                Enter your assigned CodePulse email or member name and password to enter your role-based admin panel.
              </p>

              {error && (
                <div className="mt-4 rounded-xl border border-rose-400/50 bg-rose-500/20 px-4 py-3 text-xs font-medium text-rose-100">
                  {error}
                </div>
              )}

              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-sky-100">
                    Email or Member Name
                  </label>
                  <div className="relative">
                    <Mail className="absolute top-3 left-3.5 h-4 w-4 text-sky-300" />
                    <input
                      required
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@codepulse.studio"
                      className="w-full rounded-xl border border-emerald-400/35 bg-[#031826] py-2.5 pr-4 pl-10 text-sm text-white placeholder:text-slate-300/60 outline-none focus:border-sky-300"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-sky-100">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute top-3 left-3.5 h-4 w-4 text-sky-300" />
                    <input
                      required
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-emerald-400/35 bg-[#031826] py-2.5 pr-4 pl-10 text-sm text-white placeholder:text-slate-300/60 outline-none focus:border-sky-300"
                    />
                  </div>
                </div>

                <button
                  disabled={loading}
                  type="submit"
                  className="btn-3d-pink-blue flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  {loading ? 'Authenticating...' : t('login_btn')}
                </button>
              </form>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
