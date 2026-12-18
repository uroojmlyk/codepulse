import { useState } from 'react';
import { Building2, CheckCircle2, Coins, CreditCard, Edit3, FileText, Globe2, Loader2, Save, Send, Trash2, Users, X } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLang } from '../context/LanguageContext';
import { SlipUploader, SlipViewerButton } from './SlipAttachment';

export default function InvoicesBankView({
  invoices = [],
  bankDetails,
  team = [],
  projects = [],
  tasks = [],
  onInvoiceCreated,
  onInvoiceUpdated,
  onInvoiceDeleted,
  onBankUpdated,
}) {
  const { user } = useAuth();
  const { addToast } = useToast();
  const { lang } = useLang();
  const isFr = lang === 'fr';
  const canEditBank = user?.role === 'owner' || user?.role === 'cofounder';

  const [editingBank, setEditingBank] = useState(false);
  const [bankForm, setBankForm] = useState(
    bankDetails || {
      bankName: '',
      accountTitle: '',
      accountNumber: '',
      iban: '',
      swiftCode: '',
      branchAddress: '',
      currency: 'USD / PKR / USDT',
      trc20Address: '',
      binanceId: '',
      cryptoEmail: '',
      payoneerEmail: '',
      payoneerId: '',
      paymentInstructions: '',
    }
  );
  const [savingBank, setSavingBank] = useState(false);
  const [verifyingId, setVerifyingId] = useState('');
  const [editingInv, setEditingInv] = useState(null);
  const [invFilter, setInvFilter] = useState('all'); // 'all' | 'client' | 'developer' | 'pm'

  const payableMembers = team.filter((u) => u.role === 'developer' || u.role === 'pm');
  const [reqForm, setReqForm] = useState({
    projectId: '',
    taskId: '',
    clientName: '',
    clientEmail: '',
    milestoneTitle: '',
    amount: '',
    devShare: 0,
    pmShare: 0,
    commitmentNote: '',
  });
  const [sendingReq, setSendingReq] = useState(false);

  const [payoutForm, setPayoutForm] = useState({
    recipientId: '',
    projectId: '',
    taskId: '',
    sourceInvoiceId: '',
    milestoneTitle: '',
    amount: '',
    paymentMethod: 'Bank Transfer',
    paymentReference: '',
    paymentProofNote: '',
    slipData: '',
    slipFileName: '',
  });
  const [sendingPayout, setSendingPayout] = useState(false);

  const handleReqProjectChange = (projectId) => {
    const proj = projects.find((p) => p._id === projectId);
    setReqForm((prev) => ({
      ...prev,
      projectId,
      taskId: '',
      clientName: proj?.clientName || prev.clientName,
      clientEmail: proj?.clientEmail || prev.clientEmail,
      amount: proj?.budget || prev.amount,
      devShare: proj?.developerBudget || 0,
      pmShare: proj?.pmBudget || 0,
      milestoneTitle: proj ? `${proj.title} — Agreed Milestone` : prev.milestoneTitle,
    }));
  };

  const handleReqTaskChange = (taskId) => {
    const tk = tasks.find((t) => t._id === taskId);
    if (!tk) {
      setReqForm((prev) => ({ ...prev, taskId: '' }));
      return;
    }
    setReqForm((prev) => ({
      ...prev,
      taskId,
      milestoneTitle: tk.title || prev.milestoneTitle,
      amount: tk.milestoneAmount || prev.amount,
      devShare: tk.devMilestoneAmount || 0,
      pmShare: tk.pmMilestoneAmount || 0,
    }));
  };

  const sendClientPaymentRequest = async (e) => {
    e.preventDefault();
    if (!reqForm.amount || Number(reqForm.amount) <= 0) {
      addToast('Enter a valid milestone amount to request from the client', 'error');
      return;
    }
    setSendingReq(true);
    try {
      const res = await api.post('/invoices/request-client-payment', reqForm);
      if (onInvoiceCreated) onInvoiceCreated(res.data);
      addToast(`Payment request ${res.data.invoiceNumber} sent to ${res.data.clientName}!`);
      setReqForm({
        projectId: '',
        taskId: '',
        clientName: '',
        clientEmail: '',
        milestoneTitle: '',
        amount: '',
        devShare: 0,
        pmShare: 0,
        commitmentNote: '',
      });
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to send client payment request', 'error');
    } finally {
      setSendingReq(false);
    }
  };

  const loadDistributionIntoPayout = (inv, targetRole) => {
    const isPm = targetRole === 'pm';
    const recipientId = isPm
      ? inv.assignedPmId || payableMembers.find((u) => u.role === 'pm')?._id || ''
      : inv.assignedDevId || payableMembers.find((u) => u.role === 'developer')?._id || '';
    const amount = isPm ? inv.pmShare : inv.devShare;
    setPayoutForm((prev) => ({
      ...prev,
      recipientId,
      projectId: inv.projectId && inv.projectId !== 'direct' ? inv.projectId : '',
      taskId: inv.taskId || '',
      sourceInvoiceId: inv._id,
      milestoneTitle: `${inv.milestoneTitle || inv.projectTitle} (${isPm ? 'PM Share' : 'Dev Share'})`,
      amount: amount || '',
      paymentProofNote: `Distribution from ${inv.invoiceNumber} ($${Number(inv.amount || 0).toLocaleString()})`,
    }));
    addToast(
      `Loaded agreed ${isPm ? 'PM' : 'Developer'} share ($${Number(amount || 0).toLocaleString()}). Attach slip (optional) and click Send!`
    );
  };

  const quickSendAgreedShare = async (inv, targetRole) => {
    const isPm = targetRole === 'pm';
    const recipientId = isPm ? inv.assignedPmId : inv.assignedDevId;
    const amount = isPm ? inv.pmShare : inv.devShare;
    if (!recipientId || !amount || Number(amount) <= 0) {
      loadDistributionIntoPayout(inv, targetRole);
      return;
    }
    setSendingPayout(true);
    try {
      const res = await api.post('/invoices/payout', {
        recipientId,
        projectId: inv.projectId && inv.projectId !== 'direct' ? inv.projectId : '',
        projectTitle: inv.projectTitle,
        taskId: inv.taskId || '',
        sourceInvoiceId: inv._id,
        milestoneTitle: `${inv.milestoneTitle || inv.projectTitle} (${isPm ? 'PM Share' : 'Dev Share'})`,
        amount: Number(amount),
        paymentMethod: inv.paymentMethod || 'Bank Transfer',
        paymentReference: `DIST-${inv.invoiceNumber}`,
        paymentProofNote: `Agreed milestone distribution from ${inv.invoiceNumber}`,
      });
      if (onInvoiceCreated) onInvoiceCreated(res.data);
      if (onInvoiceUpdated) {
        onInvoiceUpdated({
          ...inv,
          ...(isPm ? { pmPayoutSent: true } : { devPayoutSent: true }),
        });
      }
      addToast(`Sent agreed $${Number(amount).toLocaleString()} ${isPm ? 'PM' : 'Dev'} share to ${res.data.recipientName}!`);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to send payout', 'error');
    } finally {
      setSendingPayout(false);
    }
  };

  const handlePayoutProjectChange = (projectId) => {
    const proj = projects.find((p) => p._id === projectId);
    const rec = payableMembers.find((u) => u._id === payoutForm.recipientId);
    let suggested = payoutForm.amount;
    if (proj && rec) {
      suggested = rec.role === 'pm' ? (proj.pmBudget || '') : (proj.developerBudget || '');
    }
    setPayoutForm((prev) => ({
      ...prev,
      projectId,
      taskId: '',
      amount: suggested !== '' ? suggested : prev.amount,
    }));
  };

  const handlePayoutRecipientChange = (recipientId) => {
    const rec = payableMembers.find((u) => u._id === recipientId);
    const proj = projects.find((p) => p._id === payoutForm.projectId);
    let suggested = payoutForm.amount;
    if (proj && rec) {
      suggested = rec.role === 'pm' ? (proj.pmBudget || '') : (proj.developerBudget || '');
    }
    setPayoutForm((prev) => ({
      ...prev,
      recipientId,
      amount: suggested !== '' ? suggested : prev.amount,
    }));
  };

  const handlePayoutTaskChange = (taskId) => {
    const tk = tasks.find((t) => t._id === taskId);
    const rec = payableMembers.find((u) => u._id === payoutForm.recipientId);
    if (!tk) {
      setPayoutForm((prev) => ({ ...prev, taskId: '' }));
      return;
    }
    const amt =
      rec?.role === 'pm'
        ? tk.pmMilestoneAmount || payoutForm.amount
        : tk.devMilestoneAmount || payoutForm.amount;
    setPayoutForm((prev) => ({
      ...prev,
      taskId,
      milestoneTitle: tk.title || prev.milestoneTitle,
      amount: amt,
    }));
  };

  const sendTeamPayoutSlip = async (e) => {
    e.preventDefault();
    if (!payoutForm.recipientId || !payoutForm.amount) {
      addToast('Select a Developer/PM and enter payout amount', 'error');
      return;
    }
    setSendingPayout(true);
    try {
      const res = await api.post('/invoices/payout', payoutForm);
      if (onInvoiceCreated) onInvoiceCreated(res.data);
      if (payoutForm.sourceInvoiceId && onInvoiceUpdated) {
        const src = invoices.find((x) => x._id === payoutForm.sourceInvoiceId);
        if (src) {
          onInvoiceUpdated({
            ...src,
            ...(res.data.recipientRole === 'pm' ? { pmPayoutSent: true } : { devPayoutSent: true }),
          });
        }
      }
      addToast(`Payment & slip sent directly to ${res.data.recipientName}!`);
      setPayoutForm({
        recipientId: '',
        projectId: '',
        taskId: '',
        sourceInvoiceId: '',
        milestoneTitle: '',
        amount: '',
        paymentMethod: 'Bank Transfer',
        paymentReference: '',
        paymentProofNote: '',
        slipData: '',
        slipFileName: '',
      });
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to send payout slip', 'error');
    } finally {
      setSendingPayout(false);
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    if (invFilter === 'client') return inv.invoiceCategory !== 'payout';
    if (invFilter === 'developer') return inv.invoiceCategory === 'payout' && inv.recipientRole === 'developer';
    if (invFilter === 'pm') return inv.invoiceCategory === 'payout' && inv.recipientRole === 'pm';
    return true;
  });

  const saveInvoiceEdit = async (e) => {
    e.preventDefault();
    if (!editingInv) return;
    try {
      const res = await api.patch(`/invoices/${editingInv._id}`, {
        projectTitle: editingInv.projectTitle,
        clientName: editingInv.clientName,
        clientEmail: editingInv.clientEmail,
        amount: Number(editingInv.amount) || 0,
        status: editingInv.status,
        commitmentNote: editingInv.commitmentNote,
      });
      if (onInvoiceUpdated) onInvoiceUpdated(res.data);
      setEditingInv(null);
      addToast('Invoice updated');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update invoice', 'error');
    }
  };

  const deleteInvoice = async (id) => {
    if (!window.confirm('Delete this invoice? This cannot be undone.')) return;
    try {
      await api.delete(`/invoices/${id}`);
      if (onInvoiceDeleted) onInvoiceDeleted(id);
      addToast('Invoice deleted');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to delete invoice', 'error');
    }
  };

  const openBankEditor = () => {
    setBankForm(
      bankDetails || {
        bankName: '',
        accountTitle: '',
        accountNumber: '',
        iban: '',
        swiftCode: '',
        branchAddress: '',
        currency: 'USD / PKR / USDT',
        trc20Address: '',
        binanceId: '',
        cryptoEmail: '',
        payoneerEmail: '',
        payoneerId: '',
        paymentInstructions: '',
      }
    );
    setEditingBank(true);
  };

  const saveBank = async (e) => {
    e.preventDefault();
    setSavingBank(true);
    try {
      const res = await api.put('/invoices/bank-details', bankForm);
      onBankUpdated(res.data);
      setEditingBank(false);
      addToast(isFr ? 'Coordonnées bancaires mises à jour' : 'Studio bank details updated');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update bank details', 'error');
    } finally {
      setSavingBank(false);
    }
  };

  const verifyPayment = async (inv, nextStatus = 'Paid') => {
    setVerifyingId(inv._id);
    try {
      const res = await api.patch(`/invoices/${inv._id}/verify`, { status: nextStatus });
      onInvoiceUpdated(res.data);
      addToast(
        nextStatus === 'Paid'
          ? `Invoice ${inv.invoiceNumber} verified as Paid`
          : `Invoice ${inv.invoiceNumber} marked Unpaid`
      );
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update invoice', 'error');
    } finally {
      setVerifyingId('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Studio Bank Details Card */}
      <div className="p-6 clean-admin-card rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center text-orange-200 shrink-0 h-11 w-11 rounded-xl bg-gradient-to-br from-pink-500/30 to-orange-500/30">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white text-3d-admin font-display">
                {isFr
                  ? 'Banque, Crypto Wallet & Payoneer (Site Web)'
                  : 'Official Studio Bank, Crypto Wallet & Payoneer Accounts'}
              </h3>
              <p className="text-xs text-pink-100/80">
                {isFr
                  ? 'Affichés aux clients sur le portail de paiement du site (Virement, USDT TRC20 / Binance, Payoneer).'
                  : 'Displayed to clients on the public website & Payment Portal (Bank, Crypto TRC20/Binance & Payoneer).'}
              </p>
            </div>
          </div>

          {canEditBank && !editingBank && (
            <button
              onClick={openBankEditor}
              className="btn-3d-pink-orange flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
            >
              <Edit3 className="h-3.5 w-3.5" />
              {isFr ? 'Modifier Banque' : 'Edit Bank Details'}
            </button>
          )}
        </div>

        {editingBank ? (
          <form onSubmit={saveBank} className="grid gap-3 mt-5 sm:grid-cols-2">
            <input
              required
              placeholder="Bank Name *"
              value={bankForm.bankName}
              onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })}
              className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-xs text-white outline-none focus:border-orange-400"
            />
            <input
              required
              placeholder="Account Title *"
              value={bankForm.accountTitle}
              onChange={(e) => setBankForm({ ...bankForm, accountTitle: e.target.value })}
              className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-xs text-white outline-none focus:border-orange-400"
            />
            <input
              required
              placeholder="Account Number *"
              value={bankForm.accountNumber}
              onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
              className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-xs text-white outline-none focus:border-orange-400"
            />
            <input
              placeholder="IBAN"
              value={bankForm.iban}
              onChange={(e) => setBankForm({ ...bankForm, iban: e.target.value })}
              className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-xs text-white outline-none focus:border-orange-400"
            />
            <input
              placeholder="SWIFT / BIC Code"
              value={bankForm.swiftCode}
              onChange={(e) => setBankForm({ ...bankForm, swiftCode: e.target.value })}
              className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-xs text-white outline-none focus:border-orange-400"
            />
            <input
              placeholder="Currency (e.g. USD / PKR)"
              value={bankForm.currency}
              onChange={(e) => setBankForm({ ...bankForm, currency: e.target.value })}
              className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-xs text-white outline-none focus:border-orange-400"
            />
            <input
              placeholder="Branch Address"
              value={bankForm.branchAddress || ''}
              onChange={(e) => setBankForm({ ...bankForm, branchAddress: e.target.value })}
              className="sm:col-span-2 rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-xs text-white outline-none focus:border-orange-400"
            />
            <div className="pt-3 mt-1 border-t sm:col-span-2 border-pink-500/20">
              <div className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-orange-200">
                <Coins className="h-3.5 w-3.5 text-pink-300" />
                Crypto Wallet Details
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  placeholder="USDT (TRC20) Wallet Address"
                  value={bankForm.trc20Address || ''}
                  onChange={(e) => setBankForm({ ...bankForm, trc20Address: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-xs text-white outline-none focus:border-orange-400"
                />
                <input
                  placeholder="Binance Pay ID"
                  value={bankForm.binanceId || ''}
                  onChange={(e) => setBankForm({ ...bankForm, binanceId: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-xs text-white outline-none focus:border-orange-400"
                />
                <input
                  type="email"
                  placeholder="Crypto Account Email"
                  value={bankForm.cryptoEmail || ''}
                  onChange={(e) => setBankForm({ ...bankForm, cryptoEmail: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-xs text-white outline-none focus:border-orange-400"
                />
              </div>
            </div>
            <div className="pt-3 mt-1 border-t sm:col-span-2 border-pink-500/20">
              <div className="mb-2 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-orange-200">
                <Globe2 className="h-3.5 w-3.5 text-orange-300" />
                Payoneer Account Details
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="email"
                  placeholder="Payoneer Account Email"
                  value={bankForm.payoneerEmail || ''}
                  onChange={(e) => setBankForm({ ...bankForm, payoneerEmail: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-xs text-white outline-none focus:border-orange-400"
                />
                <input
                  placeholder="Payoneer Account ID / Tag"
                  value={bankForm.payoneerId || ''}
                  onChange={(e) => setBankForm({ ...bankForm, payoneerId: e.target.value })}
                  className="rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-xs text-white outline-none focus:border-orange-400"
                />
              </div>
            </div>
            <textarea
              rows={2}
              placeholder="Payment Instructions for Clients"
              value={bankForm.paymentInstructions}
              onChange={(e) => setBankForm({ ...bankForm, paymentInstructions: e.target.value })}
              className="sm:col-span-2 rounded-xl border border-pink-500/30 bg-[#140811] px-3.5 py-2 text-xs text-white outline-none focus:border-orange-400"
            />
            <div className="flex gap-2 sm:col-span-2">
              <button
                disabled={savingBank}
                type="submit"
                className="btn-3d-pink-orange flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
              >
                {savingBank ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save Bank Details
              </button>
              <button
                type="button"
                onClick={() => setEditingBank(false)}
                className="px-4 py-2 text-xs font-semibold text-pink-100 border rounded-xl border-pink-500/30"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : bankDetails ? (
          <div className="mt-4 grid gap-3 rounded-2xl border border-pink-500/20 bg-[#140811] p-4 text-xs sm:grid-cols-3">
            <div>
              <span className="text-pink-200/75">Bank Name</span>
              <div className="mt-0.5 font-semibold text-white">{bankDetails.bankName}</div>
            </div>
            <div>
              <span className="text-pink-200/75">Account Title</span>
              <div className="mt-0.5 font-semibold text-white">{bankDetails.accountTitle}</div>
            </div>
            <div>
              <span className="text-pink-200/75">Account Number</span>
              <div className="mt-0.5 font-mono font-bold text-orange-200">{bankDetails.accountNumber}</div>
            </div>
            <div>
              <span className="text-pink-200/75">IBAN</span>
              <div className="mt-0.5 font-mono text-white">{bankDetails.iban || '—'}</div>
            </div>
            <div>
              <span className="text-pink-200/75">SWIFT / Currency</span>
              <div className="mt-0.5 font-mono text-white">
                {bankDetails.swiftCode || '—'} ({bankDetails.currency})
              </div>
            </div>
            <div>
              <span className="text-pink-200/75">Branch</span>
              <div className="mt-0.5 text-white">{bankDetails.branchAddress || '—'}</div>
            </div>
            <div className="grid gap-3 pt-3 mt-1 border-t sm:col-span-3 border-pink-500/15 sm:grid-cols-2">
              <div className="rounded-xl border border-pink-500/20 bg-[#1a0b15] p-3">
                <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-orange-200">
                  <Coins className="h-3.5 w-3.5 text-pink-300" />
                  Crypto Wallet
                </div>
                <div className="space-y-1 text-[11px]">
                  <div className="text-white break-all">
                    <span className="text-pink-200/70">USDT TRC20: </span>
                    <span className="font-mono">{bankDetails.trc20Address || '—'}</span>
                  </div>
                  <div className="text-white">
                    <span className="text-pink-200/70">Binance Pay ID: </span>
                    <span className="font-mono">{bankDetails.binanceId || '—'}</span>
                  </div>
                  <div className="text-white">
                    <span className="text-pink-200/70">Crypto Email: </span>
                    <span className="font-mono">{bankDetails.cryptoEmail || '—'}</span>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-pink-500/20 bg-[#1a0b15] p-3">
                <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-orange-200">
                  <Globe2 className="h-3.5 w-3.5 text-orange-300" />
                  Payoneer Account
                </div>
                <div className="space-y-1 text-[11px]">
                  <div className="text-white break-all">
                    <span className="text-pink-200/70">Payoneer Email: </span>
                    <span className="font-mono">{bankDetails.payoneerEmail || '—'}</span>
                  </div>
                  <div className="text-white">
                    <span className="text-pink-200/70">Payoneer ID: </span>
                    <span className="font-mono">{bankDetails.payoneerId || '—'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {/* PM / Owner / Co-Founder: Send Milestone Payment Request to Client */}
      <div className="p-6 clean-admin-card rounded-2xl">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center shrink-0 h-11 w-11 rounded-xl bg-gradient-to-br from-amber-400/25 to-emerald-500/25 text-amber-200">
            <Send className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white text-3d-admin font-display">
              Request Milestone Payment from Client
            </h3>
            <p className="text-xs text-pink-100/80">
              Send an agreed milestone payment request directly to the client&apos;s website portal (Client Portal &amp; Pay) with the pre-set Developer, PM &amp; Owner Revenue split.
            </p>
          </div>
        </div>

        <form onSubmit={sendClientPaymentRequest} className="mt-4 space-y-3 text-xs">
          <div className="grid gap-3 sm:grid-cols-3">
            <select
              value={reqForm.projectId}
              onChange={(e) => handleReqProjectChange(e.target.value)}
              className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2.5 text-white outline-none focus:border-orange-400"
            >
              <option value="">Select Project (Auto-fills Client)</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title} ({p.clientName})
                </option>
              ))}
            </select>

            <select
              value={reqForm.taskId}
              onChange={(e) => handleReqTaskChange(e.target.value)}
              className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2.5 text-white outline-none focus:border-orange-400"
            >
              <option value="">Select Milestone (Optional)</option>
              {tasks
                .filter((tk) => !reqForm.projectId || tk.projectId === reqForm.projectId)
                .map((tk) => (
                  <option key={tk._id} value={tk._id}>
                    {tk.title} ({tk.status}) — Client ${Number(tk.milestoneAmount || 0).toLocaleString()}
                  </option>
                ))}
            </select>

            <input
              required
              placeholder="Milestone / Request Title *"
              value={reqForm.milestoneTitle}
              onChange={(e) => setReqForm({ ...reqForm, milestoneTitle: e.target.value })}
              className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2.5 text-white outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-5">
            <input
              required
              placeholder="Client Name *"
              value={reqForm.clientName}
              onChange={(e) => setReqForm({ ...reqForm, clientName: e.target.value })}
              className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2.5 text-white outline-none"
            />
            <input
              required
              type="email"
              placeholder="Client Email *"
              value={reqForm.clientEmail}
              onChange={(e) => setReqForm({ ...reqForm, clientEmail: e.target.value })}
              className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2.5 text-white outline-none"
            />
            <input
              required
              type="number"
              min="1"
              placeholder="Client Agreed $ *"
              value={reqForm.amount}
              onChange={(e) => setReqForm({ ...reqForm, amount: e.target.value })}
              className="rounded-xl border border-emerald-400/35 bg-[#140811] px-3 py-2.5 font-mono text-white outline-none"
            />
            <input
              type="number"
              min="0"
              placeholder="Dev Share $"
              value={reqForm.devShare}
              onChange={(e) => setReqForm({ ...reqForm, devShare: e.target.value })}
              className="rounded-xl border border-sky-400/35 bg-[#140811] px-3 py-2.5 font-mono text-white outline-none"
            />
            <input
              type="number"
              min="0"
              placeholder="PM Share $"
              value={reqForm.pmShare}
              onChange={(e) => setReqForm({ ...reqForm, pmShare: e.target.value })}
              className="rounded-xl border border-rose-400/35 bg-[#140811] px-3 py-2.5 font-mono text-white outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-pink-500/20 bg-[#140811] px-3.5 py-2 font-mono text-[11px]">
            <div className="flex flex-wrap gap-3">
              <span className="text-emerald-300">Client Request: ${Number(reqForm.amount || 0).toLocaleString()}</span>
              <span className="text-sky-300">Dev Share: ${Number(reqForm.devShare || 0).toLocaleString()}</span>
              <span className="text-rose-300">PM Share: ${Number(reqForm.pmShare || 0).toLocaleString()}</span>
              <span className="font-bold text-amber-300">
                Owner Revenue: ${Math.max((Number(reqForm.amount) || 0) - (Number(reqForm.devShare) || 0) - (Number(reqForm.pmShare) || 0), 0).toLocaleString()}
              </span>
            </div>
            <button
              disabled={sendingReq}
              type="submit"
              className="btn-3d-pink-orange flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
            >
              {sendingReq ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Send Request to Client
            </button>
          </div>
        </form>
      </div>

      {/* Owner / Co-Founder: Milestone Revenue Distribution Queue + Send Team Payout Slip */}
      {canEditBank && (
        <div className="p-6 clean-admin-card rounded-2xl">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center shrink-0 h-11 w-11 rounded-xl bg-gradient-to-br from-emerald-500/25 to-sky-500/25 text-emerald-200">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white text-3d-admin font-display">
                Agreed Milestone Payout Distribution &amp; Slip Sender
              </h3>
              <p className="text-xs text-pink-100/80">
                Select any completed milestone division below to send agreed Developer &amp; PM shares (with payment slip), or send a custom payout slip directly to any Developer or PM.
              </p>
            </div>
          </div>

          {invoices.some((i) => i.invoiceCategory !== 'payout' && ((i.devShare || 0) > 0 || (i.pmShare || 0) > 0)) && (
            <div className="mt-4 space-y-2.5 rounded-2xl border border-amber-400/25 bg-[#120710] p-4">
              <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Ready Milestone Splits (Click to Select &amp; Send Agreed Shares)
              </div>
              {invoices
                .filter((i) => i.invoiceCategory !== 'payout' && ((i.devShare || 0) > 0 || (i.pmShare || 0) > 0))
                .map((inv) => (
                  <div
                    key={`dist-${inv._id}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-pink-500/20 bg-[#180a14] p-3 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">
                        {inv.invoiceNumber} — {inv.projectTitle} ({inv.milestoneTitle})
                      </div>
                      <div className="mt-1 flex flex-wrap gap-2 font-mono text-[10px]">
                        <span
                          className={`rounded px-2 py-0.5 font-bold ${
                            inv.status === 'Paid'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/15 text-amber-200'
                          }`}
                        >
                          {inv.status === 'Paid'
                            ? `Client Paid $${Number(inv.amount || 0).toLocaleString()} ✓ Ready to Distribute`
                            : `Awaiting Client Payment ($${Number(inv.amount || 0).toLocaleString()} • ${inv.status})`}
                        </span>
                        <span className="text-sky-300">
                          Dev ({inv.assignedDevName || 'Dev'}): ${Number(inv.devShare || 0).toLocaleString()}
                        </span>
                        <span className="text-rose-300">
                          PM ({inv.assignedPmName || 'PM'}): ${Number(inv.pmShare || 0).toLocaleString()}
                        </span>
                        <span className="font-bold text-amber-300">
                          Owner Revenue: ${Number(inv.ownerRevenue || 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {Number(inv.devShare) > 0 && (
                        inv.devPayoutSent ? (
                          <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-300">
                            Dev Paid ✓
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => loadDistributionIntoPayout(inv, 'developer')}
                              className="rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
                            >
                              Select Dev (${Number(inv.devShare).toLocaleString()}) + Slip
                            </button>
                            {inv.assignedDevId && (
                              <button
                                type="button"
                                disabled={sendingPayout}
                                onClick={() => quickSendAgreedShare(inv, 'developer')}
                                className="rounded-lg bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-black hover:bg-sky-400"
                              >
                                Quick Send Dev
                              </button>
                            )}
                          </>
                        )
                      )}
                      {Number(inv.pmShare) > 0 && (
                        inv.pmPayoutSent ? (
                          <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-300">
                            PM Paid ✓
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => loadDistributionIntoPayout(inv, 'pm')}
                              className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25"
                            >
                              Select PM (${Number(inv.pmShare).toLocaleString()}) + Slip
                            </button>
                            {inv.assignedPmId && (
                              <button
                                type="button"
                                disabled={sendingPayout}
                                onClick={() => quickSendAgreedShare(inv, 'pm')}
                                className="rounded-lg bg-rose-400 px-2.5 py-1 text-[11px] font-bold text-black hover:bg-rose-300"
                              >
                                Quick Send PM
                              </button>
                            )}
                          </>
                        )
                      )}
                    </div>
                  </div>
                ))}
            </div>
          )}

          <form onSubmit={sendTeamPayoutSlip} className="mt-4 space-y-3 text-xs">
            <div className="grid gap-3 sm:grid-cols-3">
              <select
                required
                value={payoutForm.recipientId}
                onChange={(e) => handlePayoutRecipientChange(e.target.value)}
                className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2.5 text-white outline-none focus:border-orange-400"
              >
                <option value="">Select Specific Person (Dev / PM) *</option>
                {payableMembers.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.role === 'pm' ? 'Project Manager' : 'Developer'})
                  </option>
                ))}
              </select>

              <select
                value={payoutForm.projectId}
                onChange={(e) => handlePayoutProjectChange(e.target.value)}
                className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2.5 text-white outline-none focus:border-orange-400"
              >
                <option value="">Link to Project (Optional)</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title}
                  </option>
                ))}
              </select>

              <select
                value={payoutForm.taskId}
                onChange={(e) => handlePayoutTaskChange(e.target.value)}
                className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2.5 text-white outline-none focus:border-orange-400"
              >
                <option value="">Link to Milestone (Optional)</option>
                {tasks
                  .filter((tk) => !payoutForm.projectId || tk.projectId === payoutForm.projectId)
                  .map((tk) => (
                    <option key={tk._id} value={tk._id}>
                      {tk.title}
                    </option>
                  ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <input
                required
                type="number"
                min="1"
                placeholder="Payout Amount ($) *"
                value={payoutForm.amount}
                onChange={(e) => setPayoutForm({ ...payoutForm, amount: e.target.value })}
                className="rounded-xl border border-emerald-400/35 bg-[#140811] px-3 py-2.5 font-mono text-white outline-none focus:border-orange-400"
              />
              <select
                value={payoutForm.paymentMethod}
                onChange={(e) => setPayoutForm({ ...payoutForm, paymentMethod: e.target.value })}
                className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2.5 text-white outline-none"
              >
                <option>Bank Transfer</option>
                <option>Crypto (USDT TRC20 / Binance)</option>
                <option>Payoneer</option>
                <option>JazzCash / EasyPaisa</option>
              </select>
              <input
                placeholder="Transaction / Ref ID"
                value={payoutForm.paymentReference}
                onChange={(e) => setPayoutForm({ ...payoutForm, paymentReference: e.target.value })}
                className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2.5 text-white outline-none"
              />
              <input
                placeholder="Milestone / Payout Note"
                value={payoutForm.milestoneTitle}
                onChange={(e) => setPayoutForm({ ...payoutForm, milestoneTitle: e.target.value })}
                className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2.5 text-white outline-none"
              />
            </div>

            <SlipUploader
              slipData={payoutForm.slipData}
              slipFileName={payoutForm.slipFileName}
              onChange={({ slipData, slipFileName }) =>
                setPayoutForm((prev) => ({ ...prev, slipData, slipFileName }))
              }
              label="Attach Payout Receipt Slip (Sent Directly to Selected Developer / PM)"
            />

            <button
              disabled={sendingPayout}
              type="submit"
              className="btn-3d-pink-orange flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold disabled:opacity-60"
            >
              {sendingPayout ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              {sendingPayout ? 'Sending Payment & Slip...' : 'Send Payment & Slip to Specific Person'}
            </button>
          </form>
        </div>
      )}

      {/* Auto-Generated Invoices & Payment Verification */}
      <div className="p-6 clean-admin-card rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="flex items-center gap-2 text-lg font-bold text-white text-3d-admin font-display">
              <FileText className="w-5 h-5 text-pink-300" />
              {isFr
                ? `Factures & Bordereaux (${filteredInvoices.length})`
                : `Client Invoices & Team Payout Slips (${filteredInvoices.length})`}
            </h3>
            <p className="text-xs text-pink-100/80">
              {isFr
                ? 'Factures clients automatiques, paiements et bordereaux envoyés.'
                : 'Client invoices with uploaded receipts plus Developer & Project Manager payout slips.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            {[
              { id: 'all', label: `All (${invoices.length})` },
              { id: 'client', label: 'Client Invoices' },
              { id: 'developer', label: 'Developer Slips' },
              { id: 'pm', label: 'PM Slips' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setInvFilter(f.id)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  invFilter === f.id
                    ? 'btn-3d-pink-orange'
                    : 'border border-pink-500/25 bg-[#140811] text-pink-200 hover:border-orange-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filteredInvoices.length === 0 ? (
            <div className="p-6 text-xs text-center border border-dashed rounded-xl border-pink-500/25 text-pink-100/75">
              {isFr
                ? 'Aucune facture pour le moment.'
                : 'No records matching this filter yet.'}
            </div>
          ) : (
            filteredInvoices.map((inv) => (
              <div
                key={inv._id}
                className="flex flex-col gap-4 rounded-2xl border border-pink-500/25 bg-[#140811] p-4 text-xs sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-orange-300">{inv.invoiceNumber}</span>
                    <span className="font-bold text-white">{inv.projectTitle}</span>
                    <span className="rounded-md bg-pink-500/20 px-2 py-0.5 font-mono text-[10px] text-pink-200">
                      {inv.triggerType}
                    </span>
                    {inv.invoiceCategory === 'payout' && (
                      <span className="rounded-md bg-sky-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-200">
                        To: {inv.recipientName} ({inv.recipientRole === 'pm' ? 'PM' : 'Dev'})
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-pink-100/85">
                    {inv.invoiceCategory === 'payout' ? 'Recipient' : 'Client'}:{' '}
                    {inv.invoiceCategory === 'payout' ? inv.recipientName : inv.clientName}{' '}
                    {(inv.recipientEmail || inv.clientEmail) ? `(${inv.recipientEmail || inv.clientEmail})` : ''} •{' '}
                    Milestone: {inv.milestoneTitle}
                  </div>
                  <div className="mt-1 text-[11px] text-pink-200/75">{inv.commitmentNote}</div>
                  {inv.invoiceCategory !== 'payout' && (Number(inv.devShare) > 0 || Number(inv.pmShare) > 0 || Number(inv.ownerRevenue) > 0) && (
                    <div className="mt-1.5 flex flex-wrap gap-2 font-mono text-[10px]">
                      <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-200">
                        Owner Net: ${Number(inv.ownerRevenue || 0).toLocaleString()}
                      </span>
                      <span className="rounded bg-sky-500/15 px-2 py-0.5 text-sky-200">
                        Dev Share: ${Number(inv.devShare || 0).toLocaleString()} {inv.devPayoutSent ? '✓' : ''}
                      </span>
                      <span className="rounded bg-rose-500/15 px-2 py-0.5 text-rose-200">
                        PM Share: ${Number(inv.pmShare || 0).toLocaleString()} {inv.pmPayoutSent ? '✓' : ''}
                      </span>
                    </div>
                  )}
                  {inv.paymentReference && (
                    <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-[#230e1c] px-2.5 py-1 font-mono text-[11px] text-orange-200">
                      <CreditCard className="h-3.5 w-3.5 text-pink-300" />
                      {inv.paymentMethod}: Ref #{inv.paymentReference}
                      {inv.paymentProofNote ? ` — ${inv.paymentProofNote}` : ''}
                    </div>
                  )}
                  {inv.slipData && (
                    <div className="mt-2">
                      <SlipViewerButton slipData={inv.slipData} slipFileName={inv.slipFileName} />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="mr-auto sm:mr-0 sm:text-right">
                    <div className="text-xl font-extrabold text-white font-display">
                      ${Number(inv.amount || 0).toLocaleString()}
                    </div>
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                        inv.status === 'Paid'
                          ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                          : inv.status === 'Payment Submitted'
                            ? 'bg-orange-500/25 text-orange-200 ring-1 ring-orange-400/50'
                            : 'bg-pink-500/20 text-pink-200'
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>

                  {inv.status !== 'Paid' && (
                    <button
                      disabled={verifyingId === inv._id}
                      onClick={() => verifyPayment(inv, 'Paid')}
                      className="btn-3d-pink-orange flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold disabled:opacity-60"
                    >
                      {verifyingId === inv._id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      {isFr ? 'Valider Paiement' : 'Verify Paid'}
                    </button>
                  )}
                  {canEditBank && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingInv({ ...inv })}
                        className="rounded-xl border border-pink-500/30 bg-[#1e0b18] p-2 text-pink-200 hover:border-orange-400"
                        title="Edit Invoice"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteInvoice(inv._id)}
                        className="p-2 border rounded-xl border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/30"
                        title="Delete Invoice"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {editingInv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm" onClick={() => setEditingInv(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md p-6 glass-panel rounded-3xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white text-3d-admin font-display">Edit Invoice</h3>
              <button onClick={() => setEditingInv(null)} className="text-pink-200 hover:text-white"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={saveInvoiceEdit} className="mt-4 space-y-3 text-xs">
              <input required placeholder="Project Title" value={editingInv.projectTitle || ''} onChange={(e) => setEditingInv({ ...editingInv, projectTitle: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="Client Name" value={editingInv.clientName || ''} onChange={(e) => setEditingInv({ ...editingInv, clientName: e.target.value })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
                <input type="email" placeholder="Client Email" value={editingInv.clientEmail || ''} onChange={(e) => setEditingInv({ ...editingInv, clientEmail: e.target.value })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" placeholder="Amount ($)" value={editingInv.amount ?? 0} onChange={(e) => setEditingInv({ ...editingInv, amount: Number(e.target.value) })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
                <select value={editingInv.status || 'Unpaid'} onChange={(e) => setEditingInv({ ...editingInv, status: e.target.value })} className="rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white">
                  <option value="Unpaid">Unpaid</option>
                  <option value="Payment Submitted">Payment Submitted</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>
              <input placeholder="Commitment Note" value={editingInv.commitmentNote || ''} onChange={(e) => setEditingInv({ ...editingInv, commitmentNote: e.target.value })} className="w-full rounded-xl border border-pink-500/30 bg-[#140811] px-3 py-2 text-white" />
              <button type="submit" className="btn-3d-pink-orange w-full rounded-xl py-2.5 font-bold">Save Invoice Changes</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}