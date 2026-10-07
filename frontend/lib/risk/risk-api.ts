
import type {
  Coordinate,
  RiskPredictionResponse,
  RiskLevel,
} from './types'


const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  'http://127.0.0.1:8000'


/* -------------------------------------------------------------------------- */
/* Backend GeoJSON types                                                      */
/* -------------------------------------------------------------------------- */

export interface BackendGeoJSONFeature {
  type: 'Feature'

  geometry: {
    type: string
    coordinates: unknown
  }

  properties: {
    grid_id: number

    latitude: number
    longitude: number

    mean_elevation: number
    mean_slope: number
    aspect_sin: number
    aspect_cos: number
    historical_landslides: number

    rainfall_24h_mm: number | null
    soil_moisture: number | null

    probability: number
    risk_level: RiskLevel
    predicted_at: string
  }
}


export interface BackendRiskMapResponse {
  type: 'FeatureCollection'
  run_id: number

  features: BackendGeoJSONFeature[]

  cell_count?: number
  max_cells?: number
}


/* -------------------------------------------------------------------------- */
/* Summary                                                                    */
/* -------------------------------------------------------------------------- */

export interface BackendSummary {
  run_id: number
  total_cells: number
  critical_cells: number
  high_cells: number
  normal_cells: number
  low_cells: number
  average_probability: number
  successful_cells: number
  failed_cells: number
  completed_at: string
  model_version: string | null
}


/* -------------------------------------------------------------------------- */
/* Prediction status                                                          */
/* -------------------------------------------------------------------------- */

export interface PredictionStatus {
  run_id?: number
  status: string
  started_at?: string
  completed_at?: string | null
  total_cells?: number
  successful_cells?: number
  failed_cells?: number
  model_version?: string | null
  message?: string
}


/* -------------------------------------------------------------------------- */
/* HTTP helpers                                                               */
/* -------------------------------------------------------------------------- */

async function httpGet<T>(
  path: string
): Promise<T> {
  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    }
  )

  if (!response.ok) {
    let message =
      `Request failed with status ${response.status}`

    try {
      const errorData = await response.json()

      if (errorData?.detail) {
        message = errorData.detail
      }
    } catch {
      // Keep default error message.
    }

    throw new Error(message)
  }

  return response.json()
}


async function httpPost<T>(
  path: string,
  body: unknown = {}
): Promise<T> {
  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    }
  )

  if (!response.ok) {
    let message =
      `Request failed with status ${response.status}`

    try {
      const errorData = await response.json()

      if (errorData?.detail) {
        message = errorData.detail
      }
    } catch {
      // Keep default error message.
    }

    throw new Error(message)
  }

  return response.json()
}


/* -------------------------------------------------------------------------- */
/* Risk map                                                                   */
/* -------------------------------------------------------------------------- */

export async function fetchRiskMap(
  minLat: number,
  minLon: number,
  maxLat: number,
  maxLon: number
): Promise<BackendRiskMapResponse> {

  const params = new URLSearchParams({
    min_lat: String(minLat),
    min_lon: String(minLon),
    max_lat: String(maxLat),
    max_lon: String(maxLon),
  })

  return httpGet<BackendRiskMapResponse>(
    `/api/v1/risk-map/latest?${params.toString()}`
  )
}


/* -------------------------------------------------------------------------- */
/* Run full-grid prediction                                                   */
/* -------------------------------------------------------------------------- */

export interface PredictionRunResponse {
  run_id: number
  status: string
  total_cells?: number
  successful_cells?: number
  failed_cells?: number
  message?: string
}


export async function runRiskAnalysis(): Promise<PredictionRunResponse> {
  return httpPost<PredictionRunResponse>(
    '/api/v1/predictions/run',
    {}
  )
}


/* -------------------------------------------------------------------------- */
/* Summary                                                                    */
/* -------------------------------------------------------------------------- */

export async function fetchSummary(): Promise<BackendSummary> {
  return httpGet<BackendSummary>(
    '/api/v1/summary/latest'
  )
}


/* -------------------------------------------------------------------------- */
/* Prediction status                                                          */
/* -------------------------------------------------------------------------- */

export async function fetchPredictionStatus(): Promise<PredictionStatus> {
  return httpGet<PredictionStatus>(
    '/api/v1/predictions/status'
  )
}


/* -------------------------------------------------------------------------- */
/* Single-coordinate prediction                                               */
/* -------------------------------------------------------------------------- */

export async function predictRisk(
  latitude: number,
  longitude: number
): Promise<RiskPredictionResponse> {

  const coordinate: Coordinate = {
    latitude,
    longitude,
  }

  return httpPost<RiskPredictionResponse>(
    '/api/v1/locations/predict',
    coordinate
  )
}

