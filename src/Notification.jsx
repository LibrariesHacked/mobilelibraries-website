import React from 'react'

import IconButton from '@mui/material/IconButton'
import Snackbar from '@mui/material/Snackbar'

import CloseIcon from '@mui/icons-material/CloseRounded'

import { useViewStateValue } from './context/viewState'
import { t } from './locales'

/**
 * Global snackbar notification banner for displaying user feedback messages.
 * @returns {JSX.Element} Notification snackbar component.
 */
const Notification = () => {
  const [{ notificationOpen, notificationMessage }, dispatchView] =
    useViewStateValue()

  const handleClose = () => {
    dispatchView({ type: 'SetNotification', notificationOpen: false })
  }

  return (
    <Snackbar
      anchorOrigin={{
        vertical: 'bottom',
        horizontal: 'left'
      }}
      open={notificationOpen}
      autoHideDuration={3000}
      onClose={handleClose}
      slotProps={{
        content: {
          'aria-describedby': 'message-id'
        }
      }}
      message={<span id='message-id'>{notificationMessage}</span>}
      action={[
        <IconButton
          key='close'
          aria-label={t('notifications.dismiss')}
          onClick={handleClose}
          color='secondary'
          size='large'
        >
          <CloseIcon />
        </IconButton>
      ]}
    />
  )
}

export default Notification
