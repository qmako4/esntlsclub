import { useState } from 'react';
import { Camera, ClipboardPaste } from 'lucide-react';
import type { OffProduct } from '../types';

interface Props { onAnalyse: (product: OffProduct) => void }

/** Fallback when a barcode isn't in the database: paste the ingredients list. */
export default function LabelScanner({ onAnalyse }: Props) {
  const [name, setName] = useState('');
  const [text, setText] = useState('');

  const submit = () => {
    if (text.trim().length < 3) return;
    onAnalyse({ code: 'label', product_name: name.trim() || 'Label scan', ingredients_text: text.trim() });
  };

  return (
    <div className="card space-y-4 p-5">
      <div>
        <h2 className="text-[22px]">Scan an ingredients label</h2>
        <p className="mt-1 text-[14px] leading-snug text-slate2">Copy the ingredients from the pack and paste them here. Trace checks additives, seed oils and other flags. Without barcode data there is no NOVA or nutrition score, so results are based on ingredients only.</p>
      </div>
      <label className="block">
        <span className="eyebrow">Product name (optional)</span>
        <input className="input mt-1.5" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Chocolate hazelnut spread" />
      </label>
      <label className="block">
        <span className="eyebrow">Ingredients</span>
        <textarea className="input mt-1.5 min-h-[120px] py-3" value={text} onChange={(e) => setText(e.target.value)} placeholder="Sugar, palm oil, hazelnuts, skimmed milk powder, emulsifier (lecithins, E322)…" />
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <button className="btn-primary flex-1" onClick={submit} disabled={text.trim().length < 3}><ClipboardPaste size={18} aria-hidden /> Analyse ingredients</button>
        <button className="btn-ghost flex-1" disabled title="Photo scanning is coming soon"><Camera size={18} aria-hidden /> Photo OCR · coming soon</button>
      </div>
    </div>
  );
}
