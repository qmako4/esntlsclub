import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface Option { value: string; label: string; icon?: ReactNode }
interface Props { options: Option[]; value: string; onChange: (v: string) => void; label: string }

export default function Segmented({ options, value, onChange, label }: Props) {
  const id = label.replace(/\s+/g, '-');
  return (
    <div role="tablist" aria-label={label} className="flex rounded-full border border-line bg-white p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button key={o.value} role="tab" aria-selected={active} onClick={() => onChange(o.value)} className={`relative flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full px-2 text-[13px] font-semibold transition-colors ${active ? 'text-white' : 'text-slate2'}`}>
            {active && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-full bg-forest" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <span className="relative z-10 flex items-center gap-1.5">{o.icon}{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
