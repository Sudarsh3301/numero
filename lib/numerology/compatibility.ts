import { getPlanetRelationship } from './planets';

type MathProfile = { driver: number; missing: number[]; present: number[]; repeated: number[] };
type Rel = 'friend' | 'neutral' | 'enemy';

// Graha Maitri: the friendship is read from both sides (same planet counts as mutual friends).
// Points from Daivajna Manohara (quoted in the Muhurta Chintamani vivah commentary), mapped onto the
// course weights: 5 -> 40%, 3 -> 30%, 0 -> 0%.
const PAIR: Record<string, { points: number; weight: number; label: string }> = {
  'friend/friend':   { points: 5,   weight: 40, label: 'Mutual friends' },
  'friend/neutral':  { points: 4,   weight: 35, label: 'Friend and neutral' },
  'neutral/neutral': { points: 3,   weight: 30, label: 'Mutually neutral' },
  'enemy/friend':    { points: 1,   weight: 10, label: 'Friend and enemy' },
  'enemy/neutral':   { points: 0.5, weight: 5,  label: 'Neutral and enemy' },
  'enemy/enemy':     { points: 0,   weight: 0,  label: 'Mutual enemies' },
};

export function driverPair(d1: number, d2: number) {
  const a: Rel = d1 === d2 ? 'friend' : getPlanetRelationship(d1, d2);
  const b: Rel = d1 === d2 ? 'friend' : getPlanetRelationship(d2, d1);
  const key = [a, b].sort().join('/');
  // enemy only when both sides are enemies; one-sided enmity is 'mixed'
  const rel = key === 'friend/friend' ? 'friend' : key === 'enemy/enemy' ? 'enemy' : key.includes('enemy') ? 'mixed' : 'neutral';
  return { ...PAIR[key], rel };
}

/** Partnership score from two math-layer profiles. Shared by the score card and the AI request. */
export function computeCompatibility(m1: MathProfile, m2: MathProfile) {
  let score = 0;
  const breakdown: { label: string; value: string }[] = [];

  const pair = driverPair(m1.driver, m2.driver);
  const driverRel = pair.rel;
  score += pair.weight;
  breakdown.push({ label: `Drivers: ${pair.label}`, value: `+${pair.weight}%` });

  const m1Has = m1.present.concat(m1.repeated);
  const m2Has = m2.present.concat(m2.repeated);
  const p1Gives = m2.missing.filter(n => m1Has.includes(n));
  const p2Gives = m1.missing.filter(n => m2Has.includes(n));
  const exchanges = p1Gives.length + p2Gives.length;
  if (exchanges > 0) {
    const added = Math.min(exchanges * 10, 40);
    score += added;
    breakdown.push({ label: `Number Exchanges (${exchanges})`, value: `+${added}%` });
  }

  const has56 = (h: number[]) => h.includes(5) && h.includes(6);
  const fiveSix: [boolean, string][] = [
    [m1Has.includes(5) && m2Has.includes(5), 'Both have Number 5'],
    [m1Has.includes(6) && m2Has.includes(6), 'Both have Number 6'],
    [has56(m1Has) && has56(m2Has), 'Both have 5 & 6'],
    [has56(m1Has) || has56(m2Has), '5 & 6 in one chart'],
  ];
  for (const [ok, label] of fiveSix) if (ok) { score += 5; breakdown.push({ label, value: '+5%' }); }

  // Partnership special notes: hard warnings, not score points
  const warnings: string[] = [];
  if (driverRel === 'enemy') warnings.push('Driver numbers are mutual enemies: not compatible, whatever the score.');
  if (driverRel === 'mixed') warnings.push('One driver counts the other as an enemy.');
  if ([5, 6].every(n => !m1Has.includes(n) && !m2Has.includes(n))) warnings.push('Both charts miss 5 and 6: not a stable match.');
  if ([4, 8, 9, 7].every(n => m1Has.includes(n) && m2Has.includes(n))) warnings.push('Both charts have 4, 8, 9 and 7: ego clashes.');
  if (m1.driver === m2.driver && [4, 8, 9, 7].includes(m1.driver)) warnings.push(`Both drivers are ${m1.driver}: they should not partner.`);

  score = Math.max(0, Math.min(100, score));
  const scoreText = driverRel === 'enemy' ? 'Not compatible'
    : score >= 75 ? 'Excellent' : score >= 65 ? 'Best' : score >= 55 ? 'Good' : score >= 50 ? 'Average' : 'Not good';

  return {
    score, scoreText, breakdown, exchanges, driverRel, driverPoints: pair.points, p1Gives, p2Gives, warnings,
    missingBoth: m1.missing.filter(n => m2.missing.includes(n)),
  };
}
