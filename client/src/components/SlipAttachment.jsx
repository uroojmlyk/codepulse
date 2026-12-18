import { useState } from 'react';
import { Download, Eye, FileText, Paperclip, Upload, X } from 'lucide-react';

export function SlipUploader({
  slipData = '',
  slipFileName = '',
  onChange,
  label = 'Attach Payment Slip / Receipt (Screenshot or PDF)',
  theme = 'admin', // 'admin' | 'site'
}) {
  const [error, setError] = useState('');

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError('File must be under 3 MB');
      return;
    }
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      onChange({
        slipData: String(reader.result || ''),
        slipFileName: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  const borderCls =
    theme === 'site'
      ? 'border-lime-400/30 bg-[#0b100b] text-zinc-200'
      : 'border-pink-500/30 bg-[#140811] text-pink-100';

  const btnCls =
    theme === 'site'
      ? 'border-lime-400/40 bg-lime-400/15 text-lime-200 hover:bg-lime-400/25'
      : 'border-pink-400/40 bg-pink-500/20 text-white hover:bg-orange-500/25';

  return (
    <div className={`rounded-xl border p-3 ${borderCls}`}>
      <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-semibold">
        <span className="flex items-center gap-1.5">
          <Paperclip className="h-3.5 w-3.5 text-amber-300" />
          {label}
        </span>
        {slipData && (
          <button
            type="button"
            onClick={() => onChange({ slipData: '', slipFileName: '' })}
            className="text-[10px] font-bold text-rose-300 hover:text-rose-200"
          >
            Remove Slip
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${btnCls}`}>
          <Upload className="h-3.5 w-3.5" />
          {slipData ? 'Replace Slip' : 'Upload Payment Slip'}
          <input
            type="file"
            accept="image/*,.pdf"
            onChange={handleFile}
            className="hidden"
          />
        </label>

        {slipData && (
          <div className="flex items-center gap-2">
            {slipData.startsWith('data:image/') ? (
              <img
                src={slipData}
                alt={slipFileName || 'Payment Slip'}
                className="object-cover w-10 h-10 border rounded-lg border-white/20"
              />
            ) : (
              <FileText className="w-6 h-6 text-amber-300" />
            )}
            <span className="max-w-[200px] truncate font-mono text-[10px] text-emerald-300">
              {slipFileName || 'Slip attached'}
            </span>
          </div>
        )}
      </div>

      {error && <div className="mt-1.5 text-[11px] text-rose-400">{error}</div>}
    </div>
  );
}

export function SlipViewerButton({ slipData, slipFileName, label = 'View Payment Slip' }) {
  const [open, setOpen] = useState(false);
  if (!slipData) return null;
  const isImage = slipData.startsWith('data:image/') || slipData.includes('kind=image');

  return (
    <>
      <div className="inline-flex items-center gap-1.5">
        {isImage ? (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/25"
          >
            <Eye className="w-3 h-3" />
            {label}
          </button>
        ) : null}
        <a
          href={slipData}
          download={slipFileName || 'payment-slip'}
          className="inline-flex items-center gap-1 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-200 hover:bg-sky-500/25"
        >
          <Download className="w-3 h-3" />
          Download Slip
        </a>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={() => setOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[90vh] w-full max-w-2xl overflow-auto rounded-3xl border border-white/15 bg-[#0d1210] p-5"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="font-mono text-xs font-bold text-white truncate">
                {slipFileName || 'Payment Receipt Slip'}
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={slipData}
                  download={slipFileName || 'payment-slip'}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-black"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-lg border border-white/20 p-1.5 text-white hover:bg-white/10"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <img
              src={slipData}
              alt={slipFileName || 'Payment Slip'}
              className="mx-auto max-h-[75vh] w-auto rounded-2xl border border-white/10 object-contain"
            />
          </div>
        </div>
      )}
    </>
  );
}