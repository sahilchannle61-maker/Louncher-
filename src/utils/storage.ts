import {
  DEFAULT_APPS,
  DEFAULT_CATEGORIES,
  DEFAULT_PREFERENCES,
  DEFAULT_STARTUP_TESTS,
} from '../data/defaults';
import {PersistedLauncherState, StartupTestScenario, TvApp} from '../types';

const STORAGE_KEY = 'nexus_tv_launcher_state_v1';
const CURRENT_SCHEMA_VERSION = 1;

function createFreshState(): PersistedLauncherState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    apps: DEFAULT_APPS.map((a) => ({...a})),
    categories: DEFAULT_CATEGORIES.map((c) => ({...c})),
    preferences: {...DEFAULT_PREFERENCES},
    startupTests: DEFAULT_STARTUP_TESTS.map((t) => ({...t})),
    reloadCount: 1,
    lastLoadedAt: new Date().toISOString(),
  };
}

/**
 * Loads saved launcher state safely without ever wiping user wallpapers,
 * app order, custom categories, favourites, hidden apps, or preferences.
 */
export function loadLauncherState(): PersistedLauncherState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createFreshState();
      saveLauncherState(fresh);
      return fresh;
    }

    const parsed = JSON.parse(raw) as Partial<PersistedLauncherState>;

    // Preserve user categories; fall back only if missing/corrupt array
    const categories =
      Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories
        : DEFAULT_CATEGORIES.map((c) => ({...c}));

    // Merge saved apps non-destructively (keeps exact order, favourites, hidden, category)
    const apps: TvApp[] =
      Array.isArray(parsed.apps) && parsed.apps.length > 0
        ? parsed.apps
        : DEFAULT_APPS.map((a) => ({...a}));

    // Merge startup test scenarios non-destructively
    const savedTestsById = new Map(
      (Array.isArray(parsed.startupTests) ? parsed.startupTests : []).map((t) => [t.id, t]),
    );
    const startupTests: StartupTestScenario[] = DEFAULT_STARTUP_TESTS.map((def) => {
      const saved = savedTestsById.get(def.id);
      if (!saved) return {...def};
      return {
        ...def,
        status:
          saved.status === 'pass' || saved.status === 'fail' ? saved.status : 'untested',
        notes: typeof saved.notes === 'string' ? saved.notes : '',
        testedAt: saved.testedAt ?? null,
      };
    });

    const merged: PersistedLauncherState = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      apps,
      categories,
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...(parsed.preferences ?? {}),
      },
      startupTests,
      reloadCount: (typeof parsed.reloadCount === 'number' ? parsed.reloadCount : 0) + 1,
      lastLoadedAt: new Date().toISOString(),
    };

    saveLauncherState(merged);
    return merged;
  } catch {
    return createFreshState();
  }
}

export function saveLauncherState(state: PersistedLauncherState): void {
  try {
    const payload: PersistedLauncherState = {
      ...state,
      schemaVersion: CURRENT_SCHEMA_VERSION,
      preferences: {
        ...state.preferences,
        lastSavedAt: new Date().toISOString(),
      },
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
