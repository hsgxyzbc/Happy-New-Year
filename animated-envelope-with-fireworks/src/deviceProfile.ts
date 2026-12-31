/* ------------------------------------------------------------------ *
 *  Device capability profiling for the fireworks engine.
 *  Combines static hardware signals with runtime frame-time monitoring
 *  so phones, low-power laptops and older devices stay smooth.
 * ------------------------------------------------------------------ */

export type QualityTier = 'high' | 'medium' | 'low' | 'minimal';

export interface CapabilityProfile {
  tier: QualityTier;
  maxSparks: number;
  maxRockets: number;
  maxFlashes: number;
  /** Multiplier applied to the particle count of every shell. */
  particleScale: number;
  /** Upper bound on canvas backing-store pixel ratio. */
  dprCap: number;
  /** Extra wide atmospheric bloom pass per spark. */
  halo: boolean;
  /** Minimum distance (px) between rocket-tail sparks. */
  rocketTrailStep: number;
  /** Fraction of choreographed show cues that fire. */
  showDensity: number;
  /** Multiplier on automatic idle/show launch intervals. */
  autoIntervalScale: number;
}

export const TIER_ORDER: QualityTier[] = ['minimal', 'low', 'medium', 'high'];

export const TIER_PROFILES: Record<QualityTier, CapabilityProfile> = {
  high: {
    tier: 'high',
    maxSparks: 4200,
    maxRockets: 18,
    maxFlashes: 12,
    particleScale: 1,
    dprCap: 2,
    halo: true,
    rocketTrailStep: 5,
    showDensity: 1,
    autoIntervalScale: 1,
  },
  medium: {
    tier: 'medium',
    maxSparks: 2200,
    maxRockets: 11,
    maxFlashes: 8,
    particleScale: 0.7,
    dprCap: 1.5,
    halo: true,
    rocketTrailStep: 7,
    showDensity: 0.8,
    autoIntervalScale: 1.3,
  },
  low: {
    tier: 'low',
    maxSparks: 1100,
    maxRockets: 7,
    maxFlashes: 5,
    particleScale: 0.45,
    dprCap: 1.25,
    halo: false,
    rocketTrailStep: 10,
    showDensity: 0.6,
    autoIntervalScale: 1.7,
  },
  minimal: {
    tier: 'minimal',
    maxSparks: 500,
    maxRockets: 4,
    maxFlashes: 3,
    particleScale: 0.28,
    dprCap: 1,
    halo: false,
    rocketTrailStep: 15,
    showDensity: 0.42,
    autoIntervalScale: 2.3,
  },
};

interface ExtendedNavigator extends Navigator {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
}

/** Pick a conservative starting tier from the hardware / browser signals available. */
export function detectInitialTier(): QualityTier {
  if (typeof window === 'undefined') return 'medium';

  const nav = navigator as ExtendedNavigator;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const narrow = Math.min(window.innerWidth, window.innerHeight) < 640;
  const isMobile = coarse || narrow || /Android|iPhone|iPad|iPod/i.test(nav.userAgent);
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const saveData = nav.connection?.saveData === true;
  const cores = nav.hardwareConcurrency ?? 4;
  // deviceMemory is Chromium-only; iOS reports nothing, so assume a mid-range phone there.
  const memory = nav.deviceMemory ?? (isMobile ? 6 : 8);

  let score = 0;
  if (cores >= 8) score += 3;
  else if (cores >= 6) score += 2;
  else if (cores >= 4) score += 1;
  else score -= 1;

  if (memory >= 8) score += 2;
  else if (memory >= 4) score += 1;
  else if (memory <= 2) score -= 2;

  // Mobile GPUs are fill-rate and thermally constrained even on high core counts.
  if (isMobile) score -= 1;
  if (isMobile && (window.devicePixelRatio || 1) >= 2.5) score -= 1;
  if (saveData) score -= 2;
  if (reducedMotion) score -= 3;

  if (score >= 4) return 'high';
  if (score >= 2) return 'medium';
  if (score >= 0) return 'low';
  return 'minimal';
}
