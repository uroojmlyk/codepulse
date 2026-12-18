import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  FileText,
  FolderGit2,
  Globe,
  Loader2,
  Search,
  Send,
  Wallet,
  X,
} from 'lucide-react';
import api from '../lib/api';
import { useLang } from '../context/LanguageContext';
import { SlipUploader, SlipViewerButton } from './SlipAttachment';

export default function ClientPortalModal({ open, onClose }) {
  const { lang, t } = useLang();
  const isFr = lang === 'fr';

  const [tab, setTab] = useState('lookup'); // 'lookup' | 'direct'
  const [lookupEmail, setLookupEmail] = useState('');
  const [loadingLookup, setLoadingLookup] = useState(false);
  const [quotations, setQuotations] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [deliverables, setDeliverables] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);

  const [bank, setBank] = useState(null);
  const [copiedField, setCopiedField] = useState('');

  // Payment submission for a specific invoice
  const [payingInvoiceId, setPayingInvoiceId] = useState('');
  const [txRef, setTxRef] = useState('');
  const [txMethod, setTxMethod] = useState('Bank Transfer');
  const [txNote, setTxNote] = useState('');
  const [txSlip, setTxSlip] = useState({ slipData: '', slipFileName: '' });
  const [submittingPay, setSubmittingPay] = useState(false);
  const [payNotice, setPayNotice] = useState('');
  const [portalError, setPortalError] = useState('');

  // Direct Website Payment Form
  const [directForm, setDirectForm] = useState({
    clientName: '',
    clientEmail: '',
    projectTitle: '',
    amount: '',
    paymentMethod: 'Bank Transfer',
    paymentReference: '',
    paymentProofNote: '',
    slipData: '',
    slipFileName: '',
  });
  const [directDone, setDirectDone] = useState(false);

  useEffect(() => {
    if (open) {
      api
        .get('/invoices/bank-details')
        .then((res) => setBank(res.data))
        .catch(() => {});
      setPayNotice('');
      setDirectDone(false);
    }
  }, [open]);

  const copyText = (label, value) => {
    if (!value) return;
    navigator.clipboard?.writeText(value);
    setCopiedField(label);
    setTimeout(() => setCopiedField(''), 1800);
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!lookupEmail.trim()) return;
    setLoadingLookup(true);
    setHasSearched(true);
    setPayNotice('');
    setPortalError('');
    try {
      const q = encodeURIComponent(lookupEmail.trim());
      const [qRes, iRes, dRes] = await Promise.all([
        api.get(`/leads/client-lookup?email=${q}`),
        api.get(`/invoices/lookup?email=${q}`),
        api.get(`/deliverables/client-lookup?email=${q}`),
      ]);
      setQuotations(qRes.data);
      setInvoices(iRes.data);
      setDeliverables(dRes.data);
    } catch (err) {
      setPortalError(err.response?.data?.message || 'Connection problem. Please try again.');
    } finally {
      setLoadingLookup(false);
    }
  };

  const submitInvoicePayment = async (e) => {
    e.preventDefault();
    if (!payingInvoiceId || !txRef.trim()) return;
    setSubmittingPay(true);
    setPortalError('');
    try {
      const res = await api.post(`/invoices/${payingInvoiceId}/submit-payment`, {
        paymentMethod: txMethod,
        paymentReference: txRef,
        paymentProofNote: txNote,
        slipData: txSlip.slipData,
        slipFileName: txSlip.slipFileName,
      });
      setInvoices((prev) => prev.map((inv) => (inv._id === payingInvoiceId ? res.data : inv)));
      setPayingInvoiceId('');
      setTxRef('');
      setTxNote('');
      setTxSlip({ slipData: '', slipFileName: '' });
      setPayNotice(
        isFr
          ? 'Reçu et bordereau de paiement soumis ! Notre direction va le vérifier sous peu.'
          : 'Payment receipt & slip submitted! Our Founder / PM desk will verify it shortly.'
      );
    } catch (err) {
      setPortalError(err.response?.data?.message || 'Connection problem. Please try again.');
    } finally {
      setSubmittingPay(false);
    }
  };

  const submitDirectPayment = async (e) => {
    e.preventDefault();
    setSubmittingPay(true);
    setPortalError('');
    try {
      await api.post('/invoices/direct-payment', directForm);
      setDirectDone(true);
      setDirectForm({
        clientName: '',
        clientEmail: '',
        projectTitle: '',
        amount: '',
        paymentMethod: 'Bank Transfer',
        paymentReference: '',
        paymentProofNote: '',
        slipData: '',
        slipFileName: '',
      });
    } catch (err) {
      setPortalError(err.response?.data?.message || 'Connection problem. Please try again.');
    } finally {
      setSubmittingPay(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            onClick={(e) => e.stopPropagation()}
            className="gb-card relative max-h-[92dvh] w-full max-w-4xl overflow-y-auto rounded-3xl p-4 sm:p-8"
          >
            <button
              onClick={onClose}
              className="absolute top-5 right-5 rounded-xl border border-lime-400/40 bg-[#0b100b] p-2 text-white hover:border-sky-300"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="pr-10">
              <div className="inline-flex items-center gap-2 px-3 py-1 text-xs font-semibold border rounded-full border-lime-400/40 bg-lime-400/15 text-lime-200">
                <CreditCard className="h-3.5 w-3.5 text-sky-300" />
                {isFr ? 'Espace Paiement, Crypto, Payoneer & Factures' : 'Client Proposals, Invoices, Crypto & Payoneer Payment'}
              </div>
              <h2 className="mt-2 text-2xl font-bold text-white text-3d-sm font-display">
                {t('portal_title')}
              </h2>
              <p className="mt-1 text-xs text-slate-100/90">{t('portal_subtitle')}</p>
            </div>

            {/* Official Bank, Crypto Wallet & Payoneer Details Banner */}
            {bank && (
              <div className="mt-5 rounded-2xl border border-lime-400/35 bg-[#0d140e]/95 p-5 shadow-inner">
                <div className="flex items-center gap-2 text-xs font-bold tracking-wider uppercase text-lime-200">
                  <Building2 className="w-4 h-4 text-sky-300" />
                  {t('portal_bank_title')}
                </div>
                <div className="grid gap-3 mt-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    { k: 'Bank', v: bank.bankName },
                    { k: 'Account Title', v: bank.accountTitle },
                    { k: 'Account Number', v: bank.accountNumber, copy: true },
                    { k: 'IBAN', v: bank.iban, copy: true },
                    { k: 'SWIFT / Currency', v: `${bank.swiftCode} (${bank.currency})` },
                    { k: 'Branch', v: bank.branchAddress },
                  ].map((item) => (
                    <div
                      key={item.k}
                      className="flex items-center justify-between gap-2 rounded-xl border border-lime-400/20 bg-[#101911] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase text-sky-200/80">{item.k}</div>
                        <div className="font-semibold text-white break-all">{item.v || '—'}</div>
                      </div>
                      {item.copy && item.v && (
                        <button
                          type="button"
                          onClick={() => copyText(item.k, item.v)}
                          className="shrink-0 rounded-lg border border-lime-400/35 px-2 py-1 text-[10px] font-semibold text-lime-200 hover:bg-lime-400/20"
                        >
                          {copiedField === item.k ? 'Copied' : <Copy className="w-3 h-3" />}
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {/* Crypto Wallet & Payoneer Account */}
                <div className="grid gap-4 pt-4 mt-4 border-t border-lime-400/20 md:grid-cols-2">
                  <div className="rounded-xl border border-lime-400/25 bg-[#0e1610] p-3.5">
                    <div className="mb-2.5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-lime-400">
                      <Wallet className="h-3.5 w-3.5" />
                      {isFr ? 'Portefeuille Crypto (USDT / Binance)' : 'Crypto Wallet (USDT TRC20 / Binance)'}
                    </div>
                    <div className="space-y-2 text-xs">
                      {[
                        { k: 'USDT (TRC20)', v: bank.trc20Address, copy: true },
                        { k: 'Binance Pay ID', v: bank.binanceId, copy: true },
                        { k: 'Crypto Email', v: bank.cryptoEmail, copy: true },
                      ].map((item) => (
                        <div
                          key={item.k}
                          className="flex items-center justify-between gap-2 rounded-lg border border-lime-400/20 bg-[#090e0a] px-3 py-1.5"
                        >
                          <div className="min-w-0">
                            <div className="text-[10px] uppercase text-lime-200/75">{item.k}</div>
                            <div className="font-mono font-semibold text-white break-all">{item.v || '—'}</div>
                          </div>
                          {item.copy && item.v && (
                            <button
                              type="button"
                              onClick={() => copyText(item.k, item.v)}
                              className="shrink-0 rounded-md border border-lime-400/35 px-2 py-1 text-[10px] font-semibold text-lime-200 hover:bg-lime-400/20"
                            >
                              {copiedField === item.k ? 'Copied' : <Copy className="w-3 h-3" />}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/15 bg-[#0e1610] p-3.5">
                    <div className="mb-2.5 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-sky-300">
                      <Globe className="h-3.5 w-3.5" />
                      {isFr ? 'Compte Payoneer' : 'Payoneer Global Account'}
                    </div>
                    <div className="space-y-2 text-xs">
                      {[
                        { k: 'Payoneer Email', v: bank.payoneerEmail, copy: true },
                        { k: 'Payoneer Account ID', v: bank.payoneerId, copy: true },
                        { k: 'Supported Settlement', v: 'USD • EUR • GBP • USDT', copy: false },
                      ].map((item) => (
                        <div
                          key={item.k}
                          className="flex items-center justify-between gap-2 rounded-lg border border-sky-400/20 bg-[#090e0a] px-3 py-1.5"
                        >
                          <div className="min-w-0">
                            <div className="text-[10px] uppercase text-sky-200/75">{item.k}</div>
                            <div className="font-mono font-semibold text-white break-all">{item.v || '—'}</div>
                          </div>
                          {item.copy && item.v && (
                            <button
                              type="button"
                              onClick={() => copyText(item.k, item.v)}
                              className="shrink-0 rounded-md border border-sky-400/35 px-2 py-1 text-[10px] font-semibold text-sky-200 hover:bg-sky-500/20"
                            >
                              {copiedField === item.k ? 'Copied' : <Copy className="w-3 h-3" />}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {bank.paymentInstructions && (
                  <p className="mt-3 text-[11px] text-lime-100/90">{bank.paymentInstructions}</p>
                )}
              </div>
            )}

            {/* Mode Switch */}
            <div className="flex flex-wrap gap-2 mt-5">
              <button
                onClick={() => setTab('lookup')}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  tab === 'lookup'
                    ? 'btn-3d-pink-blue'
                    : 'border border-lime-400/35 bg-[#0d140e] text-white'
                }`}
              >
                {isFr ? 'Vérifier Devis, Factures & Fichiers' : 'Track Quotation, Invoices & Files'}
              </button>
              <button
                onClick={() => setTab('direct')}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  tab === 'direct'
                    ? 'btn-3d-pink-blue'
                    : 'border border-lime-400/35 bg-[#0d140e] text-white'
                }`}
              >
                {t('portal_direct_pay')}
              </button>
            </div>

            {tab === 'lookup' ? (
              <div className="mt-5 space-y-5">
                <form onSubmit={handleLookup} className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="absolute top-3 left-3.5 h-4 w-4 text-sky-300" />
                    <input
                      required
                      value={lookupEmail}
                      onChange={(e) => setLookupEmail(e.target.value)}
                      placeholder={
                        isFr
                          ? 'Entrez votre email client ou numéro de facture (ex: CP-2026-...)'
                          : 'Enter your client email or invoice # (e.g. alex@company.com or CP-2026-...)'
                      }
                      className="w-full rounded-xl border border-lime-400/35 bg-[#0b100b] py-2.5 pr-4 pl-10 text-sm text-white outline-none focus:border-sky-300"
                    />
                  </div>
                  <button
                    disabled={loadingLookup}
                    type="submit"
                    className="btn-3d-pink-blue flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold"
                  >
                    {loadingLookup && <Loader2 className="w-4 h-4 animate-spin" />}
                    {t('portal_lookup_btn')}
                  </button>
                </form>

                {payNotice && (
                  <div className="px-4 py-3 text-xs font-semibold border rounded-xl border-lime-400/45 bg-lime-400/15 text-lime-200">
                    {payNotice}
                  </div>
                )}

                {hasSearched && (
                  <div className="space-y-5">
                    {/* Sent Quotations */}
                    <div>
                      <h4 className="flex items-center gap-2 mb-2 text-sm font-bold text-white font-display">
                        <FileText className="w-4 h-4 text-lime-400" />
                        {isFr ? `Devis Reçus (${quotations.length})` : `Approved Quotations Sent by PM (${quotations.length})`}
                      </h4>
                      {quotations.length === 0 ? (
                        <div className="rounded-xl border border-lime-400/20 bg-[#0b100b] p-3 text-xs text-slate-300">
                          {isFr ? 'Aucun devis envoyé pour cet email.' : 'No sent quotations found for this email yet.'}
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {quotations.map((q) => (
                            <div key={q._id} className="rounded-2xl border border-lime-400/30 bg-[#0c120d] p-4 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-white">{q.serviceInterest}</span>
                                <span className="rounded-full bg-lime-400/25 px-3 py-0.5 font-mono font-bold text-lime-100">
                                  Budget: ${Number(q.quotedBudget || 0).toLocaleString()} • {q.quotedTimeline}
                                </span>
                              </div>
                              <p className="mt-2 text-slate-100">{q.quotationDetails || q.details}</p>
                              {(q.projectMilestones?.length > 0 || q.proposedMilestones?.length > 0) && (
                                <div className="mt-3 space-y-1.5 border-t border-lime-400/20 pt-2.5">
                                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-lime-300">
                                    Agreed Project Milestones (Sequential Escrow Schedule)
                                  </div>
                                  {(q.projectMilestones?.length > 0 ? q.projectMilestones : q.proposedMilestones).map((m, idx) => (
                                    <div
                                      key={m._id || idx}
                                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-lime-400/20 bg-[#090e0a] px-3 py-2"
                                    >
                                      <div>
                                        <span className="font-bold text-white">
                                          #{m.order || idx + 1} {m.title}
                                        </span>
                                        <span className="ml-2 font-mono text-[10px] text-slate-300">
                                          {m.durationDays ? `${m.durationDays} Days` : m.timeline || ''}
                                          {m.dueDate ? ` • Due ${m.dueDate}` : m.isLocked ? ' • Timer starts after prior paid' : ''}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2 font-mono text-[11px]">
                                        <span className="font-bold text-lime-300">
                                          ${Number(m.clientAmount || 0).toLocaleString()}
                                        </span>
                                        {m.clientApprovalStatus === 'Approved & Paid' ? (
                                          <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-300">
                                            Approved &amp; Paid ✓
                                          </span>
                                        ) : m.isLocked ? (
                                          <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-400">
                                            Locked (Starts after #{idx} Paid)
                                          </span>
                                        ) : m.status === 'Done' || m.clientApprovalStatus === 'Sent to Client' ? (
                                          <span className="rounded bg-amber-400/20 px-2 py-0.5 text-[10px] text-amber-200">
                                            Ready for Approval &amp; Pay ↓
                                          </span>
                                        ) : (
                                          <span className="rounded bg-sky-500/20 px-2 py-0.5 text-[10px] text-sky-200">
                                            {m.status || 'Agreed'}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                              <div className="mt-2 font-mono text-[10px] text-sky-200">
                                Quoted by Founder: {q.quotedByFounderName} • Sent by PM: {q.sentToClientByName}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Invoices */}
                    <div>
                      <h4 className="flex items-center gap-2 mb-2 text-sm font-bold text-white font-display">
                        <CreditCard className="w-4 h-4 text-sky-300" />
                        {isFr ? `Factures (${invoices.length})` : `Project & Milestone Invoices (${invoices.length})`}
                      </h4>
                      {invoices.length === 0 ? (
                        <div className="rounded-xl border border-lime-400/20 bg-[#0b100b] p-3 text-xs text-slate-300">
                          {isFr ? 'Aucune facture trouvée.' : 'No invoices found for this lookup.'}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {invoices.map((inv) => (
                            <div key={inv._id} className="rounded-2xl border border-sky-400/30 bg-[#0c120d] p-4 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2 font-mono font-bold text-lime-200">
                                    <span>{inv.invoiceNumber} — {inv.projectTitle}</span>
                                    {inv.invoiceCategory === 'payout' && (
                                      <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] text-amber-200">
                                        {inv.recipientRole === 'pm' ? 'PM Payout Slip' : 'Developer Payout Slip'} • {inv.recipientName}
                                      </span>
                                    )}
                                  </div>
                                  <div className="mt-0.5 text-slate-200">{inv.milestoneTitle}</div>
                                  {inv.paymentReference && (
                                    <div className="mt-1 font-mono text-[10px] text-lime-300/90">
                                      {inv.paymentMethod} • Ref #{inv.paymentReference}
                                    </div>
                                  )}
                                  {inv.slipData && (
                                    <div className="mt-2">
                                      <SlipViewerButton slipData={inv.slipData} slipFileName={inv.slipFileName} />
                                    </div>
                                  )}
                                </div>
                                <div className="flex items-center gap-3">
                                  <div className="text-right">
                                    <div className="text-lg font-extrabold text-white font-display">
                                      ${Number(inv.amount || 0).toLocaleString()}
                                    </div>
                                    <span className="rounded-full bg-lime-400/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-sky-100">
                                      {inv.status}
                                    </span>
                                  </div>
                                  {inv.status === 'Unpaid' && inv.invoiceCategory !== 'payout' && (
                                    <button
                                      type="button"
                                      onClick={() => setPayingInvoiceId(inv._id)}
                                      className="btn-3d-pink-blue rounded-xl px-3.5 py-2 text-xs font-bold"
                                    >
                                      {isFr ? 'Soumettre Reçu' : 'Pay Now & Send Slip'}
                                    </button>
                                  )}
                                </div>
                              </div>

                              {payingInvoiceId === inv._id && (
                                <form onSubmit={submitInvoicePayment} className="mt-3 grid gap-2.5 border-t border-lime-400/20 pt-3 sm:grid-cols-3">
                                  <select
                                    value={txMethod}
                                    onChange={(e) => setTxMethod(e.target.value)}
                                    className="rounded-xl border border-lime-400/30 bg-[#0b100b] px-3 py-2 text-xs text-white"
                                  >
                                    <option>Bank Transfer</option>
                                    <option>SWIFT / Wire</option>
                                    <option>IBAN Instant</option>
                                    <option>Crypto (USDT TRC20 / Binance)</option>
                                    <option>Payoneer</option>
                                  </select>
                                  <input
                                    required
                                    placeholder="Bank Transaction / Ref ID *"
                                    value={txRef}
                                    onChange={(e) => setTxRef(e.target.value)}
                                    className="rounded-xl border border-lime-400/30 bg-[#090d0a] px-3 py-2 text-xs text-white"
                                  />
                                  <input
                                    placeholder="Sender Bank / Note"
                                    value={txNote}
                                    onChange={(e) => setTxNote(e.target.value)}
                                    className="rounded-xl border border-lime-400/30 bg-[#090d0a] px-3 py-2 text-xs text-white"
                                  />
                                  <div className="sm:col-span-3">
                                    <SlipUploader
                                      theme="site"
                                      slipData={txSlip.slipData}
                                      slipFileName={txSlip.slipFileName}
                                      onChange={setTxSlip}
                                      label="Attach Payment Slip / Transfer Screenshot (Sent to Agency Desk)"
                                    />
                                  </div>
                                  <button
                                    disabled={submittingPay}
                                    type="submit"
                                    className="py-2 text-xs font-bold btn-3d-pink-blue sm:col-span-3 rounded-xl"
                                  >
                                    {submittingPay ? 'Submitting...' : 'Confirm & Send Payment Receipt Slip'}
                                  </button>
                                </form>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Delivered Source Files */}
                    <div>
                      <h4 className="flex items-center gap-2 mb-2 text-sm font-bold text-white font-display">
                        <FolderGit2 className="w-4 h-4 text-lime-400" />
                        {isFr ? `Fichiers Sources Livrés (${deliverables.length})` : `Delivered Source Files (${deliverables.length})`}
                      </h4>
                      {deliverables.length === 0 ? (
                        <div className="rounded-xl border border-lime-400/20 bg-[#0b100b] p-3 text-xs text-slate-300">
                          {isFr ? 'Aucun fichier source livré pour le moment.' : 'No source files delivered for this email yet.'}
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {deliverables.map((d) => (
                            <div key={d._id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lime-400/30 bg-[#0c120d] p-4 text-xs">
                              <div>
                                <div className="font-bold text-white">
                                  {d.projectTitle} — {d.fileName}
                                </div>
                                <div className="mt-0.5 text-slate-200">{d.releaseNotes || d.milestoneTitle}</div>
                                <div className="mt-1 font-mono text-[10px] text-sky-200">
                                  Approved by: {d.reviewedByName} • Delivered by PM: {d.sentToClientByName}
                                </div>
                              </div>
                              {d.fileData ? (
                                <a
                                  href={d.fileData}
                                  download={d.fileName}
                                  className="btn-3d-pink-blue inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  Download
                                </a>
                              ) : d.fileUrl ? (
                                <a
                                  href={d.fileUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="btn-3d-pink-blue inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  Open Source Link
                                </a>
                              ) : null}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : directDone ? (
              <div className="p-8 mt-6 text-center border rounded-2xl border-lime-400/35 bg-lime-400/15">
                <CheckCircle2 className="w-12 h-12 mx-auto text-sky-300" />
                <h3 className="mt-3 text-xl font-bold text-white font-display">
                  {isFr ? 'Paiement Soumis avec Succès' : 'Payment Receipt Submitted'}
                </h3>
                <p className="mt-2 text-xs text-slate-100">
                  {isFr
                    ? 'Notre équipe financière vérifiera votre virement bancaire et mettra à jour votre facture.'
                    : 'Your bank transfer receipt has been logged for verification by our Founder & Project Management desk.'}
                </p>
                <button
                  onClick={() => setDirectDone(false)}
                  className="px-5 py-2 mt-5 text-xs font-bold btn-3d-pink-blue rounded-xl"
                >
                  {isFr ? 'Nouveau Paiement' : 'Submit Another Payment'}
                </button>
              </div>
            ) : (
              <form onSubmit={submitDirectPayment} className="mt-5 space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    required
                    placeholder="Your Full Name *"
                    value={directForm.clientName}
                    onChange={(e) => setDirectForm({ ...directForm, clientName: e.target.value })}
                    className="rounded-xl border border-lime-400/30 bg-[#0b100b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-300"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Your Email *"
                    value={directForm.clientEmail}
                    onChange={(e) => setDirectForm({ ...directForm, clientEmail: e.target.value })}
                    className="rounded-xl border border-lime-400/30 bg-[#0b100b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-300"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    required
                    placeholder="Project / Quotation Name *"
                    value={directForm.projectTitle}
                    onChange={(e) => setDirectForm({ ...directForm, projectTitle: e.target.value })}
                    className="rounded-xl border border-lime-400/30 bg-[#0b100b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-300"
                  />
                  <input
                    required
                    type="number"
                    placeholder="Amount Paid (USD) *"
                    value={directForm.amount}
                    onChange={(e) => setDirectForm({ ...directForm, amount: e.target.value })}
                    className="rounded-xl border border-lime-400/30 bg-[#0b100b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-300"
                  />
                  <select
                    value={directForm.paymentMethod}
                    onChange={(e) => setDirectForm({ ...directForm, paymentMethod: e.target.value })}
                    className="rounded-xl border border-lime-400/30 bg-[#0b100b] px-3.5 py-2.5 text-sm text-white outline-none"
                  >
                    <option>Bank Transfer</option>
                    <option>SWIFT / International Wire</option>
                    <option>IBAN Instant Transfer</option>
                    <option>Crypto (USDT TRC20 / Binance)</option>
                    <option>Payoneer</option>
                  </select>
                </div>
                <input
                  required
                  placeholder="Bank Transaction / Receipt Reference ID *"
                  value={directForm.paymentReference}
                  onChange={(e) => setDirectForm({ ...directForm, paymentReference: e.target.value })}
                  className="w-full rounded-xl border border-lime-400/30 bg-[#0b100b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-300"
                />
                <textarea
                  rows={2}
                  placeholder="Optional sender bank name or transfer note..."
                  value={directForm.paymentProofNote}
                  onChange={(e) => setDirectForm({ ...directForm, paymentProofNote: e.target.value })}
                  className="w-full rounded-xl border border-lime-400/30 bg-[#0b100b] px-3.5 py-2.5 text-sm text-white outline-none focus:border-sky-300"
                />
                <SlipUploader
                  theme="site"
                  slipData={directForm.slipData}
                  slipFileName={directForm.slipFileName}
                  onChange={({ slipData, slipFileName }) =>
                    setDirectForm({ ...directForm, slipData, slipFileName })
                  }
                  label="Attach Payment Slip / Receipt Screenshot"
                />
                <button
                  disabled={submittingPay}
                  type="submit"
                  className="flex items-center justify-center w-full gap-2 py-3 text-sm font-bold btn-3d-pink-blue rounded-xl disabled:opacity-60"
                >
                  {submittingPay ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  {isFr ? 'Confirmer le Paiement' : 'Submit Payment Confirmation'}
                </button>
              </form>
            )}

            {portalError && (
              <div
                role="alert"
                className="sticky bottom-0 mt-4 rounded-xl border border-rose-400/60 bg-[#3b0d16] px-4 py-3 text-xs font-semibold text-rose-100"
              >
                {portalError}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}