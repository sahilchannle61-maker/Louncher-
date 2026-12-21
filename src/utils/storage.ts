import {
  DEFAULT_APPS,
  DEFAULT_CATEGORIES,
  DEFAULT_INPUTS,
  DEFAULT_PREFERENCES,
  DEFAULT_STARTUP_TESTS,
} from '../data/defaults';
import {
  CustomCategory,
  PersistedLauncherState,
  StartupTestScenario,
  TvApp,
  TvInputSource,
} from '../types';

const STORAGE_KEY = 'nexus_tv_launcher_state_v1';
const CURRENT_SCHEMA_VERSION = 2;

function createFreshState(): PersistedLauncherState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    apps: DEFAULT_APPS.map((a) => ({...a})),
    categories: DEFAULT_CATEGORIES.map((c) => ({...c})),
    inputs: DEFAULT_INPUTS.map((i) => ({...i})),
    preferences: {...DEFAULT_PREFERENCES},
    startupTests: DEFAULT_STARTUP_TESTS.map((t) => ({...t})),
    reloadCount: 1,
    lastLoadedAt: new Date().toISOString(),
  };
}

/**
 * Loads saved launcher state safely without ever wiping user wallpapers,
 * app order, custom categories, favourites, hidden apps, inputs, or preferences.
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

    const categories: CustomCategory[] =
      Array.isArray(parsed.categories) && parsed.categories.length > 0
        ? parsed.categories.map((c, idx) => ({
            id: c.id,
            name: c.name,
            order: typeof c.order === 'number' ? c.order : idx,
            isVisible: c.isVisible !== false,
            sortMode: c.sortMode === 'alpha' ? 'alpha' : 'custom',
          }))
        : DEFAULT_CATEGORIES.map((c) => ({...c}));

    const apps: TvApp[] =
      Array.isArray(parsed.apps) && parsed.apps.length > 0
        ? parsed.apps.map((a) => ({...a, isLocked: Boolean(a.isLocked)}))
        : DEFAULT_APPS.map((a) => ({...a}));

    const inputs: TvInputSource[] =
      Array.isArray(parsed.inputs) && parsed.inputs.length > 0
        ? parsed.inputs
        : DEFAULT_INPUTS.map((i) => ({...i}));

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
      inputs,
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

export function exportLauncherBackup(state: PersistedLauncherState): void {
  const json = JSON.stringify(state, null, 2);
  const blob = new Blob([json], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `nexus-tv-backup-${stamp}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseLauncherBackup(raw: string): PersistedLauncherState | null {
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedLauncherState>;
    if (!parsed || !Array.isArray(parsed.apps) || !Array.isArray(parsed.categories)) {
      return null;
    }
    return {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      apps: parsed.apps,
      categories: parsed.categories.map((c, idx) => ({
        id: c.id,
        name: c.name,
        order: typeof c.order === 'number' ? c.order : idx,
        isVisible: c.isVisible !== false,
        sortMode: c.sortMode === 'alpha' ? 'alpha' : 'custom',
      })),
      inputs:
        Array.isArray(parsed.inputs) && parsed.inputs.length > 0
          ? parsed.inputs
          : DEFAULT_INPUTS.map((i) => ({...i})),
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...(parsed.preferences ?? {}),
      },
      startupTests: Array.isArray(parsed.startupTests)
        ? parsed.startupTests
        : DEFAULT_STARTUP_TESTS.map((t) => ({...t})),
      reloadCount: typeof parsed.reloadCount === 'number' ? parsed.reloadCount : 1,
      lastLoadedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}
