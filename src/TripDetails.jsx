import React, { useEffect, useState } from 'react'

import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'

import { useTheme } from '@mui/material/styles'
import useMediaQuery from '@mui/material/useMediaQuery'

import CancelIcon from '@mui/icons-material/CancelRounded'
import PlaceIcon from '@mui/icons-material/PlaceRounded'

import { useSearchStateValue } from './context/searchState'
import { useViewStateValue } from './context/viewState'
import { t } from './locales'
import * as stopsModel from './models/stops'
import * as tripsModel from './models/trips'

/**
 * Dialog modal displaying origin, destination, distance, and duration for a selected route trip segment.
 *
 * @returns {JSX.Element} TripDetails dialog component.
 */
const TripDetails = () => {
  const [{ currentTripId }, dispatchSearch] = useSearchStateValue()
  const [{ tripDialogOpen }, dispatchView] = useViewStateValue()

  const [trip, setTrip] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  const theme = useTheme()
  const fullScreen = useMediaQuery(theme.breakpoints.down('md'))

  useEffect(() => {
    let active = true
    if (currentTripId == null) {
      setTrip(null)
      setLoading(false)
      setError(false)
      return () => {
        active = false
      }
    }

    setLoading(true)
    setError(false)
    tripsModel
      .getTripById(currentTripId)
      .then(result => {
        if (!active) return
        setTrip(result || null)
        setError(!result)
        setLoading(false)
      })
      .catch(() => {
        if (!active) return
        setTrip(null)
        setError(true)
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [currentTripId])

  const close = () => {
    dispatchView({ type: 'SetTripDialog', tripDialogOpen: false })
  }

  const handleSelectStop = async stopId => {
    if (!stopId) return
    const stop = await stopsModel.getStopById(stopId)
    if (!stop) return
    dispatchSearch({ type: 'SetCurrentStop', currentStop: stop })
    dispatchView({ type: 'SetStopExpanded', stopDetailsExpanded: true })
    dispatchView({ type: 'SetTripDialog', tripDialogOpen: false })
    if (stop.longitude != null && stop.latitude != null) {
      dispatchView({
        type: 'FlyTo',
        mapFlyToPosition: [stop.longitude, stop.latitude],
        mapZoom: 15
      })
    }
  }

  const renderStopValue = (stopId, stopName) => {
    if (!stopName) return '—'
    if (!stopId) return stopName
    return (
      <Button
        size='small'
        variant='text'
        startIcon={<PlaceIcon fontSize='small' />}
        title={t('trip.viewStopTitle', { name: stopName })}
        onClick={() => handleSelectStop(stopId)}
        sx={{ px: 0.75, py: 0.25, textAlign: 'left', justifyContent: 'flex-start' }}
      >
        {stopName}
      </Button>
    )
  }

  return (
    <Dialog
      fullScreen={fullScreen}
      open={tripDialogOpen}
      onClose={close}
      aria-labelledby='trip-dlg-title'
    >
      <DialogTitle id='trip-dlg-title'>
        {trip?.title || t('trip.titleFallback')}
      </DialogTitle>
      <DialogContent>
        {loading
          ? (
            <Stack direction='row' spacing={1.5} sx={{ alignItems: 'center', py: 2 }}>
              <CircularProgress size={20} />
              <Typography variant='body2'>{t('trip.loading')}</Typography>
            </Stack>
            )
          : error || !trip
            ? (
              <Typography role='alert' variant='body2' sx={{ py: 1 }}>
                {t('trip.error')}
              </Typography>
              )
            : (
              <TableContainer sx={{ mb: 0 }}>
                <Table aria-label={t('trip.titleFallback')}>
                  <TableBody>
                    <TableRow>
                      <TableCell component='th' scope='row' variant='head'>
                        {t('trip.from')}
                      </TableCell>
                      <TableCell>
                        {renderStopValue(trip.originStopId, trip.originStopName)}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component='th' scope='row' variant='head'>
                        {t('trip.to')}
                      </TableCell>
                      <TableCell>
                        {renderStopValue(trip.destinationStopId, trip.destinationStopName)}
                      </TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component='th' scope='row' variant='head'>
                        {t('trip.distance')}
                      </TableCell>
                      <TableCell>{trip.distanceInMiles}</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell component='th' scope='row' variant='head'>
                        {t('trip.estimatedTime')}
                      </TableCell>
                      <TableCell>{trip.estimatedDuration}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
              )}
      </DialogContent>
      <DialogActions>
        <Button onClick={close} color='secondary' endIcon={<CancelIcon />}>
          {t('trip.close')}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default TripDetails
