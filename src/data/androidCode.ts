export interface AndroidCodeFile {
  id: string;
  filename: string;
  language: string;
  summary: string;
  code: string;
}

export const ANDROID_CODE_BLUEPRINT: AndroidCodeFile[] = [
  {
    id: 'manifest',
    filename: 'AndroidManifest.xml',
    language: 'xml',
    summary:
      'Registers NEXUS TV as a persistent Android TV HOME launcher with DEFAULT and LEANBACK_LAUNCHER intent filters.',
    code: `<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-feature
        android:name="android.software.leanback"
        android:required="false" />
    <uses-feature
        android:name="android.hardware.touchscreen"
        android:required="false" />

    <application
        android:name=".NexusTvApplication"
        android:allowBackup="true"
        android:directBootAware="true"
        android:label="NEXUS TV"
        android:supportsRtl="true"
        android:theme="@style/Theme.NexusTV">

        <activity
            android:name=".MainActivity"
            android:clearTaskOnLaunch="true"
            android:exported="true"
            android:launchMode="singleTask"
            android:stateNotNeeded="true"
            android:screenOrientation="landscape">

            <!-- Primary HOME launcher intent filter -->
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.HOME" />
                <category android:name="android.intent.category.DEFAULT" />
            </intent-filter>

            <!-- Android TV app drawer / Leanback entry -->
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LEANBACK_LAUNCHER" />
            </intent-filter>
        </activity>

    </application>
</manifest>`,
  },
  {
    id: 'datastore',
    filename: 'PreferencesDataStore.kt',
    language: 'kotlin',
    summary:
      'Persists wallpapers, clock format, dimness, tile density, and setup state across restarts and APK updates.',
    code: `package com.nexustv.launcher.data

import android.content.Context
import androidx.datastore.preferences.core.*
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.catch
import kotlinx.coroutines.flow.map
import java.io.IOException

private val Context.launcherDataStore by preferencesDataStore(name = "nexus_tv_prefs")

object LauncherPrefKeys {
    val WALLPAPER_ID = stringPreferencesKey("wallpaper_id")
    val CLOCK_FORMAT = stringPreferencesKey("clock_format")
    val WALLPAPER_DIMNESS = floatPreferencesKey("wallpaper_dimness")
    val TILE_DENSITY = stringPreferencesKey("tile_density")
    val SHOW_LABELS = booleanPreferencesKey("show_app_labels")
    val SELECTED_CATEGORY = stringPreferencesKey("selected_category_id")
    val SETUP_COMPLETED = booleanPreferencesKey("setup_step_completed")
}

data class LauncherPrefs(
    val wallpaperId: String = "alpine-dusk",
    val clockFormat: String = "24h",
    val wallpaperDimness: Float = 0.56f,
    val tileDensity: String = "standard",
    val showAppLabels: Boolean = true,
    val selectedCategoryId: String = "favorites",
    val setupCompleted: Boolean = false
)

class PreferencesRepository(private val context: Context) {
    val prefsFlow: Flow<LauncherPrefs> = context.launcherDataStore.data
        .catch { exception ->
            if (exception is IOException) emit(emptyPreferences()) else throw exception
        }
        .map { p ->
            LauncherPrefs(
                wallpaperId = p[LauncherPrefKeys.WALLPAPER_ID] ?: "alpine-dusk",
                clockFormat = p[LauncherPrefKeys.CLOCK_FORMAT] ?: "24h",
                wallpaperDimness = p[LauncherPrefKeys.WALLPAPER_DIMNESS] ?: 0.56f,
                tileDensity = p[LauncherPrefKeys.TILE_DENSITY] ?: "standard",
                showAppLabels = p[LauncherPrefKeys.SHOW_LABELS] ?: true,
                selectedCategoryId = p[LauncherPrefKeys.SELECTED_CATEGORY] ?: "favorites",
                setupCompleted = p[LauncherPrefKeys.SETUP_COMPLETED] ?: false
            )
        }

    suspend fun setWallpaper(wallpaperId: String) {
        context.launcherDataStore.edit { it[LauncherPrefKeys.WALLPAPER_ID] = wallpaperId }
    }

    suspend fun setClockFormat(format: String) {
        context.launcherDataStore.edit { it[LauncherPrefKeys.CLOCK_FORMAT] = format }
    }
}`,
  },
  {
    id: 'room',
    filename: 'LauncherDatabase.kt',
    language: 'kotlin',
    summary:
      'Room schema storing exact app order, custom categories, favourites, and hidden flags with non-destructive migrations.',
    code: `package com.nexustv.launcher.data.db

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Entity(tableName = "custom_categories")
data class CategoryEntity(
    @PrimaryKey val id: String,
    val name: String,
    val sortOrder: Int
)

@Entity(tableName = "launcher_apps")
data class AppEntryEntity(
    @PrimaryKey val packageName: String,
    val label: String,
    val categoryId: String,
    val sortOrder: Int,
    val isFavorite: Boolean,
    val isHidden: Boolean
)

@Dao
interface LauncherDao {
    @Query("SELECT * FROM custom_categories ORDER BY sortOrder ASC")
    fun observeCategories(): Flow<List<CategoryEntity>>

    @Query("SELECT * FROM launcher_apps ORDER BY sortOrder ASC")
    fun observeApps(): Flow<List<AppEntryEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertApps(apps: List<AppEntryEntity>)

    @Query("UPDATE launcher_apps SET isFavorite = :favorite WHERE packageName = :pkg")
    suspend fun setFavorite(pkg: String, favorite: Boolean)

    @Query("UPDATE launcher_apps SET isHidden = :hidden WHERE packageName = :pkg")
    suspend fun setHidden(pkg: String, hidden: Boolean)

    @Query("UPDATE launcher_apps SET sortOrder = :order WHERE packageName = :pkg")
    suspend fun updateOrder(pkg: String, order: Int)
}

@Database(
    entities = [CategoryEntity::class, AppEntryEntity::class],
    version = 1,
    exportSchema = true
)
abstract class LauncherDatabase : RoomDatabase() {
    abstract fun launcherDao(): LauncherDao
    // Never enable fallbackToDestructiveMigration() — preserve user layout across updates.
}`,
  },
  {
    id: 'default-home',
    filename: 'DefaultHomeManager.kt',
    language: 'kotlin',
    summary:
      'Checks default HOME ownership honestly and launches the official Android Home chooser without switching to the stock launcher.',
    code: `package com.nexustv.launcher.system

import android.app.role.RoleManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings

class DefaultHomeManager(private val context: Context) {

    fun isDefaultLauncher(): Boolean {
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
        val resolved = context.packageManager.resolveActivity(
            intent,
            PackageManager.MATCH_DEFAULT_ONLY
        )
        return resolved?.activityInfo?.packageName == context.packageName
    }

    fun createHomeSelectionIntent(): Intent {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = context.getSystemService(RoleManager::class.java)
            if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_HOME)) {
                return roleManager.createRequestRoleIntent(RoleManager.ROLE_HOME)
            }
        }
        return Intent(Settings.ACTION_HOME_SETTINGS)
    }

    fun openHomeSettingsSafely(): Boolean {
        return try {
            val intent = Intent(Settings.ACTION_HOME_SETTINGS)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
            true
        } catch (_: Exception) {
            false
        }
    }
}`,
  },
  {
    id: 'shortcuts',
    filename: 'SystemShortcuts.kt',
    language: 'kotlin',
    summary:
      'Official public Android Settings intents for the Quick Shortcut Control Center with explicit handling for restricted power actions.',
    code: `package com.nexustv.launcher.system

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.provider.Settings

object SystemShortcuts {

    private val settingsMap = mapOf(
        "wifi" to Settings.ACTION_WIFI_SETTINGS,
        "bluetooth" to Settings.ACTION_BLUETOOTH_SETTINGS,
        "display" to Settings.ACTION_DISPLAY_SETTINGS,
        "sound" to Settings.ACTION_SOUND_SETTINGS,
        "storage" to Settings.ACTION_INTERNAL_STORAGE_SETTINGS,
        "device_info" to Settings.ACTION_DEVICE_INFO_SETTINGS,
        "apps" to Settings.ACTION_MANAGE_ALL_APPLICATIONS_SETTINGS,
        "date_time" to Settings.ACTION_DATE_SETTINGS,
    )

    fun launchSettings(context: Context, key: String): Boolean {
        val action = settingsMap[key] ?: return false
        return launchIntent(context, Intent(action))
            || launchIntent(context, Intent(Settings.ACTION_SETTINGS))
    }

    // Restricted power actions are NEVER silently faked or forced.
    fun openScreensaverFallback(context: Context): Boolean {
        return launchIntent(context, Intent(Settings.ACTION_DREAM_SETTINGS))
    }

    private fun launchIntent(context: Context, intent: Intent): Boolean {
        return try {
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(intent)
            true
        } catch (_: ActivityNotFoundException) {
            false
        }
    }
}`,
  },
];
