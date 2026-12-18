import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Camera,
  CheckCircle2,
  Clock,
  Code2,
  DollarSign,
  Edit3,
  FileArchive,
  FolderGit2,
  GitBranch,
  Layers,
  Loader2,
  Lock,
  MessageSquare,
  Search,
  Send,
  Timer,
  Trash2,
  Upload,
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
import { SlipViewerButton } from '../components/SlipAttachment';

const COLUMNS = [
  { name: 'To Do', dot: '#fbcfe8' },
  { name: 'In Progress', dot: '#f472b6' },
  { name: 'Code Review', dot: '#fb923c' },
  { name: 'Done', dot: '#f97316' },
];

const PRIORITY_STYLES = {
  Urgent: 'bg-rose-500/20 text-rose-200 border-rose-400/45',
  High: 'bg-pink-500/20 text-pink-200 border-pink-400/40',
  Medium: 'bg-orange-500/20 text-orange-200 border-orange-400/40',
  Low: 'bg-[#2a1222] text-pink-100/75 border-pink-500/25',
};

export default function DeveloperPanel() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const { t, lang } = useLang();
  const isFr = lang === 'fr';

  const [activeTab, setActiveTab] = useState('board');
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [team, setTeam] = useState([]);
  const [messages, setMessages] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [mySlips, setMySlips] = useState([]);
  const [storageMode, setStorageMode] = useState('mongodb');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [onlyMine, setOnlyMine] = useState(user?.role === 'developer');
  const [search, setSearch] = useState('');
  const [selectedTask, setSelectedTask] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [branchDraft, setBranchDraft] = useState('');
  const [hoursDraft, setHoursDraft] = useState('');
  const [savingMeta, setSavingMeta] = useState(false);
  const [postingComment, setPostingComment] = useState(false);

  // Source File Submission Form (Milestone/Project -> Owner/Co-Founder)
  const [srcForm, setSrcForm] = useState({
    projectId: '',
    taskId: '',
    fileName: '',
    fileUrl: '',
    fileData: '',
    releaseNotes: '',
  });
  const [submittingSrc, setSubmittingSrc] = useState(false);

  // Project Update / Cancel / Delete Controls (Developer Team access)
  const [editingProj, setEditingProj] = useState(null);
  const [projForm, setProjForm] = useState({
    title: '',
    status: 'In Progress',
    progress: 0,
    deadline: '',
    priority: 'High',
    repoUrl: '',
    summary: '',
  });
  const [savingProj, setSavingProj] = useState(false);

  const openEditProject = (proj) => {
    setEditingProj(proj);
    setProjForm({
      title: proj.title || '',
      status: proj.status || 'In Progress',
      progress: proj.progress ?? 0,
      deadline: proj.deadline || '',
      priority: proj.priority || 'High',
      repoUrl: proj.repoUrl || '',
      summary: proj.summary || '',
    });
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

  const saveProjectEdit = async (e) => {
    e.preventDefault();
    if (!editingProj) return;
    setSavingProj(true);
    try {
      const res = await api.patch(`/projects/${editingProj._id}`, projForm);
      setProjects((prev) => prev.map((p) => (p._id === editingProj._id ? res.data : p)));
      setEditingProj(null);
      addToast('Project updated');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save project update', 'error');
    } finally {
      setSavingProj(false);
    }
  };

  const deleteProject = async (id) => {
    if (!window.confirm('Delete this project and all of its tasks? This cannot be undone.')) return;
    try {
      await api.delete(`/projects/${id}`);
      setProjects((prev) => prev.filter((p) => p._id !== id));
      setTasks((prev) => prev.filter((tItem) => tItem.projectId !== id));
      addToast('Project deleted');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete project', 'error');
    }
  };

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [tRes, pRes, uRes, oRes, mRes, dRes, slipRes] = await Promise.all([
        api.get('/tasks'),
        api.get('/projects'),
        api.get('/auth/team'),
        api.get('/admin/overview'),
        api.get('/messages'),
        api.get('/deliverables'),
        api.get('/invoices/my-slips'),
      ]);
      setTasks(tRes.data);
      setProjects(pRes.data);
      setTeam(uRes.data);
      setStorageMode(oRes.data.storageMode);
      setMessages(mRes.data);
      setDeliverables(dRes.data);
      setMySlips(slipRes.data || []);
      if (pRes.data.length > 0) {
        setSrcForm((prev) => (prev.projectId ? prev : { ...prev, projectId: pRes.data[0]._id }));
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to load sprint data', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const projectMap = Object.fromEntries(projects.map((p) => [p._id, p]));
  const userMap = Object.fromEntries(team.map((u) => [u._id, u]));

  const visibleTasks = tasks.filter((tItem) => {
    if (onlyMine && tItem.assigneeId !== user?._id) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const projTitle = (projectMap[tItem.projectId]?.title || '').toLowerCase();
      return (
        tItem.title.toLowerCase().includes(q) ||
        (tItem.branchOrDeliverable || '').toLowerCase().includes(q) ||
        projTitle.includes(q)
      );
    }
    return true;
  });

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      const res = await api.patch(`/tasks/${taskId}`, { status: newStatus });
      setTasks((prev) => prev.map((tItem) => (tItem._id === taskId ? res.data : tItem)));
      if (selectedTask?._id === taskId) setSelectedTask(res.data);
      addToast(
        newStatus === 'Done'
          ? 'Milestone Done — Invoice auto-generated per commitment!'
          : `Moved task to "${newStatus}"`
      );
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update status', 'error');
    }
  };

  const openTaskDrawer = (task) => {
    setSelectedTask(task);
    setBranchDraft(task.branchOrDeliverable || '');
    setHoursDraft(String(task.loggedHours || 0));
  };

  const saveTaskMeta = async (e) => {
    e.preventDefault();
    if (!selectedTask) return;
    setSavingMeta(true);
    try {
      const res = await api.patch(`/tasks/${selectedTask._id}`, {
        branchOrDeliverable: branchDraft,
        loggedHours: Number(hoursDraft) || 0,
      });
      setTasks((prev) => prev.map((tItem) => (tItem._id === selectedTask._id ? res.data : tItem)));
      setSelectedTask(res.data);
      addToast('Engineering update saved');
    } catch (err) {
      addToast(err.response?.data?.message || 'Unable to save update', 'error');
    } finally {
      setSavingMeta(false);
    }
  };

  const quickLogHour = async (delta) => {
    if (!selectedTask) return;
    const nextHours = (Number(selectedTask.loggedHours) || 0) + delta;
    try {
      const res = await api.patch(`/tasks/${selectedTask._id}`, { loggedHours: nextHours });
      setTasks((prev) => prev.map((tItem) => (tItem._id === selectedTask._id ? res.data : tItem)));
      setSelectedTask(res.data);
      setHoursDraft(String(nextHours));
      addToast(`Logged +${delta}h (Total: ${nextHours}h)`);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to log hours', 'error');
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!selectedTask || !commentText.trim()) return;
    setPostingComment(true);
    try {
      const res = await api.post(`/tasks/${selectedTask._id}/comments`, { text: commentText });
      setTasks((prev) => prev.map((tItem) => (tItem._id === selectedTask._id ? res.data : tItem)));
      setSelectedTask(res.data);
      setCommentText('');
      addToast('Comment posted');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to post comment', 'error');
    } finally {
      setPostingComment(false);
    }
  };

  const handleSourceFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      addToast('Max file upload size is 3MB. Use a repository/cloud URL for larger archives.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSrcForm((prev) => ({
        ...prev,
        fileName: prev.fileName || file.name,
        fileData: reader.result,
      }));
    };
    reader.readAsDataURL(file);
  };

  const submitSourceDeliverable = async (e) => {
    e.preventDefault();
    setSubmittingSrc(true);
    try {
      const res = await api.post('/deliverables', srcForm);
      setDeliverables((prev) => [res.data, ...prev]);
      setSrcForm((prev) => ({
        ...prev,
        taskId: '',
        fileName: '',
        fileUrl: '',
        fileData: '',
        releaseNotes: '',
      }));
      addToast(
        isFr
          ? 'Fichier source envoyé au Fondateur / Co-Fondateur pour validation !'
          : 'Source file submitted to Owner / Co-Founder for review!'
      );
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to submit source file', 'error');
    } finally {
      setSubmittingSrc(false);
    }
  };

  const myHours = visibleTasks.reduce((sum, tItem) => sum + (Number(tItem.loggedHours) || 0), 0);
  const myDevBudgetTotal = visibleTasks.reduce((sum, tItem) => sum + (Number(tItem.devMilestoneAmount) || 0), 0);
  const myPaidTotal = mySlips.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
  const completedCount = visibleTasks.filter((tItem) => tItem.status === 'Done').length;
  const reviewCount = visibleTasks.filter((tItem) => tItem.status === 'Code Review').length;
  const unreadMessages = messages.filter((m) => m.senderId !== user?._id && m.status === 'Unread').length;

  return (
    <AdminLayout
      title={isFr ? 'Espace Équipe Développeur' : 'Developer Team Workspace'}
      subtitle={
        isFr
          ? 'Tableau sprint, budget développeur, bordereaux reçus et fichiers sources'
          : 'Sprint execution board, developer budget milestones, payout slips & source delivery'
      }
      storageMode={storageMode}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onRefresh={() => loadData(true)}
      refreshing={refreshing}
      tabs={[
        { id: 'board', label: t('tab_board'), icon: Code2, badge: visibleTasks.length },
        { id: 'projects', label: t('tab_projects'), icon: Layers, badge: projects.length },
        { id: 'slips', label: 'My Budget & Slips', icon: Wallet, badge: mySlips.length },
        { id: 'deliverables', label: t('tab_deliverables'), icon: FileArchive, badge: deliverables.length },
        {
          id: 'instructions',
          label: t('tab_instructions'),
          icon: MessageSquare,
          badge: unreadMessages > 0 ? unreadMessages : messages.length,
        },
        { id: 'photos', label: t('tab_photos'), icon: Camera, badge: team.length },
      ]}
    >
      {/* Clean KPI Strip */}
      <div className="grid grid-cols-2 gap-3 mb-6 sm:gap-4 lg:grid-cols-5">
        {[
          { label: isFr ? 'Tâches Sprint Actives' : 'Active Sprint Tasks', value: visibleTasks.length, icon: Code2, color: '#f472b6' },
          { label: isFr ? 'En Revue de Code' : 'In Code Review', value: reviewCount, icon: GitBranch, color: '#fb923c' },
          { label: isFr ? 'Jalons Terminés' : 'Shipped / Done', value: completedCount, icon: CheckCircle2, color: '#f97316' },
          { label: 'Dev Milestone Budget', value: `$${myDevBudgetTotal.toLocaleString()}`, icon: DollarSign, color: '#38bdf8' },
          { label: 'Paid Payout Slips', value: `$${myPaidTotal.toLocaleString()}`, icon: Wallet, color: '#22c55e' },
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

      {loading ? (
        <div className="flex items-center justify-center h-64 text-sm text-pink-200/80">
          <Loader2 className="w-5 h-5 mr-2 text-pink-400 animate-spin" />
          Loading sprint workspace...
        </div>
      ) : activeTab === 'board' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setOnlyMine(true)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  onlyMine
                    ? 'btn-3d-pink-orange'
                    : 'border border-pink-500/30 bg-[#1e0c18] text-pink-100 hover:border-orange-400/60 hover:text-white'
                }`}
              >
                {isFr ? 'Mes Tâches Assignées' : 'My Assigned Tasks'}
              </button>
              <button
                onClick={() => setOnlyMine(false)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  !onlyMine
                    ? 'btn-3d-pink-orange'
                    : 'border border-pink-500/30 bg-[#1e0c18] text-pink-100 hover:border-orange-400/60 hover:text-white'
                }`}
              >
                {isFr ? `Toutes les Tâches (${tasks.length})` : `All Studio Tasks (${tasks.length})`}
              </button>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute top-2.5 left-3 h-4 w-4 text-pink-200/60" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isFr ? 'Rechercher tâches, projets...' : 'Search tasks, projects, branches...'}
                className="w-full rounded-xl border border-pink-500/25 bg-[#180a14] py-2 pr-3 pl-9 text-xs text-rose-50 outline-none focus:border-orange-400"
              />
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
            {COLUMNS.map((col) => {
              const colTasks = visibleTasks.filter((tItem) => tItem.status === col.name);
              return (
                <div
                  key={col.name}
                  className="flex min-h-[440px] flex-col rounded-2xl border border-pink-500/20 bg-[#160a14]/90 p-4"
                >
                  <div className="flex items-center justify-between pb-3 mb-4 border-b border-pink-500/15">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: col.dot }} />
                      <span className="text-sm font-bold font-display text-rose-50">{col.name}</span>
                    </div>
                    <span className="rounded-full bg-[#281020] px-2.5 py-0.5 font-mono text-xs font-semibold text-orange-300">
                      {colTasks.length}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {colTasks.map((task) => {
                      const proj = projectMap[task.projectId];
                      const assignee = userMap[task.assigneeId];
                      return (
                        <motion.div
                          layout
                          key={task._id}
                          onClick={() => openTaskDrawer(task)}
                          className="p-4 transition cursor-pointer clean-admin-card rounded-xl hover:border-orange-400/55"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.Medium
                              }`}
                            >
                              {task.priority}
                            </span>
                            <span className="font-mono text-[10px] text-pink-200/80">
                              {task.loggedHours || 0}/{task.estimatedHours || 8}h
                            </span>
                          </div>

                          <h4 className="mt-2.5 text-sm font-semibold text-white">
                            #{task.milestoneOrder || 1} {task.title}
                          </h4>
                          <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-medium text-orange-300">
                            <span className="truncate">{proj?.title || 'CodePulse Project'}</span>
                            <span className="shrink-0 rounded bg-sky-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-200">
                              Dev: ${Number(task.devMilestoneAmount || 0).toLocaleString()}
                            </span>
                          </div>
                          {task.isLocked ? (
                            <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/10 px-2 py-1 text-[10px] font-semibold text-amber-200">
                              <Lock className="w-3 h-3 shrink-0" />
                              <span className="truncate">Locked ({task.durationDays || 7}d timer starts after prior paid)</span>
                            </div>
                          ) : task.clientApprovalStatus === 'Approved & Paid' ? (
                            <div className="mt-2 rounded-lg bg-emerald-500/15 px-2 py-1 font-mono text-[10px] font-bold text-emerald-300">
                              Client Approved &amp; Paid ✓
                            </div>
                          ) : (
                            <div className="mt-2 flex items-center justify-between rounded-lg bg-[#120710] px-2 py-1 font-mono text-[10px] text-lime-200">
                              <span>Active ({task.durationDays || 7}d)</span>
                              <span>{task.dueDate ? `Due ${task.dueDate}` : 'Timer Active'}</span>
                            </div>
                          )}

                          {task.branchOrDeliverable && (
                            <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-[#120710] px-2.5 py-1.5 font-mono text-[10px] text-pink-100">
                              <GitBranch className="w-3 h-3 text-pink-400 shrink-0" />
                              <span className="truncate">{task.branchOrDeliverable}</span>
                            </div>
                          )}

                          <div
                            className="mt-3 flex items-center justify-between border-t border-pink-500/15 pt-2.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span className="text-[11px] text-pink-100/85">
                              {assignee?.name?.split(' ')[0] || 'Unassigned'}
                            </span>
                            <select
                              disabled={Boolean(task.isLocked)}
                              value={task.status}
                              onChange={(e) => updateTaskStatus(task._id, e.target.value)}
                              title={task.isLocked ? task.lockedReason : 'Change status'}
                              className="rounded-lg border border-pink-500/30 bg-[#120710] px-2 py-1 text-[11px] text-white outline-none focus:border-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {COLUMNS.map((c) => (
                                <option key={c.name} value={c.name}>
                                  {c.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </motion.div>
                      );
                    })}
                    {colTasks.length === 0 && (
                      <div className="p-6 text-xs text-center border border-dashed rounded-xl border-pink-500/20 text-pink-200/60">
                        No tasks in {col.name}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      ) : activeTab === 'deliverables' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Submit Source File to Owner / Co-Founder */}
          <div className="p-6 clean-admin-card rounded-2xl lg:col-span-5">
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-orange-300 uppercase">
              <FileArchive className="w-4 h-4 text-pink-300" />
              {isFr ? 'Livrer Fichiers Sources' : 'Submit Source File'}
            </div>
            <h3 className="mt-2 text-lg font-bold text-white text-3d-admin font-display">
              {isFr
                ? 'Envoyer au Fondateur / Co-Fondateur pour Revue'
                : 'Send Completed Source File to Owner / Co-Founder'}
            </h3>
            <p className="mt-1 text-xs text-pink-100/85">
              {isFr
                ? 'Après validation par le Fondateur ou Co-Fondateur, le fichier est transmis au Chef de Projet puis au Client.'
                : 'Once reviewed by the Owner or Co-Founder, the approved source package routes to the Project Manager for client delivery.'}
            </p>

            <form onSubmit={submitSourceDeliverable} className="mt-5 space-y-3.5">
              <div>
                <label className="block mb-1 text-xs font-medium text-pink-100">
                  {isFr ? 'Projet *' : 'Project *'}
                </label>
                <select
                  required
                  value={srcForm.projectId}
                  onChange={(e) => setSrcForm({ ...srcForm, projectId: e.target.value })}
                  className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2.5 text-xs text-white outline-none focus:border-orange-400"
                >
                  <option value="">Select Project</option>
                  {projects.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.title} ({p.clientName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block mb-1 text-xs font-medium text-pink-100">
                  {isFr ? 'Jalon / Tâche (Optionnel)' : 'Completed Milestone (Optional)'}
                </label>
                <select
                  value={srcForm.taskId}
                  onChange={(e) => setSrcForm({ ...srcForm, taskId: e.target.value })}
                  className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2.5 text-xs text-white outline-none focus:border-orange-400"
                >
                  <option value="">Full Project Source Build</option>
                  {tasks
                    .filter((tItem) => !srcForm.projectId || tItem.projectId === srcForm.projectId)
                    .map((tItem) => (
                      <option key={tItem._id} value={tItem._id}>
                        {tItem.title} ({tItem.status})
                      </option>
                    ))}
                </select>
              </div>

              <input
                required
                placeholder="Package / File Name (e.g. codepulse-v1.0-source.zip) *"
                value={srcForm.fileName}
                onChange={(e) => setSrcForm({ ...srcForm, fileName: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-xs text-white outline-none focus:border-orange-400"
              />

              <div className="rounded-xl border border-pink-500/25 bg-[#140811] p-3">
                <label className="mb-2 block text-[11px] font-semibold text-pink-100">
                  Upload Archive / Source File (up to 3MB) or Paste Repo / Download URL
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-pink-400/40 bg-pink-500/20 px-3 py-1.5 text-xs font-semibold text-white hover:bg-orange-500/25">
                    <Upload className="h-3.5 w-3.5" />
                    Choose File
                    <input type="file" onChange={handleSourceFileSelect} className="hidden" />
                  </label>
                  {srcForm.fileData && (
                    <span className="font-mono text-[10px] text-orange-200">File attached cleanly</span>
                  )}
                </div>
                <input
                  placeholder="https://github.com/org/repo or Google Drive / S3 archive link"
                  value={srcForm.fileUrl}
                  onChange={(e) => setSrcForm({ ...srcForm, fileUrl: e.target.value })}
                  className="mt-2.5 w-full rounded-lg border border-pink-500/25 bg-[#10060d] px-3 py-2 font-mono text-xs text-white outline-none focus:border-orange-400"
                />
              </div>

              <textarea
                rows={3}
                placeholder="Release notes, build instructions, commit SHA..."
                value={srcForm.releaseNotes}
                onChange={(e) => setSrcForm({ ...srcForm, releaseNotes: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-xs text-white outline-none focus:border-orange-400"
              />

              <button
                disabled={submittingSrc}
                type="submit"
                className="flex items-center justify-center w-full gap-2 py-3 text-xs font-bold btn-3d-pink-orange rounded-xl disabled:opacity-60"
              >
                {submittingSrc ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {isFr ? 'Soumettre pour Validation' : 'Submit Source File for Executive Review'}
              </button>
            </form>
          </div>

          {/* Submitted Source Files Tracking */}
          <div className="p-6 clean-admin-card rounded-2xl lg:col-span-7">
            <h3 className="mb-4 text-lg font-bold text-white text-3d-admin font-display">
              {isFr ? `Mes Fichiers Soumis (${deliverables.length})` : `Submitted Source Packages (${deliverables.length})`}
            </h3>
            <div className="space-y-3">
              {deliverables.length === 0 ? (
                <div className="p-6 text-xs text-center border border-dashed rounded-xl border-pink-500/25 text-pink-100/75">
                  No source packages submitted yet.
                </div>
              ) : (
                deliverables.map((d) => (
                  <div key={d._id} className="rounded-2xl border border-pink-500/25 bg-[#140811] p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-bold text-white">{d.fileName}</span>
                        <div className="text-[11px] text-orange-300">
                          {d.projectTitle} • {d.milestoneTitle}
                        </div>
                      </div>
                      <span className="rounded-full bg-pink-500/20 px-3 py-1 font-mono text-[10px] font-bold text-orange-200 ring-1 ring-orange-400/35">
                        {d.stage}
                      </span>
                    </div>
                    {d.releaseNotes && <p className="mt-2 text-pink-100/85">{d.releaseNotes}</p>}
                    {d.reviewNotes && (
                      <div className="mt-2 rounded-lg border border-orange-400/30 bg-[#1f0c18] p-2 text-[11px] text-orange-100">
                        <span className="font-bold text-orange-300">{d.reviewedByName}:</span> {d.reviewNotes}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : activeTab === 'instructions' ? (
        <InstructionsHub
          messages={messages}
          projects={projects}
          team={team}
          onMessageCreated={(msg) => setMessages((prev) => [msg, ...prev])}
          onMessageUpdated={(updated) =>
            setMessages((prev) => prev.map((m) => (m._id === updated._id ? updated : m)))
          }
        />
      ) : activeTab === 'photos' ? (
        <TeamPhotosView
          team={team}
          onMemberUpdated={(updated) =>
            setTeam((prev) => prev.map((m) => (m._id === updated._id ? updated : m)))
          }
        />
      ) : activeTab === 'slips' ? (
        <div className="space-y-6">
          <div className="p-6 clean-admin-card rounded-2xl">
            <h3 className="flex items-center gap-2 text-lg font-bold text-white text-3d-admin font-display">
              <Wallet className="w-5 h-5 text-sky-300" />
              Developer Budget Milestones ({visibleTasks.length}) &amp; Payment Slips ({mySlips.length})
            </h3>
            <p className="mt-1 text-xs text-pink-100/85">
              Only your dedicated Developer Budget milestones and direct payment slips sent by the Owner / Co-Founder appear here.
            </p>

            <div className="grid gap-4 mt-5 md:grid-cols-2">
              <div className="rounded-2xl border border-sky-400/25 bg-[#140811] p-4">
                <div className="mb-3 font-mono text-xs font-bold uppercase text-sky-300">
                  Developer Milestone Allocations (${myDevBudgetTotal.toLocaleString()})
                </div>
                <div className="space-y-2 text-xs">
                  {visibleTasks.length === 0 ? (
                    <div className="text-pink-100/70">No developer milestones assigned yet.</div>
                  ) : (
                    visibleTasks.map((tk) => (
                      <div key={tk._id} className="flex items-center justify-between rounded-xl bg-[#1e0b18] px-3 py-2">
                        <div>
                          <div className="font-semibold text-white">{tk.title}</div>
                          <div className="text-[10px] text-orange-300">
                            {projectMap[tk.projectId]?.title || 'Project'} • {tk.status}
                          </div>
                        </div>
                        <span className="font-mono font-bold text-sky-200">
                          ${Number(tk.devMilestoneAmount || 0).toLocaleString()}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-emerald-400/25 bg-[#140811] p-4">
                <div className="mb-3 font-mono text-xs font-bold uppercase text-emerald-300">
                  My Payment Slips from Owner / Co-Founder (${myPaidTotal.toLocaleString()})
                </div>
                <div className="space-y-2.5 text-xs">
                  {mySlips.length === 0 ? (
                    <div className="text-pink-100/70">No payout slips sent to you yet.</div>
                  ) : (
                    mySlips.map((sl) => (
                      <div key={sl._id} className="rounded-xl border border-emerald-400/25 bg-[#1e0b18] p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-emerald-300">{sl.invoiceNumber}</span>
                          <span className="text-base font-extrabold text-white font-display">
                            ${Number(sl.amount || 0).toLocaleString()}
                          </span>
                        </div>
                        <div className="mt-1 font-semibold text-white">{sl.projectTitle} — {sl.milestoneTitle}</div>
                        <div className="mt-0.5 text-[11px] text-pink-100/80">
                          {sl.paymentMethod} • Ref #{sl.paymentReference} • Sent by {sl.senderName}
                        </div>
                        {sl.slipData && (
                          <div className="mt-2">
                            <SlipViewerButton slipData={sl.slipData} slipFileName={sl.slipFileName} />
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {projects.map((proj) => {
            const projTasks = tasks.filter((tItem) => tItem.projectId === proj._id);
            return (
              <div key={proj._id} className="p-6 clean-admin-card rounded-2xl">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-orange-300">
                      {proj.serviceCategory}
                    </span>
                    <h3 className="mt-1 text-xl font-bold text-white font-display">{proj.title}</h3>
                    <div className="text-xs text-pink-200/80">
                      Client: {proj.clientName} • <span className="font-mono font-bold text-sky-300">Dev Budget: ${Number(proj.developerBudget || 0).toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={proj.status}
                      onChange={(e) =>
                        quickUpdateProject(proj._id, { status: e.target.value }, `Project marked "${e.target.value}"`)
                      }
                      className="rounded-xl border border-pink-400/35 bg-[#120710] px-2.5 py-1 text-xs font-semibold text-white outline-none focus:border-orange-400"
                    >
                      {['Discovery', 'Deal Finalized', 'In Progress', 'Review', 'Completed', 'On Hold', 'Cancelled'].map(
                        (st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        )
                      )}
                    </select>
                    <button
                      type="button"
                      onClick={() => openEditProject(proj)}
                      className="rounded-lg border border-pink-400/35 bg-[#120710] p-1.5 text-pink-200 hover:border-orange-400 hover:text-orange-200"
                      title="Edit / Update Project"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    {proj.status !== 'Cancelled' && (
                      <button
                        type="button"
                        onClick={() => quickUpdateProject(proj._id, { status: 'Cancelled' }, 'Project cancelled')}
                        className="rounded-lg border border-amber-400/40 bg-amber-500/15 p-1.5 text-amber-200 hover:bg-amber-500/30"
                        title="Cancel Project"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => deleteProject(proj._id)}
                      className="rounded-lg border border-rose-500/40 bg-rose-500/15 p-1.5 text-rose-200 hover:bg-rose-500/30"
                      title="Delete Project"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-sm text-pink-100/85">{proj.summary}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {(proj.techStack || []).map((tItem) => (
                    <span
                      key={tItem}
                      className="rounded-md bg-[#120710] px-2.5 py-0.5 font-mono text-[11px] text-orange-200 ring-1 ring-pink-500/25"
                    >
                      {tItem}
                    </span>
                  ))}
                </div>

                <div className="mt-5">
                  <div className="mb-1.5 flex justify-between text-xs text-pink-200/80">
                    <span>Sprint Completion ({projTasks.length} tasks)</span>
                    <span className="font-mono font-semibold text-orange-300">{proj.progress}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[#120710]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-pink-500 via-rose-500 to-orange-400"
                      style={{ width: `${proj.progress}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 mt-4 text-xs border-t border-pink-500/15 text-pink-200/80">
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-pink-400" />
                    Deadline: {proj.deadline || 'TBD'}
                  </span>
                  {proj.repoUrl && (
                    <span className="flex items-center gap-1 font-mono text-orange-300">
                      <FolderGit2 className="h-3.5 w-3.5" />
                      {proj.repoUrl.replace('https://', '')}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Task Detail Modal */}
      {selectedTask && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setSelectedTask(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl p-6"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="font-mono text-xs text-orange-300">
                  {projectMap[selectedTask.projectId]?.title}
                </div>
                <h3 className="mt-1 text-xl font-bold text-white font-display">
                  {selectedTask.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedTask(null)}
                className="rounded-lg border border-pink-500/30 p-1.5 text-pink-200 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-3 text-sm text-pink-100/85">{selectedTask.description}</p>

            {/* Quick Status & Hour Log Bar */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-pink-500/20 bg-[#140811] p-3">
              <div className="flex items-center gap-2">
                <span className="text-xs text-pink-200/80">Status:</span>
                <select
                  value={selectedTask.status}
                  onChange={(e) => updateTaskStatus(selectedTask._id, e.target.value)}
                  className="rounded-lg border border-pink-500/30 bg-[#10060d] px-2.5 py-1.5 text-xs text-white outline-none focus:border-orange-400"
                >
                  {COLUMNS.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => quickLogHour(1)}
                  className="rounded-lg border border-pink-400/35 bg-pink-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-pink-200 hover:bg-orange-500/20 hover:text-orange-200"
                >
                  +1h
                </button>
                <button
                  type="button"
                  onClick={() => quickLogHour(2)}
                  className="rounded-lg border border-orange-400/35 bg-orange-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-orange-200 hover:bg-pink-500/20 hover:text-pink-200"
                >
                  +2h
                </button>
              </div>
            </div>

            <form onSubmit={saveTaskMeta} className="mt-4 space-y-3 rounded-2xl border border-pink-500/20 bg-[#180a14] p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block mb-1 text-xs text-pink-100/85">
                    Git Branch / CAD Artifact
                  </label>
                  <input
                    value={branchDraft}
                    onChange={(e) => setBranchDraft(e.target.value)}
                    placeholder="feat/ai-agent-v2"
                    className="w-full rounded-xl border border-pink-500/25 bg-[#10060d] px-3 py-2 font-mono text-xs text-white outline-none focus:border-orange-400"
                  />
                </div>
                <div>
                  <label className="block mb-1 text-xs text-pink-100/85">
                    Logged Hours (Est: {selectedTask.estimatedHours}h)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={hoursDraft}
                    onChange={(e) => setHoursDraft(e.target.value)}
                    className="w-full rounded-xl border border-pink-500/25 bg-[#10060d] px-3 py-2 font-mono text-xs text-white outline-none focus:border-orange-400"
                  />
                </div>
              </div>
              <button
                disabled={savingMeta}
                type="submit"
                className="flex items-center gap-2 px-4 py-2 text-xs font-bold btn-3d-pink-orange rounded-xl disabled:opacity-60"
              >
                {savingMeta && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Save Engineering Update
              </button>
            </form>

            {/* Comments */}
            <div className="mt-5">
              <div className="flex items-center gap-2 mb-3 text-xs font-semibold text-pink-100">
                <MessageSquare className="w-4 h-4 text-orange-400" />
                Engineering Notes ({selectedTask.comments?.length || 0})
              </div>
              <div className="pr-1 space-y-2 overflow-y-auto max-h-40">
                {(selectedTask.comments || []).map((c, idx) => (
                  <div key={idx} className="rounded-xl border border-pink-500/20 bg-[#140811] p-3 text-xs">
                    <div className="flex justify-between text-pink-200/80">
                      <span className="font-semibold text-white">{c.authorName}</span>
                      <span className="font-mono text-orange-300 uppercase">{c.authorRole}</span>
                    </div>
                    <p className="mt-1 text-pink-100/90">{c.text}</p>
                  </div>
                ))}
                {(!selectedTask.comments || selectedTask.comments.length === 0) && (
                  <div className="text-xs text-pink-200/60">No comments yet.</div>
                )}
              </div>

              <form onSubmit={submitComment} className="flex gap-2 mt-3">
                <input
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Post commit note or blocker..."
                  className="flex-1 rounded-xl border border-pink-500/25 bg-[#140811] px-3.5 py-2 text-xs text-white outline-none focus:border-orange-400"
                />
                <button
                  disabled={postingComment}
                  type="submit"
                  className="btn-3d-pink-orange flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
                >
                  {postingComment ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  Post
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
      {/* Project Edit / Update Modal (Developer Team) */}
      {editingProj && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setEditingProj(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white text-3d-admin font-display">
                Update Project Details
              </h3>
              <button onClick={() => setEditingProj(null)} className="text-pink-200 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={saveProjectEdit} className="mt-4 space-y-3">
              <input
                required
                placeholder="Project Title"
                value={projForm.title}
                onChange={(e) => setProjForm({ ...projForm, title: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
              />
              <div className="grid grid-cols-3 gap-2.5">
                <select
                  value={projForm.status}
                  onChange={(e) => setProjForm({ ...projForm, status: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-2.5 py-2 text-xs text-white"
                >
                  {['Discovery', 'Deal Finalized', 'In Progress', 'Review', 'Completed', 'On Hold', 'Cancelled'].map(
                    (s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    )
                  )}
                </select>
                <input
                  type="number"
                  min={0}
                  max={100}
                  placeholder="Progress %"
                  value={projForm.progress}
                  onChange={(e) => setProjForm({ ...projForm, progress: Number(e.target.value) })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-xs text-white"
                />
                <input
                  type="date"
                  value={projForm.deadline}
                  onChange={(e) => setProjForm({ ...projForm, deadline: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-2.5 py-2 text-xs text-white"
                />
              </div>
              <input
                placeholder="Repository URL"
                value={projForm.repoUrl}
                onChange={(e) => setProjForm({ ...projForm, repoUrl: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-xs text-white"
              />
              <textarea
                rows={3}
                placeholder="Summary / Technical status"
                value={projForm.summary}
                onChange={(e) => setProjForm({ ...projForm, summary: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-sm text-white"
              />
              <button
                disabled={savingProj}
                type="submit"
                className="flex items-center justify-center w-full gap-2 py-3 text-sm font-bold btn-3d-pink-orange rounded-xl"
              >
                {savingProj && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Project Update
              </button>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}