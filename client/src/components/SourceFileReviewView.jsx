import { useState } from 'react';
import { CheckCircle2, Download, Edit3, FileArchive, Loader2, RotateCcw, Trash2, X } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLang } from '../context/LanguageContext';

export default function SourceFileReviewView({ deliverables = [], onDeliverableUpdated, onDeliverableDeleted }) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const { lang } = useLang();
  const isFr = lang === 'fr';
  const isExecutive = user?.role === 'owner' || user?.role === 'cofounder';
  const [notes, setNotes] = useState({});
  const [busyId, setBusyId] = useState('');
  const [editingDel, setEditingDel] = useState(null);

  const saveEdit = async (e) => {
    e.preventDefault();
    if (!editingDel) return;
    try {
      const res = await api.patch(`/deliverables/${editingDel._id}`, {
        fileName: editingDel.fileName,
        fileUrl: editingDel.fileUrl,
        releaseNotes: editingDel.releaseNotes,
      });
      if (onDeliverableUpdated) onDeliverableUpdated(res.data);
      setEditingDel(null);
      addToast('Source deliverable updated');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update deliverable', 'error');
    }
  };

  const deleteDeliverable = async (id) => {
    if (!window.confirm('Delete this source file? This cannot be undone.')) return;
    try {
      await api.delete(`/deliverables/${id}`);
      if (onDeliverableDeleted) onDeliverableDeleted(id);
      addToast('Deliverable deleted');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete deliverable', 'error');
    }
  };

  const review = async (item, decision) => {
    setBusyId(item._id);
    try {
      const res = await api.patch(`/deliverables/${item._id}/review`, {
        decision,
        reviewNotes: notes[item._id] || '',
      });
      onDeliverableUpdated(res.data);
      addToast(
        decision === 'approve'
          ? 'Approved source file & forwarded to Project Manager!'
          : 'Revision requested from Developer'
      );
    } catch (err) {
      addToast(err.response?.data?.message || 'Review failed', 'error');
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="p-6 clean-admin-card rounded-2xl">
      <div className="mb-4">
        <h3 className="flex items-center gap-2 text-lg font-bold text-white text-3d-admin font-display">
          <FileArchive className="w-5 h-5 text-pink-300" />
          {isFr
            ? `Revue des Fichiers Sources Développeurs (${deliverables.length})`
            : `Developer Source File Reviews (${deliverables.length})`}
        </h3>
        <p className="text-xs text-pink-100/80">
          {isFr
            ? 'Inspectez les fichiers soumis par les développeurs puis approuvez pour envoi au Chef de Projet.'
            : 'Review source builds submitted by developers. Approving automatically routes them to the Project Manager for client delivery.'}
        </p>
      </div>

      <div className="space-y-4">
        {deliverables.length === 0 ? (
          <div className="p-6 text-xs text-center border border-dashed rounded-xl border-pink-500/25 text-pink-100/75">
            No source files submitted by developers yet.
          </div>
        ) : (
          deliverables.map((d) => (
            <div key={d._id} className="rounded-2xl border border-pink-500/25 bg-[#140811] p-5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-bold text-white">
                    {d.projectTitle} — {d.fileName}
                  </div>
                  <div className="mt-0.5 text-pink-100/85">
                    Submitted by: {d.submittedByName} • Milestone: {d.milestoneTitle} • Client: {d.clientName}
                  </div>
                  {d.releaseNotes && <p className="mt-2 text-pink-50">{d.releaseNotes}</p>}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-pink-500/20 px-3 py-1 font-mono text-[10px] font-bold text-orange-200 ring-1 ring-orange-400/35">
                    {d.stage}
                  </span>
                  {d.fileData ? (
                    <a
                      href={d.fileData}
                      download={d.fileName}
                      className="inline-flex items-center gap-1 rounded-xl border border-pink-400/40 bg-[#230e1c] px-3 py-1.5 font-semibold text-white hover:border-orange-400"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </a>
                  ) : d.fileUrl ? (
                    <a
                      href={d.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl border border-pink-400/40 bg-[#230e1c] px-3 py-1.5 font-semibold text-white hover:border-orange-400"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Inspect Link
                    </a>
                  ) : null}
                  {isExecutive && (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditingDel({ ...d })}
                        className="rounded-xl border border-pink-500/30 bg-[#230e1c] p-1.5 text-pink-200 hover:border-orange-400"
                        title="Edit Deliverable"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDeliverable(d._id)}
                        className="rounded-xl border border-rose-500/40 bg-rose-500/15 p-1.5 text-rose-200 hover:bg-rose-500/30"
                        title="Delete Deliverable"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {d.stage === 'Pending Executive Review' && (
                <div className="flex flex-wrap items-center gap-2 pt-3 mt-4 border-t border-pink-500/15">
                  <input
                    value={notes[d._id] || ''}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [d._id]: e.target.value }))}
                    placeholder="Review notes (optional for approval, helpful for revision)..."
                    className="flex-1 basis-full sm:basis-0 rounded-xl border border-pink-500/25 bg-[#10060d] px-3 py-2 text-xs text-white outline-none focus:border-orange-400"
                  />
                  <button
                    disabled={busyId === d._id}
                    onClick={() => review(d, 'approve')}
                    className="btn-3d-pink-orange flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                  >
                    {busyId === d._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                    Approve & Send to PM
                  </button>
                  <button
                    disabled={busyId === d._id}
                    onClick={() => review(d, 'revision')}
                    className="flex items-center gap-1.5 rounded-xl border border-rose-400/45 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Request Revision
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {editingDel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm" onClick={() => setEditingDel(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md p-6 glass-panel rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white text-3d-admin font-display">Edit Deliverable</h3>
              <button onClick={() => setEditingDel(null)} className="text-pink-200 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={saveEdit} className="mt-4 space-y-3 text-xs">
              <input required placeholder="File Name" value={editingDel.fileName || ''} onChange={(e) => setEditingDel({ ...editingDel, fileName: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <input placeholder="File URL" value={editingDel.fileUrl || ''} onChange={(e) => setEditingDel({ ...editingDel, fileUrl: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <textarea rows={3} placeholder="Release Notes" value={editingDel.releaseNotes || ''} onChange={(e) => setEditingDel({ ...editingDel, releaseNotes: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <button type="submit" className="btn-3d-pink-orange w-full rounded-xl py-2.5 font-bold">Save Changes</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}