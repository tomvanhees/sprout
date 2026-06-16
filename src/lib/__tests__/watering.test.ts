import {
  SIZE_GUIDE,
  baseWaterIntervalDays,
  defaultPotDiameterForHeight,
  effectiveWaterIntervalDays,
  heightToTier,
  sizeBaseFromHeight,
  tierToHeight,
  waterAmountMl,
} from '@/lib/watering';

describe('size tiers', () => {
  it('maps tiers to representative heights and back', () => {
    expect(tierToHeight('xs')).toBe(10);
    expect(tierToHeight('medium')).toBe(50);
    expect(tierToHeight('xl')).toBe(150);
    expect(heightToTier(10)).toBe('xs');
    expect(heightToTier(25)).toBe('small');
    expect(heightToTier(50)).toBe('medium');
    expect(heightToTier(95)).toBe('large');
    expect(heightToTier(300)).toBe('xl');
  });

  it('round-trips every tier through height', () => {
    for (const info of SIZE_GUIDE) {
      expect(heightToTier(info.representativeCm)).toBe(info.tier);
    }
  });

  it('size factor is continuous (no cliffs) and increasing', () => {
    expect(sizeBaseFromHeight(10)).toBeLessThan(sizeBaseFromHeight(11));
    expect(sizeBaseFromHeight(50)).toBeLessThan(sizeBaseFromHeight(95));
    // honors a custom value precisely rather than snapping to a tier
    expect(sizeBaseFromHeight(63)).toBe(Math.round(1.8 + 0.62 * 63));
  });

  it('suggests a pot diameter from height', () => {
    expect(defaultPotDiameterForHeight(25)).toBe(11);
    expect(defaultPotDiameterForHeight(200)).toBe(30);
  });
});

describe('watering amount', () => {
  it('scales with pot size and thirst', () => {
    expect(waterAmountMl(12, 'medium')).toBeLessThan(waterAmountMl(20, 'medium'));
    expect(waterAmountMl(15, 'low')).toBeLessThan(waterAmountMl(15, 'high'));
  });
});

describe('base interval', () => {
  it('small plant in a big pot waters rarely (the headline case)', () => {
    const interval = baseWaterIntervalDays({
      heightCm: 25, // small plant
      thirst: 'medium',
      light: 'medium',
      soil: 'standard',
      potDiameterCm: 20, // big pot
    });
    expect(interval).toBeGreaterThanOrEqual(30);
  });

  it('a thirsty plant in bright light waters more often than a succulent', () => {
    const thirsty = baseWaterIntervalDays({
      heightCm: 50,
      thirst: 'high',
      light: 'bright',
      soil: 'standard',
      potDiameterCm: 16,
    });
    const succulent = baseWaterIntervalDays({
      heightCm: 50,
      thirst: 'low',
      light: 'medium',
      soil: 'draining',
      potDiameterCm: 16,
    });
    expect(thirsty).toBeLessThan(succulent);
  });

  it('clamps to the 2..45 day range', () => {
    const interval = baseWaterIntervalDays({
      heightCm: 200,
      thirst: 'high',
      light: 'bright',
      soil: 'draining',
      potDiameterCm: 6,
    });
    expect(interval).toBeGreaterThanOrEqual(2);
    expect(interval).toBeLessThanOrEqual(45);
  });
});

describe('seasonal effective interval', () => {
  it('shortens in summer and lengthens in winter relative to base', () => {
    expect(effectiveWaterIntervalDays(10, 1.3)).toBeLessThan(10);
    expect(effectiveWaterIntervalDays(10, 0.6)).toBeGreaterThan(10);
    expect(effectiveWaterIntervalDays(10, 1.0)).toBe(10);
  });
});
