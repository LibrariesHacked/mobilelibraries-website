import React, {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'

import AppBar from '@mui/material/AppBar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import Tooltip from '@mui/material/Tooltip'
import Toolbar from '@mui/material/Toolbar'
import Typography from '@mui/material/Typography'

import 'maplibre-gl/dist/maplibre-gl.css'

import { setWorkerUrl } from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import Map, {
  Source,
  Layer,
  Marker,
  NavigationControl
} from 'react-map-gl/maplibre'

import DirectionsBusIcon from '@mui/icons-material/DirectionsBusRounded'
import ExpandMoreIcon from '@mui/icons-material/ExpandMoreRounded'
import LayersIcon from '@mui/icons-material/LayersRounded'
import PlaceIcon from '@mui/icons-material/PlaceRounded'

import { useApplicationStateValue } from './context/applicationState'
import { useSearchStateValue } from './context/searchState'
import { useViewStateValue } from './context/viewState'

import MeAvatar from './MeAvatar'
import MobileAvatar from './MobileAvatar'
import Footer from './Footer'
import * as geoHelper from './helpers/geo'
import * as stopModel from './models/stops'
import { getOtherMobiles } from './models/mobileStatus.js'
import config from './helpers/config.json'
import theme from './theme'

const MobileTracker = lazy(() => import('./MobileTracker'))
const MapSettings = lazy(() => import('./MapSettings'))

setWorkerUrl(workerUrl)

const MAP_STYLE =
  'https://api.maptiler.com/maps/dataviz/style.json?key=1OK05AJqNta7xYzrG2kA'
const LIBRARY_AUTHORITY_TILES = [config.libraryAuthorityTiles]
const MOBILE_TILES = [config.mobileTiles]
const INTERACTIVE_LAYER_IDS = ['stops-circle', 'trips-line', 'trips-label']
const MAP_CONTAINER_STYLE = { width: '100%', height: '100%' }

/** Client-side interpolation step interval (2s) along a vehicle's 60-second `routeSection`. */
const INTERPOLATION_TICK_MS = 2000

const MOBILE_MAP_PADDING = { top: 380, bottom: 36, left: 20, right: 20 }
const DESKTOP_MAP_PADDING = { top: 76, bottom: 36, left: 450, right: 32 }

const getMapPadding = map => {
  const isMobileViewport = map.getContainer().clientWidth < 900
  return isMobileViewport ? MOBILE_MAP_PADDING : DESKTOP_MAP_PADDING
}

const getMapCenterOffset = padding => {
  const horizontalOffset = (padding.left - padding.right) / 2
  const verticalOffset = (padding.top - padding.bottom) / 2
  return [horizontalOffset, verticalOffset]
}

const ACTIVE_SECTION_PAINT = {
  'line-opacity': 0.9,
  'line-width': 4,
  'line-color': theme.palette.secondary.dark
}

const LINE_LAYOUT = { 'line-join': 'round', 'line-cap': 'square' }

const AUTHORITY_LINE_PAINT = {
  'line-color': theme.palette.primary.light,
  'line-opacity': 1,
  'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1, 18, 4]
}

const AUTHORITY_FILL_PAINT = {
  'fill-color': theme.palette.primary.light,
  'fill-opacity': 0.1
}

const TRIP_LINE_OFFSET = [
  'interpolate',
  ['linear'],
  ['zoom'],
  9,
  ['-', -1.5, ['*', ['%', ['coalesce', ['get', 'origin_stop_id'], 0], 3], 0.75]],
  14,
  ['-', -3.5, ['*', ['%', ['coalesce', ['get', 'origin_stop_id'], 0], 3], 1.25]],
  18,
  ['-', -6, ['*', ['%', ['coalesce', ['get', 'origin_stop_id'], 0], 3], 2]]
]

const TRIPS_ARROWS_LAYOUT = {
  'symbol-placement': 'line',
  'symbol-spacing': 90,
  'text-field': '▸',
  'text-font': ['Source Sans Pro Bold'],
  'text-size': ['interpolate', ['linear'], ['zoom'], 10, 12, 14, 15, 18, 18],
  'text-keep-upright': false,
  'text-rotation-alignment': 'map',
  'text-allow-overlap': true,
  'text-ignore-placement': true
}

const TRIPS_ARROWS_PAINT = {
  'text-color': theme.palette.warmNeutral.main,
  'text-halo-color': theme.palette.common.white,
  'text-halo-width': 1.8
}

const TRIPS_ACTIVE_CASING_PAINT = {
  'line-color': theme.palette.common.white,
  'line-offset': TRIP_LINE_OFFSET,
  'line-opacity': 0.95,
  'line-width': ['interpolate', ['linear'], ['zoom'], 9, 5, 14, 7, 18, 8.5]
}

const TRIPS_NAME_LAYOUT = {
  'symbol-placement': 'line',
  'symbol-spacing': 260,
  'text-field': [
    'case',
    [
      'all',
      ['has', 'origin_stop_name'],
      ['has', 'destination_stop_name']
    ],
    [
      'concat',
      ['get', 'origin_stop_name'],
      ' → ',
      ['get', 'destination_stop_name']
    ],
    [
      'coalesce',
      ['get', 'route_name'],
      ['get', 'name'],
      ['get', 'origin_name'],
      [
        'to-string',
        ['coalesce', ['get', 'route_id'], ['get', 'id']]
      ]
    ]
  ],
  'text-font': ['Source Sans Pro Bold'],
  'text-size': ['interpolate', ['linear'], ['zoom'], 9, 10.5, 13, 12, 18, 14],
  'text-keep-upright': true,
  'text-max-angle': 45,
  'text-padding': 4
}

const TRIPS_NAME_PAINT = {
  'text-color': theme.palette.warmNeutral.main,
  'text-halo-color': theme.palette.common.white,
  'text-halo-width': 2.2,
  'text-halo-blur': 0.4
}

const STOPS_CIRCLE_HALO_PAINT = {
  'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 4, 9, 7, 14, 11, 18, 15],
  'circle-color': theme.palette.secondary.main,
  'circle-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0.18, 12, 0.28]
}

const STOPS_CIRCLE_PAINT = {
  'circle-radius': ['interpolate', ['linear'], ['zoom'], 5, 2.5, 9, 4.5, 14, 7.5, 18, 10],
  'circle-color': theme.palette.primary.main,
  'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 5, 1, 10, 2, 18, 3.5],
  'circle-stroke-color': theme.palette.common.white,
  'circle-opacity': ['interpolate', ['linear'], ['zoom'], 5, 0.85, 9, 0.95]
}

const STOPS_NAME_LAYOUT = {
  'text-ignore-placement': false,
  'text-field': ['get', 'name'],
  'text-font': ['Source Sans Pro Bold'],
  'text-anchor': 'top',
  'text-justify': 'center',
  'text-max-width': 10,
  'text-line-height': 1.15,
  'text-size': ['interpolate', ['linear'], ['zoom'], 12, 12, 18, 16],
  'text-offset': [
    'interpolate',
    ['linear'],
    ['zoom'],
    12,
    ['literal', [0, 0.85]],
    18,
    ['literal', [0, 1.15]]
  ]
}

const STOPS_TEXT_PAINT = {
  'text-halo-color': theme.palette.common.white,
  'text-halo-width': 2.2,
  'text-halo-blur': 0.5,
  'text-color': theme.palette.text.primary
}

const STOPS_NEXT_VISITING_LAYOUT = {
  'text-ignore-placement': false,
  'text-field': [
    'case',
    ['>', ['length', ['to-string', ['get', 'route_schedule']]], 20],
    [
      'concat',
      'Next: ',
      ['slice', ['to-string', ['get', 'route_schedule']], 0, 10],
      ' • ',
      ['slice', ['to-string', ['get', 'route_schedule']], 16, 21]
    ],
    ''
  ],
  'text-font': ['Source Sans Pro Bold'],
  'text-anchor': 'bottom',
  'text-justify': 'center',
  'text-max-width': 14,
  'text-line-height': 1.15,
  'text-size': ['interpolate', ['linear'], ['zoom'], 13, 11, 18, 14],
  'text-offset': [
    'interpolate',
    ['linear'],
    ['zoom'],
    13,
    ['literal', [0, -0.85]],
    18,
    ['literal', [0, -1.15]]
  ]
}

const STOPS_NEXT_VISITING_PAINT = {
  'text-halo-color': theme.palette.common.white,
  'text-halo-width': 2.2,
  'text-halo-blur': 0.5,
  'text-color': theme.palette.primary.main
}

/**
 * Determines the marker icon size tier for a given map zoom level.
 *
 * @param {number} zoom - Current map zoom level.
 * @returns {'small' | 'medium' | 'large'} Marker size.
 */
const getMarkerSizeForZoom = zoom =>
  zoom < 8 ? 'small' : zoom < 12 ? 'medium' : 'large'

/**
 * Interactive MapLibre GL map displaying live mobile library positions,
 * stops, trips, the embedded stop list, and the interactive MobileTracker.
 *
 * @returns {JSX.Element} MobileMap component.
 */
const MobileMap = () => {
  const [
    {
      mobileLocations,
      mobileLocationLookup,
      mobileLookup,
      localAuthorityLookup,
      routes
    }
  ] = useApplicationStateValue()
  const [
    {
      searchType,
      searchPosition,
      currentStopId,
      currentStop,
      currentTripId,
      currentMobileLibraryId,
      localAuthorityFilter,
      mobileFilter
    },
    dispatchSearch
  ] = useSearchStateValue()
  const [
    {
      mapZoom,
      mapPosition,
      mapSettings,
      mapSettingsDialogOpen,
      mapFlyToPosition,
      mapFitBounds,
      mapFitMaxZoom,
      mobileLibraryDialogOpen
    },
    dispatchView
  ] = useViewStateValue()

  const [map, setMap] = useState(null)
  const [cursor, setCursor] = useState('grab')
  const [activeMobilesMenuAnchor, setActiveMobilesMenuAnchor] = useState(null)
  const [activeMobileMenuType, setActiveMobileMenuType] = useState('active')
  const [markerSize, setMarkerSize] = useState(() =>
    getMarkerSizeForZoom(mapZoom[0])
  )
  const [interpolationTick, setInterpolationTick] = useState(0)
  const [fallbackCoordsByMobileId, setFallbackCoordsByMobileId] = useState({})
  const fallbackCacheRef = useRef({})
  const requestedFallbackIdsRef = useRef(new Set())

  const initialViewState = useMemo(
    () => ({
      longitude: mapPosition[0],
      latitude: mapPosition[1],
      zoom: mapZoom[0]
    }),
    [] // eslint-disable-line
  )

  useEffect(() => {
    if (mapFlyToPosition && map) {
      const padding = getMapPadding(map)
      const offset = getMapCenterOffset(padding)
      map.flyTo({
        center: mapFlyToPosition,
        zoom: mapZoom?.[0] || 14,
        padding: 0,
        offset
      })
    }
  }, [mapFlyToPosition, mapZoom, map])

  useEffect(() => {
    if (!mapFitBounds || !map) return
    const padding = getMapPadding(map)
    map.fitBounds(mapFitBounds, {
      padding,
      absolutePadding: true,
      maxZoom: mapFitMaxZoom || 14,
      duration: 900
    })
  }, [mapFitBounds, mapFitMaxZoom, map])

  // Only fetch stop details from API if selected by ID on the map (when currentStop isn't already populated)
  useEffect(() => {
    let active = true
    if (!currentStopId || (currentStop && currentStop.id === currentStopId)) {
      return
    }
    const loadCurrentStop = async () => {
      const stopData = await stopModel.getStopById(currentStopId)
      if (active && stopData && stopData.id) {
        dispatchSearch({ type: 'SetCurrentStop', currentStop: stopData })
      }
    }
    loadCurrentStop()
    return () => {
      active = false
    }
  }, [currentStopId, currentStop, dispatchSearch])

  const cacheFallbackCoords = useCallback((mobileId, coords) => {
    fallbackCacheRef.current[mobileId] = coords
    setFallbackCoordsByMobileId(prev =>
      prev[mobileId] ? prev : { ...prev, [mobileId]: coords }
    )
  }, [])

  // Resolve coordinates for a mobile library (live coordinates -> current/next/previous stop -> first stop of mobile)
  const resolveMobileCoordinates = useCallback(
    async mobileId => {
      if (!mobileId) return null
      const loc = mobileLocationLookup?.[mobileId]
      const liveCoords = loc?.getCoordinates()
      if (liveCoords) return liveCoords

      if (fallbackCacheRef.current[mobileId]) {
        return fallbackCacheRef.current[mobileId]
      }

      const stopId =
        loc?.currentStopId || loc?.nextStopId || loc?.previousStopId
      if (stopId) {
        const stop = await stopModel.getStopById(stopId)
        if (stop && stop.longitude != null && stop.latitude != null) {
          const coords = [stop.longitude, stop.latitude]
          cacheFallbackCoords(mobileId, coords)
          return coords
        }
      }

      const res = await stopModel.getQueryStops(
        { page: 0, pageSize: 1 },
        [],
        '',
        [],
        [mobileId],
        []
      )
      const firstStop = res.stops?.[0]
      if (
        firstStop &&
        firstStop.longitude != null &&
        firstStop.latitude != null
      ) {
        const coords = [firstStop.longitude, firstStop.latitude]
        cacheFallbackCoords(mobileId, coords)
        return coords
      }
      return null
    },
    [mobileLocationLookup, cacheFallbackCoords]
  )

  // Whenever a mobile library is selected in the tracker (from map, stop card, or filter), fly to its location once
  useEffect(() => {
    let active = true
    if (!mobileLibraryDialogOpen || !currentMobileLibraryId) return

    const fitMobileStops = async () => {
      const stops = await stopModel.getAllQueryStops(
        [],
        [currentMobileLibraryId],
        []
      )
      if (!active) return

      const stopCoordinates = stops.map(stop => [
        stop.longitude,
        stop.latitude
      ])
      const bounds = geoHelper.getCoordinateBounds(stopCoordinates)
      if (bounds) {
        dispatchView({
          type: 'FitBounds',
          mapFitBounds: bounds,
          mapFitMaxZoom: 14
        })
        return
      }

      const coords = await resolveMobileCoordinates(currentMobileLibraryId)
      if (active && coords) {
        dispatchView({
          type: 'FlyTo',
          mapFlyToPosition: coords,
          mapZoom: 12
        })
      }
    }
    fitMobileStops()
    return () => {
      active = false
    }
  }, [
    mobileLibraryDialogOpen,
    currentMobileLibraryId,
    resolveMobileCoordinates,
    dispatchView
  ])

  // Pre-populate fallback stop coordinates once per active vehicle whose location row has null geox/geoy
  useEffect(() => {
    if (!mobileLocations || mobileLocations.length === 0) return

    for (const loc of mobileLocations) {
      if (
        loc.geoX == null &&
        loc.isActive() &&
        !requestedFallbackIdsRef.current.has(loc.mobileId)
      ) {
        const stopId =
          loc.currentStopId || loc.nextStopId || loc.previousStopId
        if (stopId) {
          requestedFallbackIdsRef.current.add(loc.mobileId)
          const cacheStopCoordinates = async () => {
            const stop = await stopModel.getStopById(stopId)
            if (stop && stop.longitude != null && stop.latitude != null) {
              const coords = [stop.longitude, stop.latitude]
              cacheFallbackCoords(loc.mobileId, coords)
            }
          }
          cacheStopCoordinates()
        }
      }
    }
  }, [mobileLocations, cacheFallbackCoords])

  // Precompute static vehicle metadata & status once per API location poll
  const vehicleStatuses = useMemo(() => {
    if (!mobileLocations || mobileLocations.length === 0) return []
    const now = new Date()
    return mobileLocations
      .map(loc => {
        const mobile = mobileLookup[loc.mobileId]
        if (!mobile) return null
        const localAuthority = localAuthorityLookup[mobile.localAuthorityId]
        const status = loc.getStatus(now)
        const isOnRoad = loc.isOnRoad(status)
        return {
          loc,
          mobile,
          localAuthority,
          label: mobile.getDisplayTitle(localAuthority),
          status,
          statusText: status?.textFormat || '',
          isOnRoad
        }
      })
      .filter(Boolean)
  }, [mobileLocations, mobileLookup, localAuthorityLookup])

  // Run a lightweight client-side interpolation timer ONLY when at least one vehicle has an active routeSection
  const hasMovingVehicles = useMemo(
    () => vehicleStatuses.some(({ loc }) => loc.isMoving),
    [vehicleStatuses]
  )

  useEffect(() => {
    if (!hasMovingVehicles) return
    const intervalId = setInterval(() => {
      if (!document.hidden) {
        setInterpolationTick(t => t + 1)
      }
    }, INTERPOLATION_TICK_MS)
    return () => clearInterval(intervalId)
  }, [hasMovingVehicles])

  const handleZoom = useCallback(evt => {
    const nextSize = getMarkerSizeForZoom(evt.viewState.zoom)
    setMarkerSize(prev => (prev === nextSize ? prev : nextSize))
  }, [])

  const openMobileTracker = useCallback(
    mobileId => {
      dispatchSearch({
        type: 'SetCurrentMobileLibrary',
        mobileLibraryId: mobileId
      })
      dispatchView({
        type: 'SetMobileLibraryDialog',
        mobileLibraryDialogOpen: true
      })
    },
    [dispatchSearch, dispatchView]
  )

  const selectStopById = useCallback(
    stopId => {
      dispatchSearch({
        type: 'SetCurrentStop',
        currentStopId: stopId
      })
      dispatchView({
        type: 'SetStopExpanded',
        stopDetailsExpanded: false
      })
    },
    [dispatchSearch, dispatchView]
  )

  const handleFilterMobile = useCallback(
    (localAuthorityId, mobileId, routeId) => {
      dispatchSearch({
        type: 'FilterByMobile',
        localAuthorityId,
        mobileId
      })
      if (routeId) {
        dispatchSearch({
          type: 'FilterByRoute',
          routeId
        })
      }
    },
    [dispatchSearch]
  )

  const clickMap = useCallback(
    event => {
      const features = event.features
      if (!features || features.length === 0) return
      for (const feature of features) {
        if (feature.sourceLayer === 'stops' || feature.sourceLayer === 'stop') {
          selectStopById(feature.properties.id)
          break
        }
        if (feature.sourceLayer === 'trips' || feature.sourceLayer === 'trip') {
          dispatchSearch({
            type: 'SetCurrentTrip',
            currentTripId: feature.properties.id
          })
          dispatchView({
            type: 'SetTripDialog',
            tripDialogOpen: true
          })
          break
        }
      }
    },
    [selectStopById, dispatchSearch, dispatchView]
  )

  const handleMouseEnter = useCallback(() => setCursor('pointer'), [])
  const handleMouseLeave = useCallback(() => setCursor('grab'), [])

  const activeVehicles = useMemo(() => {
    return vehicleStatuses.filter(({ mobile, isOnRoad }) => {
      if (!isOnRoad) return false
      if (
        localAuthorityFilter.length > 0 &&
        !localAuthorityFilter.includes(mobile.localAuthorityId)
      ) {
        return false
      }
      return mobileFilter.length === 0 || mobileFilter.includes(mobile.id)
    })
  }, [vehicleStatuses, localAuthorityFilter, mobileFilter])

  const otherMobiles = useMemo(() => {
    const onRoadMobileIds = new Set(
      vehicleStatuses
        .filter(({ isOnRoad }) => isOnRoad)
        .map(({ mobile }) => mobile.id)
    )
    const allMobiles = Object.values(mobileLookup || {})
    const filteredMobiles = getOtherMobiles(allMobiles, onRoadMobileIds)
      .filter(mobile =>
        localAuthorityFilter.length === 0 ||
        localAuthorityFilter.includes(mobile.localAuthorityId)
      )
      .filter(mobile =>
        mobileFilter.length === 0 || mobileFilter.includes(mobile.id)
      )
    return filteredMobiles.map(mobile => {
      const localAuthority = localAuthorityLookup[mobile.localAuthorityId]
      const location = mobileLocationLookup[mobile.id]
      const status = location?.getStatus()
      const statusText = status?.textFormat || ''
      return { mobile, localAuthority, statusText }
    })
  }, [
    vehicleStatuses,
    mobileLookup,
    mobileLocationLookup,
    localAuthorityLookup,
    localAuthorityFilter,
    mobileFilter
  ])

  const trackedMobile =
    mobileLibraryDialogOpen && currentMobileLibraryId != null
      ? mobileLookup[currentMobileLibraryId]
      : null
  const trackedAuthority = trackedMobile
    ? localAuthorityLookup[trackedMobile.localAuthorityId]
    : null
  const trackedLocation = trackedMobile
    ? mobileLocationLookup[trackedMobile.id]
    : null
  const trackedRoutes = useMemo(() => {
    if (!trackedMobile || !routes) return []
    return routes.filter(r => r.mobileId === trackedMobile.id)
  }, [trackedMobile, routes])

  const markers = useMemo(() => {
    const now = new Date()
    const renderedIds = new Set()
    const list = vehicleStatuses
      .map(({ loc, localAuthority, label, statusText, status }) => {
        if (!loc.isOnRoad(status)) return null
        const coordinates =
          loc.getCoordinates(now) || fallbackCoordsByMobileId[loc.mobileId]
        if (!coordinates) return null
        renderedIds.add(loc.mobileId)
        return (
          <Marker
            key={'mkr_' + loc.mobileId}
            longitude={coordinates[0]}
            latitude={coordinates[1]}
            anchor='bottom'
          >
            <MobileAvatar
              mobileId={loc.mobileId}
              localAuthority={localAuthority}
              label={label}
              statusText={statusText}
              size={markerSize}
              selected={
                mobileLibraryDialogOpen &&
                currentMobileLibraryId === loc.mobileId
              }
              onSelect={openMobileTracker}
            />
          </Marker>
        )
      })
      .filter(Boolean)

    const trackedCoordinates =
      trackedLocation?.getCoordinates(now) ||
      fallbackCoordsByMobileId[trackedMobile?.id]

    if (
      trackedMobile &&
      trackedLocation?.isOnRoad(trackedLocation?.getStatus(now)) &&
      !renderedIds.has(trackedMobile.id) &&
      trackedCoordinates
    ) {
      const trackedStatus = trackedLocation?.getStatus(now)
      list.push(
        <Marker
          key={'mkr_' + trackedMobile.id}
          longitude={trackedCoordinates[0]}
          latitude={trackedCoordinates[1]}
          anchor='bottom'
        >
          <MobileAvatar
            mobileId={trackedMobile.id}
            localAuthority={trackedAuthority}
            label={trackedMobile.getDisplayTitle(trackedAuthority)}
            statusText={trackedStatus?.textFormat || 'Not out today'}
            size={markerSize}
            selected
            onSelect={openMobileTracker}
          />
        </Marker>
      )
    }
    return list
  }, [
    vehicleStatuses,
    fallbackCoordsByMobileId,
    interpolationTick,
    markerSize,
    mobileLibraryDialogOpen,
    currentMobileLibraryId,
    trackedMobile,
    trackedAuthority,
    trackedLocation,
    openMobileTracker
  ])

  const activeRouteGeoJson = useMemo(() => {
    if (!trackedLocation?.routeSection) return null
    return {
      type: 'Feature',
      geometry: trackedLocation.routeSection
    }
  }, [trackedLocation])

  const hasActiveTripHighlight = Boolean(currentStopId || currentTripId)

  const activeTripFilter = useMemo(() => {
    const clauses = []
    if (currentTripId) {
      clauses.push(['==', ['get', 'id'], currentTripId])
    }
    if (currentStopId) {
      clauses.push(['==', ['get', 'origin_stop_id'], currentStopId])
      clauses.push(['==', ['get', 'destination_stop_id'], currentStopId])
    }
    return clauses.length > 0 ? ['any', ...clauses] : ['==', ['get', 'id'], -1]
  }, [currentStopId, currentTripId])

  const tripsLinePaint = useMemo(
    () => ({
      'line-color': theme.palette.warmNeutral.main,
      'line-offset': TRIP_LINE_OFFSET,
      'line-opacity': hasActiveTripHighlight ? 0.35 : 0.85,
      'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.8, 13, 2.75, 18, 4],
      'line-dasharray': [3, 1.2]
    }),
    [hasActiveTripHighlight]
  )

  const tripsActiveLinePaint = useMemo(
    () => ({
      'line-color': currentStopId
        ? [
            'case',
            ['==', ['get', 'origin_stop_id'], currentStopId],
            theme.palette.primary.main,
            ['==', ['get', 'destination_stop_id'], currentStopId],
            theme.palette.secondary.main,
            theme.palette.secondary.dark
          ]
        : theme.palette.secondary.dark,
      'line-offset': TRIP_LINE_OFFSET,
      'line-opacity': 1,
      'line-width': ['interpolate', ['linear'], ['zoom'], 9, 3, 14, 4.5, 18, 5.5]
    }),
    [currentStopId]
  )

  const vehiclesInMobileMenu =
    activeMobileMenuType === 'active' ? activeVehicles : otherMobiles
  const mobileMenuButtonId =
    activeMobileMenuType === 'active'
      ? 'on-the-road-button'
      : 'other-mobiles-button'

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 0,
        borderRadius: 0,
        overflow: 'hidden'
      }}
    >
      {/* Full-width map app bar with the active mobile and map layer controls */}
      <AppBar
        component='header'
        position='absolute'
        elevation={0}
        color='transparent'
        sx={theme => ({
          zIndex: 5,
          ...theme.custom.mapTopBar,
          color: theme.palette.text.primary
        })}
      >
        <Toolbar
          variant='dense'
          sx={{
            minHeight: { xs: 48, sm: 56 },
            px: 1.5,
            gap: { xs: 0.5, sm: 1 },
            justifyContent: 'space-between'
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: { xs: 0.5, sm: 1 },
              flex: { xs: 1, sm: 'initial' },
              minWidth: 0
            }}
          >
            <Button
              id='on-the-road-button'
              aria-controls={
                activeMobilesMenuAnchor && activeMobileMenuType === 'active'
                  ? 'mobile-status-menu'
                  : undefined
              }
              aria-expanded={
                Boolean(activeMobilesMenuAnchor) &&
                activeMobileMenuType === 'active'
              }
              aria-haspopup='menu'
              size='small'
              variant={activeVehicles.length > 0 ? 'contained' : 'outlined'}
              color='primary'
              startIcon={<DirectionsBusIcon />}
              endIcon={<ExpandMoreIcon />}
              onClick={e => {
                setActiveMobileMenuType('active')
                setActiveMobilesMenuAnchor(e.currentTarget)
              }}
              sx={{
                flex: { xs: '1 1 0', sm: '0 0 auto' },
                minWidth: 0,
                px: { xs: 0.75, sm: 1.5 },
                fontSize: { xs: '0.75rem', sm: '0.8125rem' },
                '& .MuiButton-startIcon': { mr: { xs: 0.5, sm: 1 } },
                '& .MuiButton-endIcon': { ml: { xs: 0.25, sm: 0.5 } }
              }}
            >
              <Box component='span' sx={{ display: { xs: 'none', sm: 'inline' } }}>
                On the road ({activeVehicles.length})
              </Box>
              <Box component='span' sx={{ display: { xs: 'inline', sm: 'none' } }}>
                Out now ({activeVehicles.length})
              </Box>
            </Button>

            <Button
              id='other-mobiles-button'
              aria-controls={
                activeMobilesMenuAnchor && activeMobileMenuType === 'other'
                  ? 'mobile-status-menu'
                  : undefined
              }
              aria-expanded={
                Boolean(activeMobilesMenuAnchor) &&
                activeMobileMenuType === 'other'
              }
              aria-haspopup='menu'
              size='small'
              variant={otherMobiles.length > 0 ? 'contained' : 'outlined'}
              color='primary'
              startIcon={<DirectionsBusIcon />}
              endIcon={<ExpandMoreIcon />}
              onClick={e => {
                setActiveMobileMenuType('other')
                setActiveMobilesMenuAnchor(e.currentTarget)
              }}
              sx={{
                flex: { xs: '1 1 0', sm: '0 0 auto' },
                minWidth: 0,
                px: { xs: 0.75, sm: 1.5 },
                fontSize: { xs: '0.75rem', sm: '0.8125rem' },
                '& .MuiButton-startIcon': { mr: { xs: 0.5, sm: 1 } },
                '& .MuiButton-endIcon': { ml: { xs: 0.25, sm: 0.5 } }
              }}
            >
              <Box component='span' sx={{ display: { xs: 'none', sm: 'inline' } }}>
                Other mobiles ({otherMobiles.length})
              </Box>
              <Box component='span' sx={{ display: { xs: 'inline', sm: 'none' } }}>
                Other ({otherMobiles.length})
              </Box>
            </Button>

            {trackedMobile && (
              <Chip
                size='small'
                color='secondary'
                label={trackedMobile.getDisplayTitle(trackedAuthority, ': ')}
                onClick={() => openMobileTracker(trackedMobile.id)}
                onDelete={() =>
                  dispatchView({
                    type: 'SetMobileLibraryDialog',
                    mobileLibraryDialogOpen: false
                  })}
                sx={{ display: { xs: 'none', md: 'inline-flex' } }}
              />
            )}
          </Box>

          <Tooltip title='Map layers & settings' describeChild>
            <Button
              size='small'
              variant='outlined'
              startIcon={<LayersIcon />}
              onClick={() =>
                dispatchView({
                  type: 'SetMapSettingsDialog',
                  mapSettingsDialogOpen: true
                })}
              sx={{
                display: { xs: 'none', md: 'inline-flex' },
                flexShrink: 0
              }}
            >
              Layers
            </Button>
          </Tooltip>
        </Toolbar>
      </AppBar>

      <Menu
        id='mobile-status-menu'
        aria-labelledby={mobileMenuButtonId}
        anchorEl={activeMobilesMenuAnchor}
        open={Boolean(activeMobilesMenuAnchor)}
        onClose={() => setActiveMobilesMenuAnchor(null)}
        slotProps={{
          paper: {
            elevation: 0,
            sx: { maxHeight: 360, minWidth: 260, maxWidth: 340 }
          }
        }}
      >
        {vehiclesInMobileMenu.length > 0
          ? vehiclesInMobileMenu.map(
            ({ mobile, localAuthority, statusText }) => (
              <MenuItem
                key={`${activeMobileMenuType}_${mobile.id}`}
                selected={
                  mobileLibraryDialogOpen &&
                  currentMobileLibraryId === mobile.id
                }
                onClick={() => {
                  setActiveMobilesMenuAnchor(null)
                  openMobileTracker(mobile.id)
                }}
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  py: 0.75
                }}
              >
                <Typography
                  variant='body2'
                  sx={{ fontWeight: 700, color: 'text.primary' }}
                >
                  {mobile.getDisplayTitle(localAuthority, ': ')}
                </Typography>
                {statusText && (
                  <Typography
                    variant='caption'
                    sx={{ color: 'primary.main', fontSize: '0.75rem' }}
                  >
                    {statusText}
                  </Typography>
                )}
              </MenuItem>
            )
          )
          : (
            <MenuItem disabled>
              <Typography variant='body2'>
                {activeMobileMenuType === 'active'
                  ? 'No mobiles on the road.'
                  : 'No other mobiles.'}
              </Typography>
            </MenuItem>
            )}
      </Menu>

      {/* Interactive Mobile Tracker overlay when a mobile library is clicked */}
      {trackedMobile && (
        <Suspense fallback={null}>
          <MobileTracker
            mobile={trackedMobile}
            localAuthority={trackedAuthority}
            location={trackedLocation}
            routes={trackedRoutes}
            onSelectStop={async stopId => {
              const stop = await stopModel.getStopById(stopId)
              if (stop && stop.id) {
                dispatchSearch({ type: 'SetCurrentStop', currentStop: stop })
                dispatchView({
                  type: 'SetStopExpanded',
                  stopDetailsExpanded: false
                })
                if (stop.longitude != null && stop.latitude != null) {
                  const coordinates = [stop.longitude, stop.latitude]
                  dispatchView({
                    type: 'FlyTo',
                    mapFlyToPosition: coordinates,
                    mapZoom: 15
                  })
                }
              }
            }}
            onFilterMobile={handleFilterMobile}
            onClose={() =>
              dispatchView({
                type: 'SetMobileLibraryDialog',
                mobileLibraryDialogOpen: false
              })}
          />
        </Suspense>
      )}

      <Map
        ref={setMap}
        style={MAP_CONTAINER_STYLE}
        mapStyle={MAP_STYLE}
        initialViewState={initialViewState}
        maxZoom={18}
        cursor={cursor}
        interactiveLayerIds={INTERACTIVE_LAYER_IDS}
        onZoom={handleZoom}
        onClick={clickMap}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {markers}

        {currentStop &&
          currentStop.longitude != null &&
          currentStop.latitude != null && (
            <Marker
              longitude={currentStop.longitude}
              latitude={currentStop.latitude}
              anchor='bottom'
            >
              <Tooltip title={currentStop.name}>
                <PlaceIcon
                  sx={{
                    fontSize: 40,
                    color: 'primary.main',
                    filter: 'drop-shadow(0 2px 4px rgba(31, 58, 24, 0.35))'
                  }}
                />
              </Tooltip>
            </Marker>
        )}

        {activeRouteGeoJson && (
          <Source
            id='active-route-section'
            type='geojson'
            data={activeRouteGeoJson}
          >
            <Layer
              id='active-route-section-line'
              type='line'
              paint={ACTIVE_SECTION_PAINT}
            />
          </Source>
        )}

        {mapSettings.authorityBoundary && (
          <Source
            id='authority-tiles'
            type='vector'
            tiles={LIBRARY_AUTHORITY_TILES}
          >
            <Layer
              id='authority-boundary-line'
              type='line'
              source-layer='library_authority_boundaries'
              minzoom={6}
              layout={LINE_LAYOUT}
              paint={AUTHORITY_LINE_PAINT}
            />
            <Layer
              id='authority-boundary-fill'
              type='fill'
              source-layer='library_authority_boundaries'
              minzoom={6}
              paint={AUTHORITY_FILL_PAINT}
            />
          </Source>
        )}

        <Source
          id='mobile-tiles'
          type='vector'
          tiles={MOBILE_TILES}
          maxzoom={14}
        >
          <Layer
            id='trips-line'
            type='line'
            source-layer='trips'
            minzoom={9}
            layout={LINE_LAYOUT}
            paint={tripsLinePaint}
          />
          {hasActiveTripHighlight && (
            <Layer
              id='trips-active-casing'
              type='line'
              source-layer='trips'
              minzoom={9}
              filter={activeTripFilter}
              layout={LINE_LAYOUT}
              paint={TRIPS_ACTIVE_CASING_PAINT}
            />
          )}
          {hasActiveTripHighlight && (
            <Layer
              id='trips-active-line'
              type='line'
              source-layer='trips'
              minzoom={9}
              filter={activeTripFilter}
              layout={LINE_LAYOUT}
              paint={tripsActiveLinePaint}
            />
          )}
          <Layer
            id='trips-arrows'
            type='symbol'
            source-layer='trips'
            minzoom={10}
            layout={TRIPS_ARROWS_LAYOUT}
            paint={TRIPS_ARROWS_PAINT}
          />
          <Layer
            id='trips-label'
            type='symbol'
            source-layer='trips'
            minzoom={9}
            layout={TRIPS_NAME_LAYOUT}
            paint={TRIPS_NAME_PAINT}
          />
          <Layer
            id='stops-circle-halo'
            type='circle'
            source-layer='stops'
            minzoom={5}
            paint={STOPS_CIRCLE_HALO_PAINT}
          />
          <Layer
            id='stops-circle'
            type='circle'
            source-layer='stops'
            minzoom={5}
            paint={STOPS_CIRCLE_PAINT}
          />
          <Layer
            id='stops-name'
            type='symbol'
            source-layer='stops'
            minzoom={12}
            layout={STOPS_NAME_LAYOUT}
            paint={STOPS_TEXT_PAINT}
          />
          <Layer
            id='stops-next-visiting'
            type='symbol'
            source-layer='stops'
            minzoom={13}
            layout={STOPS_NEXT_VISITING_LAYOUT}
            paint={STOPS_NEXT_VISITING_PAINT}
          />
        </Source>

        {searchPosition && searchPosition.length > 1 && (
          <Marker longitude={searchPosition[0]} latitude={searchPosition[1]}>
            <MeAvatar searchType={searchType} />
          </Marker>
        )}
        {/* Bottom-right zoom control completely clear of the full-width top bar and left-side overlays */}
        <NavigationControl position='bottom-right' showCompass={false} />
      </Map>

      <Footer compact />

      <Box
        sx={{
          position: 'absolute',
          left: 1.5,
          bottom: 1.5,
          zIndex: 5,
          display: { xs: 'flex', md: 'none' },
          border: 1,
          borderColor: 'divider',
          borderRadius: 1,
          backgroundColor: 'background.paper'
        }}
      >
        <Tooltip title='Map layers & settings' describeChild>
          <IconButton
            aria-label='Map layers and settings'
            onClick={() =>
              dispatchView({
                type: 'SetMapSettingsDialog',
                mapSettingsDialogOpen: true
              })}
          >
            <LayersIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {mapSettingsDialogOpen && (
        <Suspense fallback={null}>
          <MapSettings />
        </Suspense>
      )}
    </Box>
  )
}

export default MobileMap
