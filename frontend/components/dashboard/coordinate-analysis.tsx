
'use client'

import { useState } from 'react'
import {
  ChevronDown,
  Crosshair,
  History,
  MapPin,
  TriangleAlert,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import RiskBadge from './risk-badge'
import { Spinner } from './loading-state'

import {
  formatCoord,
  getRiskColor,
  toPercent,
} from '@/lib/risk/risk-utils'

import type {
  Coordinate,
  RiskPredictionResponse,
} from '@/lib/risk/types'

import type {
  HistoryEntry,
} from '@/hooks/use-risk-data'

import { cn } from '@/lib/utils'


/* -------------------------------------------------------------------------- */
/* Props                                                                      */
/* -------------------------------------------------------------------------- */

interface CoordinateAnalysisProps {
  selectedCoordinate: Coordinate | null
  selectedRisk: RiskPredictionResponse | null
  loading: boolean
  history: HistoryEntry[]
  onSelectHistory: (coord: Coordinate) => void
}


/* -------------------------------------------------------------------------- */
/* Relative time                                                             */
/* -------------------------------------------------------------------------- */

function relativeTime(iso: string): string {
  const diff =
    Date.now() -
    new Date(iso).getTime()

  const s =
    Math.round(diff / 1000)

  if (s < 60) {
    return `${Math.max(s, 0)}s ago`
  }

  const m =
    Math.round(s / 60)

  if (m < 60) {
    return `${m}m ago`
  }

  return `${Math.round(m / 60)}h ago`
}


/* -------------------------------------------------------------------------- */
/* Value formatter                                                            */
/* -------------------------------------------------------------------------- */

function formatValue(
  value: number | null | undefined,
  decimals = 1,
): string {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(value)
  ) {
    return '—'
  }

  return value.toFixed(decimals)
}


/* -------------------------------------------------------------------------- */
/* Main Component                                                             */
/* -------------------------------------------------------------------------- */

export default function CoordinateAnalysis({
  selectedCoordinate,
  selectedRisk,
  loading,
  history,
  onSelectHistory,
}: CoordinateAnalysisProps) {

  const [detailed, setDetailed] =
    useState(false)


  return (
    <div className="flex h-full flex-col">

      {/* ================================================================== */}
      {/* Header                                                             */}
      {/* ================================================================== */}

      <div className="flex items-center gap-2 border-b border-border/70 px-5 py-4">

        <Crosshair className="size-4 text-primary" />

        <h2 className="text-sm font-semibold text-foreground">
          Coordinate Analysis
        </h2>

      </div>


      {/* ================================================================== */}
      {/* Content                                                            */}
      {/* ================================================================== */}

      <div className="flex-1 overflow-y-auto px-5 py-4">

        {/* ================================================================ */}
        {/* Empty state                                                       */}
        {/* ================================================================ */}

        {!selectedCoordinate && (

          <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 text-center">

            <span className="flex size-14 items-center justify-center rounded-full bg-muted/60 text-muted-foreground">

              <MapPin className="size-6" />

            </span>

            <p className="max-w-[220px] text-sm text-muted-foreground text-balance">

              Select a grid cell on the map to analyze its landslide risk.

            </p>

          </div>

        )}


        {/* ================================================================ */}
        {/* Selected location                                                 */}
        {/* ================================================================ */}

        {selectedCoordinate && (

          <div className="flex flex-col gap-5">


            {/* ============================================================ */}
            {/* Location                                                      */}
            {/* ============================================================ */}

            <div>

              <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">

                Selected Location

              </p>


              <div className="mt-2 grid grid-cols-2 gap-2">


                {/* Latitude */}

                <div className="rounded-lg border border-border/70 bg-muted/30 px-3 py-2">

                  <p className="text-[10px] uppercase text-muted-foreground">

                    Latitude

                  </p>

                  <p className="font-mono text-sm text-foreground">

                    {formatCoord(
                      selectedCoordinate.latitude
                    )}

                  </p>

                </div>


                {/* Longitude */}

                <div className="rounded-lg border border-border/70 bg-muted/30 px-3 py-2">

                  <p className="text-[10px] uppercase text-muted-foreground">

                    Longitude

                  </p>

                  <p className="font-mono text-sm text-foreground">

                    {formatCoord(
                      selectedCoordinate.longitude
                    )}

                  </p>

                </div>

              </div>


              {/* Grid ID */}

              {selectedRisk && (

                <div className="mt-2 rounded-lg border border-border/70 bg-muted/30 px-3 py-2">

                  <p className="text-[10px] uppercase text-muted-foreground">

                    Grid ID

                  </p>

                  <p className="font-mono text-sm text-foreground">

                    {selectedRisk.grid_id}

                  </p>

                </div>

              )}

            </div>


            {/* ============================================================ */}
            {/* Loading                                                       */}
            {/* ============================================================ */}

            {loading && (

              <div className="flex items-center justify-center gap-2 rounded-lg border border-border/70 bg-muted/20 py-10 text-sm text-muted-foreground">

                <Spinner className="size-4 text-primary" />

                Analyzing location…

              </div>

            )}


            {/* ============================================================ */}
            {/* Prediction                                                    */}
            {/* ============================================================ */}

            {!loading && selectedRisk && (

              <>


                {/* ======================================================== */}
                {/* Risk probability                                         */}
                {/* ======================================================== */}

                <div className="flex items-center justify-between rounded-xl border border-border/70 bg-muted/20 p-4">


                  <div>

                    <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">

                      Risk Probability

                    </p>


                    <p
                      className="mt-1 text-4xl font-bold tabular-nums"
                      style={{
                        color:
                          getRiskColor(
                            selectedRisk.risk_level
                          ),
                      }}
                    >

                      {toPercent(
                        selectedRisk.probability
                      )}

                      %

                    </p>

                  </div>


                  <div className="flex flex-col items-end gap-1.5">

                    <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">

                      Risk Level

                    </p>


                    <RiskBadge
                      level={
                        selectedRisk.risk_level
                      }
                      size="lg"
                    />

                  </div>

                </div>


                {/* ======================================================== */}
                {/* Human-in-the-loop decision support                       */}
                {/* ======================================================== */}

                <div className="rounded-xl border border-border/70 bg-muted/15 p-4">

                  <p className="mb-2.5 text-sm font-semibold text-foreground">

                    Risk Assessment

                  </p>


                  <div className="flex gap-2 text-xs leading-relaxed">

                    <TriangleAlert
                      className="mt-0.5 size-3.5 shrink-0"
                      style={{
                        color:
                          getRiskColor(
                            selectedRisk.risk_level
                          ),
                      }}
                    />


                    <span className="text-muted-foreground">

                      The model estimates a{' '}

                      <strong className="text-foreground">

                        {toPercent(
                          selectedRisk.probability
                        )}

                        %

                      </strong>{' '}

                      landslide probability for this grid cell.

                    </span>

                  </div>


                  <p className="mt-3 border-t border-border/60 pt-2.5 text-[11px] italic leading-relaxed text-muted-foreground">

                    Model-generated assessment for decision support. Final
                    action rests with human authorities.

                  </p>

                </div>


                {/* ======================================================== */}
                {/* Detailed analysis toggle                                 */}
                {/* ======================================================== */}

                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() =>
                    setDetailed(
                      (v) => !v
                    )
                  }
                >

                  {detailed
                    ? 'Hide Detailed Analysis'
                    : 'View Detailed Analysis'}


                  <ChevronDown
                    className={cn(
                      'size-4 transition-transform',
                      detailed &&
                        'rotate-180',
                    )}
                  />

                </Button>


                {/* ======================================================== */}
                {/* Detailed analysis                                         */}
                {/* ======================================================== */}

                {detailed && (

                  <div className="rounded-xl border border-border/70 bg-muted/15 p-4">

                    <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">

                      Contributing Factors

                    </p>


                    <div className="grid grid-cols-1 gap-2">


                      {/* ------------------------------------------------ */}
                      {/* Elevation                                        */}
                      {/* ------------------------------------------------ */}

                      <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/30 px-3 py-2.5">

                        <div>

                          <p className="text-xs font-medium text-foreground">

                            Mean Elevation

                          </p>

                          <p className="text-[10px] text-muted-foreground">

                            Terrain elevation

                          </p>

                        </div>


                        <p className="font-mono text-sm tabular-nums text-foreground">

                          {formatValue(
                            selectedRisk.mean_elevation,
                            1
                          )}

                          {selectedRisk.mean_elevation !==
                            undefined &&
                            selectedRisk.mean_elevation !==
                              null
                            ? ' m'
                            : ''}

                        </p>

                      </div>


                      {/* ------------------------------------------------ */}
                      {/* Slope                                            */}
                      {/* ------------------------------------------------ */}

                      <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/30 px-3 py-2.5">

                        <div>

                          <p className="text-xs font-medium text-foreground">

                            Mean Slope

                          </p>

                          <p className="text-[10px] text-muted-foreground">

                            Terrain slope

                          </p>

                        </div>


                        <p className="font-mono text-sm tabular-nums text-foreground">

                          {formatValue(
                            selectedRisk.mean_slope,
                            1
                          )}

                          {selectedRisk.mean_slope !==
                            undefined &&
                            selectedRisk.mean_slope !==
                              null
                            ? '°'
                            : ''}

                        </p>

                      </div>


                      {/* ------------------------------------------------ */}
                      {/* Historical landslides                             */}
                      {/* ------------------------------------------------ */}

                      <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/30 px-3 py-2.5">

                        <div>

                          <p className="text-xs font-medium text-foreground">

                            Historical Landslides

                          </p>

                          <p className="text-[10px] text-muted-foreground">

                            Recorded events in this grid

                          </p>

                        </div>


                        <p className="font-mono text-sm tabular-nums text-foreground">

                          {formatValue(
                            selectedRisk.historical_landslides,
                            0
                          )}

                        </p>

                      </div>


                      {/* ------------------------------------------------ */}
                      {/* Rainfall                                          */}
                      {/* ------------------------------------------------ */}

                      <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/30 px-3 py-2.5">

                        <div>

                          <p className="text-xs font-medium text-foreground">

                            Rainfall · 24h

                          </p>

                          <p className="text-[10px] text-muted-foreground">

                            Recent accumulated rainfall

                          </p>

                        </div>


                        <p className="font-mono text-sm tabular-nums text-foreground">

                          {formatValue(
                            selectedRisk.rainfall_24h_mm,
                            1
                          )}

                          {selectedRisk.rainfall_24h_mm !==
                            null &&
                            selectedRisk.rainfall_24h_mm !==
                              undefined
                            ? ' mm'
                            : ''}

                        </p>

                      </div>


                      {/* ------------------------------------------------ */}
                      {/* Soil moisture                                    */}
                      {/* ------------------------------------------------ */}

                      <div className="flex items-center justify-between rounded-lg border border-border/60 bg-background/30 px-3 py-2.5">

                        <div>

                          <p className="text-xs font-medium text-foreground">

                            Soil Moisture

                          </p>

                          <p className="text-[10px] text-muted-foreground">

                            Current estimated moisture

                          </p>

                        </div>


                        <p className="font-mono text-sm tabular-nums text-foreground">

                          {formatValue(
                            selectedRisk.soil_moisture,
                            3
                          )}

                        </p>

                      </div>


                    </div>


                    {/* ==================================================== */}
                    {/* Data source note                                      */}
                    {/* ==================================================== */}

                    <p className="mt-3 border-t border-border/60 pt-3 text-[10px] leading-relaxed text-muted-foreground">

                      Values shown here are associated with the selected
                      1 km × 1 km grid cell and come from the latest completed
                      regional prediction data.

                    </p>

                  </div>

                )}


              </>

            )}


            {/* ============================================================ */}
            {/* No prediction state                                         */}
            {/* ============================================================ */}

            {!loading &&
              selectedCoordinate &&
              !selectedRisk && (

                <div className="rounded-lg border border-border/70 bg-muted/20 px-4 py-6 text-center">

                  <p className="text-sm text-muted-foreground">

                    No prediction is available for this location.

                  </p>

                </div>

              )}


            {/* ============================================================ */}
            {/* Recent history                                               */}
            {/* ============================================================ */}

            {history.length > 0 && (

              <div>

                <Separator className="my-1" />


                <div className="mb-2 mt-3 flex items-center gap-1.5">

                  <History className="size-3.5 text-muted-foreground" />

                  <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">

                    Recent Analyses

                  </p>

                </div>


                <ul className="flex flex-col gap-1">

                  {history.map((h, i) => (

                    <li
                      key={`${h.at}-${i}`}
                    >

                      <button
                        type="button"
                        onClick={() =>
                          onSelectHistory({
                            latitude:
                              h.latitude,

                            longitude:
                              h.longitude,
                          })
                        }
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-muted/50"
                      >


                        {/* Risk indicator */}

                        <span
                          className="size-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor:
                              getRiskColor(
                                h.risk_level
                              ),
                          }}
                        />


                        {/* Coordinates */}

                        <span className="font-mono text-muted-foreground">

                          {formatCoord(
                            h.latitude
                          )}

                          {', '}

                          {formatCoord(
                            h.longitude
                          )}

                        </span>


                        {/* Probability */}

                        <span className="ml-auto font-mono tabular-nums text-foreground">

                          {toPercent(
                            h.probability
                          )}

                          %

                        </span>


                        {/* Time */}

                        <span className="w-12 text-right text-[10px] text-muted-foreground">

                          {relativeTime(
                            h.at
                          )}

                        </span>

                      </button>

                    </li>

                  ))}

                </ul>

              </div>

            )}

          </div>

        )}

      </div>

    </div>
  )
}

