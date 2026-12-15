import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Menu, X, Shield, ArrowUpRight, Sparkles, Globe, CreditCard } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../context/LanguageContext';
import { ROLE_LABELS, ROLE_ROUTES } from '../lib/icons';
import BrandLogo from './BrandLogo';

export default function Navbar({ onOpenQuote, onOpenClientPortal }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const { lang, toggleLang, t } = useLang();
  const navigate = useNavigate();

  const navLinks = [
    { label: t('nav_about'), href: '#about', type: 'anchor' },
    { label: t('nav_services'), href: '#services', type: 'anchor' },
    { label: t('nav_teams'), href: '#team', type: 'anchor' },
    { label: t('nav_portfolio'), href: '#portfolio', type: 'anchor' },
    { label: t('nav_admin'), href: user ? ROLE_ROUTES[user.role] : '/login', type: 'route' },
    { label: t('nav_contact'), href: '#contact', type: 'anchor' },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 px-4 pt-4">
      <nav className="mx-auto flex max-w-7xl items-center justify-between rounded-2xl border border-emerald-400/35 border-t-white/25 bg-[#031b2b]/88 px-5 py-3 shadow-[0_18px_40px_rgba(4,6,24,0.75),inset_0_1px_1px_rgba(255,255,255,0.18)] backdrop-blur-2xl">
        <Link to="/" className="group flex items-center gap-3.5">
          <BrandLogo size="md" variant="pinkBlue" />
          <div>
            <div className="text-3d-sm font-display text-lg font-extrabold tracking-tight text-white">
              CodePulse{' '}
              <span className="bg-gradient-to-r from-emerald-300 via-teal-200 to-sky-300 bg-clip-text text-transparent">
                Studio
              </span>
            </div>
            <div className="font-mono text-[10px] font-medium uppercase tracking-[0.22em] text-sky-200">
              Global IT Studio
            </div>
          </div>
        </Link>

        {/* Header Navigation Links */}
        <div className="hidden items-center gap-5 xl:flex">
          {navLinks.map((item) =>
            item.type === 'route' ? (
              <Link
                key={item.label}
                to={item.href}
                className="text-sm font-semibold text-emerald-200 transition-colors hover:text-sky-200"
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.label}
                href={item.href}
                className="text-sm font-medium text-white/90 transition-colors hover:text-emerald-200"
              >
                {item.label}
              </a>
            )
          )}
        </div>

        <div className="hidden items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={toggleLang}
            className="flex items-center gap-1.5 rounded-xl border border-sky-400/40 bg-[#052438] px-3 py-2 font-mono text-xs font-bold text-sky-100 transition hover:border-emerald-300 hover:text-white"
            title="Switch Language (English / Français)"
          >
            <Globe className="h-3.5 w-3.5 text-emerald-300" />
            {lang.toUpperCase()}
          </button>

          {onOpenClientPortal && (
            <button
              type="button"
              onClick={onOpenClientPortal}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/20 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500/30"
            >
              <CreditCard className="h-3.5 w-3.5 text-sky-200" />
              {t('nav_pay')}
            </button>
          )}

          {user && (
            <button
              onClick={() => navigate(ROLE_ROUTES[user.role] || '/login')}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/20 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-500/30"
            >
              <Shield className="h-3.5 w-3.5 text-emerald-300" />
              {ROLE_LABELS[user.role]}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          )}

          <button
            onClick={onOpenQuote}
            className="btn-3d-pink-blue flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
          >
            <Sparkles className="h-3.5 w-3.5" />
            {t('nav_start')}
          </button>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={toggleLang}
            className="flex items-center gap-1 rounded-lg border border-sky-400/40 bg-[#052438] px-2.5 py-1.5 font-mono text-xs font-bold text-white"
          >
            <Globe className="h-3.5 w-3.5 text-emerald-300" />
            {lang.toUpperCase()}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg border border-emerald-400/40 bg-[#052438] p-2 text-white"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="mx-auto mt-2 max-w-7xl rounded-2xl border border-emerald-400/35 bg-[#031b2b]/95 p-5 shadow-2xl backdrop-blur-2xl lg:hidden"
          >
            <div className="flex flex-col gap-2">
              {navLinks.map((item) =>
                item.type === 'route' ? (
                  <Link
                    key={item.label}
                    to={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-semibold text-emerald-200 hover:bg-emerald-500/15"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg px-3 py-2 text-sm font-medium text-white hover:bg-sky-500/15"
                  >
                    {item.label}
                  </a>
                )
              )}
              {onOpenClientPortal && (
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenClientPortal();
                  }}
                  className="mt-1 flex items-center justify-center gap-2 rounded-xl border border-emerald-400/45 bg-emerald-500/20 py-2.5 text-sm font-semibold text-white"
                >
                  <CreditCard className="h-4 w-4 text-sky-200" />
                  {t('nav_pay')}
                </button>
              )}
              <button
                onClick={() => {
                  setMobileOpen(false);
                  onOpenQuote();
                }}
                className="btn-3d-pink-blue mt-2 rounded-xl py-2.5 text-sm font-bold"
              >
                {t('nav_start')}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
