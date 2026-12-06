import { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { CameraOff } from 'lucide-react';

interface Props { onDetect: (code: string) => void }

const READER_ID = 'trace-reader';

export default function Scanner({ onDetect }: Props) {
  const [error, setError] = useState<string | null>(null);
  const last = useRef<{ code: string; at: number } | null>(null);
  const cb = useRef(onDetect);
  cb.current = onDetect;

  useEffect(() => {
    const scanner = new Html5Qrcode(READER_ID, {
      verbose: false,
      useBarCodeDetectorIfSupported: true,
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.UPC_E,
      ],
    });

    const started = scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: (w, h) => ({ width: Math.floor(Math.min(w * 0.85, 340)), height: Math.floor(Math.min(h * 0.5, 170)) }) },
        (text) => {
          const now = Date.now();
          if (last.current && last.current.code === text && now - last.current.at < 4000) return;
          last.current = { code: text, at: now };
          cb.current(text);
        },
        () => { /* per-frame "no code found" noise */ },
      )
      .then(() => true)
      .catch((e: unknown) => {
        const msg = String(e);
        setError(
          /NotAllowed|Permission/i.test(msg)
            ? 'Camera permission was denied. Allow camera access in your browser settings, or type the barcode instead.'
            : /NotFound|Requested device not found/i.test(msg)
              ? 'No camera was found on this device. Type the barcode instead.'
              : 'The camera could not start. Camera scanning needs HTTPS. You can type the barcode instead.',
        );
        return false;
      });

    return () => {
      void started.then((ok) => {
        if (ok) scanner.stop().then(() => scanner.clear()).catch(() => undefined);
      });
    };
  }, []);

  return (
    <div className="overflow-hidden rounded-3xl border border-line bg-ink shadow-lift">
      <div id={READER_ID} className="min-h-[260px] w-full [&_video]:!w-full [&_video]:object-cover" />
      {error ? (
        <div className="flex items-start gap-3 bg-white p-4 text-[14px] text-slate2" role="alert">
          <CameraOff size={18} className="mt-0.5 shrink-0" aria-hidden /> {error}
        </div>
      ) : (
        <p className="bg-ink px-4 py-3 text-center text-[13px] text-white/70">Point the camera at the barcode on the pack.</p>
      )}
    </div>
  );
}
