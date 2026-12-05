import { memo, useMemo } from 'react';
import { computeCompatibility } from '@/lib/numerology/compatibility';
import { getPlanetAssociation } from '@/lib/numerology/planets';
import { PERSON_COLORS } from '@/lib/theme';

// "Uranus (Rahu)" -> "Rahu"
const planetOf = (n: number) => getPlanetAssociation(n).name.replace(/.*\((.*)\)/, '$1');

interface PartnershipScoreCardProps {
  m1: any;
  m2: any;
}

export const PartnershipScoreCard = memo(function PartnershipScoreCard({
  m1,
  m2,
}: PartnershipScoreCardProps) {
  const comp = useMemo(() => computeCompatibility(m1, m2), [m1, m2]);

  const scoreColor = comp.score >= 70 ? 'text-emerald-400' : comp.score >= 50 ? 'text-amber-400' : 'text-red-400';
  const scoreText = comp.scoreText;
  const n1 = m1.name || 'Person 1';
  const n2 = m2.name || 'Person 2';
  const support = [
    { from: n1, to: n2, nums: comp.p1Gives as number[], color: PERSON_COLORS.p1 },
    { from: n2, to: n1, nums: comp.p2Gives as number[], color: PERSON_COLORS.p2 },
  ];

  return (
    <div className="w-full max-w-6xl mx-auto px-4 mb-4 font-sans">
      <div className="bg-gradient-to-br from-black/40 to-black/20 rounded-3xl p-6 md:p-8 border border-white/10 flex flex-col md:flex-row gap-8 items-center md:items-start relative overflow-hidden backdrop-blur-md">
        
        {/* SCORE GAUGE */}
        <div className="flex flex-col items-center justify-center shrink-0 w-28 h-28 md:w-48 md:h-48 rounded-full border-4 md:border-[6px] border-white/5 relative">
          <div className="absolute inset-0 rounded-full border-t-4 border-l-4 md:border-t-[6px] md:border-l-[6px] opacity-70"
            style={{
              borderColor: comp.score >= 70 ? '#34d399' : comp.score >= 50 ? '#fbbf24' : '#f87171',
              transform: `rotate(${comp.score * 3.6 - 135}deg)`, transition: 'transform 1s ease-out'
            }}
          />
          <div className={`text-3xl md:text-5xl font-black ${scoreColor} drop-shadow-lg`}>{comp.score}%</div>
          <div className="text-xs md:text-sm font-bold text-white/60 tracking-wider mt-1 uppercase">{scoreText}</div>
        </div>

        {/* COMPARISON DETAILS */}
        <div className="flex flex-col flex-1 w-full gap-6">
          <div className="flex items-center gap-3 border-b border-white/10 pb-4">
            <h3 className="text-2xl font-bold text-white flex items-center gap-2">
              <span>💞</span> Partnership Match
            </h3>
          </div>

          {/* WHO SUPPORTS WHOM */}
          <div className="flex flex-col gap-3">
            <h4 className="text-xs text-white/50 uppercase tracking-widest font-bold">Who supports whom</h4>
            {support.map(s => (
              <div key={s.from} className="flex flex-col sm:flex-row sm:items-center gap-3 bg-white/5 rounded-2xl px-4 py-3 border-l-4" style={{ borderColor: s.color }}>
                <div className="text-sm text-white/80 sm:w-56 shrink-0">
                  <span className="font-bold" style={{ color: s.color }}>{s.from}</span> fills {s.to}'s missing
                </div>
                {s.nums.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {s.nums.map(n => (
                      <div key={n} className="flex items-baseline gap-1.5 rounded-xl px-3 py-1.5 bg-black/30 border" style={{ borderColor: s.color }}>
                        <span className="text-xl font-black text-white">{n}</span>
                        <span className="text-xs text-white/60">{planetOf(n)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-sm text-white/40">nothing — {s.to}'s missing numbers are missing here too</div>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
            
            {/* BREAKDOWN */}
            <div className="flex flex-col gap-3 bg-black/20 p-4 rounded-2xl border border-white/5">
              <h4 className="text-xs text-white/50 uppercase tracking-widest font-bold">Calculation Breakdown</h4>
              <ul className="text-sm flex flex-col gap-2">
                {comp.breakdown.map((b, i) => (
                  <li key={i} className="flex justify-between items-center bg-white/5 px-3 py-2 rounded-lg">
                    <span className="text-white/80">{b.label}</span>
                    <span className="font-bold text-white">{b.value}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* SYNERGY & WARNINGS */}
            <div className="flex flex-col gap-3">
              {comp.driverRel === 'friend' && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-2xl">
                  <h4 className="text-xs text-emerald-300 uppercase tracking-widest font-bold mb-2">Strengths</h4>
                  <p className="text-sm text-emerald-100/80 leading-snug">Your Driver numbers are natural friends, making collaboration easy.</p>
                </div>
              )}

              {comp.missingBoth.length > 0 && (
                <div className="bg-amber-500/10 border border-amber-500/30 p-4 rounded-2xl">
                  <h4 className="text-xs text-amber-300 uppercase tracking-widest font-bold mb-2">Mutual Gaps</h4>
                  <p className="text-sm text-amber-100/80 leading-snug">
                    Both of you are missing: <span className="font-bold text-white bg-black/30 px-1.5 py-0.5 rounded">{comp.missingBoth.join(', ')}</span>.
                    You may both struggle in these areas without external support.
                  </p>
                </div>
              )}
              
              {comp.warnings.length > 0 && (
                <div className="bg-red-500/10 border border-red-500/30 p-4 rounded-2xl">
                  <h4 className="text-xs text-red-300 uppercase tracking-widest font-bold mb-2">Friction Alert</h4>
                  {comp.warnings.map(w => (
                    <p key={w} className="text-sm text-red-100/80 leading-snug">{w}</p>
                  ))}
                </div>
              )}
            </div>

          </div>
        </div>

      </div>
    </div>
  );
});
