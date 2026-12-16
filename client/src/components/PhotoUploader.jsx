import { useRef, useState } from 'react';
import { Camera, Link2, Trash2, Upload } from 'lucide-react';

/**
 * Resizes & compresses uploaded image files in-browser via Canvas so they save
 * cleanly as lightweight JPEG data URLs in MongoDB / JSON without external storage.
 */
function compressImageToDataUrl(file, maxSize = 380) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function PhotoUploader({ value = '', onChange, name = 'Member', label = 'Profile Picture' }) {
  const fileRef = useRef(null);
  const [processing, setProcessing] = useState(false);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessing(true);
    try {
      const dataUrl = await compressImageToDataUrl(file);
      onChange(dataUrl);
    } catch {
      // ignore invalid image
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="rounded-2xl border border-pink-500/20 bg-[#140811] p-3.5">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-xs font-medium text-pink-100/85">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="inline-flex items-center gap-1 text-[11px] text-rose-300 hover:text-rose-200"
          >
            <Trash2 className="h-3 w-3" />
            Remove
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3.5">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-pink-400/60 bg-[#240e1d]">
          {value ? (
            <img src={value} alt={name} className="h-full w-full object-cover" />
          ) : (
            <Camera className="h-6 w-6 text-orange-400/75" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={processing}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-pink-400/40 bg-pink-500/15 px-3 py-1.5 text-xs font-semibold text-pink-200 transition hover:border-orange-400/60 hover:bg-orange-500/20 hover:text-orange-200"
            >
              <Upload className="h-3.5 w-3.5" />
              {processing ? 'Processing...' : 'Upload Picture'}
            </button>
            <span className="text-[11px] text-pink-200/55">or paste image URL below</span>
          </div>

          <div className="relative">
            <Link2 className="absolute top-2.5 left-2.5 h-3.5 w-3.5 text-pink-200/45" />
            <input
              type="text"
              value={value.startsWith('data:') ? '' : value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={
                value.startsWith('data:')
                  ? 'Uploaded image ready (or paste URL to replace)'
                  : 'https://example.com/photo.jpg'
              }
              className="w-full rounded-xl border border-pink-500/25 bg-[#10060d] py-1.5 pr-3 pl-8 text-xs text-rose-50 outline-none focus:border-orange-400"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
