import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Infinity as InfinityIcon, Droplets, SlidersHorizontal, X } from 'lucide-react';
import { PLANS, startCheckout, type Plan } from '../services/billing';

interface Props { open: boolean; reason?: string; onClose: () => void; onPreviewUnlock: () => void }

const FEATURES = [
  { icon: InfinityIcon, title: 'Unlimited scans, offline', body: 'Scan as much as you like and keep your history on your device.' },
  { icon: SlidersHorizontal, title: 'Custom red-flag filters', body: 'Seed-oil free, zero emulsifiers, low microplastics.' },
  { icon: Droplets, title: 'Full postcode water breakdown', body: 'The detailed lab-style view for your area, beyond hardness.' },
];

export default function PaywallModal({ open, reason, onClose, onPreviewUnlock }: Props) {
  const [plan, setPlan] = useState<Plan>('yearly');
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setMsg(null);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const go = async () => {
    const { configured } = await startCheckout(plan);
    if (!configured) setMsg('Payments are not connected in this build yet, so nothing has been charged.');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-3 backdrop-blur-sm sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div role="dialog" aria-modal="true" aria-labelledby="plus-title" className="w-full max-w-md overflow-hidden rounded-[28px] bg-white shadow-lift" initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }} onClick={(e) => e.stopPropagation()}>
            <div className="bg-forest p-6 text-white">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/70">Trace+</p>
                  <h2 id="plus-title" className="mt-1 text-[30px] leading-tight">Go further with Trace+</h2>
                </div>
                <button onClick={onClose} aria-label="Close" className="-m-2 flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"><X size={20} /></button>
              </div>
              {reason && <p className="mt-2 text-[14px] text-white/80">{reason}</p>}
            </div>
            <div className="space-y-5 p-6">
              <ul className="space-y-4">
                {FEATURES.map(({ icon: Icon, title, body }) => (
                  <li key={title} className="flex gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-100 text-forest"><Icon size={17} aria-hidden /></span><span><span className="block text-[15px] font-semibold">{title}</span><span className="block text-[13px] leading-snug text-slate2">{body}</span></span></li>
                ))}
              </ul>
              <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Plan">
                {(['monthly', 'yearly'] as Plan[]).map((p) => (
                  <button key={p} role="radio" aria-checked={plan === p} onClick={() => setPlan(p)} className={`relative rounded-2xl border p-4 text-left transition ${plan === p ? 'border-forest bg-forest-100' : 'border-line bg-white'}`}>
                    {p === 'yearly' && <span className="absolute -top-2.5 right-3 rounded-full bg-forest px-2 py-0.5 text-[10px] font-bold text-white">BEST VALUE</span>}
                    <span className="eyebrow block">{p === 'monthly' ? 'Monthly' : 'Yearly'}</span>
                    <span className="tnum mt-1 block font-serif text-[26px]">{PLANS[p].price}<span className="font-sans text-[13px] text-slate2"> /{PLANS[p].per}</span></span>
                    <span className="mt-0.5 block text-[12px] text-slate2">{PLANS[p].note}</span>
                  </button>
                ))}
              </div>
              <button className="btn-primary w-full" onClick={() => void go()}><Check size={18} aria-hidden /> Continue with {plan === 'yearly' ? 'yearly' : 'monthly'}</button>
              {msg && <p className="text-center text-[13px] text-slate2" role="status">{msg}</p>}
              <button className="w-full text-center text-[13px] font-medium text-slate2 underline underline-offset-4" onClick={onPreviewUnlock}>Preview Trace+ features (demo, no payment)</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
