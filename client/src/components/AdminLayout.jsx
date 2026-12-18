import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Briefcase,
  Camera,
  Code2,
  Crown,
  Database,
  ExternalLink,
  Globe,
  Loader2,
  LogOut,
  Menu,
  RefreshCw,
  Shield,
  X,
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLang } from '../context/LanguageContext';
import { ROLE_LABELS } from '../lib/icons';
import PhotoUploader from './PhotoUploader';
import BrandLogo from './BrandLogo';

const ROLE_COLORS = {
  developer: '#f472b6',
  pm: '#fb923c',
  cofounder: '#ec4899',
  owner: '#f97316',
};

export default function AdminLayout({
  title,
  subtitle,
  tabs = [],
  activeTab,
  onTabChange,
  storageMode = 'mongodb',
  onRefresh,
  refreshing = false,
  headerActions,
  children,
}) {
  const { user, setUser, logout } = useAuth();
  const { addToast } = useToast();
  const { lang, toggleLang, t } = useLang();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [photoModalOpen, setPhotoModalOpen] = useState(false);
  const [photoDraft, setPhotoDraft] = useState('');
  const [nameDraft, setNameDraft] = useState('');
  const [titleDraft, setTitleDraft] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveProblem, setSaveProblem] = useState('');

  // Warn right away when the live server has no database, because nothing can be saved then
  useEffect(() => {
    api
      .get('/health')
      .then((res) => {
        setSaveProblem(
          res.data.canSave === false ? res.data.problem || 'MongoDB is not connected' : ''
        );
      })
      .catch(() => {});
  }, []);

  const accent = ROLE_COLORS[user?.role] || '#f472b6';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const openMyPhotoModal = () => {
    setPhotoDraft(user?.photoUrl || '');
    setNameDraft(user?.name || '');
    setTitleDraft(user?.title || '');
    setPhotoModalOpen(true);
  };

  const saveMyProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.patch('/auth/me/profile', {
        photoUrl: photoDraft,
        name: nameDraft,
        title: titleDraft,
      });
      setUser(res.data.user);
      localStorage.setItem('codepulse_user', JSON.stringify(res.data.user));
      addToast('Your profile picture & details are now live on the website');
      setPhotoModalOpen(false);
      if (onRefresh) onRefresh();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const panelSwitchers = [
    {
      path: '/admin/developer',
      label: 'Developer Team',
      icon: Code2,
      color: '#f472b6',
      roles: ['owner', 'cofounder'],
    },
    {
      path: '/admin/pm',
      label: 'Project Manager',
      icon: Briefcase,
      color: '#fb923c',
      roles: ['owner', 'cofounder'],
    },
    {
      path: '/admin/cofounder',
      label: 'Co-Founder Suite',
      icon: Shield,
      color: '#ec4899',
      roles: ['owner', 'cofounder'],
    },
    {
      path: '/admin/owner',
      label: 'Owner / Founder',
      icon: Crown,
      color: '#f97316',
      roles: ['owner'],
    },
  ].filter((p) => p.roles.includes(user?.role));

  const SidebarContent = () => (
    <div className="flex flex-col justify-between min-h-full gap-6 p-4">
      <div>
        {/* 3D Brand Logo */}
        <Link
          to="/"
          className="flex items-center gap-3 rounded-2xl border border-pink-500/30 border-t-white/20 bg-[#230e1d] p-2.5 shadow-[0_10px_24px_rgba(0,0,0,0.45)] transition hover:border-orange-400/60"
        >
          <BrandLogo size="sm" variant="pinkOrange" />
          <div className="min-w-0">
            <div className="text-sm font-bold text-white text-3d-admin font-display">
              CodePulse{' '}
              <span className="text-transparent bg-gradient-to-r from-pink-300 to-orange-300 bg-clip-text">
                Studio
              </span>
            </div>
            <div className="font-mono text-[10px] font-medium uppercase tracking-wider text-pink-200/85">
              Command Suite
            </div>
          </div>
        </Link>

        {/* Active Role Pill */}
        <div
          className="mt-4 flex items-center justify-between rounded-xl px-3.5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider shadow-inner"
          style={{
            background: `${accent}24`,
            color: '#ffffff',
            border: `1px solid ${accent}65`,
          }}
        >
          <span>{ROLE_LABELS[user?.role] || 'Admin'}</span>
          <span className="h-2.5 w-2.5 rounded-full shadow-sm" style={{ background: accent }} />
        </div>

        {/* Navigation Tabs */}
        <div className="mt-6">
          <div className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-pink-200/75">
            {t('admin_workspace_menu')}
          </div>
          <nav className="space-y-1.5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    onTabChange(tab.id);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
                    isActive
                      ? 'border border-pink-400/55 border-t-white/25 bg-gradient-to-r from-pink-500/30 to-orange-500/25 text-white shadow-[0_8px_20px_rgba(236,72,153,0.2)]'
                      : 'text-pink-100/90 hover:bg-[#270f1f] hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    {Icon && (
                      <Icon
                        className="w-4 h-4"
                        style={{ color: isActive ? '#fb923c' : '#f9a8d4' }}
                      />
                    )}
                    {tab.label}
                  </span>
                  {tab.badge !== undefined && (
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                        isActive
                          ? 'bg-orange-500/30 text-orange-100'
                          : 'bg-[#1a0915] text-pink-200'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Founder & Co-Founder Cross-Panel Switcher */}
        {panelSwitchers.length > 0 && (
          <div className="pt-5 mt-6 border-t border-pink-500/20">
            <div className="mb-2 px-2 font-mono text-[10px] font-semibold uppercase tracking-widest text-pink-200/75">
              {t('admin_switch_panel')}
            </div>
            <div className="space-y-1">
              {panelSwitchers.map((p) => {
                const Icon = p.icon;
                const active = location.pathname === p.path;
                return (
                  <Link
                    key={p.path}
                    to={p.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? 'border border-orange-400/50 bg-gradient-to-r from-pink-500/20 to-orange-500/20 text-white'
                        : 'text-pink-100/90 hover:bg-[#270f1f] hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" style={{ color: p.color }} />
                    {p.label}
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Profile & Actions */}
      <div className="pt-4 space-y-3 border-t border-pink-500/20">
        <div className="flex items-center gap-2 rounded-xl border border-pink-500/25 bg-[#1b0a16] px-3 py-2 font-mono text-[10px] font-medium text-pink-100">
          <Database className="h-3.5 w-3.5 text-orange-400" />
          {storageMode === 'mongodb' ? 'MongoDB Connected' : 'Local JSON Store'}
        </div>

        <button
          type="button"
          onClick={openMyPhotoModal}
          className="group flex w-full items-center gap-2.5 rounded-xl border border-pink-500/30 bg-[#230e1d] p-2.5 text-left shadow-md transition hover:border-orange-400/60"
        >
          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-pink-400/70 bg-[#140710]">
            {user?.photoUrl ? (
              <img src={user.photoUrl} alt={user.name} className="object-cover w-full h-full" />
            ) : (
              <div
                className="flex items-center justify-center w-full h-full text-xs font-bold text-white"
                style={{ background: user?.avatarColor || 'linear-gradient(135deg, #ec4899, #f97316)' }}
              >
                {user?.name?.charAt(0) || 'U'}
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-xs font-bold text-white truncate">{user?.name}</div>
            <div className="flex items-center gap-1 text-[10px] font-medium text-orange-200">
              <Camera className="w-3 h-3" />
              {user?.photoUrl ? 'Update My Photo' : 'Add My Picture'}
            </div>
          </div>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <Link
            to="/"
            className="flex items-center justify-center gap-1.5 rounded-xl border border-pink-500/30 bg-[#1b0a16] py-2 text-[11px] font-semibold text-white transition hover:border-orange-400 hover:text-orange-200"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t('admin_site')}
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-pink-500/30 bg-[#1b0a16] py-2 text-[11px] font-semibold text-white transition hover:border-rose-400 hover:text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            {t('admin_signout')}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen text-white admin-bg">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-pink-500/25 bg-[#150712]/95 shadow-2xl lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] overflow-y-auto overscroll-contain border-r border-pink-500/30 bg-[#150712]">
            <button
              onClick={() => setSidebarOpen(false)}
              className="absolute top-4 right-4 rounded-lg p-1.5 text-pink-200 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex flex-col flex-1 min-w-0">
        <header className="sticky top-0 z-30 border-b border-pink-500/25 bg-[#170814]/95 px-3 py-3 shadow-lg backdrop-blur-xl sm:px-8 sm:py-4">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="flex items-center min-w-0 gap-3">
              <button
                onClick={() => setSidebarOpen(true)}
                className="shrink-0 rounded-xl border border-pink-500/35 bg-[#230e1d] p-2.5 text-white lg:hidden"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base font-bold leading-tight text-white text-3d-admin font-display sm:text-2xl">
                  {title}
                </h1>
                <p className="hidden text-xs font-medium text-pink-100/85 sm:block">{subtitle}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={toggleLang}
                className="flex items-center gap-1.5 rounded-xl border border-pink-500/35 bg-[#230e1d] px-3 py-2 font-mono text-xs font-bold text-orange-200 transition hover:border-orange-400 hover:text-white"
                title="Switch Language (English / Français)"
              >
                <Globe className="h-3.5 w-3.5 text-pink-300" />
                {lang.toUpperCase()}
              </button>

              <button
                type="button"
                onClick={openMyPhotoModal}
                className="flex items-center gap-1.5 rounded-xl border border-pink-500/35 bg-[#230e1d] px-3 py-2 text-xs font-semibold text-white transition hover:border-orange-400 hover:text-orange-200"
              >
                <Camera className="h-3.5 w-3.5 text-pink-300" />
                <span className="hidden sm:inline">{t('admin_my_photo')}</span>
              </button>

              {onRefresh && (
                <button
                  onClick={onRefresh}
                  disabled={refreshing}
                  className="flex items-center gap-1.5 rounded-xl border border-pink-500/30 bg-[#230e1d] px-3 py-2 text-xs font-semibold text-white transition hover:border-orange-400 hover:text-orange-200 disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 text-orange-300 ${refreshing ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">{t('admin_refresh')}</span>
                </button>
              )}
              {headerActions}
            </div>
          </div>
        </header>

        {saveProblem && (
          <div
            role="alert"
            className="flex items-start gap-3 p-4 mx-4 mt-4 text-sm text-white border rounded-2xl border-rose-400/60 bg-rose-500/20 sm:mx-8"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
            <div className="min-w-0 break-words">
              <div className="font-bold">Database not connected: changes cannot be saved</div>
              <div className="mt-0.5 text-xs text-rose-100">{saveProblem}</div>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-8">{children}</main>
      </div>

      {/* Edit Own Profile & Picture Modal */}
      {photoModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setPhotoModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md p-6 glass-panel rounded-3xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white text-3d-admin font-display">
                My Profile & Website Picture
              </h3>
              <button
                onClick={() => setPhotoModalOpen(false)}
                className="text-pink-200 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={saveMyProfile} className="mt-4 space-y-3.5">
              <PhotoUploader
                value={photoDraft}
                onChange={setPhotoDraft}
                name={nameDraft}
                label="Upload Picture (Displayed on Website)"
              />
              <div>
                <label className="block mb-1 text-xs font-medium text-pink-100">Display Name</label>
                <input
                  required
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="block mb-1 text-xs font-medium text-pink-100">Role Title</label>
                <input
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
              <button
                disabled={savingProfile}
                type="submit"
                className="flex items-center justify-center w-full gap-2 py-3 text-sm font-bold btn-3d-pink-orange rounded-xl disabled:opacity-60"
              >
                {savingProfile && <Loader2 className="w-4 h-4 animate-spin" />}
                Save & Publish Picture
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}