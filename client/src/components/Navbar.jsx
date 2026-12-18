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
    <header className="fixed top-0 left-0 right-0 z-50 px-3 pt-3.5 sm:px-4">
      <nav className="mx-auto flex max-w-[1400px] items-center justify-between gap-2 rounded-2xl border border-lime-400/20 bg-[#070a08]/92 px-2.5 py-2.5 shadow-[0_16px_40px_rgba(0,0,0,0.75)] backdrop-blur-2xl sm:px-5 sm:py-3">
        <Link to="/" className="group flex min-w-0 items-center gap-2 whitespace-nowrap sm:gap-2.5">
          <BrandLogo size="md" variant="pinkBlue" />
          <div>
            <div className="font-display text-[15px] font-extrabold tracking-tight text-white sm:text-lg">
              Code<span className="text-lime-400">PulseAgency</span>
            </div>
            <div className="hidden font-mono text-[9px] font-medium uppercase tracking-[0.2em] text-zinc-400 2xl:block">
              Innovate • Develop • Grow
            </div>
          </div>
        </Link>

        {/* Header Navigation Links */}
        <div className="hidden min-w-0 items-center gap-1.5 xl:flex 2xl:gap-4">
          {navLinks.map((item) =>
            item.type === 'route' ? (
              <Link
                key={item.label}
                to={item.href}
                className="shrink-0 whitespace-nowrap rounded-lg px-2 py-1 text-[13px] font-semibold text-lime-300 transition-colors hover:bg-lime-400/10 hover:text-white 2xl:px-2.5 2xl:text-sm"
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.label}
                href={item.href}
                className="shrink-0 whitespace-nowrap rounded-lg px-2 py-1 text-[13px] font-medium text-zinc-200 transition-colors hover:bg-white/5 hover:text-lime-300 2xl:px-2.5 2xl:text-sm"
              >
                {item.label}
              </a>
            )
          )}
        </div>

        <div className="hidden shrink-0 items-center gap-1.5 xl:flex 2xl:gap-2.5">
          <button
            type="button"
            onClick={toggleLang}
            className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-white/15 bg-[#0e130f] px-2.5 py-2 font-mono text-[11px] font-bold text-zinc-200 transition hover:border-lime-400/60 hover:text-white 2xl:px-3 2xl:text-xs"
            title="Switch Language (English / Français)"
          >
            <Globe className="h-3.5 w-3.5 text-lime-400" />
            {lang.toUpperCase()}
          </button>

          {onOpenClientPortal && (
            <button
              type="button"
              onClick={onOpenClientPortal}
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-lime-400/30 bg-lime-400/10 px-2.5 py-2 text-[11px] font-semibold text-lime-200 transition hover:bg-lime-400/20 2xl:px-3.5 2xl:text-xs"
            >
              <CreditCard className="h-3.5 w-3.5 text-lime-400" />
              <span className="hidden 2xl:inline">{t('nav_pay')}</span>
              <span className="2xl:hidden">{lang === 'fr' ? 'Portail & Payer' : 'Portal & Pay'}</span>
            </button>
          )}

          {user && (
            <button
              onClick={() => navigate(ROLE_ROUTES[user.role] || '/login')}
              className="flex max-w-[155px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-lime-400/35 bg-lime-400/10 px-2.5 py-2 text-[11px] font-semibold text-white shadow-sm transition hover:bg-lime-400/20 2xl:max-w-none 2xl:px-3.5 2xl:text-xs"
            >
              <Shield className="h-3.5 w-3.5 shrink-0 text-lime-400" />
              <span className="truncate">{ROLE_LABELS[user.role]}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          )}

          <button
            onClick={onOpenQuote}
            className="btn-3d-pink-blue flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[11px] font-extrabold 2xl:px-4 2xl:text-xs"
          >
            {t('nav_start')}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 xl:hidden">
          <button
            type="button"
            onClick={toggleLang}
            className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#0e130f] px-2.5 py-1.5 font-mono text-xs font-bold text-white"
          >
            <Globe className="h-3.5 w-3.5 text-lime-400" />
            {lang.toUpperCase()}
          </button>
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg border border-lime-400/30 bg-[#0e130f] p-2 text-white"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="mx-auto mt-2 max-h-[calc(100dvh-6.5rem)] max-w-[1360px] overflow-y-auto rounded-2xl border border-lime-400/25 bg-[#080c09]/95 p-4 sm:p-5 shadow-2xl backdrop-blur-2xl xl:hidden"
          >
            <div className="flex flex-col gap-2">
              {navLinks.map((item) =>
                item.type === 'route' ? (
                  <Link
                    key={item.label}
                    to={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2 text-sm font-semibold rounded-lg text-lime-300 hover:bg-lime-400/15"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <a
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="px-3 py-2 text-sm font-medium rounded-lg text-zinc-200 hover:bg-lime-400/10"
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
                  className="mt-1 flex items-center justify-center gap-2 rounded-xl border border-lime-400/35 bg-lime-400/10 py-2.5 text-sm font-semibold text-lime-200"
                >
                  <CreditCard className="w-4 h-4 text-lime-400" />
                  {t('nav_pay')}
                </button>
              )}
              <button
                onClick={() => {
                  setMobileOpen(false);
                  onOpenQuote();
                }}
                className="btn-3d-pink-blue mt-2 rounded-full py-2.5 text-sm font-extrabold"
              >
                {t('nav_start')} →
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}