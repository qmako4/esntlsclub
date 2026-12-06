import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { DietFilters } from '../types';
import PaywallModal from '../components/PaywallModal';

interface PlusState {
  isPlus: boolean;
  openPaywall: (reason?: string) => void;
  /** Demo switch so the Trace+ UI can be previewed before billing is connected. */
  setPlusPreview: (on: boolean) => void;
  filters: DietFilters;
  setFilters: (f: DietFilters) => void;
}

const Ctx = createContext<PlusState | null>(null);

const DEFAULT_FILTERS: DietFilters = { seedOilFree: false, zeroEmulsifiers: false, lowMicroplastics: false };

export function PlusProvider({ children }: { children: ReactNode }) {
  const [isPlus, setIsPlus] = useLocalStorage<boolean>('trace:plus-preview', false);
  const [filters, setFilters] = useLocalStorage<DietFilters>('trace:filters', DEFAULT_FILTERS);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<string | undefined>();

  const openPaywall = useCallback((r?: string) => { setReason(r); setOpen(true); }, []);
  const value = useMemo<PlusState>(
    () => ({ isPlus, openPaywall, setPlusPreview: setIsPlus, filters: isPlus ? filters : DEFAULT_FILTERS, setFilters }),
    [isPlus, openPaywall, setIsPlus, filters, setFilters],
  );

  return (
    <Ctx.Provider value={value}>
      {children}
      <PaywallModal open={open} reason={reason} onClose={() => setOpen(false)} onPreviewUnlock={() => { setIsPlus(true); setOpen(false); }} />
    </Ctx.Provider>
  );
}

export function usePlus(): PlusState {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePlus must be used inside PlusProvider');
  return v;
}
