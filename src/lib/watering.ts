import { LightLevel, SizeTier, SoilType, ThirstLevel } from '@/types';

// ---------------------------------------------------------------------------
// Plant size: 5 tiers are presets that map to a representative height in cm.
// `heightCm` is canonical; the daily-uptake factor is continuous in height so
// custom cm values are honored precisely (no bucket cliffs), and switching to
// pure cm input later is non-breaking.
// ---------------------------------------------------------------------------

export interface SizeTierInfo {
  tier: SizeTier;
  label: string;
  minCm: number;
  maxCm: number; // upper bound (exclusive-ish); XL is open-ended
  representativeCm: number;
  potHintCm: number;
  examples: string;
}

export const SIZE_GUIDE: SizeTierInfo[] = [
  {
    tier: 'xs',
    label: 'XS',
    minCm: 0,
    maxCm: 15,
    representativeCm: 10,
    potHintCm: 7,
    examples: 'Propagations, tiny succulents, seedlings',
  },
  {
    tier: 'small',
    label: 'Small',
    minCm: 15,
    maxCm: 35,
    representativeCm: 25,
    potHintCm: 11,
    examples: 'Herbs, young pothos, small ferns',
  },
  {
    tier: 'medium',
    label: 'Medium',
    minCm: 35,
    maxCm: 70,
    representativeCm: 50,
    potHintCm: 16,
    examples: 'Peace lily, spider plant, calathea',
  },
  {
    tier: 'large',
    label: 'Large',
    minCm: 70,
    maxCm: 120,
    representativeCm: 95,
    potHintCm: 22,
    examples: 'Rubber plant, medium-large monstera',
  },
  {
    tier: 'xl',
    label: 'XL',
    minCm: 120,
    maxCm: Number.POSITIVE_INFINITY,
    representativeCm: 150,
    potHintCm: 30,
    examples: 'Fiddle-leaf fig, palms, large monstera',
  },
];

export function tierToHeight(tier: SizeTier): number {
  return (SIZE_GUIDE.find((t) => t.tier === tier) ?? SIZE_GUIDE[2]).representativeCm;
}

export function heightToTier(heightCm: number): SizeTier {
  for (const info of SIZE_GUIDE) {
    if (heightCm < info.maxCm) return info.tier;
  }
  return 'xl';
}

export function tierInfo(tier: SizeTier): SizeTierInfo {
  return SIZE_GUIDE.find((t) => t.tier === tier) ?? SIZE_GUIDE[2];
}

/** Suggested pot diameter for a given height tier, when the user doesn't know. */
export function defaultPotDiameterForHeight(heightCm: number): number {
  return tierInfo(heightToTier(heightCm)).potHintCm;
}

// ---------------------------------------------------------------------------
// Watering math. See plan for rationale; these are reasoned estimates, framed
// in the UI as a "suggested starting point", not precise science.
// ---------------------------------------------------------------------------

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Pot volume in ml ≈ a cylinder with height ≈ 0.8·diameter (1 cm³ = 1 ml). */
export function potVolumeMl(potDiameterCm: number): number {
  const r = potDiameterCm / 2;
  return Math.PI * r * r * (0.8 * potDiameterCm);
}

const WATER_FRACTION: Record<ThirstLevel, number> = {
  low: 0.1,
  medium: 0.18,
  high: 0.25,
};

const THIRST_MULT: Record<ThirstLevel, number> = {
  low: 0.5,
  medium: 1.0,
  high: 1.6,
};

const LIGHT_MULT: Record<LightLevel, number> = {
  low: 0.7,
  medium: 1.0,
  bright: 1.4,
};

const SOIL_RETENTION: Record<SoilType, number> = {
  draining: 0.7,
  standard: 1.0,
  retentive: 1.3,
};

/** Water poured per session to saturate the soil. */
export function waterAmountMl(potDiameterCm: number, thirst: ThirstLevel): number {
  return Math.round(potVolumeMl(potDiameterCm) * WATER_FRACTION[thirst]);
}

/** Continuous daily uptake base from plant height (season-neutral). */
export function sizeBaseFromHeight(heightCm: number): number {
  return clamp(Math.round(1.8 + 0.62 * heightCm), 5, 200);
}

export interface WateringInputs {
  heightCm: number;
  thirst: ThirstLevel;
  light: LightLevel;
  soil: SoilType;
  potDiameterCm: number;
}

/** Season-neutral base watering interval, in days. */
export function baseWaterIntervalDays(p: WateringInputs): number {
  const amount = waterAmountMl(p.potDiameterCm, p.thirst);
  const dailyUptake = sizeBaseFromHeight(p.heightCm) * THIRST_MULT[p.thirst] * LIGHT_MULT[p.light];
  const reservoir = amount * SOIL_RETENTION[p.soil];
  return clamp(Math.round(reservoir / dailyUptake), 2, 45);
}

/** Effective interval after applying the season multiplier (higher uptake → shorter). */
export function effectiveWaterIntervalDays(baseDays: number, seasonMult: number): number {
  return clamp(Math.round(baseDays / seasonMult), 2, 60);
}
