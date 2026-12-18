import { useState } from 'react';
import { CheckCheck, Edit3, Loader2, MessageSquare, Send, Trash2, X } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLang } from '../context/LanguageContext';

const ROLE_LABELS_MAP = {
  developer: 'Developer Team',
  pm: 'Project Manager',
  cofounder: 'Co-Founder',
  owner: 'Owner / Founder',
  both: 'Co-Founder & Founder',
  all: 'All Studio Team',
};

export default function InstructionsHub({
  messages = [],
  projects = [],
  team = [],
  onMessageCreated,
  onMessageUpdated,
  onMessageDeleted,
}) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const { lang } = useLang();
  const isFr = lang === 'fr';
  const isExecutive = user?.role === 'owner' || user?.role === 'cofounder';
  const [editingMsg, setEditingMsg] = useState(null);

  const saveMessageEdit = async (e) => {
    e.preventDefault();
    if (!editingMsg) return;
    try {
      const res = await api.patch(`/messages/${editingMsg._id}`, {
        subject: editingMsg.subject,
        body: editingMsg.body,
      });
      if (onMessageUpdated) onMessageUpdated(res.data);
      setEditingMsg(null);
      addToast('Message updated');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update message', 'error');
    }
  };

  const deleteMessage = async (id) => {
    if (!window.confirm('Delete this message? This cannot be undone.')) return;
    try {
      await api.delete(`/messages/${id}`);
      if (onMessageDeleted) onMessageDeleted(id);
      addToast('Message deleted');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete message', 'error');
    }
  };

  const [form, setForm] = useState({
    recipientRole: user?.role === 'developer' ? 'both' : 'developer',
    recipientId: '',
    projectId: '',
    type: user?.role === 'developer' ? 'Progress Update' : 'Instruction',
    subject: '',
    body: '',
  });
  const [sending, setSending] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replyingId, setReplyingId] = useState('');

  const handleSend = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const res = await api.post('/messages', form);
      onMessageCreated(res.data);
      setForm((prev) => ({ ...prev, subject: '', body: '' }));
      addToast(isFr ? 'Instruction / message envoyé !' : 'Instruction / message sent!');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to send message', 'error');
    } finally {
      setSending(false);
    }
  };

  const acknowledgeOrReply = async (msgId, status = 'Acknowledged', replyText) => {
    setReplyingId(msgId);
    try {
      const payload = { status };
      if (replyText && replyText.trim()) {
        payload.replyText = replyText.trim();
      }
      const res = await api.patch(`/messages/${msgId}`, payload);
      onMessageUpdated(res.data);
      setReplyDrafts((prev) => ({ ...prev, [msgId]: '' }));
      addToast(replyText ? (isFr ? 'Réponse envoyée' : 'Reply sent') : (isFr ? 'Marqué lu' : 'Updated status'));
    } catch (err) {
      addToast(err.response?.data?.message || 'Action failed', 'error');
    } finally {
      setReplyingId('');
    }
  };

  const inbox = messages.filter((m) => m.senderId !== user?._id);
  const sent = messages.filter((m) => m.senderId === user?._id);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Compose Instruction / Message */}
      <div className="p-6 clean-admin-card rounded-2xl lg:col-span-5">
        <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-orange-300 uppercase">
          <Send className="w-4 h-4 text-pink-300" />
          {isFr ? 'Envoyer une Instruction / Message' : 'Send Instruction / Message'}
        </div>
        <h3 className="mt-2 text-lg font-bold text-white text-3d-admin font-display">
          {isFr
            ? 'Communication Équipe & Direction'
            : 'Direct Instructions & Team Messaging'}
        </h3>
        <p className="mt-1 text-xs text-pink-100/85">
          {isFr
            ? 'Envoyez des instructions, mises à jour ou messages entre Développeur, Chef de Projet, Co-Fondateur et Fondateur.'
            : 'Send instructions, milestone updates, or blockers across Developer, Project Manager, Co-Founder, and Owner.'}
        </p>

        <form onSubmit={handleSend} className="mt-5 space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block mb-1 text-xs font-medium text-pink-100">
                {isFr ? 'Rôle Destinataire' : 'Target Role'}
              </label>
              <select
                value={form.recipientRole}
                onChange={(e) => setForm({ ...form, recipientRole: e.target.value, recipientId: '' })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-xs text-white outline-none focus:border-orange-400"
              >
                <option value="both">Co-Founder & Founder</option>
                <option value="owner">Owner / Founder Only</option>
                <option value="cofounder">Co-Founder Only</option>
                <option value="pm">Project Manager</option>
                <option value="developer">Developer Team</option>
                <option value="all">All Studio Team</option>
              </select>
            </div>
            <div>
              <label className="block mb-1 text-xs font-medium text-pink-100">
                {isFr ? 'Type' : 'Message Type'}
              </label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-xs text-white outline-none focus:border-orange-400"
              >
                <option value="Instruction">Instruction</option>
                <option value="Progress Update">Progress Update</option>
                <option value="Milestone Ready">Milestone Ready</option>
                <option value="Blocker">Blocker</option>
                <option value="Direct Message">Direct Message</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block mb-1 text-xs font-medium text-pink-100">
                {isFr ? 'Membre Spécifique (Optionnel)' : 'Specific Person (Optional)'}
              </label>
              <select
                value={form.recipientId}
                onChange={(e) => setForm({ ...form, recipientId: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-xs text-white outline-none focus:border-orange-400"
              >
                <option value="">{isFr ? 'Tout le rôle sélectionné' : 'Anyone in Target Role'}</option>
                {team
                  .filter((u) => u._id !== user?._id)
                  .map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.role.toUpperCase()})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block mb-1 text-xs font-medium text-pink-100">
                {isFr ? 'Projet Lié (Optionnel)' : 'Related Project (Optional)'}
              </label>
              <select
                value={form.projectId}
                onChange={(e) => setForm({ ...form, projectId: e.target.value })}
                className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-xs text-white outline-none focus:border-orange-400"
              >
                <option value="">{isFr ? 'Général' : 'General Studio'}</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <input
            required
            placeholder={isFr ? 'Sujet de l’instruction / mise à jour *' : 'Instruction / Update Subject *'}
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
          />

          <textarea
            required
            rows={4}
            placeholder={
              isFr
                ? 'Écrivez vos instructions détaillées ou rapport d’avancement...'
                : 'Write clear instructions, progress report, or deliverable notes...'
            }
            value={form.body}
            onChange={(e) => setForm({ ...form, body: e.target.value })}
            className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
          />

          <button
            disabled={sending}
            type="submit"
            className="flex items-center justify-center w-full gap-2 py-3 text-xs font-bold btn-3d-pink-orange rounded-xl disabled:opacity-60"
          >
            {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {isFr ? 'Envoyer le Message' : 'Send Instruction / Message'}
          </button>
        </form>
      </div>

      {/* Inbox + Sent Stream */}
      <div className="space-y-6 lg:col-span-7">
        <div className="p-6 clean-admin-card rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="flex items-center gap-2 text-lg font-bold text-white text-3d-admin font-display">
              <MessageSquare className="w-5 h-5 text-pink-300" />
              {isFr ? `Boîte de Réception (${inbox.length})` : `Incoming Instructions & Messages (${inbox.length})`}
            </h3>
          </div>

          <div className="space-y-3">
            {inbox.length === 0 ? (
              <div className="p-5 text-xs text-center border border-dashed rounded-xl border-pink-500/25 text-pink-100/75">
                {isFr ? 'Aucun message reçu pour le moment.' : 'No incoming instructions or messages yet.'}
              </div>
            ) : (
              inbox.map((m) => (
                <div key={m._id} className="rounded-2xl border border-pink-500/25 bg-[#140811] p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-white">{m.senderName}</span>
                      <span className="rounded-md bg-pink-500/20 px-2 py-0.5 font-mono text-[10px] uppercase text-pink-200">
                        {m.senderRole}
                      </span>
                      <span className="rounded-md bg-orange-500/20 px-2 py-0.5 font-mono text-[10px] text-orange-200">
                        {m.type}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                          m.status === 'Unread'
                            ? 'bg-pink-500/25 text-pink-100 ring-1 ring-pink-400/50'
                            : 'bg-orange-500/20 text-orange-200'
                        }`}
                      >
                        {m.status}
                      </span>
                      {isExecutive && (
                        <>
                          <button type="button" onClick={() => setEditingMsg({ ...m })} className="p-1 text-pink-200 rounded hover:text-orange-200" title="Edit Message">
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button type="button" onClick={() => deleteMessage(m._id)} className="p-1 rounded text-rose-300 hover:text-rose-200" title="Delete Message">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="mt-2 text-sm font-bold text-white">{m.subject}</div>
                  {m.projectTitle && (
                    <div className="mt-0.5 font-mono text-[10px] text-orange-300">
                      Project: {m.projectTitle}
                    </div>
                  )}
                  <p className="mt-1.5 leading-relaxed text-pink-100/90">{m.body}</p>

                  {m.replyText && (
                    <div className="mt-3 rounded-xl border border-orange-400/30 bg-[#1f0c18] p-2.5">
                      <div className="font-mono text-[10px] font-semibold text-orange-300">
                        Reply from {m.repliedByName} ({m.repliedByRole}):
                      </div>
                      <div className="mt-0.5 text-white/95">{m.replyText}</div>
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-pink-500/15 pt-2.5">
                    <input
                      value={replyDrafts[m._id] || ''}
                      onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [m._id]: e.target.value }))}
                      placeholder={isFr ? 'Écrire une réponse...' : 'Write a reply or instruction...'}
                      className="flex-1 basis-full sm:basis-0 rounded-lg border border-pink-500/25 bg-[#10060d] px-3 py-1.5 text-xs text-white outline-none focus:border-orange-400"
                    />
                    <button
                      disabled={replyingId === m._id}
                      onClick={() => acknowledgeOrReply(m._id, 'Acknowledged', replyDrafts[m._id])}
                      className="btn-3d-pink-orange flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      {replyDrafts[m._id]?.trim()
                        ? isFr ? 'Répondre' : 'Reply'
                        : isFr ? 'Confirmer' : 'Acknowledge'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Sent Messages */}
        <div className="p-6 clean-admin-card rounded-2xl">
          <h3 className="mb-3 text-base font-bold text-white text-3d-admin font-display">
            {isFr ? `Messages Envoyés (${sent.length})` : `Sent Updates & Instructions (${sent.length})`}
          </h3>
          <div className="space-y-2.5">
            {sent.length === 0 ? (
              <div className="text-xs text-pink-100/75">
                {isFr ? 'Aucun message envoyé.' : 'No messages sent yet.'}
              </div>
            ) : (
              sent.map((m) => (
                <div key={m._id} className="rounded-xl border border-pink-500/20 bg-[#140811] p-3.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white">{m.subject}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-[#281020] px-2 py-0.5 font-mono text-[10px] text-orange-200">
                        To: {m.recipientName || ROLE_LABELS_MAP[m.recipientRole]} • {m.status}
                      </span>
                      {isExecutive && (
                        <>
                          <button type="button" onClick={() => setEditingMsg({ ...m })} className="p-1 text-pink-200 rounded hover:text-orange-200" title="Edit Message">
                            <Edit3 className="w-3 h-3" />
                          </button>
                          <button type="button" onClick={() => deleteMessage(m._id)} className="p-1 rounded text-rose-300 hover:text-rose-200" title="Delete Message">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="mt-1 text-pink-100/85">{m.body}</p>
                  {m.replyText && (
                    <div className="mt-2 rounded-lg border border-orange-400/25 bg-[#1e0b18] p-2 text-[11px] text-orange-100">
                      <span className="font-semibold text-orange-300">{m.repliedByName}:</span> {m.replyText}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {editingMsg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm" onClick={() => setEditingMsg(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md p-6 glass-panel rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white text-3d-admin font-display">Edit Message / Instruction</h3>
              <button onClick={() => setEditingMsg(null)} className="text-pink-200 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={saveMessageEdit} className="mt-4 space-y-3 text-xs">
              <input required placeholder="Subject" value={editingMsg.subject || ''} onChange={(e) => setEditingMsg({ ...editingMsg, subject: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <textarea required rows={4} placeholder="Body" value={editingMsg.body || ''} onChange={(e) => setEditingMsg({ ...editingMsg, body: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <button type="submit" className="btn-3d-pink-orange w-full rounded-xl py-2.5 font-bold">Save Changes</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}