import React from 'react'

import { Link, useLocation } from 'react-router-dom'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import { t } from './locales'

const FOOTER_LINKS = [
  {
    to: '/',
    labelKey: 'footer.home',
    titleKey: 'footer.homeTitle',
    hideOnHome: true
  },
  {
    to: '/accessibility',
    labelKey: 'footer.accessibility',
    titleKey: 'footer.accessibilityTitle'
  },
  {
    to: '/api',
    labelKey: 'footer.api',
    titleKey: 'footer.apiTitle'
  },
  {
    to: '/data',
    labelKey: 'footer.data',
    titleKey: 'footer.dataTitle'
  },
  {
    to: '/privacy',
    labelKey: 'footer.privacy',
    titleKey: 'footer.privacyTitle'
  }
]

/**
 * Integrated page footer with navigation links to supporting pages separated by bullet points.
 * Renders as a compact floating bar when `compact` is true (e.g., at the bottom of the full-screen map).
 *
 * @param {Object} [props] - Component props.
 * @param {boolean} [props.compact=false] - Render compact pill layout for the map overlay.
 * @returns {JSX.Element} Footer component.
 */
const Footer = ({ compact = false }) => {
  const location = useLocation()
  const isHome = location.pathname === '/'
  const visibleLinks = FOOTER_LINKS.filter(item => !(isHome && item.hideOnHome))

  const linksRow = (
    <Stack
      direction='row'
      spacing={1}
      useFlexGap
      sx={{
        justifyContent: 'center',
        alignItems: 'center',
        flexWrap: compact ? 'nowrap' : 'wrap'
      }}
    >
      {visibleLinks.map((item, idx) => (
        <React.Fragment key={item.to}>
          {idx > 0 && (
            <Typography
              component='span'
              aria-hidden='true'
              sx={{
                color: 'primary.main',
                fontWeight: 800,
                fontSize: '1.1rem',
                userSelect: 'none'
              }}
            >
              •
            </Typography>
          )}
          <Button
            component={Link}
            to={item.to}
            variant='text'
            title={t(item.titleKey)}
            sx={{
              fontSize: '1rem',
              fontWeight: 800,
              px: 1.25,
              py: 0.5,
              minWidth: 0,
              whiteSpace: 'nowrap'
            }}
          >
            {t(item.labelKey)}
          </Button>
        </React.Fragment>
      ))}
    </Stack>
  )

  if (compact) {
    return (
      <Box
        component='nav'
        aria-label={t('footer.navLabel')}
        sx={theme => ({
          position: 'absolute',
          bottom: 12,
          left: { xs: '50%', md: 'calc(50% + 205px)' },
          transform: 'translateX(-50%)',
          zIndex: 5,
          px: 1.25,
          py: 0.25,
          borderRadius: 1,
          ...theme.custom.mapTopBar
        })}
      >
        {linksRow}
      </Box>
    )
  }

  return (
    <Box
      component='footer'
      sx={{
        py: 2,
        mt: 'auto'
      }}
    >
      <Container maxWidth='xl'>{linksRow}</Container>
    </Box>
  )
}

export default Footer
