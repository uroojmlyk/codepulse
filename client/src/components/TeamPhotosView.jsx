import { useState } from 'react';
import { Camera, Crown, Briefcase, Code2, Edit3, Loader2, Trash2, X } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import PhotoUploader from './PhotoUploader';
import { ROLE_LABELS } from '../lib/icons';

const ROLE_META = {
  owner: { label: 'Owner / Founder', icon: Crown, color: '#f97316' },
  cofounder: { label: 'Co-Founder', icon: Crown, color: '#ec4899' },
  pm: { label: 'Project Manager', icon: Briefcase, color: '#fb923c' },
  developer: { label: 'Developer Team', icon: Code2, color: '#f472b6' },
};

export default function TeamPhotosView({ team = [], onMemberUpdated, onMemberDeleted }) {
  const { user: currentUser, setUser } = useAuth();
  const { addToast } = useToast();
  const [roleFilter, setRoleFilter] = useState('all');
  const [editingMember, setEditingMember] = useState(null);
  const [photoDraft, setPhotoDraft] = useState('');
  const [nameDraft, setNameDraft] = useState('');
  const [emailDraft, setEmailDraft] = useState('');
  const [phoneDraft, setPhoneDraft] = useState('');
  const [roleDraft, setRoleDraft] = useState('developer');
  const [titleDraft, setTitleDraft] = useState('');
  const [specialtyDraft, setSpecialtyDraft] = useState('');
  const [rateDraft, setRateDraft] = useState(75);
  const [saving, setSaving] = useState(false);

  const isExecutive = currentUser?.role === 'owner' || currentUser?.role === 'cofounder';

  const canEditMember = (member) => {
    if (!currentUser) return false;
    if (member._id === currentUser._id) return true;
    if (currentUser.role === 'owner') return true;
    if (currentUser.role === 'cofounder' && member.role !== 'owner') return true;
    return false;
  };

  const canDeleteMember = (member) => {
    if (!currentUser || !isExecutive) return false;
    if (member._id === currentUser._id) return false;
    if (currentUser.role === 'cofounder' && member.role === 'owner') return false;
    return true;
  };

  const openEditor = (member) => {
    setEditingMember(member);
    setPhotoDraft(member.photoUrl || '');
    setNameDraft(member.name || '');
    setEmailDraft(member.email || '');
    setPhoneDraft(member.phone || '');
    setRoleDraft(member.role || 'developer');
    setTitleDraft(member.title || '');
    setSpecialtyDraft(member.specialty || '');
    setRateDraft(member.hourlyRate ?? 75);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editingMember) return;
    setSaving(true);
    try {
      let res;
      if (isExecutive) {
        const payload = {
          photoUrl: photoDraft,
          name: nameDraft,
          phone: phoneDraft,
          title: titleDraft,
          specialty: specialtyDraft,
          hourlyRate: Number(rateDraft) || 0,
        };
        if (emailDraft.trim()) payload.email = emailDraft.trim();
        if (editingMember._id !== currentUser?._id) {
          payload.role = roleDraft;
        }
        res = await api.patch(`/admin/users/${editingMember._id}`, payload);
      } else {
        res = await api.patch(`/auth/team/${editingMember._id}/photo`, {
          photoUrl: photoDraft,
          name: nameDraft,
          title: titleDraft,
          specialty: specialtyDraft,
        });
      }
      onMemberUpdated(res.data);
      if (res.data._id === currentUser?._id) {
        setUser(res.data);
        localStorage.setItem('codepulse_user', JSON.stringify(res.data));
      }
      addToast(`Updated ${res.data.name} (${ROLE_LABELS[res.data.role] || res.data.role})`);
      setEditingMember(null);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update member', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (member) => {
    if (!window.confirm(`Remove ${member.name} from the team? This cannot be undone.`)) return;
    if (!canDeleteMember(member)) return;
    try {
      await api.delete(`/admin/users/${member._id}`);
      if (onMemberDeleted) onMemberDeleted(member._id);
      addToast(`Removed ${member.name} from team`);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to remove team member', 'error');
    }
  };

  const filteredTeam =
    roleFilter === 'all' ? team : team.filter((m) => m.role === roleFilter);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-lg font-bold text-white text-3d-admin font-display">
            Team & Leadership Pictures (Displayed Live on Website)
          </h2>
          <p className="text-xs text-pink-100/85">
            {isExecutive
              ? 'As Owner / Co-Founder, you have exclusive control to edit profiles, change roles, update pictures, or delete any Developer Team member or Project Manager.'
              : 'Update your own picture and view the active studio team roster.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: `All (${team.length})` },
            { id: 'developer', label: `Developers (${team.filter((m) => m.role === 'developer').length})` },
            { id: 'pm', label: `Project Managers (${team.filter((m) => m.role === 'pm').length})` },
            { id: 'cofounder', label: `Co-Founders (${team.filter((m) => m.role === 'cofounder').length})` },
            { id: 'owner', label: `Owners (${team.filter((m) => m.role === 'owner').length})` },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setRoleFilter(f.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                roleFilter === f.id
                  ? 'btn-3d-pink-orange'
                  : 'border border-pink-500/30 bg-[#1b0b16] text-pink-100 hover:border-orange-400/55 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filteredTeam.map((member) => {
          const meta = ROLE_META[member.role] || ROLE_META.developer;
          const Icon = meta.icon;
          const editable = canEditMember(member);
          return (
            <div key={member._id} className="flex flex-col justify-between p-5 clean-admin-card rounded-2xl">
              <div>
                <div className="flex items-center gap-4">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-pink-400/60 bg-[#26101f]">
                    {member.photoUrl ? (
                      <img
                        src={member.photoUrl}
                        alt={member.name}
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      <div
                        className="flex items-center justify-center w-full h-full text-xl font-bold text-white font-display"
                        style={{ background: member.avatarColor || meta.color }}
                      >
                        {member.name?.charAt(0) || 'C'}
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase"
                      style={{ background: `${meta.color}22`, color: meta.color }}
                    >
                      <Icon className="w-3 h-3" />
                      {ROLE_LABELS[member.role] || member.role}
                    </span>
                    <h3 className="mt-1 text-base font-bold truncate font-display text-rose-50">
                      {member.name}
                    </h3>
                    <div className="text-xs truncate text-pink-200/70">{member.title}</div>
                  </div>
                </div>

                <div className="mt-3 rounded-xl border border-pink-500/15 bg-[#140811] px-3 py-2 text-[11px] text-pink-100/80">
                  {member.specialty || 'Full-Spectrum Engineering'}
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 mt-4 border-t border-pink-500/15">
                <span className="font-mono text-[11px] font-medium text-pink-100/85">
                  {member.photoUrl ? 'Photo Live on Site' : 'No Photo Yet'}
                </span>
                <div className="flex items-center gap-1.5">
                  {editable ? (
                    <button
                      onClick={() => openEditor(member)}
                      className="btn-3d-pink-orange inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
                    >
                      {isExecutive ? <Edit3 className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
                      {isExecutive ? 'Edit / Role / Photo' : member.photoUrl ? 'Change My Picture' : 'Add My Picture'}
                    </button>
                  ) : (
                    <span className="text-[11px] text-pink-100/70">View Only</span>
                  )}
                  {canDeleteMember(member) && (
                    <button
                      type="button"
                      onClick={() => handleDelete(member)}
                      className="rounded-xl border border-rose-500/40 bg-rose-500/15 p-1.5 text-rose-200 hover:bg-rose-500/30"
                      title="Delete Team Member"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {editingMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setEditingMember(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md p-6 glass-panel rounded-3xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="font-mono text-[11px] uppercase text-orange-300">
                  {ROLE_LABELS[editingMember.role]}
                </div>
                <h3 className="text-xl font-bold font-display text-rose-50">
                  Update Picture & Profile
                </h3>
              </div>
              <button
                onClick={() => setEditingMember(null)}
                className="text-pink-200 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <PhotoUploader
                value={photoDraft}
                onChange={setPhotoDraft}
                name={nameDraft}
                label="Upload or Link Picture"
              />
              <div>
                <label className="block mb-1 text-xs text-pink-200/75">Display Name</label>
                <input
                  required
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="w-full rounded-xl border border-pink-500/25 bg-[#140811] px-3.5 py-2 text-sm text-rose-50 outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="block mb-1 text-xs text-pink-200/75">Title</label>
                <input
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  className="w-full rounded-xl border border-pink-500/25 bg-[#140811] px-3.5 py-2 text-sm text-rose-50 outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="block mb-1 text-xs text-pink-200/75">Specialty</label>
                <input
                  value={specialtyDraft}
                  onChange={(e) => setSpecialtyDraft(e.target.value)}
                  className="w-full rounded-xl border border-pink-500/25 bg-[#140811] px-3.5 py-2 text-sm text-rose-50 outline-none focus:border-orange-400"
                />
              </div>
              {isExecutive && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block mb-1 text-xs text-pink-200/75">Role</label>
                      <select
                        disabled={editingMember._id === currentUser?._id}
                        value={roleDraft}
                        onChange={(e) => setRoleDraft(e.target.value)}
                        className="w-full rounded-xl border border-pink-500/25 bg-[#140811] px-3 py-2 text-xs text-white outline-none disabled:opacity-60"
                      >
                        <option value="developer">Developer Team</option>
                        <option value="pm">Project Manager</option>
                        <option value="cofounder">Co-Founder</option>
                        {currentUser?.role === 'owner' && <option value="owner">Owner / Founder</option>}
                      </select>
                    </div>
                    <div>
                      <label className="block mb-1 text-xs text-pink-200/75">Rate ($/hr)</label>
                      <input
                        type="number"
                        value={rateDraft}
                        onChange={(e) => setRateDraft(Number(e.target.value))}
                        className="w-full rounded-xl border border-pink-500/25 bg-[#140811] px-3 py-2 text-xs text-white outline-none"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="email"
                      placeholder="Email"
                      value={emailDraft}
                      onChange={(e) => setEmailDraft(e.target.value)}
                      className="rounded-xl border border-pink-500/25 bg-[#140811] px-3 py-2 text-xs text-white outline-none"
                    />
                    <input
                      placeholder="Phone"
                      value={phoneDraft}
                      onChange={(e) => setPhoneDraft(e.target.value)}
                      className="rounded-xl border border-pink-500/25 bg-[#140811] px-3 py-2 text-xs text-white outline-none"
                    />
                  </div>
                </>
              )}
              <button
                disabled={saving}
                type="submit"
                className="flex items-center justify-center w-full gap-2 py-3 text-sm font-bold text-white shadow-lg rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-orange-500 shadow-pink-500/25 disabled:opacity-60"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                Save & Publish to Website
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}