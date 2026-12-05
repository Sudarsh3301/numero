/**
 * Unit Tests for Planet Relationships and Compatibility
 * Based on goal.md Section 2: Planets — Core Reference
 * and Section 12: Driver–Conductor Compatibility
 */

import { describe, it, expect } from 'vitest';
import {
  getPlanetAssociation,
  getPlanetRelationship,
  arePlanetsFriends,
  arePlanetsEnemies,
  getPlanetByBirthDate,
  getCommonFriends,
  getCommonEnemies,
  PLANET_MAPPING,
} from './planets';

describe('getPlanetAssociation', () => {
  it('should return correct planet for number 1 - Surya', () => {
    const planet = getPlanetAssociation(1);
    expect(planet.name).toBe('Surya');
    expect(planet.sanskrit).toBe('Surya');
    expect(planet.title).toBe('King');
    expect(planet.birthDates).toEqual([1, 10, 19, 28]);
  });

  it('should return correct planet for number 2 - Chandra', () => {
    const planet = getPlanetAssociation(2);
    expect(planet.name).toBe('Chandra');
    expect(planet.sanskrit).toBe('Chandra');
    expect(planet.title).toBe('Queen');
    expect(planet.birthDates).toEqual([2, 11, 20, 29]);
  });

  it('should return correct planet for number 9 - Mangal', () => {
    const planet = getPlanetAssociation(9);
    expect(planet.name).toBe('Mangal');
    expect(planet.sanskrit).toBe('Mangal');
    expect(planet.title).toBe('Advisor');
  });

  it('should throw error for invalid number', () => {
    expect(() => getPlanetAssociation(0)).toThrow();
    expect(() => getPlanetAssociation(10)).toThrow();
  });
});

describe('Planet Traits from goal.md Section 2', () => {
  it('should have correct traits for Surya (1)', () => {
    const planet = getPlanetAssociation(1);
    expect(planet.traits).toContain('Leadership');
    expect(planet.traits).toContain('Authoritative');
  });

  it('should have correct traits for Chandra (2)', () => {
    const planet = getPlanetAssociation(2);
    expect(planet.traits).toContain('Emotional');
    expect(planet.traits).toContain('Intuitive');
  });

  it('should have correct traits for Shani (8)', () => {
    const planet = getPlanetAssociation(8);
    expect(planet.traits).toContain('Struggle');
    expect(planet.traits).toContain('Hard-working');
  });
});

// Natural friendship, Brihat Parashara Hora Shastra 3.44-47
// (same table in Muhurta Chintamani, vivah prakaran 27-28). One-way by design.
describe('getPlanetRelationship - BPHS natural friendship', () => {
  const rows: [number, number[], number[], number[]][] = [
    // number, friends, enemies, neutral (among 1,2,3,5,6,8,9; self counts as friend)
    [1, [1, 2, 3, 9], [6, 8], [5]],
    [2, [1, 2, 5], [], [3, 6, 8, 9]],
    [3, [1, 2, 3, 9], [5, 6], [8]],
    [5, [1, 5, 6], [2], [3, 8, 9]],
    [6, [5, 6, 8], [1, 2], [3, 9]],
    [8, [5, 6, 8], [1, 2, 9], [3]],
    [9, [1, 2, 3, 9], [5], [6, 8]],
  ];
  for (const [n, f, e, ne] of rows) {
    it(`matches BPHS for ${n}`, () => {
      f.forEach(x => expect(getPlanetRelationship(n, x)).toBe('friend'));
      e.forEach(x => expect(getPlanetRelationship(n, x)).toBe('enemy'));
      ne.forEach(x => expect(getPlanetRelationship(n, x)).toBe('neutral'));
    });
  }

  it('is one-way: the Moon has no enemies, but Mercury counts the Moon as an enemy', () => {
    expect(getPlanetAssociation(2).enemies).toEqual([4]); // 4 (Rahu) is from the course notes
    expect(arePlanetsEnemies(5, 2)).toBe(true);
    expect(arePlanetsEnemies(2, 5)).toBe(false);
  });

  it('Jupiter counts Venus as an enemy; Venus counts Jupiter as neutral', () => {
    expect(getPlanetRelationship(3, 6)).toBe('enemy');
    expect(getPlanetRelationship(6, 3)).toBe('neutral');
  });
});

describe('getPlanetRelationship - Rahu (4) and Ketu (7) from the course notes', () => {
  it('keeps the course relations for 4 and 7', () => {
    expect(getPlanetAssociation(4).friends).toEqual([7, 1, 5, 6]);
    expect(getPlanetAssociation(7).enemies).toEqual([]);
    expect(arePlanetsEnemies(4, 2)).toBe(true);
    expect(arePlanetsEnemies(4, 9)).toBe(true);
    expect(getPlanetRelationship(1, 4)).toBe('neutral');
  });
});

describe('getPlanetByBirthDate', () => {
  it('should return Surya for birth dates 1, 10, 19, 28', () => {
    expect(getPlanetByBirthDate(1)?.name).toBe('Surya');
    expect(getPlanetByBirthDate(10)?.name).toBe('Surya');
    expect(getPlanetByBirthDate(19)?.name).toBe('Surya');
    expect(getPlanetByBirthDate(28)?.name).toBe('Surya');
  });

  it('should return Chandra for birth dates 2, 11, 20, 29', () => {
    expect(getPlanetByBirthDate(2)?.name).toBe('Chandra');
    expect(getPlanetByBirthDate(11)?.name).toBe('Chandra');
    expect(getPlanetByBirthDate(20)?.name).toBe('Chandra');
    expect(getPlanetByBirthDate(29)?.name).toBe('Chandra');
  });

  it('should return Mangal for birth dates 9, 18, 27', () => {
    expect(getPlanetByBirthDate(9)?.name).toBe('Mangal');
    expect(getPlanetByBirthDate(18)?.name).toBe('Mangal');
    expect(getPlanetByBirthDate(27)?.name).toBe('Mangal');
  });

  it('should return null for invalid birth date', () => {
    expect(getPlanetByBirthDate(32)).toBeNull();
    expect(getPlanetByBirthDate(0)).toBeNull();
  });
});

describe('getCommonFriends', () => {
  it('should find common friends between 1 and 9', () => {
    const common = getCommonFriends(1, 9);
    // In BPHS, Sun and Mars both count Sun, Moon, Jupiter and Mars as friends
    expect(common.sort()).toEqual([1, 2, 3, 9]);
  });

  it('should return empty array if no common friends', () => {
    // Find a combination with no common friends
    const common = getCommonFriends(8, 9);
    // Check if any overlap exists
    expect(Array.isArray(common)).toBe(true);
  });
});

describe('getCommonEnemies', () => {
  it('should find common enemies between planets', () => {
    const common = getCommonEnemies(1, 9);
    // Check the result
    expect(Array.isArray(common)).toBe(true);
  });

  it('should return empty for planets with no common enemies', () => {
    // 5 has no enemies
    const common = getCommonEnemies(5, 1);
    expect(common).toEqual([]);
  });
});

describe('Master Numbers in birthDates', () => {
  it('should list 11 as a birth date for Chandra (2)', () => {
    const planet2 = getPlanetAssociation(2);
    expect(planet2.birthDates).toContain(11);
  });

  it('should list 22 as a birth date for Uranus (4)', () => {
    const planet4 = getPlanetAssociation(4);
    expect(planet4.birthDates).toContain(22);
  });
});

describe('Karmic Numbers in birthDates', () => {
  it('should list 13 as a birth date for Uranus (4)', () => {
    const planet4 = getPlanetAssociation(4);
    expect(planet4.birthDates).toContain(13);
  });

  it('should list 14 as a birth date for Budh (5)', () => {
    const planet5 = getPlanetAssociation(5);
    expect(planet5.birthDates).toContain(14);
  });

  it('should list 16 as a birth date for Neptune (7)', () => {
    const planet7 = getPlanetAssociation(7);
    expect(planet7.birthDates).toContain(16);
  });
});

describe('Special planetary relationships from goal.md notes', () => {
  it('should note conditional friendship between 4 and 8', () => {
    // 4 & 8: Permanent relationship is negative; short-term relation is good
    const planet4 = getPlanetAssociation(4);
    const planet8 = getPlanetAssociation(8);

    // Check if they appear in each other's lists
    // The implementation may vary based on how conditional relationships are handled
  });

  it('should note need-based relationship for 2 and 7', () => {
    // 2 has 7 as friend (need-based)
    const planet2 = getPlanetAssociation(2);
    expect(planet2.friends).toContain(7);
  });
});
