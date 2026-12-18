import { useState } from 'react';
import { CheckSquare, Crown, Edit3, Loader2, Lock, Plus, Send, Trash2, Users, X, XCircle } from 'lucide-react';
import api from '../lib/api';
import { useToast } from '../context/ToastContext';
import { useLang } from '../context/LanguageContext';

export default function ExecutiveAssignmentView({
  projects = [],
  tasks = [],
  leads = [],
  team = [],
  onProjectCreated,
  onProjectUpdated,
  onProjectDeleted,
  onTaskCreated,
  onTaskUpdated,
  onTaskDeleted,
  onLeadUpdated,
  onLeadDeleted,
}) {
  const { addToast } = useToast();
  const { lang } = useLang();
  const isFr = lang === 'fr';

  const devs = team.filter((u) => u.role === 'developer');
  const userMap = Object.fromEntries(team.map((u) => [u._id, u]));

  // Quote modal for PM-submitted inquiries (Fiverr-style pre-deal client milestones: Budget + Days divided once)
  const [quotingLead, setQuotingLead] = useState(null);
  const [quoteCount, setQuoteCount] = useState(3);
  const [quoteForm, setQuoteForm] = useState({
    quotedBudget: 10000,
    quotedDays: 30,
    quotedTimeline: '30 Days (3 Milestones)',
    quotationDetails: '',
    proposedMilestones: [
      { order: 1, title: 'Milestone 1 — Architecture & Design', clientAmount: 3500, durationDays: 10, timeline: '10 Days', description: '' },
      { order: 2, title: 'Milestone 2 — Core Development', clientAmount: 4000, durationDays: 12, timeline: '12 Days', description: '' },
      { order: 3, title: 'Milestone 3 — Testing & Launch', clientAmount: 2500, durationDays: 8, timeline: '8 Days', description: '' },
    ],
  });
  const [savingQuote, setSavingQuote] = useState(false);

  // Assign Sprint Task modal (Separate Client Original Milestone vs Developer Budget Milestone vs PM Cost)
  const [taskModalProject, setTaskModalProject] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assigneeId: '',
    priority: 'High',
    estimatedHours: 16,
    durationDays: 7,
    milestoneAmount: 0,
    devMilestoneAmount: 0,
    pmMilestoneAmount: 0,
  });
  const [savingTask, setSavingTask] = useState(false);

  // Full Executive Edit/Delete for Projects, Leads, and Tasks
  const [editingLead, setEditingLead] = useState(null);
  const [leadForm, setLeadForm] = useState({ name: '', email: '', company: '', serviceInterest: '', budgetRange: '', details: '', status: 'New' });
  const [createProjOpen, setCreateProjOpen] = useState(false);
  const [newProjForm, setNewProjForm] = useState({
    title: '',
    clientName: '',
    clientEmail: '',
    serviceCategory: 'Game Development',
    status: 'In Progress',
    budget: 10000,
    developerBudget: 4000,
    pmBudget: 1000,
    progress: 10,
    deadline: '2027-01-30',
    summary: '',
  });
  const [creatingProj, setCreatingProj] = useState(false);
  const [editingProject, setEditingProject] = useState(null);

  const createExecutiveProject = async (e) => {
    e.preventDefault();
    setCreatingProj(true);
    try {
      const res = await api.post('/projects', newProjForm);
      if (onProjectCreated) onProjectCreated(res.data);
      setCreateProjOpen(false);
      setNewProjForm({
        title: '',
        clientName: '',
        clientEmail: '',
        serviceCategory: 'Game Development',
        status: 'In Progress',
        budget: 10000,
        developerBudget: 4000,
        pmBudget: 1000,
        progress: 10,
        deadline: '2027-01-30',
        summary: '',
      });
      addToast('Project created');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to create project', 'error');
    } finally {
      setCreatingProj(false);
    }
  };
  const [projectForm, setProjectForm] = useState({
    title: '',
    clientName: '',
    clientEmail: '',
    status: 'In Progress',
    budget: 0,
    developerBudget: 0,
    pmBudget: 0,
    progress: 0,
    deadline: '',
    summary: '',
  });
  const [editingTask, setEditingTask] = useState(null);

  const openEditLead = (lead) => {
    setEditingLead(lead);
    setLeadForm({
      name: lead.name || '',
      email: lead.email || '',
      company: lead.company || '',
      serviceInterest: lead.serviceInterest || '',
      budgetRange: lead.budgetRange || '',
      details: lead.details || '',
      status: lead.status || 'New',
    });
  };

  const saveLeadEdit = async (e) => {
    e.preventDefault();
    if (!editingLead) return;
    try {
      const res = await api.patch(`/leads/${editingLead._id}`, leadForm);
      if (onLeadUpdated) onLeadUpdated(res.data);
      setEditingLead(null);
      addToast('Inquiry updated');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update inquiry', 'error');
    }
  };

  const removeLead = async (id) => {
    if (!window.confirm('Delete this client lead? This cannot be undone.')) return;
    try {
      await api.delete(`/leads/${id}`);
      if (onLeadDeleted) onLeadDeleted(id);
      addToast('Inquiry deleted');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete inquiry', 'error');
    }
  };

  const openEditProject = (p) => {
    setEditingProject(p);
    setProjectForm({
      title: p.title || '',
      clientName: p.clientName || '',
      clientEmail: p.clientEmail || '',
      status: p.status || 'In Progress',
      budget: p.budget ?? 0,
      developerBudget: p.developerBudget ?? 0,
      pmBudget: p.pmBudget ?? 0,
      progress: p.progress ?? 0,
      deadline: p.deadline || '',
      summary: p.summary || '',
    });
  };

  const saveProjectEdit = async (e) => {
    e.preventDefault();
    if (!editingProject) return;
    try {
      const res = await api.patch(`/projects/${editingProject._id}`, projectForm);
      if (onProjectUpdated) onProjectUpdated(res.data);
      setEditingProject(null);
      addToast('Project updated');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update project', 'error');
    }
  };

  const cancelProject = async (p) => {
    try {
      const res = await api.patch(`/projects/${p._id}`, { status: 'Cancelled' });
      if (onProjectUpdated) onProjectUpdated(res.data);
      addToast('Project cancelled');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to cancel project', 'error');
    }
  };

  const removeProject = async (id) => {
    if (!window.confirm('Delete this project and all of its tasks? This cannot be undone.')) return;
    try {
      await api.delete(`/projects/${id}`);
      if (onProjectDeleted) onProjectDeleted(id);
      addToast('Project deleted');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete project', 'error');
    }
  };

  const openEditTask = (tk) => {
    setEditingTask({ ...tk });
  };

  const saveTaskEdit = async (e) => {
    e.preventDefault();
    if (!editingTask) return;
    try {
      const res = await api.patch(`/tasks/${editingTask._id}`, {
        title: editingTask.title,
        description: editingTask.description,
        assigneeId: editingTask.assigneeId,
        priority: editingTask.priority,
        status: editingTask.status,
        estimatedHours: Number(editingTask.estimatedHours) || 0,
        milestoneAmount: Number(editingTask.milestoneAmount) || 0,
        devMilestoneAmount: Number(editingTask.devMilestoneAmount) || 0,
        pmMilestoneAmount: Number(editingTask.pmMilestoneAmount) || 0,
      });
      if (onTaskUpdated) onTaskUpdated(res.data);
      setEditingTask(null);
      addToast('Milestone task updated');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update task', 'error');
    }
  };

  const removeTask = async (id) => {
    if (!window.confirm('Delete this milestone? This cannot be undone.')) return;
    try {
      await api.delete(`/tasks/${id}`);
      if (onTaskDeleted) onTaskDeleted(id);
      addToast('Milestone task deleted');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete task', 'error');
    }
  };

  const pendingQuoteLeads = leads.filter(
    (l) => l.workflowStage === 'Pending Founder Quote' || l.workflowStage === 'PM Review'
  );

  const openQuoteModal = (lead) => {
    setQuotingLead(lead);
    const defaultTotal = lead.quotedBudget || 10000;
    const defaultDays = lead.quotedDays || 30;
    const defaultMilestones =
      Array.isArray(lead.proposedMilestones) && lead.proposedMilestones.length > 0
        ? lead.proposedMilestones.map((m, idx) => ({
            ...m,
            order: m.order || idx + 1,
            durationDays: m.durationDays || Math.max(Math.round(defaultDays / lead.proposedMilestones.length), 1),
          }))
        : [
            { order: 1, title: 'Milestone 1 — Discovery & UI/Architecture', clientAmount: Math.round(defaultTotal * 0.35), durationDays: Math.max(Math.round(defaultDays * 0.3), 1), timeline: `${Math.max(Math.round(defaultDays * 0.3), 1)} Days`, description: '' },
            { order: 2, title: 'Milestone 2 — Core Engineering & Build', clientAmount: Math.round(defaultTotal * 0.4), durationDays: Math.max(Math.round(defaultDays * 0.45), 1), timeline: `${Math.max(Math.round(defaultDays * 0.45), 1)} Days`, description: '' },
            { order: 3, title: 'Milestone 3 — QA, Polish & Delivery', clientAmount: defaultTotal - Math.round(defaultTotal * 0.35) - Math.round(defaultTotal * 0.4), durationDays: Math.max(defaultDays - Math.round(defaultDays * 0.3) - Math.round(defaultDays * 0.45), 1), timeline: `${Math.max(defaultDays - Math.round(defaultDays * 0.3) - Math.round(defaultDays * 0.45), 1)} Days`, description: '' },
          ];
    setQuoteCount(defaultMilestones.length);
    setQuoteForm({
      quotedBudget: defaultTotal,
      quotedDays: defaultDays,
      quotedTimeline: lead.quotedTimeline || `${defaultDays} Days (${defaultMilestones.length} Milestones)`,
      quotationDetails:
        lead.quotationDetails ||
        `Full delivery for ${lead.serviceInterest}: ${lead.details}`,
      proposedMilestones: defaultMilestones,
    });
  };

  const divideBudgetAndDaysAcrossMilestones = (nCount = quoteCount) => {
    const n = Math.min(Math.max(Number(nCount) || 3, 1), 12);
    const totalB = Math.max(Number(quoteForm.quotedBudget) || 0, n * 100);
    const totalD = Math.max(Number(quoteForm.quotedDays) || 30, n);
    const baseAmt = Math.floor(totalB / n);
    const remAmt = totalB - baseAmt * n;
    const baseDays = Math.floor(totalD / n);
    const remDays = totalD - baseDays * n;

    const existing = quoteForm.proposedMilestones || [];
    const next = Array.from({ length: n }, (_, idx) => {
      const amt = baseAmt + (idx === n - 1 ? remAmt : 0);
      const d = baseDays + (idx === n - 1 ? remDays : 0);
      return {
        order: idx + 1,
        title: existing[idx]?.title || `Milestone ${idx + 1}`,
        clientAmount: amt,
        durationDays: d,
        timeline: `${d} Days`,
        description: existing[idx]?.description || '',
      };
    });
    setQuoteCount(n);
    setQuoteForm((prev) => ({
      ...prev,
      proposedMilestones: next,
      quotedBudget: totalB,
      quotedDays: totalD,
      quotedTimeline: `${totalD} Days (${n} Milestones)`,
    }));
  };

  const addProposedMilestone = () => {
    setQuoteForm((prev) => {
      const next = [
        ...(prev.proposedMilestones || []),
        {
          order: (prev.proposedMilestones?.length || 0) + 1,
          title: `Milestone ${(prev.proposedMilestones?.length || 0) + 1}`,
          clientAmount: 1000,
          durationDays: 7,
          timeline: '7 Days',
          description: '',
        },
      ];
      const sumB = next.reduce((s, m) => s + (Number(m.clientAmount) || 0), 0);
      const sumD = next.reduce((s, m) => s + (Number(m.durationDays) || 0), 0);
      setQuoteCount(next.length);
      return {
        ...prev,
        proposedMilestones: next,
        quotedBudget: sumB,
        quotedDays: sumD,
        quotedTimeline: `${sumD} Days (${next.length} Milestones)`,
      };
    });
  };

  const updateProposedMilestone = (idx, key, val) => {
    setQuoteForm((prev) => {
      const next = (prev.proposedMilestones || []).map((m, i) => {
        if (i !== idx) return m;
        if (key === 'clientAmount') return { ...m, clientAmount: Number(val) || 0 };
        if (key === 'durationDays') {
          const d = Math.max(Number(val) || 1, 1);
          return { ...m, durationDays: d, timeline: `${d} Days` };
        }
        return { ...m, [key]: val };
      });
      const sum = next.reduce((s, m) => s + (Number(m.clientAmount) || 0), 0);
      const sumDays = next.reduce((s, m) => s + (Number(m.durationDays) || 0), 0);
      return {
        ...prev,
        proposedMilestones: next,
        quotedBudget: sum > 0 ? sum : prev.quotedBudget,
        quotedDays: sumDays > 0 ? sumDays : prev.quotedDays,
        quotedTimeline: `${sumDays > 0 ? sumDays : prev.quotedDays} Days (${next.length} Milestones)`,
      };
    });
  };

  const removeProposedMilestone = (idx) => {
    setQuoteForm((prev) => {
      const next = (prev.proposedMilestones || [])
        .filter((_, i) => i !== idx)
        .map((m, i) => ({ ...m, order: i + 1 }));
      const sum = next.reduce((s, m) => s + (Number(m.clientAmount) || 0), 0);
      const sumDays = next.reduce((s, m) => s + (Number(m.durationDays) || 0), 0);
      setQuoteCount(next.length);
      return {
        ...prev,
        proposedMilestones: next,
        quotedBudget: next.length > 0 ? sum : prev.quotedBudget,
        quotedDays: next.length > 0 ? sumDays : prev.quotedDays,
        quotedTimeline: `${next.length > 0 ? sumDays : prev.quotedDays} Days (${next.length} Milestones)`,
      };
    });
  };

  const submitFounderQuote = async (e) => {
    e.preventDefault();
    if (!quotingLead) return;
    setSavingQuote(true);
    try {
      const res = await api.post(`/leads/${quotingLead._id}/founder-quote`, quoteForm);
      onLeadUpdated(res.data);
      setQuotingLead(null);
      addToast(
        isFr
          ? 'Devis (budget & délai) renvoyé au Chef de Projet !'
          : 'Complete quotation (budget & timeline) sent back to Project Manager!'
      );
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to send quotation', 'error');
    } finally {
      setSavingQuote(false);
    }
  };

  const toggleProjectDev = async (project, devId) => {
    const current = project.assignedDevs || [];
    const nextDevs = current.includes(devId)
      ? current.filter((id) => id !== devId)
      : [...current, devId];
    try {
      const res = await api.patch(`/projects/${project._id}`, { assignedDevs: nextDevs });
      onProjectUpdated(res.data);
      addToast('Updated assigned developers on project');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to assign developer', 'error');
    }
  };

  const openAssignTask = (project) => {
    setTaskModalProject(project);
    setTaskForm({
      title: '',
      description: '',
      assigneeId: project.assignedDevs?.[0] || devs[0]?._id || '',
      priority: 'High',
      estimatedHours: 16,
      milestoneAmount: 0,
      devMilestoneAmount: 0,
      pmMilestoneAmount: 0,
    });
  };

  const submitAssignTask = async (e) => {
    e.preventDefault();
    if (!taskModalProject) return;
    setSavingTask(true);
    try {
      const res = await api.post('/tasks', {
        ...taskForm,
        projectId: taskModalProject._id,
        status: 'To Do',
      });
      onTaskCreated(res.data);
      setTaskModalProject(null);
      addToast('Milestone / Sprint task assigned to Developer!');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to assign task', 'error');
    } finally {
      setSavingTask(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* SECTION 1: PM-Forwarded Inquiries Awaiting Founder Quotation */}
      <div className="p-6 clean-admin-card rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-white text-3d-admin font-display">
              <Crown className="w-5 h-5 text-orange-300" />
              {isFr
                ? `Demandes Clients à Chiffrer (${pendingQuoteLeads.length})`
                : `Client Inquiries Pending Quotation (${pendingQuoteLeads.length})`}
            </h3>
            <p className="text-xs text-pink-100/80">
              {isFr
                ? 'Envoyez le devis complet (budget & délai) au Chef de Projet afin qu’il le transmette au client.'
                : 'Issue the complete quotation, budget, and timeline back to the Project Manager so they send it to the client.'}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {pendingQuoteLeads.length === 0 ? (
            <div className="p-5 text-xs text-center border border-dashed rounded-xl border-pink-500/25 text-pink-100/75">
              No inquiries currently awaiting Founder quotation.
            </div>
          ) : (
            pendingQuoteLeads.map((lead) => (
              <div
                key={lead._id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-pink-500/25 bg-[#140811] p-4 text-xs"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-white">{lead.name}</span>
                    <span className="rounded-md bg-orange-500/20 px-2 py-0.5 font-mono text-[10px] text-orange-200">
                      {lead.serviceInterest}
                    </span>
                    <span className="rounded-md bg-pink-500/20 px-2 py-0.5 font-mono text-[10px] text-pink-200">
                      {lead.workflowStage || 'PM Review'}
                    </span>
                  </div>
                  <div className="mt-1 text-pink-100/80">
                    {lead.email} • Client Est: {lead.budgetRange} • {lead.timeline}
                  </div>
                  <p className="mt-2 text-pink-50">{lead.details}</p>
                  {lead.pmReviewNotes && (
                    <div className="mt-2 rounded-lg border border-pink-500/20 bg-[#1c0a17] p-2 text-[11px] text-orange-200">
                      PM Note ({lead.reviewedByPmName}): {lead.pmReviewNotes}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => openQuoteModal(lead)}
                    className="btn-3d-pink-orange flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {isFr ? 'Envoyer Devis au PM' : 'Send Quotation to PM'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditLead(lead)}
                    className="rounded-xl border border-pink-500/30 bg-[#1e0b18] p-2 text-pink-200 hover:border-orange-400"
                    title="Edit Inquiry"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeLead(lead._id)}
                    className="p-2 border rounded-xl border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/30"
                    title="Delete Inquiry"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* SECTION 2: Finalized Project Deals -> Assign Relevant Developers & Tasks */}
      <div className="p-6 clean-admin-card rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-white text-3d-admin font-display">
              <Users className="w-5 h-5 text-pink-300" />
              {isFr
                ? `Projets Finalisés & Assignation des Développeurs (${projects.length})`
                : `Project Deals & Developer Assignment (${projects.length})`}
            </h3>
            <p className="text-xs text-pink-100/80">
              {isFr
                ? 'Les contrats finalisés par le Chef de Projet arrivent ici : assignez les développeurs et créez leurs jalons.'
                : 'Deals finalized by Project Managers arrive here. Toggle relevant developers and dispatch sprint milestones.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreateProjOpen(true)}
            className="btn-3d-pink-orange flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
          >
            <Plus className="h-3.5 w-3.5" />
            New Project
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          {projects.length === 0 ? (
            <div className="p-6 text-xs text-center border border-dashed col-span-full rounded-xl border-pink-500/25 text-pink-100/75">
              No projects yet.
            </div>
          ) : (
            projects.map((p) => {
              const projTasks = tasks.filter((tItem) => tItem.projectId === p._id);
              return (
                <div
                  key={p._id}
                  className="rounded-2xl border border-pink-500/25 bg-[#140811] p-5 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] uppercase text-orange-300">
                        {p.serviceCategory} • {p.handoffStatus || 'Intake'}
                      </span>
                      <h4 className="mt-0.5 font-display text-base font-bold text-white">{p.title}</h4>
                      <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                        <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                          Original Budget: ${Number(p.budget || 0).toLocaleString()}
                        </span>
                        <span className="rounded-md bg-sky-500/15 px-2 py-0.5 font-mono font-semibold text-sky-200 ring-1 ring-sky-400/30">
                          Dev Budget: ${Number(p.developerBudget || 0).toLocaleString()}
                        </span>
                        <span className="rounded-md bg-rose-500/15 px-2 py-0.5 font-mono font-semibold text-rose-200 ring-1 ring-rose-400/30">
                          PM Cost: ${Number(p.pmBudget || 0).toLocaleString()}
                        </span>
                        <span className="rounded-md bg-amber-500/15 px-2 py-0.5 font-mono font-semibold text-amber-200 ring-1 ring-amber-400/30">
                          Est. Profit: ${Math.max((Number(p.budget) || 0) - (Number(p.developerBudget) || 0) - (Number(p.pmBudget) || 0), 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="mt-1 text-pink-100/80">
                        Client: {p.clientName}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        onClick={() => openAssignTask(p)}
                        className="btn-3d-pink-orange flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Assign Milestone
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditProject(p)}
                        className="rounded-xl border border-pink-500/30 bg-[#1e0b18] p-1.5 text-pink-200 hover:border-orange-400"
                        title="Edit Project"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      {p.status !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => cancelProject(p)}
                          className="rounded-xl border border-amber-400/40 bg-amber-500/15 p-1.5 text-amber-200 hover:bg-amber-500/30"
                          title="Cancel Project"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeProject(p._id)}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/15 p-1.5 text-rose-200 hover:bg-rose-500/30"
                        title="Delete Project"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="pt-3 mt-4 border-t border-pink-500/15">
                    <div className="mb-2 font-mono text-[10px] font-semibold uppercase text-pink-200">
                      Assign Relevant Developers (Click to Toggle):
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {devs.map((d) => {
                        const assigned = (p.assignedDevs || []).includes(d._id);
                        return (
                          <button
                            key={d._id}
                            type="button"
                            onClick={() => toggleProjectDev(p, d._id)}
                            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                              assigned
                                ? 'btn-3d-pink-orange'
                                : 'border border-pink-500/25 bg-[#1d0b18] text-pink-100 hover:border-orange-400'
                            }`}
                          >
                            {d.name} ({d.specialty?.split(',')[0] || 'Dev'})
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {projTasks.length > 0 && (
                    <div className="pt-3 mt-3 space-y-2 border-t border-pink-500/15">
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/5 p-2.5">
                          <div className="mb-1.5 font-mono text-[10px] font-bold uppercase text-emerald-300">
                            Original Budget Milestones ({projTasks.length})
                          </div>
                          {projTasks.map((tk, idx) => (
                            <div
                              key={`orig-${tk._id}`}
                              className="mb-1 flex items-center justify-between rounded-lg bg-[#180a14] px-2 py-1 text-[11px] last:mb-0"
                            >
                              <span className="font-medium text-white truncate">
                                #{tk.milestoneOrder || idx + 1} {tk.title}
                                <span className="ml-1.5 font-mono text-[10px] text-amber-200">
                                  ({tk.durationDays || 7}d{tk.dueDate ? ` • Due ${tk.dueDate}` : ' • Waiting'})
                                </span>
                              </span>
                              <span className="ml-2 font-mono font-bold shrink-0 text-emerald-300">
                                ${Number(tk.milestoneAmount || 0).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>

                        <div className="rounded-xl border border-sky-400/25 bg-sky-500/5 p-2.5">
                          <div className="mb-1.5 font-mono text-[10px] font-bold uppercase text-sky-300">
                            Developer & PM Budget Milestones
                          </div>
                          {projTasks.map((tk, idx) => (
                            <div
                              key={`dev-${tk._id}`}
                              className="mb-1 flex items-center justify-between rounded-lg bg-[#180a14] px-2 py-1 text-[11px] last:mb-0"
                            >
                              <span className="flex items-center gap-1 font-medium text-white truncate">
                                {tk.isLocked && <Lock className="w-3 h-3 shrink-0 text-amber-300" title={tk.lockedReason} />}
                                #{tk.milestoneOrder || idx + 1} {userMap[tk.assigneeId]?.name?.split(' ')[0] || 'Assign Dev'} •{' '}
                                {tk.clientApprovalStatus === 'Approved & Paid' ? 'Paid ✓' : tk.isLocked ? 'Locked' : tk.status}
                              </span>
                              <div className="ml-2 flex shrink-0 items-center gap-1.5 font-mono text-[10px]">
                                <span className="text-sky-200">
                                  Dev ${Number(tk.devMilestoneAmount || 0).toLocaleString()}
                                </span>
                                {Number(tk.pmMilestoneAmount) > 0 && (
                                  <span className="text-rose-200">
                                    PM ${Number(tk.pmMilestoneAmount).toLocaleString()}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openEditTask(tk)}
                                  className="rounded p-0.5 text-pink-200 hover:text-orange-200"
                                  title="Assign Developer & Set Dev/PM Shares"
                                >
                                  <Edit3 className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeTask(tk._id)}
                                  className="rounded p-0.5 text-rose-300 hover:text-rose-200"
                                  title="Delete Milestone"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* FOUNDER QUOTATION MODAL */}
      {quotingLead && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setQuotingLead(null)}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-2xl p-6 glass-panel rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white text-3d-admin font-display">
                Set Project Budget, Timeline &amp; Milestones Together
              </h3>
              <button onClick={() => setQuotingLead(null)} className="text-pink-200 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={submitFounderQuote} className="mt-4 max-h-[78vh] space-y-3.5 overflow-y-auto pr-1">
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-pink-500/25 bg-[#120710] p-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase text-emerald-300">
                    Total Project Budget ($) *
                  </label>
                  <input
                    required
                    type="number"
                    value={quoteForm.quotedBudget}
                    onChange={(e) => setQuoteForm({ ...quoteForm, quotedBudget: Number(e.target.value) })}
                    className="w-full rounded-xl border border-emerald-400/35 bg-[#1a0b15] px-3 py-2 font-mono text-sm font-bold text-white outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-bold uppercase text-amber-300">
                    Total Timeline (Days) *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={quoteForm.quotedDays}
                    onChange={(e) => setQuoteForm({ ...quoteForm, quotedDays: Number(e.target.value) })}
                    className="w-full rounded-xl border border-amber-400/35 bg-[#1a0b15] px-3 py-2 font-mono text-sm font-bold text-white outline-none"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="mb-1 block text-[10px] font-bold uppercase text-sky-300">
                    Milestones Count
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min="1"
                      max="12"
                      value={quoteCount}
                      onChange={(e) => setQuoteCount(Number(e.target.value))}
                      className="w-16 shrink-0 rounded-xl border border-pink-500/30 bg-[#1a0b15] px-2 py-2 text-center font-mono text-sm text-white"
                    />
                    <button
                      type="button"
                      onClick={() => divideBudgetAndDaysAcrossMilestones(quoteCount)}
                      className="btn-3d-pink-orange flex-1 rounded-xl px-2 py-2 text-[11px] font-bold"
                    >
                      Divide Once
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-400/25 bg-[#120710] p-3">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-[11px] font-bold uppercase text-emerald-300">
                    All Milestones Added Together (Sequential Timer Starts When Prior Paid)
                  </span>
                  <button
                    type="button"
                    onClick={addProposedMilestone}
                    className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    + Add Milestone
                  </button>
                </div>
                <div className="space-y-2">
                  {(quoteForm.proposedMilestones || []).map((m, idx) => (
                    <div key={idx} className="grid grid-cols-12 items-center gap-1.5 rounded-xl bg-[#1a0b15] p-2 text-xs">
                      <span className="order-1 col-span-1 text-center font-mono text-[10px] font-bold text-orange-300">
                        #{idx + 1}
                      </span>
                      <input
                        required
                        placeholder="Milestone Title"
                        value={m.title}
                        onChange={(e) => updateProposedMilestone(idx, 'title', e.target.value)}
                        className="order-2 col-span-10 rounded-lg border sm:col-span-5 border-pink-500/25 bg-[#120710] px-2 py-1 text-xs text-white"
                      />
                      <input
                        required
                        type="number"
                        placeholder="$"
                        value={m.clientAmount}
                        onChange={(e) => updateProposedMilestone(idx, 'clientAmount', e.target.value)}
                        className="order-4 col-span-6 rounded-lg border sm:order-3 sm:col-span-3 border-emerald-400/35 bg-[#120710] px-2 py-1 font-mono text-xs text-emerald-200"
                      />
                      <div className="flex items-center order-5 col-span-6 gap-1 sm:order-4 sm:col-span-2">
                        <input
                          required
                          type="number"
                          min="1"
                          placeholder="Days"
                          value={m.durationDays || 7}
                          onChange={(e) => updateProposedMilestone(idx, 'durationDays', e.target.value)}
                          className="w-full rounded-lg border border-amber-400/35 bg-[#120710] px-1.5 py-1 font-mono text-[11px] text-amber-200"
                        />
                        <span className="font-mono text-[10px] text-amber-300/80">d</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeProposedMilestone(idx)}
                        className="flex justify-center order-3 col-span-1 text-rose-300 sm:order-5 hover:text-rose-200"
                        title="Remove"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-2.5 flex items-center justify-between font-mono text-[11px] text-pink-100/85">
                  <span>
                    Divided Total: ${(quoteForm.proposedMilestones || []).reduce((s, m) => s + (Number(m.clientAmount) || 0), 0).toLocaleString()}
                  </span>
                  <span>
                    Total Days: {(quoteForm.proposedMilestones || []).reduce((s, m) => s + (Number(m.durationDays) || 0), 0)} Days
                  </span>
                </div>
              </div>

              <div>
                <label className="block mb-1 text-xs font-medium text-pink-100">
                  Delivery Summary Label *
                </label>
                <input
                  required
                  placeholder="e.g. 30 Days (3 Milestones)"
                  value={quoteForm.quotedTimeline}
                  onChange={(e) => setQuoteForm({ ...quoteForm, quotedTimeline: e.target.value })}
                  className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="block mb-1 text-xs font-medium text-pink-100">
                  Complete Quotation &amp; Commitment Terms *
                </label>
                <textarea
                  required
                  rows={3}
                  value={quoteForm.quotationDetails}
                  onChange={(e) => setQuoteForm({ ...quoteForm, quotationDetails: e.target.value })}
                  className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
              <button
                disabled={savingQuote}
                type="submit"
                className="flex items-center justify-center w-full gap-2 py-3 text-sm font-bold btn-3d-pink-orange rounded-xl"
              >
                {savingQuote && <Loader2 className="w-4 h-4 animate-spin" />}
                Send Quotation Back to PM
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ASSIGN MILESTONE TASK TO DEVELOPER MODAL */}
      {taskModalProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setTaskModalProject(null)}
        >
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md p-6 glass-panel rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white text-3d-admin font-display">
                Assign Milestone to Developer
              </h3>
              <button onClick={() => setTaskModalProject(null)} className="text-pink-200 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-orange-300">{taskModalProject.title}</p>
            <form onSubmit={submitAssignTask} className="mt-4 space-y-3">
              <input
                required
                placeholder="Milestone / Task Title *"
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
              />
              <select
                required
                value={taskForm.assigneeId}
                onChange={(e) => setTaskForm({ ...taskForm, assigneeId: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
              >
                <option value="">Select Developer *</option>
                {devs.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.specialty})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={taskForm.priority}
                  onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-2.5 py-2 text-xs text-white"
                >
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                  <option>Urgent</option>
                </select>
                <input
                  type="number"
                  placeholder="Est. Hours"
                  value={taskForm.estimatedHours}
                  onChange={(e) => setTaskForm({ ...taskForm, estimatedHours: Number(e.target.value) })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-2.5 py-2 text-xs text-white"
                />
                <div className="flex items-center justify-center rounded-xl border border-pink-500/20 bg-[#140811] px-2 font-mono text-[10px] text-orange-200">
                  Separate Milestones ↓
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-emerald-300">
                    Original Client ($)
                  </label>
                  <input
                    type="number"
                    placeholder="Client $"
                    value={taskForm.milestoneAmount}
                    onChange={(e) => setTaskForm({ ...taskForm, milestoneAmount: Number(e.target.value) })}
                    className="w-full rounded-xl border border-emerald-400/35 bg-[#140811] px-2.5 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-sky-300">
                    Developer Budget ($)
                  </label>
                  <input
                    type="number"
                    placeholder="Dev $"
                    value={taskForm.devMilestoneAmount}
                    onChange={(e) => setTaskForm({ ...taskForm, devMilestoneAmount: Number(e.target.value) })}
                    className="w-full rounded-xl border border-sky-400/35 bg-[#140811] px-2.5 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-rose-300">
                    PM Share ($)
                  </label>
                  <input
                    type="number"
                    placeholder="PM $"
                    value={taskForm.pmMilestoneAmount}
                    onChange={(e) => setTaskForm({ ...taskForm, pmMilestoneAmount: Number(e.target.value) })}
                    className="w-full rounded-xl border border-rose-400/35 bg-[#140811] px-2.5 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <div className="rounded-xl border border-amber-400/25 bg-amber-500/5 px-3 py-2 text-[11px]">
                <div className="mb-1 font-mono text-[10px] font-bold uppercase text-amber-300">
                  Agreed 3-Way Milestone Revenue Division
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-emerald-300">Client: ${Number(taskForm.milestoneAmount || 0).toLocaleString()}</span>
                  <span className="text-sky-300">Dev: ${Number(taskForm.devMilestoneAmount || 0).toLocaleString()}</span>
                  <span className="text-rose-300">PM: ${Number(taskForm.pmMilestoneAmount || 0).toLocaleString()}</span>
                  <span className="font-bold text-amber-200">
                    Owner Net: ${Math.max((Number(taskForm.milestoneAmount) || 0) - (Number(taskForm.devMilestoneAmount) || 0) - (Number(taskForm.pmMilestoneAmount) || 0), 0).toLocaleString()}
                  </span>
                </div>
              </div>
              <textarea
                rows={3}
                placeholder="Technical instructions for the developer..."
                value={taskForm.description}
                onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none"
              />
              <button
                disabled={savingTask}
                type="submit"
                className="flex items-center justify-center w-full gap-2 py-3 text-sm font-bold btn-3d-pink-orange rounded-xl"
              >
                {savingTask && <Loader2 className="w-4 h-4 animate-spin" />}
                Dispatch Milestone to Developer
              </button>
            </form>
          </div>
        </div>
      )}
      {/* EDIT LEAD MODAL */}
      {editingLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm" onClick={() => setEditingLead(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md p-6 glass-panel rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white text-3d-admin font-display">Edit Client Inquiry</h3>
              <button onClick={() => setEditingLead(null)} className="text-pink-200 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={saveLeadEdit} className="mt-4 space-y-3 text-xs">
              <input required placeholder="Client Name" value={leadForm.name} onChange={(e) => setLeadForm({ ...leadForm, name: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <input required type="email" placeholder="Email" value={leadForm.email} onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <div className="grid grid-cols-2 gap-2">
                <input placeholder="Service" value={leadForm.serviceInterest} onChange={(e) => setLeadForm({ ...leadForm, serviceInterest: e.target.value })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
                <input placeholder="Budget Range" value={leadForm.budgetRange} onChange={(e) => setLeadForm({ ...leadForm, budgetRange: e.target.value })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              </div>
              <textarea rows={3} placeholder="Inquiry details" value={leadForm.details} onChange={(e) => setLeadForm({ ...leadForm, details: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <button type="submit" className="btn-3d-pink-orange w-full rounded-xl py-2.5 font-bold">Save Inquiry Changes</button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PROJECT MODAL */}
      {editingProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm" onClick={() => setEditingProject(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md p-6 glass-panel rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white text-3d-admin font-display">Edit Project Details</h3>
              <button onClick={() => setEditingProject(null)} className="text-pink-200 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={saveProjectEdit} className="mt-4 space-y-3 text-xs">
              <input required placeholder="Project Title" value={projectForm.title} onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="Client Name" value={projectForm.clientName} onChange={(e) => setProjectForm({ ...projectForm, clientName: e.target.value })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
                <select value={projectForm.status} onChange={(e) => setProjectForm({ ...projectForm, status: e.target.value })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white">
                  {['Discovery', 'Deal Finalized', 'In Progress', 'Review', 'Completed', 'On Hold', 'Cancelled'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-emerald-300">Original Client Budget</label>
                  <input type="number" placeholder="Original Budget" value={projectForm.budget} onChange={(e) => setProjectForm({ ...projectForm, budget: Number(e.target.value) })} className="w-full rounded-xl border border-emerald-400/35 bg-[#140811] px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-sky-300">Developer Budget</label>
                  <input type="number" placeholder="Dev Budget" value={projectForm.developerBudget} onChange={(e) => setProjectForm({ ...projectForm, developerBudget: Number(e.target.value) })} className="w-full rounded-xl border border-sky-400/35 bg-[#140811] px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-rose-300">PM Cost Budget</label>
                  <input type="number" placeholder="PM Budget" value={projectForm.pmBudget} onChange={(e) => setProjectForm({ ...projectForm, pmBudget: Number(e.target.value) })} className="w-full rounded-xl border border-rose-400/35 bg-[#140811] px-3 py-2 text-white" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min={0} max={100} placeholder="Progress %" value={projectForm.progress} onChange={(e) => setProjectForm({ ...projectForm, progress: Number(e.target.value) })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
                <input type="date" value={projectForm.deadline} onChange={(e) => setProjectForm({ ...projectForm, deadline: e.target.value })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              </div>
              <textarea rows={3} placeholder="Summary" value={projectForm.summary} onChange={(e) => setProjectForm({ ...projectForm, summary: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <button type="submit" className="btn-3d-pink-orange w-full rounded-xl py-2.5 font-bold">Save Project Changes</button>
            </form>
          </div>
        </div>
      )}

      {/* CREATE PROJECT MODAL (Owner / Co-Founder) */}
      {createProjOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm" onClick={() => setCreateProjOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md p-6 glass-panel rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white text-3d-admin font-display">Create New Project</h3>
              <button onClick={() => setCreateProjOpen(false)} className="text-pink-200 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={createExecutiveProject} className="mt-4 space-y-3 text-xs">
              <input required placeholder="Project Title *" value={newProjForm.title} onChange={(e) => setNewProjForm({ ...newProjForm, title: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="Client Name *" value={newProjForm.clientName} onChange={(e) => setNewProjForm({ ...newProjForm, clientName: e.target.value })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
                <input type="email" placeholder="Client Email" value={newProjForm.clientEmail} onChange={(e) => setNewProjForm({ ...newProjForm, clientEmail: e.target.value })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-emerald-300">Original Budget ($)</label>
                  <input type="number" placeholder="Original Budget" value={newProjForm.budget} onChange={(e) => setNewProjForm({ ...newProjForm, budget: Number(e.target.value) })} className="w-full rounded-xl border border-emerald-400/35 bg-[#140811] px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-sky-300">Developer Budget ($)</label>
                  <input type="number" placeholder="Dev Budget" value={newProjForm.developerBudget} onChange={(e) => setNewProjForm({ ...newProjForm, developerBudget: Number(e.target.value) })} className="w-full rounded-xl border border-sky-400/35 bg-[#140811] px-3 py-2 text-white" />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-rose-300">PM Budget ($)</label>
                  <input type="number" placeholder="PM Budget" value={newProjForm.pmBudget} onChange={(e) => setNewProjForm({ ...newProjForm, pmBudget: Number(e.target.value) })} className="w-full rounded-xl border border-rose-400/35 bg-[#140811] px-3 py-2 text-white" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select value={newProjForm.serviceCategory} onChange={(e) => setNewProjForm({ ...newProjForm, serviceCategory: e.target.value })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-2 py-2 text-white">
                  {['Game Development', 'App Development', 'Website Development', 'UI/UX Design', 'AutoCAD & 3D CAD', 'AI Agents', 'AI Automation', 'Python Automation', 'Trading Bots', 'All IT & Cloud Solutions'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <input type="date" value={newProjForm.deadline} onChange={(e) => setNewProjForm({ ...newProjForm, deadline: e.target.value })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-2 py-2 text-white" />
              </div>
              <textarea rows={3} placeholder="Summary / Deliverables" value={newProjForm.summary} onChange={(e) => setNewProjForm({ ...newProjForm, summary: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <button disabled={creatingProj} type="submit" className="btn-3d-pink-orange w-full rounded-xl py-2.5 font-bold">
                {creatingProj ? 'Creating...' : 'Create Project'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* EDIT TASK MODAL */}
      {editingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm" onClick={() => setEditingTask(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md p-6 glass-panel rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white text-3d-admin font-display">Edit Milestone Task</h3>
              <button onClick={() => setEditingTask(null)} className="text-pink-200 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={saveTaskEdit} className="mt-4 space-y-3 text-xs">
              <input required placeholder="Task Title" value={editingTask.title} onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <select
                value={editingTask.assigneeId || ''}
                onChange={(e) => setEditingTask({ ...editingTask, assigneeId: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white"
              >
                <option value="">Assign Developer Team Member...</option>
                {devs.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.specialty})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select value={editingTask.status} onChange={(e) => setEditingTask({ ...editingTask, status: e.target.value })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white">
                  {['To Do', 'In Progress', 'Code Review', 'Done'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <select value={editingTask.priority} onChange={(e) => setEditingTask({ ...editingTask, priority: e.target.value })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white">
                  {['Low', 'Medium', 'High', 'Urgent'].map((pr) => <option key={pr} value={pr}>{pr}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-emerald-300">Client Milestone $</label>
                  <input type="number" value={editingTask.milestoneAmount ?? 0} onChange={(e) => setEditingTask({ ...editingTask, milestoneAmount: Number(e.target.value) })} className="w-full rounded-xl border border-emerald-400/35 bg-[#140811] px-2.5 py-2 text-white" />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-sky-300">Dev Milestone $</label>
                  <input type="number" value={editingTask.devMilestoneAmount ?? 0} onChange={(e) => setEditingTask({ ...editingTask, devMilestoneAmount: Number(e.target.value) })} className="w-full rounded-xl border border-sky-400/35 bg-[#140811] px-2.5 py-2 text-white" />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-rose-300">PM Milestone $</label>
                  <input type="number" value={editingTask.pmMilestoneAmount ?? 0} onChange={(e) => setEditingTask({ ...editingTask, pmMilestoneAmount: Number(e.target.value) })} className="w-full rounded-xl border border-rose-400/35 bg-[#140811] px-2.5 py-2 text-white" />
                </div>
              </div>
              <textarea rows={2} value={editingTask.description || ''} onChange={(e) => setEditingTask({ ...editingTask, description: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <button type="submit" className="btn-3d-pink-orange w-full rounded-xl py-2.5 font-bold">Save Task Changes</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}