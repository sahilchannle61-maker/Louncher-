export type AppRoute =
  | 'home'
  | 'live-india'
  | 'free-movies'
  | 'settings'
  | 'setup'
  | 'tests'
  | 'blueprint'
  | 'wallpaper';

export type AppIconKey =
  | 'cinema'
  | 'streams'
  | 'live'
  | 'music'
  | 'gallery'
  | 'browser'
  | 'files'
  | 'games'
  | 'podcast'
  | 'sports'
  | 'news'
  | 'cast'
  | 'weather'
  | 'player';

export interface TvApp {
  id: string;
  name: string;
  subtitle: string;
  packageName: string;
  categoryId: string;
  order: number;
  isFavorite: boolean;
  isHidden: boolean;
  isLocked?: boolean;
  icon: AppIconKey;
  surfaceTint: string;
  accentLine: string;
  version: string;
}

export interface CustomCategory {
  id: string;
  name: string;
  order: number;
  isVisible?: boolean;
  sortMode?: 'custom' | 'alpha';
}

export interface TvInputSource {
  id: string;
  label: string;
  port: string;
  isVisible: boolean;
  isConnectedHint: string;
}

export interface WallpaperOption {
  id: string;
  name: string;
  region: string;
  imageUrl: string;
  fallbackGradient: string;
}

export interface LauncherPreferences {
  wallpaperId: string;
  dynamicWallpaperByTime: boolean;
  clockFormat: '12h' | '24h';
  showClock: boolean;
  wallpaperDimness: number; // 0.35 to 0.85
  tileDensity: 'standard' | 'compact';
  homeLayoutMode: 'showcase' | 'rows';
  cardCornerRadius: number; // 12 to 28 px
  iconTheme: 'tinted' | 'monochrome';
  focusBorderStrength: 'subtle' | 'strong';
  animationSpeed: 'snappy' | 'balanced' | 'reduced';
  showAppLabels: boolean;
  showQuickBar: boolean;
  showInputsRow: boolean;
  showWatchNextRow: boolean;
  showLiveIndiaRow: boolean;
  showFreeMoviesRow: boolean;
  smoothFocusMotion: boolean;
  selectedCategoryId: string; // 'favorites' | 'all' | CustomCategory.id
  setupStepCompleted: boolean;
  autostartTarget: 'none' | 'last-input' | string; // appId or 'none' or 'last-input'
  autostartDelaySeconds: 0 | 3 | 5 | 10;
  idleScreensaverMinutes: 0 | 5 | 10 | 15 | 30;
  parentalPin: string | null; // 4-digit PIN stored locally
  lockSettingsWithPin: boolean;
  lockEditModeWithPin: boolean;
  lastSavedAt: string | null;
}

export type StartupTestStatus = 'untested' | 'pass' | 'fail';

export interface StartupTestScenario {
  id:
    | 'close_reopen'
    | 'normal_restart'
    | 'power_off_on'
    | 'power_interruption'
    | 'app_update';
  title: string;
  procedure: string;
  expectedOutcome: string;
  status: StartupTestStatus;
  notes: string;
  testedAt: string | null;
}

export interface PersistedLauncherState {
  schemaVersion: number;
  apps: TvApp[];
  categories: CustomCategory[];
  inputs: TvInputSource[];
  preferences: LauncherPreferences;
  startupTests: StartupTestScenario[];
  reloadCount: number;
  lastLoadedAt: string;
}

export type ShortcutAccessLevel = 'public-intent' | 'restricted-system';

export interface QuickShortcutItem {
  id: string;
  title: string;
  description: string;
  androidApi: string;
  accessLevel: ShortcutAccessLevel;
  fallbackNote: string;
  category: 'connectivity' | 'system' | 'power';
  simulatedActionLabel: string;
}
