import {useMemo, useState} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  EyeOff,
  FolderPlus,
  Heart,
  Play,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {WALLPAPERS} from '../data/defaults';
import {CustomCategory, LauncherPreferences, TvApp} from '../types';
import {AppEmblem} from './AppEmblem';

interface HomeViewProps {
  apps: TvApp[];
  categories: CustomCategory[];
  preferences: LauncherPreferences;
  searchQuery: string;
  allTestsPassed: boolean;
  isEditing: boolean;
  focusedAppId: string | null;
  onFocusApp: (appId: string) => void;
  onSetEditing: (editing: boolean) => void;
  onUpdatePreferences: (patch: Partial<LauncherPreferences>) => void;
  onMoveApp: (appId: string, direction: -1 | 1) => void;
  onToggleFavorite: (appId: string) => void;
  onToggleHidden: (appId: string) => void;
  onChangeAppCategory: (appId: string, categoryId: string) => void;
  onAddCategory: (name: string) => void;
  onDeleteCategory: (categoryId: string) => void;
  onOpenSetup: () => void;
  onLaunchApp: (app: TvApp) => void;
}

const POSTER_BACKDROPS = [
  'linear-gradient(165deg, #1b2220 0%, #101514 55%, #0a0d0c 100%)',
  'linear-gradient(165deg, #1d212a 0%, #11141c 55%, #0b0d12 100%)',
  'linear-gradient(165deg, #271f1d 0%, #171212 55%, #0d0a0b 100%)',
  'linear-gradient(165deg, #1b2429 0%, #10161a 55%, #0a0e11 100%)',
  'linear-gradient(165deg, #22201a 0%, #151410 55%, #0c0b09 100%)',
  'linear-gradient(165deg, #201d26 0%, #131219 55%, #0b0a0e 100%)',
];

export function HomeView({
  apps,
  categories,
  preferences,
  searchQuery,
  allTestsPassed,
  isEditing,
  focusedAppId,
  onFocusApp,
  onSetEditing,
  onUpdatePreferences,
  onMoveApp,
  onToggleFavorite,
  onToggleHidden,
  onChangeAppCategory,
  onAddCategory,
  onDeleteCategory,
  onOpenSetup,
  onLaunchApp,
}: HomeViewProps) {
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [heroIndex, setHeroIndex] = useState(0);

  const sortedApps = useMemo(
    () => [...apps].sort((a, b) => a.order - b.order),
    [apps],
  );

  const visibleApps = useMemo(() => {
    let base = sortedApps.filter((a) => !a.isHidden);
    if (preferences.selectedCategoryId === 'favorites') {
      base = base.filter((a) => a.isFavorite);
    } else if (preferences.selectedCategoryId !== 'all') {
      base = base.filter((a) => a.categoryId === preferences.selectedCategoryId);
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      base = base.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.subtitle.toLowerCase().includes(q) ||
          a.packageName.toLowerCase().includes(q),
      );
    }
    return base;
  }, [sortedApps, preferences.selectedCategoryId, searchQuery]);

  // Featured hero + 2 tall companion cards mirror the exact attached spatial TV layout
  const spotlightPool = visibleApps.length > 0 ? visibleApps : sortedApps.filter((a) => !a.isHidden);
  const safeHeroIdx = heroIndex % Math.max(1, spotlightPool.length);
  const heroApp =
    spotlightPool.find((a) => a.id === focusedAppId) ??
    spotlightPool[safeHeroIdx] ??
    null;

  const companionApps = useMemo(() => {
    if (!heroApp) return [];
    const rest = spotlightPool.filter((a) => a.id !== heroApp.id);
    return rest.slice(0, 2);
  }, [spotlightPool, heroApp]);

  const activeWallpaper =
    WALLPAPERS.find((w) => w.id === preferences.wallpaperId) ?? WALLPAPERS[0];

  const activeCategoryName = useMemo(() => {
    if (searchQuery.trim()) return `Search · "${searchQuery.trim()}"`;
    if (preferences.selectedCategoryId === 'favorites') return 'Quick Launch';
    if (preferences.selectedCategoryId === 'all') return 'All Applications';
    return (
      categories.find((c) => c.id === preferences.selectedCategoryId)?.name ??
      'Applications'
    );
  }, [preferences.selectedCategoryId, categories, searchQuery]);

  const getCategoryLabel = (categoryId: string) =>
    categories.find((c) => c.id === categoryId)?.name ?? 'Media';

  const handleCreateCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    onAddCategory(trimmed);
    setNewCategoryName('');
    setShowNewCategory(false);
  };

  return (
    <div className="space-y-7 animate-fade-lift">
      {/* Row 1 Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-lg font-semibold tracking-tight text-[#f4f2ec]">
            {activeCategoryName}
          </h1>
          <ChevronRight className="h-4 w-4 text-[#9ea59a]" aria-hidden="true" />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!allTestsPassed && (
            <button
              type="button"
              onClick={onOpenSetup}
              className="tv-focus-ring rounded-lg px-2.5 py-1.5 text-xs text-[#c7cdc3] underline decoration-white/25 underline-offset-4 transition-colors hover:text-white"
            >
              Setup pending
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowNewCategory((v) => !v)}
            className="tv-focus-ring inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/[0.06] px-3 py-1.5 text-xs font-medium text-[#e1e4dd] transition-colors hover:bg-white/[0.12] whitespace-nowrap"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            <span>Category</span>
          </button>
          <button
            type="button"
            onClick={() => onSetEditing(!isEditing)}
            className={`tv-focus-ring inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              isEditing
                ? 'border-white/55 bg-white/[0.2] text-white'
                : 'border-white/12 bg-white/[0.06] text-[#e1e4dd] hover:bg-white/[0.12]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>{isEditing ? 'Done' : 'Edit Layout'}</span>
          </button>
        </div>
      </div>

      {/* Inline New Category Creator */}
      {showNewCategory && (
        <form
          onSubmit={handleCreateCategory}
          className="animate-fade-lift flex flex-wrap items-center gap-2.5 rounded-2xl border border-white/12 bg-black/30 p-3 w-fit"
        >
          <input
            type="text"
            autoFocus
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            placeholder="Category name (e.g. Kids, News)"
            className="tv-focus-ring w-60 rounded-xl border border-white/12 bg-white/[0.06] px-3.5 py-2 text-xs text-[#f4f2ec] placeholder:text-[#8b9288]"
          />
          <button
            type="submit"
            className="tv-focus-ring rounded-xl bg-[#f4f2ec] px-4 py-2 text-xs font-semibold text-[#111310]"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => {
              setShowNewCategory(false);
              setNewCategoryName('');
            }}
            className="tv-focus-ring rounded-xl px-3 py-2 text-xs text-[#aeb4aa] hover:text-white"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Hero Spotlight + 2 Tall Companion Cards (matches reference screenshot geometry) */}
      {heroApp && !searchQuery.trim() && (
        <section
          aria-label="Featured applications"
          className="grid grid-cols-1 gap-4 lg:grid-cols-[2.15fr_1fr_1fr]"
        >
          {/* Wide Hero Spotlight Card */}
          <div className="relative flex min-h-[268px] flex-col justify-between overflow-hidden rounded-2xl border border-white/12 bg-[#111412] p-6 shadow-xl">
            <img
              src={activeWallpaper.imageUrl}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = 'none';
              }}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 transition-transform duration-700"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(95deg, rgba(12,15,12,0.94) 0%, rgba(12,15,12,0.72) 52%, rgba(12,15,12,0.28) 100%)',
              }}
            />

            <div className="relative z-10 flex items-center gap-2.5 text-xs text-[#d6dbd2]">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.1] ring-1 ring-white/15">
                <AppEmblem icon={heroApp.icon} color={heroApp.accentLine} size={15} />
              </span>
              <span>{getCategoryLabel(heroApp.categoryId)}</span>
              <span className="text-white/30">·</span>
              <span className="font-mono tabular-nums text-[#aeb5aa]">
                v{heroApp.version}
              </span>
            </div>

            <div className="relative z-10 my-4 max-w-md">
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#f7f5f0] md:text-[34px] leading-tight">
                {heroApp.name}
              </h2>
              <p className="mt-1.5 text-xs font-medium text-[#b9c9b2]">
                {heroApp.subtitle}
                <span className="mx-2 text-white/30">·</span>
                <span className="text-[#c8cec4] font-normal">
                  {heroApp.isFavorite ? 'Pinned Favourite' : 'Installed App'}
                </span>
              </p>
              <p className="mt-2.5 text-xs leading-relaxed text-[#bfc5bb] line-clamp-2">
                {heroApp.packageName} · Ready for instant launch with full TV remote
                D-Pad control and saved layout position.
              </p>
            </div>

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  data-tv-default="true"
                  onClick={() => onLaunchApp(heroApp)}
                  className="tv-focus-ring inline-flex items-center gap-2 rounded-xl bg-[#f4f2ec] px-5 py-2.5 text-xs font-semibold text-[#111310] transition-transform duration-150 hover:scale-[1.03] active:scale-[0.98]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Open</span>
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(heroApp.id)}
                  className="tv-focus-ring inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.1] px-4 py-2.5 text-xs font-medium text-[#f4f2ec] backdrop-blur-md transition-colors hover:bg-white/[0.18]"
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${heroApp.isFavorite ? 'fill-current' : ''}`}
                  />
                  <span>{heroApp.isFavorite ? 'Favourited' : 'Favourite'}</span>
                </button>
              </div>

              {/* Minimal spotlight slide switchers */}
              {spotlightPool.length > 1 && (
                <div className="flex items-center gap-1.5">
                  {spotlightPool.slice(0, 4).map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`Spotlight ${item.name}`}
                      onClick={() => {
                        setHeroIndex(idx);
                        onFocusApp(item.id);
                      }}
                      className={`tv-focus-ring h-2 rounded-full transition-all duration-200 ${
                        item.id === heroApp.id
                          ? 'w-5 bg-[#f4f2ec]'
                          : 'w-2 bg-white/35 hover:bg-white/65'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 2 Vertical Companion Cards */}
          {companionApps.map((app, i) => (
            <button
              key={app.id}
              type="button"
              onFocus={() => onFocusApp(app.id)}
              onMouseEnter={() => onFocusApp(app.id)}
              onClick={() => onLaunchApp(app)}
              style={{background: app.surfaceTint}}
              className="tv-focus-ring tv-tile group relative flex min-h-[268px] flex-col justify-between overflow-hidden rounded-2xl border border-white/12 p-5 text-left"
            >
              <div
                className="pointer-events-none absolute inset-0 opacity-22"
                style={{
                  background: `radial-gradient(circle at ${i === 0 ? '70% 25%' : '30% 25%'}, ${app.accentLine}, transparent 68%)`,
                }}
              />
              <div className="relative z-10 flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.08] ring-1 ring-white/15">
                  <AppEmblem icon={app.icon} color={app.accentLine} size={22} />
                </span>
                {app.isFavorite && (
                  <Heart className="h-3.5 w-3.5 fill-[#e9e4d7] text-[#e9e4d7]" />
                )}
              </div>

              <div className="relative z-10">
                <div className="text-[11px] font-medium text-[#b5bbb1]">
                  {getCategoryLabel(app.categoryId)}
                </div>
                <div className="mt-1 font-display text-xl font-semibold tracking-tight text-[#f4f2ec]">
                  {app.name}
                </div>
                <div className="mt-1 text-xs text-[#b9c9b2]">{app.subtitle}</div>
                <div className="mt-0.5 font-mono text-[11px] tabular-nums text-[#8e958b]">
                  v{app.version}
                </div>
              </div>
            </button>
          ))}
        </section>
      )}

      {/* Row 2: Installed & Popular 6-Column Vertical Poster Grid */}
      <section aria-label="Installed applications" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-base font-semibold tracking-tight text-[#f4f2ec]">
              {isEditing ? 'Edit Layout Order' : 'Installed & Popular'}
            </h2>
            <ChevronRight className="h-4 w-4 text-[#9ea59a]" aria-hidden="true" />
          </div>

          {/* Interactive Category Filter Chips */}
          <div className="flex items-center gap-1 overflow-x-auto rounded-xl bg-white/[0.06] p-1">
            {[{id: 'favorites', name: 'Favourites'}, {id: 'all', name: 'All'}, ...categories].map(
              (cat) => {
                const active = preferences.selectedCategoryId === cat.id;
                const isCustom = cat.id !== 'favorites' && cat.id !== 'all';
                return (
                  <div key={cat.id} className="flex items-center shrink-0">
                    <button
                      type="button"
                      onClick={() => onUpdatePreferences({selectedCategoryId: cat.id})}
                      className={`tv-focus-ring rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#f4f2ec] text-[#111310]'
                          : 'text-[#c0c6bc] hover:text-white'
                      }`}
                    >
                      {cat.name}
                    </button>
                    {isEditing && isCustom && categories.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Delete category ${cat.name}`}
                        onClick={() => onDeleteCategory(cat.id)}
                        className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-md text-[#a3a99f] hover:bg-rose-500/20 hover:text-rose-300"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                );
              },
            )}
          </div>
        </div>

        {visibleApps.length === 0 ? (
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/10 bg-black/25 p-7 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#f4f2ec]">
                No matching apps
              </h3>
              <p className="mt-1 text-xs text-[#9ea59a]">
                Try clearing the search query or switch to All Apps.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onUpdatePreferences({selectedCategoryId: 'all'})}
              className="tv-focus-ring rounded-xl bg-[#f4f2ec] px-4 py-2 text-xs font-semibold text-[#111310]"
            >
              Show All Apps
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6">
            {visibleApps.map((app, index) => {
              const isFocused = focusedAppId === app.id;
              return (
                <div key={app.id} className="flex flex-col">
                  <button
                    type="button"
                    data-focused={isFocused && !isEditing ? 'true' : 'false'}
                    onFocus={() => onFocusApp(app.id)}
                    onMouseEnter={() => onFocusApp(app.id)}
                    onClick={() => {
                      if (!isEditing) onLaunchApp(app);
                    }}
                    style={{background: POSTER_BACKDROPS[index % POSTER_BACKDROPS.length]}}
                    className={`tv-focus-ring tv-tile relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left ${
                      isFocused
                        ? 'border-white/75 ring-1 ring-white/60'
                        : 'border-white/10'
                    }`}
                  >
                    <div
                      className="pointer-events-none absolute inset-0 opacity-24"
                      style={{
                        background: `radial-gradient(circle at 50% 24%, ${app.accentLine}, transparent 66%)`,
                      }}
                    />

                    <div className="relative z-10 flex items-center justify-between">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.08] ring-1 ring-white/14">
                        <AppEmblem icon={app.icon} color={app.accentLine} size={20} />
                      </span>
                      {app.isFavorite && (
                        <Heart className="h-3.5 w-3.5 fill-[#e9e4d7] text-[#e9e4d7]" />
                      )}
                    </div>

                    <div className="relative z-10 min-w-0">
                      <div className="truncate font-display text-sm font-semibold tracking-tight text-[#f4f2ec]">
                        {app.name}
                      </div>
                      {preferences.showAppLabels && (
                        <>
                          <div className="mt-0.5 truncate text-[11px] text-[#aeb4aa]">
                            {app.subtitle}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] tabular-nums text-[#848b81]">
                            v{app.version}
                          </div>
                        </>
                      )}
                    </div>
                  </button>

                  {isEditing && (
                    <div className="mt-2 flex flex-wrap items-center gap-1 rounded-xl border border-white/10 bg-black/45 p-1.5">
                      <button
                        type="button"
                        onClick={() => onMoveApp(app.id, -1)}
                        aria-label={`Move ${app.name} left`}
                        className="tv-focus-ring flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.07] text-[#e1e4dd] hover:bg-white/[0.16]"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveApp(app.id, 1)}
                        aria-label={`Move ${app.name} right`}
                        className="tv-focus-ring flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.07] text-[#e1e4dd] hover:bg-white/[0.16]"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(app.id)}
                        aria-label={`Toggle favourite for ${app.name}`}
                        className={`tv-focus-ring flex h-7 w-7 items-center justify-center rounded-lg ${
                          app.isFavorite
                            ? 'bg-amber-400/20 text-amber-200'
                            : 'bg-white/[0.07] text-[#aeb4aa] hover:text-white'
                        }`}
                      >
                        <Heart
                          className={`h-3 w-3 ${app.isFavorite ? 'fill-current' : ''}`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleHidden(app.id)}
                        aria-label={`Hide ${app.name}`}
                        className="tv-focus-ring flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.07] text-[#aeb4aa] hover:text-white"
                      >
                        <EyeOff className="h-3 w-3" />
                      </button>
                      <select
                        value={app.categoryId}
                        aria-label={`Category for ${app.name}`}
                        onChange={(e) => onChangeAppCategory(app.id, e.target.value)}
                        className="tv-focus-ring h-7 min-w-0 flex-1 rounded-lg border border-white/10 bg-[#1a1f1b] px-1.5 text-[10px] text-[#e1e4dd]"
                      >
                        {categories.map((cat) => (
                          <option key={cat.id} value={cat.id}>
                            {cat.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
