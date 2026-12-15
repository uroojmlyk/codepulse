import { useState } from 'react';
import { Building2, CheckCircle2, Coins, CreditCard, Edit3, FileText, Globe2, Loader2, Save } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useLang } from '../context/LanguageContext';

export default function InvoicesBankView({
  invoices = [],
  bankDetails,
  onInvoiceUpdated,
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
      <div className="clean-admin-card rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500/30 to-orange-500/30 text-orange-200">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-3d-admin font-display text-lg font-bold text-white">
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
          <form onSubmit={saveBank} className="mt-5 grid gap-3 sm:grid-cols-2">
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
            <div className="sm:col-span-2 mt-1 border-t border-pink-500/20 pt-3">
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
            <div className="sm:col-span-2 mt-1 border-t border-pink-500/20 pt-3">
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
            <div className="sm:col-span-2 flex gap-2">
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
                className="rounded-xl border border-pink-500/30 px-4 py-2 text-xs font-semibold text-pink-100"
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
            <div className="sm:col-span-3 mt-1 grid gap-3 border-t border-pink-500/15 pt-3 sm:grid-cols-2">
              <div className="rounded-xl border border-pink-500/20 bg-[#1a0b15] p-3">
                <div className="mb-1.5 flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-orange-200">
                  <Coins className="h-3.5 w-3.5 text-pink-300" />
                  Crypto Wallet
                </div>
                <div className="space-y-1 text-[11px]">
                  <div className="break-all text-white">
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
                  <div className="break-all text-white">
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

      {/* Auto-Generated Invoices & Payment Verification */}
      <div className="clean-admin-card rounded-2xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-3d-admin flex items-center gap-2 font-display text-lg font-bold text-white">
              <FileText className="h-5 w-5 text-pink-300" />
              {isFr
                ? `Factures Générées Automatiquement (${invoices.length})`
                : `Auto-Generated Project & Milestone Invoices (${invoices.length})`}
            </h3>
            <p className="text-xs text-pink-100/80">
              {isFr
                ? 'Créées automatiquement lorsqu’un jalon ou un projet est marqué Terminé selon l’engagement.'
                : 'Automatically generated whenever a milestone (Done) or project (Completed) finishes per commitment.'}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {invoices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-pink-500/25 p-6 text-center text-xs text-pink-100/75">
              {isFr
                ? 'Aucune facture pour le moment. Terminez un jalon ou un projet pour en générer une automatiquement.'
                : 'No invoices generated yet. Mark any milestone as Done or project as Completed to auto-generate an invoice.'}
            </div>
          ) : (
            invoices.map((inv) => (
              <div
                key={inv._id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-pink-500/25 bg-[#140811] p-4 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-orange-300">{inv.invoiceNumber}</span>
                    <span className="font-bold text-white">{inv.projectTitle}</span>
                    <span className="rounded-md bg-pink-500/20 px-2 py-0.5 font-mono text-[10px] text-pink-200">
                      {inv.triggerType}
                    </span>
                  </div>
                  <div className="mt-1 text-pink-100/85">
                    Client: {inv.clientName} {inv.clientEmail ? `(${inv.clientEmail})` : ''} • Milestone: {inv.milestoneTitle}
                  </div>
                  <div className="mt-1 text-[11px] text-pink-200/75">{inv.commitmentNote}</div>
                  {inv.paymentReference && (
                    <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-lg bg-[#230e1c] px-2.5 py-1 font-mono text-[11px] text-orange-200">
                      <CreditCard className="h-3.5 w-3.5 text-pink-300" />
                      {inv.paymentMethod}: Ref #{inv.paymentReference}
                      {inv.paymentProofNote ? ` — ${inv.paymentProofNote}` : ''}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="font-display text-xl font-extrabold text-white">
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
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
