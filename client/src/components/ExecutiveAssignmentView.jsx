import { useState } from 'react';
import { CheckSquare, Crown, Loader2, Plus, Send, Users, X } from 'lucide-react';
import api from '../lib/api';
import { useToast } from '../context/ToastContext';
import { useLang } from '../context/LanguageContext';

export default function ExecutiveAssignmentView({
  projects = [],
  tasks = [],
  leads = [],
  team = [],
  onProjectUpdated,
  onTaskCreated,
  onLeadUpdated,
}) {
  const { addToast } = useToast();
  const { lang } = useLang();
  const isFr = lang === 'fr';

  const devs = team.filter((u) => u.role === 'developer');
  const userMap = Object.fromEntries(team.map((u) => [u._id, u]));

  // Quote modal for PM-submitted inquiries
  const [quotingLead, setQuotingLead] = useState(null);
  const [quoteForm, setQuoteForm] = useState({
    quotedBudget: 10000,
    quotedTimeline: '4-6 Weeks',
    quotationDetails: '',
  });
  const [savingQuote, setSavingQuote] = useState(false);

  // Assign Sprint Task modal
  const [taskModalProject, setTaskModalProject] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assigneeId: '',
    priority: 'High',
    estimatedHours: 16,
    milestoneAmount: 0,
  });
  const [savingTask, setSavingTask] = useState(false);

  const pendingQuoteLeads = leads.filter(
    (l) => l.workflowStage === 'Pending Founder Quote' || l.workflowStage === 'PM Review'
  );

  const openQuoteModal = (lead) => {
    setQuotingLead(lead);
    setQuoteForm({
      quotedBudget: lead.quotedBudget || 10000,
      quotedTimeline: lead.quotedTimeline || lead.timeline || '4-6 Weeks',
      quotationDetails:
        lead.quotationDetails ||
        `Full delivery for ${lead.serviceInterest}: ${lead.details}`,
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
      <div className="clean-admin-card rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-3d-admin flex items-center gap-2 font-display text-lg font-bold text-white">
              <Crown className="h-5 w-5 text-orange-300" />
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
            <div className="rounded-xl border border-dashed border-pink-500/25 p-5 text-center text-xs text-pink-100/75">
              No inquiries currently awaiting Founder quotation.
            </div>
          ) : (
            pendingQuoteLeads.map((lead) => (
              <div
                key={lead._id}
                className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-pink-500/25 bg-[#140811] p-4 text-xs"
              >
                <div className="min-w-0 flex-1">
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

                <button
                  onClick={() => openQuoteModal(lead)}
                  className="btn-3d-pink-orange flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                >
                  <Send className="h-3.5 w-3.5" />
                  {isFr ? 'Envoyer Devis au PM' : 'Send Quotation to PM'}
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* SECTION 2: Finalized Project Deals -> Assign Relevant Developers & Tasks */}
      <div className="clean-admin-card rounded-2xl p-6">
        <div className="mb-4">
          <h3 className="text-3d-admin flex items-center gap-2 font-display text-lg font-bold text-white">
            <Users className="h-5 w-5 text-pink-300" />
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

        <div className="grid gap-5 md:grid-cols-2">
          {projects.length === 0 ? (
            <div className="col-span-full rounded-xl border border-dashed border-pink-500/25 p-6 text-center text-xs text-pink-100/75">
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
                      <div className="text-pink-100/80">
                        Client: {p.clientName} • Budget: ${Number(p.budget || 0).toLocaleString()}
                      </div>
                    </div>
                    <button
                      onClick={() => openAssignTask(p)}
                      className="btn-3d-pink-orange flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Assign Milestone
                    </button>
                  </div>

                  <div className="mt-4 border-t border-pink-500/15 pt-3">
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
                    <div className="mt-3 space-y-1.5 border-t border-pink-500/15 pt-3">
                      <div className="font-mono text-[10px] uppercase text-orange-300">
                        Milestones ({projTasks.length})
                      </div>
                      {projTasks.map((tk) => (
                        <div
                          key={tk._id}
                          className="flex items-center justify-between rounded-lg bg-[#1d0b18] px-2.5 py-1.5 text-[11px]"
                        >
                          <span className="flex items-center gap-1.5 font-medium text-white">
                            <CheckSquare className="h-3 w-3 text-pink-300" />
                            {tk.title}
                          </span>
                          <span className="font-mono text-[10px] text-orange-200">
                            {userMap[tk.assigneeId]?.name?.split(' ')[0] || 'Unassigned'} • {tk.status}
                          </span>
                        </div>
                      ))}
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setQuotingLead(null)}
        >
          <div onClick={(e) => e.stopPropagation()} className="glass-panel w-full max-w-md rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-3d-admin font-display text-lg font-bold text-white">
                Send Quotation to Project Manager
              </h3>
              <button onClick={() => setQuotingLead(null)} className="text-pink-200 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={submitFounderQuote} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-pink-100">
                  Approved Budget (USD) *
                </label>
                <input
                  required
                  type="number"
                  value={quoteForm.quotedBudget}
                  onChange={(e) => setQuoteForm({ ...quoteForm, quotedBudget: Number(e.target.value) })}
                  className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-pink-100">
                  Delivery Timeline *
                </label>
                <input
                  required
                  placeholder="e.g. 4-6 Weeks (3 Milestones)"
                  value={quoteForm.quotedTimeline}
                  onChange={(e) => setQuoteForm({ ...quoteForm, quotedTimeline: e.target.value })}
                  className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-pink-100">
                  Complete Quotation & Commitment Terms *
                </label>
                <textarea
                  required
                  rows={4}
                  value={quoteForm.quotationDetails}
                  onChange={(e) => setQuoteForm({ ...quoteForm, quotationDetails: e.target.value })}
                  className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
              <button
                disabled={savingQuote}
                type="submit"
                className="btn-3d-pink-orange flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold"
              >
                {savingQuote && <Loader2 className="h-4 w-4 animate-spin" />}
                Send Quotation Back to PM
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ASSIGN MILESTONE TASK TO DEVELOPER MODAL */}
      {taskModalProject && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setTaskModalProject(null)}
        >
          <div onClick={(e) => e.stopPropagation()} className="glass-panel w-full max-w-md rounded-3xl p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-3d-admin font-display text-lg font-bold text-white">
                Assign Milestone to Developer
              </h3>
              <button onClick={() => setTaskModalProject(null)} className="text-pink-200 hover:text-white">
                <X className="h-4 w-4" />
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
                <input
                  type="number"
                  placeholder="Invoice $ (0=auto)"
                  value={taskForm.milestoneAmount}
                  onChange={(e) => setTaskForm({ ...taskForm, milestoneAmount: Number(e.target.value) })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-2.5 py-2 text-xs text-white"
                />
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
                className="btn-3d-pink-orange flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold"
              >
                {savingTask && <Loader2 className="h-4 w-4 animate-spin" />}
                Dispatch Milestone to Developer
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
