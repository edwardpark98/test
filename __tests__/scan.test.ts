import { describe, expect, it, jest } from '@jest/globals';
import { guessExercise, guessMedicine, ScanLine } from '../src/scan';

jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));

const L = (...texts: string[]): ScanLine[] => texts.map((text, i) => ({ text, height: 0.05 - i * 0.004, top: i * 0.05 }));

describe('guessMedicine', () => {
  it('reads a UK pharmacy dispensing label', () => {
    const g = guessMedicine(
      L('PARACETAMOL 500MG TABLETS', 'Take TWO tablets FOUR times a day', 'Do not take more than 8 tablets in 24 hours', 'Do not take with any other paracetamol products', 'Mr E Park  12/11/26', 'Keep out of the reach and sight of children'),
    );
    expect(g.name).toBe('Paracetamol');
    expect(g.strength).toBe('500 MG');
    expect(g.unit).toBe('tablet');
    expect(g.qty).toBe(2);
    expect(g.timesPerDay).toBe(4);
    expect(g.notes).toMatch(/do not take with any other paracetamol products/i);
  });

  it('maps a brand name on a box to the generic', () => {
    const g = guessMedicine(L('Nurofen', 'Ibuprofen 200 mg', 'Tablets', '16 coated tablets'));
    expect(g.name).toBe('Ibuprofen');
    expect(g.strength).toBe('200 mg');
  });

  it('uses a brand alone when no generic is printed', () => {
    expect(guessMedicine(L('Calpol', 'Six Plus', 'Oral suspension', '250mg/5ml')).name).toBe('Paracetamol');
  });

  it('prefers the longest matching name', () => {
    expect(guessMedicine(L('CO-CODAMOL 30/500 TABLETS', 'Take ONE or TWO tablets every 6 hours')).name).toBe('Co-codamol');
  });

  it('reads liquids, courses and food notes', () => {
    const g = guessMedicine(L('Amoxicillin 250mg/5ml oral suspension', 'Take 5ml THREE times a day for 7 days', 'Take with or after food'));
    expect(g.name).toBe('Amoxicillin');
    expect(g.unit).toBe('ml');
    expect(g.timesPerDay).toBe(3);
    expect(g.days).toBe(7);
    expect(g.notes).toMatch(/with or after food/i);
  });

  it('understands "every N hours" and once daily', () => {
    expect(guessMedicine(L('Take one tablet every 8 hours')).timesPerDay).toBe(3);
    expect(guessMedicine(L('Omeprazole 20mg capsules', 'Take ONE capsule each morning before food')).timesPerDay).toBe(1);
  });

  it('offers prominent lines when the name is unknown', () => {
    const g = guessMedicine(L('ZEPHYRIX', '10 mg film-coated tablets', 'Keep out of the reach and sight of children'));
    expect(g.name).toBeUndefined();
    expect(g.candidates[0]).toBe('ZEPHYRIX');
    expect(g.candidates.join(' ')).not.toMatch(/reach and sight/i);
  });
});

describe('guessExercise', () => {
  it('reads a physio exercise sheet', () => {
    const g = guessExercise(L('Straight Leg Raise', 'Lie on your back with one knee bent.', 'Hold for 5 seconds.', 'Repeat 10 times, 3 sets', 'Do this twice a day'));
    expect(g.name).toBe('Straight leg raise');
    expect(g.reps).toBe(10);
    expect(g.sets).toBe(3);
    expect(g.timesPerDay).toBe(2);
    expect(g.notes).toMatch(/hold for 5 seconds/i);
  });

  it('matches aliases and "3 x 12"', () => {
    const g = guessExercise(L('GLUTE BRIDGE', '3 x 12', '3 times a day'));
    expect(g.name).toBe('Bridges');
    expect(g.sets).toBe(3);
    expect(g.reps).toBe(12);
    expect(g.timesPerDay).toBe(3);
  });

  it('falls back to the biggest line for an unknown exercise', () => {
    expect(guessExercise(L('Towel scrunches', 'Scrunch the towel with your toes')).name).toBe('Towel Scrunches');
  });
});
