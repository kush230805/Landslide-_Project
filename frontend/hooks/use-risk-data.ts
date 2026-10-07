
'use client'

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'

import {
  fetchRiskMap,
  fetchSummary,
  predictRisk,
  runRiskAnalysis as runRiskAnalysisApi,
  type BackendGeoJSONFeature,
} from '@/lib/risk/risk-api'

import type {
  Coordinate,
  RiskPredictionResponse,
} from '@/lib/risk/types'


/* -------------------------------------------------------------------------- */
/* Public types                                                               */
/* -------------------------------------------------------------------------- */

export interface RiskSummary {
  totalZones: number
  monitoredAreaKm2: number
  averageRisk: number
  highRiskZones: number
  extremeRiskZones: number
  lastUpdated: string | null
}


export interface HistoryEntry {
  latitude: number
  longitude: number
  probability: number
  risk_level: RiskPredictionResponse['risk_level']
  at: string
}


export interface MapBounds {
  minLat: number
  minLon: number
  maxLat: number
  maxLon: number
}


/* -------------------------------------------------------------------------- */
/* Map data type                                                              */
/* -------------------------------------------------------------------------- */

export interface RiskMapData {
  type: 'FeatureCollection'
  run_id: number
  features: BackendGeoJSONFeature[]
}


/* -------------------------------------------------------------------------- */
/* Hook                                                                       */
/* -------------------------------------------------------------------------- */

export function useRiskData() {
  const [mapData, setMapData] =
    useState<RiskMapData | null>(null)

  const [selectedCoordinate, setSelectedCoordinate] =
    useState<Coordinate | null>(null)

  const [selectedRisk, setSelectedRisk] =
    useState<RiskPredictionResponse | null>(null)

  const [loadingMap, setLoadingMap] =
    useState(false)

  const [loadingPrediction, setLoadingPrediction] =
    useState(false)

  const [lastUpdated, setLastUpdated] =
    useState<string | null>(null)

  const [error, setError] =
    useState<string | null>(null)

  const [summary, setSummary] =
    useState<RiskSummary>({
      totalZones: 0,
      monitoredAreaKm2: 0,
      averageRisk: 0,
      highRiskZones: 0,
      extremeRiskZones: 0,
      lastUpdated: null,
    })

  const [history, setHistory] =
    useState<HistoryEntry[]>([])

  const mapRequestId =
    useRef(0)

  const mapTimer =
    useRef<ReturnType<typeof setTimeout> | null>(null)


  /* ------------------------------------------------------------------------ */
  /* Add history                                                              */
  /* ------------------------------------------------------------------------ */

  const addHistoryEntry = useCallback(
    (prediction: RiskPredictionResponse) => {
      setHistory((previous) => {
        const entry: HistoryEntry = {
          latitude: prediction.latitude,
          longitude: prediction.longitude,
          probability: prediction.probability,
          risk_level: prediction.risk_level,
          at: new Date().toISOString(),
        }

        return [
          entry,
          ...previous,
        ].slice(0, 10)
      })
    },
    []
  )


  /* ------------------------------------------------------------------------ */
  /* Load dashboard summary                                                   */
  /* ------------------------------------------------------------------------ */

  const loadSummary = useCallback(
    async () => {
      try {
        const backendSummary =
          await fetchSummary()

        const nextSummary: RiskSummary = {
          totalZones:
            backendSummary.total_cells,

          monitoredAreaKm2:
            backendSummary.total_cells,

          averageRisk:
            backendSummary.average_probability,

          highRiskZones:
            backendSummary.high_cells +
            backendSummary.critical_cells,

          extremeRiskZones:
            backendSummary.critical_cells,

          lastUpdated:
            backendSummary.completed_at,
        }

        setSummary(nextSummary)

        setLastUpdated(
          backendSummary.completed_at
        )

        setError(null)
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load dashboard summary.'

        setError(message)
      }
    },
    []
  )


  /* ------------------------------------------------------------------------ */
  /* Load risk map for viewport                                               */
  /* ------------------------------------------------------------------------ */

  const loadMapForBounds = useCallback(
    async (
      bounds: MapBounds
    ) => {
      const requestId =
        ++mapRequestId.current

      setLoadingMap(true)

      try {
        const backendMap =
          await fetchRiskMap(
            bounds.minLat,
            bounds.minLon,
            bounds.maxLat,
            bounds.maxLon
          )

        /*
         * Ignore an older request if a newer
         * viewport request has already started.
         */
        if (
          requestId !==
          mapRequestId.current
        ) {
          return
        }

        setMapData({
          type: 'FeatureCollection',
          run_id: backendMap.run_id,
          features:
          backendMap.features,
        })

        setError(null)
      } catch (err) {
        if (
          requestId !==
          mapRequestId.current
        ) {
          return
        }

        const message =
          err instanceof Error
            ? err.message
            : 'Unable to load risk map.'

        setError(message)
      } finally {
        if (
          requestId ===
          mapRequestId.current
        ) {
          setLoadingMap(false)
        }
      }
    },
    []
  )


  /* ------------------------------------------------------------------------ */
  /* Debounced map viewport request                                           */
  /* ------------------------------------------------------------------------ */

  const requestMapForBounds = useCallback(
    (bounds: MapBounds) => {
      if (mapTimer.current) {
        clearTimeout(
          mapTimer.current
        )
      }

      mapTimer.current =
        setTimeout(() => {
          loadMapForBounds(bounds)
        }, 350)
    },
    [loadMapForBounds]
  )


  /* ------------------------------------------------------------------------ */
  /* Initial dashboard load                                                   */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    loadSummary()

    return () => {
      if (mapTimer.current) {
        clearTimeout(
          mapTimer.current
        )
      }
    }
  }, [loadSummary])


  /* ------------------------------------------------------------------------ */
  /* Analyze selected location                                                */
  /* ------------------------------------------------------------------------ */

  const analyzeLocation = useCallback(
    async (
      coord: Coordinate,
      prediction?: RiskPredictionResponse
    ) => {
      setLoadingPrediction(true)
      setError(null)

      try {
        let selectedPrediction =
          prediction

        if (!selectedPrediction) {
          selectedPrediction =
            await predictRisk(
              coord.latitude,
              coord.longitude
            )
        }

        setSelectedCoordinate({
          latitude:
            selectedPrediction.latitude,
          longitude:
            selectedPrediction.longitude,
        })

        setSelectedRisk(
          selectedPrediction
        )

        addHistoryEntry(
          selectedPrediction
        )
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to find risk prediction for this location.'

        setError(message)
        setSelectedRisk(null)
      } finally {
        setLoadingPrediction(false)
      }
    },
    [addHistoryEntry]
  )


  /* ------------------------------------------------------------------------ */
  /* Search coordinate                                                        */
  /* ------------------------------------------------------------------------ */

  const searchCoordinate = useCallback(
    async (
      coord: Coordinate
    ) => {
      await analyzeLocation(coord)
    },
    [analyzeLocation]
  )


  /* ------------------------------------------------------------------------ */
  /* Run full-grid prediction                                                 */
  /* ------------------------------------------------------------------------ */

  const runRiskAnalysis =
  useCallback(
    async () => {
      setError(null)

      try {
        // Reuse the latest completed prediction run.
        // Do NOT start a new 255,025-cell ML prediction run.
        await loadSummary()

        setMapData(null)

        setError(null)
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unable to refresh risk analysis.'

        setError(message)
      }
    },
    [loadSummary]
  )

  /* ------------------------------------------------------------------------ */
  /* Refresh dashboard data                                                   */
  /* ------------------------------------------------------------------------ */

  const refreshMap =
    useCallback(
      async () => {
        await loadSummary()
      },
      [loadSummary]
    )


  /* ------------------------------------------------------------------------ */
  /* Public API                                                               */
  /* ------------------------------------------------------------------------ */

  return {
    mapData,

    selectedCoordinate,
    selectedRisk,

    loadingMap,
    loadingPrediction,

    lastUpdated,

    error,

    summary,

    history,

    analyzeLocation,
    searchCoordinate,

    runRiskAnalysis,
    refreshMap,

    requestMapForBounds,
  }
}

