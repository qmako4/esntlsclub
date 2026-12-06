import { motion } from 'framer-motion';
import { scoreBand } from '../utils/scoreEngine';

interface Props { score: number; size?: number; dark?: boolean; label?: boolean }

export const toneColor = (tone: 'good' | 'ok' | 'poor', dark = false) =>
  tone === 'good' ? (dark ? '#7FD1A4' : '#1B3B2B') : tone === 'ok' ? (dark ? '#E6B35A' : '#A9690B') : dark ? '#F08A74' : '#B4442F';

export default function ScoreRing({ score, size = 120, dark = false, label = true }: Props) {
  const stroke = Math.max(6, size * 0.075);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const band = scoreBand(score);
  const color = toneColor(band.tone, dark);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Score ${score.toFixed(1)} out of 10, ${band.label}`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={dark ? 'rgba(255,255,255,0.14)' : '#EAEAEA'} strokeWidth={stroke} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - score / 10) }}
          transition={{ type: 'spring', stiffness: 60, damping: 16 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="tnum font-serif leading-none" style={{ fontSize: size * 0.34, color: dark ? '#fff' : '#111' }}>{score.toFixed(1)}</span>
        {label && <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color }}>{band.label}</span>}
      </div>
    </div>
  );
}
