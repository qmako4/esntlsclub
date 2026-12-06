import { motion } from 'framer-motion';
import { Droplets, Home, ScanLine, Sprout } from 'lucide-react';
import type { Tab } from '../types';

const ITEMS: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'scan', label: 'Scan', icon: ScanLine },
  { id: 'water', label: 'Water & Farms', icon: Droplets },
  { id: 'longevity', label: 'Longevity', icon: Sprout },
];

export default function Dock({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="glass flex w-full max-w-md items-center justify-between rounded-full p-1.5 shadow-dock">
        {ITEMS.map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button key={id} onClick={() => onChange(id)} aria-current={active ? 'page' : undefined} className="relative flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-1">
              {active && <motion.span layoutId="dock-pill" className="absolute inset-0 rounded-full bg-forest" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <Icon size={19} className={`relative z-10 transition-colors ${active ? 'text-white' : 'text-slate2'}`} aria-hidden />
              <span className={`relative z-10 text-[10.5px] font-semibold leading-none transition-colors ${active ? 'text-white' : 'text-slate2'}`}>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
