import { useState } from 'react';
import { CheckCircle2, Download, FileArchive, Loader2, RotateCcw } from 'lucide-react';
import api from '../lib/api';
import { useToast } from '../context/ToastContext';
import { useLang } from '../context/LanguageContext';

export default function SourceFileReviewView({ deliverables = [], onDeliverableUpdated }) {
  const { addToast } = useToast();
  const { lang } = useLang();
  const isFr = lang === 'fr';
  const [notes, setNotes] = useState({});
  const [busyId, setBusyId] = useState('');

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
    <div className="clean-admin-card rounded-2xl p-6">
      <div className="mb-4">
        <h3 className="text-3d-admin flex items-center gap-2 font-display text-lg font-bold text-white">
          <FileArchive className="h-5 w-5 text-pink-300" />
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
          <div className="rounded-xl border border-dashed border-pink-500/25 p-6 text-center text-xs text-pink-100/75">
            No source files submitted by developers yet.
          </div>
        ) : (
          deliverables.map((d) => (
            <div key={d._id} className="rounded-2xl border border-pink-500/25 bg-[#140811] p-5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-bold text-white text-sm">
                    {d.projectTitle} — {d.fileName}
                  </div>
                  <div className="mt-0.5 text-pink-100/85">
                    Submitted by: {d.submittedByName} • Milestone: {d.milestoneTitle} • Client: {d.clientName}
                  </div>
                  {d.releaseNotes && <p className="mt-2 text-pink-50">{d.releaseNotes}</p>}
                </div>

                <div className="flex items-center gap-2">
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
                </div>
              </div>

              {d.stage === 'Pending Executive Review' && (
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-pink-500/15 pt-3">
                  <input
                    value={notes[d._id] || ''}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [d._id]: e.target.value }))}
                    placeholder="Review notes (optional for approval, helpful for revision)..."
                    className="flex-1 rounded-xl border border-pink-500/25 bg-[#10060d] px-3 py-2 text-xs text-white outline-none focus:border-orange-400"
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
    </div>
  );
}
