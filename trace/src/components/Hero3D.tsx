import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import ScoreRing from './ScoreRing';

/** Interactive 3D showcase: layers float at different depths and tilt with the pointer or touch. */
export default function Hero3D() {
  const reduce = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const spring = { stiffness: 140, damping: 16, mass: 0.6 };
  const rotY = useSpring(useTransform(x, [-0.5, 0.5], [-16, 16]), spring);
  const rotX = useSpring(useTransform(y, [-0.5, 0.5], [12, -12]), spring);

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left) / r.width - 0.5);
    y.set((e.clientY - r.top) / r.height - 0.5);
  };
  const reset = () => { x.set(0); y.set(0); };

  return (
    <div className="relative mx-auto h-[320px] w-full select-none" style={{ perspective: 1100, touchAction: 'pan-y' }} onPointerMove={move} onPointerLeave={reset} onPointerUp={reset} aria-label="Interactive preview of a Trace result" role="img">
      <motion.div className="absolute inset-0" style={{ rotateX: reduce ? 0 : rotX, rotateY: reduce ? 0 : rotY, transformStyle: 'preserve-3d' }}>
        {/* base plate */}
        <div className="absolute left-1/2 top-1/2 h-[250px] w-[250px] -translate-x-1/2 -translate-y-1/2 rounded-[40px] border border-line bg-white shadow-lift" style={{ transform: 'translateZ(0px)' }} />
        {/* dark card */}
        <div className="absolute left-[8%] top-[10%] w-[58%] rounded-3xl bg-ink p-4 text-white shadow-lift" style={{ transform: 'translateZ(60px) rotate(-5deg)' }}>
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">Example · Ultra-processed</p>
          <p className="mt-1 font-serif text-[18px] leading-tight">Chocolate spread</p>
          <p className="mt-2 text-[12px] text-[#F08A74]">E471 · seed oil · 56g sugar</p>
          <p className="tnum mt-1 font-serif text-[34px] leading-none text-[#F08A74]">2.1</p>
        </div>
        {/* hero ring */}
        <div className="absolute right-[10%] top-[26%] rounded-[36px] border border-line bg-white p-4 shadow-lift" style={{ transform: 'translateZ(110px) rotate(3deg)' }}>
          <ScoreRing score={9.2} size={128} />
          <p className="mt-1 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-slate2">Example · Oats</p>
        </div>
        {/* floating chips */}
        <span className="absolute left-[14%] top-[62%] rounded-full bg-forest px-3 py-1.5 text-[12px] font-semibold text-white shadow-lift" style={{ transform: 'translateZ(150px)' }}>No additives found</span>
        <span className="absolute right-[6%] top-[8%] rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold text-flag shadow-lift" style={{ transform: 'translateZ(130px)' }}>Seed oil</span>
        <span className="tnum absolute left-[40%] top-[84%] rounded-full border border-line bg-white px-3 py-1.5 text-[12px] font-semibold shadow-lift" style={{ transform: 'translateZ(90px)' }}>NOVA 1</span>
      </motion.div>
    </div>
  );
}
