package com.cleanlauncher.tv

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
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.ByteArrayOutputStream
import java.util.concurrent.Executors

class TvLauncherModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private val executor = Executors.newSingleThreadExecutor()

  override fun getName(): String = "TvLauncher"

  override fun invalidate() {
    executor.shutdownNow()
    super.invalidate()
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

            val bannerDrawable = try {
              info.activityInfo.loadBanner(pm) ?: info.activityInfo.applicationInfo.loadBanner(pm)
            } catch (_: Exception) {
              null
            }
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
                drawableToBase64(iconDrawable, 128, 128)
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
  fun sendMediaKey(action: String, promise: Promise) {
    try {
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
