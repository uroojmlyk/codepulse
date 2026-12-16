import mongoose from 'mongoose';

const bankSettingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'primary' },
    bankName: { type: String, required: true },
    accountTitle: { type: String, required: true },
    accountNumber: { type: String, required: true },
    iban: { type: String, default: '' },
    swiftCode: { type: String, default: '' },
    branchAddress: { type: String, default: '' },
    currency: { type: String, default: 'USD / PKR / USDT' },
    trc20Address: { type: String, default: '' },
    binanceId: { type: String, default: '' },
    cryptoEmail: { type: String, default: '' },
    payoneerEmail: { type: String, default: '' },
    payoneerId: { type: String, default: '' },
    paymentInstructions: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('BankSetting', bankSettingSchema);
