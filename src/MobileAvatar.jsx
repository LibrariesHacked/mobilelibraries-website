import React, { useMemo } from 'react'

import Box from '@mui/material/Box'
import Fab from '@mui/material/Fab'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import { alpha, useTheme } from '@mui/material/styles'

import DirectionBusIcon from '@mui/icons-material/DirectionsBusRounded'

import * as utilsHelper from './helpers/utils'

/**
 * Map marker icon representing a mobile library vehicle, coloured by its local authority.
 * Accepts a stable `onSelect` callback and `mobileId` so `React.memo` avoids unnecessary re-renders.
 *
 * @param {Object} props - Component props.
 * @param {number} props.mobileId - ID of the mobile library vehicle.
 * @param {string} [props.label] - Mobile library name for the accessible marker label.
 * @param {string} [props.statusText=''] - Precomputed status text.
 * @param {import('./models/localAuthorities').LocalAuthority} [props.localAuthority] - Owning local library authority.
 * @param {'small' | 'medium' | 'large'} [props.size='small'] - Marker button size.
 * @param {boolean} [props.selected=false] - Whether this vehicle is currently selected in the tracker.
 * @param {(mobileId: number) => void} [props.onSelect] - Stable callback to open the mobile tracker.
 * @returns {JSX.Element} MobileAvatar element.
 */
const MobileAvatar = props => {
  const {
    mobileId,
    label,
    statusText = '',
    localAuthority,
    size = 'small',
    selected = false,
    onSelect
  } = props
  const theme = useTheme()

  const backgroundColor = useMemo(() => {
    return localAuthority
      ? localAuthority.getRgbaColour(0.9)
      : utilsHelper.hextoRGBA(theme.palette.primary.main, 0.9)
  }, [localAuthority, theme.palette.primary.main])

  const border = selected ? 4 : size === 'small' ? 2 : size === 'medium' ? 3 : 4
  const ariaLabel = [
    label ||
      (localAuthority
        ? `${localAuthority.name} mobile library`
        : 'Mobile library'),
    statusText
  ]
    .filter(Boolean)
    .join(': ')

  const showStatusLabel = Boolean(statusText) && (size !== 'small' || selected)

  return (
    <Box sx={{ position: 'relative', display: 'inline-flex', justifyContent: 'center' }}>
      <Tooltip title={`${ariaLabel} (click to track)`} describeChild>
        <Fab
          size={size}
          aria-label={ariaLabel}
          onClick={e => {
            e.stopPropagation()
            if (onSelect) onSelect(mobileId)
          }}
          style={{
            backgroundColor,
            borderWidth: border,
            borderColor: selected
              ? theme.palette.secondary.main
              : theme.palette.common.white,
            borderStyle: 'solid'
          }}
        >
          <DirectionBusIcon />
        </Fab>
      </Tooltip>
      {showStatusLabel && (
        <Typography
          variant='caption'
          noWrap
          aria-hidden='true'
          sx={{
            position: 'absolute',
            top: '100%',
            left: '50%',
            transform: 'translateX(-50%)',
            mt: 0.5,
            px: 0.9,
            py: 0.2,
            maxWidth: 180,
            borderRadius: 1,
            backgroundColor: alpha(theme.palette.background.paper, 0.94),
            backdropFilter: 'blur(4px)',
            border: selected
              ? `2px solid ${theme.palette.secondary.main}`
              : theme.custom.outline,
            color: theme.palette.text.primary,
            fontSize: '0.72rem',
            fontWeight: 700,
            lineHeight: 1.25,
            pointerEvents: 'none',
            whiteSpace: 'nowrap'
          }}
        >
          {statusText}
        </Typography>
      )}
    </Box>
  )
}

export default React.memo(MobileAvatar)
