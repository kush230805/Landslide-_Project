import type { RiskLevel } from './types'

/**
 * Centralized risk classification.
 *
 * IMPORTANT:
 * These thresholds are temporary and should be finalized
 * after the ML model is validated by the ML team.
 *
 * Probability:
 *   0.00 – 0.39  -> low
 *   0.40 – 0.69  -> normal
 *   0.70 – 0.89  -> high
 *   0.90 – 1.00  -> critical
 */
export const RISK_THRESHOLDS: {
  level: RiskLevel
  min: number
}[] = [
  { level: 'critical', min: 0.90 },
  { level: 'high', min: 0.70 },
  { level: 'normal', min: 0.40 },
  { level: 'low', min: 0 },
]

/**
 * Literal hex colors.
 * Used by Leaflet and the UI.
 */
export const RISK_COLORS: Record<
  RiskLevel,
  string
> = {
  low: '#22c55e',
  normal: '#eab308',
  high: '#f97316',
  critical: '#ef4444',
}

export const RISK_LABELS: Record<
  RiskLevel,
  string
> = {
  low: 'Low',
  normal: 'Normal',
  high: 'High',
  critical: 'Critical',
}

export const RISK_ORDER: RiskLevel[] = [
  'low',
  'normal',
  'high',
  'critical',
]

/**
 * Classify a normalized 0..1 probability
 * into a risk level.
 *
 * These thresholds are temporary.
 */
export function classifyRisk(
  score: number
): RiskLevel {
  const s = clamp01(score)

  for (const { level, min } of RISK_THRESHOLDS) {
    if (s >= min) {
      return level
    }
  }

  return 'low'
}

export function getRiskColor(
  level: RiskLevel
): string {
  return RISK_COLORS[level]
}

export function getRiskColorForScore(
  score: number
): string {
  return RISK_COLORS[
    classifyRisk(score)
  ]
}

/**
 * Convert a 0..1 probability into
 * a rounded percentage.
 */
export function toPercent(
  score: number
): number {
  return Math.round(
    clamp01(score) * 100
  )
}

export function clamp01(
  n: number
): number {
  return Math.min(
    1,
    Math.max(0, n)
  )
}

export function formatCoord(
  n: number
): string {
  return n.toFixed(4)
}