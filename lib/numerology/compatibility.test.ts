import { describe, it, expect } from 'vitest';
import { computeCompatibility } from './compatibility';

describe('computeCompatibility', () => {
  it('scores 14-03-1998 with 22-11-1999 (Mercury-Rahu: friend and neutral, 4 exchanges)', () => {
    const arjun = { gender: 'M', dob: '1998-03-14', driver: 5, missing: [2, 5, 6, 7], present: [3, 4, 8], repeated: [1, 9] };
    const meera = { gender: 'F', dob: '1999-11-22', driver: 4, missing: [3, 4, 5, 6, 7, 8], present: [], repeated: [1, 2, 9] };
    const c = computeCompatibility(arjun, meera);
    expect(c.score).toBe(75);
    expect(c.scoreText).toBe('Excellent');
    expect(c.warnings).toEqual(['Both charts miss 5 and 6: not a stable match.']);
    expect(c.exchanges).toBe(4);
    expect(c.p1Gives).toEqual([3, 4, 8]);
    expect(c.p2Gives).toEqual([2]);
    expect(c.missingBoth).toEqual([5, 6, 7]);
    expect(computeCompatibility(meera, arjun).score).toBe(75); // form order must not change the score
  });

  it('reads the friendship from both sides (Graha Maitri)', () => {
    const p = (d: number) => ({ driver: d, missing: [], present: [], repeated: [] });
    expect(computeCompatibility(p(1), p(6)).driverRel).toBe('enemy');      // Sun-Venus: mutual enemies
    expect(computeCompatibility(p(2), p(5)).breakdown[0].value).toBe('+10%'); // Moon friend, Mercury enemy
    expect(computeCompatibility(p(2), p(9)).breakdown[0].value).toBe('+35%'); // Moon neutral, Mars friend
    expect(computeCompatibility(p(9), p(2)).breakdown[0].value).toBe('+35%'); // order does not matter
  });

  it('enemy drivers are not compatible whatever the score; same driver gets no bonus', () => {
    const a = { driver: 1, missing: [], present: [5, 6], repeated: [] };
    const b = { driver: 8, missing: [], present: [5, 6], repeated: [] };
    expect(computeCompatibility(a, b).scoreText).toBe('Not compatible');
    const s = computeCompatibility({ ...a, driver: 3 }, { ...b, driver: 3 });
    expect(s.breakdown.some(x => x.label.includes('Shared'))).toBe(false);
    expect(s.score).toBe(40 + 20); // friend + all four 5/6 lines
  });
});
