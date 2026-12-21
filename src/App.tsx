/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Search, SlidersHorizontal, X} from 'lucide-react';
import {AndroidCodeView} from './components/AndroidCodeView';
import {DefaultSetupView} from './components/DefaultSetupView';
import {FreeMoviesView} from './components/FreeMoviesView';
import {HomeView} from './components/HomeView';
import {LiveIndiaView} from './components/LiveIndiaView';
import {PinLockModal} from './components/PinLockModal';
import {QuickControlDrawer} from './components/QuickControlDrawer';
import {SettingsView} from './components/SettingsView';
import {StartupTestsView} from './components/StartupTestsView';
import {WallpaperView} from './components/WallpaperView';
import {DEFAULT_STARTUP_TESTS, WALLPAPERS} from './data/defaults';
import {FreeMovieSource, IndiaLiveChannel} from './data/indiaContent';
import {
  AppRoute,
  CustomCategory,
  LauncherPreferences,
  PersistedLauncherState,
  StartupTestScenario,
  StartupTestStatus,
  TvApp,
  TvInputSource,
} from './types';
import {openNativeApp, openNativeExternalUrl} from './utils/androidBridge';
import {loadLauncherState, saveLauncherState} from './utils/storage';
import {moveSpatialFocus} from './utils/tvFocus';

interface PendingPinAction {
  title: string;
  subtitle: string;
  run: () => void;
}

const TOP_NAV: {id: AppRoute; label: string}[] = [
  {id: 'home', label: 'Home'},
  {id: 'live-india', label: 'Live TV'},
  {id: 'free-movies', label: 'Free Movies'},
  {id: 'settings', label: 'Settings'},
  {id: 'setup', label: 'Setup'},
];

const HERO_BACKDROP_BY_ICON: Record<string, string> = {
  cinema: '/src/assets/images/tv_poster_cinema_1797793583303.jpg',
  streams: '/src/assets/images/tv_poster_horizon_1797793584578.jpg',
  music: '/src/assets/images/tv_poster_music_1797793584235.jpg',
  sports: '/src/assets/images/tv_poster_sports_1797793583684.jpg',
  live: '/src/assets/images/wallpaper_nordic_fjord_1797791064124.jpg',
  gallery: '/src/assets/images/wallpaper_alpine_dusk_1797791062667.jpg',
  player: '/src/assets/images/wallpaper_basalt_coast_1797791066408.jpg',
  files: '/src/assets/images/wallpaper_midnight_dunes_1797791064289.jpg',
};

export default function App() {
  const [state, setState] = useState<PersistedLauncherState>(() => loadLauncherState());
  const [route, setRoute] = useState<AppRoute>('home');
  const [controlsOpen, setControlsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [focusedAppId, setFocusedAppId] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [pinPrompt, setPinPrompt] = useState<PendingPinAction | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const shellRef = useRef<HTMLDivElement | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    saveLauncherState(state);
  }, [state]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const visibleApps = useMemo(() => {
    return [...state.apps]
      .sort((a, b) => a.order - b.order)
      .filter((a) => !a.isHidden);
  }, [state.apps]);

  const hiddenApps = useMemo(
    () => state.apps.filter((a) => a.isHidden),
    [state.apps],
  );

  const focusedApp =
    visibleApps.find((a) => a.id === focusedAppId) ??
    visibleApps.find((a) => a.isFavorite) ??
    visibleApps[0] ??
    null;

  // Real physical TV Remote / Keyboard DPAD 2D spatial navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (controlsOpen || pinPrompt) return;

      const target = e.target as HTMLElement | null;
      const isTextInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (e.key === 'Escape' || (e.key === 'Backspace' && !isTextInput)) {
        e.preventDefault();
        if (searchOpen || searchQuery) {
          setSearchOpen(false);
          setSearchQuery('');
        } else if (isEditing) {
          setIsEditing(false);
          notify('Saved layout changes.');
        } else if (route !== 'home') {
          setRoute('home');
        }
        return;
      }

      if (
        (e.key === 'ArrowUp' ||
          e.key === 'ArrowDown' ||
          e.key === 'ArrowLeft' ||
          e.key === 'ArrowRight') &&
        !(isTextInput && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))
      ) {
        if (target?.tagName === 'SELECT') return;
        e.preventDefault();
        moveSpatialFocus(e.key, shellRef.current ?? document);
      } else if (e.key === 'Home') {
        e.preventDefault();
        setRoute('home');
        setIsEditing(false);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [controlsOpen, pinPrompt, isEditing, searchOpen, searchQuery, route, notify]);

  const activeWallpaper = useMemo(() => {
    if (state.preferences.dynamicWallpaperByTime) {
      const h = now.getHours();
      const dynamicId =
        h >= 6 && h < 12
          ? 'misty-cedar'
          : h >= 12 && h < 18
            ? 'alpine-dusk'
            : h >= 18 && h < 21
              ? 'nordic-fjord'
              : 'midnight-dunes';
      return WALLPAPERS.find((w) => w.id === dynamicId) ?? WALLPAPERS[0];
    }
    return WALLPAPERS.find((w) => w.id === state.preferences.wallpaperId) ?? WALLPAPERS[0];
  }, [state.preferences.dynamicWallpaperByTime, state.preferences.wallpaperId, now]);

  const heroImageUrl =
    route === 'home' && focusedApp && HERO_BACKDROP_BY_ICON[focusedApp.icon]
      ? HERO_BACKDROP_BY_ICON[focusedApp.icon]
      : activeWallpaper.imageUrl;

  const passCount = state.startupTests.filter((t) => t.status === 'pass').length;
  const allTestsPassed = passCount === state.startupTests.length;

  const guardWithPin = useCallback(
    (enabled: boolean, title: string, subtitle: string, run: () => void) => {
      if (enabled && state.preferences.parentalPin) {
        setPinPrompt({title, subtitle, run});
        return;
      }
      run();
    },
    [state.preferences.parentalPin],
  );

  const updatePreferences = useCallback((patch: Partial<LauncherPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        ...patch,
      },
    }));
  }, []);

  const handleMoveApp = useCallback((appId: string, direction: -1 | 1) => {
    setState((prev) => {
      const sorted = [...prev.apps].sort((a, b) => a.order - b.order);
      const index = sorted.findIndex((a) => a.id === appId);
      if (index === -1) return prev;
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= sorted.length) return prev;
      const [moved] = sorted.splice(index, 1);
      sorted.splice(targetIndex, 0, moved);
      return {...prev, apps: sorted.map((app, i) => ({...app, order: i}))};
    });
  }, []);

  const handleToggleFavorite = useCallback(
    (appId: string) => {
      setState((prev) => ({
        ...prev,
        apps: prev.apps.map((a) =>
          a.id === appId ? {...a, isFavorite: !a.isFavorite} : a,
        ),
      }));
      notify('Updated favourites.');
    },
    [notify],
  );

  const handleToggleAppLock = useCallback(
    (appId: string) => {
      setState((prev) => {
        const target = prev.apps.find((a) => a.id === appId);
        if (target) {
          notify(target.isLocked ? `Unlocked ${target.name}.` : `Locked ${target.name}.`);
        }
        return {
          ...prev,
          apps: prev.apps.map((a) =>
            a.id === appId ? {...a, isLocked: !a.isLocked} : a,
          ),
        };
      });
    },
    [notify],
  );

  const handleToggleHidden = useCallback(
    (appId: string) => {
      setState((prev) => {
        const target = prev.apps.find((a) => a.id === appId);
        if (target) {
          notify(target.isHidden ? `Restored ${target.name}.` : `Hidden ${target.name}.`);
        }
        return {
          ...prev,
          apps: prev.apps.map((a) =>
            a.id === appId ? {...a, isHidden: !a.isHidden} : a,
          ),
        };
      });
    },
    [notify],
  );

  const handleChangeAppCategory = useCallback(
    (appId: string, categoryId: string) => {
      setState((prev) => ({
        ...prev,
        apps: prev.apps.map((a) => (a.id === appId ? {...a, categoryId} : a)),
      }));
      notify('Updated category.');
    },
    [notify],
  );

  const handleAddCategory = useCallback(
    (name: string) => {
      const slug =
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '') || `cat-${Date.now()}`;
      setState((prev) => {
        const exists = prev.categories.some((c) => c.id === slug);
        const id = exists ? `${slug}-${Date.now().toString(36)}` : slug;
        return {
          ...prev,
          categories: [
            ...prev.categories,
            {id, name, order: prev.categories.length, isVisible: true, sortMode: 'custom'},
          ],
        };
      });
      notify(`Created category "${name}".`);
    },
    [notify],
  );

  const handleUpdateCategory = useCallback(
    (categoryId: string, patch: Partial<CustomCategory>) => {
      setState((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === categoryId ? {...c, ...patch} : c,
        ),
      }));
    },
    [],
  );

  const handleMoveCategory = useCallback((categoryId: string, direction: -1 | 1) => {
    setState((prev) => {
      const sorted = [...prev.categories].sort((a, b) => a.order - b.order);
      const index = sorted.findIndex((c) => c.id === categoryId);
      if (index === -1) return prev;
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= sorted.length) return prev;
      const [moved] = sorted.splice(index, 1);
      sorted.splice(targetIndex, 0, moved);
      return {...prev, categories: sorted.map((c, i) => ({...c, order: i}))};
    });
  }, []);

  const handleDeleteCategory = useCallback(
    (categoryId: string) => {
      setState((prev) => {
        if (prev.categories.length <= 1) return prev;
        const remaining = prev.categories.filter((c) => c.id !== categoryId);
        const fallbackId = remaining[0].id;
        return {
          ...prev,
          categories: remaining,
          apps: prev.apps.map((a) =>
            a.categoryId === categoryId ? {...a, categoryId: fallbackId} : a,
          ),
        };
      });
      notify('Deleted category.');
    },
    [notify],
  );

  const handleUpdateInput = useCallback(
    (inputId: string, patch: Partial<TvInputSource>) => {
      setState((prev) => ({
        ...prev,
        inputs: prev.inputs.map((inp) =>
          inp.id === inputId ? {...inp, ...patch} : inp,
        ),
      }));
    },
    [],
  );

  const handleUpdateTestStatus = useCallback(
    (id: StartupTestScenario['id'], status: StartupTestStatus) => {
      setState((prev) => ({
        ...prev,
        startupTests: prev.startupTests.map((t) =>
          t.id === id
            ? {
                ...t,
                status,
                testedAt: status === 'untested' ? null : new Date().toISOString(),
              }
            : t,
        ),
      }));
    },
    [],
  );

  const handleUpdateTestNotes = useCallback(
    (id: StartupTestScenario['id'], notes: string) => {
      setState((prev) => ({
        ...prev,
        startupTests: prev.startupTests.map((t) => (t.id === id ? {...t, notes} : t)),
      }));
    },
    [],
  );

  const handleResetTests = useCallback(() => {
    setState((prev) => ({
      ...prev,
      startupTests: DEFAULT_STARTUP_TESTS.map((t) => ({...t})),
    }));
    notify('Startup test report reset.');
  }, [notify]);

  const handleSimulateReload = useCallback(() => {
    saveLauncherState(state);
    window.location.reload();
  }, [state]);

  const handleLaunchApp = useCallback(
    (app: TvApp) => {
      guardWithPin(
        Boolean(app.isLocked),
        `Unlock ${app.name}`,
        'Enter 4-digit Parental PIN',
        () => {
          if (openNativeApp(app.packageName)) {
            notify(`Opening ${app.name}`);
          } else {
            notify(`Launching ${app.name} (${app.packageName})`);
          }
        },
      );
    },
    [guardWithPin, notify],
  );

  const handleNavigateTop = useCallback(
    (target: AppRoute) => {
      if (target === 'settings') {
        guardWithPin(
          state.preferences.lockSettingsWithPin,
          'Launcher Settings',
          'Enter 4-digit PIN',
          () => setRoute('settings'),
        );
        return;
      }
      setRoute(target);
    },
    [guardWithPin, state.preferences.lockSettingsWithPin],
  );

  const handleRequestToggleEdit = useCallback(() => {
    if (isEditing) {
      setIsEditing(false);
      notify('Layout saved.');
      return;
    }
    guardWithPin(
      state.preferences.lockEditModeWithPin,
      'Edit Layout',
      'Enter 4-digit PIN',
      () => {
        setRoute('home');
        setIsEditing(true);
      },
    );
  }, [guardWithPin, isEditing, state.preferences.lockEditModeWithPin, notify]);

  const handleWatchChannel = useCallback(
    (ch: IndiaLiveChannel): boolean => {
      if (ch.androidPackage && openNativeApp(ch.androidPackage)) {
        notify(`Opening ${ch.name}`);
        return true;
      }
      if (openNativeExternalUrl(ch.officialUrl)) {
        notify(`Opening ${ch.name}`);
        return true;
      }
      return false;
    },
    [notify],
  );

  const handleOpenMovieSource = useCallback(
    (source: FreeMovieSource): boolean => {
      if (source.androidPackage && openNativeApp(source.androidPackage)) {
        notify(`Opening ${source.title}`);
        return true;
      }
      if (openNativeExternalUrl(source.officialUrl)) {
        notify(`Opening ${source.title}`);
        return true;
      }
      return false;
    },
    [notify],
  );

  const handleSelectInput = useCallback(
    (input: TvInputSource) => {
      notify(`${input.label} uses Android TvInputManager on supported TV hardware.`);
    },
    [notify],
  );

  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: state.preferences.clockFormat === '12h',
  });

  const isInnerRoute =
    route === 'settings' ||
    route === 'setup' ||
    route === 'tests' ||
    route === 'blueprint' ||
    route === 'wallpaper';

  return (
    <div
      ref={shellRef}
      data-focus-ring={state.preferences.focusBorderStrength}
      data-motion={state.preferences.animationSpeed}
      className="relative min-h-screen overflow-x-hidden bg-[#050608] text-[#f5f5f7]"
    >
      {/* Full-Bleed Edge-to-Edge Cinema Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          key={heroImageUrl}
          src={heroImageUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="h-full w-full scale-[1.01] object-cover object-center transition-opacity duration-700"
        />
        {/* Clean obsidian cinema vignette for effortless legibility */}
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            background: isInnerRoute
              ? 'rgba(5, 6, 8, 0.88)'
              : `linear-gradient(180deg, rgba(5,6,8,${Math.min(0.68, state.preferences.wallpaperDimness)}) 0%, rgba(5,6,8,0.18) 34%, rgba(5,6,8,0.82) 72%, rgba(5,6,8,0.97) 100%)`,
          }}
        />
        {!isInnerRoute && (
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(5,6,8,0.78) 0%, rgba(5,6,8,0.28) 46%, rgba(5,6,8,0.05) 100%)',
            }}
          />
        )}
      </div>

      {/* Minimal Floating Top Navigation Bar */}
      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-4 px-6 py-5 md:px-14">
        {/* Wordmark */}
        <button
          type="button"
          onClick={() => {
            setRoute('home');
            setSearchQuery('');
            setSearchOpen(false);
          }}
          className="tv-focus-ring font-display text-base font-semibold tracking-[0.1em] text-white whitespace-nowrap shrink-0"
        >
          NEXUS TV
        </button>

        {/* Quiet Floating Center Nav Capsule */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1 rounded-full bg-black/45 p-1.5 backdrop-blur-2xl ring-1 ring-white/10"
        >
          {TOP_NAV.map((item) => {
            const active =
              route === item.id ||
              (item.id === 'settings' &&
                (route === 'wallpaper' || route === 'tests' || route === 'blueprint'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigateTop(item.id)}
                className={`tv-focus-ring rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-150 whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#050608] shadow-sm'
                    : 'text-white/78 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Compact Utilities */}
        <div className="flex items-center gap-2.5 shrink-0">
          {searchOpen ? (
            <div className="flex items-center gap-1.5 rounded-full bg-black/65 px-3 py-1.5 backdrop-blur-2xl ring-1 ring-white/20">
              <Search className="h-3.5 w-3.5 text-white/60" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (
                    route !== 'home' &&
                    route !== 'live-india' &&
                    route !== 'free-movies'
                  ) {
                    setRoute('home');
                  }
                }}
                placeholder="Search..."
                className="w-36 bg-transparent text-xs text-white placeholder:text-white/45 focus:outline-none sm:w-44"
              />
              <button
                type="button"
                aria-label="Close search"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                className="tv-focus-ring rounded-full p-0.5 text-white/70 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="tv-focus-ring flex h-9 w-9 items-center justify-center rounded-full bg-black/45 text-white/85 backdrop-blur-xl ring-1 ring-white/10 transition-colors hover:bg-white/[0.18] hover:text-white"
            >
              <Search className="h-4 w-4" />
            </button>
          )}

          {state.preferences.showClock && (
            <span className="hidden font-mono text-xs tabular-nums text-white/85 lg:inline px-1">
              {timeString}
            </span>
          )}

          <button
            type="button"
            onClick={() => setControlsOpen(true)}
            aria-label="Quick Controls"
            className="tv-focus-ring inline-flex h-9 items-center gap-2 rounded-full bg-black/45 px-4 text-xs font-medium text-white backdrop-blur-xl ring-1 ring-white/10 transition-colors hover:bg-white/[0.18]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Controls</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 min-h-screen">
        {route === 'home' && (
          <HomeView
            apps={state.apps}
            categories={state.categories}
            inputs={state.inputs}
            preferences={state.preferences}
            searchQuery={searchQuery}
            allTestsPassed={allTestsPassed}
            isEditing={isEditing}
            focusedAppId={focusedAppId}
            onFocusApp={setFocusedAppId}
            onRequestToggleEdit={handleRequestToggleEdit}
            onUpdatePreferences={updatePreferences}
            onMoveApp={handleMoveApp}
            onToggleFavorite={handleToggleFavorite}
            onToggleHidden={handleToggleHidden}
            onChangeAppCategory={handleChangeAppCategory}
            onAddCategory={handleAddCategory}
            onOpenSetup={() => setRoute('setup')}
            onOpenLiveIndia={() => setRoute('live-india')}
            onOpenFreeMovies={() => setRoute('free-movies')}
            onSelectInput={handleSelectInput}
            onLaunchApp={handleLaunchApp}
          />
        )}

        {route === 'live-india' && (
          <LiveIndiaView
            searchQuery={searchQuery}
            onWatchChannel={handleWatchChannel}
          />
        )}

        {route === 'free-movies' && (
          <FreeMoviesView
            searchQuery={searchQuery}
            onOpenMovieSource={handleOpenMovieSource}
          />
        )}

        {route === 'settings' && (
          <div className="mx-auto w-full max-w-[1220px] px-6 pb-24 pt-28 md:px-14">
            <SettingsView
              state={state}
              passCount={passCount}
              onUpdatePreferences={updatePreferences}
              onUpdateCategory={handleUpdateCategory}
              onMoveCategory={handleMoveCategory}
              onAddCategory={handleAddCategory}
              onDeleteCategory={handleDeleteCategory}
              onUpdateInput={handleUpdateInput}
              onToggleAppLock={handleToggleAppLock}
              onImportBackup={(nextState) => {
                setState(nextState);
                saveLauncherState(nextState);
              }}
              onOpenSetup={() => setRoute('setup')}
              onOpenTests={() => setRoute('tests')}
              onOpenWallpaper={() => setRoute('wallpaper')}
              onNotify={notify}
            />
          </div>
        )}

        {route === 'setup' && (
          <div className="pt-20">
            <DefaultSetupView
              setupStepCompleted={state.preferences.setupStepCompleted}
              allTestsPassed={allTestsPassed}
              passCount={passCount}
              totalTests={state.startupTests.length}
              onToggleSetupComplete={() => {
                updatePreferences({
                  setupStepCompleted: !state.preferences.setupStepCompleted,
                });
                notify(
                  state.preferences.setupStepCompleted
                    ? 'Setup reminder re-enabled.'
                    : 'Setup step marked done. Complete Startup Tests next.',
                );
              }}
              onGoToTests={() => setRoute('tests')}
              onNotify={notify}
            />
          </div>
        )}

        {route === 'tests' && (
          <div className="pt-20">
            <StartupTestsView
              scenarios={state.startupTests}
              reloadCount={state.reloadCount}
              lastLoadedAt={state.lastLoadedAt}
              onUpdateStatus={handleUpdateTestStatus}
              onUpdateNotes={handleUpdateTestNotes}
              onResetAllTests={handleResetTests}
              onSimulateReload={handleSimulateReload}
            />
          </div>
        )}

        {route === 'blueprint' && (
          <div className="pt-20">
            <AndroidCodeView onNotify={notify} />
          </div>
        )}

        {route === 'wallpaper' && (
          <div className="mx-auto w-full max-w-[1220px] px-6 pb-24 pt-28 md:px-14">
            <WallpaperView
              preferences={state.preferences}
              hiddenApps={hiddenApps}
              onUpdatePreferences={updatePreferences}
              onRestoreHidden={handleToggleHidden}
            />
          </div>
        )}
      </main>

      {/* Mobile Compact Bottom Nav */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-around rounded-2xl bg-black/75 p-1.5 backdrop-blur-2xl ring-1 ring-white/12 md:hidden"
      >
        {TOP_NAV.map((item) => {
          const active = route === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigateTop(item.id)}
              className={`rounded-xl px-2.5 py-2 text-[11px] font-medium whitespace-nowrap ${
                active ? 'bg-white text-[#050608]' : 'text-white/75'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Quick Shortcut Control Center Drawer */}
      <QuickControlDrawer
        isOpen={controlsOpen}
        onClose={() => setControlsOpen(false)}
        onNotify={notify}
      />

      {/* Parental Control PIN Modal */}
      <PinLockModal
        isOpen={Boolean(pinPrompt)}
        title={pinPrompt?.title ?? 'Enter PIN'}
        subtitle={pinPrompt?.subtitle ?? '4-digit Parental PIN'}
        expectedPin={state.preferences.parentalPin ?? ''}
        onSuccess={() => {
          const action = pinPrompt?.run;
          setPinPrompt(null);
          action?.();
        }}
        onCancel={() => setPinPrompt(null)}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-lift fixed bottom-8 left-1/2 z-50 w-max max-w-[90vw] -translate-x-1/2 rounded-full bg-white px-5 py-2.5 text-center text-xs font-semibold text-[#050608] shadow-2xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
