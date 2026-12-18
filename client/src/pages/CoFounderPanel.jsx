import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Briefcase,
  Camera,
  CheckSquare,
  Compass,
  DollarSign,
  Edit3,
  FileArchive,
  FileText,
  FolderKanban,
  Inbox,
  Layers,
  Loader2,
  MessageSquare,
  Phone,
  Plus,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLang } from '../context/LanguageContext';
import AdminLayout from '../components/AdminLayout';
import PhotoUploader from '../components/PhotoUploader';
import TeamPhotosView from '../components/TeamPhotosView';
import ExecutiveAssignmentView from '../components/ExecutiveAssignmentView';
import SourceFileReviewView from '../components/SourceFileReviewView';
import InvoicesBankView from '../components/InvoicesBankView';
import InstructionsHub from '../components/InstructionsHub';
import { ServiceIcon, getServiceImage } from '../lib/icons';

const PROJECT_STATUSES = ['Discovery', 'In Progress', 'Review', 'Completed', 'On Hold'];
const LEAD_STATUSES = ['New', 'Qualified', 'Proposal Sent', 'Converted', 'Archived'];

const EMPTY_USER = {
  name: '',
  email: '',
  phone: '',
  password: '',
  role: 'developer',
  title: 'Senior Full-Stack Engineer',
  specialty: 'MERN / AI Systems',
  hourlyRate: 85,
  photoUrl: '',
};

const EMPTY_PORTFOLIO = {
  title: '',
  domain: 'Game Development',
  metric: 'Production Ready',
  projectCost: '$12,000',
  image: '/images/portfolio-ai.jpg',
  summary: '',
  stackText: 'MongoDB, Express, React, Node.js',
  liveUrl: '',
};

const EMPTY_SERVICE = {
  title: '',
  category: 'Enterprise IT',
  tagline: '',
  description: '',
  startingPrice: 3500,
  timeline: '2-4 Weeks',
  icon: 'Cpu',
  image: '/images/service-cloud.svg',
  accentColor: '#f472b6',
  deliverablesText: 'Architecture Spec, Production Build, QA Suite',
  techStackText: 'Node.js, React, Python, MongoDB',
};

const ICON_OPTIONS = [
  'Gamepad2',
  'Smartphone',
  'Globe',
  'Palette',
  'Compass',
  'Bot',
  'Workflow',
  'Terminal',
  'TrendingUp',
  'ShieldCheck',
  'Cpu',
  'Layers',
];

export default function CoFounderPanel() {
  const { user: currentUser } = useAuth();
  const { addToast } = useToast();
  const { t, lang } = useLang();
  const isFr = lang === 'fr';
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState([]);
  const [services, setServices] = useState([]);
  const [portfolios, setPortfolios] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [leads, setLeads] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [bankDetails, setBankDetails] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [userForm, setUserForm] = useState(EMPTY_USER);
  const [savingUser, setSavingUser] = useState(false);

  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [serviceForm, setServiceForm] = useState(EMPTY_SERVICE);
  const [savingService, setSavingService] = useState(false);

  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [editingPortfolioId, setEditingPortfolioId] = useState(null);
  const [portfolioForm, setPortfolioForm] = useState(EMPTY_PORTFOLIO);
  const [savingPortfolio, setSavingPortfolio] = useState(false);

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [oRes, uRes, sRes, prtRes, pRes, tRes, lRes, dRes, invRes, bankRes, mRes] = await Promise.all([
        api.get('/admin/overview'),
        api.get('/admin/users'),
        api.get('/services?all=true'),
        api.get('/portfolio?all=true'),
        api.get('/projects'),
        api.get('/tasks'),
        api.get('/leads'),
        api.get('/deliverables'),
        api.get('/invoices'),
        api.get('/invoices/bank-details'),
        api.get('/messages'),
      ]);
      setOverview(oRes.data);
      setUsers(uRes.data);
      setServices(sRes.data);
      setPortfolios(prtRes.data);
      setProjects(pRes.data);
      setTasks(tRes.data);
      setLeads(lRes.data);
      setDeliverables(dRes.data);
      setInvoices(invRes.data);
      setBankDetails(bankRes.data);
      setMessages(mRes.data);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load Co-Founder command', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const isOwnerUser = (u) => u?.role === 'owner';

  const openCreateUser = () => {
    setEditingUserId(null);
    setUserForm(EMPTY_USER);
    setUserModalOpen(true);
  };

  const openEditUser = (u) => {
    if (isOwnerUser(u) && currentUser?.role !== 'owner') {
      addToast('Owner accounts can only be modified by the Owner', 'error');
      return;
    }
    setEditingUserId(u._id);
    setUserForm({
      name: u.name || '',
      email: u.email || '',
      phone: u.phone || '',
      password: '',
      role: u.role || 'developer',
      title: u.title || '',
      specialty: u.specialty || '',
      hourlyRate: u.hourlyRate ?? 85,
      photoUrl: u.photoUrl || '',
    });
    setUserModalOpen(true);
  };

  const saveUser = async (e) => {
    e.preventDefault();
    setSavingUser(true);
    try {
      if (editingUserId) {
        const payload = { ...userForm };
        if (!payload.password) delete payload.password;
        const res = await api.patch(`/admin/users/${editingUserId}`, payload);
        setUsers((prev) => prev.map((u) => (u._id === editingUserId ? res.data : u)));
        addToast(`Updated ${res.data.name}`);
      } else {
        const res = await api.post('/admin/users', userForm);
        setUsers((prev) => [...prev, res.data]);
        addToast(`Onboarded ${res.data.name}`);
      }
      setUserModalOpen(false);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save team member', 'error');
    } finally {
      setSavingUser(false);
    }
  };

  const updateUser = async (id, patch, msg = 'Member updated') => {
    try {
      const res = await api.patch(`/admin/users/${id}`, patch);
      setUsers((prev) => prev.map((u) => (u._id === id ? res.data : u)));
      addToast(msg);
    } catch (err) {
      addToast(err.response?.data?.message || 'Update failed', 'error');
    }
  };

  const deleteUser = async (id) => {
    if (!window.confirm('Remove this member from the team? This cannot be undone.')) return;
    try {
      await api.delete(`/admin/users/${id}`);
      setUsers((prev) => prev.filter((u) => u._id !== id));
      addToast('Member removed');
    } catch (err) {
      addToast(err.response?.data?.message || 'Cannot delete user', 'error');
    }
  };

  const quickUpdateProject = async (id, patch, msg = 'Project updated') => {
    try {
      const res = await api.patch(`/projects/${id}`, patch);
      setProjects((prev) => prev.map((p) => (p._id === id ? res.data : p)));
      addToast(msg);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update project', 'error');
    }
  };

  const updateLeadStatus = async (id, status) => {
    try {
      const res = await api.patch(`/leads/${id}`, { status });
      setLeads((prev) => prev.map((l) => (l._id === id ? res.data : l)));
      addToast(`Lead marked as "${status}"`);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update lead', 'error');
    }
  };

  const convertLead = async (leadId) => {
    try {
      const res = await api.post(`/leads/${leadId}/convert`, {});
      setLeads((prev) => prev.map((l) => (l._id === leadId ? res.data.lead : l)));
      setProjects((prev) => [res.data.project, ...prev]);
      addToast('Lead converted into an active Project');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to convert lead', 'error');
    }
  };

  const openCreateService = () => {
    setEditingServiceId(null);
    setServiceForm(EMPTY_SERVICE);
    setServiceModalOpen(true);
  };

  const openEditService = (srv) => {
    setEditingServiceId(srv._id);
    setServiceForm({
      title: srv.title || '',
      category: srv.category || 'Enterprise IT',
      tagline: srv.tagline || '',
      description: srv.description || '',
      startingPrice: srv.startingPrice ?? 3500,
      timeline: srv.timeline || '2-4 Weeks',
      icon: srv.icon || 'Cpu',
      image: srv.image || getServiceImage(srv),
      accentColor: srv.accentColor || '#f472b6',
      deliverablesText: (srv.deliverables || []).join(', '),
      techStackText: (srv.techStack || []).join(', '),
    });
    setServiceModalOpen(true);
  };

  const saveService = async (e) => {
    e.preventDefault();
    setSavingService(true);
    try {
      const payload = {
        title: serviceForm.title,
        category: serviceForm.category,
        tagline: serviceForm.tagline,
        description: serviceForm.description || serviceForm.tagline,
        startingPrice: Number(serviceForm.startingPrice),
        timeline: serviceForm.timeline,
        icon: serviceForm.icon,
        image: serviceForm.image,
        accentColor: serviceForm.accentColor,
        deliverables: serviceForm.deliverablesText.split(',').map((s) => s.trim()).filter(Boolean),
        techStack: serviceForm.techStackText.split(',').map((s) => s.trim()).filter(Boolean),
      };

      if (editingServiceId) {
        const res = await api.patch(`/services/${editingServiceId}`, payload);
        setServices((prev) => prev.map((s) => (s._id === editingServiceId ? res.data : s)));
        addToast(`Updated service "${res.data.title}"`);
      } else {
        const res = await api.post('/services', {
          ...payload,
          active: true,
          featured: true,
          order: services.length + 1,
        });
        setServices((prev) => [...prev, res.data]);
        addToast(`Published service "${res.data.title}"`);
      }
      setServiceModalOpen(false);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save service', 'error');
    } finally {
      setSavingService(false);
    }
  };

  const toggleServiceActive = async (srv) => {
    try {
      const res = await api.patch(`/services/${srv._id}`, { active: !srv.active });
      setServices((prev) => prev.map((s) => (s._id === srv._id ? res.data : s)));
      addToast(res.data.active ? `"${srv.title}" is now live` : `"${srv.title}" hidden`);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to toggle service', 'error');
    }
  };

  const deleteService = async (id) => {
    if (!window.confirm('Delete this service from the website? This cannot be undone.')) return;
    try {
      await api.delete(`/services/${id}`);
      setServices((prev) => prev.filter((s) => s._id !== id));
      addToast('Service deleted');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete service', 'error');
    }
  };

  const openCreatePortfolio = () => {
    setEditingPortfolioId(null);
    setPortfolioForm(EMPTY_PORTFOLIO);
    setPortfolioModalOpen(true);
  };

  const openEditPortfolio = (item) => {
    setEditingPortfolioId(item._id);
    setPortfolioForm({
      title: item.title || '',
      domain: item.domain || '',
      metric: item.metric || '',
      projectCost: item.projectCost || '',
      image: item.image || '/images/portfolio-ai.jpg',
      summary: item.summary || '',
      stackText: (item.stack || []).join(', '),
      liveUrl: item.liveUrl || '',
    });
    setPortfolioModalOpen(true);
  };

  const savePortfolio = async (e) => {
    e.preventDefault();
    setSavingPortfolio(true);
    try {
      const payload = {
        title: portfolioForm.title,
        domain: portfolioForm.domain,
        metric: portfolioForm.metric || 'Production Ready',
        projectCost: portfolioForm.projectCost || '',
        image: portfolioForm.image || '/images/portfolio-ai.jpg',
        summary: portfolioForm.summary,
        stack: portfolioForm.stackText.split(',').map((s) => s.trim()).filter(Boolean),
        liveUrl: portfolioForm.liveUrl || '',
      };

      if (editingPortfolioId) {
        const res = await api.patch(`/portfolio/${editingPortfolioId}`, payload);
        setPortfolios((prev) => prev.map((p) => (p._id === editingPortfolioId ? res.data : p)));
        addToast(`Updated portfolio "${res.data.title}"`);
      } else {
        const res = await api.post('/portfolio', {
          ...payload,
          active: true,
          order: portfolios.length + 1,
        });
        setPortfolios((prev) => [...prev, res.data]);
        addToast(`Published portfolio "${res.data.title}"`);
      }
      setPortfolioModalOpen(false);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save portfolio item', 'error');
    } finally {
      setSavingPortfolio(false);
    }
  };

  const togglePortfolioActive = async (item) => {
    try {
      const res = await api.patch(`/portfolio/${item._id}`, { active: !item.active });
      setPortfolios((prev) => prev.map((p) => (p._id === item._id ? res.data : p)));
      addToast(res.data.active ? `"${item.title}" is now live` : `"${item.title}" hidden`);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to toggle portfolio item', 'error');
    }
  };

  const deletePortfolio = async (id) => {
    if (!window.confirm('Delete this portfolio project from the website? This cannot be undone.')) return;
    try {
      await api.delete(`/portfolio/${id}`);
      setPortfolios((prev) => prev.filter((p) => p._id !== id));
      addToast('Portfolio item deleted');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete portfolio item', 'error');
    }
  };

  const kpis = overview?.kpis || {};
  const monthly = overview?.monthlyRevenue || [];
  const maxRev = Math.max(
    ...monthly.map((m) => Math.max(m.revenue || 0, m.profit || 0, m.developerCost || 0, m.pmCost || 0)),
    50000
  );
  const byCat = overview?.revenueByCategory || [];
  const maxCat = Math.max(...byCat.map((c) => c.value), 10000);
  const openTasksCount = tasks.filter((t) => t.status !== 'Done').length;

  const unreadMessages = messages.filter((m) => m.senderId !== currentUser?._id && m.status === 'Unread').length;
  const pendingReviews = deliverables.filter((d) => d.stage === 'Pending Executive Review').length;

  return (
    <AdminLayout
      title={isFr ? 'Commande Co-Fondateur & Ingénierie' : 'Co-Founder & Engineering Command'}
      subtitle={
        isFr
          ? 'Assignation des développeurs, revue des fichiers sources, devis, factures et messagerie'
          : 'Developer assignment, source file review, quotations, invoices & team instructions'
      }
      storageMode={overview?.storageMode || 'mongodb'}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onRefresh={() => loadAll(true)}
      refreshing={refreshing}
      tabs={[
        { id: 'overview', label: t('tab_cf_overview'), icon: Compass },
        { id: 'delivery', label: t('tab_cf_delivery'), icon: Briefcase, badge: projects.length },
        {
          id: 'deliverables',
          label: t('tab_deliverables'),
          icon: FileArchive,
          badge: pendingReviews > 0 ? pendingReviews : deliverables.length,
        },
        { id: 'invoices', label: t('tab_pm_invoices'), icon: FileText, badge: invoices.length },
        {
          id: 'instructions',
          label: t('tab_instructions'),
          icon: MessageSquare,
          badge: unreadMessages > 0 ? unreadMessages : messages.length,
        },
        { id: 'portfolio', label: t('tab_cf_portfolio'), icon: FolderKanban, badge: portfolios.length },
        { id: 'services', label: t('tab_cf_services'), icon: Layers, badge: services.length },
        { id: 'team', label: t('tab_cf_team'), icon: Users, badge: users.length },
        { id: 'photos', label: t('tab_photos'), icon: Camera, badge: users.length },
      ]}
      headerActions={
        activeTab === 'services' ? (
          <button
            onClick={openCreateService}
            className="btn-3d-pink-orange flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            Add Service
          </button>
        ) : activeTab === 'portfolio' ? (
          <button
            onClick={openCreatePortfolio}
            className="btn-3d-pink-orange flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            Add Portfolio Item
          </button>
        ) : activeTab === 'team' ? (
          <button
            onClick={openCreateUser}
            className="btn-3d-pink-orange flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
          >
            <UserPlus className="w-4 h-4" />
            Onboard Member
          </button>
        ) : null
      }
    >
      {/* Co-Founder KPI Strip */}
      <div className="grid grid-cols-2 gap-3 mb-6 sm:gap-4 lg:grid-cols-4">
        {[
          {
            label: 'Active Pipeline Value',
            value: `$${Number(kpis.totalBudget || 0).toLocaleString()}`,
            icon: DollarSign,
            color: '#f472b6',
          },
          {
            label: 'Active Builds / Open Tasks',
            value: `${kpis.activeProjects || 0} / ${openTasksCount}`,
            icon: CheckSquare,
            color: '#fb923c',
          },
          {
            label: 'Inbound Client Leads',
            value: `${leads.length} (${kpis.newLeads || 0} New)`,
            icon: Inbox,
            color: '#ec4899',
          },
          {
            label: 'Engineering & PM Roster',
            value: `${kpis.activeTeam || users.length} Active`,
            icon: Shield,
            color: '#f97316',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="clean-admin-card rounded-2xl p-3.5 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-pink-100/85">{kpi.label}</span>
                <div
                  className="flex items-center justify-center rounded-lg h-7 w-7 shrink-0 sm:h-8 sm:w-8"
                  style={{ background: `${kpi.color}24` }}
                >
                  <Icon className="w-4 h-4" style={{ color: kpi.color }} />
                </div>
              </div>
              <div className="mt-2 text-xl font-bold text-white break-words text-3d-admin font-display sm:text-3xl">
                {kpi.value}
              </div>
            </div>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64 text-sm font-medium text-pink-100">
          <Loader2 className="w-5 h-5 mr-2 text-pink-400 animate-spin" />
          Loading Co-Founder command suite...
        </div>
      ) : (
        <>
          {/* TAB 1: COMMAND OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="p-6 clean-admin-card rounded-3xl lg:col-span-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white text-3d-admin font-display">
                      Pipeline by Service Domain
                    </h3>
                    <p className="text-xs text-pink-100/80">Live engineering contract allocation</p>
                  </div>
                  <span className="px-3 py-1 font-mono text-xs font-semibold text-orange-200 rounded-full bg-gradient-to-r from-pink-500/25 to-orange-500/25 ring-1 ring-orange-400/40">
                    {projects.length} Contracts
                  </span>
                </div>

                <div className="mt-6 space-y-4">
                  {byCat.length > 0 ? (
                    byCat.map((item) => {
                      const pct = Math.round((item.value / maxCat) * 100);
                      return (
                        <div key={item.category}>
                          <div className="flex justify-between mb-1 text-xs">
                            <span className="font-semibold text-white">{item.category}</span>
                            <span className="font-mono font-semibold text-orange-200">
                              ${Number(item.value).toLocaleString()}
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-[#120710]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-pink-500 via-rose-500 to-orange-400"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-6 text-xs text-center border border-dashed rounded-2xl border-pink-500/30 text-pink-100/80">
                      No active contract pipeline yet. Convert a lead or launch a project in Delivery & Leads.
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 clean-admin-card rounded-3xl lg:col-span-6">
                <h3 className="text-lg font-bold text-white text-3d-admin font-display">
                  Studio Operations Snapshot
                </h3>
                <p className="text-xs text-pink-100/80">Real-time health across CMS & Sprint execution</p>

                <div className="grid gap-3 mt-5 sm:grid-cols-2">
                  <div className="rounded-2xl border border-pink-500/25 bg-[#140811] p-4">
                    <div className="font-mono text-[11px] uppercase text-pink-200">Live Website Services</div>
                    <div className="mt-1 text-2xl font-bold text-white font-display">
                      {services.filter((s) => s.active).length} / {services.length}
                    </div>
                    <div className="mt-1 text-xs text-orange-200">Synced directly to homepage</div>
                  </div>
                  <div className="rounded-2xl border border-pink-500/25 bg-[#140811] p-4">
                    <div className="font-mono text-[11px] uppercase text-pink-200">Live Portfolio Works</div>
                    <div className="mt-1 text-2xl font-bold text-white font-display">
                      {portfolios.filter((p) => p.active).length} / {portfolios.length}
                    </div>
                    <div className="mt-1 text-xs text-orange-200">Category tabs auto-grouped</div>
                  </div>
                  <div className="rounded-2xl border border-pink-500/25 bg-[#140811] p-4">
                    <div className="font-mono text-[11px] uppercase text-pink-200">Logged Sprint Hours</div>
                    <div className="mt-1 text-2xl font-bold text-white font-display">
                      {kpis.totalLoggedHours || 0}h
                    </div>
                    <div className="mt-1 text-xs text-orange-200">
                      {kpis.completedTasks || 0} / {tasks.length} tasks shipped
                    </div>
                  </div>
                  <div className="rounded-2xl border border-pink-500/25 bg-[#140811] p-4">
                    <div className="font-mono text-[11px] uppercase text-pink-200">Collected Revenue / Net Profit</div>
                    <div className="mt-1 text-xl font-bold text-white font-display">
                      ${Number(kpis.totalCollected || 0).toLocaleString()} <span className="text-amber-300">/ ${Number(kpis.netProfit || 0).toLocaleString()}</span>
                    </div>
                    <div className="mt-1 text-xs text-orange-200">
                      Dev Cost: ${Number(kpis.totalDeveloperCost || 0).toLocaleString()} • PM Cost: ${Number(kpis.totalPmCost || 0).toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 clean-admin-card rounded-3xl lg:col-span-12">
                <h3 className="text-lg font-bold text-white text-3d-admin font-display">
                  Live Studio Activity & Audit Feed
                </h3>
                <div className="grid gap-3 mt-4 md:grid-cols-2 lg:grid-cols-3">
                  {(overview?.activities || []).length > 0 ? (
                    (overview?.activities || []).map((act) => (
                      <div
                        key={act._id}
                        className="rounded-2xl border border-pink-500/25 bg-[#140811] p-4 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">{act.actorName}</span>
                          <span className="rounded-md bg-[#281020] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-orange-200">
                            {act.actorRole}
                          </span>
                        </div>
                        <div className="mt-1.5 font-semibold text-pink-300">{act.action}</div>
                        <div className="mt-0.5 text-white/90">{act.entityTitle}</div>
                        {act.details && (
                          <div className="mt-1 text-[11px] text-pink-100/75">{act.details}</div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-xs text-center border border-dashed col-span-full rounded-2xl border-pink-500/25 text-pink-100/80">
                      No recent activity logged yet.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ASSIGN DEVELOPERS, DEALS & QUOTATIONS */}
          {activeTab === 'delivery' && (
            <ExecutiveAssignmentView
              projects={projects}
              tasks={tasks}
              leads={leads}
              team={users}
              onProjectCreated={(newProj) => setProjects((prev) => [newProj, ...prev])}
              onProjectUpdated={(updated) =>
                setProjects((prev) => prev.map((p) => (p._id === updated._id ? updated : p)))
              }
              onProjectDeleted={(id) => {
                setProjects((prev) => prev.filter((p) => p._id !== id));
                setTasks((prev) => prev.filter((tk) => tk.projectId !== id));
              }}
              onTaskCreated={(newTask) => setTasks((prev) => [newTask, ...prev])}
              onTaskUpdated={(updated) =>
                setTasks((prev) => prev.map((tk) => (tk._id === updated._id ? updated : tk)))
              }
              onTaskDeleted={(id) => setTasks((prev) => prev.filter((tk) => tk._id !== id))}
              onLeadUpdated={(updated) =>
                setLeads((prev) => prev.map((l) => (l._id === updated._id ? updated : l)))
              }
              onLeadDeleted={(id) => setLeads((prev) => prev.filter((l) => l._id !== id))}
            />
          )}

          {/* TAB 2B: SOURCE FILE REVIEWS */}
          {activeTab === 'deliverables' && (
            <SourceFileReviewView
              deliverables={deliverables}
              onDeliverableUpdated={(updated) =>
                setDeliverables((prev) => prev.map((d) => (d._id === updated._id ? updated : d)))
              }
              onDeliverableDeleted={(id) =>
                setDeliverables((prev) => prev.filter((d) => d._id !== id))
              }
            />
          )}

          {/* TAB 2C: INVOICES & BANK */}
          {activeTab === 'invoices' && (
            <InvoicesBankView
              invoices={invoices}
              bankDetails={bankDetails}
              team={users}
              projects={projects}
              tasks={tasks}
              onInvoiceCreated={(created) =>
                setInvoices((prev) => [created, ...prev])
              }
              onInvoiceUpdated={(updated) =>
                setInvoices((prev) => prev.map((inv) => (inv._id === updated._id ? updated : inv)))
              }
              onInvoiceDeleted={(id) =>
                setInvoices((prev) => prev.filter((inv) => inv._id !== id))
              }
              onBankUpdated={setBankDetails}
            />
          )}

          {/* TAB 2D: INSTRUCTIONS & MESSAGES */}
          {activeTab === 'instructions' && (
            <InstructionsHub
              messages={messages}
              projects={projects}
              team={users}
              onMessageCreated={(msg) => setMessages((prev) => [msg, ...prev])}
              onMessageUpdated={(updated) =>
                setMessages((prev) => prev.map((m) => (m._id === updated._id ? updated : m)))
              }
              onMessageDeleted={(id) =>
                setMessages((prev) => prev.filter((m) => m._id !== id))
              }
            />
          )}

          {/* TAB 3: PORTFOLIO CMS */}
          {activeTab === 'portfolio' && (
            <div className="grid gap-5 md:grid-cols-2">
              {portfolios.map((item) => (
                <div key={item._id} className="overflow-hidden clean-admin-card rounded-2xl">
                  <div className="relative w-full h-40 overflow-hidden border-b border-pink-500/25">
                    <img
                      src={item.image || '/images/portfolio-ai.jpg'}
                      alt={item.title}
                      className="object-cover w-full h-full"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#140811] via-[#140811]/45 to-transparent" />
                    <div className="absolute top-3 right-3 flex items-center gap-1.5">
                      <button
                        onClick={() => openEditPortfolio(item)}
                        className="rounded-lg bg-[#140811]/90 p-1.5 text-orange-300 hover:bg-gradient-to-r hover:from-pink-500 hover:to-orange-500 hover:text-white"
                        title="Edit Portfolio Item"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => deletePortfolio(item._id)}
                        className="rounded-lg bg-[#140811]/90 p-1.5 text-rose-300 hover:bg-rose-500 hover:text-white"
                        title="Delete Portfolio Item"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="absolute bottom-3 left-4 font-mono text-[11px] font-bold text-orange-200">
                      {item.domain} • {item.metric}
                      {item.projectCost ? ` • Cost: ${item.projectCost}` : ''}
                    </div>
                  </div>
                  <div className="p-5">
                    <h3 className="text-lg font-bold text-white text-3d-admin font-display">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-pink-100/90">{item.summary}</p>
                    <div className="flex items-center justify-between pt-3 mt-4 border-t border-pink-500/15">
                      <div className="flex flex-wrap gap-1.5">
                        {(item.stack || []).slice(0, 4).map((tech) => (
                          <span
                            key={tech}
                            className="rounded-md bg-[#120710] px-2 py-0.5 font-mono text-[10px] font-medium text-pink-100"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                      <button
                        onClick={() => togglePortfolioActive(item)}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                          item.active
                            ? 'bg-gradient-to-r from-pink-500/25 to-orange-500/25 text-orange-100 ring-1 ring-orange-400/45'
                            : 'bg-[#120710] text-pink-200/75'
                        }`}
                      >
                        {item.active ? 'Live on Site' : 'Hidden'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 4: SERVICES CMS */}
          {activeTab === 'services' && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {services.map((srv) => (
                <div key={srv._id} className="flex flex-col justify-between overflow-hidden clean-admin-card rounded-2xl">
                  <div>
                    <div className="relative h-32 w-full overflow-hidden border-b border-pink-500/20 bg-[#140811]">
                      <img
                        src={getServiceImage(srv)}
                        alt={srv.title}
                        className="object-cover w-full h-full"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#140811] via-[#140811]/30 to-transparent" />
                      <div className="absolute top-2.5 right-2.5 flex items-center gap-1">
                        <button
                          onClick={() => openEditService(srv)}
                          className="rounded-lg bg-[#140811]/90 p-1.5 text-orange-300 hover:bg-gradient-to-r hover:from-pink-500 hover:to-orange-500 hover:text-white"
                          title="Edit Service & Cover Picture"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => deleteService(srv._id)}
                          className="rounded-lg bg-[#140811]/90 p-1.5 text-rose-300 hover:bg-rose-500 hover:text-white"
                          title="Delete Service"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div
                        className="absolute bottom-2.5 left-3 flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#140811]/90 backdrop-blur-sm"
                      >
                        <ServiceIcon
                          name={srv.icon}
                          className="h-4.5 w-4.5"
                          style={{ color: srv.accentColor }}
                        />
                      </div>
                    </div>

                    <div className="p-5 pb-0">
                      <div className="text-base font-bold text-white text-3d-admin font-display">
                        {srv.title}
                      </div>
                      <div className="font-mono text-[10px] font-medium text-pink-100/85">
                        ${Number(srv.startingPrice).toLocaleString()} • {srv.timeline}
                      </div>
                      <p className="mt-2.5 text-xs text-pink-100/90">{srv.tagline}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-pink-500/15 px-5 py-3.5">
                    <span className="text-[11px] font-medium text-pink-100/80">{srv.category}</span>
                    <button
                      onClick={() => toggleServiceActive(srv)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        srv.active
                          ? 'bg-gradient-to-r from-pink-500/25 to-orange-500/25 text-orange-100 ring-1 ring-orange-400/45'
                          : 'bg-[#120710] text-pink-200/75'
                      }`}
                    >
                      {srv.active ? 'Live on Site' : 'Hidden'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB 5: TEAM & ROLES */}
          {activeTab === 'team' && (
            <div className="overflow-x-auto clean-admin-card rounded-2xl">
              <table className="w-full text-xs text-left team-table">
                <thead className="border-b border-pink-500/25 bg-[#140811] text-[11px] uppercase tracking-wider text-pink-100/85">
                  <tr>
                    <th className="px-5 py-3.5">Member</th>
                    <th className="px-5 py-3.5">Specialty</th>
                    <th className="px-5 py-3.5">Admin Panel Role</th>
                    <th className="px-5 py-3.5">Rate ($/hr)</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-pink-500/15">
                  {users.map((u) => {
                    const isSelf = u._id === currentUser?._id;
                    const lockedOwner = isOwnerUser(u) && currentUser?.role !== 'owner';
                    return (
                      <tr key={u._id} className="hover:bg-pink-500/10">
                        <td data-label="member" className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-pink-400/60 bg-[#120710]">
                              {u.photoUrl ? (
                                <img src={u.photoUrl} alt={u.name} className="object-cover w-full h-full" />
                              ) : (
                                <div
                                  className="flex items-center justify-center w-full h-full text-xs font-bold text-white"
                                  style={{ background: u.avatarColor || 'linear-gradient(135deg, #ec4899, #f97316)' }}
                                >
                                  {u.name?.charAt(0) || 'U'}
                                </div>
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-2 font-bold text-white">
                                <span>{u.name}</span>
                                {isSelf && (
                                  <span className="rounded-md bg-orange-500/25 px-1.5 py-0.5 font-mono text-[10px] text-orange-200">
                                    You
                                  </span>
                                )}
                              </div>
                              <div className="font-mono text-[11px] text-pink-100/80">{u.email}</div>
                              {u.phone && (
                                <div className="mt-0.5 flex items-center gap-1 font-mono text-[10px] text-orange-200">
                                  <Phone className="h-2.5 w-2.5" />
                                  {u.phone}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td data-label="Specialty" className="px-5 py-3.5 text-pink-100/90">{u.specialty}</td>
                        <td data-label="Role" className="px-5 py-3.5">
                          <select
                            disabled={isSelf || lockedOwner}
                            value={u.role}
                            onChange={(e) =>
                              updateUser(u._id, { role: e.target.value }, `Role updated for ${u.name}`)
                            }
                            className="rounded-lg border border-pink-500/30 bg-[#120710] px-2.5 py-1 text-xs font-medium text-white outline-none disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            <option value="developer">Developer Team</option>
                            <option value="pm">Project Manager</option>
                            <option value="cofounder">Co-Founder</option>
                            {u.role === 'owner' && <option value="owner">Owner / Founder</option>}
                          </select>
                        </td>
                        <td data-label="Rate" className="px-5 py-3.5 font-mono font-semibold text-orange-200">${u.hourlyRate}</td>
                        <td data-label="Status" className="px-5 py-3.5">
                          <button
                            disabled={isSelf || lockedOwner}
                            onClick={() =>
                              updateUser(
                                u._id,
                                { status: u.status === 'active' ? 'inactive' : 'active' },
                                `${u.name} marked ${u.status === 'active' ? 'inactive' : 'active'}`
                              )
                            }
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${
                              u.status === 'active'
                                ? 'bg-orange-500/20 text-orange-200 ring-1 ring-orange-400/40'
                                : 'bg-rose-500/20 text-rose-200'
                            }`}
                          >
                            {u.status}
                          </button>
                        </td>
                        <td data-label="actions" className="px-5 py-3.5 text-right">
                          {lockedOwner ? (
                            <span className="font-mono text-[10px] text-pink-200/75">Owner Protected</span>
                          ) : (
                            <div className="inline-flex items-center gap-1">
                              <button
                                onClick={() => openEditUser(u)}
                                className="inline-flex items-center gap-1 rounded-lg border border-pink-500/30 bg-[#140811] px-2.5 py-1 text-[11px] font-semibold text-pink-100 hover:border-orange-400 hover:text-orange-200"
                              >
                                <Camera className="h-3.5 w-3.5" />
                                Photo / Edit
                              </button>
                              {!isSelf && (
                                <button
                                  onClick={() => deleteUser(u._id)}
                                  className="rounded-lg p-1.5 text-pink-200 hover:bg-rose-500/20 hover:text-rose-200"
                                  title="Remove Member"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 6: TEAM & PHOTOS */}
          {activeTab === 'photos' && (
            <TeamPhotosView
              team={users}
              onMemberUpdated={(updated) =>
                setUsers((prev) => prev.map((m) => (m._id === updated._id ? updated : m)))
              }
              onMemberDeleted={(id) =>
                setUsers((prev) => prev.filter((m) => m._id !== id))
              }
            />
          )}
        </>
      )}

      {/* CREATE / EDIT USER MODAL */}
      {userModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setUserModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white text-3d-admin font-display">
                {editingUserId ? 'Edit Team Member' : 'Onboard Team Member'}
              </h3>
              <button onClick={() => setUserModalOpen(false)} className="text-pink-200 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveUser} className="mt-4 space-y-3">
              <PhotoUploader
                value={userForm.photoUrl}
                onChange={(val) => setUserForm({ ...userForm, photoUrl: val })}
                name={userForm.name}
                label="Member Picture (Developer / PM / Co-Founder)"
              />
              <input
                required
                placeholder="Full Name *"
                value={userForm.name}
                onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  type="email"
                  placeholder="Gmail / Email (Optional)"
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
                <input
                  type="text"
                  placeholder="Phone Number (Optional)"
                  value={userForm.phone}
                  onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })}
                  className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
              <input
                required={!editingUserId}
                type="password"
                placeholder={editingUserId ? 'New Password (leave blank to keep)' : 'Initial Password'}
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
                >
                  <option value="developer">Developer Team</option>
                  <option value="pm">Project Manager</option>
                  <option value="cofounder">Co-Founder</option>
                </select>
                <input
                  type="number"
                  placeholder="Hourly Rate"
                  value={userForm.hourlyRate}
                  onChange={(e) => setUserForm({ ...userForm, hourlyRate: Number(e.target.value) })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
              <input
                placeholder="Title (e.g. Lead AI Engineer)"
                value={userForm.title}
                onChange={(e) => setUserForm({ ...userForm, title: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
              />
              <input
                placeholder="Specialty (e.g. AutoCAD, Trading Bots, AI)"
                value={userForm.specialty}
                onChange={(e) => setUserForm({ ...userForm, specialty: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
              />
              <button
                disabled={savingUser}
                type="submit"
                className="flex items-center justify-center w-full gap-2 py-3 text-sm font-bold btn-3d-pink-orange rounded-xl disabled:opacity-60"
              >
                {savingUser && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingUserId ? 'Save Changes' : 'Create Account'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT SERVICE MODAL */}
      {serviceModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setServiceModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white text-3d-admin font-display">
                {editingServiceId ? 'Edit Agency Service' : 'Add Live Agency Service'}
              </h3>
              <button onClick={() => setServiceModalOpen(false)} className="text-pink-200 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveService} className="mt-4 space-y-3">
              <PhotoUploader
                value={serviceForm.image}
                onChange={(val) => setServiceForm({ ...serviceForm, image: val })}
                name={serviceForm.title || 'Service'}
                label="Service Cover Picture (Upload or URL)"
              />
              <input
                required
                placeholder="Service Title"
                value={serviceForm.title}
                onChange={(e) => setServiceForm({ ...serviceForm, title: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Category"
                  value={serviceForm.category}
                  onChange={(e) => setServiceForm({ ...serviceForm, category: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
                />
                <input
                  type="number"
                  placeholder="Starting Price ($)"
                  value={serviceForm.startingPrice}
                  onChange={(e) => setServiceForm({ ...serviceForm, startingPrice: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={serviceForm.icon}
                  onChange={(e) => setServiceForm({ ...serviceForm, icon: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
                >
                  {ICON_OPTIONS.map((ic) => (
                    <option key={ic} value={ic}>
                      Icon: {ic}
                    </option>
                  ))}
                </select>
                <input
                  placeholder="Timeline (e.g. 2-4 Weeks)"
                  value={serviceForm.timeline}
                  onChange={(e) => setServiceForm({ ...serviceForm, timeline: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
              <input
                required
                placeholder="One-line Tagline"
                value={serviceForm.tagline}
                onChange={(e) => setServiceForm({ ...serviceForm, tagline: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <textarea
                rows={2}
                placeholder="Full description..."
                value={serviceForm.description}
                onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <input
                placeholder="Deliverables (comma separated)"
                value={serviceForm.deliverablesText}
                onChange={(e) => setServiceForm({ ...serviceForm, deliverablesText: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <input
                placeholder="Tech Stack (comma separated)"
                value={serviceForm.techStackText}
                onChange={(e) => setServiceForm({ ...serviceForm, techStackText: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <button
                disabled={savingService}
                type="submit"
                className="flex items-center justify-center w-full gap-2 py-3 text-sm font-bold btn-3d-pink-orange rounded-xl disabled:opacity-60"
              >
                {savingService && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingServiceId ? 'Save Service Changes' : 'Publish Service to Website'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* CREATE / EDIT PORTFOLIO MODAL */}
      {portfolioModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setPortfolioModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white text-3d-admin font-display">
                {editingPortfolioId ? 'Edit Portfolio Card' : 'Add Custom Portfolio Item'}
              </h3>
              <button
                onClick={() => setPortfolioModalOpen(false)}
                className="text-pink-200 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={savePortfolio} className="mt-4 space-y-3">
              <PhotoUploader
                value={portfolioForm.image}
                onChange={(val) => setPortfolioForm({ ...portfolioForm, image: val })}
                name={portfolioForm.title || 'Portfolio'}
                label="Portfolio Card Background Picture (Upload or URL)"
              />
              <input
                required
                placeholder="Project Title *"
                value={portfolioForm.title}
                onChange={(e) => setPortfolioForm({ ...portfolioForm, title: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-1">
                  <input
                    required
                    list="cofounder-portfolio-categories"
                    placeholder="Category *"
                    value={portfolioForm.domain}
                    onChange={(e) => setPortfolioForm({ ...portfolioForm, domain: e.target.value })}
                    className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
                  />
                  <datalist id="cofounder-portfolio-categories">
                    {Array.from(
                      new Set([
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
                        ...services.map((s) => s.title),
                        ...portfolios.map((p) => p.domain),
                      ])
                    ).map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>
                <input
                  placeholder="Result / Metric Badge"
                  value={portfolioForm.metric}
                  onChange={(e) => setPortfolioForm({ ...portfolioForm, metric: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
                />
                <input
                  placeholder="Project Cost (e.g. $12,500)"
                  value={portfolioForm.projectCost}
                  onChange={(e) => setPortfolioForm({ ...portfolioForm, projectCost: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
                />
              </div>
              <textarea
                required
                rows={3}
                placeholder="Professional project summary *"
                value={portfolioForm.summary}
                onChange={(e) => setPortfolioForm({ ...portfolioForm, summary: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <input
                placeholder="Tech Stack (comma separated)"
                value={portfolioForm.stackText}
                onChange={(e) => setPortfolioForm({ ...portfolioForm, stackText: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <input
                placeholder="Live Project URL (optional)"
                value={portfolioForm.liveUrl}
                onChange={(e) => setPortfolioForm({ ...portfolioForm, liveUrl: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <button
                disabled={savingPortfolio}
                type="submit"
                className="flex items-center justify-center w-full gap-2 py-3 text-sm font-bold btn-3d-pink-orange rounded-xl disabled:opacity-60"
              >
                {savingPortfolio && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingPortfolioId ? 'Save Portfolio Changes' : 'Publish to Website Portfolio'}
              </button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}