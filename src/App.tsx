/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  CheckSquare,
  Code2,
  EyeOff,
  Heart,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  Play,
  Search,
  Settings2,
  ShieldCheck,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
} from 'lucide-react';
import {AndroidCodeView} from './components/AndroidCodeView';
import {AppEmblem} from './components/AppEmblem';
import {DefaultSetupView} from './components/DefaultSetupView';
import {HomeView} from './components/HomeView';
import {QuickControlDrawer} from './components/QuickControlDrawer';
import {StartupTestsView} from './components/StartupTestsView';
import {WallpaperView} from './components/WallpaperView';
import {DEFAULT_STARTUP_TESTS, WALLPAPERS} from './data/defaults';
import {
  AppRoute,
  LauncherPreferences,
  PersistedLauncherState,
  StartupTestScenario,
  StartupTestStatus,
  TvApp,
} from './types';
import {loadLauncherState, saveLauncherState} from './utils/storage';
import {openNativeApp} from './utils/androidBridge';
import {moveSpatialFocus} from './utils/tvFocus';

export default function App() {
  const [state, setState] = useState<PersistedLauncherState>(() => loadLauncherState());
  const [route, setRoute] = useState<AppRoute>('home');
  const [controlsOpen, setControlsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [focusedAppId, setFocusedAppId] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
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

  // Persist every change immediately (mirrors Room + DataStore writes)
  useEffect(() => {
    saveLauncherState(state);
  }, [state]);

  // Live clock tick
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

  const activeApp = useMemo(
    () => visibleApps.find((a) => a.id === focusedAppId) ?? visibleApps[0] ?? null,
    [visibleApps, focusedAppId],
  );

  // Focus the primary default button on first load so physical TV remotes start smoothly
  useEffect(() => {
    const t = window.setTimeout(() => {
      const def = shellRef.current?.querySelector<HTMLElement>('[data-tv-default="true"]');
      def?.focus({preventScroll: true});
    }, 120);
    return () => window.clearTimeout(t);
  }, []);

  // Real physical TV Remote / Keyboard DPAD 2D spatial navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (controlsOpen) return;

      const target = e.target as HTMLElement | null;
      const isTextInput =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT');

      if (e.key === 'Escape' || (e.key === 'Backspace' && !isTextInput)) {
        e.preventDefault();
        if (isEditing) {
          setIsEditing(false);
          notify('Saved layout changes.');
        } else if (searchQuery) {
          setSearchQuery('');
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
  }, [controlsOpen, isEditing, searchQuery, route, notify]);

  const activeWallpaper =
    WALLPAPERS.find((w) => w.id === state.preferences.wallpaperId) ?? WALLPAPERS[0];

  const passCount = state.startupTests.filter((t) => t.status === 'pass').length;
  const allTestsPassed = passCount === state.startupTests.length;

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
      const reindexed = sorted.map((app, i) => ({...app, order: i}));
      return {...prev, apps: reindexed};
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
      notify('Updated favourites (saved locally).');
    },
    [notify],
  );

  const handleToggleHidden = useCallback(
    (appId: string) => {
      setState((prev) => {
        const target = prev.apps.find((a) => a.id === appId);
        if (target) {
          notify(
            target.isHidden
              ? `Restored ${target.name} to home screen.`
              : `Hidden ${target.name}. Restore from Wallpaper & Hidden Apps.`,
          );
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
      notify('Updated app category (saved locally).');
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
          categories: [...prev.categories, {id, name, order: prev.categories.length}],
          preferences: {...prev.preferences, selectedCategoryId: id},
        };
      });
      notify(`Created category "${name}".`);
    },
    [notify],
  );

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
          preferences: {
            ...prev.preferences,
            selectedCategoryId:
              prev.preferences.selectedCategoryId === categoryId
                ? 'all'
                : prev.preferences.selectedCategoryId,
          },
        };
      });
      notify('Deleted category safely.');
    },
    [notify],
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
    notify('Startup test report reset to untested.');
  }, [notify]);

  const handleSimulateReload = useCallback(() => {
    saveLauncherState(state);
    window.location.reload();
  }, [state]);

  const handleLaunchApp = useCallback(
    (app: TvApp) => {
      if (openNativeApp(app.packageName)) {
        notify(`Opening ${app.name}`);
      } else {
        notify(`Launching ${app.name} (${app.packageName})`);
      }
    },
    [notify],
  );

  const cycleActiveApp = useCallback(
    (delta: -1 | 1) => {
      if (visibleApps.length === 0) return;
      const idx = Math.max(
        0,
        visibleApps.findIndex((a) => a.id === activeApp?.id),
      );
      const next = (idx + delta + visibleApps.length) % visibleApps.length;
      setFocusedAppId(visibleApps[next].id);
    },
    [visibleApps, activeApp],
  );

  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: state.preferences.clockFormat === '12h',
  });

  const navBtnClass = (active: boolean) =>
    `tv-focus-ring flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-medium transition-all duration-150 whitespace-nowrap ${
      active
        ? 'bg-white/[0.16] text-white shadow-sm'
        : 'text-[#b7bdb3] hover:bg-white/[0.08] hover:text-white'
    }`;

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-x-hidden bg-[#0a0c0a] px-3 py-6 text-[#f4f2ec] sm:px-6 md:py-10">
      {/* Full-bleed crossfading OLED Wallpaper Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        {WALLPAPERS.map((wp) => {
          const isCurrent = wp.id === activeWallpaper.id;
          return (
            <div
              key={wp.id}
              style={{
                background: wp.fallbackGradient,
                opacity: isCurrent ? 1 : 0,
              }}
              className="absolute inset-0 transition-opacity duration-700 tv-ease"
            >
              <img
                src={wp.imageUrl}
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
                className="h-full w-full object-cover object-center scale-[1.02]"
              />
            </div>
          );
        })}

        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            background: `rgba(8, 10, 8, ${Math.min(0.86, state.preferences.wallpaperDimness * 0.72)})`,
          }}
        />
      </div>

      {/* Main Spatial Smoked-Glass TV Window */}
      <div ref={shellRef} className="relative z-10 w-full max-w-[1380px]">
        <div className="flex min-h-[680px] flex-col overflow-hidden rounded-[28px] border border-white/14 bg-[#141714]/72 shadow-[0_32px_90px_-18px_rgba(0,0,0,0.88)] backdrop-blur-2xl lg:flex-row">
          {/* Left Glass Sidebar */}
          <aside className="flex w-full shrink-0 flex-col border-b border-white/10 bg-white/[0.025] p-5 lg:w-[232px] lg:border-b-0 lg:border-r">
            {/* Wordmark */}
            <button
              type="button"
              onClick={() => {
                setRoute('home');
                setSearchQuery('');
                updatePreferences({selectedCategoryId: 'favorites'});
              }}
              className="tv-focus-ring mb-5 flex w-fit items-center rounded-lg px-2 py-1 text-left font-display text-xl font-bold tracking-[0.04em] text-[#f4f2ec] whitespace-nowrap"
            >
              NEXUS TV
            </button>

            {/* Frosted Search Input */}
            <div className="relative mb-6">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9ea59a]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (route !== 'home') setRoute('home');
                }}
                placeholder="Search..."
                aria-label="Search installed apps"
                className="tv-focus-ring w-full rounded-full border border-white/10 bg-white/[0.07] py-2 pl-9 pr-3 text-xs text-[#f4f2ec] placeholder:text-[#9ea59a]"
              />
            </div>

            {/* Sidebar Nav Groups */}
            <nav
              aria-label="Launcher navigation"
              className="flex flex-row gap-4 overflow-x-auto pb-1 lg:flex-1 lg:flex-col lg:gap-6 lg:overflow-visible lg:pb-0"
            >
              <div className="flex flex-row gap-1 lg:flex-col">
                <div className="hidden px-3.5 pb-1.5 text-[11px] font-medium text-[#8d948a] lg:block">
                  Launcher
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRoute('home');
                    updatePreferences({selectedCategoryId: 'favorites'});
                  }}
                  className={navBtnClass(
                    route === 'home' &&
                      state.preferences.selectedCategoryId === 'favorites',
                  )}
                >
                  <Home className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                  <span>Home</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRoute('home');
                    updatePreferences({selectedCategoryId: 'all'});
                  }}
                  className={navBtnClass(
                    route === 'home' && state.preferences.selectedCategoryId === 'all',
                  )}
                >
                  <LayoutGrid className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                  <span>All Apps</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('setup')}
                  className={navBtnClass(route === 'setup')}
                >
                  <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                  <span>Default Setup</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('tests')}
                  className={navBtnClass(route === 'tests')}
                >
                  <CheckSquare className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                  <span>Startup Tests</span>
                </button>
              </div>

              <div className="flex flex-row gap-1 lg:flex-col">
                <div className="hidden px-3.5 pb-1.5 text-[11px] font-medium text-[#8d948a] lg:block">
                  System
                </div>
                <button
                  type="button"
                  onClick={() => setControlsOpen(true)}
                  className={navBtnClass(controlsOpen)}
                >
                  <Settings2 className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                  <span>Quick Controls</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('wallpaper')}
                  className={navBtnClass(route === 'wallpaper')}
                >
                  <ImageIcon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                  <span>Wallpaper</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRoute('blueprint')}
                  className={navBtnClass(route === 'blueprint')}
                >
                  <Code2 className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                  <span>Android Code</span>
                </button>
                {hiddenApps.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setRoute('wallpaper')}
                    className={navBtnClass(false)}
                  >
                    <EyeOff className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                    <span className="tabular-nums">Hidden ({hiddenApps.length})</span>
                  </button>
                )}
              </div>
            </nav>
          </aside>

          {/* Right Main Content Panel */}
          <main className="min-w-0 flex-1 overflow-y-auto p-6 pb-14 md:p-7 md:pb-16">
            {route === 'home' && (
              <HomeView
                apps={state.apps}
                categories={state.categories}
                preferences={state.preferences}
                searchQuery={searchQuery}
                allTestsPassed={allTestsPassed}
                isEditing={isEditing}
                focusedAppId={focusedAppId}
                onFocusApp={setFocusedAppId}
                onSetEditing={setIsEditing}
                onUpdatePreferences={updatePreferences}
                onMoveApp={handleMoveApp}
                onToggleFavorite={handleToggleFavorite}
                onToggleHidden={handleToggleHidden}
                onChangeAppCategory={handleChangeAppCategory}
                onAddCategory={handleAddCategory}
                onDeleteCategory={handleDeleteCategory}
                onOpenSetup={() => setRoute('setup')}
                onLaunchApp={handleLaunchApp}
              />
            )}

            {route === 'setup' && (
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
                      : 'Setup step marked done. Complete Startup Tests to verify persistence.',
                  );
                }}
                onGoToTests={() => setRoute('tests')}
                onNotify={notify}
              />
            )}

            {route === 'tests' && (
              <StartupTestsView
                scenarios={state.startupTests}
                reloadCount={state.reloadCount}
                lastLoadedAt={state.lastLoadedAt}
                onUpdateStatus={handleUpdateTestStatus}
                onUpdateNotes={handleUpdateTestNotes}
                onResetAllTests={handleResetTests}
                onSimulateReload={handleSimulateReload}
              />
            )}

            {route === 'blueprint' && <AndroidCodeView onNotify={notify} />}

            {route === 'wallpaper' && (
              <WallpaperView
                preferences={state.preferences}
                hiddenApps={hiddenApps}
                onUpdatePreferences={updatePreferences}
                onRestoreHidden={handleToggleHidden}
              />
            )}
          </main>
        </div>

        {/* Floating Bottom Quick Bar (matches attached layout silhouette with real controls) */}
        <div className="relative z-20 mx-auto -mt-7 flex w-[calc(100%-24px)] max-w-[700px] items-center justify-between gap-4 rounded-2xl border border-white/15 bg-[#1b1f1b]/88 px-4 py-3 shadow-[0_22px_50px_-14px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:px-5">
          {/* Active Focused App Preview */}
          <div className="flex min-w-0 items-center gap-3">
            {activeApp && (
              <>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] ring-1 ring-white/14">
                  <AppEmblem icon={activeApp.icon} color={activeApp.accentLine} size={18} />
                </span>
                <div className="min-w-0">
                  <div className="truncate font-display text-xs font-semibold text-[#f4f2ec]">
                    {activeApp.name}
                  </div>
                  <div className="truncate text-[11px] text-[#a3a99f]">
                    {activeApp.subtitle}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Real Launcher Action Controls */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => cycleActiveApp(-1)}
              aria-label="Previous app"
              className="tv-focus-ring flex h-9 w-9 items-center justify-center rounded-full text-[#d5dad1] transition-colors hover:bg-white/[0.1] hover:text-white"
            >
              <SkipBack className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => activeApp && handleLaunchApp(activeApp)}
              aria-label={activeApp ? `Open ${activeApp.name}` : 'Open app'}
              className="tv-focus-ring flex h-10 w-10 items-center justify-center rounded-full bg-[#f4f2ec] text-[#111310] shadow-md transition-transform duration-150 hover:scale-105 active:scale-95"
            >
              <Play className="h-4 w-4 fill-current pl-0.5" />
            </button>

            <button
              type="button"
              onClick={() => cycleActiveApp(1)}
              aria-label="Next app"
              className="tv-focus-ring flex h-9 w-9 items-center justify-center rounded-full text-[#d5dad1] transition-colors hover:bg-white/[0.1] hover:text-white"
            >
              <SkipForward className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => activeApp && handleToggleFavorite(activeApp.id)}
              aria-label="Toggle favourite"
              className={`tv-focus-ring hidden h-9 w-9 items-center justify-center rounded-full transition-colors sm:flex ${
                activeApp?.isFavorite
                  ? 'text-amber-200 bg-amber-400/15'
                  : 'text-[#b5bbb1] hover:bg-white/[0.1] hover:text-white'
              }`}
            >
              <Heart
                className={`h-4 w-4 ${activeApp?.isFavorite ? 'fill-current' : ''}`}
              />
            </button>

            <button
              type="button"
              onClick={() => {
                setRoute('home');
                setIsEditing((v) => !v);
              }}
              aria-label="Edit app layout"
              className={`tv-focus-ring hidden h-9 w-9 items-center justify-center rounded-full transition-colors sm:flex ${
                isEditing
                  ? 'bg-white/20 text-white'
                  : 'text-[#b5bbb1] hover:bg-white/[0.1] hover:text-white'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </div>

          {/* Clock + Quick Controls Trigger */}
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden font-mono text-xs tabular-nums text-[#b5bbb1] md:inline">
              {timeString}
            </span>
            <button
              type="button"
              onClick={() => setControlsOpen(true)}
              aria-label="Open Quick Controls"
              className="tv-focus-ring flex h-9 w-9 items-center justify-center rounded-full text-[#e1e4dd] transition-colors hover:bg-white/[0.12] hover:text-white"
            >
              <Settings2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Shortcut Control Center Drawer */}
      <QuickControlDrawer
        isOpen={controlsOpen}
        onClose={() => setControlsOpen(false)}
        onNotify={notify}
      />

      {/* Quiet Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-lift fixed bottom-6 left-1/2 z-50 w-max max-w-[90vw] -translate-x-1/2 rounded-xl border border-white/15 bg-[#141714]/95 px-5 py-3 text-center text-xs font-medium text-[#f4f2ec] shadow-2xl backdrop-blur-2xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
