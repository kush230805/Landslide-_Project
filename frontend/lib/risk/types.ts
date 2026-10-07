
/**
 * Shared types for the Landslide Risk Monitoring System.
 * These mirror the response shapes the FastAPI backend is expected to return,
 * so the mock service layer can be swapped for real HTTP calls with no UI changes.
 */

export type RiskLevel =
  | 'low'
  | 'normal'
  | 'high'
  | 'critical'

export interface Coordinate {
  latitude: number
  longitude: number
}

export interface RiskPredictionResponse {
  grid_id: number

  latitude: number
  longitude: number

  probability: number
  risk_level: RiskLevel

  mean_elevation?: number
  mean_slope?: number
  historical_landslides?: number

  rainfall_24h_mm?: number | null
  soil_moisture?: number | null
}

