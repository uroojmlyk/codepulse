import { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Camera,
  CheckCircle2,
  Crown,
  Edit3,
  FileArchive,
  FileText,
  Inbox,
  Loader2,
  MessageSquare,
  Plus,
  Rocket,
  Search,
  Send,
  Shield,
  Trash2,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLang } from '../context/LanguageContext';
import AdminLayout from '../components/AdminLayout';
import TeamPhotosView from '../components/TeamPhotosView';
import InstructionsHub from '../components/InstructionsHub';
import InvoicesBankView from '../components/InvoicesBankView';
import { SlipViewerButton } from '../components/SlipAttachment';

const PROJECT_STATUSES = ['Discovery', 'Deal Finalized', 'In Progress', 'Review', 'Completed', 'On Hold', 'Cancelled'];
const SERVICE_CATEGORIES = [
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

const EMPTY_PROJECT = {
  title: '',
  clientName: '',
  clientEmail: '',
  serviceCategory: 'AI Agents',
  status: 'Discovery',
  budget: 12000,
  pmBudget: 1500,
  paidAmount: 0,
  progress: 10,
  deadline: '2027-01-30',
  priority: 'High',
  summary: '',
  dealFinalized: false,
  handoffToRole: 'cofounder',
};

export default function ProjectManagerPanel() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const { t, lang } = useLang();
  const isFr = lang === 'fr';

  const [activeTab, setActiveTab] = useState('leads');
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [leads, setLeads] = useState([]);
  const [team, setTeam] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [mySlips, setMySlips] = useState([]);
  const [bankDetails, setBankDetails] = useState(null);
  const [messages, setMessages] = useState([]);
  const [storageMode, setStorageMode] = useState('mongodb');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');

  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState(null);
  const [projectForm, setProjectForm] = useState(EMPTY_PROJECT);
  const [savingProject, setSavingProject] = useState(false);

  const [pmNotes, setPmNotes] = useState({});
  const [handoffTargetByLead, setHandoffTargetByLead] = useState({});

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [pRes, tRes, lRes, uRes, oRes, dRes, invRes, bankRes, mRes, slipRes] = await Promise.all([
        api.get('/projects'),
        api.get('/tasks'),
        api.get('/leads'),
        api.get('/auth/team'),
        api.get('/admin/overview'),
        api.get('/deliverables'),
        api.get('/invoices'),
        api.get('/invoices/bank-details'),
        api.get('/messages'),
        api.get('/invoices/my-slips'),
      ]);
      setProjects(pRes.data);
      setTasks(tRes.data || []);
      setLeads(lRes.data);
      setTeam(uRes.data);
      setStorageMode(oRes.data.storageMode);
      setDeliverables(dRes.data);
      setInvoices(invRes.data);
      setBankDetails(bankRes.data);
      setMessages(mRes.data);
      setMySlips(slipRes.data || []);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load PM data', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const devs = team.filter((u) => u.role === 'developer');
  const userMap = Object.fromEntries(team.map((u) => [u._id, u]));

  const openCreateProject = () => {
    setEditingProjectId(null);
    setProjectForm(EMPTY_PROJECT);
    setProjectModalOpen(true);
  };

  const openEditProject = (proj) => {
    setEditingProjectId(proj._id);
    setProjectForm({
      title: proj.title || '',
      clientName: proj.clientName || '',
      clientEmail: proj.clientEmail || '',
      serviceCategory: proj.serviceCategory || 'AI Agents',
      status: proj.status || 'Discovery',
      budget: proj.budget ?? 10000,
      pmBudget: proj.pmBudget ?? 0,
      paidAmount: proj.paidAmount ?? 0,
      progress: proj.progress ?? 0,
      deadline: proj.deadline || '2027-01-30',
      priority: proj.priority || 'High',
      pmId: proj.pmId || '',
      summary: proj.summary || '',
      dealFinalized: Boolean(proj.dealFinalized),
      handoffToRole: proj.handoffToRole || 'cofounder',
    });
    setProjectModalOpen(true);
  };

  const saveProject = async (e) => {
    e.preventDefault();
    setSavingProject(true);
    try {
      if (editingProjectId) {
        const res = await api.patch(`/projects/${editingProjectId}`, projectForm);
        setProjects((prev) => prev.map((p) => (p._id === editingProjectId ? res.data : p)));
        addToast('Project deal updated');
      } else {
        const res = await api.post('/projects', projectForm);
        setProjects((prev) => [res.data, ...prev]);
        addToast('Project intake created');
      }
      setProjectModalOpen(false);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save project', 'error');
    } finally {
      setSavingProject(false);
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

  const deleteProject = async (id) => {
    if (!window.confirm('Delete this project and all of its tasks? This cannot be undone.')) return;
    try {
      await api.delete(`/projects/${id}`);
      setProjects((prev) => prev.filter((p) => p._id !== id));
      addToast('Project deleted');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete project', 'error');
    }
  };

  const handoffProject = async (projectId, targetRole) => {
    try {
      const res = await api.post(`/projects/${projectId}/handoff`, { handoffToRole: targetRole });
      setProjects((prev) => prev.map((p) => (p._id === projectId ? res.data : p)));
      addToast(
        `Deal finalized & sent to ${targetRole === 'owner' ? 'Owner / Founder' : 'Co-Founder'} for developer assignment!`
      );
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to hand off project', 'error');
    }
  };

  // Step 1 -> 2: PM reviews lead and forwards to Founder for complete quotation
  const sendLeadToFounder = async (leadId) => {
    try {
      const res = await api.post(`/leads/${leadId}/send-to-founder`, {
        pmReviewNotes: pmNotes[leadId] || '',
      });
      setLeads((prev) => prev.map((l) => (l._id === leadId ? res.data : l)));
      addToast('Client inquiry sent to Founder for budget & timeline quotation!');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to forward inquiry', 'error');
    }
  };

  // Step 3 -> 4: PM sends Founder's quotation to the Client
  const sendQuotationToClient = async (leadId) => {
    try {
      const res = await api.post(`/leads/${leadId}/send-to-client`, {});
      setLeads((prev) => prev.map((l) => (l._id === leadId ? res.data : l)));
      addToast('Approved quotation (budget & timeline) sent to Client!');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to send quotation to client', 'error');
    }
  };

  // Finalize deal & send to Co-Founder / Founder to assign relevant Developer
  const finalizeDealAndHandoff = async (leadId) => {
    const handoffToRole = handoffTargetByLead[leadId] || 'cofounder';
    try {
      const res = await api.post(`/leads/${leadId}/convert`, { handoffToRole });
      setLeads((prev) => prev.map((l) => (l._id === leadId ? res.data.lead : l)));
      setProjects((prev) => [res.data.project, ...prev]);
      addToast(
        `Deal finalized & sent to ${handoffToRole === 'owner' ? 'Founder' : 'Co-Founder'} to assign Developer!`
      );
      setActiveTab('projects');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to finalize deal', 'error');
    }
  };

  // PM sends executive-approved source file to Client
  const sendDeliverableToClient = async (delId) => {
    try {
      const res = await api.post(`/deliverables/${delId}/send-to-client`, {});
      setDeliverables((prev) => prev.map((d) => (d._id === delId ? res.data : d)));
      addToast('Source file delivered to Client Portal!');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to deliver source file', 'error');
    }
  };

  const q = search.toLowerCase().trim();
  const filteredProjects = q
    ? projects.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.clientName.toLowerCase().includes(q) ||
          p.serviceCategory.toLowerCase().includes(q)
      )
    : projects;

  const filteredLeads = q
    ? leads.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          (l.company || '').toLowerCase().includes(q) ||
          l.serviceInterest.toLowerCase().includes(q)
      )
    : leads;

  const unreadMessages = messages.filter((m) => m.senderId !== user?._id && m.status === 'Unread').length;
  const readyDeliverables = deliverables.filter((d) => d.stage === 'Approved for PM').length;

  return (
    <AdminLayout
      title={isFr ? 'Commande Chef de Projet' : 'Project Manager Command'}
      subtitle={
        isFr
          ? 'Réception des demandes clients, transfert vers Fondateur, envoi des devis & fichiers sources'
          : 'Client inquiry intake, Founder quotation handoff, finalized deal routing & client delivery'
      }
      storageMode={storageMode}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onRefresh={() => loadData(true)}
      refreshing={refreshing}
      tabs={[
        { id: 'leads', label: t('tab_pm_leads'), icon: Inbox, badge: leads.length },
        { id: 'projects', label: t('tab_pm_projects'), icon: Briefcase, badge: projects.length },
        {
          id: 'deliverables',
          label: t('tab_deliverables'),
          icon: FileArchive,
          badge: readyDeliverables > 0 ? readyDeliverables : deliverables.length,
        },
        { id: 'invoices', label: t('tab_pm_invoices'), icon: FileText, badge: invoices.length },
        { id: 'myslips', label: 'My PM Slips', icon: Wallet, badge: mySlips.length },
        {
          id: 'instructions',
          label: t('tab_instructions'),
          icon: MessageSquare,
          badge: unreadMessages > 0 ? unreadMessages : messages.length,
        },
        { id: 'photos', label: t('tab_photos'), icon: Camera, badge: team.length },
      ]}
      headerActions={
        <button
          onClick={openCreateProject}
          className="btn-3d-pink-orange flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          {isFr ? 'Nouveau Contrat' : 'New Deal Intake'}
        </button>
      }
    >
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 mb-6 sm:gap-4 lg:grid-cols-4">
        {[
          {
            label: isFr ? 'Nouvelles Demandes' : 'Client Inquiries (PM Review)',
            value: leads.filter((l) => l.workflowStage === 'PM Review' || l.status === 'New').length,
            icon: Inbox,
            color: '#f472b6',
          },
          {
            label: isFr ? 'Devis Prêts du Fondateur' : 'Quotes Ready from Founder',
            value: leads.filter((l) => l.workflowStage === 'Quote Ready for PM').length,
            icon: Crown,
            color: '#fb923c',
          },
          {
            label: isFr ? 'Contrats Actifs' : 'Project Deals',
            value: projects.length,
            icon: Briefcase,
            color: '#ec4899',
          },
          {
            label: isFr ? 'Fichiers Approuvés à Envoyer' : 'Approved Source Files',
            value: readyDeliverables,
            icon: FileArchive,
            color: '#f97316',
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="clean-admin-card rounded-2xl p-3.5 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-pink-100/90">{kpi.label}</span>
                <div
                  className="flex items-center justify-center rounded-lg h-7 w-7 shrink-0 sm:h-8 sm:w-8"
                  style={{ background: `${kpi.color}24` }}
                >
                  <Icon className="w-4 h-4" style={{ color: kpi.color }} />
                </div>
              </div>
              <div className="mt-2 text-xl font-bold text-white break-words text-3d-admin font-display sm:text-3xl">{kpi.value}</div>
            </div>
          );
        })}
      </div>

      {/* Search Bar */}
      {(activeTab === 'leads' || activeTab === 'projects') && (
        <div className="flex items-center justify-between gap-4 mb-5">
          <div className="relative w-full max-w-sm">
            <Search className="absolute top-2.5 left-3 h-4 w-4 text-pink-200/60" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${activeTab}...`}
              className="w-full rounded-xl border border-pink-500/25 bg-[#180a14] py-2 pr-3 pl-9 text-xs text-white outline-none focus:border-orange-400"
            />
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center h-64 text-sm text-pink-200/80">
          <Loader2 className="w-5 h-5 mr-2 text-pink-400 animate-spin" />
          Loading project operations...
        </div>
      ) : (
        <>
          {/* CLIENT INQUIRIES & QUOTATION PIPELINE */}
          {activeTab === 'leads' && (
            <div className="space-y-4">
              {filteredLeads.length === 0 ? (
                <div className="p-8 text-xs text-center clean-admin-card rounded-2xl text-pink-100/80">
                  No client inquiries yet. Incoming website connections & project requests appear here automatically.
                </div>
              ) : (
                filteredLeads.map((lead) => {
                  const stage = lead.workflowStage || 'PM Review';
                  return (
                    <div key={lead._id} className="p-6 clean-admin-card rounded-2xl">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span className="text-lg font-bold text-white font-display">{lead.name}</span>
                            {lead.company && (
                              <span className="rounded-full border border-pink-500/30 bg-[#120710] px-2.5 py-0.5 text-[11px] text-pink-100">
                                {lead.company}
                              </span>
                            )}
                            <span className="rounded-full bg-orange-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-orange-200">
                              {lead.serviceInterest}
                            </span>
                            <span className="rounded-full border border-pink-400/45 bg-pink-500/20 px-3 py-0.5 font-mono text-[11px] font-bold text-white">
                              Stage: {stage}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-pink-100/80">
                            {lead.email} • Client Est. Budget: {lead.budgetRange} • Client Timeline: {lead.timeline}
                          </div>
                          <p className="max-w-3xl mt-3 text-sm text-pink-50">{lead.details}</p>

                          {/* Founder Quotation Box if Issued */}
                          {lead.quotedBudget > 0 && (
                            <div className="mt-4 rounded-2xl border border-orange-400/40 bg-[#1d0c18] p-4 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono font-bold text-orange-300 uppercase">
                                  Founder Approved Quotation
                                </span>
                                <span className="font-mono font-bold text-white">
                                  Budget: ${Number(lead.quotedBudget).toLocaleString()} • Timeline: {lead.quotedTimeline}
                                </span>
                              </div>
                              {lead.quotationDetails && (
                                <p className="mt-1.5 text-pink-100">{lead.quotationDetails}</p>
                              )}
                              {Array.isArray(lead.proposedMilestones) && lead.proposedMilestones.length > 0 && (
                                <div className="mt-2.5 space-y-1 border-t border-pink-500/20 pt-2">
                                  <div className="font-mono text-[10px] font-bold uppercase text-emerald-300">
                                    Agreed Client Milestones (Fiverr Schedule)
                                  </div>
                                  {lead.proposedMilestones.map((m, i) => (
                                    <div key={i} className="flex items-center justify-between rounded-lg bg-[#140811] px-2.5 py-1 text-[11px]">
                                      <span className="text-white">#{m.order || i + 1} {m.title}</span>
                                      <span className="font-mono font-bold text-emerald-300">
                                        ${Number(m.clientAmount || 0).toLocaleString()} {m.timeline ? `• ${m.timeline}` : ''}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Workflow Action Panel */}
                        <div className="w-full space-y-2.5 lg:w-72">
                          {stage === 'PM Review' && (
                            <>
                              <textarea
                                rows={2}
                                placeholder="PM review notes for Founder..."
                                value={pmNotes[lead._id] ?? lead.pmReviewNotes ?? ''}
                                onChange={(e) => setPmNotes((prev) => ({ ...prev, [lead._id]: e.target.value }))}
                                className="w-full rounded-xl border border-pink-500/30 bg-[#120710] px-3 py-2 text-xs text-white outline-none focus:border-orange-400"
                              />
                              <button
                                onClick={() => sendLeadToFounder(lead._id)}
                                className="btn-3d-pink-orange flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold"
                              >
                                <Crown className="h-3.5 w-3.5" />
                                Share Details to Set Milestones &amp; Quote
                              </button>
                            </>
                          )}

                          {stage === 'Pending Founder Quote' && (
                            <div className="rounded-xl border border-orange-400/35 bg-orange-500/15 px-3.5 py-2.5 text-center text-xs font-semibold text-orange-200">
                              Awaiting Founder Quotation (Budget & Timeline)
                            </div>
                          )}

                          {stage === 'Quote Ready for PM' && (
                            <button
                              onClick={() => sendQuotationToClient(lead._id)}
                              className="btn-3d-pink-orange flex w-full items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold"
                            >
                              <Send className="h-3.5 w-3.5" />
                              Send Quotation to Client
                            </button>
                          )}

                          {lead.status !== 'Converted' && (stage === 'Sent to Client' || stage === 'Quote Ready for PM') && (
                            <div className="space-y-2 rounded-xl border border-pink-500/25 bg-[#140811] p-3">
                              <div className="text-[11px] font-semibold text-pink-100">
                                When Deal is Final → Hand Off to:
                              </div>
                              <select
                                value={handoffTargetByLead[lead._id] || 'cofounder'}
                                onChange={(e) =>
                                  setHandoffTargetByLead((prev) => ({
                                    ...prev,
                                    [lead._id]: e.target.value,
                                  }))
                                }
                                className="w-full rounded-lg border border-pink-500/30 bg-[#10060d] px-2.5 py-1.5 text-xs text-white"
                              >
                                <option value="cofounder">Co-Founder (to assign Dev)</option>
                                <option value="owner">Owner / Founder (to assign Dev)</option>
                              </select>
                              <button
                                onClick={() => finalizeDealAndHandoff(lead._id)}
                                className="btn-3d-pink-orange flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold"
                              >
                                <Rocket className="h-3.5 w-3.5" />
                                Finalize Deal & Hand Off
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* PROJECT DEALS TAB (PM intakes & hands off to Co-Founder/Founder; cannot assign devs) */}
          {activeTab === 'projects' && (
            <div className="grid gap-5 md:grid-cols-2">
              {filteredProjects.map((p) => {
                const assignedNames = (p.assignedDevs || [])
                  .map((id) => userMap[id]?.name)
                  .filter(Boolean);
                return (
                  <div key={p._id} className="p-6 clean-admin-card rounded-2xl">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <span className="font-mono text-[11px] uppercase tracking-wider text-orange-300">
                          {p.serviceCategory}
                        </span>
                        <h3 className="mt-1 text-lg font-bold text-white font-display">{p.title}</h3>
                        <div className="text-xs text-pink-100/85">
                          {p.clientName} ({p.clientEmail || 'No email'}) • Original Budget ${Number(p.budget).toLocaleString()}
                          {Number(p.pmBudget) > 0 && ` • PM Budget $${Number(p.pmBudget).toLocaleString()}`}
                          {Number(p.developerBudget) > 0 && ` • Dev Cost $${Number(p.developerBudget).toLocaleString()}`}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={p.status}
                          onChange={(e) =>
                            quickUpdateProject(p._id, { status: e.target.value }, `Status set to ${e.target.value}`)
                          }
                          className="rounded-xl border border-pink-500/30 bg-[#120710] px-2.5 py-1.5 text-xs font-semibold text-white outline-none focus:border-orange-400"
                        >
                          {PROJECT_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                        <button
                          onClick={() => openEditProject(p)}
                          className="rounded-xl border border-pink-500/30 bg-[#120710] p-1.5 text-pink-200 hover:border-orange-400 hover:text-orange-200"
                          title="Edit Project Deal"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        {p.status !== 'Cancelled' && (
                          <button
                            onClick={() => quickUpdateProject(p._id, { status: 'Cancelled' }, 'Project cancelled')}
                            className="rounded-xl border border-amber-400/40 bg-amber-500/15 p-1.5 text-amber-200 hover:bg-amber-500/30"
                            title="Cancel Project"
                          >
                            <XCircle className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => deleteProject(p._id)}
                          className="rounded-xl border border-rose-500/40 bg-rose-500/15 p-1.5 text-rose-200 hover:bg-rose-500/30"
                          title="Delete Project"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-pink-100/90">{p.summary}</p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-pink-500/20 bg-[#140811] p-3 text-xs">
                      <div>
                        <span className="font-mono text-[10px] uppercase text-pink-200/80">Leadership Assignment Status:</span>
                        <div className="mt-0.5 font-semibold text-orange-200">
                          {p.handoffStatus || 'Intake'}
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-[10px] uppercase text-pink-200/80">Assigned Developers:</span>
                        <div className="mt-0.5 font-semibold text-white">
                          {assignedNames.length > 0 ? assignedNames.join(', ') : 'Pending Founder / Co-Founder'}
                        </div>
                      </div>
                    </div>

                    {(!p.dealFinalized || p.handoffStatus === 'Intake') && (
                      <div className="flex flex-wrap gap-2 mt-4">
                        <button
                          onClick={() => handoffProject(p._id, 'cofounder')}
                          className="btn-3d-pink-orange flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold"
                        >
                          <Shield className="h-3.5 w-3.5" />
                          Deal Final → Give to Co-Founder
                        </button>
                        <button
                          onClick={() => handoffProject(p._id, 'owner')}
                          className="btn-3d-pink-orange flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold"
                        >
                          <Crown className="h-3.5 w-3.5" />
                          Deal Final → Give to Founder
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* APPROVED SOURCE FILES TAB (PM sends approved source files to Client) */}
          {activeTab === 'deliverables' && (
            <div className="p-6 clean-admin-card rounded-2xl">
              <h3 className="mb-2 text-lg font-bold text-white text-3d-admin font-display">
                {isFr
                  ? `Fichiers Sources Approuvés par la Direction (${deliverables.length})`
                  : `Executive-Approved Source Files (${deliverables.length})`}
              </h3>
              <p className="mb-4 text-xs text-pink-100/85">
                Source files reviewed & approved by Owner or Co-Founder arrive here so you can deliver them directly to the client.
              </p>

              <div className="space-y-3">
                {deliverables.length === 0 ? (
                  <div className="p-6 text-xs text-center border border-dashed rounded-xl border-pink-500/25 text-pink-100/75">
                    No executive-approved source files ready for PM delivery yet.
                  </div>
                ) : (
                  deliverables.map((d) => (
                    <div
                      key={d._id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-pink-500/25 bg-[#140811] p-4 text-xs"
                    >
                      <div>
                        <div className="font-bold text-white">
                          {d.projectTitle} — {d.fileName}
                        </div>
                        <div className="mt-0.5 text-pink-100/85">
                          Client: {d.clientName} ({d.clientEmail || 'No email'}) • Developer: {d.submittedByName}
                        </div>
                        <div className="mt-1 font-mono text-[10px] text-orange-300">
                          Approved by: {d.reviewedByName} ({d.reviewedByRole}) • Stage: {d.stage}
                        </div>
                        {d.releaseNotes && <p className="mt-1.5 text-pink-100/90">{d.releaseNotes}</p>}
                      </div>

                      {d.stage === 'Approved for PM' ? (
                        <button
                          onClick={() => sendDeliverableToClient(d._id)}
                          className="btn-3d-pink-orange flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                        >
                          <Send className="h-3.5 w-3.5" />
                          Send Source File to Client
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 font-mono text-[11px] font-bold text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Sent to Client
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* INVOICES & BANK TAB */}
          {activeTab === 'invoices' && (
            <InvoicesBankView
              invoices={invoices}
              bankDetails={bankDetails}
              team={team}
              projects={projects}
              tasks={tasks}
              onInvoiceCreated={(created) =>
                setInvoices((prev) => [created, ...prev])
              }
              onInvoiceUpdated={(updated) =>
                setInvoices((prev) => prev.map((inv) => (inv._id === updated._id ? updated : inv)))
              }
              onBankUpdated={setBankDetails}
            />
          )}

          {/* MY PM PAYOUT SLIPS TAB */}
          {activeTab === 'myslips' && (
            <div className="p-6 clean-admin-card rounded-2xl">
              <h3 className="flex items-center gap-2 text-lg font-bold text-white text-3d-admin font-display">
                <Wallet className="w-5 h-5 text-emerald-300" />
                My Project Manager Payouts &amp; Payment Slips ({mySlips.length})
              </h3>
              <p className="mt-1 text-xs text-pink-100/85">
                Payouts and transfer slips sent directly to you by the Owner or Co-Founder.
              </p>
              <div className="grid gap-3 mt-4 md:grid-cols-2">
                {mySlips.length === 0 ? (
                  <div className="p-6 text-xs text-center border border-dashed col-span-full rounded-xl border-pink-500/25 text-pink-100/75">
                    No PM payout slips sent to you yet.
                  </div>
                ) : (
                  mySlips.map((sl) => (
                    <div key={sl._id} className="rounded-2xl border border-emerald-400/25 bg-[#140811] p-4 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-emerald-300">{sl.invoiceNumber}</span>
                        <span className="text-lg font-extrabold text-white font-display">
                          ${Number(sl.amount || 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-1 font-semibold text-white">{sl.projectTitle} — {sl.milestoneTitle}</div>
                      <div className="mt-1 text-[11px] text-pink-100/80">
                        {sl.paymentMethod} • Ref #{sl.paymentReference} • Sent by {sl.senderName}
                      </div>
                      {sl.slipData && (
                        <div className="mt-2.5">
                          <SlipViewerButton slipData={sl.slipData} slipFileName={sl.slipFileName} />
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* INSTRUCTIONS & MESSAGES TAB */}
          {activeTab === 'instructions' && (
            <InstructionsHub
              messages={messages}
              projects={projects}
              team={team}
              onMessageCreated={(msg) => setMessages((prev) => [msg, ...prev])}
              onMessageUpdated={(updated) =>
                setMessages((prev) => prev.map((m) => (m._id === updated._id ? updated : m)))
              }
            />
          )}

          {/* TEAM & PHOTOS TAB */}
          {activeTab === 'photos' && (
            <TeamPhotosView
              team={team}
              onMemberUpdated={(updated) =>
                setTeam((prev) => prev.map((m) => (m._id === updated._id ? updated : m)))
              }
            />
          )}
        </>
      )}

      {/* CREATE / EDIT PROJECT DEAL MODAL (No Developer Assignment here — PM hands off to Founder/Co-Founder) */}
      {projectModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setProjectModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white text-3d-admin font-display">
                {editingProjectId ? 'Edit Project Deal' : 'Take New Project Deal'}
              </h3>
              <button onClick={() => setProjectModalOpen(false)} className="text-pink-200 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveProject} className="mt-4 space-y-3.5">
              <input
                required
                placeholder="Project Title *"
                value={projectForm.title}
                onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })}
                className="w-full rounded-xl border border-pink-500/25 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  placeholder="Client / Company Name *"
                  value={projectForm.clientName}
                  onChange={(e) => setProjectForm({ ...projectForm, clientName: e.target.value })}
                  className="rounded-xl border border-pink-500/25 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
                <input
                  type="email"
                  placeholder="Client Email"
                  value={projectForm.clientEmail}
                  onChange={(e) => setProjectForm({ ...projectForm, clientEmail: e.target.value })}
                  className="rounded-xl border border-pink-500/25 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={projectForm.serviceCategory}
                  onChange={(e) => setProjectForm({ ...projectForm, serviceCategory: e.target.value })}
                  className="rounded-xl border border-pink-500/25 bg-[#140811] px-3 py-2 text-xs text-white outline-none"
                >
                  {SERVICE_CATEGORIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={projectForm.deadline}
                  onChange={(e) => setProjectForm({ ...projectForm, deadline: e.target.value })}
                  className="rounded-xl border border-pink-500/25 bg-[#140811] px-3 py-2 text-xs text-white outline-none"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-emerald-300">Original Client Budget ($)</label>
                  <input
                    type="number"
                    placeholder="Original Budget ($)"
                    value={projectForm.budget}
                    onChange={(e) => setProjectForm({ ...projectForm, budget: Number(e.target.value) })}
                    className="w-full rounded-xl border border-emerald-400/35 bg-[#140811] px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-rose-300">PM Cost / Allocation ($)</label>
                  <input
                    type="number"
                    placeholder="PM Cost ($)"
                    value={projectForm.pmBudget ?? 0}
                    onChange={(e) => setProjectForm({ ...projectForm, pmBudget: Number(e.target.value) })}
                    className="w-full rounded-xl border border-rose-400/35 bg-[#140811] px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-pink-500/25 bg-[#140811] p-3 text-xs">
                <label className="flex items-center gap-2 font-semibold text-white">
                  <input
                    type="checkbox"
                    checked={projectForm.dealFinalized}
                    onChange={(e) => setProjectForm({ ...projectForm, dealFinalized: e.target.checked })}
                    className="accent-pink-500"
                  />
                  Deal Finalized — Send immediately to Leadership for Developer Assignment
                </label>
                {projectForm.dealFinalized && (
                  <select
                    value={projectForm.handoffToRole}
                    onChange={(e) => setProjectForm({ ...projectForm, handoffToRole: e.target.value })}
                    className="mt-2.5 w-full rounded-lg border border-pink-500/30 bg-[#10060d] px-3 py-2 text-xs text-white"
                  >
                    <option value="cofounder">Send to Co-Founder</option>
                    <option value="owner">Send to Owner / Founder</option>
                  </select>
                )}
              </div>

              <textarea
                rows={3}
                placeholder="Scope & commitment summary..."
                value={projectForm.summary}
                onChange={(e) => setProjectForm({ ...projectForm, summary: e.target.value })}
                className="w-full rounded-xl border border-pink-500/25 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
              />
              <button
                disabled={savingProject}
                type="submit"
                className="flex items-center justify-center w-full gap-2 py-3 text-sm font-bold btn-3d-pink-orange rounded-xl disabled:opacity-60"
              >
                {savingProject && <Loader2 className="w-4 h-4 animate-spin" />}
                {editingProjectId ? 'Save Deal Changes' : 'Save Project Deal'}
              </button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}