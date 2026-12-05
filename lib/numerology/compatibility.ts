import { getPlanetRelationship } from './planets';

type MathProfile = { driver: number; missing: number[]; present: number[]; repeated: number[]; gender?: string; dob?: string };

// The planet friend lists are one-way (5 lists 4 as neutral, 4 lists 5 as friend), so the direction must not
// depend on form order. Read from the male's driver; for the same gender, from the elder's.
function lead(m1: MathProfile, m2: MathProfile) {
  if (m1.gender !== m2.gender) return m2.gender === 'M' ? [m2, m1] : [m1, m2];
  return (m2.dob ?? '') < (m1.dob ?? '') ? [m2, m1] : [m1, m2];
}

/** Partnership score from two math-layer profiles. Shared by the score card and the AI request. */
export function computeCompatibility(m1: MathProfile, m2: MathProfile) {
  let score = 0;
  const breakdown: { label: string; value: string }[] = [];

  const [first, second] = lead(m1, m2);
  const driverRel = getPlanetRelationship(first.driver, second.driver);
  if (driverRel === 'friend') {
    score += 40;
    breakdown.push({ label: 'Driver Harmony (Friendly)', value: '+40%' });
  } else if (driverRel === 'neutral') {
    score += 30;
    breakdown.push({ label: 'Driver Harmony (Neutral)', value: '+30%' });
  } else {
    breakdown.push({ label: 'Driver Conflict (Anti/Enemy)', value: '0%' });
  }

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
  if (driverRel === 'enemy') warnings.push('Driver numbers are enemies: not compatible, whatever the score.');
  if ([5, 6].every(n => !m1Has.includes(n) && !m2Has.includes(n))) warnings.push('Both charts miss 5 and 6: not a stable match.');
  if ([4, 8, 9, 7].every(n => m1Has.includes(n) && m2Has.includes(n))) warnings.push('Both charts have 4, 8, 9 and 7: ego clashes.');
  if (m1.driver === m2.driver && [4, 8, 9, 7].includes(m1.driver)) warnings.push(`Both drivers are ${m1.driver}: they should not partner.`);

  score = Math.max(0, Math.min(100, score));
  const scoreText = driverRel === 'enemy' ? 'Not compatible'
    : score >= 75 ? 'Excellent' : score >= 65 ? 'Best' : score >= 55 ? 'Good' : score >= 50 ? 'Average' : 'Not good';

  return {
    score, scoreText, breakdown, exchanges, driverRel, p1Gives, p2Gives, warnings,
    missingBoth: m1.missing.filter(n => m2.missing.includes(n)),
  };
}
