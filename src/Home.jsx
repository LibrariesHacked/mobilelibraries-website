import React, { lazy, Suspense, useState } from 'react'

import Box from '@mui/material/Box'
import Collapse from '@mui/material/Collapse'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import MenuIcon from '@mui/icons-material/MenuRounded'
import RemoveIcon from '@mui/icons-material/RemoveRounded'
import SearchIcon from '@mui/icons-material/SearchRounded'

import Search from './Search'
import Stops from './Stops'
import { t } from './locales'

const MobileMap = lazy(() => import('./MobileMap'))

/**
 * Map-first workspace pairing the stop search and expandable stop list with the
 * interactive mobile library map and live vehicle tracker.
 *
 * @returns {JSX.Element} Home page component.
 */
const Home = () => {
  const [panelCollapsed, setPanelCollapsed] = useState(false)

  return (
    <Box
      sx={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: 0,
        overflow: 'hidden'
      }}
    >
      <Suspense
        fallback={
          <Box
            sx={{
              width: '100%',
              height: '100%',
              backgroundColor: 'background.default'
            }}
          />
        }
      >
        <MobileMap />
      </Suspense>
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none'
        }}
      >
        <Paper
          component='section'
          aria-label='Search and mobile library stops'
          elevation={0}
          sx={theme => ({
            position: 'absolute',
            left: { xs: 12, md: 16 },
            right: { xs: 12, md: 'auto' },
            top: { xs: 52, md: 64 },
            zIndex: 4,
            width: { xs: 'auto', sm: 360, md: 420 },
            height: 'auto',
            maxHeight: { xs: 'min(48dvh, 380px)', md: 'calc(100% - 80px)' },
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            borderRadius: 1,
            px: { xs: 1.5, md: 2 },
            pt: { xs: 0.75, md: 1 },
            pb: panelCollapsed ? { xs: 0.75, md: 1 } : { xs: 1.5, md: 2 },
            backgroundColor: theme.palette.background.paper,
            boxShadow: theme.custom.floatingShadow,
            pointerEvents: 'auto'
          })}
        >
          <Stack
            direction='row'
            sx={{
              alignItems: 'center',
              justifyContent: panelCollapsed ? 'space-between' : 'flex-end',
              flexShrink: 0
            }}
          >
            {panelCollapsed && (
              <Box
                component='button'
                type='button'
                onClick={() => setPanelCollapsed(false)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.75,
                  border: 'none',
                  background: 'transparent',
                  p: 0,
                  cursor: 'pointer',
                  color: 'primary.main'
                }}
              >
                <SearchIcon fontSize='small' />
                <Typography
                  variant='subtitle2'
                  component='span'
                  sx={{ color: 'text.primary', fontWeight: 700 }}
                >
                  {t('panel.expand')}
                </Typography>
              </Box>
            )}
            <IconButton
              size='small'
              aria-label={t(panelCollapsed ? 'panel.expand' : 'panel.collapse')}
              title={t(panelCollapsed ? 'panel.expand' : 'panel.collapse')}
              aria-expanded={!panelCollapsed}
              onClick={() => setPanelCollapsed(prev => !prev)}
              sx={{ p: 0.5 }}
            >
              {panelCollapsed
                ? <MenuIcon fontSize='small' />
                : <RemoveIcon fontSize='small' />}
            </IconButton>
          </Stack>

          <Collapse
            in={!panelCollapsed}
            timeout='auto'
            sx={{
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              '& .MuiCollapse-wrapper': {
                display: 'flex',
                flexDirection: 'column',
                minHeight: 0,
                maxHeight: '100%'
              },
              '& .MuiCollapse-wrapperInner': {
                display: 'flex',
                flexDirection: 'column',
                minHeight: 0,
                maxHeight: '100%'
              }
            }}
          >
            <Search />
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                flex: '0 1 auto',
                minHeight: 0,
                overflow: 'hidden'
              }}
            >
              <Stops />
            </Box>
          </Collapse>
        </Paper>
      </Box>
    </Box>
  )
}

export default Home
