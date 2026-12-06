import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import type { Tab } from './types';
import { PlusProvider } from './context/PlusContext';
import Dock from './components/Dock';
import HomeScreen from './components/HomeScreen';
import ScanScreen from './components/ScanScreen';
import WaterFarmsScreen from './components/WaterFarmsScreen';
import LongevityScreen from './components/LongevityScreen';

export default function App() {
  const [tab, setTab] = useState<Tab>('home');
  useEffect(() => { window.scrollTo({ top: 0 }); }, [tab]);

  return (
    <PlusProvider>
      <main className="mx-auto w-full max-w-md px-5 pb-36 pt-[max(1.25rem,env(safe-area-inset-top))]">
        {/* Enter-only transition: exit animations combined with shared-layout pills can leave the old screen stuck. */}
        <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          {tab === 'home' && <HomeScreen go={setTab} />}
          {tab === 'scan' && <ScanScreen />}
          {tab === 'water' && <WaterFarmsScreen />}
          {tab === 'longevity' && <LongevityScreen />}
        </motion.div>
      </main>
      <Dock tab={tab} onChange={setTab} />
    </PlusProvider>
  );
}
