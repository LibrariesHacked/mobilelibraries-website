import React, { useEffect, useState } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import ReactMarkdown from 'markdown-to-jsx'

import Box from '@mui/material/Box'
import Link from '@mui/material/Link'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import { alpha } from '@mui/material/styles'

import ExternalLink from './ExternalLink'

const options = {
  overrides: {
    h1: {
      component: Typography,
      props: {
        gutterBottom: true,
        variant: 'h4',
        sx: { mb: 2 }
      }
    },
    h2: {
      component: Typography,
      props: {
        gutterBottom: true,
        variant: 'h5',
        sx: { mt: 3.5, mb: 1.5, '&:first-of-type': { mt: 0 } }
      }
    },
    h3: {
      component: Typography,
      props: {
        gutterBottom: true,
        variant: 'h6',
        sx: { mt: 2.5, mb: 1 }
      }
    },
    h4: {
      component: Typography,
      props: {
        gutterBottom: true,
        variant: 'subtitle1',
        sx: { mt: 2, mb: 1.5 }
      }
    },
    p: {
      component: Typography,
      props: {
        variant: 'body1',
        sx: { mb: 2, lineHeight: 1.75 }
      }
    },
    a: {
      component: ({ href, children, ...rest }) => {
        const isExternal = Boolean(href && /^https?:\/\//i.test(href))
        const Component = isExternal ? ExternalLink : Link
        return (
          <Component href={href} {...rest}>
            {children}
          </Component>
        )
      }
    },
    ul: {
      component: Box,
      props: {
        component: 'ul',
        sx: { mt: 0, mb: 2.25, pl: 3 }
      }
    },
    ol: {
      component: Box,
      props: {
        component: 'ol',
        sx: { mt: 0, mb: 2.25, pl: 3 }
      }
    },
    li: {
      component: ({ ...props }) => (
        <Box component='li' sx={{ mb: 0.75 }}>
          <Typography component='span' variant='body1' sx={{ lineHeight: 1.7 }} {...props} />
        </Box>
      )
    }
  }
}

/**
 * Fetches and renders a static Markdown document inside a themed Paper card.
 * @param {{ page: string }} props - Component props containing the URL/asset path to the markdown file.
 * @returns {JSX.Element} Rendered markdown page.
 */
const MarkdownPage = props => {
  const { page } = props
  const [pageText, setPageText] = useState('')
  const [pageStatus, setPageStatus] = useState('loading')

  useEffect(() => {
    const controller = new AbortController()

    async function fetchPage () {
      try {
        const pageData = await window.fetch(page, {
          signal: controller.signal
        })
        if (!pageData.ok) {
          setPageStatus('error')
          return
        }

        const content = await pageData.text()
        setPageText(content)
        setPageStatus('loaded')
      } catch {
        if (!controller.signal.aborted) setPageStatus('error')
      }
    }

    setPageText('')
    setPageStatus('loading')
    fetchPage()

    return () => controller.abort()
  }, [page])

  return (
    <Box sx={{ maxWidth: 'md', mx: 'auto' }}>
      <Box
        component='header'
        sx={{
          display: 'flex',
          justifyContent: 'center',
          pt: { xs: 0.5, sm: 1.5 },
          pb: { xs: 2, sm: 3 }
        }}
      >
        <Box
          component={RouterLink}
          to='/'
          title='Return to MobileLibraries map'
          aria-label='MobileLibraries home'
          sx={theme => ({
            display: 'inline-flex',
            borderRadius: 1,
            '&:focus-visible': {
              outline: theme.custom.outlineFocus,
              outlineOffset: 4
            }
          })}
        >
          <Box
            component='img'
            src='/images/mobilelibraries-header.svg'
            alt='MobileLibraries — Opposite the willow tree'
            sx={{
              width: '100%',
              maxWidth: { xs: 240, sm: 300 },
              height: 'auto',
              display: 'block',
              filter: 'brightness(1.021)',
              mixBlendMode: 'multiply'
            }}
          />
        </Box>
      </Box>
      <Paper
        sx={theme => ({
          p: { xs: 2.5, sm: 4, md: 5 },
          borderRadius: 1,
          backgroundColor: alpha(theme.palette.common.white, 0.55)
        })}
      >
        {pageStatus === 'error'
          ? (
            <Typography role='alert' variant='body1'>
              This page couldn't be loaded. Please try again later.
            </Typography>
            )
          : pageStatus === 'loading'
            ? (
              <Typography role='status' variant='body1'>Loading page…</Typography>
              )
            : (
              <ReactMarkdown options={options}>{pageText}</ReactMarkdown>
              )}
      </Paper>
    </Box>
  )
}

const MemoMarkdownPage = React.memo(MarkdownPage)

export default MemoMarkdownPage
