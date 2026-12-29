package com.cleanlauncher.tv

import android.app.Activity
import android.app.role.RoleManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import android.util.Base64
import android.view.KeyEvent
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.Executors

class TvLauncherModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext), ActivityEventListener {

  companion object {
    private const val REQUEST_CODE_ROLE_HOME = 1001
    private const val REQUEST_CODE_PICK_IMAGE = 1002
  }

  private val executor = Executors.newSingleThreadExecutor()
  private var pendingImagePickerPromise: Promise? = null

  init {
    reactContext.addActivityEventListener(this)
  }

  override fun getName(): String = "TvLauncher"

  override fun invalidate() {
    MediaSessionTracker.stop()
    reactApplicationContext.removeActivityEventListener(this)
    executor.shutdownNow()
    super.invalidate()
  }

  @ReactMethod
  fun addListener(eventName: String) {
    // Required for NativeEventEmitter compatibility
  }

  @ReactMethod
  fun removeListeners(count: Int) {
    // Required for NativeEventEmitter compatibility
  }

  override fun onNewIntent(intent: Intent) {
    // No-op
  }

  override fun onActivityResult(
    activity: Activity,
    requestCode: Int,
    resultCode: Int,
    data: Intent?
  ) {
    if (requestCode != REQUEST_CODE_PICK_IMAGE) return

    val promise = pendingImagePickerPromise ?: return
    pendingImagePickerPromise = null

    val uri = data?.data
    if (resultCode != Activity.RESULT_OK || uri == null) {
      promise.resolve(null)
      return
    }

    executor.execute {
      try {
        val context = reactApplicationContext
        val filesDir = context.filesDir
        filesDir.listFiles { file ->
          file.name.startsWith("tv_wallpaper_") && file.name.endsWith(".jpg")
        }?.forEach { it.delete() }

        val destFile = File(filesDir, "tv_wallpaper_${System.currentTimeMillis()}.jpg")
        context.contentResolver.openInputStream(uri)?.use { input ->
          FileOutputStream(destFile).use { output ->
            input.copyTo(output)
          }
        } ?: run {
          promise.resolve(null)
          return@execute
        }

        promise.resolve("file://${destFile.absolutePath}")
      } catch (e: Exception) {
        promise.reject(
          "IMAGE_PICK_ERROR",
          e.localizedMessage ?: "Failed to save selected background image",
          e
        )
      }
    }
  }

  @ReactMethod
  fun getInstalledApps(promise: Promise) {
    executor.execute {
      try {
        val context = reactApplicationContext
        val pm = context.packageManager
        val selfPkg = context.packageName

        val leanbackIntent = Intent(Intent.ACTION_MAIN).apply {
          addCategory(Intent.CATEGORY_LEANBACK_LAUNCHER)
        }
        val launcherIntent = Intent(Intent.ACTION_MAIN).apply {
          addCategory(Intent.CATEGORY_LAUNCHER)
        }

        val leanbackApps = pm.queryIntentActivities(leanbackIntent, 0)
        val launcherApps = pm.queryIntentActivities(launcherIntent, 0)

        val leanbackPackages = leanbackApps.mapTo(HashSet()) { it.activityInfo.packageName }
        val appMap = LinkedHashMap<String, android.content.pm.ResolveInfo>()

        for (info in leanbackApps) {
          val pkg = info.activityInfo.packageName
          if (pkg != selfPkg && !appMap.containsKey(pkg)) {
            appMap[pkg] = info
          }
        }
        for (info in launcherApps) {
          val pkg = info.activityInfo.packageName
          if (pkg != selfPkg && !appMap.containsKey(pkg)) {
            appMap[pkg] = info
          }
        }

        val records = appMap.values
          .map { info ->
            val pkg = info.activityInfo.packageName
            val label = try {
              info.loadLabel(pm).toString().trim().ifEmpty { pkg }
            } catch (_: Exception) {
              pkg
            }
            val category = resolveCategory(info.activityInfo.applicationInfo)
            val isTvApp = leanbackPackages.contains(pkg)

            val bannerDrawable = resolveBannerDrawable(pm, info, pkg)
            val iconDrawable = try {
              info.loadIcon(pm)
            } catch (_: Exception) {
              null
            }

            Triple(
              Pair(pkg, label),
              Pair(category, isTvApp),
              Pair(
                drawableToBase64(bannerDrawable, 320, 180),
                drawableToBase64(iconDrawable, 192, 192)
              )
            )
          }
          .sortedBy { it.first.second.lowercase() }

        val result = Arguments.createArray()
        for ((identity, meta, images) in records) {
          val item = Arguments.createMap().apply {
            putString("packageName", identity.first)
            putString("name", identity.second)
            putString("category", meta.first)
            putBoolean("isTvApp", meta.second)
            if (images.first != null) {
              putString("banner", images.first)
            }
            if (images.second != null) {
              putString("icon", images.second)
            }
          }
          result.pushMap(item)
        }

        promise.resolve(result)
      } catch (e: Exception) {
        promise.reject("GET_INSTALLED_APPS_ERROR", e.localizedMessage ?: "Failed to list apps", e)
      }
    }
  }

  @ReactMethod
  fun launchApp(packageName: String, promise: Promise) {
    try {
      val pm = reactApplicationContext.packageManager
      val intent =
        pm.getLeanbackLaunchIntentForPackage(packageName)
          ?: pm.getLaunchIntentForPackage(packageName)

      if (intent == null) {
        promise.reject("APP_NOT_FOUND", "No launchable intent found for $packageName")
        return
      }

      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      reactApplicationContext.startActivity(intent)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("LAUNCH_APP_ERROR", e.localizedMessage ?: "Failed to launch app", e)
    }
  }

  @ReactMethod
  fun openAppSettings(packageName: String) {
    try {
      val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS).apply {
        data = Uri.parse("package:$packageName")
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      reactApplicationContext.startActivity(intent)
    } catch (_: Exception) {
      // Ignored if unavailable on device
    }
  }

  @ReactMethod
  fun openSystemSettings() {
    try {
      val intent = Intent(Settings.ACTION_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      reactApplicationContext.startActivity(intent)
    } catch (_: Exception) {
      // Ignored if unavailable on device
    }
  }

  @ReactMethod
  fun pickBackgroundImage(promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "No active Activity available to open image picker")
      return
    }

    pendingImagePickerPromise?.resolve(null)
    pendingImagePickerPromise = promise

    val openDocIntent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
      addCategory(Intent.CATEGORY_OPENABLE)
      type = "image/*"
    }

    try {
      activity.startActivityForResult(openDocIntent, REQUEST_CODE_PICK_IMAGE)
    } catch (_: Exception) {
      try {
        val getContentIntent = Intent(Intent.ACTION_GET_CONTENT).apply {
          addCategory(Intent.CATEGORY_OPENABLE)
          type = "image/*"
        }
        activity.startActivityForResult(getContentIntent, REQUEST_CODE_PICK_IMAGE)
      } catch (e: Exception) {
        pendingImagePickerPromise = null
        promise.reject(
          "IMAGE_PICKER_UNAVAILABLE",
          e.localizedMessage ?: "No file picker is available on this device",
          e
        )
      }
    }
  }

  @ReactMethod
  fun isDefaultLauncher(promise: Promise) {
    try {
      promise.resolve(isCurrentlyDefaultLauncher())
    } catch (e: Exception) {
      promise.reject("DEFAULT_CHECK_ERROR", e.localizedMessage ?: "Failed to check default launcher", e)
    }
  }

  @ReactMethod
  fun requestDefaultLauncher(promise: Promise) {
    try {
      if (isCurrentlyDefaultLauncher()) {
        promise.resolve("already_default")
        return
      }

      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        val roleManager = reactApplicationContext.getSystemService(RoleManager::class.java)
        val activity = reactApplicationContext.currentActivity
        if (
          roleManager != null &&
          roleManager.isRoleAvailable(RoleManager.ROLE_HOME) &&
          !roleManager.isRoleHeld(RoleManager.ROLE_HOME) &&
          activity != null
        ) {
          activity.startActivityForResult(
            roleManager.createRequestRoleIntent(RoleManager.ROLE_HOME),
            REQUEST_CODE_ROLE_HOME
          )
          promise.resolve("role_dialog")
          return
        }
      }

      val fallbacks = mutableListOf<Pair<String, Intent>>(
        "home_settings" to Intent(Settings.ACTION_HOME_SETTINGS)
      )
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
        fallbacks.add("default_apps_settings" to Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS))
      }
      val homeIntent = Intent(Intent.ACTION_MAIN).apply {
        addCategory(Intent.CATEGORY_HOME)
      }
      fallbacks.add("chooser" to Intent.createChooser(homeIntent, "Select Home Screen"))
      fallbacks.add("system_settings" to Intent(Settings.ACTION_SETTINGS))

      for ((source, intent) in fallbacks) {
        try {
          intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          reactApplicationContext.startActivity(intent)
          promise.resolve(source)
          return
        } catch (_: Exception) {
          // Try next fallback
        }
      }

      promise.reject("DEFAULT_LAUNCHER_ERROR", "No system default Home screen prompt is available")
    } catch (e: Exception) {
      promise.reject("DEFAULT_LAUNCHER_ERROR", e.localizedMessage ?: "Failed to request default launcher", e)
    }
  }

  private fun isCurrentlyDefaultLauncher(): Boolean {
    val context = reactApplicationContext
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      val roleManager = context.getSystemService(RoleManager::class.java)
      if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_HOME)) {
        return roleManager.isRoleHeld(RoleManager.ROLE_HOME)
      }
    }

    val intent = Intent(Intent.ACTION_MAIN).apply {
      addCategory(Intent.CATEGORY_HOME)
    }
    val resolved = context.packageManager.resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY)
    return resolved?.activityInfo?.packageName == context.packageName
  }

  @ReactMethod
  fun hasMediaListenerAccess(promise: Promise) {
    try {
      promise.resolve(MediaSessionTracker.hasNotificationAccess(reactApplicationContext))
    } catch (e: Exception) {
      promise.reject("MEDIA_ACCESS_ERROR", e.localizedMessage ?: "Failed to check access", e)
    }
  }

  @ReactMethod
  fun openNotificationListenerSettings(promise: Promise) {
    val intents = listOf(
      Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS),
      Intent(Settings.ACTION_SETTINGS)
    )
    for (intent in intents) {
      try {
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        reactApplicationContext.startActivity(intent)
        promise.resolve(true)
        return
      } catch (_: Exception) {
        // Try next fallback
      }
    }
    promise.resolve(false)
  }

  @ReactMethod
  fun getNowPlaying(promise: Promise) {
    try {
      promise.resolve(MediaSessionTracker.getCurrentSnapshot(reactApplicationContext).toWritableMap())
    } catch (e: Exception) {
      promise.reject("NOW_PLAYING_ERROR", e.localizedMessage ?: "Failed to read media", e)
    }
  }

  @ReactMethod
  fun startMediaSessionTracking() {
    MediaSessionTracker.start(reactApplicationContext) { snapshot ->
      try {
        reactApplicationContext
          .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
          .emit("mediaSessionChanged", snapshot.toWritableMap())
      } catch (_: Exception) {
        // Ignore if JS bridge is tearing down
      }
    }
  }

  @ReactMethod
  fun stopMediaSessionTracking() {
    MediaSessionTracker.stop()
  }

  @ReactMethod
  fun sendMediaKey(action: String, promise: Promise) {
    try {
      if (MediaSessionTracker.controlMedia(reactApplicationContext, action)) {
        promise.resolve(true)
        return
      }

      val keyCode = when (action.uppercase()) {
        "PLAY_PAUSE" -> KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE
        "NEXT" -> KeyEvent.KEYCODE_MEDIA_NEXT
        "PREVIOUS" -> KeyEvent.KEYCODE_MEDIA_PREVIOUS
        "STOP" -> KeyEvent.KEYCODE_MEDIA_STOP
        else -> {
          promise.reject("INVALID_MEDIA_KEY", "Unsupported media action: $action")
          return
        }
      }

      val audioManager =
        reactApplicationContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
      val eventTime = SystemClock.uptimeMillis()

      audioManager.dispatchMediaKeyEvent(
        KeyEvent(eventTime, eventTime, KeyEvent.ACTION_DOWN, keyCode, 0)
      )
      audioManager.dispatchMediaKeyEvent(
        KeyEvent(eventTime, eventTime + 20, KeyEvent.ACTION_UP, keyCode, 0)
      )

      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("MEDIA_KEY_ERROR", e.localizedMessage ?: "Failed to send media key", e)
    }
  }

  @ReactMethod
  fun adjustVolume(direction: String, promise: Promise) {
    try {
      val audioManager =
        reactApplicationContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager

      val adjustFlag = when (direction.uppercase()) {
        "UP" -> AudioManager.ADJUST_RAISE
        "DOWN" -> AudioManager.ADJUST_LOWER
        "MUTE" ->
          if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            AudioManager.ADJUST_TOGGLE_MUTE
          } else {
            AudioManager.ADJUST_SAME
          }
        else -> AudioManager.ADJUST_SAME
      }

      audioManager.adjustStreamVolume(
        AudioManager.STREAM_MUSIC,
        adjustFlag,
        AudioManager.FLAG_SHOW_UI
      )

      promise.resolve(buildVolumeMap(audioManager))
    } catch (e: Exception) {
      promise.reject("VOLUME_ERROR", e.localizedMessage ?: "Failed to adjust volume", e)
    }
  }

  @ReactMethod
  fun getVolumeState(promise: Promise) {
    try {
      val audioManager =
        reactApplicationContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
      promise.resolve(buildVolumeMap(audioManager))
    } catch (e: Exception) {
      promise.reject("VOLUME_STATE_ERROR", e.localizedMessage ?: "Failed to read volume state", e)
    }
  }

  private fun buildVolumeMap(audioManager: AudioManager) = Arguments.createMap().apply {
    val volume = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC)
    val maxVolume = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC)
    val isMuted = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
      audioManager.isStreamMute(AudioManager.STREAM_MUSIC)
    } else {
      volume == 0
    }
    putInt("volume", volume)
    putInt("maxVolume", maxVolume.coerceAtLeast(1))
    putBoolean("isMuted", isMuted)
  }

  private fun resolveCategory(appInfo: ApplicationInfo): String {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      return when (appInfo.category) {
        ApplicationInfo.CATEGORY_VIDEO -> "video"
        ApplicationInfo.CATEGORY_AUDIO -> "music"
        ApplicationInfo.CATEGORY_GAME -> "game"
        else -> "apps"
      }
    }
    return "apps"
  }

  private fun resolveBannerDrawable(
    pm: PackageManager,
    info: android.content.pm.ResolveInfo,
    pkg: String
  ): Drawable? {
    val activityBanner = try {
      pm.getActivityBanner(ComponentName(pkg, info.activityInfo.name))
    } catch (_: Exception) {
      null
    }
    if (activityBanner != null) return activityBanner

    val loadedActivityBanner = try {
      info.activityInfo.loadBanner(pm)
    } catch (_: Exception) {
      null
    }
    if (loadedActivityBanner != null) return loadedActivityBanner

    val appBanner = try {
      pm.getApplicationBanner(pkg)
    } catch (_: Exception) {
      null
    }
    if (appBanner != null) return appBanner

    val loadedAppBanner = try {
      info.activityInfo.applicationInfo.loadBanner(pm)
    } catch (_: Exception) {
      null
    }
    if (loadedAppBanner != null) return loadedAppBanner

    val activityLogo = try {
      info.activityInfo.loadLogo(pm)
    } catch (_: Exception) {
      null
    }
    if (activityLogo != null && activityLogo.intrinsicWidth > activityLogo.intrinsicHeight) {
      return activityLogo
    }

    val appLogo = try {
      info.activityInfo.applicationInfo.loadLogo(pm)
    } catch (_: Exception) {
      null
    }
    if (appLogo != null && appLogo.intrinsicWidth > appLogo.intrinsicHeight) {
      return appLogo
    }

    return null
  }

  private fun drawableToBase64(drawable: Drawable?, maxWidth: Int, maxHeight: Int): String? {
    if (drawable == null) return null
    return try {
      val intrinsicWidth = drawable.intrinsicWidth.takeIf { it > 0 } ?: maxWidth
      val intrinsicHeight = drawable.intrinsicHeight.takeIf { it > 0 } ?: maxHeight

      val scale = minOf(
        maxWidth.toFloat() / intrinsicWidth.toFloat(),
        maxHeight.toFloat() / intrinsicHeight.toFloat(),
        1f
      )
      val width = (intrinsicWidth * scale).toInt().coerceAtLeast(1)
      val height = (intrinsicHeight * scale).toInt().coerceAtLeast(1)

      val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
      val canvas = Canvas(bitmap)
      drawable.setBounds(0, 0, width, height)
      drawable.draw(canvas)

      val stream = ByteArrayOutputStream()
      bitmap.compress(Bitmap.CompressFormat.PNG, 90, stream)
      val encoded = Base64.encodeToString(stream.toByteArray(), Base64.NO_WRAP)
      bitmap.recycle()
      "data:image/png;base64,$encoded"
    } catch (_: Exception) {
      null
    }
  }
}
