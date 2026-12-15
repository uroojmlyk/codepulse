import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, Sparkles, Send, Loader2 } from 'lucide-react';
import api from '../lib/api';
import { ServiceIcon, getServiceImage } from '../lib/icons';

export default function InquiryModal({ open, onClose, selectedService, services = [] }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    company: '',
    serviceInterest: selectedService?.title || 'Website Development',
    budgetRange: '$5k - $15k',
    timeline: '1-2 Months',
    details: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (selectedService) {
      setForm((prev) => ({ ...prev, serviceInterest: selectedService.title }));
    }
    setSuccess(false);
    setError('');
  }, [selectedService, open]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await api.post('/leads', form);
      setSuccess(true);
      setForm({
        name: '',
        email: '',
        company: '',
        serviceInterest: selectedService?.title || 'Website Development',
        budgetRange: '$5k - $15k',
        timeline: '1-2 Months',
        details: '',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="gb-card relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl p-6 sm:p-8"
          >
            <button
              onClick={onClose}
              className="absolute top-5 right-5 z-10 rounded-xl border border-emerald-400/35 bg-[#031826] p-2 text-slate-300 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            {selectedService && (
              <div className="mb-6 overflow-hidden rounded-2xl border border-emerald-400/25 bg-[#041d2e]">
                <div className="relative h-32 w-full overflow-hidden">
                  <img
                    src={getServiceImage(selectedService)}
                    alt={selectedService.title}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#041d2e] via-[#041d2e]/40 to-transparent" />
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/25 to-blue-600/25">
                      <ServiceIcon name={selectedService.icon} className="h-5 w-5 text-emerald-300" />
                    </div>
                    <div>
                      <div className="font-display text-lg font-bold text-white">
                        {selectedService.title}
                      </div>
                      <div className="text-xs text-sky-200/80">
                        Starting at ${Number(selectedService.startingPrice).toLocaleString()} • {selectedService.timeline}
                      </div>
                    </div>
                  </div>
                  <p className="mt-3 text-sm text-slate-300">{selectedService.description}</p>
                </div>
              </div>
            )}

            {success ? (
              <div className="py-10 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300">
                  <CheckCircle2 className="h-9 w-9" />
                </div>
                <h3 className="font-display text-2xl font-bold text-white">
                  Project Brief Received
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-slate-300">
                  Thank you for contacting CodePulse. Your inquiry has been routed directly to our Project Management and Executive Engineering desk for rapid technical scoping.
                </p>
                <button
                  onClick={onClose}
                  className="btn-3d-pink-blue mt-6 rounded-xl px-6 py-2.5 text-sm font-bold"
                >
                  Return to Website
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-200">
                    <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                    Request a Technical Proposal
                  </div>
                  <h3 className="text-3d-sm mt-2 font-display text-2xl font-bold text-white">
                    Configure Your Project Brief
                  </h3>
                </div>

                {error && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
                    {error}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">Full Name *</label>
                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      placeholder="Alex Mercer"
                      className="w-full rounded-xl border border-emerald-400/25 bg-[#031826] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">Work Email *</label>
                    <input
                      required
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="alex@company.com"
                      className="w-full rounded-xl border border-emerald-400/25 bg-[#031826] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">Company / Organization</label>
                    <input
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      placeholder="NovaLabs Inc."
                      className="w-full rounded-xl border border-emerald-400/25 bg-[#031826] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">Service Discipline *</label>
                    <select
                      value={form.serviceInterest}
                      onChange={(e) => setForm({ ...form, serviceInterest: e.target.value })}
                      className="w-full rounded-xl border border-emerald-400/25 bg-[#031826] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                    >
                      {(services.length > 0
                        ? services.map((s) => s.title)
                        : [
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
                          ]
                      ).map((title) => (
                        <option key={title} value={title}>
                          {title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">Estimated Budget</label>
                    <select
                      value={form.budgetRange}
                      onChange={(e) => setForm({ ...form, budgetRange: e.target.value })}
                      className="w-full rounded-xl border border-emerald-400/25 bg-[#031826] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                    >
                      <option>$2k - $5k</option>
                      <option>$5k - $15k</option>
                      <option>$15k - $35k</option>
                      <option>$35k - $75k+</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-300">Target Timeline</label>
                    <select
                      value={form.timeline}
                      onChange={(e) => setForm({ ...form, timeline: e.target.value })}
                      className="w-full rounded-xl border border-emerald-400/25 bg-[#031826] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                    >
                      <option>2-3 Weeks (Sprint)</option>
                      <option>1-2 Months</option>
                      <option>3+ Months</option>
                      <option>Dedicated Monthly Retainer</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Project Scope & Objectives *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={form.details}
                    onChange={(e) => setForm({ ...form, details: e.target.value })}
                    placeholder="Share your target deliverables, technical requirements, timeline, or automation goals..."
                    className="w-full rounded-xl border border-emerald-400/25 bg-[#031826] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-400"
                  />
                </div>

                <button
                  disabled={submitting}
                  type="submit"
                  className="btn-3d-pink-blue flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold disabled:opacity-60"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  {submitting ? 'Submitting Proposal Request...' : 'Submit Project Request'}
                </button>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
