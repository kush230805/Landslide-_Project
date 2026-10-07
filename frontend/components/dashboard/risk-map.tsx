'use client'

import 'leaflet/dist/leaflet.css'

import L from 'leaflet'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import type { KeyboardEvent } from 'react'

import type {
  Feature,
  FeatureCollection,
  Geometry,
} from 'geojson'

import {
  GeoJSON,
  MapContainer,
  Marker,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from 'react-leaflet'

import {
  Layers,
  Map as MapIcon,
  Search,
} from 'lucide-react'

import { Slider } from '@/components/ui/slider'

import RiskLegend from './risk-legend'

import type {
  Coordinate,
  RiskPredictionResponse,
} from '@/lib/risk/types'

import type {
  BackendRiskMapResponse,
} from '@/lib/risk/risk-api'


interface RiskMapProps {
  mapData:
    BackendRiskMapResponse | null

  selectedCoordinate:
    Coordinate | null

  selectedRisk:
    RiskPredictionResponse | null

  onSelect: (
    coord: Coordinate,
    prediction: RiskPredictionResponse
  ) => void

  onSearchCoordinate: (
    coord: Coordinate
  ) => void

  requestMapForBounds: (
    bounds: {
      minLat: number
      minLon: number
      maxLat: number
      maxLon: number
    }
  ) => void
}


/* =========================================================
   RISK COLORS
========================================================= */

function getRiskColor(
  riskLevel: string
): string {

  switch (riskLevel) {

    case 'critical':
      return '#7f1d1d'

    case 'high':
      return '#dc2626'

    case 'normal':
      return '#f59e0b'

    case 'low':
      return '#22c55e'

    default:
      return '#64748b'
  }
}


const RISK_LABELS: Record<
  string,
  string
> = {
  critical: 'Critical',
  high: 'High',
  normal: 'Normal',
  low: 'Low',
}


function toPercent(
  probability: number
): string {

  return `${(
    probability * 100
  ).toFixed(1)}%`
}


/* =========================================================
   MAP HOVER EVENTS
========================================================= */

/*
 * The old implementation updated React state on EVERY
 * mousemove event.
 *
 * That can cause hundreds of React renders per second.
 *
 * We throttle the update using requestAnimationFrame.
 */
function MapEvents({
  onHover,
}: {
  onHover: (
    coordinate: Coordinate | null
  ) => void
}) {

  const frameRef =
    useRef<number | null>(null)

  const lastCoordinateRef =
    useRef<Coordinate | null>(null)


  useMapEvents({

    mousemove(event) {

      lastCoordinateRef.current = {
        latitude:
          event.latlng.lat,

        longitude:
          event.latlng.lng,
      }


      if (
        frameRef.current !== null
      ) {
        return
      }


      frameRef.current =
        window.requestAnimationFrame(() => {

          frameRef.current = null

          onHover(
            lastCoordinateRef.current
          )
        })
    },


    mouseout() {

      if (
        frameRef.current !== null
      ) {
        window.cancelAnimationFrame(
          frameRef.current
        )

        frameRef.current = null
      }

      lastCoordinateRef.current =
        null

      onHover(null)
    },
  })


  useEffect(() => {

    return () => {

      if (
        frameRef.current !== null
      ) {
        window.cancelAnimationFrame(
          frameRef.current
        )
      }
    }

  }, [])


  return null
}


/* =========================================================
   VIEWPORT EVENTS
========================================================= */

function ViewportEvents({
  requestMapForBounds,
}: {
  requestMapForBounds: (
    bounds: {
      minLat: number
      minLon: number
      maxLat: number
      maxLon: number
    }
  ) => void
}) {

  const map = useMap()


  useEffect(() => {

    const loadCurrentViewport =
      () => {

        const bounds =
          map.getBounds()


        requestMapForBounds({

          minLat:
            bounds.getSouth(),

          minLon:
            bounds.getWest(),

          maxLat:
            bounds.getNorth(),

          maxLon:
            bounds.getEast(),
        })
      }


    /*
     * Initial viewport.
     */
    loadCurrentViewport()


    /*
     * Only request after movement
     * has finished.
     *
     * The hook already debounces
     * the actual API request.
     */
    map.on(
      'moveend',
      loadCurrentViewport
    )


    return () => {

      map.off(
        'moveend',
        loadCurrentViewport
      )
    }

  }, [
    map,
    requestMapForBounds,
  ])


  return null
}


/* =========================================================
   CANVAS OPACITY
========================================================= */

/*
 * Instead of rebuilding every GeoJSON feature whenever
 * the opacity slider changes, change the opacity of the
 * Leaflet overlay canvas itself.
 *
 * This makes opacity changes effectively O(1).
 */
function CanvasOpacity({
  opacity,
}: {
  opacity: number
}) {

  const map = useMap()


  useEffect(() => {

    const overlayPane =
      map.getPanes().overlayPane


    overlayPane.style.opacity =
      String(opacity)


    return () => {

      overlayPane.style.opacity =
        '1'
    }

  }, [
    map,
    opacity,
  ])


  return null
}


/* =========================================================
   RECENTER
========================================================= */

function Recenter({
  coordinate,
}: {
  coordinate:
    Coordinate | null
}) {

  const map = useMap()


  useEffect(() => {

    if (!coordinate) {
      return
    }


    map.flyTo(
      [
        coordinate.latitude,
        coordinate.longitude,
      ],
      Math.max(
        map.getZoom(),
        10
      ),
      {
        duration: 0.8,
      }
    )

  }, [
    coordinate,
    map,
  ])


  return null
}


/* =========================================================
   MAP SIZE FIX
========================================================= */

function SizeFix() {

  const map = useMap()


  useEffect(() => {

    const timeout =
      window.setTimeout(() => {

        map.invalidateSize()

      }, 100)


    return () => {

      window.clearTimeout(
        timeout
      )
    }

  }, [map])


  return null
}


/* =========================================================
   MAIN COMPONENT
========================================================= */

export default function RiskMap({
  mapData,
  selectedCoordinate,
  selectedRisk,
  onSelect,
  onSearchCoordinate,
  requestMapForBounds,
}: RiskMapProps) {

  const [
    opacity,
    setOpacity,
  ] = useState(0.55)


  const [
    hoverCoordinate,
    setHoverCoordinate,
  ] = useState<
    Coordinate | null
  >(null)


  const [
    baseMap,
    setBaseMap,
  ] = useState<
    'dark' | 'satellite'
  >('dark')


  const [
    searchLatitude,
    setSearchLatitude,
  ] = useState('')


  const [
    searchLongitude,
    setSearchLongitude,
  ] = useState('')


  const [
    searchError,
    setSearchError,
  ] = useState<
    string | null
  >(null)


  /*
   * Original NER starting location.
   */
  const initialCenter =
    useMemo<
      [number, number]
    >(() => {

      return [
        27.5,
        92.0,
      ]

    }, [])


  /* =======================================================
     CANVAS RENDERER
  ======================================================= */

  /*
   * One shared Canvas renderer is used for all risk cells.
   *
   * This is substantially cheaper than Leaflet's default
   * SVG renderer for a large number of polygons.
   */
  const canvasRenderer =
    useMemo(() => {

      return L.canvas({
        padding: 0.5,
      })

    }, [])


  /* =======================================================
     GEOJSON STYLE
  ======================================================= */

  const geoJsonStyle = (
    feature:
      | Feature<Geometry>
      | undefined
  ) => {

    const properties =
      feature?.properties as
        | BackendRiskMapResponse[
            'features'
          ][number]['properties']
        | undefined


    const riskLevel =
      properties?.risk_level ??
      'low'


    return {

      fillColor:
        getRiskColor(
          riskLevel
        ),

      /*
       * Keep feature opacity at 1.
       *
       * Actual user-controlled opacity is applied to the
       * canvas overlay using CanvasOpacity.
       */
      fillOpacity: 1,

      color:
        '#ffffff',

      weight:
        0.25,

      opacity:
        0.35,

      renderer:
        canvasRenderer,
    }
  }


  /* =======================================================
     GEOJSON CLICK
  ======================================================= */

  /*
   * IMPORTANT:
   *
   * We no longer attach click/mouseover/mouseout listeners
   * individually to every feature.
   *
   * Leaflet's FeatureGroup propagates child events to the
   * GeoJSON layer.
   */
  function handleGeoJsonClick(
    event: L.LeafletMouseEvent
  ) {

    const sourceLayer =
      (
        event as
          L.LeafletMouseEvent & {
            layer?: L.Layer & {
              feature?: Feature
            }
          }
      ).layer


    const feature =
      sourceLayer?.feature


    const properties =
      feature?.properties as
        | BackendRiskMapResponse[
            'features'
          ][number]['properties']
        | undefined


    if (!properties) {
      return
    }


    const prediction:
      RiskPredictionResponse = {

      grid_id:
        properties.grid_id,

      latitude:
        properties.latitude,

      longitude:
        properties.longitude,

      probability:
        properties.probability,

      risk_level:
        properties.risk_level,

      mean_elevation:
        properties.mean_elevation,

      mean_slope:
        properties.mean_slope,

      historical_landslides:
        properties
          .historical_landslides,

      rainfall_24h_mm:
        properties
          .rainfall_24h_mm,

      soil_moisture:
        properties
          .soil_moisture,
    }


    onSelect(

      {
        latitude:
          properties.latitude,

        longitude:
          properties.longitude,
      },

      prediction
    )
  }


  /* =======================================================
     SEARCH
  ======================================================= */

  function handleSearch() {

    setSearchError(null)


    const latitude =
      Number(
        searchLatitude
      )


    const longitude =
      Number(
        searchLongitude
      )


    if (
      searchLatitude.trim() ===
        '' ||
      searchLongitude.trim() ===
        ''
    ) {

      setSearchError(
        'Enter both latitude and longitude.'
      )

      return
    }


    if (
      !Number.isFinite(
        latitude
      ) ||
      !Number.isFinite(
        longitude
      )
    ) {

      setSearchError(
        'Latitude and longitude must be valid numbers.'
      )

      return
    }


    if (
      latitude < -90 ||
      latitude > 90
    ) {

      setSearchError(
        'Latitude must be between -90 and 90.'
      )

      return
    }


    if (
      longitude < -180 ||
      longitude > 180
    ) {

      setSearchError(
        'Longitude must be between -180 and 180.'
      )

      return
    }


    onSearchCoordinate({

      latitude,
      longitude,

    })
  }


  function handleSearchKeyDown(
    event: KeyboardEvent<HTMLInputElement>
  ) {

    if (
      event.key === 'Enter'
    ) {

      handleSearch()
    }
  }


  /* =======================================================
     BASEMAP
  ======================================================= */

  const tileUrl =
    baseMap === 'satellite'

      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'

      : 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'


  /* =======================================================
     SELECTED MARKER
  ======================================================= */

  const selectedMarkerIcon =
    useMemo(() => {

      return L.divIcon({

        className:
          'risk-selected-marker',

        html: `
          <div
            style="
              width: 18px;
              height: 18px;
              border-radius: 50%;
              border: 3px solid white;
              background: ${
                selectedRisk
                  ? getRiskColor(
                      selectedRisk.risk_level
                    )
                  : '#3b82f6'
              };
              box-shadow:
                0 0 0 5px rgba(255,255,255,0.25),
                0 3px 10px rgba(0,0,0,0.4);
            "
          ></div>
        `,

        iconSize: [
          18,
          18,
        ],

        iconAnchor: [
          9,
          9,
        ],
      })

    }, [
      selectedRisk,
    ])


  /* =======================================================
     GEOJSON DATA
  ======================================================= */

  const geoJsonData =
    mapData
      ? (
          mapData as unknown as
            FeatureCollection
        )
      : null


  /* =======================================================
     RENDER
  ======================================================= */

  return (

    <div className="relative h-full w-full">


      {/* =================================================
          SEARCH
      ================================================= */}

      <div className="absolute left-4 top-4 z-[1000] w-[330px] rounded-xl border border-border/70 bg-background/90 p-3 shadow-xl backdrop-blur">

        <div className="mb-2 flex items-center gap-2">

          <Search
            className="size-4 text-muted-foreground"
          />

          <span className="text-xs font-semibold text-foreground">
            Search Coordinate
          </span>

        </div>


        <div className="grid grid-cols-2 gap-2">

          <input
            value={
              searchLatitude
            }
            onChange={(event) =>
              setSearchLatitude(
                event.target.value
              )
            }
            onKeyDown={
              handleSearchKeyDown
            }
            placeholder="Latitude"
            inputMode="decimal"
            className="h-9 rounded-md border border-border bg-background px-2 text-xs outline-none focus:ring-1 focus:ring-ring"
          />


          <input
            value={
              searchLongitude
            }
            onChange={(event) =>
              setSearchLongitude(
                event.target.value
              )
            }
            onKeyDown={
              handleSearchKeyDown
            }
            placeholder="Longitude"
            inputMode="decimal"
            className="h-9 rounded-md border border-border bg-background px-2 text-xs outline-none focus:ring-1 focus:ring-ring"
          />

        </div>


        <button
          type="button"
          onClick={
            handleSearch
          }
          className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground transition hover:opacity-90"
        >

          <Search
            className="size-3.5"
          />

          Find Risk

        </button>


        {searchError && (

          <p className="mt-2 text-[11px] text-destructive">

            {searchError}

          </p>

        )}

      </div>


      {/* =================================================
          BASEMAP
      ================================================= */}

      <div className="absolute right-4 top-4 z-[1000] flex flex-col gap-2">

        <button
          type="button"
          onClick={() =>
            setBaseMap(
              baseMap === 'dark'
                ? 'satellite'
                : 'dark'
            )
          }
          className="flex items-center gap-2 rounded-lg border border-border/70 bg-background/90 px-3 py-2 text-xs font-medium shadow-lg backdrop-blur"
        >

          {baseMap === 'dark' ? (

            <MapIcon
              className="size-3.5"
            />

          ) : (

            <Layers
              className="size-3.5"
            />

          )}


          {baseMap === 'dark'
            ? 'Satellite'
            : 'Dark Map'}

        </button>

      </div>


      {/* =================================================
          OPACITY
      ================================================= */}

      <div className="absolute bottom-4 right-4 z-[1000] w-44 rounded-lg border border-border/70 bg-background/90 p-3 shadow-lg backdrop-blur">

        <div className="mb-2 flex items-center justify-between">

          <span className="text-xs font-medium">
            Risk opacity
          </span>


          <span className="text-xs text-muted-foreground">

            {Math.round(
              opacity * 100
            )}

            %

          </span>

        </div>


        <Slider

          value={[
            Math.round(
              opacity * 100
            ),
          ]}

          min={0}

          max={100}

          step={1}

          onValueChange={(
            value
          ) => {

            const next =
              Array.isArray(value)
                ? value[0]
                : value


            if (
              typeof next ===
              'number'
            ) {

              setOpacity(
                next / 100
              )
            }
          }}

        />

      </div>


      {/* =================================================
          CURSOR POSITION
      ================================================= */}

      {hoverCoordinate && (

        <div className="absolute bottom-4 left-4 z-[1000] rounded-lg border border-border/70 bg-background/90 px-3 py-2 text-[11px] shadow-lg backdrop-blur">

          <div className="font-medium">
            Cursor
          </div>


          <div className="text-muted-foreground">

            {hoverCoordinate
              .latitude
              .toFixed(5)}

            ,{' '}

            {hoverCoordinate
              .longitude
              .toFixed(5)}

          </div>

        </div>

      )}


      {/* =================================================
          LEGEND
      ================================================= */}

      <div className="absolute bottom-4 left-1/2 z-[1000] -translate-x-1/2">

        <RiskLegend />

      </div>


      {/* =================================================
          MAP
      ================================================= */}

      <MapContainer

        center={
          initialCenter
        }

        zoom={7}

        className="h-full w-full"

        scrollWheelZoom

        /*
         * Tell Leaflet to prefer Canvas rendering.
         */
        preferCanvas

      >

        <TileLayer

          attribution={
            baseMap ===
            'satellite'

              ? '&copy; Esri'

              : '&copy; OpenStreetMap &copy; CARTO'
          }

          url={
            tileUrl
          }

        />


        <MapEvents
          onHover={
            setHoverCoordinate
          }
        />


        <ViewportEvents
          requestMapForBounds={
            requestMapForBounds
          }
        />


        <CanvasOpacity
          opacity={
            opacity
          }
        />


        <SizeFix />


        <Recenter
          coordinate={
            selectedCoordinate
          }
        />


        {/* =================================================
            RISK GRID
        ================================================= */}

        {geoJsonData && (

          <GeoJSON

            /*
             * IMPORTANT:
             *
             * There is intentionally NO key containing
             * opacity here.
             *
             * Changing opacity must NOT recreate all
             * polygons.
             */

            data={
              geoJsonData
            }

            style={
              geoJsonStyle
            }

            /*
             * One click handler at the GeoJSON layer level
             * instead of one handler per individual cell.
             */
            eventHandlers={{
              click:
                handleGeoJsonClick,
            }}

          />

        )}


        {/* =================================================
            SELECTED MARKER
        ================================================= */}

        {selectedCoordinate && (

          <Marker

            position={[
              selectedCoordinate
                .latitude,

              selectedCoordinate
                .longitude,
            ]}

            icon={
              selectedMarkerIcon
            }

          >

            <Tooltip

              direction="top"

              offset={[
                0,
                -10,
              ]}

              permanent={
                false
              }

            >

              {selectedRisk ? (

                <div className="text-xs">

                  <div className="font-semibold">

                    {
                      RISK_LABELS[
                        selectedRisk
                          .risk_level
                      ] ??
                      selectedRisk
                        .risk_level
                    }

                  </div>


                  <div>

                    {toPercent(
                      selectedRisk
                        .probability
                    )}

                  </div>


                  <div>

                    Grid{' '}

                    {
                      selectedRisk
                        .grid_id
                    }

                  </div>

                </div>

              ) : (

                <span>
                  Selected location
                </span>

              )}

            </Tooltip>

          </Marker>

        )}

      </MapContainer>

    </div>
  )
}

