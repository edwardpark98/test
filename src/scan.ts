// Turns the text read from a photo (a medicine box, pharmacy label or physio sheet)
// into suggested form values. Pure functions, so they can be tested without a camera.
import { MEDS, UNITS } from './lib';

export type ScanLine = { text: string; height?: number; top?: number };

export type MedGuess = {
  name?: string;
  strength?: string;
  unit?: string;
  qty?: number;
  timesPerDay?: number;
  days?: number;
  notes?: string;
  /** Other prominent lines the person can pick as the name instead. */
  candidates: string[];
};

export type ExerciseGuess = {
  name?: string;
  sets?: number;
  reps?: number;
  timesPerDay?: number;
  notes?: string;
  candidates: string[];
};

/** Common physio exercises, with the other names they go by. */
export const EXERCISES: { name: string; aliases?: string[] }[] = [
  { name: 'Ankle pumps', aliases: ['ankle circles'] },
  { name: 'Heel slides' },
  { name: 'Quad sets', aliases: ['quadriceps sets', 'static quads', 'quad squeezes', 'static quadriceps'] },
  { name: 'Straight leg raise', aliases: ['straight leg raises', 'slr'] },
  { name: 'Short arc quads', aliases: ['short arc quad'] },
  { name: 'Long arc quads', aliases: ['long arc quad', 'seated knee extension', 'knee extension'] },
  { name: 'Glute squeezes', aliases: ['glute sets', 'buttock squeezes', 'gluteal squeezes'] },
  { name: 'Bridges', aliases: ['bridge', 'glute bridge', 'glute bridges', 'hip bridge'] },
  { name: 'Clamshells', aliases: ['clams', 'clam shells', 'clamshell'] },
  { name: 'Hip abduction', aliases: ['side leg raise', 'side lying leg raise', 'hip abductions'] },
  { name: 'Calf raises', aliases: ['heel raises', 'calf raise', 'heel raise'] },
  { name: 'Mini squats', aliases: ['mini squat', 'partial squats'] },
  { name: 'Wall squats', aliases: ['wall sits', 'wall squat', 'wall slide squats'] },
  { name: 'Sit to stand', aliases: ['sit-to-stand', 'chair stands', 'chair rises'] },
  { name: 'Step-ups', aliases: ['step ups', 'step up'] },
  { name: 'Hamstring stretch', aliases: ['hamstring stretches'] },
  { name: 'Hamstring curls', aliases: ['hamstring curl', 'knee flexion', 'knee bends'] },
  { name: 'Calf stretch', aliases: ['calf stretches', 'gastrocnemius stretch'] },
  { name: 'Hip flexor stretch', aliases: ['hip flexor stretches'] },
  { name: 'Knee to chest', aliases: ['knee to chest stretch', 'single knee to chest'] },
  { name: 'Pelvic tilts', aliases: ['pelvic tilt'] },
  { name: 'Lower trunk rotations', aliases: ['trunk rotations', 'knee rolls'] },
  { name: 'Cat-camel', aliases: ['cat camel', 'cat cow', 'cat-cow'] },
  { name: 'Bird dog', aliases: ['bird dogs', 'bird-dog'] },
  { name: 'Plank', aliases: ['planks'] },
  { name: 'Dead bug', aliases: ['dead bugs'] },
  { name: 'Pendulum swings', aliases: ['pendulums', 'pendulum', 'codman pendulum', 'shoulder pendulum'] },
  { name: 'Wall slides', aliases: ['wall slide', 'wall walks', 'finger walks'] },
  { name: 'Shoulder blade squeezes', aliases: ['scapular squeezes', 'scapular retraction', 'shoulder squeezes'] },
  { name: 'External rotation', aliases: ['external rotations', 'shoulder external rotation'] },
  { name: 'Internal rotation', aliases: ['internal rotations', 'shoulder internal rotation'] },
  { name: 'Shoulder flexion', aliases: ['arm raises', 'shoulder raises'] },
  { name: 'Chin tucks', aliases: ['chin tuck', 'neck retraction'] },
  { name: 'Neck rotations', aliases: ['neck rotation', 'neck turns'] },
  { name: 'Wrist flexion and extension', aliases: ['wrist curls', 'wrist flexion', 'wrist extension'] },
  { name: 'Grip strengthening', aliases: ['grip squeezes', 'ball squeezes', 'putty squeezes'] },
  { name: 'Balance on one leg', aliases: ['single leg stance', 'single leg balance', 'one leg stand'] },
  { name: 'Heel-to-toe walking', aliases: ['tandem walking', 'heel to toe walk'] },
  { name: 'Marching on the spot', aliases: ['marching', 'seated marching', 'standing marching'] },
  { name: 'Deep breathing', aliases: ['breathing exercises', 'diaphragmatic breathing'] },
];

/** Brand names on boxes, mapped to the generic name in the medicine list. */
const BRANDS: Record<string, string> = {
  nurofen: 'Ibuprofen', advil: 'Ibuprofen', brufen: 'Ibuprofen', motrin: 'Ibuprofen',
  calpol: 'Paracetamol', panadol: 'Paracetamol', tylenol: 'Paracetamol', anadin: 'Paracetamol',
  losec: 'Omeprazole', prilosec: 'Omeprazole', nexium: 'Esomeprazole', zoton: 'Lansoprazole',
  lipitor: 'Atorvastatin', zocor: 'Simvastatin', crestor: 'Rosuvastatin',
  zoloft: 'Sertraline', lustral: 'Sertraline', prozac: 'Fluoxetine', cipramil: 'Citalopram',
  glucophage: 'Metformin', eliquis: 'Apixaban', xarelto: 'Rivaroxaban', plavix: 'Clopidogrel',
  zyrtec: 'Cetirizine', piriton: 'Chlorphenamine', clarityn: 'Loratadine', claritin: 'Loratadine',
  ventolin: 'Salbutamol', lyrica: 'Pregabalin', neurontin: 'Gabapentin', voltarol: 'Diclofenac sodium',
  voltaren: 'Diclofenac sodium', imodium: 'Loperamide', senokot: 'Senna', dulcolax: 'Bisacodyl',
  movicol: 'Macrogol compound', zofran: 'Ondansetron', augmentin: 'Co-amoxiclav', keflex: 'Cefalexin',
  synthroid: 'Levothyroxine sodium', coumadin: 'Warfarin', zithromax: 'Clarithromycin',
};

const NUMBER_WORDS: Record<string, number> = {
  one: 1, a: 1, an: 1, single: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  half: 0.5, twelve: 12, fifteen: 15, twenty: 20, thirty: 30,
};
const num = (w: string) => (/^\d+(\.\d+)?$/.test(w) ? parseFloat(w) : NUMBER_WORDS[w.toLowerCase()]);

const norm = (s: string) => ' ' + s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
const hasPhrase = (hay: string, phrase: string) => hay.includes(norm(phrase));
const titleCase = (s: string) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());

/** Lines that are words people would use as a name: not prices, codes, dates or boilerplate. */
const BOILER = /\b(keep out|reach and sight|of children|pharmacy|dispensed|patient|leaflet|read the|store below|batch|lot|exp|expiry|use by|barcode|www\.|\.com|tel|nhs|date)\b/i;
function prominent(lines: ScanLine[]): string[] {
  return lines
    .map((l, i) => ({ text: l.text.trim(), h: l.height ?? 0, i }))
    .filter((l) => l.text.length >= 3 && /[a-z]{3,}/i.test(l.text) && !BOILER.test(l.text) && !/^\W*\d[\d\s/.:-]*\W*$/.test(l.text))
    .sort((a, b) => b.h - a.h || a.i - b.i)
    .map((l) => l.text.replace(/\s+/g, ' '))
    .filter((t, i, a) => a.findIndex((x) => x.toLowerCase() === t.toLowerCase()) === i)
    .slice(0, 6);
}

function timesPerDay(text: string): number | undefined {
  const t = text.toLowerCase();
  const hours = t.match(/every\s+(\d+)\s*(?:-\s*\d+\s*)?hours?/);
  if (hours) {
    const h = +hours[1];
    if (h > 0) return Math.max(1, Math.min(4, Math.round(24 / h)));
  }
  if (/\b(four|4)\s*times\b|\bqds\b|\bqid\b/.test(t)) return 4;
  if (/\b(three|3)\s*times\b|\btds\b|\btid\b/.test(t)) return 3;
  if (/\btwice\b|\b(two|2)\s*times\b|\bbd\b|\bbid\b|morning and (night|evening)/.test(t)) return 2;
  if (/\bonce\b|\b(one|1)\s*times?\b|\bdaily\b|\b(every|each) (day|morning|night|evening)\b|\bat night\b|\bin the morning\b|\bod\b/.test(t)) return 1;
  return undefined;
}

function courseDays(text: string): number | undefined {
  const t = text.toLowerCase();
  const d = t.match(/for\s+(\w+)\s+days?/);
  if (d && num(d[1])) return num(d[1]);
  const w = t.match(/for\s+(\w+)\s+weeks?/);
  if (w && num(w[1])) return num(w[1]) * 7;
  if (/for\s+a\s+week\b/.test(t)) return 7;
  return undefined;
}

const NOTE_PATTERNS = [
  /with or after food/i, /with food/i, /after food/i, /before food/i, /with a meal/i, /on an empty stomach/i,
  /with (a )?(full )?glass of water/i, /swallow(ed)? whole/i, /do not (crush|chew)/i, /avoid alcohol/i,
  /(may|can) cause drowsiness/i, /do not (drive|operate)/i, /do not take (with )?(other|any other)[^.]*/i,
  /stop if [^.]*/i, /hold (for )?\d+\s*(seconds|secs|s)\b/i, /keep (your )?back straight/i,
];
function notesFrom(text: string): string | undefined {
  const found: string[] = [];
  for (const p of NOTE_PATTERNS) {
    const m = text.match(p);
    if (m) {
      const s = m[0].trim().replace(/\s+/g, ' ');
      if (!found.some((f) => f.toLowerCase().includes(s.toLowerCase()))) found.push(s.charAt(0).toUpperCase() + s.slice(1).toLowerCase());
    }
  }
  return found.length ? found.join('. ') : undefined;
}

/** Suggest a medicine entry from the text on a box or pharmacy label. */
export function guessMedicine(lines: ScanLine[]): MedGuess {
  const all = lines.map((l) => l.text).join('\n');
  const hay = norm(all);
  const candidates = prominent(lines);

  // Name: a generic from the list (longest match wins, so "Co-codamol" beats "Codeine"), then a brand.
  let name = MEDS.filter((m) => hasPhrase(hay, m)).sort((a, b) => b.length - a.length)[0];
  if (!name) {
    const brand = Object.keys(BRANDS).find((b) => hay.includes(' ' + b + ' '));
    if (brand) name = BRANDS[brand];
  }

  const strengthM = all.match(/(\d+(?:[.,]\d+)?)\s?(mg|mcg|micrograms?|µg|g|ml|%|units?|iu)\b(\s?\/\s?\d+(?:\.\d+)?\s?ml)?/i);
  const strength = strengthM ? strengthM[0].replace(/\s+/g, ' ').replace(/(\d)(mg|mcg|g|ml|iu|units?)/i, '$1 $2').replace(',', '.') : undefined;

  let unit: string | undefined;
  if (/oral (solution|suspension)|\bliquid\b|\bsyrup\b|\bml\s+spoon/i.test(all)) unit = 'ml';
  else {
    for (const u of UNITS) {
      if (u === 'ml' || u === 'dose') continue;
      if (new RegExp('\\b' + u + '(e?s)?\\b', 'i').test(all)) {
        unit = u;
        break;
      }
    }
  }

  let qty: number | undefined;
  const take = all.match(/\b(?:take|use|inhale|apply|insert)\s+(\w+(?:\.\d+)?)(?:\s*(?:x|×))?\s*(tablet|capsule|sachet|puff|drop|patch|ml|spoonful|5\s?ml)/i);
  if (take) {
    const n = num(take[1]);
    if (n) qty = n;
    if (!unit && /tablet|capsule|sachet|puff|drop|patch/i.test(take[2])) unit = take[2].toLowerCase();
    if (/ml/i.test(take[2])) unit = 'ml';
  }

  return {
    name,
    strength,
    unit,
    qty,
    timesPerDay: timesPerDay(all),
    days: courseDays(all),
    notes: notesFrom(all),
    candidates: candidates.filter((c) => !name || c.toLowerCase() !== name.toLowerCase()),
  };
}

/** Suggest an exercise entry from the text on a physio sheet. */
export function guessExercise(lines: ScanLine[]): ExerciseGuess {
  const all = lines.map((l) => l.text).join('\n');
  const hay = norm(all);
  const candidates = prominent(lines);

  let name: string | undefined;
  let best = 0;
  for (const e of EXERCISES) {
    for (const phrase of [e.name, ...(e.aliases || [])]) {
      if (phrase.length > best && hasPhrase(hay, phrase)) {
        name = e.name;
        best = phrase.length;
      }
    }
  }
  if (!name && candidates.length) name = titleCase(candidates[0]);

  let sets: number | undefined;
  let reps: number | undefined;
  const x = all.match(/(\d+)\s*(?:x|×|sets? of)\s*(\d+)/i);
  if (x) {
    sets = +x[1];
    reps = +x[2];
  }
  const s = all.match(/(\w+)\s+sets?\b/i);
  if (!sets && s && num(s[1])) sets = num(s[1]);
  const r = all.match(/(\d+)\s*(?:reps?|repetitions|times each|times per set)\b/i) || all.match(/repeat\s+(\w+)\s+times/i);
  if (!reps && r && num(r[1])) reps = num(r[1]);

  return {
    name,
    sets: sets && sets <= 10 ? sets : undefined,
    reps: reps && reps <= 50 ? reps : undefined,
    timesPerDay: timesPerDay(all.replace(/repeat\s+\w+\s+times/gi, '').replace(/\d+\s*times each/gi, '')),
    notes: notesFrom(all),
    candidates: candidates.filter((c) => !name || c.toLowerCase() !== name.toLowerCase()),
  };
}
