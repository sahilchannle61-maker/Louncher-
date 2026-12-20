export type AppRoute = 'home' | 'setup' | 'tests' | 'blueprint' | 'wallpaper';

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
  icon: AppIconKey;
  surfaceTint: string;
  accentLine: string;
  version: string;
}

export interface CustomCategory {
  id: string;
  name: string;
  order: number;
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
  clockFormat: '12h' | '24h';
  wallpaperDimness: number; // 0.35 to 0.85
  tileDensity: 'standard' | 'compact';
  showAppLabels: boolean;
  smoothFocusMotion: boolean;
  selectedCategoryId: string; // 'favorites' | 'all' | CustomCategory.id
  setupStepCompleted: boolean;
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
