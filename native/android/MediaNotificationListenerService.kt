package com.cleanlauncher.tv

import android.service.notification.NotificationListenerService

class MediaNotificationListenerService : NotificationListenerService() {
  override fun onListenerConnected() {
    super.onListenerConnected()
    MediaSessionTracker.refresh(applicationContext)
  }

  override fun onListenerDisconnected() {
    super.onListenerDisconnected()
    MediaSessionTracker.refresh(applicationContext)
  }
}
